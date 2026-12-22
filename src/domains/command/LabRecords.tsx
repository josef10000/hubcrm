import { useEditHistory } from './recovery15/useEditHistory';
import { moveToTrash } from '@/shared/growth/recoveryClient';
import { useEffect, useState, type ReactNode } from 'react';
import { collection, doc, limit, onSnapshot, orderBy, query, runTransaction } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { HubSelect } from '@/shared/components/HubSelect';

export const field = 'block w-full mt-1 rounded-xl border border-text-muted/20 px-3 py-2 bg-transparent';
export const action =
  'rounded-xl px-4 py-2 text-sm font-semibold bg-primary-500/15 text-primary-400 hover:bg-primary-500/25 disabled:opacity-50';
export function MetricTile({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className="hub-metric-tile">
      <span data-hub-metric-label>{label}</span>
      <strong className="break-words" data-hub-metric-value>
        {value}
      </strong>
      {note && <small data-hub-metric-note>{note}</small>}
    </div>
  );
}
type RecordData<T> = { id: string; name: string; value: T; version: number; updatedAt: number };
type Props<T> = {
  orgId: string;
  bucket: 'enterpriseExperiments' | 'enterpriseScenarios';
  create: () => T;
  valid: (v: T) => boolean;
  children: (value: T, set: (value: T) => void) => ReactNode;
};
export function LabRecords<T>({ orgId, bucket, create, valid, children }: Props<T>) {
  const [rows, setRows] = useState<RecordData<T>[]>([]);
  const [current, setCurrent] = useState<RecordData<T>>(() => ({
    id: '',
    name: '',
    value: create(),
    version: 0,
    updatedAt: 0,
  }));
  const [count, setCount] = useState(30);
  const [failed, setFailed] = useState(false);
  const [saving, setSaving] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [status, setStatus] = useState('');
  const [dirty, setDirty] = useState(false);
  const [pending, setPending] = useState<string | null>(null);
  useEffect(
    () =>
      onSnapshot(
        query(collection(db, 'organizations', orgId, bucket), orderBy('updatedAt', 'desc'), limit(count)),
        (snap) => {
          setRows(
            snap.docs
              .map((d) => ({ ...d.data(), id: d.id }) as RecordData<T>)
              .filter(
                (r) => typeof r.name === 'string' && Number.isInteger(r.version) && r.value && valid(r.value),
              ),
          );
          setFailed(false);
        },
        () => setFailed(true),
      ),
    [orgId, bucket, count, valid],
  );
  const history=useEditHistory(current,value=>{setCurrent(value);setDirty(true);setConfirm(false);setStatus('');});
  function open(id: string) {
    const next = rows.find((row) => row.id === id);
    if (id && !next) return;
    history.reset();
    setCurrent(next ?? { id: '', name: '', value: create(), version: 0, updatedAt: 0 });
    setConfirm(false);
    setStatus('');
    setDirty(false);
    setPending(null);
  }
  function edit(change: Partial<RecordData<T>>) {
    history.remember();
    setCurrent({ ...current, ...change });
    setDirty(true);
    setStatus('');
    setConfirm(false);
  }
  async function save(mode: 'write' | 'remove' | 'copy') {
    setSaving(true);
    setStatus('');
    const root = collection(db, 'organizations', orgId, bucket);
    const existing = !!current.id && mode !== 'copy';
    const ref = existing ? doc(root, current.id) : doc(root);
    const next = {
      name: current.name.trim(),
      value: current.value,
      version: existing ? current.version + 1 : 1,
      updatedAt: Date.now(),
    };
    try {
      if (mode === 'remove') await moveToTrash(orgId,bucket,current.id,current.version);
      else await runTransaction(db, async (tx) => {
        if (existing && (await tx.get(ref)).data()?.version !== current.version) throw new Error('stale');
        tx.set(ref, next);
      });
      if (mode === 'remove') open('');
      else {
        history.reset();
        setCurrent({ ...next, id: ref.id });
        setDirty(false);
      }
      setStatus(mode === 'remove' ? 'Registro enviado à lixeira.' : 'Registro salvo.');
    } catch (e) {
      setStatus(
        e instanceof Error && e.message === 'stale'
          ? 'O registro foi alterado em outra tela. Salve uma cópia ou recarregue.'
          : 'Não foi possível salvar. Confira a conexão e suas permissões.',
      );
    } finally {
      setSaving(false);
      setConfirm(false);
    }
  }
  const canSave = current.name.trim().length > 0 && valid(current.value);
  const changeRecord = (id: string) => (dirty ? setPending(id) : open(id));
  return (
    <fieldset disabled={saving} className="min-w-0">
      <div className="my-4 flex flex-wrap items-end gap-3 text-sm">
        <label className="min-w-0 flex-1 basis-56">
          Registros
          <HubSelect className={field} value={current.id} onChange={(e) => changeRecord(e.target.value)}>
            <option value="">Novo registro</option>
            {current.id && !rows.some((r) => r.id === current.id) && (
              <option value={current.id}>{current.name}</option>
            )}
            {rows.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name} · {new Date(r.updatedAt).toLocaleDateString('pt-BR')}
              </option>
            ))}
          </HubSelect>
        </label>
        {rows.length === count && (
          <button className={action} onClick={() => setCount(count + 30)}>
            Carregar mais
          </button>
        )}
        <label className="flex-1 basis-56">
          Nome
          <input
            maxLength={100}
            className={field}
            value={current.name}
            onChange={(e) => edit({ name: e.target.value })}
          />
        </label>
        <button type="button" className={action} disabled={!history.canUndo} onClick={history.undo}>Desfazer</button>
        <button type="button" className={action} disabled={!history.canRedo} onClick={history.redo}>Refazer</button>
        <button className={action} disabled={!canSave} onClick={() => void save('write')}>
          {saving ? 'Aguarde…' : 'Salvar'}
        </button>
        {current.id && (
          <>
            <button className={action} disabled={!canSave} onClick={() => void save('copy')}>
              Salvar cópia
            </button>
            <button onClick={() => setConfirm(true)} className="p-2 text-rose-400">
              Excluir
            </button>
          </>
        )}
      </div>
      {pending !== null && (
        <div role="alert">
          Descartar alterações?{' '}
          <button className={action} onClick={() => open(pending)}>
            Descartar
          </button>{' '}
          <button className={action} onClick={() => setPending(null)}>
            Cancelar
          </button>
        </div>
      )}
      {confirm && (
        <div role="alert">
          Excluir este registro?{' '}
          <button className={action} onClick={() => void save('remove')}>
            Confirmar exclusão
          </button>{' '}
          <button className={action} onClick={() => setConfirm(false)}>
            Cancelar
          </button>
        </div>
      )}
      {failed && <p role="alert">Não foi possível consultar os registros.</p>}
      <p role="status" className="my-2 text-xs text-text-muted">
        {status || (dirty ? 'Alterações ainda não salvas.' : '')}
      </p>
      <div key={current.id}>{children(current.value, (value) => edit({ value }))}</div>
    </fieldset>
  );
}
