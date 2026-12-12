import { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { growthRequest } from '@/shared/growth/growthApi';

type Signal = { id: string; title: string; note: string; url: string; source: string };
export function ResearchInbox({ orgId, reload }: { orgId: string; reload: () => Promise<void> }) {
  const [open, set] = useState(false);
  const list = useQuery({
    enabled: open,
    queryKey: ['research', orgId],
    queryFn: () => growthRequest<Signal[]>(orgId, 'research'),
  });
  const review = useMutation({
    mutationFn: (input: { id: string; accept: boolean }) => growthRequest(orgId, 'review-research', input),
    onSuccess: async (_, input) => {
      await list.refetch();
      if (input.accept) await reload();
    },
  });
  return (
    <div className="my-3 space-y-2 text-sm">
      <button aria-expanded={open} className="text-primary-400" onClick={() => set(!open)}>
        Sinais externos · {open ? 'Recolher' : 'Revisar'}
      </button>
      {open && (
        <>
          <p>
            Até 30 sugestões recebidas pelo gateway. Somente as que você aceitar viram ideias compartilhadas com a
            organização.
          </p>
          {list.isPending ? (
            'Consultando…'
          ) : list.isError ? (
            <button onClick={() => void list.refetch()}>Repetir consulta</button>
          ) : !list.data.length ? (
            'Nenhum sinal pendente. As fontes externas precisam de um coletor conectado.'
          ) : (
            list.data.map((item) => (
              <div className="space-y-2 border-t border-current/10 py-2" key={item.id}>
                <b>
                  {item.source} · {item.title}
                </b>
                <p className="break-words">{item.note}</p>
                <div className="flex flex-wrap gap-3">
                  <a href={item.url} target="_blank" rel="noopener noreferrer">
                    Fonte ↗
                  </a>
                  <button disabled={review.isPending} onClick={() => review.mutate({ id: item.id, accept: true })}>
                    Criar ideia
                  </button>
                  <button
                    disabled={review.isPending}
                    onClick={() => review.mutate({ id: item.id, accept: false })}
                  >
                    Dispensar
                  </button>
                </div>
              </div>
            ))
          )}
          {review.error && <p role="alert">{review.error.message}</p>}
        </>
      )}
    </div>
  );
}
