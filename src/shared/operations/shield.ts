export const failureLimit = 3;
export const actions = ['pause', 'investigate', 'restore'] as const;
export type ShieldAction = (typeof actions)[number];
export type Guard = {
  phase: 'normal' | 'paused' | 'review';
  epoch: number;
  revision: number;
  failures: number;
  openedAt: number;
  changedAt: number;
  reason: 'manual' | 'repeated' | '';
};
export type AccountSafety = {
  id: string;
  name: string;
  channel: string;
  enabled: boolean;
  verified: boolean;
  guard: Guard;
};
export type SafetyList = { accounts: AccountSafety[]; partial: boolean };
export const clear: Guard = {
  phase: 'normal',
  epoch: 0,
  revision: 0,
  failures: 0,
  openedAt: 0,
  changedAt: 0,
  reason: '',
};
export function held(guard?: Pick<Guard, 'phase'>) {
  return !!guard && guard.phase !== 'normal';
}
