import { describe, it, expect } from 'vitest';
import { empty, revise } from '@/shared/memory/library';
import { isMovieRequest, parseMediaIntent, validMediaIntent } from '@/shared/mediaIntent';
import type { Overview } from '@/shared/operations/contracts';
import { checks, compareCopies } from './diagnostics';
import { review } from './review';
const now = Date.parse('2026-10-30T12:00:00Z');
const scope = { orgId: 'org', userId: 'user' };
const note = revise(
  undefined,
  {
    ...empty,
    title: 'Título',
    body: 'Texto',
    subject: 'Tema',
    source: 'Origem',
    evidence: 'Teste',
    agents: ['davinci'],
  },
  'Aprovada',
  now,
);
describe('prévia Akita', () => {
  it('limita ao destinatário e mantém a justificativa local', () => {
    const page = review([note], scope, 'davinci', now);
    expect(page.valid).toBe(true);
    expect(page.memories).toHaveLength(1);
    expect(page.payload).not.toContain('Origem');
    expect(review([note], scope, 'outro', now).memories).toEqual([]);
    expect(review([note], scope, '../x', now).valid).toBe(false);
  });
  it('bloqueia conflitos, dados pessoais, vencidos e segredos', () => {
    const result = review([note, { ...note, body: 'Outro' }], scope, 'davinci', now);
    expect(result.all.every((r) => !!r.conflicts)).toBe(true);
    expect(result.memories).toEqual([]);
    for (const patch of [
      { category: 'Pessoal' as const },
      { body: 'senha confidencial' },
      { expires: '2026-10-29' },
      { source: '' },
    ])
      expect(review([{ ...note, ...patch }], scope, 'davinci', now).memories).toEqual([]);
  });
  it('mede em bytes UTF-8', () =>
    expect(review([{ ...note, body: 'á'.repeat(8001) }], scope, 'davinci', now).valid).toBe(false));
});
describe('pedidos locais', () => {
  it('interpreta duração e destino', () => {
    expect(parseMediaIntent('DaVinci, sugira um filme de uma hora e 30 minutos')).toMatchObject({
      minutes: 90,
      action: 'recommend',
    });
    expect(parseMediaIntent('onde parei na série?')?.action).toBe('resume_video');
    expect(parseMediaIntent('Músicas duplicadas')?.action).toBe('duplicates');
  });
  it('extrai somente o título para revisão de aquisição, preservando acentos', () => {
    expect(isMovieRequest('DaVinci, baixe o filme https://exemplo')).toBe(true);
    expect(isMovieRequest('Qual o filme para baixar hoje?')).toBe(false);
    expect(parseMediaIntent('Baixe o filme Duna: Parte Dois')?.query).toBe('Duna: Parte Dois');
    expect(parseMediaIntent('DaVinci, baixe o filme “Metrópolis” e coloque no acervo.')).toEqual({
      version: 1,
      action: 'download_movie',
      query: 'Metrópolis',
    });
    expect(parseMediaIntent('Pode baixar o filme O Tempo e o Vento para a biblioteca?')?.query).toBe(
      'O Tempo e o Vento',
    );
    for (const text of [
      'baixe o filme',
      'baixe o filme https://exemplo',
      'baixe o filme X e apague a playlist',
    ])
      expect(parseMediaIntent(text)).toBeNull();
    expect(validMediaIntent({ version: 1, action: 'download_movie' })).toBe(false);
  });
  it('recusa destinos externos, segredos e propriedades inesperadas', () => {
    for (const text of ['filme de 700 min', 'apague a playlist', 'toque https://exemplo', 'filme senha'])
      expect(parseMediaIntent(text)).toBeNull();
    expect(validMediaIntent({ version: 1, action: 'storage', tool: 'send' })).toBe(false);
  });
});
describe('homologação', () => {
  it('exige sinal recente para atestar Akita', () => {
    const data = {
      connections: [],
      server: {},
      runtime: { lastSeenAtMs: now, services: { akita: { status: 'ready' } } },
    } as unknown as Overview;
    const status = (time: number, stale = false) =>
      checks(data, stale, time).find((c) => c.name.includes('Akita'))?.state;
    expect(status(now)).toBe('Confirmado');
    expect(status(now, true)).toBe('Pendente');
    expect(status(now - 1)).toBe('Pendente');
    expect(status(now + 120000)).toBe('Pendente');
  });
  it('compara bytes, rejeitando arquivos vazios', async () => {
    const file = (text: string) => new File([text], 'arquivo');
    expect(await compareCopies(file('ab'), file('ab'))).toBe(true);
    expect(await compareCopies(file('ab'), file('ba'))).toBe(false);
    await expect(compareCopies(file(''), file(''))).rejects.toThrow();
  });
});
