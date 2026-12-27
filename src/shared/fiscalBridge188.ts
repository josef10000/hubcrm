import { accounting188 } from './accounting188.js';
import { review, type Book } from './books58.js';

// Only aggregates leave the ledger. The owner check must run before building this response.
export function summary188(book: Book, month: string) {
  const { blockers, open, unlinked, reserve, profit } = review(book);
  const { products } = accounting188(book, month);
  const classified = new Set(
    book.fiscal?.filter((item) => item.area === 'product').map((item) => item.values[0].trim()),
  );
  return {
    month,
    blockers: blockers.length,
    open,
    unlinked,
    reserve,
    profit,
    classified: [...classified],
    products: products.filter((p) => p.name),
  };
}
export type Summary188 = ReturnType<typeof summary188>;
