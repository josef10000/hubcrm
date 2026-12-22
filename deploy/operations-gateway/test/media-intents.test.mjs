import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mediaProposal, normalizeMediaResult } from '../media-intents.mjs';
const execution = { source: 'hub', title: '[Hub Media] Sugestão' };
const sample = { version: 1, action: 'recommend', query: 'comédia', minutes: 90 };
const raw = JSON.stringify(sample);
test('somente propostas identificadas do Hub recebem envelope de revisão', () => {
  assert.deepEqual(JSON.parse(normalizeMediaResult(execution, raw)), { intent: sample, reviewRequired: true });
  for (const patch of [{ source: 'telegram' }, { parentExecutionId: 'x' }, { title: 'outro' }])
    assert.equal(normalizeMediaResult({ ...execution, ...patch }, raw), raw);
  assert.equal(normalizeMediaResult(execution, 'texto'), 'texto');
});
test('bloqueia chaves, links, ferramentas e durações fora do contrato', () => {
  for (const patch of [
    { tool: 'delete' },
    { query: 'https://exemplo' },
    { minutes: 601 },
    { query: 'token teste' },
    { action: 'play_music' },
    { version: 2 },
  ])
    assert.equal(mediaProposal({ ...sample, ...patch }), null);
});

test('aquisição exige título, revisão e nenhum parâmetro de execução', () => {
  const proposal = { version: 1, action: 'download_movie', query: 'Metrópolis' };
  assert.deepEqual(JSON.parse(normalizeMediaResult(execution, JSON.stringify(proposal))), {
    intent: proposal,
    reviewRequired: true,
  });
  for (const patch of [
    { query: undefined },
    { query: '' },
    { query: 'https://example.org' },
    { minutes: 90 },
    { url: 'fonte' },
    { confirm: true },
  ])
    assert.equal(mediaProposal({ ...proposal, ...patch }), null);
});
