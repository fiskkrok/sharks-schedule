import { createFormat } from './format';
import en from './text/en';
import sv from './text/sv';

export const TEXTS = { en, sv };

/** All texts in one language, with its dates and numbers alongside. */
export function translate(code, timeZone) {
  const text = TEXTS[code] ?? en;
  return { ...text, ...createFormat(text, timeZone) };
}

/** The first of the visitor's languages that we have, otherwise English. */
export function pickLanguage(preferred = []) {
  const codes = preferred.map((tag) => tag.slice(0, 2).toLowerCase());
  return codes.find((code) => code in TEXTS) ?? 'en';
}
