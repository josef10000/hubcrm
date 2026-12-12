import { describe, expect, it } from 'vitest';
import { appendAgentContext } from './agentDraft';
describe('agent context drafts', () => {
  it('preserves an unsent draft and only appends context once', () => {
    const draft = appendAgentContext('Ainda estou escrevendo.', 'Produto ABC');
    expect(draft).toBe('Ainda estou escrevendo.\n\nProduto ABC');
    expect(appendAgentContext(draft, 'Produto ABC')).toBe(draft);
  });
  it('keeps empty context from replacing an existing draft and bounds input', () => {
    expect(appendAgentContext('Meu texto', '  ')).toBe('Meu texto');
    expect(appendAgentContext('', 'a'.repeat(900))).toHaveLength(700);
  });
});
