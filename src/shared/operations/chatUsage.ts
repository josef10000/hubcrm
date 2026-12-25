/** Only numerical counts from a completed execution. Never forward runtime or prompt data. */
export function chatUsage(result: { inputTokens?: unknown; outputTokens?: unknown }) {
  const count = (n: unknown) =>
    typeof n === 'number' && Number.isSafeInteger(n) && n >= 0 && n <= 1e9 ? n : undefined;
  const input = count(result.inputTokens);
  const output = count(result.outputTokens);
  return input === undefined && output === undefined
    ? {}
    : {
        tokenUsage: {
          ...(input === undefined ? {} : { input }),
          ...(output === undefined ? {} : { output }),
        },
      };
}
