import { z } from 'zod';
const address = z.string().email();
export const normalize = (value: string) => value.trim().replace(/@[^@]+$/, (s) => s.toLowerCase());
export function valid(value: string) {
  const [name, host] = value.split('@');
  return (
    value.length <= 254 &&
    name.length <= 64 &&
    address.safeParse(value).success &&
    /^[^\s@,;<>"]+@(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/i.test(value) &&
    !name.includes('..') &&
    !name.startsWith('.') &&
    !name.endsWith('.') &&
    !['mailinator.com', 'yopmail.com', 'guerrillamail.com'].includes(host.toLowerCase())
  );
}
export function csv(rows: string[][]) {
  return (
    '\ufeff' +
    rows
      .map((r) =>
        r.map((v) => '"' + (/^[\s]*[+=@-]/.test(v) ? "'" : '') + v.replaceAll('"', '""') + '"').join(';'),
      )
      .join('\r\n')
  );
}
export function parse(raw: string, existing: string[]) {
  const text = raw.replace(/^\ufeff/, '').replace(/\r\n?/g, '\n');
  const sep = text.split('\n', 1)[0].includes(';') ? ';' : ',';
  const data: string[][] = [];
  let row: string[] = [],
    field = '',
    quoted = false;
  for (let i = 0; i <= text.length; i++) {
    const c = text[i] ?? '\n';
    if (c === '"') {
      if (quoted && text[i + 1] === '"') {
        field += '"';
        i++;
      } else quoted = !quoted;
    } else if (!quoted && (c === sep || c === '\n')) {
      row.push(field.trim());
      field = '';
      if (c === '\n') {
        if (row.some(Boolean)) data.push(row);
        row = [];
      }
    } else field += c;
  }
  if (quoted) throw Error('Aspas sem fechamento.');
  const header = (data.shift() || []).map((s) => s.toLowerCase().replace('e-mail', 'email'));
  if (!header.includes('email') || !data.length)
    throw Error('Inclua o cabeçalho email e pelo menos uma linha de dados.');
  const seen = new Set(existing.map((e) => normalize(e).toLowerCase()));
  return data.map((r, i) => {
    const email = normalize(r[header.indexOf('email')] || '');
    const name = r[header.indexOf('nome')] || r[header.indexOf('name')] || '';
    const reason =
      r.length !== header.length
        ? 'Colunas incompatíveis'
        : !valid(email)
          ? 'Endereço inválido ou descartável'
          : seen.has(email.toLowerCase())
            ? 'Duplicado'
            : name.length > 120
              ? 'Nome extenso'
              : '';
    if (!reason) seen.add(email.toLowerCase());
    return { email, name, reason, line: i + 2 };
  });
}
