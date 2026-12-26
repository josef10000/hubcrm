export const types = ['Título', 'Texto', 'Botão', 'Imagem', 'Produto', 'Colunas', 'Divisor', 'Espaço'] as const;
export type Block = { type: (typeof types)[number]; text: string; url: string; bold?: boolean };
export const block = (type: Block['type'], text = '', url = ''): Block => ({ type, text, url });
export type Product = {
  name: string;
  price: number;
  productConfig?: { externalCheckoutUrl?: string; salesPageUrl?: string };
  logoUrl?: string;
};
export type Mail = {
  name: string;
  subject: string;
  sender: string;
  reply: string;
  preheader: string;
  objective: string;
  author: string;
  source: string;
  edition: string;
  newsletter: boolean;
  productId: string;
  audienceId: string;
  scheduled: string;
  color: string;
  blocks: Block[];
  frequency: string;
  utm: string;
};
export function draft(newsletter = false): Mail {
  return {
    name: '',
    subject: '',
    sender: '',
    reply: '',
    preheader: '',
    objective: '',
    author: '',
    source: '',
    edition: '',
    newsletter,
    productId: '',
    audienceId: '',
    scheduled: '',
    color: '#155e75',
    blocks: [block('Título', 'Olá, {{contact.first_name}}!'), block('Texto')],
    frequency: '',
    utm: '',
  };
}
export function safe(url: string) {
  try {
    const u = new URL(url);
    return u.protocol === 'https:' && !u.username && !u.password ? u.href : '';
  } catch {
    return '';
  }
}
export const checkout = (p?: Product) =>
  safe(p?.productConfig?.externalCheckoutUrl || p?.productConfig?.salesPageUrl || '');
const esc = (s: string) =>
  s
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
export function variables(text: string, brand: string, p?: Product, person = '') {
  const dict: Record<string, string> = {
    'brand.name': brand,
    'contact.first_name': person || 'visitante',
    'product.name': p?.name || 'nosso produto',
    'product.price':
      p && Number.isFinite(p.price)
        ? p.price.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
        : 'consulte o preço',
  };
  return text.replace(/\{\{([\w.]+)\}\}/g, (_, k) => (Object.hasOwn(dict, k) ? dict[k] : ''));
}
export function checks(m: Mail, p?: Product) {
  const email = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const blocks = m.blocks;
  return [
    [!!m.name.trim() && !!m.subject.trim() && !/[\r\n]/.test(m.subject), 'Nome e assunto'],
    [email.test(m.sender) && (!m.reply || email.test(m.reply)), 'Remetente e resposta'],
    [!!m.audienceId, 'Lista ou segmento'],
    [
      blocks.some((b) => b.text.trim()) &&
        blocks.every((b) => ['Espaço', 'Divisor', 'Produto'].includes(b.type) || b.text.trim()),
      'Blocos preenchidos',
    ],
    [blocks.every((b) => !['Botão', 'Imagem'].includes(b.type) || safe(b.url)), 'URLs HTTPS válidas'],
    [
      (!m.productId && !blocks.some((b) => b.type === 'Produto' || b.text.includes('{{product.'))) ||
        (!!p && Number.isFinite(p.price) && !!checkout(p)),
      'Produto e página comercial',
    ],
    [!m.newsletter || !!(m.edition.trim() && m.author.trim()), 'Autoria e edição'],
    [!m.scheduled || Date.parse(m.scheduled) > Date.now(), 'Planejamento futuro'],
  ] as const;
}
// No arbitrary HTML. Preview uses a sandboxed iframe, no navigation or remote resources.
export function render(m: Mail, brand: string, p?: Product, preview = false, person = '') {
  const color = /^#[\da-f]{6}$/i.test(m.color) ? m.color : '#155e75';
  const t = (s: string) => esc(variables(s, brand, p, person)).replaceAll('\n', '<br>');
  function anchor(url: string, label: string) {
    const link = safe(url);
    if (!link) return label;
    const u = new URL(link);
    if (m.utm) {
      u.searchParams.set('utm_source', 'newsletter');
      u.searchParams.set('utm_medium', 'email');
      u.searchParams.set('utm_campaign', m.utm);
    }
    return (
      '<a style="display:inline-block;background:' +
      color +
      ';color:white;padding:12px 20px;border-radius:8px;text-decoration:none"' +
      (preview ? '' : ' href="' + esc(u.href) + '"') +
      '>' +
      label +
      '</a>'
    );
  }
  const body = m.blocks
    .map((b) => {
      const text = t(b.text);
      switch (b.type) {
        case 'Título':
          return '<h2 style="color:' + color + '">' + text + '</h2>';
        case 'Texto':
          return '<p>' + (b.bold ? '<strong>' + text + '</strong>' : text) + '</p>';
        case 'Botão':
          return '<p>' + anchor(b.url, text) + '</p>';
        case 'Imagem':
          return safe(b.url)
            ? '<img alt="' + esc(b.text) + '" src="' + esc(safe(b.url)) + '" style="max-width:100%">'
            : '';
        case 'Produto':
          return p
            ? '<p><b>' +
                t('{{product.name}} · {{product.price}}') +
                '</b></p>' +
                anchor(checkout(p), text || 'Conhecer produto')
            : '';
        case 'Divisor':
          return '<hr>';
        case 'Espaço':
          return '<div style="height:24px"></div>';
        case 'Colunas':
          return (
            '<table role="presentation" width="100%"><tr>' +
            b.text
              .split('|')
              .slice(0, 2)
              .map((v) => '<td width="50%">' + t(v) + '</td>')
              .join('') +
            '</tr></table>'
          );
      }
    })
    .join('');
  return (
    '<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
    (preview
      ? '<meta http-equiv="Content-Security-Policy" content="default-src \'none\';style-src \'unsafe-inline\';img-src https:">'
      : '') +
    '</head><body style="margin:auto;max-width:600px;padding:24px;font:16px/1.6 Arial;color:#123;overflow-wrap:anywhere;background:white"><div style="display:none">' +
    t(m.preheader) +
    '</div><strong>' +
    esc(brand) +
    '</strong>' +
    body +
    '<hr><small>' +
    (preview
      ? 'Preferências · Cancelar inscrição'
      : '<a href="{{preferences_url}}">Preferências</a> · <a href="{{unsubscribe_url}}">Cancelar inscrição</a>') +
    '</small></body></html>'
  );
}
export function split(ids: string[], control: number, random = Math.random) {
  const pool = [...new Set(ids)].sort();
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  const c = Math.floor((pool.length * control) / 100),
    k = c + Math.ceil((pool.length - c) / 2);
  return { holdout: pool.slice(0, c), a: pool.slice(c, k), b: pool.slice(k) };
}
