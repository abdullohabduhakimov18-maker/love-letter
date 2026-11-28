import { useCallback, useEffect, useRef } from 'react';

interface MusicPlayerProps {
  src: string;
  /** Increment to (re)try starting playback, e.g. when the envelope is opened. */
  autoPlaySignal: number;
}

const TARGET_VOLUME = 0.65;

/**
 * Headless background music: no visible controls. It starts automatically as soon
 * as the browser allows it (on load if permitted, otherwise on the first click/tap/key,
 * and again when the envelope is opened) and loops with a gentle fade-in.
 */
export function MusicPlayer({ src, autoPlaySignal }: MusicPlayerProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const startedRef = useRef(false);
  const fadeFrameRef = useRef<number | null>(null);

  const cancelFade = useCallback(() => {
    if (fadeFrameRef.current !== null) {
      cancelAnimationFrame(fadeFrameRef.current);
      fadeFrameRef.current = null;
    }
  }, []);

  const fadeIn = useCallback(
    (audio: HTMLAudioElement, durationMs = 1400) => {
      cancelFade();
      audio.volume = 0;
      const start = performance.now();
      const step = (now: number) => {
        const progress = Math.max(0, Math.min(1, (now - start) / durationMs));
        audio.volume = TARGET_VOLUME * progress;
        fadeFrameRef.current = progress < 1 ? requestAnimationFrame(step) : null;
      };
      fadeFrameRef.current = requestAnimationFrame(step);
    },
    [cancelFade],
  );

  const tryStart = useCallback(() => {
    const audio = audioRef.current;
    if (!audio || startedRef.current) return;
    void audio
      .play()
      .then(() => {
        startedRef.current = true;
        fadeIn(audio);
      })
      .catch(() => {
        // Blocked until a user gesture; the listeners below retry.
      });
  }, [fadeIn]);

  useEffect(() => {
    tryStart();
    const onGesture = () => tryStart();
    window.addEventListener('pointerdown', onGesture, { passive: true });
    window.addEventListener('keydown', onGesture, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', onGesture);
      window.removeEventListener('keydown', onGesture);
      cancelFade();
    };
  }, [tryStart, cancelFade]);

  useEffect(() => {
    if (autoPlaySignal > 0) tryStart();
  }, [autoPlaySignal, tryStart]);

  return <audio ref={audioRef} src={src} autoPlay loop preload="auto" className="hidden" />;
}
