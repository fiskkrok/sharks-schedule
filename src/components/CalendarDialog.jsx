import { useState } from 'react';
import { LATEST_START } from '../config';
import { useText } from '../text';
import Sheet from './Sheet';

const BUTTON =
  'flex min-h-12 w-full items-center justify-center px-5 font-semibold';

function feedAddress(earlyOnly, language) {
  const url = new URL('/api/calendar.ics', window.location.origin);
  if (earlyOnly) {
    const { timeZone } = Intl.DateTimeFormat().resolvedOptions();
    url.searchParams.set('before', LATEST_START);
    url.searchParams.set('tz', timeZone);
  }
  if (language !== 'en') url.searchParams.set('lang', language);
  return url.href;
}

export default function CalendarDialog({ earlyOnly, canFilter, onClose }) {
  const text = useText();
  const [early, setEarly] = useState(earlyOnly);
  const [copied, setCopied] = useState(null);

  const address = feedAddress(early, text.code);
  // webcal: opens the phone's own "subscribe to calendar" screen.
  const webcal = address.replace(/^https?:/, 'webcal:');
  const google = `https://calendar.google.com/calendar/r?cid=${encodeURIComponent(webcal)}`;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(address);
      setCopied('done');
    } catch {
      setCopied('failed');
    }
  };
  const choose = (value) => () => {
    setEarly(value);
    setCopied(null);
  };

  return (
    <Sheet title={text.calendarTitle} onClose={onClose}>
      <p className="mt-2">{text.calendarBody}</p>
      {canFilter && (
        <fieldset className="mt-4">
          <legend className="sr-only">{text.whichGames}</legend>
          {[
            [false, text.allGames],
            [true, text.onlyEarly(LATEST_START)],
          ].map(([value, label]) => (
            <label key={label} className="flex min-h-11 items-center gap-3">
              <input
                type="radio"
                name="games"
                checked={early === value}
                onChange={choose(value)}
                className="size-5 accent-accent"
              />
              {label}
            </label>
          ))}
        </fieldset>
      )}
      <div className="mt-4 space-y-3">
        <a href={webcal} className={`${BUTTON} bg-body text-on-body`}>
          {text.apple}
        </a>
        <a
          href={google}
          target="_blank"
          rel="noreferrer"
          className={`${BUTTON} border border-quiet`}
        >
          {text.google}
        </a>
        <button
          type="button"
          onClick={copy}
          className={`${BUTTON} border border-quiet`}
        >
          {copied === 'done' ? text.copied : text.copy}
        </button>
      </div>
      {copied === 'failed' && (
        <p className="mt-3 break-all select-all" role="status">
          {address}
        </p>
      )}
      <p className="mt-4 text-[0.9375rem] text-muted">{text.calendarNote}</p>
    </Sheet>
  );
}
