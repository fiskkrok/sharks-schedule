import { createContext, use, useEffect, useMemo, useState } from 'react';
import { readStore, writeStore } from './lib/store';
import { pickLanguage, translate } from './lib/translate';

const TextContext = createContext(null);

/** Follows the phone's language until the switch is used. */
export function TextProvider({ children }) {
  const [code, setCode] = useState(
    () => readStore('language') ?? pickLanguage(navigator.languages)
  );
  const text = useMemo(
    () => ({
      ...translate(code),
      setLanguage: (next) => {
        writeStore('language', next);
        setCode(next);
      },
    }),
    [code]
  );
  useEffect(() => {
    document.documentElement.lang = code;
  }, [code]);
  return <TextContext value={text}>{children}</TextContext>;
}

export const useText = () => use(TextContext);
