import { Rehearsal } from './Rehearsal';
import {Link} from 'react-router-dom'
import { useState } from 'react';
import { brl, quantity } from '../laboratory';
import { sampleShop, trial } from './model';
const fields = {
  visits: 'Visitas',
  conversion: 'Checkout (%)',
  price: 'Preço (R$)',
  inventory: 'Estoque',
  approval: 'Aprovação (%)',
  failure: 'Falha de integração (%)',
  returns: 'Devoluções (%)',
};
export default function Sandbox() {
  const [shop, set] = useState(sampleShop);
  const [history, save] = useState<(typeof sampleShop)[]>([]);
  const keys = Object.keys(fields) as (keyof typeof fields)[];
  const valid =
    shop.name.trim() &&
    keys.every(
      (k) =>
        shop[k] >= 0 &&
        shop[k] <= (fields[k].includes('%') ? 100 : 1e7) &&
        (k === 'price' ? Number(shop[k].toFixed(2)) === shop[k] : Number.isInteger(shop[k])),
    );
  const r = trial(shop);
  return (
    <section className="space-y-5 text-sm">
      <header>
        <p className="font-semibold uppercase tracking-wider text-amber-400">
          Ambiente de testes · dados fictícios
        </p>
        <h2 className="mt-2 text-xl font-semibold">Ensaio de lançamento</h2>
        <p>
          Simulação agregada em memória. Nenhuma venda, mensagem ou tarefa será enviada. Ao sair da tela, os
          testes são descartados.
        </p>
      </header>
      <div className="hub-panel grid gap-4 p-5 sm:grid-cols-2 lg:grid-cols-4">
        <label>
          Produto fictício
          <input
            className="mt-2 block w-full rounded-xl p-2"
            value={shop.name}
            maxLength={70}
            onChange={(e) => set({ ...shop, name: e.target.value })}
          />
        </label>
        {keys.map((k) => (
          <label key={k}>
            {fields[k]}
            <input
              type="number"
              step={k === "price" ? 0.01 : 1}
              min="0"
              max={fields[k].includes('%') ? 100 : 1e7}
              className="mt-2 block w-full rounded-xl p-2"
              value={shop[k]}
              onChange={(e) => set({ ...shop, [k]: +e.target.value })}
            />
          </label>
        ))}
      </div>
      <div className="flex flex-wrap gap-4 text-primary-400">
        <button onClick={() => set({ ...shop, failure: 100 })}>Derrubar integração</button>
        <button onClick={() => set({ ...shop, visits: 1000000 })}>Pico de tráfego</button>
        <button onClick={() => set(sampleShop)}>Restaurar exemplo</button>
        <button disabled={!valid} onClick={() => save([shop, ...history].slice(0, 10))}>
          Guardar cenário nesta sessão
        </button>
      </div>
      {valid ? (
        <div className="hub-panel space-y-4 p-5">
          <h3 className="text-lg font-semibold">
            {shop.name} · {brl(r.net)} após devoluções
          </h3>
          {Object.entries({
            Visitas: shop.visits,
            Checkout: r.checkouts,
            Aprovações: r.attempts,
            'Pedidos atendidos': r.paid,
            'Mantidos após devolução': r.paid - r.returned,
          }).map(([k, v]) => (
            <div
              key={k}
              className="mx-auto rounded-xl bg-primary-500/10 px-2 py-3 text-center"
              style={{ width: 48 + (52 * v) / (shop.visits || 1) + '%' }}
            >
              {k} · {quantity(v)}
            </div>
          ))}
          <p>
            Estoque final {r.remaining} · devoluções reintegradas {r.returned}
          </p>
          <h3>Automações e agentes em modo de ensaio</h3>
          <p>
            {r.errors
              ? 'Integrações · pausar envios e revisar ' + r.errors + ' falhas.'
              : 'Integrações · nenhuma falha.'}
          </p>
          <p>
            {r.shortage
              ? 'Compras · solicitar reposição de ' + r.shortage + ' unidades.'
              : 'Compras · estoque suficiente.'}
          </p>
          <p>Financeiro · conferir {brl(r.returned * shop.price)} em estornos.</p>
          <Rehearsal key={JSON.stringify(shop)} shop={shop} />
        </div>
      ) : (
        <p role="alert">
          Informe o produto, preço com até duas casas decimais, contagens inteiras positivas ou zero e percentuais inteiros entre 0 e 100.
        </p>
      )}
      {valid&&<Link className="block text-primary-400" to="/business?tab=studio&tool=blueprint" state={{experiment:{title:shop.name,price:shop.price}}}>Usar nome e preço no Hub Blueprint →</Link>}
      {history.map((h, i) => (
        <button key={i} className="block text-primary-400" onClick={() => set(h)}>
          Reabrir {h.name} · {quantity(h.visits)} visitas · {brl(trial(h).net)}
        </button>
      ))}
    </section>
  );
}
