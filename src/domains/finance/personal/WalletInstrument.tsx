import { useEffect, useId, useRef, useState, useSyncExternalStore, type CSSProperties, type PointerEvent, type ReactNode } from 'react';
import { RotateCw } from 'lucide-react';
import type { BankAccount } from './ledger';
import './PersonalWallet.css';

export interface WalletInstrumentProps {
  kind: 'bank' | 'credit';
  name: string;
  color?: string;
  finish?: BankAccount['style'];
  front: ReactNode;
  back: ReactNode;
  frontDescription: string;
  backDescription: string;
  foreground?: string;
  cardBank?: BankAccount['bankPreset'];
  cardEdition?: string;
  compact?: boolean;
  onActivate?: () => void;
  onTouchActivate?: () => void;
}

const touchQuery = '(hover: none) and (pointer: coarse)';
function watchTouch(refresh: () => void) {
  const media = window.matchMedia(touchQuery);
  media.addEventListener('change', refresh);
  return () => media.removeEventListener('change', refresh);
}

function usesTouch() {
  return window.matchMedia(touchQuery).matches;
}

function readableInk(color?: string) {
  if (!color || !/^#[0-9a-f]{6}$/i.test(color)) return '#ffffff';
  const channels = [1, 3, 5].map(index => parseInt(color.slice(index, index + 2), 16) / 255)
    .map(channel => channel <= .04045 ? channel / 12.92 : ((channel + .055) / 1.055) ** 2.4);
  const luminance = channels[0] * .2126 + channels[1] * .7152 + channels[2] * .0722;
  return luminance > .179 ? '#000000' : '#ffffff';
}

/** Bounded pointer feedback: only the card face moves, never its hit target or neighbors. */
export default function WalletInstrument({
  kind, name, color, finish, front, back, frontDescription, backDescription, foreground,
  cardBank, cardEdition, compact, onActivate, onTouchActivate,
}: WalletInstrumentProps) {
  const [flipped, setFlipped] = useState(false);
  const touch = useSyncExternalStore(watchTouch, usesTouch, () => false);
  const activate = onActivate || (touch ? onTouchActivate : undefined);
  const focusedFace = flipped ? backDescription : frontDescription;
  const toggleFace = () => setFlipped(value => !value);
  const descriptionId = useId();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const frameRef = useRef<number | null>(null);
  const pointerRef = useRef({ x: 0, y: 0 });
  const motionEnabledRef = useRef(false);
  const accent = color && /^#[0-9a-f]{6}$/i.test(color) ? color : 'var(--primary-500)';
  const ink = foreground && /^#[0-9a-f]{6}$/i.test(foreground) ? foreground : readableInk(color);

  function resetMotion() {
    if (frameRef.current !== null) cancelAnimationFrame(frameRef.current);
    frameRef.current = null;
    const button = buttonRef.current;
    if (!button) return;
    button.removeAttribute('data-pointer-active');
    button.style.setProperty('--instrument-tilt-x', '0deg');
    button.style.setProperty('--instrument-tilt-y', '0deg');
    button.style.setProperty('--instrument-shift-x', '0px');
    button.style.setProperty('--instrument-shift-y', '0px');
    button.style.removeProperty('--instrument-light-x');
    button.style.removeProperty('--instrument-light-y');
  }

  useEffect(() => {
    const hover = window.matchMedia('(hover: hover) and (pointer: fine)');
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => {
      motionEnabledRef.current = hover.matches && !reducedMotion.matches;
      if (!motionEnabledRef.current) resetMotion();
    };
    const onVisibility = () => { if (document.hidden) resetMotion(); };
    update();
    hover.addEventListener('change', update);
    reducedMotion.addEventListener('change', update);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      hover.removeEventListener('change', update);
      reducedMotion.removeEventListener('change', update);
      document.removeEventListener('visibilitychange', onVisibility);
      if (frameRef.current !== null) cancelAnimationFrame(frameRef.current);
    };
  }, []);

  function followPointer(event: PointerEvent<HTMLButtonElement>) {
    if (!motionEnabledRef.current || event.pointerType !== 'mouse') return;
    pointerRef.current = { x: event.clientX, y: event.clientY };
    if (frameRef.current !== null) return;
    frameRef.current = requestAnimationFrame(() => {
      frameRef.current = null;
      const button = buttonRef.current;
      if (!button || !motionEnabledRef.current) return;
      const bounds = button.getBoundingClientRect();
      if (!bounds.width || !bounds.height) return;
      const x = Math.max(-1, Math.min(1, (pointerRef.current.x - bounds.left) / bounds.width * 2 - 1));
      const y = Math.max(-1, Math.min(1, (pointerRef.current.y - bounds.top) / bounds.height * 2 - 1));
      button.dataset.pointerActive = 'true';
      button.style.setProperty('--instrument-tilt-x', `${(-y * 3.5).toFixed(2)}deg`);
      button.style.setProperty('--instrument-tilt-y', `${(x * 3.5).toFixed(2)}deg`);
      button.style.setProperty('--instrument-shift-x', `${(x * 1.5).toFixed(2)}px`);
      button.style.setProperty('--instrument-shift-y', `${(y * 1.5).toFixed(2)}px`);
      button.style.setProperty('--instrument-light-x', `${(x * 50 + 50).toFixed(1)}%`);
      button.style.setProperty('--instrument-light-y', `${(y * 50 + 50).toFixed(1)}%`);
    });
  }

  return (
    <><button
      ref={buttonRef}
      type="button"
      className="personal-instrument block w-full cursor-pointer text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary-500"
      data-kind={kind}
      data-flipped={flipped}
      data-finish={finish || 'gradient'}
      data-card-bank={cardBank}
      data-card-edition={cardEdition}
      data-compact={compact || undefined}
      data-light-surface={ink === '#000000' || undefined}
      style={{ '--instrument-accent': accent, '--instrument-ink': ink } as CSSProperties}
      onPointerEnter={followPointer}
      onPointerMove={followPointer}
      onPointerLeave={resetMotion}
      onPointerCancel={resetMotion}
      onBlur={resetMotion}
      onClick={activate || toggleFace}
      aria-label={activate ? `Ver fatura de ${name}` : `Girar ${name}`}
      aria-pressed={activate ? undefined : flipped}
      aria-describedby={descriptionId}
    >
      <span className="sr-only" id={descriptionId}>
        {focusedFace}
      </span>
      <span className="personal-instrument-motion" aria-hidden="true">
        <span className="personal-instrument-rotation">
          <span className="personal-instrument-face">{front}</span>
          {!compact && <span className="personal-instrument-face personal-instrument-back">{back}</span>}
        </span>
        {!activate && <span className="personal-instrument-hint">
          <RotateCw size={13} /> {flipped ? 'Ver frente' : 'Ver verso'}
        </span>}
      </span>
    </button>
    {touch && onTouchActivate && <button type="button" className="personal-instrument-touch-flip"
      onClick={toggleFace} aria-pressed={flipped} aria-describedby={descriptionId}>
      <RotateCw size={14} aria-hidden="true" />{flipped ? 'Ver frente' : 'Ver verso'}
    </button>}</>
  );
}
