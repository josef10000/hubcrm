import { createHash } from 'node:crypto';
import { XMLParser, XMLValidator } from 'fast-xml-parser';
import { review, type Book } from '../../src/shared/books58.js';
import { audit78 } from '../../src/shared/fiscal78.js';
type Ref = FirebaseFirestore.DocumentReference;
type Tx = FirebaseFirestore.Transaction;
const hash = (data: Buffer) => createHash('sha256').update(data).digest('hex');
export async function read78(t: Tx, ref: Ref): Promise<Book | undefined> {
  const head = (await t.get(ref)).data();
  if (!head?.pages78) return head as Book | undefined;
  const parts = await t.getAll(
    ...Array.from({ length: head.pages78 }, (_, i) => ref.collection('parts78').doc(String(i))),
  );
  const data = Buffer.concat(parts.map((d) => d.get('bytes')));
  if (hash(data) !== head.hash78) throw Error('Livro inconsistente');
  return JSON.parse(data.toString());
}
export function calendar188(data: Book) {
  return {
    version: data.version,
    closed: data.closed,
    regime: data.regime,
    ...review(data),
    events: data.duties.map(({ date, name, paid }) => ({ date, name, paid })),
  };
}
export function write78(t: Tx, ref: Ref, next: Book, month: string, snapshot = false) {
  const bytes = Buffer.from(JSON.stringify(next));
  if (bytes.length > 3500000)
    throw Error('Limite de resposta da competência atingido. Exporte antes de migrar.');
  const summary = { ...review(next), accountingAlerts: audit78(next, month).notices.length };
  const hash78 = hash(bytes);
  const head = { agentId: next.agentId, closed: next.closed, version: next.version, summary, hash78, month };
  if (bytes.length < 400000 && !snapshot) {
    t.set(ref, next);
    return hash78;
  }
  const pages78 = Math.ceil(bytes.length / 400000);
  for (let i = 0; i < pages78; i++)
    t.set(ref.collection('parts78').doc(String(i)), { bytes: bytes.subarray(i * 400000, (i + 1) * 400000) });
  const calendar = calendar188(next);
  t.set(ref, {
    ...head,
    pages78,
    ...(!snapshot && JSON.stringify(calendar).length < 60000 ? { calendar188: calendar } : {}),
  });
  return hash78;
}
export function parseInvoice78(bytes: Buffer, company: string) {
  const xml = bytes.toString('utf8');
  if (/<!DOCTYPE|<!ENTITY/i.test(xml) || XMLValidator.validate(xml) !== true)
    throw Error('Confira o XML fiscal.');
  const doc = new XMLParser({
    removeNSPrefix: true,
    ignoreAttributes: false,
    parseTagValue: false,
    processEntities: false,
  }).parse(xml);
  if (doc.nfeProc) {
    const protocol = doc.nfeProc.protNFe?.infProt;
    const id = doc.nfeProc.NFe?.infNFe?.['@_Id'];
    if (
      !protocol ||
      id !== 'NFe' + protocol.chNFe ||
      !['100', '150'].includes(protocol.cStat) ||
      protocol.tpAmb !== doc.nfeProc.NFe?.infNFe?.ide?.tpAmb
    )
      throw Error('Confira protocolo, ambiente e autorização declarada no XML.');
  }
  const n = (doc.nfeProc?.NFe || doc.NFe)?.infNFe;
  if (!n || !['55', '65'].includes(n.ide?.mod)) throw Error('Confira o XML. Utilize NF-e ou NFC-e.');
  const key = String(n['@_Id'] || '').replace(/^NFe/, '');
  const value = String(n.total?.ICMSTot?.vNF);
  if (n.det) {
    const details = Array.isArray(n.det) ? n.det : [n.det];
    if (
      details.length > 990 ||
      details.some(
        (d: any, i: number) =>
          Number(d['@_nItem']) !== i + 1 ||
          !d.prod?.cProd ||
          !/^\d{4}$/.test(d.prod?.CFOP) ||
          !/^([0-9]{8}|00)$/.test(d.prod?.NCM) ||
          !/^\d+\.\d{2}$/.test(d.prod?.vProd),
      )
    )
      throw Error('Confira itens, NCM, CFOP e valores no XML.');
  }
  const outgoing = n.emit?.CNPJ === company;
  if (!outgoing && n.dest?.CNPJ !== company) throw Error('Confira o CNPJ da nota.');
  if (
    !/^\d{44}$/.test(key) ||
    !/^\d{1,13}\.\d{2}$/.test(value) ||
    key.slice(6, 20) !== n.emit.CNPJ ||
    key.slice(20, 22) !== n.ide.mod
  )
    throw Error('Confira chave e total do XML.');
  let sum = 0;
  for (let i = 0; i < 43; i++) sum += Number(key[i]) * (2 + ((42 - i) % 8));
  if (((11 - (sum % 11)) % 11) % 10 !== Number(key[43])) throw Error('Confira o dígito da chave.');
  return {
    key,
    cents: Math.round(Number(value) * 100),
    outgoing,
    model: n.ide.mod,
    issued: String(n.ide.dhEmi || n.ide.dEmi || '').slice(0, 10),
  };
}
