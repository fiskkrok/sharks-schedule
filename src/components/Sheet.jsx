import { useEffect, useRef } from 'react';
import { useText } from '../text';

/** A modal that slides up on phones. Closes on the button, Esc or outside. */
export default function Sheet({ title, above, onClose, children }) {
  const text = useText();
  const ref = useRef(null);

  useEffect(() => {
    if (!ref.current.open) ref.current.showModal();
  }, []);

  return (
    <dialog
      ref={ref}
      className="sheet"
      aria-labelledby="sheet-title"
      onClose={onClose}
      onClick={(event) => event.target === ref.current && ref.current.close()}
    >
      <div className="p-5 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
        <div className="flex items-start justify-between gap-4">
          <div>
            {above && <p className="text-muted">{above}</p>}
            <h2 id="sheet-title" className="text-lg leading-snug font-semibold">
              {title}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => ref.current.close()}
            aria-label={text.close}
            className="-mt-2 -mr-2 grid size-11 shrink-0 place-items-center text-muted"
          >
            <svg
              viewBox="0 0 24 24"
              className="size-6"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <path d="M5 5l14 14M19 5L5 19" />
            </svg>
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
