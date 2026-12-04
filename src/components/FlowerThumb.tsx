import { useEffect, useRef } from 'react';
import { sampleFlowerTargets, type FlowerType } from '../utils/flowers';
import type { TargetPoint } from '../utils/particleShapes';

/** Sampling canvas size (the generators scale everything from these). */
const SRC_W = 200;
const SRC_H = 250;
/** Square window cropped around the flower head. */
const CROP = { x: 35, y: 26, size: 130 };
const COUNT = 1700;
const OUT = 160;

const cache = new Map<string, TargetPoint[]>();

function pointsFor(type: FlowerType, tint: number): TargetPoint[] {
  const key = `${type}:${tint}`;
  let pts = cache.get(key);
  if (!pts) {
    pts = sampleFlowerTargets(type, SRC_W, SRC_H, COUNT, tint)
      .slice()
      .sort((a, b) => (a.z ?? 0) - (b.z ?? 0));
    cache.set(key, pts);
  }
  return pts;
}

/** A small static particle portrait of a flower, drawn from the same data as the real bloom. */
export function FlowerThumb({ type, tint = 0, className = '' }: { type: FlowerType; tint?: number; className?: string }) {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = OUT * dpr;
    canvas.height = OUT * dpr;
    const k = (OUT / CROP.size) * dpr;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (const p of pointsFor(type, tint)) {
      const x = (p.x - CROP.x) * k;
      const y = (p.y - CROP.y) * k;
      if (x < -4 || y < -4 || x > canvas.width + 4 || y > canvas.height + 4) continue;
      ctx.fillStyle = `rgb(${p.r},${p.g},${p.b})`;
      ctx.beginPath();
      ctx.arc(x, y, Math.max(0.8 * dpr, p.size * 0.62 * k), 0, Math.PI * 2);
      ctx.fill();
    }
  }, [type, tint]);

  return <canvas ref={ref} className={className} aria-hidden="true" />;
}
