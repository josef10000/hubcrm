import { useEffect, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';
import { Button } from '@shared/design-system';
import { dismissDialogBackdrop } from '@/shared/utils/dialogBackdrop';
import { statusLabels } from '../operationsMeta';

export function Status({value}: {value:string}) { return <span className="ops-status" data-state={value}><i aria-hidden="true" />{statusLabels[value] || value}</span>; }
export function Empty({title,children,action}: {title:string;children:ReactNode;action?:ReactNode}) {
  return <div className="ops-empty"><h3>{title}</h3><p>{children}</p>{action}</div>;
}
export function Field({label,children,hint}: {label:string;children:ReactNode;hint?:string}) {
  return <label className="ops-field"><span>{label}</span>{children}{hint && <small>{hint}</small>}</label>;
}
export function Modal({title,children,onClose,busy=false}: {title:string;children:ReactNode;onClose:()=>void;busy?:boolean}) {
  const element = useRef<HTMLDialogElement>(null);
  const titleId = `ops-dialog-${title.replace(/\W/g,'-')}`;
  useEffect(() => { element.current?.showModal(); },[]);
  return <dialog ref={element} className="ops-dialog" aria-labelledby={titleId} data-dock-suppress="true"
    onClick={event => dismissDialogBackdrop(event, onClose, busy)}
    onCancel={event => { event.preventDefault(); if (!busy) onClose(); }}>
    <header><h2 id={titleId}>{title}</h2><Button type="button" size="sm" variant="ghost" aria-label="Fechar janela" onClick={onClose} disabled={busy}><X size={18}/></Button></header>
    <div className="ops-dialog-body">{children}</div>
  </dialog>;
}
