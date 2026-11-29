export type OperatingMode = 'solo';

/**
 * O Hub opera em modo individual. Fluxos de RH e equipe permanecem desligados;
 * a atividade dos agentes é configurada no Office e não depende de contas de funcionários.
 */
export function useOperatingMode() {
  return { mode: 'solo' as const, isSolo: true, ready: true };
}
