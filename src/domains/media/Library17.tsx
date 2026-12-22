import { useEffect, useState } from 'react';
import { bytes } from './types';
import type { Bridge } from './bridge';
type Listing = {
  items: { id: string; name: string; dir: boolean; bytes: number; check: boolean }[];
  partial: boolean;
  gaps: string[];
  duplicates: string[];
};
type Review = { issues: string[]; codecs: string[]; score: number };
export function Library17({ call, connected }: Bridge) {
  const [folder, enter] = useState('');
  const [listing, list] = useState<Listing>();
  const [detail, review] = useState<{ name: string; report: Review }>();
  const [busy, wait] = useState(false);
  const [limit, more] = useState(30);
  const [message, tell] = useState('');
  async function load(target: string, name?: string) {
    wait(true);
    tell('');
    review(undefined);
    try {
      if (name) review({ name, report: await call('/library/check?id=' + encodeURIComponent(target), 'POST') });
      else {
        list(await call('/library/map?folder=' + encodeURIComponent(target), 'POST'));
        enter(target);
        more(30);
      }
    } catch {
      tell('Não foi possível concluir a análise. Atualize a pasta e confira a montagem na VPS.');
    } finally {
      wait(false);
    }
  }
  const items = listing?.items || [],
    sum = items.reduce((n, i) => n + i.bytes, 0);
  return (
    <section className="hub-panel p-5">
      <h2>Mapa do acervo</h2>
      <p>Volume por pasta ou arquivo. Consulta sob demanda, com até 4 mil entradas por leitura.</p>
      <div className="ma-row">
        <button disabled={busy || !connected} onClick={() => void load(folder)}>
          {busy ? 'Analisando…' : listing ? 'Atualizar pasta' : 'Mapear armazenamento'}
        </button>
        {folder && (
          <button disabled={busy} onClick={() => void load(folder.split('/').slice(0, -1).join('/'))}>
            Subir um nível
          </button>
        )}
        <strong>/{folder}</strong>
      </div>
      {message && <p role="alert">{message}</p>}
      {listing && (
        <>
          <p>
            {listing.partial ? 'Leitura parcial · ' : ''}
            {bytes(sum)} em {items.length} entradas
          </p>
          <div className="my-4 flex overflow-hidden rounded-xl">
            {items
              .slice(0, 12)
              .filter((i) => i.bytes)
              .map((i, n) => (
                <button
                  key={i.id}
                  title={i.name + ' · ' + bytes(i.bytes)}
                  aria-label={i.name}
                  disabled={busy || (!i.dir && !i.check)}
                  onClick={() =>
                    void (i.dir ? load([folder, i.name].filter(Boolean).join('/')) : load(i.id, i.name))
                  }
                  style={{
                    flex: i.bytes,
                    minWidth: 0,
                    overflow: 'hidden',
                    height: 94,
                    padding: 0,
                    backgroundColor: 'hsl(' + ((170 + n * 39) % 360) + ' 64% 50% / .3)',
                  }}
                >
                  {i.bytes > sum / 8 ? i.name : ''}
                </button>
              ))}
          </div>
          {listing.gaps.length > 0 && <p>Possíveis episódios ausentes · {listing.gaps.join(', ')}</p>}
          {listing.duplicates.length > 0 && (
            <p>Mesmo nome em diferentes formatos · {listing.duplicates.slice(0, 20).join(', ')}</p>
          )}
          {detail && (
            <div role="status">
              <strong>
                {detail.name} · {detail.report.score}/100
              </strong>
              <p>
                {detail.report.codecs.join(' · ')} ·{' '}
                {detail.report.issues.join(' · ') || 'Sem alertas técnicos'}
              </p>
              <p>
                Triagem por metadados. Cada alerta desconta 25 pontos. Faixas e capas externas não entram na
                nota.
              </p>
            </div>
          )}
          <div className="max-h-96 overflow-auto">
            {items.slice(0, limit).map((i) => (
              <div className="ma-line py-2" key={i.id}>
                <button
                  disabled={busy || (!i.dir && !i.check)}
                  onClick={() =>
                    void (i.dir ? load([folder, i.name].filter(Boolean).join('/')) : load(i.id, i.name))
                  }
                >
                  {i.name} {i.dir ? '→' : i.check ? '· Verificar' : ''}
                </button>
                {bytes(i.bytes)}
              </div>
            ))}
            {limit < items.length && <button onClick={() => more(limit + 50)}>Ver mais</button>}
          </div>
        </>
      )}
    </section>
  );
}
export function Scene17({ call }: Bridge) {
  const [enabled, set] = useState(false);
  useEffect(() => {
    if (!enabled || !('BroadcastChannel' in window)) return;
    const channel = new BroadcastChannel('hub-media-scene-16');
    let active = true;
    async function check() {
      const result = await call('/cue').catch(() => null);
      if (active)
        channel.postMessage({
          kind: result?.kind === 'video' ? 'video' : result?.kind === 'audio' ? 'audio' : 'off',
        });
    }
    void check();
    const timer = setInterval(check, 15000);
    return () => {
      active = false;
      clearInterval(timer);
      channel.postMessage({ kind: 'off' });
      channel.close();
    };
  }, [enabled, call]);
  return (
    <label className="ma-row">
      <input type="checkbox" checked={enabled} onChange={(e) => set(e.target.checked)} />
      Refletir atividade de vídeo e música no Office e na TV enquanto esta guia estiver aberta. Apenas o tipo de
      reprodução é compartilhado.
    </label>
  );
}
