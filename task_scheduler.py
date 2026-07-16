"""Advanced multi-threaded task scheduler with cron support and JSON logging.

This module provides a production-style scheduler implemented with only Python's
standard library. It combines:

- A priority queue for deterministic ordering of due tasks.
- Cron-like expressions (5-field or 6-field with seconds) for recurring jobs.
- Async/await-based simulated task delays.
- Multi-threaded execution for synchronous callables via ThreadPoolExecutor.
- Structured JSON line logging to a file.

The bottom of this file includes a comprehensive unittest suite.
"""

from __future__ import annotations

import asyncio
import dataclasses
from dataclasses import dataclass, field
from datetime import datetime, timedelta
import functools
import heapq
import json
import logging
import os
from pathlib import Path
import tempfile
import threading
import time
import traceback
from concurrent.futures import ThreadPoolExecutor
from typing import Any, Callable, Dict, Iterable, List, Optional, Set, Tuple
import unittest


class CronParseError(ValueError):
    """Raised when a cron expression cannot be parsed correctly."""


class JsonLineFormatter(logging.Formatter):
    """Format logging records as newline-delimited JSON.

    The formatter serializes key metadata and selected extra fields so logs can be
    ingested by log processing systems.
    """

    EXTRA_KEYS = {
        "event",
        "task_id",
        "task_name",
        "priority",
        "cron",
        "run_at",
        "simulated_delay",
        "duration_ms",
        "error",
    }

    def format(self, record: logging.LogRecord) -> str:
        """Convert a LogRecord into a structured JSON string.

        Args:
            record: The logging record to serialize.

        Returns:
            A JSON string containing timestamp, level, message, logger name,
            thread name, and selected extra fields.
        """
        payload: Dict[str, Any] = {
            "timestamp": datetime.utcnow().isoformat(timespec="milliseconds") + "Z",
            "level": record.levelname,
            "logger": record.name,
            "thread": record.threadName,
            "message": record.getMessage(),
        }
        for key in self.EXTRA_KEYS:
            if key in record.__dict__:
                payload[key] = record.__dict__[key]
        return json.dumps(payload, sort_keys=True)


class JsonLoggerFactory:
    """Build and configure a file-backed structured JSON logger."""

    @staticmethod
    def create(log_file: str, logger_name: str = "task_scheduler") -> logging.Logger:
        """Create a logger that writes structured JSON lines.

        Args:
            log_file: Path to the output log file.
            logger_name: Name of the logger instance.

        Returns:
            A configured ``logging.Logger`` instance.
        """
        logger = logging.getLogger(logger_name)
        logger.setLevel(logging.INFO)
        logger.propagate = False

        # Reset handlers to keep behavior deterministic across repeated test runs.
        for handler in list(logger.handlers):
            logger.removeHandler(handler)
            handler.close()

        path = Path(log_file)
        path.parent.mkdir(parents=True, exist_ok=True)
        file_handler = logging.FileHandler(path, encoding="utf-8")
        file_handler.setFormatter(JsonLineFormatter())
        logger.addHandler(file_handler)
        return logger


class CronField:
    """Represents one cron field and the concrete set of allowed numeric values."""

    def __init__(self, text: str, min_value: int, max_value: int, *, sunday_alias: bool = False) -> None:
        """Parse a cron field into explicit integer values.

        Args:
            text: Raw field text such as ``*``, ``*/5``, ``1,2,3``, ``10-20/2``.
            min_value: Minimum allowed numeric value for this field.
            max_value: Maximum allowed numeric value for this field.
            sunday_alias: Whether to accept ``7`` as an alias for Sunday (``0``).

        Raises:
            CronParseError: If the field is malformed or out of range.
        """
        self._min = min_value
        self._max = max_value
        self._sunday_alias = sunday_alias
        self.values = self._parse(text)

    def _parse(self, text: str) -> Set[int]:
        """Parse a field string into a set of integers.

        Args:
            text: The textual expression of this field.

        Returns:
            A set of allowed integer values.

        Raises:
            CronParseError: If parsing fails.
        """
        values: Set[int] = set()
        for part in text.split(","):
            part = part.strip()
            if not part:
                raise CronParseError("Empty token in cron field")
            values.update(self._expand_part(part))
        if not values:
            raise CronParseError("Cron field produced no values")
        return values

    def _expand_part(self, token: str) -> Set[int]:
        """Expand one token of a cron field.

        Args:
            token: A token like ``*``, ``*/n``, ``a-b``, ``a-b/n``, or ``a``.

        Returns:
            A set of integer values represented by this token.

        Raises:
            CronParseError: If token syntax is invalid.
        """
        step = 1
        base = token
        if "/" in token:
            base, step_text = token.split("/", 1)
            if not step_text.isdigit():
                raise CronParseError(f"Invalid step value in token: {token}")
            step = int(step_text)
            if step <= 0:
                raise CronParseError(f"Step must be > 0 in token: {token}")

        if base == "*":
            start, end = self._min, self._max
            return set(range(start, end + 1, step))

        if "-" in base:
            start_text, end_text = base.split("-", 1)
            start = self._normalize_value(start_text)
            end = self._normalize_value(end_text)
            if start > end:
                raise CronParseError(f"Invalid range in token: {token}")
            return set(range(start, end + 1, step))

        value = self._normalize_value(base)
        if step != 1:
            raise CronParseError(f"Step not allowed for single value token: {token}")
        return {value}

    def _normalize_value(self, text: str) -> int:
        """Convert one textual integer into a validated numeric value.

        Args:
            text: Numeric text.

        Returns:
            A validated integer in range.

        Raises:
            CronParseError: If value is not numeric or out of range.
        """
        if not text.isdigit():
            raise CronParseError(f"Invalid integer value: {text}")
        value = int(text)
        if self._sunday_alias and value == 7:
            value = 0
        if value < self._min or value > self._max:
            raise CronParseError(
                f"Value {value} out of range [{self._min}, {self._max}]"
            )
        return value


class CronExpression:
    """Represents a cron-like expression and computes matching datetimes.

    Supported formats:
    - 5 fields: minute hour day_of_month month day_of_week (seconds fixed at 0)
    - 6 fields: second minute hour day_of_month month day_of_week
    """

    def __init__(self, expression: str) -> None:
        """Initialize and parse a cron expression.

        Args:
            expression: Cron-like expression string.

        Raises:
            CronParseError: If the expression is malformed.
        """
        self.expression = expression.strip()
        parts = [p for p in self.expression.split() if p]
        if len(parts) == 5:
            second = "0"
            minute, hour, day_of_month, month, day_of_week = parts
        elif len(parts) == 6:
            second, minute, hour, day_of_month, month, day_of_week = parts
        else:
            raise CronParseError(
                "Cron expression must have 5 or 6 fields "
                "(minute hour dom month dow) or (second minute hour dom month dow)"
            )

        self.second = CronField(second, 0, 59)
        self.minute = CronField(minute, 0, 59)
        self.hour = CronField(hour, 0, 23)
        self.day_of_month = CronField(day_of_month, 1, 31)
        self.month = CronField(month, 1, 12)
        self.day_of_week = CronField(day_of_week, 0, 6, sunday_alias=True)

    @staticmethod
    def _cron_weekday(dt: datetime) -> int:
        """Convert datetime weekday to cron convention.

        Args:
            dt: Datetime to evaluate.

        Returns:
            Day-of-week using cron style where Sunday is 0.
        """
        # datetime.weekday(): Monday=0..Sunday=6; cron commonly uses Sunday=0.
        return (dt.weekday() + 1) % 7

    def matches(self, dt: datetime) -> bool:
        """Check whether a datetime matches this cron expression.

        Args:
            dt: Candidate datetime.

        Returns:
            ``True`` if all fields match, otherwise ``False``.
        """
        return (
            dt.second in self.second.values
            and dt.minute in self.minute.values
            and dt.hour in self.hour.values
            and dt.day in self.day_of_month.values
            and dt.month in self.month.values
            and self._cron_weekday(dt) in self.day_of_week.values
        )

    def next_after(self, reference: datetime, max_search_seconds: int = 31_536_000) -> datetime:
        """Compute the next datetime strictly after a reference instant.

        Args:
            reference: Baseline timestamp.
            max_search_seconds: Upper bound for brute-force search horizon.

        Returns:
            The next datetime matching the cron expression.

        Raises:
            RuntimeError: If no matching datetime is found within the search
                horizon.
        """
        candidate = reference.replace(microsecond=0) + timedelta(seconds=1)
        for _ in range(max_search_seconds):
            if self.matches(candidate):
                return candidate
            candidate += timedelta(seconds=1)
        raise RuntimeError("No matching datetime found within search horizon")


@dataclass
class ScheduledTask:
    """Immutable specification plus runtime metadata for a scheduled job."""

    task_id: str
    name: str
    callback: Callable[..., Any]
    priority: int
    args: Tuple[Any, ...] = field(default_factory=tuple)
    kwargs: Dict[str, Any] = field(default_factory=dict)
    run_at: Optional[datetime] = None
    cron_expression: Optional[CronExpression] = None
    simulated_delay: float = 0.0
    is_cancelled: bool = False
    run_count: int = 0

    def is_recurring(self) -> bool:
        """Return whether this task is recurring.

        Returns:
            ``True`` if task uses a cron expression, else ``False``.
        """
        return self.cron_expression is not None


class TaskScheduler:
    """A multi-threaded task scheduler with cron recurrence and JSON logging.

    The scheduler itself runs on an asyncio event loop within a dedicated thread.
    Synchronous task callbacks execute in a thread pool. Asynchronous callbacks
    execute natively on the scheduler loop.
    """

    def __init__(
        self,
        log_file: str,
        *,
        worker_threads: int = 4,
        poll_interval: float = 0.05,
        clock: Optional[Callable[[], datetime]] = None,
    ) -> None:
        """Initialize a scheduler instance.

        Args:
            log_file: Path to structured JSON log output.
            worker_threads: Number of worker threads for sync callbacks.
            poll_interval: Event loop polling interval in seconds.
            clock: Optional clock provider for testing.
        """
        self._logger = JsonLoggerFactory.create(log_file)
        self._executor = ThreadPoolExecutor(max_workers=worker_threads)
        self._poll_interval = poll_interval
        self._clock = clock or datetime.utcnow

        self._tasks: Dict[str, ScheduledTask] = {}
        self._heap: List[Tuple[float, int, int, str]] = []
        self._counter = 0
        self._id_counter = 0

        self._lock = threading.RLock()
        self._running = threading.Event()
        self._ready = threading.Event()
        self._loop: Optional[asyncio.AbstractEventLoop] = None
        self._thread: Optional[threading.Thread] = None

    def start(self) -> None:
        """Start the scheduler thread and event loop.

        Raises:
            RuntimeError: If the scheduler is already running.
        """
        with self._lock:
            if self._running.is_set():
                raise RuntimeError("Scheduler already running")
            self._running.set()
            self._ready.clear()
            self._thread = threading.Thread(target=self._thread_main, name="TaskSchedulerThread", daemon=True)
            self._thread.start()

        # Wait briefly for loop startup so add_task can safely wake the loop.
        if not self._ready.wait(timeout=3):
            raise RuntimeError("Scheduler failed to initialize event loop")

        self._logger.info("Scheduler started", extra={"event": "scheduler_started"})

    def stop(self) -> None:
        """Stop the scheduler and clean up resources."""
        with self._lock:
            if not self._running.is_set():
                return
            self._running.clear()
            loop = self._loop

        if loop is not None:
            loop.call_soon_threadsafe(lambda: None)

        if self._thread is not None:
            self._thread.join(timeout=5)

        self._executor.shutdown(wait=True, cancel_futures=True)
        self._logger.info("Scheduler stopped", extra={"event": "scheduler_stopped"})

        for handler in list(self._logger.handlers):
            handler.flush()
            handler.close()
            self._logger.removeHandler(handler)

    def add_task(
        self,
        name: str,
        callback: Callable[..., Any],
        *,
        priority: int = 100,
        run_at: Optional[datetime] = None,
        cron: Optional[str] = None,
        args: Optional[Iterable[Any]] = None,
        kwargs: Optional[Dict[str, Any]] = None,
        simulated_delay: float = 0.0,
    ) -> str:
        """Schedule a task.

        Args:
            name: Human-readable task name.
            callback: Callable to execute. Can be sync or async.
            priority: Lower values indicate higher priority.
            run_at: One-off execution time (UTC). Required when ``cron`` is not set.
            cron: Cron expression for recurring execution.
            args: Positional callback arguments.
            kwargs: Keyword callback arguments.
            simulated_delay: Artificial async delay applied before callback execution.

        Returns:
            A unique task identifier.

        Raises:
            ValueError: If scheduling options are invalid.
        """
        if run_at is None and cron is None:
            raise ValueError("Either run_at or cron must be provided")
        if simulated_delay < 0:
            raise ValueError("simulated_delay cannot be negative")

        cron_expr = CronExpression(cron) if cron else None
        now = self._clock()

        if cron_expr is not None:
            first_run = cron_expr.next_after(now)
            if run_at is not None:
                first_run = min(first_run, run_at)
        else:
            assert run_at is not None
            first_run = run_at

        with self._lock:
            self._id_counter += 1
            task_id = f"task-{self._id_counter}"
            task = ScheduledTask(
                task_id=task_id,
                name=name,
                callback=callback,
                priority=priority,
                args=tuple(args or ()),
                kwargs=dict(kwargs or {}),
                run_at=first_run,
                cron_expression=cron_expr,
                simulated_delay=simulated_delay,
            )
            self._tasks[task_id] = task
            self._push_task(task)

        self._logger.info(
            "Task added",
            extra={
                "event": "task_added",
                "task_id": task_id,
                "task_name": name,
                "priority": priority,
                "cron": cron,
                "run_at": first_run.isoformat(),
                "simulated_delay": simulated_delay,
            },
        )

        if self._loop is not None:
            self._loop.call_soon_threadsafe(lambda: None)
        return task_id

    def cancel_task(self, task_id: str) -> bool:
        """Cancel a task so it no longer executes.

        Args:
            task_id: Identifier returned by ``add_task``.

        Returns:
            ``True`` if task existed and is now cancelled; otherwise ``False``.
        """
        with self._lock:
            task = self._tasks.get(task_id)
            if task is None:
                return False
            task.is_cancelled = True

        self._logger.info(
            "Task cancelled",
            extra={"event": "task_cancelled", "task_id": task_id, "task_name": task.name},
        )
        return True

    def _thread_main(self) -> None:
        """Run scheduler event loop in dedicated thread."""
        loop = asyncio.new_event_loop()
        self._loop = loop
        asyncio.set_event_loop(loop)
        self._ready.set()
        try:
            loop.run_until_complete(self._run_loop())
        finally:
            pending = asyncio.all_tasks(loop=loop)
            for task in pending:
                task.cancel()
            if pending:
                loop.run_until_complete(asyncio.gather(*pending, return_exceptions=True))
            loop.close()

    def _push_task(self, task: ScheduledTask) -> None:
        """Insert task into internal priority queue.

        Args:
            task: Task instance to enqueue.
        """
        if task.run_at is None:
            return
        self._counter += 1
        heapq.heappush(
            self._heap,
            (task.run_at.timestamp(), task.priority, self._counter, task.task_id),
        )

    async def _run_loop(self) -> None:
        """Main scheduler loop that dispatches due tasks."""
        while self._running.is_set():
            due_tasks = self._pop_due_tasks()
            for task in due_tasks:
                asyncio.create_task(self._execute_task(task))
            await asyncio.sleep(self._poll_interval)

    def _pop_due_tasks(self) -> List[ScheduledTask]:
        """Pop all currently due tasks from the priority queue.

        Returns:
            A list of due, non-cancelled tasks ordered by queue priority.
        """
        now_ts = self._clock().timestamp()
        due: List[ScheduledTask] = []

        with self._lock:
            while self._heap and self._heap[0][0] <= now_ts:
                _, _, _, task_id = heapq.heappop(self._heap)
                task = self._tasks.get(task_id)
                if task is None or task.is_cancelled:
                    continue
                due.append(task)
        return due

    async def _execute_task(self, task: ScheduledTask) -> None:
        """Execute one scheduled task and handle recurrence.

        Args:
            task: The task to execute.
        """
        if task.is_cancelled:
            return

        start = time.perf_counter()

        try:
            self._logger.info(
                "Task execution started",
                extra={
                    "event": "task_started",
                    "task_id": task.task_id,
                    "task_name": task.name,
                    "priority": task.priority,
                    "simulated_delay": task.simulated_delay,
                },
            )

            if task.simulated_delay > 0:
                await asyncio.sleep(task.simulated_delay)

            if asyncio.iscoroutinefunction(task.callback):
                await task.callback(*task.args, **task.kwargs)
            else:
                assert self._loop is not None
                fn = functools.partial(task.callback, *task.args, **task.kwargs)
                await self._loop.run_in_executor(self._executor, fn)

            task.run_count += 1
            duration_ms = (time.perf_counter() - start) * 1000
            self._logger.info(
                "Task execution completed",
                extra={
                    "event": "task_completed",
                    "task_id": task.task_id,
                    "task_name": task.name,
                    "duration_ms": round(duration_ms, 3),
                },
            )
        except Exception as exc:  # pragma: no cover - defensive logging branch
            duration_ms = (time.perf_counter() - start) * 1000
            self._logger.error(
                "Task execution failed",
                extra={
                    "event": "task_failed",
                    "task_id": task.task_id,
                    "task_name": task.name,
                    "duration_ms": round(duration_ms, 3),
                    "error": {
                        "type": type(exc).__name__,
                        "message": str(exc),
                        "traceback": traceback.format_exc(),
                    },
                },
            )
        finally:
            if task.is_recurring() and not task.is_cancelled:
                assert task.cron_expression is not None
                reference = self._clock()
                task.run_at = task.cron_expression.next_after(reference)
                with self._lock:
                    if task.task_id in self._tasks and not task.is_cancelled:
                        self._push_task(task)
                        self._logger.info(
                            "Recurring task rescheduled",
                            extra={
                                "event": "task_rescheduled",
                                "task_id": task.task_id,
                                "task_name": task.name,
                                "run_at": task.run_at.isoformat() if task.run_at else None,
                            },
                        )
            elif not task.is_recurring():
                with self._lock:
                    self._tasks.pop(task.task_id, None)


class TaskSchedulerTests(unittest.TestCase):
    """End-to-end and unit tests for scheduler behavior."""

    def setUp(self) -> None:
        """Create temporary resources required by tests."""
        self._tmpdir = tempfile.TemporaryDirectory()
        self.log_file = os.path.join(self._tmpdir.name, "scheduler.log")

    def tearDown(self) -> None:
        """Release temporary test resources."""
        self._tmpdir.cleanup()

    def _wait_for(self, predicate: Callable[[], bool], timeout: float = 3.0) -> None:
        """Wait until predicate returns True or raise timeout.

        Args:
            predicate: Callable returning completion state.
            timeout: Maximum seconds to wait.

        Raises:
            AssertionError: If timeout is exceeded.
        """
        deadline = time.time() + timeout
        while time.time() < deadline:
            if predicate():
                return
            time.sleep(0.01)
        self.fail("Timed out waiting for condition")

    def _read_json_logs(self) -> List[Dict[str, Any]]:
        """Load all JSON log lines from the scheduler log file.

        Returns:
            List of parsed JSON dictionaries.
        """
        if not os.path.exists(self.log_file):
            return []
        with open(self.log_file, "r", encoding="utf-8") as handle:
            return [json.loads(line) for line in handle if line.strip()]

    def test_cron_expression_matches(self) -> None:
        """Cron parser should match fixed values and wildcard behavior."""
        expr = CronExpression("30 15 10 * * *")
        yes = datetime(2026, 7, 16, 10, 15, 30)
        no = datetime(2026, 7, 16, 10, 15, 31)
        self.assertTrue(expr.matches(yes))
        self.assertFalse(expr.matches(no))

    def test_cron_next_after(self) -> None:
        """next_after should return the nearest valid future instant."""
        expr = CronExpression("*/5 * * * * *")
        reference = datetime(2026, 7, 16, 12, 0, 7)
        expected = datetime(2026, 7, 16, 12, 0, 10)
        self.assertEqual(expr.next_after(reference), expected)

    def test_priority_ordering(self) -> None:
        """Tasks due at the same time should execute by priority."""
        order: List[str] = []
        lock = threading.Lock()

        def record(label: str) -> None:
            with lock:
                order.append(label)

        scheduler = TaskScheduler(self.log_file, poll_interval=0.01)
        scheduler.start()

        when = datetime.utcnow() + timedelta(milliseconds=150)
        scheduler.add_task("low", record, args=("low",), run_at=when, priority=10)
        scheduler.add_task("high", record, args=("high",), run_at=when, priority=1)

        self._wait_for(lambda: len(order) == 2)
        scheduler.stop()

        self.assertEqual(order[0], "high")
        self.assertEqual(order[1], "low")

    def test_simulated_delay_async(self) -> None:
        """Simulated delay should postpone callback execution."""
        observed: List[float] = []
        started = time.perf_counter()

        async def cb() -> None:
            observed.append(time.perf_counter() - started)

        scheduler = TaskScheduler(self.log_file, poll_interval=0.01)
        scheduler.start()
        scheduler.add_task(
            "delayed",
            cb,
            run_at=datetime.utcnow() + timedelta(milliseconds=50),
            simulated_delay=0.2,
            priority=1,
        )

        self._wait_for(lambda: len(observed) == 1)
        scheduler.stop()

        self.assertGreaterEqual(observed[0], 0.2)

    def test_recurring_cron_runs_multiple_times(self) -> None:
        """Recurring cron task should be rescheduled after each run."""
        count = {"value": 0}

        def cb() -> None:
            count["value"] += 1

        scheduler = TaskScheduler(self.log_file, poll_interval=0.01)
        scheduler.start()
        task_id = scheduler.add_task("recurring", cb, cron="*/1 * * * * *", priority=5)

        self._wait_for(lambda: count["value"] >= 2, timeout=4.0)
        self.assertTrue(scheduler.cancel_task(task_id))
        scheduler.stop()

        self.assertGreaterEqual(count["value"], 2)

    def test_json_logs_are_structured(self) -> None:
        """Scheduler should emit valid JSON log entries with required keys."""
        run_marker = {"done": False}

        def cb() -> None:
            run_marker["done"] = True

        scheduler = TaskScheduler(self.log_file, poll_interval=0.01)
        scheduler.start()
        scheduler.add_task("logging", cb, run_at=datetime.utcnow() + timedelta(milliseconds=80))
        self._wait_for(lambda: run_marker["done"])
        scheduler.stop()

        entries = self._read_json_logs()
        self.assertGreater(len(entries), 0)

        required = {"timestamp", "level", "logger", "thread", "message"}
        for entry in entries:
            self.assertTrue(required.issubset(entry.keys()))

        events = {entry.get("event") for entry in entries}
        self.assertIn("task_added", events)
        self.assertIn("task_completed", events)


if __name__ == "__main__":
    unittest.main(verbosity=2)
