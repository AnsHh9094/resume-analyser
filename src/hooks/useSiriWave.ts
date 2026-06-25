import { useRef, useEffect, useCallback } from 'react';
import type { SiriWaveConfig } from '../types';

const defaultWaves: readonly SiriWaveConfig[] = [
  { amplitude: 1.0, speed: 0.08, color: 'rgba(0, 229, 255, 0.45)', frequency: 6 },
  { amplitude: 0.6, speed: 0.05, color: 'rgba(124, 77, 255, 0.35)', frequency: 5 },
  { amplitude: 0.3, speed: 0.11, color: 'rgba(255, 255, 255, 0.25)', frequency: 8 },
  { amplitude: 0.8, speed: 0.04, color: 'rgba(0, 159, 176, 0.2)', frequency: 4 },
  { amplitude: 0.4, speed: 0.07, color: 'rgba(168, 171, 177, 0.15)', frequency: 7 },
];

export function useSiriWave(waves: readonly SiriWaveConfig[] = defaultWaves) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationRef = useRef<number>(0);
  const phaseRef = useRef<number[]>(waves.map(() => 0));
  const runningRef = useRef(false);

  const resize = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    const ctx = canvas.getContext('2d');
    if (ctx) ctx.scale(dpr, dpr);
  }, []);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas || !runningRef.current) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    ctx.clearRect(0, 0, rect.width, rect.height);
    ctx.globalCompositeOperation = 'screen';

    waves.forEach((w, i) => {
      ctx.beginPath();
      ctx.strokeStyle = w.color;
      ctx.lineWidth = 1.5;

      phaseRef.current[i] = (phaseRef.current[i] || 0) + w.speed;

      for (let x = 0; x < rect.width; x++) {
        const normX = (x / rect.width) * 2 - 1;
        const envelope = Math.pow(1 - Math.pow(normX, 2), 2);
        const y =
          rect.height / 2 +
          Math.sin(normX * w.frequency + phaseRef.current[i]) *
            (rect.height / 3.5) *
            w.amplitude *
            envelope;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    });

    animationRef.current = requestAnimationFrame(() => draw());
  }, [waves]);

  const start = useCallback(() => {
    runningRef.current = true;
    draw();
  }, [draw]);

  const stop = useCallback(() => {
    runningRef.current = false;
    cancelAnimationFrame(animationRef.current);
  }, []);

  useEffect(() => {
    resize();
    window.addEventListener('resize', resize);
    return () => {
      window.removeEventListener('resize', resize);
      stop();
    };
  }, [resize, stop]);

  return { canvasRef, start, stop };
}
