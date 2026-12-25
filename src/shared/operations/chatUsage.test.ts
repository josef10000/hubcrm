import { expect, it } from 'vitest';
import { chatUsage } from './chatUsage';
it('exposes only reported counts and preserves zero without inventing missing values', () => {
  const result = { inputTokens: 20, outputTokens: 0, internal: 'private' };
  expect(chatUsage(result)).toEqual({ tokenUsage: { input: 20, output: 0 } });
  expect(chatUsage({ outputTokens: 5 })).toEqual({ tokenUsage: { output: 5 } });
  expect(chatUsage({ inputTokens: -1, outputTokens: NaN })).toEqual({});
});
