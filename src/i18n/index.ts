import ar from './ar.json';
import en from './en.json';
export const locales = ['ar', 'en'] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = 'ar';
export type Dict = typeof ar;
const dicts: Record<Locale, Dict> = { ar, en };
export const isLocale = (s: string): s is Locale => (locales as readonly string[]).includes(s);
export const getDict = (l: Locale): Dict => dicts[l];
export const dirOf = (l: Locale) => (l === 'ar' ? 'rtl' : 'ltr');
export const SECTIONS = [
  ['home', ''], ['search', 'search'], ['devices', 'devices'], ['firmware', 'firmware'], ['channels', 'channels'], ['boot', 'boot'], ['tools', 'tools'],
  ['satellites', 'satellites'], ['services', 'services'], ['tutorials', 'tutorials'], ['troubleshooting', 'troubleshooting'], ['latest', 'latest'], ['popular', 'popular'], ['favorites', 'favorites'],
] as const;
