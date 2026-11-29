import type { VercelRequest, VercelResponse } from '@vercel/node';
import { verifyAuth } from './_utils/authMiddleware.js';
import { fetchPreviewHtml, parsePreviewUrl } from './_utils/linkPreview.js';

function readMetadata(html: string) {
  const properties = new Map<string, string>();
  for (const [metaTag] of html.matchAll(/<meta\b[^>]{0,2500}>/gi)) {
    const attributes = new Map<string, string>();
    for (const [, key, quote, value] of metaTag.matchAll(/\b(property|name|content)\s*=\s*(["'])(.*?)\2/gi)) {
      if (quote && key && value) attributes.set(key.toLowerCase(), value.trim());
    }
    const key = attributes.get('property') || attributes.get('name');
    const value = attributes.get('content');
    if (key && value && !properties.has(key.toLowerCase())) properties.set(key.toLowerCase(), value);
  }

  return {
    title: properties.get('og:title') || properties.get('twitter:title') || html.match(/<title\b[^>]*>([^<]*)<\/title>/i)?.[1]?.trim(),
    description: properties.get('og:description') || properties.get('twitter:description') || properties.get('description'),
    image: properties.get('og:image') || properties.get('twitter:image'),
  };
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Método não permitido' });
  if (req.query.action !== 'preview') return res.status(400).json({ error: 'Ação de chat inválida ou não especificada' });
  if (!await verifyAuth(req, res)) return;

  const url = parsePreviewUrl(req.body?.url);
  if (!url) return res.status(400).json({ error: 'Informe um link HTTP ou HTTPS válido.' });

  const fallback = {
    title: url.hostname,
    description: 'Clique para acessar o endereço externo.',
    image: '',
    url: url.href,
  };
  try {
    const page = await fetchPreviewHtml(url);
    const metadata = readMetadata(page.html);
    const image = parsePreviewUrl(metadata.image, page.url);
    return res.status(200).json({
      ...fallback,
      title: metadata.title?.slice(0, 160) || fallback.title,
      description: metadata.description?.slice(0, 320) || fallback.description,
      image: image?.protocol === 'https:' ? image.href : fallback.image,
    });
  } catch {
    return res.status(200).json(fallback);
  }
}
