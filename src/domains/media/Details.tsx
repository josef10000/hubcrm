import { useEffect, useState } from 'react';
import { HubSelect } from '@/shared/components/HubSelect';
import { useOffers } from '@/hooks/queries/useCRMQueries';
import { historyFor, download, fileFor } from './storage';
import { bytes, type MediaItem } from './types';
const labels = {
  title: 'Título',
  artist: 'Artista ou direção',
  album: 'Álbum ou coleção',
  genre: 'Gênero',
  tags: 'Tags',
  folder: 'Pasta',
  description: 'Sinopse ou notas',
};
export default function Details({
  scope,
  item,
  save,
  close,
}: {
  scope: string;
  item: MediaItem;
  save: (patch: Partial<MediaItem>) => Promise<void>;
  close: () => void;
}) {
  const [draft, set] = useState(item);
  const [names, setNames] = useState(item.playlists.join(', '));
  const [versions, list] = useState<MediaItem[]>([]);
  const { data: offers } = useOffers();
  const [error, warn] = useState('');
  const [busy, wait] = useState(false);
  const [preview, show] = useState('');
  useEffect(() => {
    historyFor(scope, item.id)
      .then((x) => list(x || []))
      .catch(() => warn('Histórico indisponível.'));
  }, [scope, item.id]);
  useEffect(() => {
    if (!/^image\/(png|jpeg|webp|gif)$/.test(item.mime)) return;
    let url = '',
      cancel = false;
    fileFor(scope, item.id)
      .then((file) => {
        if (file && !cancel) {
          url = URL.createObjectURL(file);
          show(url);
        }
      })
      .catch(() => warn('Prévia indisponível.'));
    return () => {
      cancel = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [scope, item.id, item.mime]);
  async function attach(file: File, field: 'cover' | 'subtitle' | 'lyrics') {
    warn('');
    try {
      if (file.size > 1024 * 1024) throw Error();
      if (field === 'cover') {
        if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) throw Error();
        const reader = new FileReader();
        reader.onload = () => set((d) => ({ ...d, cover: String(reader.result) }));
        reader.readAsDataURL(file);
      } else {
        const value = await file.text();
        if (field === 'subtitle' && !value.trimStart().startsWith('WEBVTT')) throw Error();
        set((d) => ({ ...d, [field]: value }));
      }
    } catch {
      warn('Confira o formato do arquivo e o limite de 1 MB.');
    }
  }
  return (
    <form
      className="hub-panel hm-editor"
      onSubmit={async (e) => {
        e.preventDefault();
        wait(true);
        try {
          const {
            title,
            artist,
            album,
            genre,
            folder,
            product,
            tags,
            category,
            description,
            season,
            episode,
            year,
            cover,
            lyrics,
            subtitle,
          } = draft;
          await save({
            title: title.trim(),
            artist,
            album,
            genre,
            folder,
            product,
            tags,
            category,
            description,
            season,
            episode,
            year,
            cover,
            lyrics,
            subtitle,
            playlists: [
              ...new Set(
                names
                  .split(',')
                  .map((v) => v.trim())
                  .filter(Boolean),
              ),
            ],
          });
          close();
        } catch {
          warn('Não foi possível salvar os metadados. Confira o espaço disponível.');
        } finally {
          wait(false);
        }
      }}
    >
      <h3>Detalhes · {item.name}</h3>
      <p>
        {bytes(item.size)} · {item.mime || 'Arquivo local'} ·{' '}
        {item.duration ? Math.ceil(item.duration / 60) + ' min' : 'Duração desconhecida'}
      </p>
      {preview && <img className="max-h-52 rounded-xl" src={preview} alt={draft.title} />}
      <div className="hm-form">
        {(Object.keys(labels) as (keyof typeof labels)[]).map((k) => (
          <label key={k}>
            {labels[k]}
            <input
              required={k === 'title'}
              maxLength={k === 'description' ? 1500 : 150}
              value={draft[k] || ''}
              onChange={(e) => set({ ...draft, [k]: e.target.value })}
            />
          </label>
        ))}
        <label>
          Produto vinculado
          <HubSelect
            className="w-full"
            value={draft.product}
            onChange={(e) => set({ ...draft, product: e.target.value })}
          >
            <option value="">Nenhum</option>
            {offers.map((o) => (
              <option value={o.id} key={o.id}>
                {o.name}
              </option>
            ))}
          </HubSelect>
        </label>
        <label>
          Categoria
          <HubSelect
            className="w-full"
            value={draft.category || ''}
            onChange={(e) => set({ ...draft, category: e.target.value })}
          >
            <option value="">Sem categoria</option>
            {(item.kind === 'video'
              ? ['Filme', 'Série', 'Anime', 'Documentário', 'Curso']
              : item.kind === 'audio'
                ? ['Música', 'Podcast', 'Audiobook']
                : ['Pessoal', 'Produto', 'Criativo']
            ).map((v) => (
              <option key={v} value={v}>
                {v}
              </option>
            ))}
          </HubSelect>
        </label>
        <label>
          Playlists separadas por vírgula
          <input value={names} onChange={(e) => setNames(e.target.value)} />
        </label>
        {(['year', 'season', 'episode'] as const)
          .filter((k) => k === 'year' || item.kind === 'video')
          .map((k) => (
            <label key={k}>
              {k === 'year' ? 'Ano' : k === 'season' ? 'Temporada' : 'Episódio'}
              <input
                type="number"
                min="0"
                max="9999"
                value={draft[k] ?? ''}
                onChange={(e) => set({ ...draft, [k]: e.target.value ? +e.target.value : undefined })}
              />
            </label>
          ))}
        {(['cover', 'subtitle', 'lyrics'] as const)
          .filter((k) => k === 'cover' || (k === 'subtitle' ? item.kind === 'video' : item.kind === 'audio'))
          .map((k) => (
            <label key={k}>
              {k === 'cover' ? 'Capa' : k === 'subtitle' ? 'Legenda WebVTT' : 'Letra (.lrc ou .txt)'}{' '}
              {draft[k] ? '✓' : ''}
              <input
                type="file"
                accept={
                  k === 'cover' ? 'image/png,image/jpeg,image/webp' : k === 'subtitle' ? '.vtt' : '.txt,.lrc'
                }
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) void attach(f, k);
                }}
              />
            </label>
          ))}
      </div>
      {versions.length > 0 && (
        <div className="hm-row">
          Metadados anteriores{' '}
          {versions.map((v, i) => (
            <button
              type="button"
              key={i}
              onClick={() => {
                set(v);
                setNames(v.playlists.join(', '));
              }}
            >
              Rever {i + 1} · {v.title}
            </button>
          ))}
        </div>
      )}
      {error && <p role="alert">{error}</p>}
      <div className="hm-row">
        <button className="hm-primary" disabled={busy || !draft.title.trim()}>
          Salvar alterações
        </button>
        <button type="button" onClick={close}>
          Cancelar
        </button>
        <button
          type="button"
          onClick={() =>
            fileFor(scope, item.id)
              .then((f) => {
                if (f) download(f, item.name);
                else warn('Arquivo indisponível.');
              })
              .catch(() => warn('Falha na leitura.'))
          }
        >
          Baixar original
        </button>
      </div>
    </form>
  );
}
