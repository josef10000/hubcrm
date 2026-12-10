import {
  forwardRef, useCallback, useEffect, useId, useImperativeHandle, useLayoutEffect, useRef, useState,
  type KeyboardEvent, type SelectHTMLAttributes,
} from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown } from 'lucide-react';
import { useOutsideDismiss } from '@/shared/hooks/useOutsideDismiss';
import './HubSelect.css';

interface Choice {
  index: number;
  value: string;
  label: string;
  disabled: boolean;
  selected: boolean;
  group: string;
}
interface PopupPosition { left: number; top: number; width: number; maxHeight: number; zIndex: number; surface: string; text: string; border: string; accent: string; muted: string }

function readChoices(select: HTMLSelectElement): Choice[] {
  return Array.from(select.options, (option, index) => ({
    index, value: option.value, label: option.label || option.textContent || '',
    disabled: option.disabled || (option.parentElement instanceof HTMLOptGroupElement && option.parentElement.disabled),
    selected: option.selected,
    group: option.parentElement instanceof HTMLOptGroupElement ? option.parentElement.label : '',
  }));
}
function labelFor(select: HTMLSelectElement, originalId?: string) {
  const labels = Array.from(select.labels || []);
  if (originalId) labels.push(...Array.from(document.querySelectorAll('label')).filter(label => label.htmlFor === originalId));
  const label = labels[0] || select.closest('label');
  if (!label) return '';
  const copy = label.cloneNode(true) as HTMLElement;
  copy.querySelectorAll('select,button,input,textarea,[data-hub-popup]').forEach(element => element.remove());
  return copy.textContent?.replace(/\s+/g, ' ').trim() || '';
}
function stackIndex(trigger: HTMLElement) {
  let highest = 1000;
  for (let element: HTMLElement | null = trigger; element; element = element.parentElement) {
    const value = Number.parseInt(getComputedStyle(element).zIndex, 10);
    if (Number.isFinite(value)) highest = Math.max(highest, value + 1);
  }
  return highest;
}
function popupRoot(trigger: HTMLElement | null): HTMLElement | null {
  if (typeof document === 'undefined') return null;
  const fullscreen = document.fullscreenElement;
  if (fullscreen && trigger && fullscreen.contains(trigger)) return fullscreen as HTMLElement;
  return trigger?.closest<HTMLElement>('dialog[open]') ?? document.body;
}
function popupTokens(trigger: HTMLElement) {
  const computed = getComputedStyle(trigger);
  let surface = computed.backgroundColor;
  for (let parent = trigger.parentElement; parent && (!surface || surface === 'rgba(0, 0, 0, 0)'); parent = parent.parentElement) {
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

/** Native form semantics with a themed, keyboard-accessible options panel. */
export const HubSelect = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement>>(function HubSelect({
  children, className = '', style, id, onChange, onInvalid, onFocus, onBlur, onKeyDown,
  onClick, onMouseDown, tabIndex, autoFocus, ...props
}, forwardedRef) {
  const generatedId = useId().replace(/:/g, '');
  const nativeRef = useRef<HTMLSelectElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const popupRef = useRef<HTMLDivElement>(null);
  const popupId = 'hub-select-' + generatedId;
  const [open, setOpen] = useState(false);
  const [choices, setChoices] = useState<Choice[]>([]);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [position, setPosition] = useState<PopupPosition | null>(null);
  const [label, setLabel] = useState('');
  const [invalid, setInvalid] = useState('');
  const choiceKey = useRef('');
  const typeahead = useRef({ text: '', at: 0 });
  useImperativeHandle(forwardedRef, () => nativeRef.current!, []);

  const sync = useCallback(() => {
    const native = nativeRef.current;
    if (!native) return;
    const next = readChoices(native);
    const key = JSON.stringify(next);
    if (key !== choiceKey.current) {
      choiceKey.current = key;
      setChoices(next);
    }
    setLabel(previous => {
      const nextLabel = labelFor(native, id);
      return previous === nextLabel ? previous : nextLabel;
    });
  }, [id]);

  useLayoutEffect(sync, [sync, children, props.value, props.defaultValue, props.multiple, props.disabled]);
  useEffect(() => {
    const form = nativeRef.current?.form;
    if (!form) return;
    let timer: ReturnType<typeof setTimeout>;
    const reset = () => { timer = setTimeout(() => { sync(); setInvalid(''); setOpen(false); }, 0); };
    form.addEventListener('reset', reset);
    return () => { form.removeEventListener('reset', reset); clearTimeout(timer); };
  }, [sync, props.form]);
  useEffect(() => { if (autoFocus) triggerRef.current?.focus(); }, [autoFocus]);
  useEffect(() => { if (props.disabled) setOpen(false); }, [props.disabled]);

  const close = useCallback(() => setOpen(false), []);
  useOutsideDismiss(open, close, triggerRef, { additionalRefs: [popupRef], ignorePopups: false });
  const placePopup = useCallback(() => {
    const trigger = triggerRef.current;
    if (!trigger) return;
    const box = trigger.getBoundingClientRect();
    const viewport = window.visualViewport;
    const viewportTop = viewport?.offsetTop || 0;
    const viewportLeft = viewport?.offsetLeft || 0;
    const viewportHeight = viewport?.height || window.innerHeight;
    const viewportWidth = viewport?.width || window.innerWidth;
    const availableBelow = viewportTop + viewportHeight - box.bottom - 12;
    const availableAbove = box.top - viewportTop - 12;
    const above = availableBelow < 180 && availableAbove > availableBelow;
    const maxHeight = Math.max(80, Math.min(320, above ? availableAbove : availableBelow));
    const width = Math.min(Math.max(box.width, 180), viewportWidth - 24);
    setPosition({
      left: Math.max(viewportLeft + 12, Math.min(box.left, viewportLeft + viewportWidth - width - 12)),
      top: above ? Math.max(viewportTop + 12, box.top - maxHeight - 6) : box.bottom + 6,
      width, maxHeight, zIndex: stackIndex(trigger), ...popupTokens(trigger),
    });
  }, []);
  useEffect(() => {
    if (!open) return;
    placePopup();
    const resize = new ResizeObserver(placePopup);
    if (triggerRef.current) resize.observe(triggerRef.current);
    window.addEventListener('resize', placePopup);
    window.addEventListener('scroll', placePopup, true);
    window.visualViewport?.addEventListener('resize', placePopup);
    return () => {
      resize.disconnect();
      window.removeEventListener('resize', placePopup);
      window.removeEventListener('scroll', placePopup, true);
      window.visualViewport?.removeEventListener('resize', placePopup);
    };
  }, [open, placePopup]);
  useEffect(() => {
    if (!open || activeIndex < 0) return;
    popupRef.current?.querySelector<HTMLElement>('[data-option-index="' + activeIndex + '"]')?.scrollIntoView({ block: 'nearest' });
  }, [open, activeIndex]);

  const show = () => {
    if (props.disabled) return;
    sync();
    const currentChoices = nativeRef.current ? readChoices(nativeRef.current) : choices;
    setActiveIndex(currentChoices.find(option => option.selected && !option.disabled)?.index ?? currentChoices.find(option => !option.disabled)?.index ?? -1);
    placePopup();
    setOpen(true);
  };
  const choose = (index: number) => {
    const native = nativeRef.current;
    const option = native?.options[index];
    if (!native || !option || props.disabled || option.disabled || (option.parentElement instanceof HTMLOptGroupElement && option.parentElement.disabled)) return;
    let changed = true;
    if (props.multiple) option.selected = !option.selected;
    else if (native.value !== option.value) Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value')?.set?.call(native, option.value);
    else changed = false;
    if (changed) {
      native.dispatchEvent(new Event('input', { bubbles: true }));
      native.dispatchEvent(new Event('change', { bubbles: true }));
    }
    setInvalid('');
    sync();
    if (!props.multiple) setOpen(false);
    triggerRef.current?.focus({ preventScroll: true });
  };
  const move = (direction: number) => {
    const enabled = choices.filter(option => !option.disabled);
    if (!enabled.length) return;
    const cursor = enabled.findIndex(option => option.index === activeIndex);
    const next = Math.max(0, Math.min(enabled.length - 1, cursor + direction));
    setActiveIndex(enabled[next].index);
  };
  const handleKey = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (props.disabled) return;
    if (onKeyDown && nativeRef.current) {
      const nativeEvent = new window.KeyboardEvent('keydown', {
        key: event.key, code: event.code, bubbles: true, cancelable: true,
        shiftKey: event.shiftKey, ctrlKey: event.ctrlKey, altKey: event.altKey, metaKey: event.metaKey,
      });
      nativeRef.current.dispatchEvent(nativeEvent);
      if (nativeEvent.defaultPrevented) { event.preventDefault(); return; }
    }
    if (event.key === 'Tab') { setOpen(false); return; }
    if (event.key === 'Escape') {
      if (open) { event.preventDefault(); event.stopPropagation(); setOpen(false); }
      return;
    }
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault(); event.stopPropagation();
      if (!open) show(); else move(event.key === 'ArrowDown' ? 1 : -1);
      return;
    }
    if (event.key === 'Home' || event.key === 'End') {
      event.preventDefault(); event.stopPropagation();
      if (!open) show();
      const enabled = choices.filter(option => !option.disabled);
      setActiveIndex((event.key === 'Home' ? enabled[0] : enabled[enabled.length - 1])?.index ?? -1);
      return;
    }
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault(); event.stopPropagation();
      if (!open) show(); else if (activeIndex >= 0) choose(activeIndex);
      return;
    }
    if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
      event.preventDefault(); event.stopPropagation();
      const now = Date.now();
      const prefix = now - typeahead.current.at < 700 ? typeahead.current.text + event.key : event.key;
      typeahead.current = { text: prefix, at: now };
      const match = choices.find(option => !option.disabled && option.label.toLocaleLowerCase().startsWith(prefix.toLocaleLowerCase()));
      if (!open) show();
      if (match) setActiveIndex(match.index);
    }
  };

  const selected = choices.filter(option => option.selected).map(option => option.label).join(', ');
  const explicitLabel = props['aria-label'];
  const invalidId = popupId + '-error';
  const portalRoot = popupRoot(triggerRef.current);

  return <>
    <select
      {...props} id={id ? id + '--native' : popupId + '-native'} ref={nativeRef} tabIndex={-1}
      aria-hidden="true" className="hub-select-native"
      onChange={event => { onChange?.(event); queueMicrotask(sync); }}
      onInvalid={event => { onInvalid?.(event); event.preventDefault(); setInvalid(event.currentTarget.validationMessage); triggerRef.current?.focus(); }}
      onFocus={event => { onFocus?.(event); if (document.activeElement === event.currentTarget) triggerRef.current?.focus(); }}
      onBlur={onBlur} onKeyDown={onKeyDown} onClick={onClick} onMouseDown={onMouseDown}
    >{children}</select>
    <button
      id={id || popupId + '-trigger'} ref={triggerRef} type="button" role="combobox"
      data-hub-select-trigger="true" className={'hub-select-trigger ' + className} style={style}
      aria-label={explicitLabel || (!props['aria-labelledby'] ? label || props.title || 'Selecionar opção' : undefined)}
      aria-labelledby={props['aria-labelledby']} aria-describedby={[props['aria-describedby'], invalid ? invalidId : ''].filter(Boolean).join(' ') || undefined}
      aria-expanded={open} aria-controls={open ? popupId : undefined} aria-haspopup="listbox"
      aria-activedescendant={open && activeIndex >= 0 ? popupId + '-option-' + activeIndex : undefined}
      aria-invalid={props['aria-invalid'] || Boolean(invalid)} aria-required={props.required}
      disabled={props.disabled} tabIndex={tabIndex} title={props.title}
      onClick={() => open ? setOpen(false) : show()} onKeyDown={handleKey}
      onFocus={event => nativeRef.current?.dispatchEvent(new FocusEvent('focusin', { bubbles: true, relatedTarget: event.relatedTarget }))}
      onBlur={event => nativeRef.current?.dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: event.relatedTarget }))}
    ><span className="hub-select-value">{selected || '\u00a0'}</span><ChevronDown className="hub-select-chevron" size={14} aria-hidden="true"/></button>
    {invalid && <span id={invalidId} role="alert" className="hub-select-error">{invalid}</span>}
    {open && position && portalRoot && createPortal(
      <div ref={popupRef} id={popupId} role="listbox" aria-label={explicitLabel || label || 'Opções'} aria-multiselectable={props.multiple || undefined}
        data-hub-popup="true" data-dock-suppress="true" className="hub-select-popup" style={popupStyle(position)}
        onPointerDown={event => event.stopPropagation()} onMouseDown={event => { event.preventDefault(); event.stopPropagation(); }} onClick={event => event.stopPropagation()}>
        {choices.length ? choices.map((option, index) => <div key={option.index}>
          {option.group && option.group !== choices[index - 1]?.group && <div className="hub-select-group" role="presentation">{option.group}</div>}
          <div id={popupId + '-option-' + option.index} role="option" aria-selected={option.selected} aria-disabled={option.disabled || undefined}
            data-option-index={option.index} data-option-value={option.value} data-active={activeIndex === option.index || undefined} className="hub-select-option"
            onPointerMove={() => { if (!option.disabled) setActiveIndex(option.index); }} onClick={() => choose(option.index)}>
            <span>{option.label || '\u00a0'}</span>{option.selected && <Check size={14} aria-hidden="true"/>}
          </div>
        </div>) : <p className="hub-select-empty">Nenhuma opção disponível</p>}
      </div>, portalRoot,
    )}
  </>;
});
