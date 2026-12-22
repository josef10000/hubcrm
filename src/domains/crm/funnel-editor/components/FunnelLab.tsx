import {Sensitivity17} from './Sensitivity17';
import { useMemo, useState } from 'react';
import type { FunnelBlueprint } from '@/types';
import { modelPaths, compareVariants } from '../scenario';
const money = (value: number) => value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
export function FunnelLab({ funnel, reach }: { funnel: FunnelBlueprint; reach: number }) {
  const [scale, setScale] = useState(100);
  const [counts, setCounts] = useState(['', '', '', '']);
  const { result, paths, partial } = useMemo(
    () => modelPaths(funnel, (reach * scale) / 100),
    [funnel, reach, scale],
  );
  const ab = counts.every(Boolean)
    ? compareVariants(Number(counts[0]), Number(counts[1]), Number(counts[2]), Number(counts[3]))
    : null;
  return (
    <details className="mt-3 border-t border-white/10 pt-2 text-xs text-slate-300">
      <summary className="cursor-pointer font-bold text-teal-200">Orçamento, caminhos e teste A/B</summary>
      <details><summary className="my-2 cursor-pointer">Simulador de tráfego e impacto</summary><Sensitivity17 funnel={funnel} reach={reach}/></details>
      <label className="mt-3 block">
        Alcance e verba · {scale}% da base
        <input
          className="w-full"
          type="range"
          min={10}
          max={300}
          step={5}
          value={scale}
          onChange={(e) => setScale(Number(e.target.value))}
        />
      </label>
      <p>
        Investimento {money(result.estimatedCost)} · Resultado após mídia {money(result.netProfit)}
      </p>
      <p className="my-2 text-slate-400">
        CPC e conversão constantes. Sem impostos ou custo do produto. Valores distribuídos igualmente entre
        saídas ativas.
      </p>
      {!paths.length || !funnel.connections.length ? (
        <p>Conecte um canal ao fluxo para comparar caminhos.</p>
      ) : partial ? (
        <p>Muitas ramificações para detalhar caminhos.</p>
      ) : (
        <ol className="max-h-36 overflow-auto">
          {paths.map((p, i) => (
            <li key={i} className="flex justify-between gap-2 py-1">
              <span>{p.name}</span>
              <b className={p.profit >= 0 ? 'text-teal-200' : 'text-rose-200'}>{money(p.profit)}</b>
            </li>
          ))}
        </ol>
      )}
      <fieldset className="mt-3 grid grid-cols-2 gap-2">
        <legend className="mb-2 font-bold">Teste A/B · amostras independentes</legend>
        {['Visitantes A', 'Conversões A', 'Visitantes B', 'Conversões B'].map((label, i) => (
          <label key={label}>
            {label}
            <input
              type="number"
              min="0"
              step="1"
              value={counts[i]}
              onChange={(e) => setCounts(counts.map((v, k) => (k === i ? e.target.value : v)))}
              className="w-full rounded-lg border border-white/10 bg-white/5 p-2"
            />
          </label>
        ))}
      </fieldset>
      <p className="mt-2" aria-live="polite">
        {ab
          ? 'B − A · ' +
            (ab.delta * 100).toFixed(2) +
            ' p.p. · ' +
            (ab.significant === null
              ? 'Amostra insuficiente.'
              : ab.significant
                ? 'Diferença significativa.'
                : 'Diferença inconclusiva.')
          : 'Informe visitantes e conversões únicas de cada variante.'}
      </p>
      <p className="text-slate-400">
        Teste z bilateral a 95% para amostra fixa, com ao menos 10 conversões e 10 não conversões em cada grupo.
      </p>
    </details>
  );
}
