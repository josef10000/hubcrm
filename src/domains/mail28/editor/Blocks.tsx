import { useState } from 'react';
import { block, types, render, variables, type Block, type Mail, type Product } from './model';

export default function Blocks({
  m,
  set,
  brand,
  p,
}: {
  m: Mail;
  set: (data: Partial<Mail>) => void;
  brand: string;
  p?: Product;
}) {
  const [mobile, phone] = useState(false);
  const [person, name] = useState('');
  const [images, load] = useState(false);
  const html = render(m, brand, p, true, person);
  const blocks = m.blocks;
  function update(i: number, b: Partial<Block>) {
    set({ blocks: blocks.map((v, j) => (i === j ? { ...v, ...b } : v)) });
  }
  function move(i: number, to: number) {
    const next = [...blocks];
    next.splice(to, 0, ...next.splice(i, 1));
    set({ blocks: next });
  }
  return (
    <div className="grid min-w-0 gap-5 xl:grid-cols-2">
      <div className="min-w-0 space-y-3">
        <h3 className="font-bold">Conteúdo · {blocks.length} blocos</h3>
        <div className="flex flex-wrap gap-2">
          {types.map((type) => (
            <button
              key={type}
              type="button"
              disabled={blocks.length >= 40}
              onClick={() => set({ blocks: [...blocks, block(type)] })}
            >
              + {type}
            </button>
          ))}
        </div>
        <details>
          <summary>Personalização e estilo</summary>
          <p className="text-xs break-words py-3">
            {'{{contact.first_name}} · {{brand.name}} · {{product.name}} · {{product.price}}'}
          </p>
          <label>
            Cor da marca
            <input type="color" value={m.color} onChange={(e) => set({ color: e.target.value })} />
          </label>
        </details>
        {blocks.map((b, i) => (
          <div key={i} className="space-y-2 border-t border-current/10 pt-3">
            <div className="flex items-center flex-wrap gap-1">
              <strong className="mr-auto">
                {i + 1} · {b.type}
              </strong>
              {b.type === 'Texto' && (
                <button type="button" aria-pressed={!!b.bold} onClick={() => update(i, { bold: !b.bold })}>
                  <b>Negrito</b>
                </button>
              )}
              <button
                type="button"
                disabled={!i}
                aria-label={'Subir bloco ' + (i + 1)}
                onClick={() => move(i, i - 1)}
              >
                ↑
              </button>
              <button
                type="button"
                disabled={i === blocks.length - 1}
                aria-label={'Descer bloco ' + (i + 1)}
                onClick={() => move(i, i + 1)}
              >
                ↓
              </button>
              <button type="button" onClick={() => set({ blocks: blocks.filter((_, j) => j !== i) })}>
                Remover
              </button>
            </div>
            {!['Divisor', 'Espaço'].includes(b.type) && (
              <textarea
                className="w-full"
                rows={b.type === 'Texto' ? 4 : 2}
                aria-label={'Texto do bloco ' + (i + 1)}
                value={b.text}
                maxLength={5000}
                placeholder={
                  b.type === 'Colunas'
                    ? 'Esquerda | Direita'
                    : b.type === 'Imagem'
                      ? 'Descrição acessível'
                      : b.type === 'Produto'
                        ? 'Texto do botão do produto'
                        : 'Digite aqui'
                }
                onChange={(e) => update(i, { text: e.target.value })}
              />
            )}
            {['Botão', 'Imagem'].includes(b.type) && (
              <input
                className="w-full"
                aria-label={'Endereço do bloco ' + (i + 1)}
                maxLength={1500}
                placeholder="https://"
                value={b.url}
                onChange={(e) => update(i, { url: e.target.value })}
              />
            )}
          </div>
        ))}
      </div>
      <div className="space-y-3 min-w-0 xl:sticky xl:top-2 self-start">
        <div className="flex gap-2 flex-wrap">
          <button type="button" aria-pressed={!mobile} onClick={() => phone(false)}>
            Desktop
          </button>
          <button type="button" aria-pressed={mobile} onClick={() => phone(true)}>
            Celular
          </button>
          <button
            type="button"
            onClick={() => {
              const a = document.createElement('a');
              a.href = URL.createObjectURL(new Blob([render(m, brand, p)], { type: 'text/html' }));
              a.download = 'email.html';
              a.click();
              setTimeout(() => URL.revokeObjectURL(a.href), 1000);
            }}
          >
            Exportar HTML
          </button>
        </div>
        <input
          placeholder="Primeiro nome para prévia"
          aria-label="Nome para prévia"
          value={person}
          onChange={(e) => name(e.target.value)}
        />
        {blocks.some((b) => b.type === 'Imagem') && (
          <label>
            <input type="checkbox" checked={images} onChange={(e) => load(e.target.checked)} /> Carregar imagens
            externas
          </label>
        )}
        <p className="break-words">
          <b>{variables(m.subject, brand, p, person) || 'Assunto'}</b> ·{' '}
          {variables(m.preheader, brand, p, person)}
        </p>
        <iframe
          title="Prévia do e-mail"
          sandbox=""
          referrerPolicy="no-referrer"
          className="rounded-xl mx-auto h-[48vh] max-w-full"
          style={{ width: mobile ? 360 : '100%' }}
          srcDoc={images ? html : html.replace('img-src https:', "img-src 'none'")}
        />
        <p className="text-xs text-text-muted">
          O HTML usa campos reservados para preferências e descadastro. A prévia não envia mensagens.
        </p>
      </div>
    </div>
  );
}
