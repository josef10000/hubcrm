import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Boxes, ChevronDown } from 'lucide-react';
import type { FunnelProductCategory } from '@/types';
import { HubSelect } from '@/shared/components/HubSelect';
import { productPipeline } from '../productPipeline';
import type { FunnelTemplate } from '../../constants/funnelTemplates';

export function ProductPipelineStart({ create, busy }: { create(template: FunnelTemplate): void; busy: boolean }) {
  const [query] = useSearchParams();
  const [expanded, setExpanded] = useState(query.has('idea'));
  const [title, setTitle] = useState((query.get('idea') || '').slice(0, 120));
  const [brief, setBrief] = useState((query.get('brief') || '').slice(0, 2000));
  const [category, setCategory] = useState<FunnelProductCategory>('digital');
  return (
    <section className="hub-panel p-4">
      <button
        className="flex items-center gap-3 text-left w-full"
        aria-expanded={expanded}
        onClick={() => setExpanded(!expanded)}
      >
        <Boxes className="text-primary-400" />
        <span className="flex-1">
          <strong className="block text-sm">Criar produto por etapas</strong>
          <span className="text-xs text-text-muted">
            12 blocos conectados da ideia à otimização, com responsáveis, prazos e entregas.
          </span>
        </span>
        <ChevronDown size={16} className={expanded ? 'rotate-180' : ''} />
      </button>
      {expanded && (
        <form
          className="grid gap-3 mt-4 text-sm sm:grid-cols-[1fr_12rem]"
          onSubmit={(e) => {
            e.preventDefault();
            if (!busy && title.trim())
              create(productPipeline(title.trim(), brief.trim(), category, query.get('ideaId')?.slice(0, 140)));
          }}
        >
          <label>
            Nome do produto
            <input
              required
              maxLength={120}
              className="mt-1 block w-full rounded-xl border border-white/10 p-2"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </label>
          <label>
            Tipo de produto
            <HubSelect
              aria-label="Tipo de produto"
              value={category}
              onChange={(e) => setCategory(e.target.value as FunnelProductCategory)}
            >
              <option value="digital">Digital</option>
              <option value="physical">Físico</option>
              <option value="affiliate">Afiliado</option>
            </HubSelect>
          </label>
          <label className="sm:col-span-2">
            Briefing
            <textarea
              rows={3}
              maxLength={2000}
              className="mt-1 block w-full rounded-xl border border-white/10 p-2"
              value={brief}
              onChange={(e) => setBrief(e.target.value)}
            />
          </label>
          <p className="text-xs text-text-muted">
            O plano ficará salvo no Arquiteto. Você poderá vincular o produto no bloco de criação. Nenhuma oferta
            será publicada.
          </p>
          <button
            disabled={busy || !title.trim()}
            className="bg-primary-500/15 rounded-xl px-4 py-2 text-primary-300 disabled:opacity-50"
          >
            {busy ? 'Criando…' : 'Montar plano'}
          </button>
        </form>
      )}
    </section>
  );
}
