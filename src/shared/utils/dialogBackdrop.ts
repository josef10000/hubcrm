import type { MouseEvent } from 'react';

/** Native dialog backdrop clicks target the dialog itself, so check its bounds. */
export function dismissDialogBackdrop(event: MouseEvent<HTMLDialogElement>, dismiss: () => void, blocked = false) {
  if (blocked || event.target !== event.currentTarget) return;
  const bounds = event.currentTarget.getBoundingClientRect();
  const outside = event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom;
  if (outside) dismiss();
}
