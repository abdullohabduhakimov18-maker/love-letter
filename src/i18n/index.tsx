import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { FlowerType } from '../utils/flowers';

export type Lang = 'en' | 'ru' | 'uz';

export const LANGS: Array<{ id: Lang; short: string; native: string }> = [
  { id: 'en', short: 'EN', native: 'English' },
  { id: 'ru', short: 'RU', native: 'Русский' },
  { id: 'uz', short: 'UZ', native: 'Oʻzbekcha' },
];

export interface Strings {
  appTitle: string;
  docTitleFor: (name: string) => string;
  languageLabel: string;
  colourNames: string[];
  setup: {
    aria: string;
    eyebrow: string;
    title: string;
    subtitle: string;
    nameLabel: string;
    namePlaceholder: string;
    pickFlower: string;
    colour: string;
    privacy: string;
    create: string;
  };
  envelope: { forYou: string; open: string; canvasAria: string };
  finale: { share: string; save: string; saved: string; makeYours: string; bloomAria: (flower: string) => string };
  share: {
    title: (name: string) => string;
    body: string;
    linkLabel: string;
    copy: string;
    copied: string;
    copiedStatus: string;
    more: string;
    close: string;
    message: (name: string) => string;
    subject: (name: string) => string;
  };
  flowers: Record<FlowerType, { label: string; meaning: string }>;
}

const en: Strings = {
  appTitle: 'Bloom — a flower made of stars',
  docTitleFor: (n) => `A flower for ${n}`,
  languageLabel: 'Language',
  colourNames: ['Natural', 'Pink', 'Red', 'Orange', 'Gold', 'Violet', 'Blue', 'White'],
  setup: {
    aria: 'Create your bloom',
    eyebrow: 'Bloom',
    title: 'A flower made of stars',
    subtitle:
      'Choose a name and a flower. We’ll turn them into a small moment you can send to someone you love.',
    nameLabel: 'Who is it for?',
    namePlaceholder: 'Their name',
    pickFlower: 'Pick a flower',
    colour: 'Colour',
    privacy: 'Nothing is stored. The link you share carries everything.',
    create: 'Create bloom',
  },
  envelope: { forYou: 'For you', open: 'Open the envelope', canvasAria: 'Interactive space particle canvas' },
  finale: { share: 'Share', save: 'Save picture', saved: 'Saved', makeYours: 'Make yours', bloomAria: (f) => `Interactive 3D flower: ${f}` },
  share: {
    title: (n) => `Send it to ${n}`,
    body: 'They’ll open the envelope and watch the flower bloom, just for them.',
    linkLabel: 'Share link',
    copy: 'Copy',
    copied: 'Copied',
    copiedStatus: 'Link copied to clipboard',
    more: 'More…',
    close: 'Close',
    message: (n) => `I made something for you, ${n} 🌷`,
    subject: (n) => `A flower for ${n}`,
  },
  flowers: {
    rose: { label: 'Rose', meaning: 'Love' },
    peony: { label: 'Peony', meaning: 'Romance' },
    tulip: { label: 'Tulip', meaning: 'Perfect love' },
    lily: { label: 'Lily', meaning: 'Devotion' },
    sunflower: { label: 'Sunflower', meaning: 'Adoration' },
    chamomile: { label: 'Chamomile', meaning: 'Comfort' },
    sakura: { label: 'Cherry blossom', meaning: 'Fleeting beauty' },
    lotus: { label: 'Lotus', meaning: 'Renewal' },
    poppy: { label: 'Poppy', meaning: 'Remembrance' },
    lavender: { label: 'Lavender', meaning: 'Calm' },
  },
};

const ru: Strings = {
  appTitle: 'Bloom — цветок из звёзд',
  docTitleFor: (n) => `Цветок для тебя, ${n}`,
  languageLabel: 'Язык',
  colourNames: ['Природный', 'Розовый', 'Красный', 'Оранжевый', 'Золотой', 'Фиолетовый', 'Синий', 'Белый'],
  setup: {
    aria: 'Создайте свой цветок',
    eyebrow: 'Bloom',
    title: 'Цветок из звёзд',
    subtitle:
      'Выберите имя и цветок — мы превратим их в маленькое волшебство, которое можно отправить любимому человеку.',
    nameLabel: 'Для кого?',
    namePlaceholder: 'Имя',
    pickFlower: 'Выберите цветок',
    colour: 'Цвет',
    privacy: 'Ничего не сохраняется: всё хранится прямо в ссылке.',
    create: 'Создать цветок',
  },
  envelope: { forYou: 'Для тебя', open: 'Открыть конверт', canvasAria: 'Интерактивное поле частиц' },
  finale: { share: 'Поделиться', save: 'Сохранить картинку', saved: 'Сохранено', makeYours: 'Создай свой', bloomAria: (f) => `Интерактивный 3D-цветок: ${f}` },
  share: {
    title: (n) => `Отправить цветок: ${n}`,
    body: 'Конверт откроется, и цветок расцветёт только для этого человека.',
    linkLabel: 'Ссылка',
    copy: 'Копировать',
    copied: 'Скопировано',
    copiedStatus: 'Ссылка скопирована',
    more: 'Ещё…',
    close: 'Закрыть',
    message: (n) => `${n}, для тебя есть кое-что особенное 🌷`,
    subject: (n) => `Цветок для тебя, ${n}`,
  },
  flowers: {
    rose: { label: 'Роза', meaning: 'Любовь' },
    peony: { label: 'Пион', meaning: 'Романтика' },
    tulip: { label: 'Тюльпан', meaning: 'Совершенная любовь' },
    lily: { label: 'Лилия', meaning: 'Преданность' },
    sunflower: { label: 'Подсолнух', meaning: 'Обожание' },
    chamomile: { label: 'Ромашка', meaning: 'Уют' },
    sakura: { label: 'Сакура', meaning: 'Мимолётная красота' },
    lotus: { label: 'Лотос', meaning: 'Возрождение' },
    poppy: { label: 'Мак', meaning: 'Память' },
    lavender: { label: 'Лаванда', meaning: 'Спокойствие' },
  },
};

const uz: Strings = {
  appTitle: 'Bloom — yulduzlardan yaralgan gul',
  docTitleFor: (n) => `${n} uchun gul`,
  languageLabel: 'Til',
  colourNames: ['Tabiiy', 'Pushti', 'Qizil', 'Toʻq sariq', 'Oltin', 'Binafsha', 'Koʻk', 'Oq'],
  setup: {
    aria: 'Gulingizni yarating',
    eyebrow: 'Bloom',
    title: 'Yulduzlardan yaralgan gul',
    subtitle:
      'Ism va gulni tanlang — biz ularni sevimli insoningizga yuborish mumkin boʻlgan kichik moʻjizaga aylantiramiz.',
    nameLabel: 'Kim uchun?',
    namePlaceholder: 'Ismi',
    pickFlower: 'Gulni tanlang',
    colour: 'Rang',
    privacy: 'Hech narsa saqlanmaydi: hammasi havolaning ichida.',
    create: 'Gul yaratish',
  },
  envelope: { forYou: 'Sen uchun', open: 'Konvertni ochish', canvasAria: 'Interaktiv zarralar maydoni' },
  finale: { share: 'Ulashish', save: 'Rasmni saqlash', saved: 'Saqlandi', makeYours: 'Sen ham yarat', bloomAria: (f) => `Interaktiv 3D gul: ${f}` },
  share: {
    title: (n) => `${n} uchun yuborish`,
    body: 'Konvert ochiladi va gul faqat shu inson uchun ochiladi.',
    linkLabel: 'Havola',
    copy: 'Nusxa olish',
    copied: 'Nusxa olindi',
    copiedStatus: 'Havola nusxalandi',
    more: 'Yana…',
    close: 'Yopish',
    message: (n) => `${n}, sen uchun alohida bir narsa tayyorladim 🌷`,
    subject: (n) => `${n} uchun gul`,
  },
  flowers: {
    rose: { label: 'Atirgul', meaning: 'Sevgi' },
    peony: { label: 'Pion', meaning: 'Romantika' },
    tulip: { label: 'Lola', meaning: 'Mukammal sevgi' },
    lily: { label: 'Susan', meaning: 'Sadoqat' },
    sunflower: { label: 'Kungaboqar', meaning: 'Maftunlik' },
    chamomile: { label: 'Moychechak', meaning: 'Iliqlik' },
    sakura: { label: 'Sakura', meaning: 'Oʻtkinchi goʻzallik' },
    lotus: { label: 'Nilufar', meaning: 'Qayta tugʻilish' },
    poppy: { label: 'Lolaqizgʻaldoq', meaning: 'Xotira' },
    lavender: { label: 'Lavanda', meaning: 'Xotirjamlik' },
  },
};

const STRINGS: Record<Lang, Strings> = { en, ru, uz };
const STORAGE_KEY = 'bloom-lang';

export function isLang(v: unknown): v is Lang {
  return v === 'en' || v === 'ru' || v === 'uz';
}

/** Share link language > saved choice > browser language > English. */
function detectLang(): Lang {
  if (typeof window === 'undefined') return 'en';
  const fromHash = /-(en|ru|uz)$/.exec(window.location.hash)?.[1];
  if (isLang(fromHash)) return fromHash;
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (isLang(saved)) return saved;
  } catch {
    // Storage can be blocked (private mode); fall through.
  }
  for (const l of navigator.languages ?? [navigator.language]) {
    const code = l?.toLowerCase().slice(0, 2);
    if (isLang(code)) return code;
  }
  return 'en';
}

interface LangContextValue {
  lang: Lang;
  setLang: (lang: Lang) => void;
  t: Strings;
}

const LangContext = createContext<LangContextValue | null>(null);

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(detectLang);

  const setLang = useCallback((next: Lang) => {
    setLangState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const value = useMemo(() => ({ lang, setLang, t: STRINGS[lang] }), [lang, setLang]);
  return <LangContext.Provider value={value}>{children}</LangContext.Provider>;
}

export function useLang(): LangContextValue {
  const ctx = useContext(LangContext);
  if (!ctx) throw new Error('useLang must be used inside <LangProvider>');
  return ctx;
}
