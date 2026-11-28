import { LANGS, useLang } from '../i18n';

/** Small EN / RU / UZ segmented control. */
export function LanguageSwitcher({ className = '' }: { className?: string }) {
  const { lang, setLang, t } = useLang();
  return (
    <div
      role="group"
      aria-label={t.languageLabel}
      className={`inline-flex items-center rounded-full border border-white/12 bg-[#0a0d1a]/70 p-0.5 backdrop-blur-md ${className}`}
    >
      {LANGS.map((l) => {
        const active = l.id === lang;
        return (
          <button
            key={l.id}
            type="button"
            lang={l.id}
            title={l.native}
            aria-label={l.native}
            aria-pressed={active}
            onClick={() => setLang(l.id)}
            className={`min-h-[32px] min-w-[40px] rounded-full px-2.5 text-xs font-semibold tracking-wide transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400 ${
              active ? 'bg-white/15 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            {l.short}
          </button>
        );
      })}
    </div>
  );
}
