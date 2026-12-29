import { useSyncExternalStore } from 'react';

// Chrome fires this once, possibly before React has started, so listen here.
let prompt = null;
const listeners = new Set();
const change = (next) => {
  prompt = next;
  listeners.forEach((listener) => listener());
};
window.addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault(); // we show our own link instead of the browser's bar
  change(event);
});
window.addEventListener('appinstalled', () => change(null));

const subscribe = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export const installed =
  window.matchMedia('(display-mode: standalone)').matches ||
  navigator.standalone === true;

export const apple =
  /iPhone|iPad|iPod/.test(navigator.userAgent) ||
  // iPads say they are Macs, but no Mac has a touch screen.
  (navigator.userAgent.includes('Macintosh') && navigator.maxTouchPoints > 1);

/**
 * How this device installs web apps: 'prompt' can ask directly, 'steps' needs
 * instructions, and null means it can't or already has.
 */
export function useInstall() {
  const event = useSyncExternalStore(subscribe, () => prompt);
  if (installed) return { how: null };
  if (event) {
    return {
      how: 'prompt',
      ask: async () => {
        await event.prompt();
        change(null); // the event works only once
      },
    };
  }
  return { how: apple ? 'steps' : null };
}
