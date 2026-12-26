import type { ReactNode } from 'react';
import { useHubPrivacy } from '../hooks/useHubPrivacy';

const money = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const number = new Intl.NumberFormat('pt-BR');

export function PrivateText({ children }: { children: ReactNode }) {
  return useHubPrivacy() ? <span aria-label="Valor oculto">****</span> : <>{children}</>;
}

export function PrivateMoney({ value }: { value: number }) {
  return <PrivateText><span className="value26" key={value}>{money.format(value)}</span></PrivateText>;
}

export function PrivateNumber({ value }: { value: number }) {
  return <PrivateText><span className="value26" key={value}>{number.format(value)}</span></PrivateText>;
}

// Remove entire visualizations, including tooltips, SVG labels and drill-down controls.
export function PrivateChart({ children }: { children: ReactNode }) {
  return useHubPrivacy() ? (
    <div className="flex min-h-32 items-center justify-center gap-2 rounded-2xl border border-current/10 text-sm">
      <span aria-hidden="true">****</span> Conteúdo oculto pelo modo privacidade
    </div>
  ) : <>{children}</>;
}
