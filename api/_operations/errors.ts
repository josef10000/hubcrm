import { z } from 'zod';

export class OperationsError extends Error {
  constructor(public status: number, public code: string, message: string) { super(message); }
}

export function parseInput<T>(schema: z.ZodType<T>, value: unknown): T {
  const parsed = schema.safeParse(value);
  if (!parsed.success) throw new OperationsError(400, 'invalid_input', 'Confira os campos da operação.');
  return parsed.data;
}

export function record(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};
}

export function safeId(value: unknown, label = 'Identificador'): string {
  if (typeof value !== 'string' || !/^[a-zA-Z0-9_.:@%-]{1,200}$/.test(value) || value === '.' || value === '..') {
    throw new OperationsError(400, 'invalid_id', `${label} inválido.`);
  }
  return value;
}
