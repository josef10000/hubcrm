import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import type { Book, review } from '@/shared/books58';
type Row = { key: string } & Partial<
  ReturnType<typeof review> & Pick<Book, 'closed' | 'version' | 'regime'> & { events: Book['duties'] }
>;
type Year = { revision: number; rows: Row[] };
type Props = {
  month: string;
  api: (body: object) => Promise<any>;
  run: (fn: () => Promise<void>) => Promise<void>;
};
export default function Year188({ month, api, run }: Props) {
  const [year, set] = useState<Year>();
  const [progress, status] = useState('');
  const refresh = () => run(async () => set(await api({ op: 'year188' })));
  useEffect(() => {
    void refresh();
  }, []);
  const closed = year?.rows.filter((r) => r.closed) || [];
  async function pack() {
    if (!year) return;
    const { bookFiles188, download188 } = await import('../services/booksExport');
    const files: Record<string, Uint8Array> = {};
    let size = 0;
    function add(name: string, data: Uint8Array) {
      size += data.length;
      if (size > 48000000) throw Error('Pacote acima de 48 MB. Exporte os meses individualmente.');
      files[name] = data;
    }
    const json = (data: unknown) => new TextEncoder().encode(JSON.stringify(data, null, 2));
    try {
      add('Calendario.json', json(year));
      add('Protocolos.json', json(await api({ op: 'dossier108' })));
      for (const row of closed) {
        const key = row.key;
        status('Verificando ' + key);
        const book = await api({ op: 'read', month: key });
        if (!book.closed || book.version !== row.version || year.revision !== book.financeRevision)
          throw Error('O fechamento mudou. Atualize o calendário.');
        add(key + '/Livro.json', json(book));
        const entries = await bookFiles188(
          book,
          key,
          async (id) => (await api({ op: 'file', month: key, id })).data,
        );
        for (const [name, data] of Object.entries(entries)) add(key + '/' + name, data);
      }
      download188(files, 'Fiscal-' + month.slice(0, 4));
    } finally {
      status('');
    }
  }
  return (
    <section className="space-y-4">
      <h3 className="text-xl font-bold">Exercício de {month.slice(0, 4)}</h3>
      <p>Vencimentos cadastrados por competência. Abra um mês para consultar o livro e suas revisões.</p>
      <div className="flex gap-4 flex-wrap">
        <button onClick={refresh}>Atualizar calendário</button>
        <button
          className="text-primary-400 disabled:opacity-50"
          disabled={!closed.length || !!progress}
          onClick={() => run(pack)}
        >
          Baixar ZIP · {closed.length} competências fechadas
        </button>
      </div>
      <small role="status">
        {progress ||
          'Arquivo sem senha com livros fechados, documentos verificados, calendário e até 100 registros do dossiê. Guarde em local protegido.'}
      </small>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {year?.rows.map((r) => (
          <Link
            className="rounded-xl border border-white/10 p-4 hover:bg-white/5 focus-visible:ring-2"
            key={r.key}
            to={'/finance?fiscal=livros&month=' + r.key}
          >
            <strong className="capitalize">
              {new Date(r.key + '-15').toLocaleString('pt-BR', { month: 'long' })}
            </strong>{' '}
            · {r.version == null ? 'Sem livro' : r.closed ? 'Fechado' : 'Em revisão'}
            {r.version != null && (
              <>
                <p>
                  {r.regime} · Resultado{' '}
                  {((r.profit ?? 0) / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                </p>
                {r.events?.map((d, i) => (
                  <p key={i}>
                    {d.date} · {d.name} · {d.paid ? 'Pago' : 'Aberto'}
                  </p>
                ))}
                {r.blockers?.map((b) => (
                  <p className="text-amber-400" key={b}>
                    {b}
                  </p>
                ))}
              </>
            )}
          </Link>
        ))}
      </div>
    </section>
  );
}
