import { uploadToR2 } from '@/lib/r2';

async function optimizeProductImage(file: File): Promise<File> {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) throw new Error('Use uma imagem JPG, PNG ou WebP.');
  if (file.size > 20 * 1024 * 1024) throw new Error('A imagem deve ter até 20 MB antes da compressão.');
  const image = await createImageBitmap(file);
  const scale = Math.min(1, 1800 / Math.max(image.width, image.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(image.width * scale));
  canvas.height = Math.max(1, Math.round(image.height * scale));
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Não foi possível preparar a imagem.');
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  image.close();
  const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob(value => value ? resolve(value) : reject(new Error('Falha ao comprimir a imagem.')), 'image/webp', 0.84));
  return new File([blob], `${file.name.replace(/\.[^.]+$/, '')}.webp`, { type: 'image/webp' });
}

export async function uploadCommerceProductImage(file: File, orgId: string, productId: string) {
  const optimized = await optimizeProductImage(file);
  return uploadToR2(optimized, `ecommerce/${orgId}/products/${productId}`);
}
