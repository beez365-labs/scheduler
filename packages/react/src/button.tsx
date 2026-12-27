'use client';

import { useEffect, useId, useLayoutEffect, useRef, useState, type ButtonHTMLAttributes, type RefObject } from 'react';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'outlined' | 'primary' | 'danger' | 'text';
  size?: 'normal' | 'small' | 'round';
  /** A short help text, shown on hover and on keyboard focus, and read after the button's own label. */
  tip?: string;
  /** It is working: the button keeps the focus, but does nothing. */
  busy?: boolean;
}

/** The scheduler's button: a native one, in the theme's colours. */
export function Button({ variant = 'outlined', size = 'normal', tip, busy, onClick, children, ...rest }: ButtonProps) {
  const ref = useRef<HTMLButtonElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [tipShown, setTipShown] = useState(false);
  const tipId = useId();

  function showTip(): void {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setTipShown(true), 400);
  }

  function hideTip(): void {
    clearTimeout(timer.current);
    setTipShown(false);
  }

  useEffect(() => () => clearTimeout(timer.current), []);

  return (
    <>
      <button type="button" {...rest} ref={ref}
        className={`beez-scheduler__button beez-scheduler__button--${variant} beez-scheduler__button--${size}`}
        // Not `disabled`, which would lose the focus.
        aria-disabled={busy || undefined}
        aria-describedby={tipShown ? tipId : undefined}
        onClick={click => {
          hideTip();
          if (busy) {
            click.preventDefault();
          } else {
            onClick?.(click);
          }
        }}
        onPointerEnter={pointer => pointer.pointerType === 'mouse' && showTip()}
        onPointerLeave={hideTip}
        onFocus={focus => focus.currentTarget.matches(':focus-visible') && showTip()}
        onBlur={hideTip}
        onKeyDown={key => key.key === 'Escape' && hideTip()}>
        {children}
      </button>
      {tip && tipShown && <Tooltip id={tipId} text={tip} anchor={ref} onHide={hideTip} />}
    </>
  );
}

/** Under its button, or above it when there is no room. A popover, so nothing on the page can cover or cut it. */
function Tooltip({ id, text, anchor, onHide }: {
  id: string; text: string; anchor: RefObject<HTMLButtonElement | null>; onHide: () => void;
}) {
  const ref = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const tooltip = ref.current;
    if (!tooltip || !anchor.current) {
      return;
    }
    tooltip.showPopover();
    const button = anchor.current.getBoundingClientRect();
    const box = tooltip.getBoundingClientRect();
    const below = button.bottom + 8;
    const left = button.left + button.width / 2 - box.width / 2;
    tooltip.style.top = `${below + box.height > window.innerHeight ? button.top - 8 - box.height : below}px`;
    tooltip.style.left = `${Math.max(8, Math.min(left, window.innerWidth - box.width - 8))}px`;
    // It would stay behind when something scrolls.
    window.addEventListener('scroll', onHide, { capture: true, once: true });
    return () => window.removeEventListener('scroll', onHide, { capture: true });
  }, []);

  return <span ref={ref} id={id} role="tooltip" popover="manual" className="beez-scheduler__tooltip">{text}</span>;
}
