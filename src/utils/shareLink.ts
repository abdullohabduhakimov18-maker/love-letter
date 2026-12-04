import { FLOWER_OPTIONS, type FlowerType } from './flowers';
import type { BloomConfig } from '../components/SetupScreen';
import type { Lang } from '../i18n';

/**
 * Share links carry the whole bloom in the URL hash, so no server or database is needed:
 *   https://your-site/#for-<flower>-<hex of the UTF-8 name>[-c<1-7>][-<en|ru|uz>]
 * The hash only ever contains letters, digits and hyphens.
 */
const PREFIX = '#for-';
const MAX_NAME_CHARS = 24;
const FLOWER_IDS = FLOWER_OPTIONS.map((f) => f.id);

export function encodeBloom(config: BloomConfig, lang?: Lang): string {
  const bytes = new TextEncoder().encode(config.name.trim().slice(0, MAX_NAME_CHARS));
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  const tint = config.tint ? `-c${config.tint}` : '';
  return `${PREFIX}${config.flower}-${hex}${tint}${lang ? `-${lang}` : ''}`;
}

export function decodeBloom(hash: string): (BloomConfig & { lang?: Lang }) | null {
  const match = /^#for-([a-z]+)-([0-9a-f]{2,400})(?:-c([1-7]))?(?:-(en|ru|uz))?$/.exec(hash);
  if (!match) return null;
  const flower = match[1] as FlowerType;
  const hex = match[2];
  if (!FLOWER_IDS.includes(flower) || hex.length % 2 !== 0) return null;

  try {
    const bytes = new Uint8Array(hex.length / 2);
    for (let i = 0; i < bytes.length; i++) bytes[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
    // eslint-disable-next-line no-control-regex
    const name = new TextDecoder('utf-8', { fatal: true })
      .decode(bytes)
      .replace(/[\u0000-\u001f\u007f]/g, '')
      .trim()
      .slice(0, MAX_NAME_CHARS);
    return name ? { name, flower, tint: match[3] ? Number(match[3]) : 0, lang: match[4] as Lang | undefined } : null;
  } catch {
    return null;
  }
}

export function buildShareUrl(config: BloomConfig, lang?: Lang): string {
  const base =
    (typeof window !== 'undefined' &&
      (window as unknown as { __SHARE_BASE__?: string }).__SHARE_BASE__) ||
    `${window.location.origin}${window.location.pathname}${window.location.search}`;
  return `${base.split('#')[0]}${encodeBloom(config, lang)}`;
}
