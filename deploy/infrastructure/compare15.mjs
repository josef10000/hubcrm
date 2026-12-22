import { createReadStream } from 'node:fs';
import { createInterface } from 'node:readline';
import { pathToFileURL } from 'node:url';
import { checkExport } from './validate.mjs';

export async function compareSnapshots(type, org, collection, source, copy) {
  const left = await checkExport(source, type, org, collection);
  const right = await checkExport(copy, type, org, collection);
  if (left.records !== right.records || left.sha256 !== right.sha256)
    throw Error('Divergência entre exportações. Confira conteúdo e ordem.');
  return { records: left.records, sha256: left.sha256 };
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [, , type, org, collection, a, b] = process.argv;
  const lines = (file) => createInterface({ input: createReadStream(file), crlfDelay: Infinity });
  try {
    if (!a || !b || a === b) throw Error();
    const copy = async function* () {
      yield* lines(b);
    };
    console.log(JSON.stringify(await compareSnapshots(type, org, collection, lines(a), copy())));
  } catch {
    console.error('Exportações inválidas ou diferentes. Migração não autorizada.');
    process.exitCode = 1;
  }
}
