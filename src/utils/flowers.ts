import {
  getChamomileMetrics,
  sampleChamomileTargets,
  seededRandom,
  type TargetPoint,
} from './particleShapes';

export type FlowerType =
  | 'rose'
  | 'peony'
  | 'tulip'
  | 'lily'
  | 'sunflower'
  | 'chamomile'
  | 'sakura'
  | 'lotus'
  | 'poppy'
  | 'lavender';

export interface FlowerOption {
  id: FlowerType;
  label: string;
  /** Short symbolic meaning shown on the picker. */
  meaning: string;
}

export const FLOWER_OPTIONS: FlowerOption[] = [
  { id: 'rose', label: 'Rose', meaning: 'Love' },
  { id: 'peony', label: 'Peony', meaning: 'Romance' },
  { id: 'tulip', label: 'Tulip', meaning: 'Perfect love' },
  { id: 'lily', label: 'Lily', meaning: 'Devotion' },
  { id: 'sunflower', label: 'Sunflower', meaning: 'Adoration' },
  { id: 'chamomile', label: 'Chamomile', meaning: 'Comfort' },
  { id: 'sakura', label: 'Cherry blossom', meaning: 'Fleeting beauty' },
  { id: 'lotus', label: 'Lotus', meaning: 'Renewal' },
  { id: 'poppy', label: 'Poppy', meaning: 'Remembrance' },
  { id: 'lavender', label: 'Lavender', meaning: 'Calm' },
];

type RGB = [number, number, number];
type Rand = () => number;

const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));

const mix = (a: RGB, b: RGB, t: number): RGB => {
  const k = Math.max(0, Math.min(1, t));
  return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
};
const jit = (c: RGB, amt: number, rand: Rand): RGB => [
  c[0] + (rand() - 0.5) * amt,
  c[1] + (rand() - 0.5) * amt,
  c[2] + (rand() - 0.5) * amt,
];
const to255 = (v: number) => Math.max(0, Math.min(255, Math.round(v)));

function distribute(total: number, weights: number[]): number[] {
  const sum = weights.reduce((a, b) => a + b, 0) || 1;
  const out = weights.map((w) => Math.floor((w / sum) * total));
  let rest = total - out.reduce((a, b) => a + b, 0);
  for (let i = 0; rest > 0; i = (i + 1) % out.length, rest--) out[i]++;
  return out;
}

function put(
  targets: TargetPoint[],
  x: number,
  y: number,
  z: number,
  c: RGB,
  size: number,
  role: TargetPoint['role'],
  phase: number,
  grow?: TargetPoint['grow'],
) {
  targets.push({
    x,
    y,
    z,
    r: to255(c[0]),
    g: to255(c[1]),
    b: to255(c[2]),
    size,
    role,
    phase,
    grow,
  });
}

/* ---------- Petal blade (radial petals lying around the flower center) ---------- */

interface Blade {
  angle: number;
  startDist: number;
  length: number;
  halfW: number;
  n: number;
  index: number;
  profile: (u: number) => number;
  z: (u: number, lat: number) => number;
  color: (u: number, lat: number, rand: Rand) => RGB;
  edgeShare?: number;
  size?: number;
  bend?: number;
  /** Return true to discard a sampled point (used for notched petal tips). */
  reject?: (u: number, lat: number) => boolean;
}

function pushBlade(targets: TargetPoint[], rand: Rand, cx: number, cy: number, b: Blade) {
  const cosA = Math.cos(b.angle);
  const sinA = Math.sin(b.angle);
  const perpX = -sinA;
  const perpY = cosA;
  const rim = Math.round(b.n * (b.edgeShare ?? 0.24));

  for (let i = 0; i < b.n; i++) {
    let u: number;
    let lat: number;
    if (i < rim) {
      u = 0.02 + (i / Math.max(1, rim - 1)) * 0.97;
      lat = i % 2 === 0 ? 1 : -1;
    } else {
      u = 0.02 + rand() * 0.97;
      const raw = rand() * 2 - 1;
      lat = Math.sign(raw) * Math.pow(Math.abs(raw), 0.85) * 0.94;
      for (let tries = 0; b.reject && b.reject(u, lat) && tries < 8; tries++) {
        u = 0.02 + rand() * 0.97;
        const again = rand() * 2 - 1;
        lat = Math.sign(again) * Math.pow(Math.abs(again), 0.85) * 0.94;
      }
    }
    const lateral = lat * b.halfW * b.profile(u);
    const dist = b.startDist + u * b.length;
    const bend = Math.sin(u * Math.PI) * (b.bend ?? 0);
    const x = cx + cosA * dist + perpX * (lateral + bend) + (rand() - 0.5) * 0.5;
    const y = cy + sinA * dist + perpY * (lateral + bend) + (rand() - 0.5) * 0.5;
    const z = b.z(u, lat) + (rand() - 0.5) * 0.7;
    put(targets, x, y, z, b.color(u, lat, rand), (b.size ?? 1) * (0.95 + rand() * 0.45), 'petal', 0.2 + u * 0.65, {
      kind: 'petal',
      petalAngle: b.angle,
      petalU: u,
      petalIndex: b.index,
    });
  }
}

/* ---------- Fibonacci disc (flower centers) ---------- */

function pushDisc(
  targets: TargetPoint[],
  rand: Rand,
  cx: number,
  cy: number,
  radius: number,
  n: number,
  zFn: (frac: number) => number,
  colorFn: (frac: number, rand: Rand) => RGB,
  size = 1.25,
) {
  for (let i = 0; i < n; i++) {
    const frac = (i + 0.5) / n;
    const rad = Math.sqrt(frac) * radius;
    const theta = i * GOLDEN_ANGLE;
    put(
      targets,
      cx + Math.cos(theta) * rad + (rand() - 0.5) * 0.6,
      cy + Math.sin(theta) * rad + (rand() - 0.5) * 0.6,
      zFn(frac) + Math.sin(frac * 42) * 0.8,
      colorFn(frac, rand),
      size + (1 - frac) * 0.3 + rand() * 0.3,
      'center',
      frac * 0.4,
      { kind: 'center', centerFrac: frac },
    );
  }
}

/* ---------- Stem + leaves ---------- */

interface LeafSpec {
  tBase: number; // 0 = top of the stem, 1 = bottom
  dir: 1 | -1;
  len: number;
  width: number;
  angle: number; // upward angle in radians (positive = more upright)
  droop: number;
  zDir: number;
  profile?: (u: number) => number;
}

const leafProfile = (u: number) => Math.pow(Math.sin(Math.PI * Math.pow(u, 0.75)), 0.8);

function pushStem(
  targets: TargetPoint[],
  rand: Rand,
  m: ReturnType<typeof getChamomileMetrics>,
  count: number,
  leaves: LeafSpec[],
  opts: { topY?: number; radius?: number } = {},
) {
  const { cx, scale, stemStartY, stemEndY, discRadius } = m;
  const topY = opts.topY ?? stemStartY;
  const radius = opts.radius ?? 2.4;
  const [mainCount, leafCount] = distribute(count, [0.42, 0.58]);
  const curveX = (t: number) => cx + Math.sin(t * Math.PI * 1.15) * (scale * 0.08);
  const stemZ = (t: number) => -discRadius * 0.45 - Math.sin(t * Math.PI) * 10;

  for (let i = 0; i < mainCount; i++) {
    const t = i / Math.max(1, mainCount - 1);
    const ang = rand() * Math.PI * 2;
    const rad = (1 - t * 0.22) * radius * (0.45 + rand() * 0.55);
    const light = 0.5 + 0.5 * Math.sin(ang);
    put(
      targets,
      curveX(t) + Math.cos(ang) * rad,
      topY + t * (stemEndY - topY) + (rand() - 0.5) * 0.7,
      stemZ(t) + Math.sin(ang) * rad,
      [72 + light * 34, 164 + light * 52, 84 + light * 34],
      1.0 + light * 0.4,
      'stem',
      0.45 + t * 0.45,
      { kind: 'stem', stemProgress: 1 - t },
    );
  }

  const per = distribute(leafCount, leaves.map((l) => l.len * l.width));
  leaves.forEach((lf, li) => {
    const baseX = curveX(lf.tBase);
    const baseY = topY + lf.tBase * (stemEndY - topY);
    const baseZ = stemZ(lf.tBase);
    const spine = lf.dir === 1 ? -lf.angle : Math.PI + lf.angle;
    const perpX = -Math.sin(spine);
    const perpY = Math.cos(spine);
    const prof = lf.profile ?? leafProfile;

    for (let i = 0; i < per[li]; i++) {
      const rib = i % 9 === 0;
      const u = 0.03 + rand() * 0.96;
      const lat = rib ? 0 : Math.sign(rand() - 0.5) * Math.pow(rand(), 0.8);
      const w = lf.width * prof(u);
      const sx = baseX + Math.cos(spine) * u * lf.len;
      const sy = baseY + Math.sin(spine) * u * lf.len + Math.pow(u, 1.8) * lf.droop;
      const shade = 0.8 + rand() * 0.3 + (rib ? 0.25 : 0);
      put(
        targets,
        sx + perpX * lat * w + (rand() - 0.5) * 0.4,
        sy + perpY * lat * w + (rand() - 0.5) * 0.4,
        baseZ + lf.zDir * u * 14 + lat * 3 + (rand() - 0.5) * 0.6,
        [Math.min(255, 78 * shade), Math.min(255, 160 * shade), Math.min(255, 88 * shade)],
        rib ? 1.05 : 0.85 + rand() * 0.3,
        'stem',
        0.55 + u * 0.4,
        { kind: 'leaf', stemProgress: 1 - lf.tBase, attachX: baseX, attachY: baseY },
      );
    }
  });
}

/* ---------- Rose ---------- */

function sampleRose(w: number, h: number, count: number): TargetPoint[] {
  const rand = seededRandom(5521);
  const m = getChamomileMetrics(w, h);
  const { cx, scale, flowerCY, discRadius } = m;
  const targets: TargetPoint[] = [];

  const stemCount = Math.round(count * 0.17);
  const centerCount = Math.round(count * 0.07);
  const petalTotal = count - stemCount - centerCount;

  const N = 22;
  const specs = Array.from({ length: N }, (_, i) => {
    const t = i / (N - 1);
    return {
      t,
      length: scale * (0.56 - 0.44 * t),
      halfW: scale * (0.22 - 0.15 * t),
      angle: i * GOLDEN_ANGLE - Math.PI / 2,
    };
  });
  const per = distribute(petalTotal, specs.map((s) => s.length * s.halfW));

  const roundProfile = (u: number) =>
    u < 0.6 ? 0.3 + 0.7 * (u / 0.6) : Math.sqrt(Math.max(0, 1 - Math.pow((u - 0.6) / 0.4, 2)));

  specs.forEach((s, i) => {
    const t = s.t;
    pushBlade(targets, rand, cx, flowerCY, {
      angle: s.angle,
      startDist: scale * 0.05 * (1 - t),
      length: s.length,
      halfW: s.halfW,
      n: per[i],
      index: i,
      profile: roundProfile,
      z: (u, lat) =>
        -8 + t * 34 + (4 + 16 * t) * Math.sin(u * Math.PI * 0.7) - (1 - t) * u * u * 14 + lat * lat * (4 + 8 * t),
      color: (u, lat, r) => {
        const dark: RGB = [118, 8, 34];
        const bright: RGB = mix([208, 24, 54], [150, 10, 40], t * 0.6);
        let c = mix(dark, bright, Math.pow(u, 0.7));
        if (Math.abs(lat) > 0.9 || u > 0.93) c = mix(c, [240, 84, 104], 0.3);
        return jit(c, 16, r);
      },
      edgeShare: 0.2,
      size: 1.05,
    });
  });

  pushDisc(
    targets,
    rand,
    cx,
    flowerCY,
    discRadius * 0.55,
    centerCount,
    (f) => 40 + (1 - f) * 4,
    (f, r) => jit(mix([160, 12, 44], [92, 6, 28], f), 14, r),
    1.15,
  );

  pushStem(targets, rand, m, stemCount, [
    { tBase: 0.4, dir: -1, len: scale * 0.42, width: scale * 0.15, angle: 0.5, droop: scale * 0.12, zDir: 0.8 },
    { tBase: 0.62, dir: 1, len: scale * 0.4, width: scale * 0.14, angle: 0.45, droop: scale * 0.12, zDir: -0.8 },
    { tBase: 0.8, dir: -1, len: scale * 0.32, width: scale * 0.12, angle: 0.4, droop: scale * 0.1, zDir: 0.6 },
  ]);

  return finalize(targets, count, rand);
}

/* ---------- Lily ---------- */

function sampleLily(w: number, h: number, count: number): TargetPoint[] {
  const rand = seededRandom(7303);
  const m = getChamomileMetrics(w, h);
  const { cx, scale, flowerCY } = m;
  const targets: TargetPoint[] = [];

  const stemCount = Math.round(count * 0.17);
  const centerCount = Math.round(count * 0.14);
  const petalTotal = count - stemCount - centerCount;

  const per = distribute(petalTotal, [1, 1, 1, 1.1, 1.1, 1.1]);
  const lanceolate = (u: number) => Math.pow(Math.sin(Math.PI * Math.pow(u, 0.6)), 0.8);

  for (let k = 0; k < 6; k++) {
    const inner = k >= 3;
    const angle = (k % 3) * ((Math.PI * 2) / 3) - Math.PI / 2 + (inner ? Math.PI / 3 : 0);
    pushBlade(targets, rand, cx, flowerCY, {
      angle,
      startDist: scale * 0.03,
      length: scale * (inner ? 0.66 : 0.62),
      halfW: scale * (inner ? 0.17 : 0.14),
      n: per[k],
      index: k,
      profile: lanceolate,
      z: (u, lat) =>
        (inner ? 3 : 0) + 10 * Math.sin(u * Math.PI * 0.55) - 22 * Math.pow(u, 2.2) + 3 * (1 - Math.abs(lat)),
      color: (u, lat, r) => {
        let c = mix([255, 244, 248], [255, 232, 240], u);
        c = mix(c, [236, 124, 168], Math.max(0, 1 - Math.abs(lat) * 3.2) * 0.75 * (0.35 + u * 0.65));
        if (u < 0.2) c = mix(c, [204, 224, 110], 1 - u / 0.2);
        if (u > 0.1 && u < 0.58 && Math.abs(lat) > 0.25 && r() < 0.07) c = [168, 40, 100];
        return jit(c, 10, r);
      },
      edgeShare: 0.2,
      bend: (k % 2 === 0 ? 1 : -1) * 1.2,
    });
  }

  // Stamens (filament + anther) and a longer pistil
  const [filCount, antherCount, pistilCount] = distribute(centerCount, [0.5, 0.3, 0.2]);
  const filEach = distribute(filCount, new Array(6).fill(1));
  const antEach = distribute(antherCount, new Array(6).fill(1));
  for (let s = 0; s < 6; s++) {
    const a = (s / 6) * Math.PI * 2 - Math.PI / 2 + Math.PI / 6;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    const len = scale * 0.46;
    for (let i = 0; i < filEach[s]; i++) {
      const u = i / Math.max(1, filEach[s] - 1);
      put(targets, cx + ca * len * u, flowerCY + sa * len * u, 10 + Math.sin(u * Math.PI) * 14 + u * 8,
        jit([226, 236, 200], 14, rand), 0.95, 'center', u * 0.3, { kind: 'center', centerFrac: u });
    }
    for (let i = 0; i < antEach[s]; i++) {
      const u = rand();
      const ox = (rand() - 0.5) * scale * 0.05;
      put(targets, cx + ca * (len + u * scale * 0.09) + ox * -sa, flowerCY + sa * (len + u * scale * 0.09) + ox * ca,
        20 + rand() * 4, jit([200, 94, 30], 24, rand), 1.45 + rand() * 0.4, 'center', 0.3, { kind: 'center', centerFrac: 0.6 });
    }
  }
  for (let i = 0; i < pistilCount; i++) {
    const u = i / Math.max(1, pistilCount - 1);
    const reach = scale * 0.52 * u;
    put(targets, cx + reach * 0.15 + (rand() - 0.5) * 0.8, flowerCY - reach * 0.55 + (rand() - 0.5) * 0.8,
      14 + u * 18, u > 0.88 ? jit([196, 218, 90], 20, rand) : jit([170, 205, 120], 18, rand),
      u > 0.88 ? 1.6 : 1.1, 'center', 0.2, { kind: 'center', centerFrac: 0.3 });
  }

  pushStem(targets, rand, m, stemCount, [
    { tBase: 0.4, dir: -1, len: scale * 0.62, width: scale * 0.06, angle: 0.55, droop: scale * 0.16, zDir: 0.7 },
    { tBase: 0.55, dir: 1, len: scale * 0.6, width: scale * 0.06, angle: 0.5, droop: scale * 0.16, zDir: -0.7 },
    { tBase: 0.74, dir: -1, len: scale * 0.5, width: scale * 0.055, angle: 0.4, droop: scale * 0.14, zDir: 0.6 },
    { tBase: 0.86, dir: 1, len: scale * 0.42, width: scale * 0.05, angle: 0.35, droop: scale * 0.12, zDir: -0.6 },
  ]);

  return finalize(targets, count, rand);
}

/* ---------- Tulip (upright cup, seen from the side) ---------- */

function sampleTulip(w: number, h: number, count: number): TargetPoint[] {
  const rand = seededRandom(3187);
  const m = getChamomileMetrics(w, h);
  const { cx, scale, flowerCY } = m;
  const targets: TargetPoint[] = [];

  const H = scale * 0.84;
  const Rmax = scale * 0.31;
  const baseY = flowerCY + H * 0.5;

  const stemCount = Math.round(count * 0.2);
  const petalTotal = count - stemCount;
  const per = distribute(petalTotal, [1.1, 1.1, 1.1, 0.9, 0.9, 0.9]);

  const bulge = (v: number) => Math.pow(Math.sin(Math.PI * Math.min(1, Math.pow(v, 0.75) * 0.92)), 0.7);
  const widthAt = (v: number) =>
    v < 0.5 ? 0.55 + 0.45 * Math.pow(v / 0.5, 0.8) : Math.pow(Math.cos(((v - 0.5) / 0.5) * Math.PI * 0.5), 0.7);

  for (let k = 0; k < 6; k++) {
    const inner = k >= 3;
    const phi0 = (k % 3) * ((Math.PI * 2) / 3) + (inner ? Math.PI / 3 : 0) + 0.35;
    const halfAz = inner ? 1.05 : 1.14;
    const radScale = inner ? 0.93 : 1;
    const rim = Math.round(per[k] * 0.2);

    for (let i = 0; i < per[k]; i++) {
      let v: number;
      let lat: number;
      if (i < rim) {
        v = 0.02 + (i / Math.max(1, rim - 1)) * 0.97;
        lat = i % 2 === 0 ? 1 : -1;
      } else {
        v = 0.02 + rand() * 0.97;
        const raw = rand() * 2 - 1;
        lat = Math.sign(raw) * Math.pow(Math.abs(raw), 0.85) * 0.95;
      }
      const phi = phi0 + lat * halfAz * widthAt(v);
      const r = Rmax * radScale * (0.2 + 0.8 * bulge(v)) + (inner ? 0 : Math.pow(v, 3) * scale * 0.05);
      const x = cx + Math.cos(phi) * r + (rand() - 0.5) * 0.5;
      const z = Math.sin(phi) * r + (rand() - 0.5) * 0.6;
      const y = baseY - v * H + (rand() - 0.5) * 0.5;

      const facing = 0.84 + 0.22 * Math.sin(phi);
      let c = mix([206, 28, 58], [255, 104, 118], Math.pow(v, 0.8));
      if (Math.abs(lat) > 0.88) c = mix(c, [255, 196, 204], 0.45);
      if (v < 0.12) c = mix(c, [236, 214, 120], 1 - v / 0.12);
      c = jit([c[0] * facing, c[1] * facing, c[2] * facing], 14, rand);

      put(targets, x, y, z, c, 1.0 + rand() * 0.5, 'petal', 0.2 + v * 0.6, {
        kind: 'petal',
        petalAngle: -Math.PI / 2,
        petalU: v,
        petalIndex: k,
      });
    }
  }

  pushStem(
    targets,
    rand,
    m,
    stemCount,
    [
      { tBase: 0.5, dir: -1, len: scale * 0.82, width: scale * 0.11, angle: 0.95, droop: scale * 0.3, zDir: 0.8 },
      { tBase: 0.64, dir: 1, len: scale * 0.76, width: scale * 0.1, angle: 0.9, droop: scale * 0.28, zDir: -0.8 },
    ],
    { topY: baseY - 3, radius: 2.6 },
  );

  return finalize(targets, count, rand);
}

/* ---------- Sunflower ---------- */

function sampleSunflower(w: number, h: number, count: number): TargetPoint[] {
  const rand = seededRandom(6619);
  const m = getChamomileMetrics(w, h);
  const { cx, scale, flowerCY } = m;
  const targets: TargetPoint[] = [];

  const stemCount = Math.round(count * 0.2);
  const centerCount = Math.round(count * 0.2);
  const petalTotal = count - stemCount - centerCount;
  const R = scale * 0.38;

  pushDisc(
    targets,
    rand,
    cx,
    flowerCY,
    R,
    centerCount,
    (f) => Math.pow(Math.max(0, 1 - f * 0.9), 0.6) * 9 + 2,
    (f, r) => {
      if (f > 0.84) return jit([176, 112, 24], 30, r);
      const c = mix([54, 32, 14], [112, 68, 22], f);
      return r() < 0.06 ? jit([196, 140, 40], 20, r) : jit(c, 12, r);
    },
    1.2,
  );

  const rings = [
    { count: 14, offset: 0, len: 0.5, z0: -2, half: 0.085, idxBase: 0 },
    { count: 14, offset: Math.PI / 14, len: 0.45, z0: 5, half: 0.08, idxBase: 14 },
  ];
  const ringPer = distribute(petalTotal, [1.05, 0.95]);
  const pointed = (u: number) => Math.pow(Math.sin(Math.PI * Math.pow(u, 0.7)), 0.7);

  rings.forEach((ring, ri) => {
    const each = distribute(ringPer[ri], new Array(ring.count).fill(1));
    for (let p = 0; p < ring.count; p++) {
      pushBlade(targets, rand, cx, flowerCY, {
        angle: (p / ring.count) * Math.PI * 2 - Math.PI / 2 + ring.offset,
        startDist: R * 0.9,
        length: scale * ring.len,
        halfW: scale * ring.half,
        n: each[p],
        index: ring.idxBase + p,
        profile: pointed,
        z: (u, lat) => ring.z0 + 4 * Math.sin(u * Math.PI * 0.6) - 9 * Math.pow(u, 1.8) + 2 * (1 - Math.abs(lat)),
        color: (u, lat, r) => {
          let c = mix([240, 150, 14], [255, 212, 38], Math.pow(u, 0.8));
          c = mix(c, [236, 138, 12], Math.max(0, 1 - Math.abs(lat) * 4) * 0.35);
          return jit(c, 12, r);
        },
        edgeShare: 0.22,
      });
    }
  });

  pushStem(
    targets,
    rand,
    m,
    stemCount,
    [
      { tBase: 0.38, dir: -1, len: scale * 0.55, width: scale * 0.24, angle: 0.4, droop: scale * 0.2, zDir: 0.8, profile: (u) => Math.pow(Math.sin(Math.PI * Math.pow(u, 0.7)), 0.6) },
      { tBase: 0.6, dir: 1, len: scale * 0.5, width: scale * 0.22, angle: 0.35, droop: scale * 0.2, zDir: -0.8, profile: (u) => Math.pow(Math.sin(Math.PI * Math.pow(u, 0.7)), 0.6) },
    ],
    { radius: 3.4 },
  );

  return finalize(targets, count, rand);
}


/* ---------- Peony (full, ruffled, layered) ---------- */

function samplePeony(w: number, h: number, count: number): TargetPoint[] {
  const rand = seededRandom(8123);
  const m = getChamomileMetrics(w, h);
  const { cx, scale, flowerCY, discRadius } = m;
  const targets: TargetPoint[] = [];

  const stemCount = Math.round(count * 0.16);
  const centerCount = Math.round(count * 0.05);
  const petalTotal = count - stemCount - centerCount;

  const N = 21;
  const specs = Array.from({ length: N }, (_, i) => {
    const t = i / (N - 1);
    return {
      t,
      length: scale * (0.6 - 0.47 * t),
      halfW: scale * (0.27 - 0.18 * t),
      angle: i * GOLDEN_ANGLE - Math.PI / 2,
    };
  });
  const per = distribute(petalTotal, specs.map((s) => s.length * s.halfW));
  const roundProfile = (u: number) =>
    u < 0.6 ? 0.3 + 0.7 * (u / 0.6) : Math.sqrt(Math.max(0, 1 - Math.pow((u - 0.6) / 0.4, 2)));

  specs.forEach((s, i) => {
    const t = s.t;
    const phase = i * 1.7;
    pushBlade(targets, rand, cx, flowerCY, {
      angle: s.angle,
      startDist: scale * 0.04 * (1 - t),
      length: s.length,
      halfW: s.halfW,
      n: per[i],
      index: i,
      profile: roundProfile,
      z: (u, lat) =>
        -10 +
        t * 38 +
        (3 + 12 * t) * Math.sin(u * Math.PI * 0.7) -
        (1 - t) * u * u * 12 +
        Math.sin(lat * 4 + phase) * (1.2 + 1.2 * (1 - t)) * u +
        lat * lat * (3 + 6 * t),
      color: (u, lat, r) => {
        let c = mix([255, 198, 218], [228, 100, 152], Math.pow(t, 0.8));
        c = mix(c, [204, 70, 126], (1 - u) * 0.5 * (0.4 + t));
        if (Math.abs(lat) > 0.88 || u > 0.93) c = mix(c, [255, 232, 242], 0.38);
        return jit(c, 14, r);
      },
      edgeShare: 0.3,
      size: 1.12,
    });
  });

  pushDisc(
    targets,
    rand,
    cx,
    flowerCY,
    discRadius * 0.4,
    centerCount,
    (f) => 52 + (1 - f) * 4,
    (f, r) => jit(mix([244, 190, 84], [212, 92, 132], f), 16, r),
    1.1,
  );

  pushStem(targets, rand, m, stemCount, [
    { tBase: 0.4, dir: -1, len: scale * 0.44, width: scale * 0.16, angle: 0.5, droop: scale * 0.12, zDir: 0.8 },
    { tBase: 0.62, dir: 1, len: scale * 0.42, width: scale * 0.15, angle: 0.45, droop: scale * 0.12, zDir: -0.8 },
    { tBase: 0.8, dir: -1, len: scale * 0.34, width: scale * 0.12, angle: 0.4, droop: scale * 0.1, zDir: 0.6 },
  ]);

  return finalize(targets, count, rand);
}

/* ---------- Cherry blossom (five notched petals, long stamens) ---------- */

function sampleSakura(w: number, h: number, count: number): TargetPoint[] {
  const rand = seededRandom(2741);
  const m = getChamomileMetrics(w, h);
  const { cx, scale, flowerCY } = m;
  const targets: TargetPoint[] = [];

  const stemCount = Math.round(count * 0.16);
  const centerCount = Math.round(count * 0.12);
  const petalTotal = count - stemCount - centerCount;
  const per = distribute(petalTotal, [1, 1, 1, 1, 1]);

  const profile = (u: number) =>
    u < 0.5 ? 0.28 + 0.72 * Math.pow(u / 0.5, 0.8) : 1 - 0.36 * Math.pow((u - 0.5) / 0.5, 2);

  for (let k = 0; k < 5; k++) {
    pushBlade(targets, rand, cx, flowerCY, {
      angle: (k * Math.PI * 2) / 5 - Math.PI / 2,
      startDist: scale * 0.03,
      length: scale * 0.62,
      halfW: scale * 0.25,
      n: per[k],
      index: k,
      profile,
      z: (u, lat) => 4 + 8 * Math.sin(u * Math.PI * 0.5) - 10 * u * u + (k % 2 ? 1 : -1) * 1.4 * lat,
      reject: (u, lat) => u > 0.86 && Math.abs(lat) < ((u - 0.86) / 0.14) * 0.42,
      color: (u, lat, r) => {
        let c = mix([255, 238, 244], [255, 188, 212], Math.pow(u, 0.9));
        const vein = Math.max(0, 1 - u / 0.34);
        c = mix(c, [228, 92, 148], vein * 0.65 * (1 - Math.abs(lat) * 0.5));
        if (Math.abs(lat) > 0.9) c = mix(c, [255, 244, 248], 0.35);
        return jit(c, 10, r);
      },
      edgeShare: 0.22,
    });
  }

  const [filCount, antCount, discCount] = distribute(centerCount, [0.55, 0.25, 0.2]);
  const stamens = 18;
  const filEach = distribute(filCount, new Array(stamens).fill(1));
  const antEach = distribute(antCount, new Array(stamens).fill(1));
  for (let s = 0; s < stamens; s++) {
    const a = s * GOLDEN_ANGLE;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    const len = scale * (0.17 + 0.11 * (((s * 7) % 5) / 5));
    for (let i = 0; i < filEach[s]; i++) {
      const u = i / Math.max(1, filEach[s] - 1);
      put(targets, cx + ca * len * u, flowerCY + sa * len * u, 7 + u * 10,
        jit([250, 176, 198], 16, rand), 0.95, 'center', u * 0.3, { kind: 'center', centerFrac: u });
    }
    for (let i = 0; i < antEach[s]; i++) {
      put(targets, cx + ca * len + (rand() - 0.5) * 3.2, flowerCY + sa * len + (rand() - 0.5) * 3.2,
        17 + rand() * 3, jit([186, 38, 74], 22, rand), 1.5 + rand() * 0.3, 'center', 0.35, { kind: 'center', centerFrac: 0.6 });
    }
  }
  pushDisc(targets, rand, cx, flowerCY, scale * 0.045, discCount, () => 6,
    (_f, r) => jit([204, 226, 140], 12, r), 1.2);

  pushStem(targets, rand, m, stemCount, [
    { tBase: 0.45, dir: -1, len: scale * 0.38, width: scale * 0.1, angle: 0.5, droop: scale * 0.1, zDir: 0.7 },
    { tBase: 0.66, dir: 1, len: scale * 0.36, width: scale * 0.1, angle: 0.45, droop: scale * 0.1, zDir: -0.7 },
    { tBase: 0.84, dir: -1, len: scale * 0.3, width: scale * 0.09, angle: 0.4, droop: scale * 0.08, zDir: 0.6 },
  ]);

  return finalize(targets, count, rand);
}

/* ---------- Lotus (layered pointed petals around a seed pod) ---------- */

function sampleLotus(w: number, h: number, count: number): TargetPoint[] {
  const rand = seededRandom(5057);
  const m = getChamomileMetrics(w, h);
  const { cx, scale, flowerCY, discRadius } = m;
  const targets: TargetPoint[] = [];

  const stemCount = Math.round(count * 0.17);
  const centerCount = Math.round(count * 0.14);
  const petalTotal = count - stemCount - centerCount;

  const layers = [
    { n: 7, off: 0, len: 0.66, hw: 0.15, z0: -4, lift: 10 },
    { n: 7, off: Math.PI / 7, len: 0.58, hw: 0.145, z0: 4, lift: 16 },
    { n: 5, off: Math.PI / 5, len: 0.48, hw: 0.14, z0: 12, lift: 24 },
  ];
  const blades: Array<{ layer: number; k: number; weight: number }> = [];
  layers.forEach((l, li) => {
    for (let k = 0; k < l.n; k++) blades.push({ layer: li, k, weight: l.len * l.hw });
  });
  const per = distribute(petalTotal, blades.map((b) => b.weight));
  const profile = (u: number) => Math.pow(Math.sin(Math.PI * Math.pow(u, 0.7)), 0.6);

  blades.forEach((b, i) => {
    const l = layers[b.layer];
    pushBlade(targets, rand, cx, flowerCY, {
      angle: (b.k * Math.PI * 2) / l.n - Math.PI / 2 + l.off,
      startDist: scale * 0.12,
      length: scale * l.len,
      halfW: scale * l.hw,
      n: per[i],
      index: i,
      profile,
      z: (u, lat) => l.z0 + l.lift * Math.sin(u * Math.PI * 0.45) - 6 * u * u + 2 * (1 - Math.abs(lat)),
      color: (u, lat, r) => {
        let c = mix([255, 248, 240], [246, 152, 192], Math.pow(u, 1.2));
        if (u > 0.8) c = mix(c, [236, 108, 168], ((u - 0.8) / 0.2) * 0.4);
        c = mix(c, [255, 240, 246], b.layer * 0.1);
        if (Math.abs(lat) > 0.9) c = mix(c, [255, 236, 244], 0.3);
        return jit(c, 10, r);
      },
      edgeShare: 0.34,
      size: 1.1,
    });
  });

  const [podCount, stamenCount] = distribute(centerCount, [0.55, 0.45]);
  pushDisc(targets, rand, cx, flowerCY, discRadius * 0.68, podCount, () => 34,
    (f, r) => (r() < 0.1 ? jit([122, 152, 62], 14, r) : jit(mix([216, 214, 100], [190, 200, 90], f), 14, r)), 1.25);
  for (let i = 0; i < stamenCount; i++) {
    const a = rand() * Math.PI * 2;
    const rr = scale * (0.17 + rand() * 0.13);
    put(targets, cx + Math.cos(a) * rr, flowerCY + Math.sin(a) * rr, 24 + rand() * 6,
      jit([250, 208, 72], 18, rand), 1.2 + rand() * 0.3, 'center', 0.3, { kind: 'center', centerFrac: 0.5 });
  }

  const leaf = (u: number) => Math.pow(Math.sin(Math.PI * Math.pow(u, 0.7)), 0.6);
  pushStem(
    targets,
    rand,
    m,
    stemCount,
    [
      { tBase: 0.5, dir: -1, len: scale * 0.6, width: scale * 0.26, angle: 0.3, droop: scale * 0.2, zDir: 0.8, profile: leaf },
      { tBase: 0.72, dir: 1, len: scale * 0.55, width: scale * 0.24, angle: 0.25, droop: scale * 0.2, zDir: -0.8, profile: leaf },
    ],
    { radius: 3 },
  );

  return finalize(targets, count, rand);
}

/* ---------- Poppy (four silky petals, dark blotch, black stamens) ---------- */

function samplePoppy(w: number, h: number, count: number): TargetPoint[] {
  const rand = seededRandom(9031);
  const m = getChamomileMetrics(w, h);
  const { cx, scale, flowerCY } = m;
  const targets: TargetPoint[] = [];

  const stemCount = Math.round(count * 0.17);
  const centerCount = Math.round(count * 0.1);
  const petalTotal = count - stemCount - centerCount;

  const layers = [
    { off: 0, len: 0.55, hw: 0.34, z0: -2, lift: 8 },
    { off: Math.PI / 4, len: 0.5, hw: 0.3, z0: 8, lift: 14 },
  ];
  const blades: Array<{ layer: number; k: number }> = [];
  layers.forEach((_, li) => {
    for (let k = 0; k < 4; k++) blades.push({ layer: li, k });
  });
  const per = distribute(petalTotal, blades.map((b) => layers[b.layer].len * layers[b.layer].hw));
  const profile = (u: number) =>
    u < 0.5 ? 0.45 + 0.55 * Math.pow(u / 0.5, 0.7) : Math.sqrt(Math.max(0, 1 - Math.pow((u - 0.5) / 0.5, 2)));

  blades.forEach((b, i) => {
    const l = layers[b.layer];
    pushBlade(targets, rand, cx, flowerCY, {
      angle: (b.k * Math.PI) / 2 + l.off - Math.PI / 2,
      startDist: scale * 0.03,
      length: scale * l.len,
      halfW: scale * l.hw,
      n: per[i],
      index: i,
      profile,
      z: (u, lat) => l.z0 + l.lift * Math.sin(u * Math.PI * 0.5) - 8 * u * u + Math.sin(lat * 7 + u * 5 + i) * 2.4 * u,
      color: (u, lat, r) => {
        let c = mix([226, 40, 28], [244, 88, 40], Math.pow(u, 0.8));
        const blotch = Math.max(0, 1 - u / 0.3) * Math.max(0, 1 - Math.abs(lat) / 0.75);
        c = mix(c, [26, 8, 22], blotch * 0.9);
        if (Math.abs(lat) > 0.9 || u > 0.94) c = mix(c, [255, 124, 84], 0.3);
        return jit(c, 14, r);
      },
      edgeShare: 0.2,
    });
  });

  const [podCount, stamenCount] = distribute(centerCount, [0.45, 0.55]);
  pushDisc(targets, rand, cx, flowerCY, scale * 0.085, podCount, () => 22,
    (_f, r) => (r() < 0.12 ? jit([186, 200, 120], 14, r) : jit([138, 158, 76], 14, r)), 1.25);
  for (let i = 0; i < stamenCount; i++) {
    const a = rand() * Math.PI * 2;
    const rr = scale * (0.12 + rand() * 0.1);
    put(targets, cx + Math.cos(a) * rr, flowerCY + Math.sin(a) * rr, 14 + rand() * 6,
      rand() < 0.15 ? jit([210, 200, 120], 20, rand) : jit([30, 18, 44], 18, rand),
      1.1 + rand() * 0.3, 'center', 0.3, { kind: 'center', centerFrac: 0.5 });
  }

  pushStem(targets, rand, m, stemCount, [
    { tBase: 0.45, dir: -1, len: scale * 0.5, width: scale * 0.07, angle: 0.5, droop: scale * 0.14, zDir: 0.7 },
    { tBase: 0.66, dir: 1, len: scale * 0.46, width: scale * 0.07, angle: 0.45, droop: scale * 0.14, zDir: -0.7 },
    { tBase: 0.84, dir: -1, len: scale * 0.38, width: scale * 0.06, angle: 0.4, droop: scale * 0.12, zDir: 0.6 },
  ]);

  return finalize(targets, count, rand);
}

/* ---------- Lavender (three flower spikes of whorled florets) ---------- */

function sampleLavender(w: number, h: number, count: number): TargetPoint[] {
  const rand = seededRandom(4409);
  const m = getChamomileMetrics(w, h);
  const { cx, scale, flowerCY, stemEndY } = m;
  const targets: TargetPoint[] = [];

  const topY = flowerCY - scale * 0.62;
  const stemCount = Math.round(count * 0.17);
  const petalTotal = count - stemCount;
  const sideStemN = Math.floor(stemCount * 0.11);
  const mainStemN = stemCount - sideStemN * 2;

  const mainX = (y: number) => {
    const t = (y - topY) / (stemEndY - topY);
    return cx + Math.sin(t * Math.PI * 1.15) * (scale * 0.08);
  };

  pushStem(
    targets,
    rand,
    m,
    mainStemN,
    [
      { tBase: 0.72, dir: -1, len: scale * 0.55, width: scale * 0.045, angle: 0.6, droop: scale * 0.12, zDir: 0.6 },
      { tBase: 0.82, dir: 1, len: scale * 0.5, width: scale * 0.045, angle: 0.55, droop: scale * 0.12, zDir: -0.6 },
      { tBase: 0.9, dir: -1, len: scale * 0.42, width: scale * 0.04, angle: 0.5, droop: scale * 0.1, zDir: 0.5 },
    ],
    { topY, radius: 2.0 },
  );

  // Side sprigs branch off the main stem and curve outwards.
  const jy = topY + 0.5 * (stemEndY - topY);
  const jx = mainX(jy);
  const sides = [
    { tx: cx - scale * 0.36, ty: flowerCY - scale * 0.2 },
    { tx: cx + scale * 0.36, ty: flowerCY - scale * 0.12 },
  ].map((sd) => ({
    ...sd,
    at: (s: number) => ({
      x: jx + (sd.tx - jx) * (1 - Math.pow(1 - s, 1.8)),
      y: jy + (sd.ty - jy) * s,
    }),
  }));

  sides.forEach((sd) => {
    for (let i = 0; i < sideStemN; i++) {
      const s = i / Math.max(1, sideStemN - 1);
      const pt = sd.at(s);
      const sp = Math.max(0, Math.min(1, (stemEndY - pt.y) / (stemEndY - topY)));
      const g = 0.7 + rand() * 0.3;
      put(targets, pt.x + (rand() - 0.5) * 2, pt.y + (rand() - 0.5) * 0.8, -6 + (rand() - 0.5) * 3,
        [78 * g, 156 * g, 92 * g], 1.0, 'stem', 0.5 + s * 0.4, { kind: 'stem', stemProgress: sp });
    }
  });

  const spikes = [
    {
      weight: 0.46,
      whorls: 17,
      rMax: scale * 0.075,
      axis: (s: number) => {
        const y = topY + scale * 0.82 + (scale * 0.03 - scale * 0.82) * s;
        return { x: mainX(y), y };
      },
    },
    { weight: 0.27, whorls: 13, rMax: scale * 0.065, axis: (s: number) => sides[0].at(0.42 + 0.58 * s) },
    { weight: 0.27, whorls: 13, rMax: scale * 0.065, axis: (s: number) => sides[1].at(0.42 + 0.58 * s) },
  ];
  const perSpike = distribute(petalTotal, spikes.map((sp) => sp.weight));

  let index = 0;
  spikes.forEach((sp, si) => {
    const perWhorl = distribute(perSpike[si], new Array(sp.whorls).fill(1));
    for (let j = 0; j < sp.whorls; j++) {
      const s = j / (sp.whorls - 1);
      const pos = sp.axis(s);
      const radius = sp.rMax * (1 - 0.6 * Math.pow(s, 1.3));
      const rf = scale * 0.032 * (1 - 0.3 * s);
      const perFloret = distribute(perWhorl[j], new Array(5).fill(1));
      const phi0 = j * 2.4 + si;
      for (let f = 0; f < 5; f++) {
        const phi = phi0 + (f * Math.PI * 2) / 5;
        for (let i = 0; i < perFloret[f]; i++) {
          const facing = 0.8 + 0.22 * Math.sin(phi);
          let c = mix([108, 72, 190], [182, 150, 240], s * 0.8);
          if (s > 0.9) c = mix(c, [168, 170, 210], (s - 0.9) * 6);
          c = jit([c[0] * facing, c[1] * facing, c[2] * facing], 16, rand);
          put(
            targets,
            pos.x + Math.cos(phi) * radius + (rand() - 0.5) * 2 * rf,
            pos.y + (rand() - 0.5) * 2 * rf * 1.3,
            Math.sin(phi) * radius + (rand() - 0.5) * 2 * rf,
            c,
            0.95 + rand() * 0.45,
            'petal',
            0.2 + s * 0.6,
            { kind: 'petal', petalAngle: -Math.PI / 2, petalU: s, petalIndex: index },
          );
        }
      }
      index++;
    }
  });

  return finalize(targets, count, rand);
}

/* ---------- Helpers ---------- */

/** Guarantees exactly `count` targets (the canvas indexes targets by particle). */
function finalize(targets: TargetPoint[], count: number, rand: Rand): TargetPoint[] {
  if (targets.length > count) return targets.slice(0, count);
  while (targets.length < count) {
    const src = targets[Math.floor(rand() * targets.length)];
    targets.push({ ...src, x: src.x + (rand() - 0.5), y: src.y + (rand() - 0.5) });
  }
  return targets;
}

/** Petal colour choices. `hue` is the target hue in degrees; null keeps the natural colours. */
export interface FlowerTint {
  id: number;
  hue: number | null;
  /** Special-case: wash the petals to near-white. */
  white?: boolean;
  /** Swatch colour shown in the picker. */
  swatch: string;
}

export const FLOWER_TINTS: FlowerTint[] = [
  { id: 0, hue: null, swatch: 'conic-gradient(#fb7185, #fcd34d, #a78bfa, #fb7185)' },
  { id: 1, hue: 332, swatch: '#f472b6' },
  { id: 2, hue: 355, swatch: '#ef4444' },
  { id: 3, hue: 24, swatch: '#fb923c' },
  { id: 4, hue: 48, swatch: '#facc15' },
  { id: 5, hue: 275, swatch: '#a78bfa' },
  { id: 6, hue: 212, swatch: '#60a5fa' },
  { id: 7, hue: null, white: true, swatch: '#f8fafc' },
];

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  const l = (max + min) / 2;
  const d = max - min;
  if (d === 0) return [0, 0, l];
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  h *= 60;
  return [h, s, l];
}
function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  h = ((h % 360) + 360) % 360 / 360;
  if (s === 0) return [l * 255, l * 255, l * 255];
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  const f = (t: number) => {
    t = (t + 1) % 1;
    if (t < 1 / 6) return p + (q - p) * 6 * t;
    if (t < 1 / 2) return q;
    if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
    return p;
  };
  return [f(h + 1 / 3) * 255, f(h) * 255, f(h - 1 / 3) * 255];
}

/** Recolours the petals only; stems, leaves and flower centres keep their natural colours. */
function tintTargets(points: TargetPoint[], tint: number): TargetPoint[] {
  const opt = FLOWER_TINTS[tint];
  if (!opt || (opt.hue === null && !opt.white)) return points;
  const petals = points.filter((p) => p.role === 'petal');
  if (opt.white) {
    for (const p of petals) {
      const [, s, l] = rgbToHsl(p.r, p.g, p.b);
      const [r, g, b] = hslToRgb(215, Math.min(0.25, s * 0.22), 0.72 + l * 0.26);
      p.r = to255(r); p.g = to255(g); p.b = to255(b);
    }
    return points;
  }
  // Mean hue of the saturated petal points (circular mean), so shading variation survives the shift.
  let sx = 0, sy = 0;
  for (const p of petals) {
    const [h, s] = rgbToHsl(p.r, p.g, p.b);
    if (s < 0.25) continue;
    sx += Math.cos((h * Math.PI) / 180) * s;
    sy += Math.sin((h * Math.PI) / 180) * s;
  }
  const base = sx || sy ? (Math.atan2(sy, sx) * 180) / Math.PI : (opt.hue as number);
  const shift = (opt.hue as number) - base;
  for (const p of petals) {
    const [h, s, l] = rgbToHsl(p.r, p.g, p.b);
    const k = Math.min(1, s / 0.25); // near-white petals stay near-white
    const [r, g, b] = hslToRgb(h + shift * k, s, l);
    p.r = to255(r); p.g = to255(g); p.b = to255(b);
  }
  return points;
}

export function sampleFlowerTargets(
  type: FlowerType,
  width: number,
  height: number,
  count: number,
  tint = 0,
): TargetPoint[] {
  return tintTargets(sampleFlowerBase(type, width, height, count), tint);
}

function sampleFlowerBase(
  type: FlowerType,
  width: number,
  height: number,
  count: number,
): TargetPoint[] {
  switch (type) {
    case 'rose':
      return sampleRose(width, height, count);
    case 'lily':
      return sampleLily(width, height, count);
    case 'tulip':
      return sampleTulip(width, height, count);
    case 'sunflower':
      return sampleSunflower(width, height, count);
    case 'peony':
      return samplePeony(width, height, count);
    case 'sakura':
      return sampleSakura(width, height, count);
    case 'lotus':
      return sampleLotus(width, height, count);
    case 'poppy':
      return samplePoppy(width, height, count);
    case 'lavender':
      return sampleLavender(width, height, count);
    case 'chamomile':
    default:
      return sampleChamomileTargets(width, height, count);
  }
}
