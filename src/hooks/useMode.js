import { useEffect, useState } from 'react';
import { readStore, writeStore } from '../lib/store';

const query = window.matchMedia('(prefers-color-scheme: dark)');

export const initialMode = () =>
  readStore('mode') ?? (query.matches ? 'dark' : 'light');

/** Follows the device until the toggle is used, then remembers the choice. */
export function useMode() {
  const [mode, setMode] = useState(initialMode);

  useEffect(() => {
    const follow = () => readStore('mode') || setMode(initialMode());
    query.addEventListener('change', follow);
    return () => query.removeEventListener('change', follow);
  }, []);

  const toggle = () => {
    const next = mode === 'dark' ? 'light' : 'dark';
    writeStore('mode', next);
    setMode(next);
  };
  return [mode, toggle];
}
