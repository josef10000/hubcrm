import { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { growthRequest } from '@/shared/growth/growthApi';
import type { PulseConfig, PulsePreferences, Delivery } from '@/shared/intelligence';

export default function PulseDelivery({ orgId }: { orgId: string }) {
  const config = useQuery({
    queryKey: ['pulse-config', orgId],
    queryFn: () => growthRequest<PulseConfig>(orgId, 'pulse-config'),
  });
  const [draft, setDraft] = useState<PulsePreferences>();
  const save = useMutation({
    mutationFn: (input: PulsePreferences) => growthRequest(orgId, 'pulse-save', input),
    onSuccess: () => config.refetch(),
  });
  if (!config.data) return <p>{config.isError ? 'Não foi possível abrir a agenda.' : 'Consultando agenda…'}</p>;
  const value = draft ?? config.data;
  const change = (next: PulsePreferences) => {
    save.reset();
    setDraft(next);
  };
  return (
    <section className="hub-panel space-y-4 p-5">
      <h3 className="font-semibold">Agenda e entregas</h3>
      <p className="text-sm text-text-muted">
        Às 8h de Brasília, para períodos encerrados. Desmarque todas as frequências para pausar. O aviso interno e
        o chat não exibem valores. Telegram e WhatsApp recebem o resumo financeiro no destino configurado no
        servidor quando conectados.
      </p>
      <fieldset className="flex flex-wrap gap-4" disabled={save.isPending}>
        <legend className="mb-2">Frequência</legend>
        {(['daily', 'weekly', 'monthly'] as const).map((key, i) => (
          <label key={key}>
            <input
              type="checkbox"
              checked={value.periods.includes(key)}
              onChange={(e) =>
                change({
                  channels: value.channels,
                  periods: e.target.checked ? [...value.periods, key] : value.periods.filter((p) => p !== key),
                })
              }
            />{' '}
            {['Diária', 'Segunda-feira', 'Primeiro dia do mês'][i]}
          </label>
        ))}
      </fieldset>
      <fieldset className="flex flex-wrap gap-4" disabled={save.isPending}>
        <legend className="mb-2">Também enviar por</legend>
        {(['chat', 'telegram', 'whatsapp'] as Delivery[]).map((key, i) => (
          <label key={key}>
            <input
              type="checkbox"
              checked={value.channels.includes(key)}
              onChange={(e) =>
                change({
                  periods: value.periods,
                  channels: e.target.checked ? [...value.channels, key] : value.channels.filter((p) => p !== key),
                })
              }
            />{' '}
            {['Hub Chat', 'Telegram', 'WhatsApp'][i]}
            {!config.data.ready.includes(key) && ' · aguardando conexão'}
          </label>
        ))}
      </fieldset>
      <button
        className="rounded-xl bg-primary-500/15 px-4 py-2 text-primary-400"
        disabled={!draft || save.isPending}
        onClick={() => draft && save.mutate(draft)}
      >
        Salvar agenda
      </button>
      <p role="status">{save.isSuccess ? 'Agenda atualizada.' : save.error?.message}</p>
      <h4>Últimos resumos</h4>
      {!config.data.history.length && (
        <p className="text-sm text-text-muted">Ainda não há entregas agendadas concluídas.</p>
      )}
      {config.data.history.map((item) => (
        <div key={item.at} className="border-t border-current/10 py-2 text-sm">
          {item.summary}
          <p className="text-text-muted">
            {Object.entries(item.deliveries)
              .map(([k, s]) => k + ' · ' + s)
              .join(' / ')}
          </p>
        </div>
      ))}
    </section>
  );
}
