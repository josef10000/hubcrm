import { describe, expect, it } from 'vitest';
import handler from '../portal_handler';

function createResponse() {
  const response: any = {
    statusCode: 200,
    body: null,
    headers: {} as Record<string, string>,
    status(code: number) { response.statusCode = code; return response; },
    json(body: unknown) { response.body = body; return response; },
    setHeader(name: string, value: string) { response.headers[name] = value; },
  };
  return response;
}

describe('Retired customer portal endpoint', () => {
  it('returns Gone for old public login and onboarding requests', () => {
    for (const body of [{ action: 'activate' }, { action: 'onboarding_submit' }]) {
      const response = createResponse();
      handler({ method: 'POST', body } as any, response);
      expect(response.statusCode).toBe(410);
      expect(response.headers['Cache-Control']).toBe('no-store');
    }
  });
});
