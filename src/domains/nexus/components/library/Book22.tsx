import { BookOpen, Star } from 'lucide-react';
import { useState } from 'react';
import { useNexusStore, type NexusBook } from '@store/useNexusStore';
import { materialURL, progress } from './reading22';
export const button22 =
  'inline-flex items-center justify-center gap-2 rounded-xl border border-current/15 px-3 py-2 text-sm font-medium hover:bg-primary-500/10 disabled:opacity-50 aria-pressed:bg-primary-500/15 aria-pressed:text-primary-400';
export const input22 = 'w-full min-w-0 rounded-xl border border-current/20 bg-transparent px-3 py-2 text-sm';
export function Cover22({ book }: { book: Partial<NexusBook> }) {
  const [failed, setFailed] = useState('');
  const src = materialURL(book.coverUrl);
  const mode = useNexusStore((s) => s.bookAnimationMode);
  const motion = {
    new: 'motion-safe:group-hover:[transform:perspective(600px)_rotateX(var(--bookX,0deg))_rotateY(var(--bookY,0deg))]',
    none: '',
    fixed_3d: 'motion-safe:[transform:perspective(750px)_rotateY(-13deg)]',
    zoom: 'motion-safe:group-hover:scale-105',
    'parallax_2.5d': 'motion-safe:group-hover:-translate-y-1.5 motion-safe:group-hover:-rotate-2',
    realist_3d:
      'motion-safe:group-hover:[transform:perspective(650px)_rotateY(-25deg)] motion-safe:group-hover:shadow-[7px_3px_0_#ddd8]',
  }[mode];

  return (
    <div
      onPointerMove={
        mode !== 'new'
          ? undefined
          : (event) => {
              if (event.pointerType !== 'mouse') return;
              const cover = event.currentTarget;
              const rect = cover.getBoundingClientRect();
              cover.style.setProperty('--bookX', (0.5 - (event.clientY - rect.top) / rect.height) * 16 + 'deg');
              cover.style.setProperty('--bookY', ((event.clientX - rect.left) / rect.width - 0.5) * 22 + 'deg');
            }
      }
      className={
        motion +
        ' ' +
        'relative aspect-[2/3] overflow-hidden rounded-r-lg rounded-l-sm bg-gradient-to-br from-primary-500/25 via-primary-500/5 to-primary-500/20 shadow-[3px_5px_12px_#0004,2px_1px_0px_#bbb8] transition-transform'
      }
    >
      {src && src !== failed ? (
        <img
          alt=""
          loading="lazy"
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover"
          src={src}
          onError={() => setFailed(src)}
        />
      ) : (
        <div className="flex h-full flex-col justify-between gap-2 p-4">
          <BookOpen className="text-primary-400" size={22} />
          <b className="line-clamp-4 break-words font-serif text-base">{book.title || 'Sua capa'}</b>
          <small className="truncate">{book.author}</small>
        </div>
      )}
      <span
        aria-hidden
        className="absolute inset-y-0 left-0 w-[8%] bg-gradient-to-r from-black/30 via-white/15 to-transparent"
      />
    </div>
  );
}
export function Progress22({ book }: { book: NexusBook }) {
  const pct = progress(book);
  return (
    <div className="space-y-2 text-xs text-text-muted">
      <div className="flex flex-wrap justify-between gap-1 tabular-nums">
        <span>
          {book.currentPage
            ? 'Pág. ' + book.currentPage + (book.totalPages ? ' de ' + book.totalPages : '')
            : 'Sem progresso'}
        </span>
        {pct !== null && <span>{pct}%</span>}
      </div>
      {pct !== null && (
        <div className="h-1 overflow-hidden rounded-full bg-current/10">
          <div style={{ width: pct + '%' }} className="h-full bg-primary-400" />
        </div>
      )}
    </div>
  );
}
export function Rating22({ book, save }: { book: NexusBook; save: (n: number) => void }) {
  return (
    <div className="flex items-center gap-1" aria-label="Avaliar livro" role="group">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          className="p-1.5 text-amber-400"
          aria-pressed={n === book.rating}
          aria-label={n === 1 ? 'Uma estrela' : n + ' estrelas'}
          onClick={() => save(book.rating === n ? 0 : n)}
        >
          <Star size={19} fill={n <= (book.rating || 0) ? 'currentColor' : 'none'} />
        </button>
      ))}
    </div>
  );
}

import { useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useOutsideDismiss } from '@/shared/hooks/useOutsideDismiss';
import { X } from 'lucide-react';
export function BookDialog({
  label,
  close,
  children,
}: {
  label: string;
  close: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useOutsideDismiss(true, close, ref);
  return createPortal(
    <div
      data-dock-suppress="true"
      className="fixed inset-0 z-[110] grid place-items-center bg-black/65 p-3 backdrop-blur-md"
    >
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        className="hub-panel max-h-[92dvh] w-full min-w-0 max-w-2xl space-y-5 overflow-y-auto overscroll-contain p-4 sm:p-6"
      >
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-semibold">{label}</h2>
          <button type="button" className={button22} aria-label={'Fechar ' + label} onClick={close}>
            <X size={16} />
          </button>
        </div>
        {children}
      </div>
    </div>,
    document.body,
  );
}
