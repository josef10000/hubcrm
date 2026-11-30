export const isAudioFile = (url: string) => {
  return url.match(/\.(mp3|wav|ogg|m4a|webm)($|\?)/i) || url.includes('/audios/');
};

export const isVideoFile = (url: string) => {
  return url.match(/\.(mp4|mov|webm)($|\?)/i) || url.includes('/videos/');
};

export const isImageFile = (url: string) => {
  return url.match(/\.(jpeg|jpg|gif|png|webp|svg)($|\?)/i) || url.includes('/images/');
};

export const getFileNameFromUrl = (url: string) => {
  try {
    const decoded = decodeURIComponent(url);
    const parts = decoded.split('/');
    const lastPart = parts[parts.length - 1];
    return lastPart.replace(/^\d+-/, '');
  } catch (e) {
    return 'Arquivo Anexo';
  }
};

export const getFileExtension = (url: string) => {
  try {
    const filename = getFileNameFromUrl(url);
    const parts = filename.split('.');
    return parts.length > 1 ? parts[parts.length - 1].toUpperCase() : 'ARQUIVO';
  } catch (e) {
    return 'FILE';
  }
};

export const extractFirstUrl = (text: string) => {
  if (!text) return null;
  const urlRegex = /(https?:\/\/[^\s]+)/g;
  const match = text.match(urlRegex);
  return match ? match[0] : null;
};

