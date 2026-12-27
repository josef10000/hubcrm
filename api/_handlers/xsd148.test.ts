import { expect, it } from 'vitest';
import { validate148 } from './xsd148';
it('carrega o pacote da SVRS e recusa nota sem identificação', async () => {
  const result = await validate148(
    Buffer.from('<NFe xmlns="http://www.portalfiscal.inf.br/nfe"><infNFe/></NFe>'),
  );
  expect(result.valid).toBe(false);
  expect(result.count).toBeGreaterThan(0);
  await expect(validate148(Buffer.from('<!DOCTYPE NFe><NFe/>'))).rejects.toThrow();
});
