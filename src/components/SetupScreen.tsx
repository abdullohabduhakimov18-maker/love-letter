import { useState, type FormEvent } from 'react';
import { ArrowRight } from 'lucide-react';
import { FLOWER_OPTIONS, FLOWER_TINTS, type FlowerType } from '../utils/flowers';
import { useLang } from '../i18n';
import { FlowerThumb } from './FlowerThumb';
import { Starfield } from './Starfield';

export interface BloomConfig {
  name: string;
  flower: FlowerType;
  /** Index into FLOWER_TINTS; 0 (or missing) keeps the natural colours. */
  tint?: number;
}

export const MAX_NAME_LENGTH = 24;

interface SetupScreenProps {
  onSubmit: (config: BloomConfig) => void;
}

export function SetupScreen({ onSubmit }: SetupScreenProps) {
  const { t } = useLang();
  const [name, setName] = useState('');
  const [flower, setFlower] = useState<FlowerType | null>(null);
  const [tint, setTint] = useState(0);

  const trimmedName = name.trim();
  const canContinue = trimmedName.length > 0 && flower !== null;

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!canContinue || !flower) return;
    onSubmit({ name: trimmedName, flower, tint });
  };

  return (
    <section
      aria-label={t.setup.aria}
      className="relative z-30 flex min-h-[100svh] w-full items-center justify-center px-4 pb-10 pt-16 sm:py-16"
    >
      <Starfield />

      <form
        onSubmit={handleSubmit}
        className="relative w-full max-w-3xl space-y-8 rounded-3xl border border-white/10 bg-[#0a0d1a]/70 p-6 shadow-[0_30px_120px_-30px_rgba(244,63,94,0.35)] backdrop-blur-xl sm:p-10"
      >
        <header className="space-y-3 text-center">
          <p className="text-[11px] font-medium uppercase tracking-[0.34em] text-rose-300/80">{t.setup.eyebrow}</p>
          <h1 className="font-editorial text-4xl font-light leading-tight tracking-wide text-slate-50 sm:text-5xl">
            {t.setup.title}
          </h1>
          <p className="mx-auto max-w-md text-sm leading-relaxed text-slate-400">
            {t.setup.subtitle}
          </p>
        </header>

        <div className="mx-auto w-full max-w-md space-y-2">
          <div className="flex items-baseline justify-between">
            <label htmlFor="bloom-name" className="text-xs font-medium uppercase tracking-widest text-slate-400">
              {t.setup.nameLabel}
            </label>
            <span className="text-[11px] tabular-nums text-slate-500" aria-hidden="true">
              {name.length}/{MAX_NAME_LENGTH}
            </span>
          </div>
          <input
            id="bloom-name"
            type="text"
            required
            maxLength={MAX_NAME_LENGTH}
            autoComplete="off"
            autoCapitalize="words"
            enterKeyHint="next"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={t.setup.namePlaceholder}
            className="w-full rounded-xl border border-white/12 bg-white/[0.04] px-4 py-3.5 text-center font-editorial text-2xl tracking-wide text-slate-50 placeholder:font-sans placeholder:text-sm placeholder:tracking-normal placeholder:text-slate-500 transition-colors focus:border-rose-400/60 focus:bg-white/[0.06] focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-400/40"
          />
        </div>

        <fieldset className="space-y-3">
          <legend className="mx-auto mb-1 text-center text-xs font-medium uppercase tracking-widest text-slate-400">
            {t.setup.pickFlower}
          </legend>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
            {FLOWER_OPTIONS.map((opt) => {
              const selected = flower === opt.id;
              return (
                <label
                  key={opt.id}
                  className={`group relative flex cursor-pointer flex-col items-center gap-1 rounded-2xl border p-2 text-center transition-all duration-200 focus-within:ring-2 focus-within:ring-rose-400/70 ${
                    selected
                      ? 'border-rose-300/70 bg-rose-500/15 shadow-[0_0_32px_-6px_rgba(251,113,133,0.55)]'
                      : 'border-white/10 bg-white/[0.03] hover:-translate-y-0.5 hover:border-white/25 hover:bg-white/[0.06]'
                  }`}
                >
                  <input
                    type="radio"
                    name="flower"
                    value={opt.id}
                    checked={selected}
                    onChange={() => setFlower(opt.id)}
                    className="sr-only"
                  />
                  <FlowerThumb
                    type={opt.id}
                    tint={tint}
                    className="aspect-square w-full rounded-xl bg-black/30 transition-transform duration-300 group-hover:scale-[1.04]"
                  />
                  <span className={`text-[13px] font-medium ${selected ? 'text-white' : 'text-slate-200'}`}>
                    {t.flowers[opt.id].label}
                  </span>
                  <span className="text-[11px] text-slate-500">{t.flowers[opt.id].meaning}</span>
                </label>
              );
            })}
          </div>
          <div className="flex flex-col items-center gap-2 pt-2" role="radiogroup" aria-label={t.setup.colour}>
            <span className="text-xs font-medium uppercase tracking-widest text-slate-400">{t.setup.colour}</span>
            <div className="flex flex-wrap items-center justify-center gap-2.5">
              {FLOWER_TINTS.map((opt) => {
                const on = tint === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    aria-label={t.colourNames[opt.id]}
                    title={t.colourNames[opt.id]}
                    onClick={() => setTint(opt.id)}
                    className={`h-8 w-8 rounded-full border-2 transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400 ${
                      on ? 'scale-110 border-white shadow-[0_0_18px_-2px_rgba(255,255,255,0.55)]' : 'border-white/20 hover:scale-105 hover:border-white/50'
                    }`}
                    style={{ background: opt.swatch }}
                  />
                );
              })}
            </div>
          </div>
        </fieldset>

        <div className="flex flex-col-reverse items-center justify-between gap-4 sm:flex-row">
          <p className="text-center text-xs text-slate-500 sm:text-left">
            {t.setup.privacy}
          </p>
          <button
            type="submit"
            disabled={!canContinue}
            className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 whitespace-nowrap rounded-full border border-rose-400/45 bg-rose-500/25 px-8 py-3 text-sm font-medium tracking-wide text-rose-50 transition-all duration-200 hover:border-rose-300/70 hover:bg-rose-500/35 hover:text-white active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400 disabled:cursor-not-allowed disabled:opacity-40 sm:w-auto"
          >
            <span>{t.setup.create}</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </form>
    </section>
  );
}
