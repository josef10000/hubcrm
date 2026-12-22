import { useState } from 'react';

// Draft values are immutable. The baseline changes only after a successful save or opening another record.
export function useEditHistory<T>(current: T, apply: (value: T) => void) {
  const [past, before] = useState<T[]>([]);
  const [future, after] = useState<T[]>([]);
  function reset() {
    before([]);
    after([]);
  }
  function remember() {
    before((p) => [...p.slice(-39), current]);
    after([]);
  }
  function undo() {
    if (!past.length) return;
    before(past.slice(0, -1));
    after([current, ...future]);
    apply(past[past.length - 1]);
  }
  function redo() {
    if (!future.length) return;
    before([...past, current]);
    after(future.slice(1));
    apply(future[0]);
  }
  return { remember, reset, undo, redo, canUndo: past.length > 0, canRedo: future.length > 0 };
}
