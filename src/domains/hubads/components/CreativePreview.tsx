import { useRef, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { HubSelect } from '@/shared/components/HubSelect';
import { PrivateMoney, PrivateNumber } from '@/shared/components/PrivateValues';
import type { CreativeEntity } from '../entities/creative.entity';
const platforms = {
  Meta: 'facebook',
  Instagram: 'instagram',
  Google: 'google',
  LinkedIn: 'linkedin',
  TikTok: 'tiktok',
  YouTube: 'youtube',
  Pinterest: 'pinterest',
};
export function CreativePreview({
  items,
  close,
  version,
}: {
  items: CreativeEntity[];
  close: () => void;
  version: (item: CreativeEntity) => Promise<void>;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [platform, set] = useState(items[0]?.platform.find((p) => p in platforms) ?? 'Instagram');
  const [state, change] = useState<'idle' | 'saving' | 'error'>('idle');
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);
  return (
    <dialog
      className="m-auto bg-neutral-950 text-white w-[95vw] max-w-5xl max-h-[92dvh] rounded-3xl backdrop:bg-black/70"
      aria-label="Prévia de criativos"
      ref={ref}
      onCancel={close}
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <section className="p-4 sm:p-6">
        <header className="flex flex-wrap items-center gap-3 justify-between mb-4">
          <h2 className="font-semibold">{items.length > 1 ? 'Comparar peças' : 'Prévia de formato'}</h2>
          <div className="flex gap-2 items-center">
            <img
              alt=""
              width="20"
              src={'/logos/platforms/' + platforms[platform as keyof typeof platforms] + '.svg'}
            />
            <HubSelect aria-label="Canal de prévia" value={platform} onChange={(e) => set(e.target.value)}>
              {Object.keys(platforms).map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </HubSelect>
          </div>
          <button onClick={close}>Fechar ×</button>
        </header>
        {state === 'error' && <p role="alert">Falha ao criar versão. Confira suas permissões.</p>}
        <div className={items.length === 2 ? 'grid gap-5 sm:grid-cols-2' : 'max-w-lg mx-auto'}>
          {items.map((c) => (
            <article className="space-y-3 break-words min-w-0" key={c.id}>
              <h3>{c.title}</h3>
              <div
                className={
                  'mx-auto overflow-hidden rounded-2xl bg-white/5 ' +
                  (platform === 'TikTok'
                    ? 'aspect-[9/16] max-h-[48dvh]'
                    : platform === 'Instagram'
                      ? 'aspect-square'
                      : platform === 'Pinterest'
                        ? 'aspect-[2/3]'
                        : 'aspect-video')
                }
              >
                {c.mediaUrls[0] ? (
                  c.type === 'video' ? (
                    <video controls playsInline className="w-full h-full object-contain" src={c.mediaUrls[0]} />
                  ) : (
                    <img
                      referrerPolicy="no-referrer"
                      alt={c.title}
                      className="w-full h-full object-cover"
                      src={c.mediaUrls[0]}
                    />
                  )
                ) : (
                  <p className="p-5">{c.headline || c.title}</p>
                )}
              </div>
              <p>{c.copyText}</p>
              <strong>{c.ctaText}</strong>
              {c.origin === 'own' && (
                <p className="text-sm text-gray-400">
                  Dados informados · <PrivateNumber value={c.clicks} /> cliques ·{' '}
                  <PrivateNumber value={c.conversions} /> conversões · <PrivateMoney value={c.investment} />{' '}
                  investidos
                </p>
              )}
              <div className="flex flex-wrap gap-4 text-sm text-primary-400">
                {c.productId && (
                  <Link to={'/products?context=' + encodeURIComponent(c.productId)}>Produto e funis →</Link>
                )}
                <button
                  disabled={state === 'saving'}
                  onClick={async () => {
                    change('saving');
                    try {
                      await version(c);
                      close();
                    } catch {
                      change('error');
                    }
                  }}
                >
                  Criar versão em rascunho
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>
    </dialog>
  );
}
