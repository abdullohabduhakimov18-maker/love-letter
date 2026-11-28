import { useMemo } from 'react';
import { seededRandom } from '../utils/particleShapes';

function shadows(seed: number, n: number, maxAlpha: number): string {
  const rand = seededRandom(seed);
  return Array.from({ length: n }, () => {
    const x = (rand() * 100).toFixed(2);
    const y = (rand() * 100).toFixed(2);
    const a = (0.25 + rand() * maxAlpha).toFixed(2);
    return `${x}vw ${y}vh 0 0 rgba(255,255,255,${a})`;
  }).join(',');
}

/** Quiet, pure-CSS night sky behind the setup screen. */
export function Starfield() {
  const { still, twinkle } = useMemo(
    () => ({ still: shadows(31, 70, 0.45), twinkle: shadows(77, 26, 0.5) }),
    [],
  );
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className="absolute left-0 top-0 h-px w-px" style={{ boxShadow: still }} />
      <div
        className="absolute left-0 top-0 h-[2px] w-[2px] rounded-full motion-safe:animate-[twinkle_5s_ease-in-out_infinite]"
        style={{ boxShadow: twinkle }}
      />
    </div>
  );
}
