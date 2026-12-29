import { useCallback, useEffect, useState } from 'react';
import { ALERTS_URL } from '../config';
import { readStore, writeStore } from '../lib/store';
import { apple, installed } from './useInstall';

const DEFAULTS = {
  alerts: { lineup: true, points: true, final: true, team: true },
  quiet: true,
};

const supported = 'serviceWorker' in navigator && 'PushManager' in window;
// Safari on iPhone only has push for apps on the home screen.
const needsInstall = !supported && apple && !installed;

async function ask(path, body) {
  const response = await fetch(`${ALERTS_URL}${path}`, {
    signal: AbortSignal.timeout(10_000),
    ...(body && {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }),
  });
  if (!response.ok) throw new Error(`${path} answered ${response.status}`);
  return response.status === 204 ? null : response.json();
}

const register = (subscription, language, choices) =>
  ask('/subscribe', {
    subscription: subscription.toJSON(),
    language,
    timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    ...choices,
  });

const toBytes = (key) =>
  Uint8Array.from(atob(key.replaceAll('-', '+').replaceAll('_', '/')), (char) =>
    char.charCodeAt(0)
  );

const sameKey = (subscription, key) => {
  const used = new Uint8Array(subscription.options.applicationServerKey ?? []);
  return used.join() === toBytes(key).join();
};

/**
 * Alerts for this device. `status` is 'hidden' when they can't work here or
 * the worker isn't running, otherwise 'install', 'off' or 'on'.
 */
export function useAlerts(language) {
  const [status, setStatus] = useState('hidden');
  const [key, setKey] = useState(null);
  const [choices, setChoices] = useState(() => readStore('alerts') ?? DEFAULTS);

  useEffect(() => {
    if (!supported && !needsInstall) return undefined;
    let stale = false;
    (async () => {
      const { key: senderKey } = await ask('/key');
      if (stale) return;
      setKey(senderKey);
      if (needsInstall) {
        setStatus('install');
        return;
      }
      const worker = await navigator.serviceWorker.getRegistration();
      const current = await worker?.pushManager.getSubscription();
      if (stale) return;
      const on = Boolean(current) && sameKey(current, senderKey);
      setStatus(on ? 'on' : 'off');
      // Keeps language and time zone right when either has changed.
      if (on)
        await register(current, language, readStore('alerts') ?? DEFAULTS);
    })().catch(() => {}); // stays as it was: hidden, or the last known state
    return () => {
      stale = true;
    };
  }, [language]);

  const turnOn = useCallback(
    async (next) => {
      // First thing in the tap, or Safari refuses to show the question.
      if ((await Notification.requestPermission()) !== 'granted') {
        return 'denied';
      }
      try {
        const worker = await navigator.serviceWorker.ready;
        const old = await worker.pushManager.getSubscription();
        if (old && !sameKey(old, key)) await old.unsubscribe();
        const subscription = await worker.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: toBytes(key),
        });
        await register(subscription, language, next);
        writeStore('alerts', next);
        setChoices(next);
        setStatus('on');
        return 'done';
      } catch {
        return 'failed';
      }
    },
    [key, language]
  );

  const turnOff = useCallback(async () => {
    try {
      const worker = await navigator.serviceWorker.ready;
      const subscription = await worker.pushManager.getSubscription();
      if (subscription) {
        await subscription.unsubscribe();
        // If this fails the worker finds out itself on its next message.
        await ask('/unsubscribe', { endpoint: subscription.endpoint }).catch(
          () => {}
        );
      }
      setStatus('off');
      return 'done';
    } catch {
      return 'failed';
    }
  }, []);

  return { status, choices, turnOn, turnOff };
}
