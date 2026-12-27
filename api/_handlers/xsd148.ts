import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { validateXML } from 'xmllint-wasm';
const version = 'NF-e 4.00 · PL 010i v1.02';
export async function validate148(bytes: Buffer) {
  const xml = bytes.toString('utf8');
  if (bytes.length > 600000 || /<!DOCTYPE|<!ENTITY/i.test(xml)) throw Error('Confira o conteúdo do XML.');
  const matches = xml.match(/<NFe(?:\s[^>]*)?>[\s\S]*?<\/NFe\s*>/g);
  if (
    matches?.length !== 1 ||
    !/^<NFe\s[^>]*xmlns=["']http:\/\/www\.portalfiscal\.inf\.br\/nfe["']/.test(matches[0])
  )
    throw Error('Confira a NF-e. É necessário o elemento NFe com namespace próprio.');
  const [schema, ...preload] = await Promise.all(
    [
      'nfe_v4.00.xsd',
      'leiauteNFe_v4.00.xsd',
      'tiposBasico_v4.00.xsd',
      'DFeTiposBasicos_v1.00.xsd',
      'xmldsig-core-schema_v1.01.xsd',
    ].map(async (fileName) => ({
      fileName,
      contents: await readFile(join(process.cwd(), 'api/_schemas148', fileName), 'utf8'),
    })),
  );
  const result = await validateXML({ xml: matches[0], schema, preload });
  return {
    version,
    valid: result.valid,
    count: result.errors.length,
    lines: result.errors.slice(0, 5).map((e) => e.loc?.lineNumber || 0),
  };
}
