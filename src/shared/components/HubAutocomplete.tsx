import {
  forwardRef, useCallback, useEffect, useId, useImperativeHandle, useLayoutEffect, useRef, useState,
  type InputHTMLAttributes, type KeyboardEvent,
} from 'react';
import { createPortal } from 'react-dom';
import { Check } from 'lucide-react';
import { useOutsideDismiss } from '@/shared/hooks/useOutsideDismiss';
import './HubSelect.css';

interface PopupPosition { left: number; top: number; width: number; maxHeight: number; zIndex: number; surface: string; text: string; border: string; accent: string; muted: string }
export interface HubAutocompleteProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'list'> {
  options: readonly string[];
  maxSuggestions?: number;
}

function findPortalRoot(input: HTMLElement | null): HTMLElement | null {
  if (typeof document === 'undefined') return null;
  const fullscreen = document.fullscreenElement;
  if (fullscreen && input && fullscreen.contains(input)) return fullscreen as HTMLElement;
  const dialog = input?.closest<HTMLElement>('dialog[open]');
  return dialog ?? document.body;
}

function zIndexFor(input: HTMLElement) {
  let zIndex = 1000;
  for (let element: HTMLElement | null = input; element; element = element.parentElement) {
    const value = Number.parseInt(getComputedStyle(element).zIndex, 10);
    if (Number.isFinite(value)) zIndex = Math.max(zIndex, value + 1);
  }
  return zIndex;
}
function popupTokens(input: HTMLElement) {
  const computed = getComputedStyle(input);
  let surface = computed.backgroundColor;
  for (let parent = input.parentElement; parent && (!surface || surface === 'rgba(0, 0, 0, 0)'); parent = parent.parentElement) {
    surface = getComputedStyle(parent).backgroundColor;
  }
  return {
    surface: surface && surface !== 'rgba(0, 0, 0, 0)' ? surface : 'var(--surface-elevated, #101722)',
    text: computed.color || 'var(--text-main, #e8edf5)',
    border: computed.borderTopColor || 'var(--hub-border, #7c879738)',
    accent: computed.getPropertyValue('--primary-400').trim() || 'var(--primary-400, #2dd4bf)',
    muted: computed.getPropertyValue('--text-muted').trim() || 'var(--text-muted, #94a3b8)',
  };
}
function popupStyle(position: PopupPosition): React.CSSProperties {
  const { surface, text, border, accent, muted, ...geometry } = position;
  return { ...geometry, '--hub-surface': surface, '--hub-text': text, '--hub-border': border, '--primary-400': accent, '--hub-text-muted': muted } as React.CSSProperties;
}

/** Editable text input with Hub themed suggestions and native input/form semantics. */
export const HubAutocomplete = forwardRef<HTMLInputElement, HubAutocompleteProps>(function HubAutocomplete({
  options, maxSuggestions = 8, className = '', style, id, value, defaultValue, onChange, onKeyDown, onFocus, onBlur,
  disabled, readOnly, autoComplete, ...props
}, forwardedRef) {
  const inputRef = useRef<HTMLInputElement>(null);
  const popupRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [position, setPosition] = useState<PopupPosition | null>(null);
  const [active, setActive] = useState(-1);
  const listId = `hub-autocomplete-${useId().replace(/:/g, '')}`;
  const controlled = value !== undefined;
  const [uncontrolledValue, setUncontrolledValue] = useState(String(defaultValue ?? ''));
  const currentValue = controlled ? String(value ?? '') : uncontrolledValue;
  const suggestions = currentValue.trim()
    ? options.filter(option => option.toLocaleLowerCase().includes(currentValue.trim().toLocaleLowerCase())).slice(0, Math.max(1, maxSuggestions))
    : options.slice(0, Math.max(1, maxSuggestions));

  useImperativeHandle(forwardedRef, () => inputRef.current!, []);
  const close = useCallback(() => setOpen(false), []);
  useOutsideDismiss(open, close, inputRef, { additionalRefs: [popupRef], ignorePopups: false });
  const placePopup = useCallback(() => {
    const input = inputRef.current;
    if (!input) return;
    const box = input.getBoundingClientRect();
    const viewport = window.visualViewport;
    const top = viewport?.offsetTop || 0;
    const left = viewport?.offsetLeft || 0;
    const height = viewport?.height || window.innerHeight;
    const width = viewport?.width || window.innerWidth;
    const below = top + height - box.bottom - 12;
    const above = box.top - top - 12;
    const useAbove = below < 170 && above > below;
    const maxHeight = Math.max(80, Math.min(280, useAbove ? above : below));
    const popupWidth = Math.min(Math.max(box.width, 180), width - 24);
    setPosition({
      left: Math.max(left + 12, Math.min(box.left, left + width - popupWidth - 12)),
      top: useAbove ? Math.max(top + 12, box.top - maxHeight - 6) : box.bottom + 6,
      width: popupWidth, maxHeight, zIndex: zIndexFor(input), ...popupTokens(input),
    });
  }, []);
  useLayoutEffect(() => { if (open) placePopup(); }, [open, placePopup, suggestions.length]);
  useEffect(() => {
    if (!open) return;
    const observer = new ResizeObserver(placePopup);
    if (inputRef.current) observer.observe(inputRef.current);
    window.addEventListener('resize', placePopup);
    window.addEventListener('scroll', placePopup, true);
    window.visualViewport?.addEventListener('resize', placePopup);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', placePopup);
      window.removeEventListener('scroll', placePopup, true);
      window.visualViewport?.removeEventListener('resize', placePopup);
    };
  }, [open, placePopup]);
  useEffect(() => {
    if (active < 0) return;
    popupRef.current?.querySelector<HTMLElement>(`[data-option-index="${active}"]`)?.scrollIntoView({ block: 'nearest' });
  }, [active]);

  const pick = (next: string) => {
    const input = inputRef.current;
    if (!input || disabled || readOnly) return;
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set;
    setter?.call(input, next);
    if (!controlled) setUncontrolledValue(next);
    input.dispatchEvent(new Event('input', { bubbles: true }));
    setOpen(false);
    input.focus({ preventScroll: true });
  };
  const keyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    onKeyDown?.(event);
    if (event.defaultPrevented) return;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      if (!suggestions.length) return;
      event.preventDefault();
      setOpen(true);
      setActive(current => event.key === 'ArrowDown'
        ? (current + 1 + suggestions.length) % suggestions.length
        : (current <= 0 ? suggestions.length - 1 : current - 1));
    } else if (event.key === 'Enter' && open && active >= 0 && suggestions[active]) {
      event.preventDefault(); pick(suggestions[active]);
    } else if (event.key === 'Tab') setOpen(false);
  };
  const portalRoot = findPortalRoot(inputRef.current);

  return <>
    <input
      {...props} id={id} ref={inputRef} className={className} style={style}
      value={controlled ? value : undefined} defaultValue={controlled ? undefined : defaultValue}
      disabled={disabled} readOnly={readOnly} autoComplete={autoComplete ?? 'off'}
      role="combobox" aria-autocomplete="list" aria-expanded={open && suggestions.length > 0}
      aria-controls={open && suggestions.length ? listId : undefined}
      aria-activedescendant={open && active >= 0 ? `${listId}-option-${active}` : undefined}
      onChange={event => { if (!controlled) setUncontrolledValue(event.currentTarget.value); setActive(-1); setOpen(true); onChange?.(event); }}
      onKeyDown={keyDown}
      onFocus={event => { onFocus?.(event); if (suggestions.length) { setOpen(true); setActive(-1); } }}
      onBlur={onBlur}
    />
    {open && suggestions.length > 0 && position && portalRoot && createPortal(
      <div ref={popupRef} id={listId} role="listbox" data-hub-popup="true" data-dock-suppress="true"
        className="hub-select-popup" style={popupStyle(position)}
        onPointerDown={event => event.stopPropagation()}
        onMouseDown={event => { event.preventDefault(); event.stopPropagation(); }}
        onClick={event => event.stopPropagation()}>
        {suggestions.map((option, index) => <div key={`${option}-${index}`} id={`${listId}-option-${index}`} role="option"
          aria-selected={option === currentValue} data-option-index={index} data-active={active === index || undefined}
          className="hub-select-option" onPointerMove={() => setActive(index)} onClick={() => pick(option)}>
          <span>{option}</span>{option === currentValue && <Check size={14} aria-hidden="true"/>}
        </div>)}
      </div>, portalRoot,
    )}
  </>;
});
