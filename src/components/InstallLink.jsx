import { useState } from 'react';
import { useInstall } from '../hooks/useInstall';
import { useText } from '../text';
import Sheet from './Sheet';

/** Only shows where the app can be installed and isn't yet. */
export default function InstallLink() {
  const text = useText();
  const { how, ask } = useInstall();
  const [open, setOpen] = useState(false);
  if (!how) return null;

  return (
    <div className="px-5 pt-4">
      <button
        type="button"
        onClick={how === 'prompt' ? ask : () => setOpen(true)}
        className="min-h-11 text-left font-semibold text-accent underline underline-offset-4"
      >
        {text.install}
      </button>
      {open && (
        <Sheet title={text.install} onClose={() => setOpen(false)}>
          <ol className="mt-3 list-decimal space-y-2 pl-6">
            {text.installSteps.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
          <p className="mt-4 text-[0.9375rem] text-muted">{text.installBody}</p>
        </Sheet>
      )}
    </div>
  );
}
