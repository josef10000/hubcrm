import type { ReactNode } from 'react';
import { Card } from '@shared/design-system';

export const input = 'w-full min-w-0 rounded-xl border border-text-muted/25 bg-surface-bg px-3 py-2.5 text-sm text-text-main focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/30';
export const muted = 'text-sm leading-relaxed text-text-muted';
export const line = 'border-t border-text-muted/15';

export function Panel({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  return (
    <Card glass className="!rounded-[20px] border-text-muted/20 p-4 sm:p-5">
      <h3 className="text-base font-semibold text-text-main">{title}</h3>
      {description && <p className={`mt-1 ${muted}`}>{description}</p>}
      <div className="mt-4">{children}</div>
    </Card>
  );
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return <label className="grid min-w-0 gap-1.5 text-sm font-medium text-text-main">{label}{children}</label>;
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="rounded-xl border border-dashed border-text-muted/25 p-4 text-center text-sm text-text-muted">{children}</p>;
}
