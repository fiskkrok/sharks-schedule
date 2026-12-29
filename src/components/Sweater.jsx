import { useText } from '../text';
import ModeToggle from './ModeToggle';

/** The back of his sweater: whatever team he plays for, this is what he wears. */
export default function Sweater({
  lastName,
  number,
  subtitle,
  mode,
  onToggleMode,
}) {
  const text = useText();
  const { code, label } = text.switchTo;
  return (
    <header className="relative flex flex-col bg-body text-on-body lg:sticky lg:top-0 lg:h-dvh lg:justify-center">
      <button
        type="button"
        lang={code}
        onClick={() => text.setLanguage(code)}
        className="absolute top-[max(0.5rem,env(safe-area-inset-top))] left-3 min-h-11 px-2 font-medium focus-visible:outline-current"
      >
        {label}
      </button>
      <ModeToggle mode={mode} onToggle={onToggleMode} />
      <h1 className="pt-[max(1.75rem,env(safe-area-inset-top))] text-center font-display text-[2.75rem] leading-none max-[350px]:text-4xl font-extrabold tracking-[0.08em] uppercase lg:text-7xl">
        {lastName || '\u00a0'}
      </h1>
      {number === null ? null : (
        <svg
          viewBox="0 0 320 172"
          className="mx-auto h-40 overflow-visible sm:h-52 lg:h-80"
          role="img"
          aria-label={number ? text.numberLabel(number) : undefined}
          aria-hidden={!number}
        >
          <text
            x="160"
            y="158"
            textAnchor="middle"
            fontSize="208"
            fontWeight="900"
            className="font-display"
            fill="var(--number)"
            stroke="var(--trim)"
            strokeWidth="13"
            strokeLinejoin="round"
            paintOrder="stroke"
          >
            {number}
          </text>
        </svg>
      )}
      <p className="min-h-6 px-5 pb-5 text-center font-medium lg:text-xl">
        {subtitle}
      </p>
      <div aria-hidden="true" className="lg:absolute lg:inset-x-0 lg:bottom-16">
        <div
          className="h-2.5 lg:h-6"
          style={{ background: 'var(--stripe-1)' }}
        />
        <div
          className="h-2.5 lg:h-6"
          style={{ background: 'var(--stripe-2)' }}
        />
        <div
          className="h-2.5 lg:h-6"
          style={{ background: 'var(--stripe-3)' }}
        />
        <div className="h-2.5 bg-body lg:h-6" />
      </div>
    </header>
  );
}
