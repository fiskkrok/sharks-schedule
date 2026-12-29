import { useState } from 'react';
import { LATEST_START } from '../config';
import Sheet from './Sheet';

const BUTTON =
  'flex min-h-12 w-full items-center justify-center px-5 font-semibold';

function feedAddress(earlyOnly) {
  const url = new URL('/api/calendar.ics', window.location.origin);
  if (earlyOnly) {
    const { timeZone } = Intl.DateTimeFormat().resolvedOptions();
    url.searchParams.set('before', LATEST_START);
    url.searchParams.set('tz', timeZone);
  }
  return url.href;
}

export default function CalendarDialog({ earlyOnly, canFilter, onClose }) {
  const [early, setEarly] = useState(earlyOnly);
  const [copied, setCopied] = useState(null);

  const address = feedAddress(early);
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
    <Sheet title="Add his games to your calendar" onClose={onClose}>
      <p className="mt-2">
        The calendar keeps itself up to date with new times, playoffs and a new
        team if he is traded. It never shows scores.
      </p>
      {canFilter && (
        <fieldset className="mt-4">
          <legend className="sr-only">Which games</legend>
          {[
            [false, 'All games'],
            [true, `Only games before ${LATEST_START}:00`],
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
          Apple Calendar
        </a>
        <a
          href={google}
          target="_blank"
          rel="noreferrer"
          className={`${BUTTON} border border-quiet`}
        >
          Google Calendar
        </a>
        <button
          type="button"
          onClick={copy}
          className={`${BUTTON} border border-quiet`}
        >
          {copied === 'done' ? 'Address copied' : 'Copy the address'}
        </button>
      </div>
      {copied === 'failed' && (
        <p className="mt-3 break-all select-all" role="status">
          {address}
        </p>
      )}
      <p className="mt-4 text-[0.9375rem] text-muted">
        Google only lets you add it on a computer. For Outlook and others, copy
        the address and subscribe to it there.
      </p>
    </Sheet>
  );
}
