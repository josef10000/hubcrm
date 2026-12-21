import { useRef, useState } from 'react';
import { Activity, X } from 'lucide-react';
import { useOutsideDismiss } from '@/shared/hooks/useOutsideDismiss';
import { currency } from '@/shared/intelligence';
import type { MonthTotals } from '../hooks/useExecutiveCash';
import { monthlyPulse } from './executivePulseModel';

export function readNumber(key: string) {
  try {
    const n = Number(localStorage.getItem(key));
    return Number.isSafeInteger(n) && n > 0 ? n : 0;
  } catch {
    return 0;
  }
}

export function ExecutivePulse({
  storage,
  since,
  open,
  toggle,
  totals,
  message,
}: {
  storage: string;
  since: number;
  open: boolean;
  toggle: (v: boolean) => void;
  totals?: MonthTotals;
  message?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useOutsideDismiss(open, () => toggle(false), ref);
  const key = storage + ':goal';
  const [goal, setGoal] = useState(() => readNumber(key));
  const [error, setError] = useState('');
  const pulse = totals && monthlyPulse(totals);
  return (
    <div ref={ref}>
      <button type="button" aria-expanded={open} onClick={() => toggle(!open)}>
        <Activity size={15} />
        Pulso {pulse?.alerts.length ? <span className="text-amber-400">· {pulse.alerts.length}</span> : null}
      </button>
      {open && (
        <section aria-label="Pulso financeiro" className="hub-panel orbit-editor" data-hub-popup>
          <div className="orbit-row">
            <strong>Pulso financeiro · mês atual</strong>
            <button type="button" aria-label="Fechar pulso" onClick={() => toggle(false)}>
              <X size={16} />
            </button>
          </div>
          {totals && pulse ? (
            <>
              <strong className="text-2xl">{currency(totals.income)}</strong>
              <p>Receita liquidada · Saldo {currency(totals.balance)}</p>
              {goal > 0 && (
                <>
                  <div className="h-1.5 rounded-full bg-current/10">
                    <div
                      className="h-full rounded-full bg-primary-400"
                      style={{ width: Math.max(0, Math.min(100, (100 * totals.income) / goal)) + '%' }}
                    />
                  </div>
                  <p>
                    {Math.floor((100 * totals.income) / goal)}% da meta de {currency(goal)}
                  </p>
                </>
              )}
              <p>
                {pulse.projection === null
                  ? 'Projeção disponível após três dias completos.'
                  : 'Projeção de receita de ' +
                    currency(pulse.projection) +
                    ' pela média dos dias completos aplicada aos dias seguintes.'}
              </p>
              {pulse.alerts.map((alert) => (
                <div key={alert} className="text-amber-400">
                  {alert}
                </div>
              ))}
              <p>
                {pulse.comparable
                  ? 'Variações a partir de 20% nos últimos sete dias completos contra os sete anteriores.'
                  : 'Comparação semanal após 14 dias completos do mês.'}
              </p>
              {since > 0 ? (
                <>
                  <strong>
                    Desde {new Date(Math.max(since, new Date(totals.today).setDate(1))).toLocaleString('pt-BR')}
                  </strong>
                  <p>
                    {currency(totals.recentIncome)} recebidos · {currency(totals.recentCosts)} pagos
                  </p>
                  <p>Datas de liquidação neste mês após sua última visita neste dispositivo.</p>
                </>
              ) : (
                <p>Na próxima visita, veja as liquidações desde este acesso.</p>
              )}
              <form
                onSubmit={(event) => {
                  event.preventDefault();
                  const raw = String(new FormData(event.currentTarget).get('goal')).trim();
                  const value = Math.round(Number(raw.replace(',', '.')) * 100);
                  if (!Number.isSafeInteger(value) || value < 0) {
                    setError('Confira o valor da meta.');
                    return;
                  }
                  setGoal(value);
                  try {
                    localStorage.setItem(key, String(value));
                    setError('Meta atualizada.');
                  } catch {
                    setError('Meta disponível apenas nesta sessão.');
                  }
                }}
              >
                <label>
                  Meta mensal neste dispositivo (R$)
                  <input
                    type="text"
                    name="goal"
                    inputMode="decimal"
                    pattern="[0-9]+([.,][0-9]{1,2})?"
                    className="my-2 w-full rounded-lg border border-current/15 bg-transparent p-2"
                    defaultValue={goal ? String(goal / 100).replace('.', ',') : ''}
                    placeholder="Deixe vazio para remover"
                  />
                </label>
                <button className="text-primary-400">Salvar meta</button>
                <span role="status">{error}</span>
              </form>
            </>
          ) : (
            <p>{message || 'Consultando liquidações…'}</p>
          )}
        </section>
      )}
    </div>
  );
}
