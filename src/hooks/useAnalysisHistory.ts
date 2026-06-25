import { useState, useCallback, useEffect } from 'react';
import type { AnalysisResult } from '../types';

export interface AnalysisHistoryEntry {
  readonly id: string;
  readonly timestamp: number;
  readonly resumeName: string;
  readonly jobTitle: string;
  readonly matchScore: number;
  readonly result: AnalysisResult;
}

const STORAGE_KEY = 'aether_analysis_history';

function loadHistory(): AnalysisHistoryEntry[] {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // corrupted data — reset
  }
  return [];
}

function persistHistory(entries: AnalysisHistoryEntry[]) {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
  } catch {
    // storage full — silently fail
  }
}

export function useAnalysisHistory() {
  const [history, setHistory] = useState<AnalysisHistoryEntry[]>(loadHistory);

  // Sync to sessionStorage on every change
  useEffect(() => {
    persistHistory(history);
  }, [history]);

  const addToHistory = useCallback(
    (resumeName: string, jobDescription: string, result: AnalysisResult) => {
      const jobTitle = extractJobTitle(jobDescription);
      const entry: AnalysisHistoryEntry = {
        id: crypto.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        timestamp: Date.now(),
        resumeName,
        jobTitle,
        matchScore: result.matchScore,
        result,
      };
      setHistory((prev) => [entry, ...prev].slice(0, 20)); // keep last 20
    },
    []
  );

  const clearHistory = useCallback(() => {
    setHistory([]);
    sessionStorage.removeItem(STORAGE_KEY);
  }, []);

  const bestScore = history.length > 0 ? Math.max(...history.map((h) => h.matchScore)) : 0;
  const averageScore =
    history.length > 0 ? Math.round(history.reduce((s, h) => s + h.matchScore, 0) / history.length) : 0;

  return {
    history,
    addToHistory,
    clearHistory,
    bestScore,
    averageScore,
    totalAnalyses: history.length,
  };
}

function extractJobTitle(jd: string): string {
  if (!jd) return 'Untitled Position';
  const firstLine = jd.split('\n')[0].replace(/^position:\s*/i, '').replace(/^title:\s*/i, '').trim();
  return firstLine.length > 60 ? firstLine.substring(0, 57) + '...' : firstLine || 'Untitled Position';
}
