import { moveToTrash } from '@/shared/growth/recoveryClient';
import { useState, type FormEvent } from 'react';
import { Trash2 } from 'lucide-react';
import { addDoc, collection, doc } from 'firebase/firestore';
import { toast } from 'sonner';
import { db } from '@/lib/firebase';
import { Button } from '@shared/design-system';
import { Empty, Field, Panel, input, line, muted } from './FinanceToolPrimitives';
import type { CategoryRule } from './financeToolData';
import { HubSelect } from '@/shared/components/HubSelect';

export function RulesPanel({ uid, rules, ready, error }: { uid: string; rules: CategoryRule[]; ready: boolean; error: boolean }) {
  const [busy, setBusy] = useState(false);
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const pattern = String(data.get('pattern') || '').trim();
    const category = String(data.get('category') || '').trim();
    const matchMode = String(data.get('mode') || 'contains');
    const activityType = String(data.get('type') || 'all');
    if (!pattern || !category) return;
    setBusy(true);
    try {
      await addDoc(collection(db, 'personalFinance', uid, 'tools'), { kind: 'rule', pattern, category, matchMode, activityType, createdAt: Date.now() });
      form.reset();
      toast.success('Regra criada');
    } catch { toast.error('Não foi possível salvar a regra.'); }
    finally { setBusy(false); }
  }

  async function remove(id: string) {
    try { await moveToTrash(uid,'tools',id); toast.success('Regra removida'); }
    catch { toast.error('Não foi possível remover a regra.'); }
  }

  return (
    <Panel title="Categorias automáticas" description="Defina palavras que sugerem uma categoria na importação e no lançamento por texto.">
      <form onSubmit={save} className="grid items-end gap-3 sm:grid-cols-2 xl:grid-cols-[repeat(4,minmax(0,1fr))_auto]">
        <Field label="Termo da descrição"><input className={input} name="pattern" placeholder="Ex.: padaria central" maxLength={120} required /></Field>
        <Field label="Categoria sugerida"><input className={input} name="category" placeholder="Ex.: Alimentação" maxLength={80} required /></Field>
        <Field label="Correspondência"><HubSelect className={input} name="mode"><option value="contains">Contém</option><option value="startsWith">Começa com</option><option value="exact">Igual a</option></HubSelect></Field>
        <Field label="Tipo de lançamento"><HubSelect className={input} name="type"><option value="all">Receitas e despesas</option><option value="income">Receitas</option><option value="expense">Despesas</option></HubSelect></Field>
        <Button type="submit" disabled={busy || error} className="min-h-10">Criar regra</Button>
      </form>
      <div className={`mt-4 pt-4 ${line}`}>
        {error ? <Empty>Erro ao carregar as regras.</Empty> : !ready ? <p className={muted}>Carregando regras…</p> : !rules.length ? <Empty>Nenhuma regra cadastrada.</Empty> : (
          <ul className="divide-y divide-text-muted/15">
            {[...rules].sort((a, b) => b.createdAt - a.createdAt).map(rule => (
              <li key={rule.id} className="flex min-w-0 flex-wrap items-center justify-between gap-2 py-2">
                <p className="min-w-0 break-words text-sm text-text-main"><strong>{rule.pattern}</strong><span aria-hidden className="text-text-muted"> → </span><span className="text-text-muted">{rule.category}</span></p>
                <Button variant="ghost" size="sm" aria-label={`Remover regra ${rule.pattern}`} onClick={() => void remove(rule.id)}><Trash2 size={16} /></Button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Panel>
  );
}
