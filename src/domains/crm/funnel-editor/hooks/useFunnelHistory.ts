import { useCallback, useReducer, type Dispatch, type SetStateAction } from 'react';
import type { FunnelBlueprint } from '@/types';

type Document = FunnelBlueprint | null;
export interface FunnelHistoryState {
  present: Document;
  past: Document[];
  future: Document[];
  grouping: boolean;
  groupRecorded: boolean;
  revision: number;
}
export type FunnelHistoryAction =
  | { type: 'set'; value: SetStateAction<Document> }
  | { type: 'reset'; value: Document }
  | { type: 'begin' }
  | { type: 'end' }
  | { type: 'undo' }
  | { type: 'redo' };

export function initialFunnelHistory(value: Document = null): FunnelHistoryState {
  return { present: value, past: [], future: [], grouping: false, groupRecorded: false, revision: 0 };
}

export function funnelHistoryReducer(state: FunnelHistoryState, action: FunnelHistoryAction): FunnelHistoryState {
  if (action.type === 'reset') return initialFunnelHistory(action.value);
  if (action.type === 'begin') return state.grouping ? state : { ...state, grouping: true, groupRecorded: false };
  if (action.type === 'end') {
    const beforeGroup = state.past[state.past.length - 1];
    if (state.grouping && state.groupRecorded && JSON.stringify(beforeGroup) === JSON.stringify(state.present)) {
      return { ...state, present: beforeGroup, past: state.past.slice(0, -1), grouping: false, groupRecorded: false };
    }
    return { ...state, grouping: false, groupRecorded: false };
  }
  if (action.type === 'undo') {
    if (!state.past.length) return state;
    return {
      present: state.past[state.past.length - 1],
      past: state.past.slice(0, -1),
      future: [state.present, ...state.future].slice(0, 100),
      grouping: false, groupRecorded: false, revision: state.revision + 1,
    };
  }
  if (action.type === 'redo') {
    if (!state.future.length) return state;
    return {
      present: state.future[0],
      past: [...state.past, state.present].slice(-100),
      future: state.future.slice(1),
      grouping: false, groupRecorded: false, revision: state.revision + 1,
    };
  }
  const next = typeof action.value === 'function' ? action.value(state.present) : action.value;
  if (next === state.present) return state;
  return {
    ...state,
    present: next,
    past: state.grouping && state.groupRecorded ? state.past : [...state.past, state.present].slice(-100),
    future: [],
    groupRecorded: state.grouping,
    revision: state.revision + 1,
  };
}

export function useFunnelHistory() {
  const [state, dispatch] = useReducer(funnelHistoryReducer, undefined, () => initialFunnelHistory());
  const setFunnel: Dispatch<SetStateAction<Document>> = useCallback(value => dispatch({ type: 'set', value }), []);
  const resetHistory = useCallback((value: Document) => dispatch({ type: 'reset', value }), []);
  const beginHistoryGroup = useCallback(() => dispatch({ type: 'begin' }), []);
  const endHistoryGroup = useCallback(() => dispatch({ type: 'end' }), []);
  const undo = useCallback(() => dispatch({ type: 'undo' }), []);
  const redo = useCallback(() => dispatch({ type: 'redo' }), []);
  return {
    funnel: state.present, setFunnel, resetHistory, beginHistoryGroup, endHistoryGroup,
    undo, redo, canUndo: state.past.length > 0, canRedo: state.future.length > 0,
    revision: state.revision,
  };
}
