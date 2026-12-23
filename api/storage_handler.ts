import { serviceSecret } from './_operations/resolver181.js';
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { verifyHubOwner } from './_utils/authMiddleware.js';
import { getFirebaseAdmin } from './_utils/firebase.js';

// Singleton para o S3Client para reaproveitamento de conexões e redução de overhead
let s3ClientInstance: S3Client | null = null;

function getS3Client(accountId: string, accessKeyId: string, secretAccessKey: string): S3Client {
  if (!s3ClientInstance) {
    s3ClientInstance = new S3Client({
      region: 'auto',
      endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
      credentials: {
        accessKeyId,
        secretAccessKey,
      },
    });
  }
  return s3ClientInstance;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  // Habilitar CORS
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,PATCH,DELETE,POST,PUT');
  res.setHeader(
    'Access-Control-Allow-Headers',
    'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version'
  );

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  const { action } = req.query;

  try {
    switch (action) {
      case 'upload-url':
        return await handleUploadUrl(req, res);
      default:
        return res.status(400).json({ error: 'Ação de storage inválida ou não especificada' });
    }
  } catch (error: any) {
    console.error('[STORAGE_HANDLER] Critical Error:', error);
    return res.status(500).json({ 
      error: 'Erro interno no processador de armazenamento', 
      details: error.message 
    });
  }
}

async function handleUploadUrl(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Método não permitido. Utilize POST.' });
  }

  const { fileName, fileType, channelId } = req.body;

  if (!fileName || !fileType || !channelId) {
    return res.status(400).json({ error: 'Parâmetros ausentes: fileName, fileType e channelId são obrigatórios.' });
  }

  // 1. Validar e buscar credenciais do Cloudflare R2
  const accountId = process.env.R2_ACCOUNT_ID;
  const [accessKeyId, secretAccessKey] = JSON.parse(await serviceSecret('r2') || '[]') as string[];
  const bucketName = process.env.R2_BUCKET_NAME;
  const publicDomain = process.env.R2_PUBLIC_DOMAIN || 'https://storage.hubsymples.com.br';

  if (!accountId || !accessKeyId || !secretAccessKey || !bucketName) {
    console.error('[STORAGE_HANDLER] Credenciais R2 ausentes no ambiente.');
    return res.status(500).json({ error: 'Serviço de storage temporariamente indisponível (chaves não configuradas)' });
  }

  try {
    // 2. Obter o S3Client apontando para o Cloudflare R2 via Singleton
    const s3 = getS3Client(accountId, accessKeyId, secretAccessKey);

    // 3. Definir uma pasta lógica segura. O Hub Ecommerce usa uma árvore própria
    // no mesmo bucket/CDN do R2, separada por organização e produto.
    const category = fileType.split('/')[0] || 'file';
    const sanitizedName = String(fileName).replace(/[^a-zA-Z0-9.-]/g, '_').slice(-120);
    const safeChannelId = String(channelId).split('/').filter(Boolean).map((segment: string) => segment.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 80)).join('/');
    if (!safeChannelId || safeChannelId.split('/').some((segment: string) => segment === '.' || segment === '..')) {
      return res.status(400).json({ error: 'Pasta de destino inválida.' });
    }
    const vault = safeChannelId.startsWith('vault/');
    if (vault) {
      const uid = await verifyHubOwner(req, res);
      if (!uid) return;
      const segments = safeChannelId.split('/');
      if (segments.length !== 3 || channelId !== safeChannelId || !segments[1] || !segments[2]) {
        return res.status(400).json({ error: 'Destino inválido para o Hub Vault.' });
      }
      if (uid !== segments[1]) {
        const profile = await getFirebaseAdmin().firestore().collection('profiles').doc(uid).get();
        if (profile.data()?.orgId !== segments[1]) return res.status(403).json({ error: 'Organização inválida.' });
      }
    }
    if (safeChannelId.startsWith('ecommerce/') && !String(fileType).startsWith('image/')) {
      return res.status(415).json({ error: 'O Hub Ecommerce aceita somente imagens neste destino.' });
    }
    if (safeChannelId.startsWith('ecommerce/')) {
      const token = /^Bearer (\S+)$/i.exec(String(req.headers.authorization || ''))?.[1];
      if (!token) return res.status(401).json({ error: 'Entre no Hub Central para enviar imagens.' });
      const admin = getFirebaseAdmin();
      const decoded = await admin.auth().verifyIdToken(token, true);
      const segments = safeChannelId.split('/');
      if (segments.length !== 4 || segments[0] !== 'ecommerce' || segments[2] !== 'products') {
        return res.status(400).json({ error: 'Pasta de imagem inválida para o Hub Commerce.' });
      }
      const profile = (await admin.firestore().collection('profiles').doc(decoded.uid).get()).data();
      const isOwner = decoded.email === 'jfs102019@hotmail.com' && decoded.email_verified === true;
      if (!isOwner && profile?.orgId !== segments[1]) return res.status(403).json({ error: 'Organização sem permissão para esta pasta.' });
      const roleId = typeof profile?.roleId === 'string' ? profile.roleId : '';
      const roleSnapshot = !isOwner && roleId ? await admin.firestore().collection('organizations').doc(segments[1]).collection('roles').doc(roleId).get() : null;
      const permissions = Array.isArray(profile?.permissions) ? profile.permissions : [];
      const rolePermissions = roleSnapshot?.exists && Array.isArray(roleSnapshot.data()?.permissions) ? roleSnapshot.data()?.permissions : [];
      const isLegacyClient = Boolean(profile?.clientId) || /client[_ ]admin/i.test(String(profile?.role || '')) || /client[_ ]admin/i.test(String(profile?.roleId || ''));
      if (!isOwner && (isLegacyClient || (![...permissions, ...rolePermissions].includes('MANAGE_SETTINGS')))) {
        return res.status(403).json({ error: 'Apenas a gestão da organização pode enviar imagens do catálogo.' });
      }
    }
    const fileKey = vault
      ? `${safeChannelId}/${crypto.randomUUID()}-${sanitizedName}`
      : safeChannelId.startsWith('ecommerce/')
      ? `${safeChannelId}/images/${Date.now()}-${sanitizedName}`
      : `chat/channels/${safeChannelId}/${category}s/${Date.now()}-${sanitizedName}`;

    // 4. Criar o comando do S3
    const command = new PutObjectCommand({
      Bucket: bucketName,
      Key: fileKey,
      ContentType: fileType,
    });

    // 5. Gerar a URL Assinada (válida por 10 minutos)
    const presignedUrl = await getSignedUrl(s3, command, { expiresIn: 600 });
    
    // Garantir que a URL de acesso público não tenha barra extra
    const baseDomain = publicDomain.endsWith('/') ? publicDomain.slice(0, -1) : publicDomain;
    const publicAccessUrl = `${baseDomain}/${fileKey}`;

    return res.status(200).json({
      presignedUrl,
      publicAccessUrl,
      fileKey,
    });
  } catch (err: any) {
    console.error('[STORAGE_HANDLER] Falha ao gerar Presigned URL:', err);
    return res.status(500).json({ error: 'Erro ao assinar upload do arquivo', details: err.message });
  }
}
