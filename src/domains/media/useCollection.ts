import { useMemo, useEffect, useRef, useState } from 'react';
import { catalog, change, fileFor, fingerprint, importLocal, purge } from './storage';
import { resolveQueue, sequence, type MediaItem } from './types';

export function useCollection(scope: string) {
  const [items, show] = useState<MediaItem[]>([]);
  const [loading, load] = useState(true);
  const [busy, setBusy] = useState('');
  const [notice, tell] = useState('');
  const [space, stats] = useState<StorageEstimate>({});
  const [playback, set] = useState<{ id: string; src: string; list: string[] }>();
  const channel = useRef<BroadcastChannel | null>(null);
  const ticket = useRef(0),
    version = useRef(0),
    alive = useRef(true);
  const playing = items.find((i) => i.id === playback?.id && !i.deleted);
  const queue = useMemo(() => resolveQueue(items, playback?.list), [items, playback?.list]);
  const index = queue.findIndex((q) => q.id === playing?.id);
  function signal() {
    channel.current?.postMessage('changed');
  }
  async function refresh() {
    const key = ++version.current;
    try {
      const stored = await catalog(scope);
      if (key === version.current) show(stored);
    } catch {
      tell('A biblioteca local não abriu. Confira se o navegador permite armazenar dados.');
    } finally {
      load(false);
    }
    navigator.storage
      ?.estimate?.()
      .then(stats)
      .catch(() => {});
  }
  useEffect(() => {
    alive.current = true;
    void refresh();
    let timer: number | undefined;
    try {
      const bus = new BroadcastChannel('hub-library:' + scope);
      channel.current = bus;
      bus.onmessage = () => {
        clearTimeout(timer);
        timer = window.setTimeout(() => void refresh(), 250);
      };
    } catch {
      /* single tab */
    }
    return () => {
      alive.current = false;
      ticket.current++;
      clearTimeout(timer);
      channel.current?.close();
      channel.current = null;
    };
  }, [scope]);
  useEffect(
    () => () => {
      if (playback) URL.revokeObjectURL(playback.src);
    },
    [playback],
  );
  useEffect(() => {
    if (playback && !playing) set(undefined);
  }, [playing, playback]);
  async function add(files: File[]) {
    if (!files.length || busy) return;
    let inserted = 0,
      duplicates = 0,
      errors = 0;
    for (const file of files) {
      if (!alive.current) break;
      setBusy('Importando ' + (inserted + duplicates + errors + 1) + ' de ' + files.length + ' · ' + file.name);
      try {
        await importLocal(scope, file);
        inserted++;
      } catch (e) {
        if (e instanceof DOMException && e.name === 'ConstraintError') duplicates++;
        else errors++;
      }
    }
    setBusy('');
    tell(
      inserted +
        ' importado(s) · ' +
        duplicates +
        ' já no acervo ou na lixeira · ' +
        errors +
        ' falha(s)' +
        (errors ? ' · confira espaço disponível e arquivos vazios.' : ''),
    );
    await refresh();
    signal();
  }
  async function patch(id: string, fields: Partial<MediaItem>, archive = false) {
    try {
      const updated = await change(scope, id, fields, archive);
      show((old) => old.map((i) => (i.id === id ? updated : i)));
      signal();
    } catch (e) {
      tell('Não foi possível atualizar o item.');
      if (archive) throw e;
    }
  }
  function stop() {
    ticket.current++;
    set(undefined);
  }
  async function play(item: MediaItem, list = sequence(items, item)) {
    const key = ++ticket.current;
    try {
      const file = await fileFor(scope, item.id);
      if (!file || file.size !== item.size) throw Error();
      if (key !== ticket.current) return;
      set({
        id: item.id,
        src: URL.createObjectURL(file),
        list: list.filter((i) => i.kind === item.kind).map((i) => i.id),
      });
      await patch(item.id, { lastPlayed: Date.now(), plays: item.plays + 1 });
    } catch {
      tell('Arquivo indisponível ou incompleto. Confira a integridade na Central de arquivos.');
    }
  }
  async function remove(id: string) {
    try {
      await purge(scope, id);
      signal();
      await refresh();
    } catch {
      tell('Não foi possível excluir o arquivo.');
    }
  }
  async function verify() {
    let errors = 0,
      count = 0;
    for (const i of items) {
      if (!alive.current) return;
      setBusy('Verificando ' + ++count + ' de ' + items.length);
      try {
        const blob = await fileFor(scope, i.id);
        if (!blob || (await fingerprint(blob)) !== i.fingerprint) errors++;
      } catch {
        errors++;
      }
    }
    setBusy('');
    tell(count + ' verificado(s) · ' + errors + ' arquivo(s) ausente(s) ou alterado(s).');
  }
  return {
    items,
    loading,
    busy,
    notice,
    tell,
    space,
    playback,
    playing,
    queue,
    index,
    add,
    patch,
    stop,
    play,
    remove,
    verify,
  };
}
