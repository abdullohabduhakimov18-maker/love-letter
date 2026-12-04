import { useCallback, useEffect, useRef, useState } from 'react';
import { Download, Share2, Sparkles } from 'lucide-react';
import { SpaceParticleCanvas, type ExperienceStage } from './components/SpaceParticleCanvas';
import { MusicPlayer } from './components/MusicPlayer';
import { MultilingualLoveCaption } from './components/MultilingualLoveCaption';
import { SetupScreen, type BloomConfig } from './components/SetupScreen';
import { ShareDialog } from './components/ShareDialog';
import { LanguageSwitcher } from './components/LanguageSwitcher';
import { useLang } from './i18n';
import { buildShareUrl, decodeBloom } from './utils/shareLink';

const OPENING_DURATION_MS = 2500;
const CIRCULATE_DURATION_MS = 2700;
const NAME_HOLD_DURATION_MS = 3200;
const BACKGROUND_TRACK_SRC = '/audio/bloom.mp3';

/** Renders the finished bloom onto a 1080x1920 story-sized card. */
async function renderStoryPicture(source: HTMLCanvasElement, name: string, caption: string): Promise<Blob | null> {
  const W = 1080;
  const H = 1920;
  const out = document.createElement('canvas');
  out.width = W;
  out.height = H;
  const ctx = out.getContext('2d');
  if (!ctx) return null;
  ctx.fillStyle = '#05060c';
  ctx.fillRect(0, 0, W, H);
  // "Cover" fit, centred: the flower sits in the middle of the live canvas.
  const k = Math.max(W / source.width, H / source.height);
  const sw = W / k;
  const sh = H / k;
  ctx.drawImage(source, (source.width - sw) / 2, (source.height - sh) / 2, sw, sh, 0, 0, W, H);
  const fade = ctx.createLinearGradient(0, H - 560, 0, H);
  fade.addColorStop(0, 'rgba(5,6,12,0)');
  fade.addColorStop(1, 'rgba(5,6,12,0.92)');
  ctx.fillStyle = fade;
  ctx.fillRect(0, H - 560, W, 560);
  try {
    await document.fonts.load('italic 400 96px "Cormorant Garamond"', name);
  } catch {
    /* fall back to the system serif */
  }
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff1f4';
  ctx.font = 'italic 400 104px "Cormorant Garamond", Georgia, serif';
  let size = 104;
  while (ctx.measureText(name).width > W - 160 && size > 40) {
    size -= 4;
    ctx.font = `italic 400 ${size}px "Cormorant Garamond", Georgia, serif`;
  }
  ctx.fillText(name, W / 2, H - 250);
  ctx.fillStyle = 'rgba(240,196,140,0.9)';
  ctx.font = '300 38px "Cormorant Garamond", Georgia, serif';
  ctx.fillText(caption, W / 2, H - 170);
  return new Promise((resolve) => out.toBlob((b) => resolve(b), 'image/png'));
}

export default function App() {
  const { lang, setLang, t } = useLang();
  // Nothing is chosen by default: the first thing a visitor sees is the setup form.
  // A share link (#for-<flower>-<name>) skips setup and goes straight to the envelope.
  const [config, setConfig] = useState<BloomConfig | null>(() =>
    typeof window === 'undefined' ? null : decodeBloom(window.location.hash),
  );
  const [shareOpen, setShareOpen] = useState(false);
  const [savedFlash, setSavedFlash] = useState(false);
  const canvasHandleRef = useRef<HTMLCanvasElement | null>(null);
  const showSetup = !config;

  useEffect(() => {
    document.title = config ? t.docTitleFor(config.name) : t.appTitle;
  }, [config, t]);

  const [stage, setStage] = useState<ExperienceStage>('envelope');
  const [replayNonce, setReplayNonce] = useState(0);
  const [musicAutoPlaySignal, setMusicAutoPlaySignal] = useState(0);
  const [envelopeReady, setEnvelopeReady] = useState(false);
  const [showFlowerCaption, setShowFlowerCaption] = useState(false);

  const timersRef = useRef<number[]>([]);

  const clearScheduled = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  useEffect(() => {
    return () => clearScheduled();
  }, [clearScheduled]);

  // Keep viewport at top during pre-flower stages
  useEffect(() => {
    if (stage !== 'flower' && typeof window !== 'undefined' && window.scrollY > 0) {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, [stage]);

  // Fade in "For you" and "Open the envelope" right as the space dots finish forming the envelope
  useEffect(() => {
    if (stage !== 'envelope') return;
    setEnvelopeReady(false);
    const readyTimer = window.setTimeout(() => {
      setEnvelopeReady(true);
    }, 1550);
    return () => window.clearTimeout(readyTimer);
  }, [stage, replayNonce]);

  const handleOpenEnvelope = useCallback(() => {
    if (stage !== 'envelope') return;
    clearScheduled();
    setShowFlowerCaption(false);
    setMusicAutoPlaySignal((n) => n + 1);
    setStage('opening');

    const circulateTimer = window.setTimeout(() => {
      setStage('circulating');
    }, OPENING_DURATION_MS);

    const nameTimer = window.setTimeout(() => {
      setStage('name');
    }, OPENING_DURATION_MS + CIRCULATE_DURATION_MS);

    const flowerTimer = window.setTimeout(() => {
      setStage('flower');
    }, OPENING_DURATION_MS + CIRCULATE_DURATION_MS + NAME_HOLD_DURATION_MS);

    const captionTimer = window.setTimeout(() => {
      setShowFlowerCaption(true);
    }, OPENING_DURATION_MS + CIRCULATE_DURATION_MS + NAME_HOLD_DURATION_MS + 2750);

    timersRef.current = [circulateTimer, nameTimer, flowerTimer, captionTimer];
  }, [clearScheduled, stage]);

  useEffect(() => {
    const onHashChange = () => {
      const next = decodeBloom(window.location.hash);
      if (!next) return;
      if (next.lang) setLang(next.lang);
      clearScheduled();
      setShowFlowerCaption(false);
      setEnvelopeReady(false);
      setShareOpen(false);
      setConfig(next);
      setStage('envelope');
      setReplayNonce((n) => n + 1);
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, [clearScheduled, setLang]);

  const handleSavePicture = useCallback(async () => {
    const source = canvasHandleRef.current;
    if (!source || !config) return;
    const blob = await renderStoryPicture(source, config.name, `${t.appTitle}`);
    if (!blob) return;
    const file = new File([blob], `bloom-${config.flower}.png`, { type: 'image/png' });
    try {
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file] });
      } else {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = file.name;
        document.body.appendChild(a);
        a.click();
        a.remove();
        window.setTimeout(() => URL.revokeObjectURL(url), 4000);
      }
      setSavedFlash(true);
      window.setTimeout(() => setSavedFlash(false), 2200);
    } catch {
      /* the person closed the share sheet */
    }
  }, [config, t]);

  const handleMakeYourOwn = useCallback(() => {
    clearScheduled();
    setShowFlowerCaption(false);
    setEnvelopeReady(false);
    setShareOpen(false);
    window.history.replaceState(null, '', window.location.pathname + window.location.search);
    setConfig(null);
    setStage('envelope');
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [clearScheduled]);

  const handleSetupSubmit = useCallback(
    (next: BloomConfig) => {
      clearScheduled();
      setShowFlowerCaption(false);
      setEnvelopeReady(false);
      setConfig(next);
      setStage('envelope');
      setReplayNonce((n) => n + 1);
      if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'auto' });
    },
    [clearScheduled],
  );

  const mainSizing = showSetup
    ? 'min-h-[100svh] overflow-x-hidden'
    : stage === 'flower'
      ? 'min-h-[100svh] overflow-x-hidden'
      : 'h-[100svh] overflow-hidden';

  return (
    <main
      className={`relative w-full bg-[#05060c] ${showSetup ? '' : 'select-none'} ${mainSizing}`}
      style={
        showSetup
          ? {
              backgroundImage:
                'radial-gradient(ellipse at 50% 0%, rgba(244,63,94,0.10), transparent 55%), radial-gradient(ellipse at 80% 100%, rgba(99,102,241,0.10), transparent 50%)',
            }
          : undefined
      }
    >
      {/* Full-screen celestial particle field (only once a bloom has been configured) */}
      {!showSetup && config && (
        <SpaceParticleCanvas
          key={`${config.name}|${config.flower}|${config.tint ?? 0}`}
          stage={stage}
          name={config.name}
          flower={config.flower}
          tint={config.tint ?? 0}
          canvasHandleRef={canvasHandleRef}
          replayNonce={replayNonce}
          onOpenEnvelope={handleOpenEnvelope}
        />
      )}

      {/* Headless background music (no visible player) */}
      <MusicPlayer
        src={BACKGROUND_TRACK_SRC}
        autoPlaySignal={musicAutoPlaySignal}
      />

      {showSetup && (
        <SetupScreen onSubmit={handleSetupSubmit} />
      )}

      {/* Hero Viewport (100svh) holding envelope and flower finale captions */}
      {!showSetup && config && (
      <section className="relative h-[100svh] w-full pointer-events-none">
        {/* Stage 1: "For you" text & Open trigger below the envelope */}
        <div
          className={`pointer-events-none absolute inset-x-0 z-20 flex flex-col items-center px-6 transition-all duration-700 ${
            stage === 'envelope' && envelopeReady
              ? 'opacity-100 translate-y-0'
              : 'opacity-0 translate-y-3'
          }`}
          style={{ top: 'calc(40vh + min(36vw, 170px) * 0.64 + 28px)' }}
        >
          <p className="font-editorial text-3xl sm:text-4xl font-normal tracking-wide text-slate-100 drop-shadow-[0_2px_18px_rgba(255,255,255,0.22)]">
            {t.envelope.forYou}
          </p>

          <button
            type="button"
            onClick={handleOpenEnvelope}
            disabled={stage !== 'envelope' || !envelopeReady}
            tabIndex={stage === 'envelope' && envelopeReady ? 0 : -1}
            className="pointer-events-auto mt-5 min-h-[44px] whitespace-nowrap rounded-full border border-rose-400/35 bg-rose-500/15 px-7 py-2.5 text-sm font-medium tracking-wide text-rose-100 backdrop-blur-sm transition-all duration-200 hover:border-rose-300/60 hover:bg-rose-500/25 hover:text-white active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400 disabled:pointer-events-none"
          >
            {t.envelope.open}
          </button>
        </div>

        {/* Stage 4: "I love you" cycling through world languages below the flower */}
        <div
          className={`pointer-events-none absolute inset-x-0 z-20 flex flex-col items-center px-6 transition-all duration-1000 ${
            stage === 'flower' && showFlowerCaption
              ? 'opacity-100 translate-y-0'
              : 'opacity-0 translate-y-4'
          }`}
          style={{ top: '65%' }}
        >
          <MultilingualLoveCaption active={stage === 'flower' && showFlowerCaption} />

          <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => setShareOpen(true)}
              disabled={stage !== 'flower' || !showFlowerCaption}
              tabIndex={stage === 'flower' && showFlowerCaption ? 0 : -1}
              className="pointer-events-auto inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-full border border-amber-300/35 bg-amber-400/12 px-5 py-2 text-xs font-medium tracking-wide text-amber-50 backdrop-blur-sm transition-all duration-200 hover:border-amber-200/60 hover:bg-amber-400/22 hover:text-white active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 disabled:pointer-events-none"
            >
              <Share2 className="h-3.5 w-3.5" />
              <span>{t.finale.share}</span>
            </button>

            <button
              type="button"
              onClick={handleSavePicture}
              disabled={stage !== 'flower' || !showFlowerCaption}
              tabIndex={stage === 'flower' && showFlowerCaption ? 0 : -1}
              className="pointer-events-auto inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-full border border-white/15 bg-white/5 px-5 py-2 text-xs font-medium tracking-wide text-slate-300 backdrop-blur-sm transition-all duration-200 hover:border-white/30 hover:bg-white/10 hover:text-white active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 disabled:pointer-events-none"
            >
              <Download className="h-3.5 w-3.5" />
              <span>{savedFlash ? t.finale.saved : t.finale.save}</span>
            </button>

            <button
              type="button"
              onClick={handleMakeYourOwn}
              disabled={stage !== 'flower' || !showFlowerCaption}
              tabIndex={stage === 'flower' && showFlowerCaption ? 0 : -1}
              className="pointer-events-auto inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-full border border-white/15 bg-white/5 px-5 py-2 text-xs font-medium tracking-wide text-slate-300 backdrop-blur-sm transition-all duration-200 hover:border-white/30 hover:bg-white/10 hover:text-white active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 disabled:pointer-events-none"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>{t.finale.makeYours}</span>
            </button>
          </div>
        </div>
      </section>
      )}

      {(showSetup || stage === 'envelope' || (stage === 'flower' && showFlowerCaption)) && (
        <LanguageSwitcher className="fixed right-3 top-3 z-40 sm:right-5 sm:top-5" />
      )}

      {shareOpen && config && (
        <ShareDialog
          url={buildShareUrl(config, lang)}
          name={config.name}
          onClose={() => setShareOpen(false)}
        />
      )}
    </main>
  );
}
