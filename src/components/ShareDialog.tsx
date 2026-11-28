import { useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react';
import { Check, Copy, Mail, MessageCircle, Send, Share2, X } from 'lucide-react';
import { useLang } from '../i18n';

interface ShareDialogProps {
  url: string;
  name: string;
  onClose: () => void;
}

const chip =
  'inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-full border border-white/15 bg-white/5 px-4 py-2 text-sm font-medium text-slate-200 transition-colors hover:border-white/30 hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400';

export function ShareDialog({ url, name, onClose }: ShareDialogProps) {
  const { t } = useLang();
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [copied, setCopied] = useState(false);
  const canNativeShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  const text = t.share.message(name);
  const enc = encodeURIComponent;
  const targets = [
    { label: 'WhatsApp', href: `https://wa.me/?text=${enc(`${text}\n${url}`)}`, Icon: MessageCircle },
    { label: 'Telegram', href: `https://t.me/share/url?url=${enc(url)}&text=${enc(text)}`, Icon: Send },
    { label: 'Email', href: `mailto:?subject=${enc(t.share.subject(name))}&body=${enc(`${text}\n\n${url}`)}`, Icon: Mail },
  ];

  // Focus management: move focus in, restore it on close.
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    inputRef.current?.focus();
    inputRef.current?.select();
    return () => previous?.focus?.();
  }, []);

  const onKeyDown = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Escape') {
      e.stopPropagation();
      onClose();
      return;
    }
    if (e.key !== 'Tab' || !dialogRef.current) return;
    const items = Array.from(
      dialogRef.current.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), input'),
    );
    if (items.length === 0) return;
    const first = items[0];
    const last = items[items.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  };

  const handleCopy = async () => {
    let ok = false;
    try {
      await navigator.clipboard.writeText(url);
      ok = true;
    } catch {
      const el = inputRef.current;
      if (el) {
        el.focus();
        el.select();
        try {
          ok = document.execCommand('copy');
        } catch {
          ok = false;
        }
      }
    }
    setCopied(ok);
    if (ok) window.setTimeout(() => setCopied(false), 2200);
    else inputRef.current?.select();
  };

  const handleNativeShare = async () => {
    try {
      await navigator.share({ title: t.share.subject(name), text, url });
    } catch {
      // Dismissed by the user.
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 px-4 backdrop-blur-sm"
      onClick={onClose}
      onKeyDown={onKeyDown}
    >
      <div
        ref={dialogRef}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md space-y-5 rounded-3xl border border-white/12 bg-[#0b0e1c]/95 p-6 shadow-2xl sm:p-8"
      >
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1.5">
            <h2 id="share-title" className="font-editorial text-3xl font-normal tracking-wide text-slate-50">
              {t.share.title(name)}
            </h2>
            <p className="text-sm leading-relaxed text-slate-400">
              {t.share.body}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.share.close}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-slate-300 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex gap-2">
          <input
            ref={inputRef}
            readOnly
            value={url}
            aria-label={t.share.linkLabel}
            onFocus={(e) => e.currentTarget.select()}
            className="min-w-0 flex-1 rounded-xl border border-white/12 bg-white/[0.04] px-3.5 py-3 text-sm text-slate-100 focus:border-rose-400/60 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-400/40"
          />
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-xl border border-rose-400/45 bg-rose-500/25 px-4 text-sm font-medium text-rose-50 transition-all hover:border-rose-300/70 hover:bg-rose-500/35 hover:text-white active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400"
          >
            {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
            <span>{copied ? t.share.copied : t.share.copy}</span>
          </button>
        </div>
        <p role="status" aria-live="polite" className="sr-only">
          {copied ? t.share.copiedStatus : ''}
        </p>

        <div className="flex flex-wrap gap-2">
          {targets.map(({ label, href, Icon }) => (
            <a key={label} href={href} target="_blank" rel="noopener noreferrer" className={chip}>
              <Icon className="h-4 w-4" />
              <span>{label}</span>
            </a>
          ))}
          {canNativeShare && (
            <button type="button" onClick={handleNativeShare} className={chip}>
              <Share2 className="h-4 w-4" />
              <span>{t.share.more}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
