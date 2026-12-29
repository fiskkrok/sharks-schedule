import { useState } from 'react';
import { useText } from '../text';
import Sheet from './Sheet';

const TYPES = ['lineup', 'points', 'final', 'team'];
const BUTTON =
  'flex min-h-12 w-full items-center justify-center px-5 font-semibold disabled:opacity-60';

function Choice({ label, checked, onChange }) {
  return (
    <label className="flex min-h-11 items-center gap-3">
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="size-5 shrink-0 accent-accent"
      />
      {label}
    </label>
  );
}

function InstallFirst() {
  const text = useText();
  return (
    <>
      <p className="mt-3">{text.alertsNeedInstall}</p>
      <ol className="mt-3 list-decimal space-y-2 pl-6">
        {text.installSteps.map((step) => (
          <li key={step}>{step}</li>
        ))}
      </ol>
    </>
  );
}

function Choices({ control, onClose }) {
  const text = useText();
  const [{ alerts, quiet }, setNext] = useState(control.choices);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState(null);
  const on = control.status === 'on';

  const run = (action) => async () => {
    setBusy(true);
    setProblem(null);
    const result = await action();
    setBusy(false);
    if (result === 'done') onClose();
    else setProblem(result);
  };

  return (
    <>
      <div className="mt-2">
        {TYPES.map((type) => (
          <Choice
            key={type}
            label={text.alertTypes[type]}
            checked={alerts[type]}
            onChange={(value) =>
              setNext({ quiet, alerts: { ...alerts, [type]: value } })
            }
          />
        ))}
      </div>
      <div className="mt-2 border-t border-line pt-2">
        <Choice
          label={text.quiet}
          checked={quiet}
          onChange={(value) => setNext({ alerts, quiet: value })}
        />
        <p className="pl-8 text-[0.9375rem] text-muted">{text.quietNote}</p>
      </div>
      {problem && (
        <p role="alert" className="mt-4 font-semibold">
          {problem === 'denied' ? text.alertsDenied : text.alertsFailed}
        </p>
      )}
      <div className="mt-5 space-y-3">
        <button
          type="button"
          disabled={busy || !Object.values(alerts).some(Boolean)}
          onClick={run(() => control.turnOn({ alerts, quiet }))}
          className={`${BUTTON} bg-body text-on-body`}
        >
          {busy ? text.alertsWorking : on ? text.alertsSave : text.alertsTurnOn}
        </button>
        {on && (
          <button
            type="button"
            disabled={busy}
            onClick={run(control.turnOff)}
            className={`${BUTTON} border border-quiet`}
          >
            {text.alertsTurnOff}
          </button>
        )}
      </div>
    </>
  );
}

export default function AlertsSheet({ control, onClose }) {
  const text = useText();
  return (
    <Sheet title={text.alertsTitle} onClose={onClose}>
      {control.status === 'install' ? (
        <InstallFirst />
      ) : (
        <Choices control={control} onClose={onClose} />
      )}
    </Sheet>
  );
}
