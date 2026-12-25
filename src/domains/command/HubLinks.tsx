import {inSegment, type Segment} from './context19'
import { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { growthRequest } from '@/shared/growth/growthApi';
import { linkInput, linkPath, destinationFor, type HubLink } from '@/shared/hubLinks';
import { useHubPrivacy } from '@/shared/hooks/useHubPrivacy';
const empty = {
  title: '',
  destination: '',
  enabled: true,
  source: '',
  medium: 'organic',
  campaign: '',
  publicationId: '',
  productId: '',
  expiresAt: 0,
  revision: 0,
};
const labels = {
  title: 'Nome do link',
  destination: 'Destino HTTPS',
  source: 'Plataforma / utm_source',
  medium: 'Meio / utm_medium',
  campaign: 'Campanha / utm_campaign',
  publicationId: 'ID da publicação / utm_content',
  productId: 'ID do produto',
};
export default function HubLinks({ orgId,segment,niches }: { orgId: string;segment:Segment;niches:Map<string,string> }) {
  const masked = useHubPrivacy();
  const list = useQuery({
    queryKey: ['hub-links', orgId],
    queryFn: () => growthRequest<{ partial: boolean; links: HubLink[] }>(orgId, 'links-list'),
  });
  const [draft, set] = useState<ReturnType<typeof linkInput.parse>>(empty);
  const [message, setMessage] = useState('');
  const save = useMutation({
    mutationFn: () => growthRequest(orgId, 'links-save', linkInput.parse(draft)),
    onSuccess: async () => {
      set(empty);
      setMessage('Link salvo.');
      await list.refetch();
    },
  });
  const change = (key: string, value: string | boolean | number) => {
    set((d) => ({ ...d, [key]: value }));
    setMessage('');
    save.reset();
  };
  const visible=list.data?.links.filter(link=>inSegment({...link,channel:link.source},segment,niches))||[]
  return (
    <section className="space-y-5">
      <header>
        <h2 className="text-xl font-semibold">Hub Links</h2>
        <p className="mt-2 text-sm text-text-muted">
          Links próprios com UTMs. A contagem mede acessos ao redirecionamento e pode incluir automações não
          identificadas. Uma visita não identifica sozinha a pessoa ou o vídeo que gerou a venda.
        </p>
      </header>
      <form
        className="hub-panel grid gap-4 p-5 sm:grid-cols-2"
        onSubmit={(e) => {
          e.preventDefault();
          save.mutate();
        }}
      >
        {Object.entries(labels).map(([key, label]) => (
          <label className="text-sm" key={key}>
            {label}
            <input
              required={key === 'title' || key === 'destination'}
              type={key === 'destination' ? 'url' : 'text'}
              value={String(draft[key as keyof typeof draft] ?? '')}
              maxLength={key === 'destination' ? 2000 : 160}
              onChange={(e) => change(key, e.target.value)}
              className="mt-1 block w-full rounded-xl border border-current/15 bg-transparent p-2"
            />
          </label>
        ))}
        <label className="text-sm">
          Expiração opcional{' '}
          <input
            type="datetime-local"
            className="mt-1 block w-full rounded-xl border border-current/15 bg-transparent p-2"
            value={
              draft.expiresAt
                ? new Date(draft.expiresAt - new Date(draft.expiresAt).getTimezoneOffset() * 60000)
                    .toISOString()
                    .slice(0, 16)
                : ''
            }
            onChange={(e) => change('expiresAt', e.target.value ? new Date(e.target.value).getTime() : 0)}
          />
        </label>
        <label>
          <input type="checkbox" checked={draft.enabled} onChange={(e) => change('enabled', e.target.checked)} />{' '}
          Ativo
        </label>
        <div className="flex flex-wrap gap-3">
          <button disabled={save.isPending} className="text-primary-400">
            {draft.id ? 'Salvar alterações' : 'Criar link'}
          </button>
          {draft.id && (
            <button type="button" onClick={() => set(empty)}>
              Cancelar edição
            </button>
          )}
        </div>
        {save.error && (
          <p role="alert" className="break-words text-rose-400">
            Não foi possível salvar. Confira o destino HTTPS e tente novamente.
          </p>
        )}
        <p role="status">{message}</p>
      </form>
      {list.isError ? (
        <button onClick={() => void list.refetch()}>Não foi possível consultar · Tentar novamente</button>
      ) : !list.data ? (
        <p>Consultando links…</p>
      ) : (
        <>
          <p className="text-xs text-text-muted">
            {list.data.partial
              ? 'Exibindo os 100 links atualizados mais recentemente.'
              : visible.length + ' links cadastrados.'}
          </p>
          {visible.map((link) => (
            <article key={link.id} className="hub-panel space-y-3 p-4">
              <div className="flex flex-wrap justify-between gap-2">
                <h3>{link.title}</h3>
                <button
                  className="text-primary-400"
                  onClick={() => {
                    set(
                      linkInput.parse(
                        Object.fromEntries(Object.keys(linkInput.shape).map((k) => [k, link[k as keyof HubLink]])),
                      ),
                    );
                    setMessage('');
                    save.reset();
                  }}
                >
                  Editar
                </button>
              </div>
              <p className="text-xs">
                {link.enabled && (!link.expiresAt || link.expiresAt > Date.now())
                  ? 'Ativo'
                  : 'Pausado ou expirado'}{' '}
                · {masked ? '****' : link.clicks} acessos
              </p>
              <p className="break-all text-xs text-text-muted">{destinationFor(link)}</p>
              <div className="flex flex-wrap gap-3 text-sm">
                <code className="break-all">{location.origin + linkPath(link.id)}</code>
                <button
                  onClick={() =>
                    void navigator.clipboard
                      .writeText(location.origin + linkPath(link.id))
                      .then(() => setMessage('Link copiado.'))
                      .catch(() => setMessage('Cópia indisponível neste navegador.'))
                  }
                >
                  Copiar
                </button>
              </div>
            </article>
          ))}
        </>
      )}
    </section>
  );
}
