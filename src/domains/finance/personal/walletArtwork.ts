/** Local, optimized copies of issuer images. No remote request is made when the wallet opens. */
const localArtwork: Readonly<Record<string, string>> = {
  "https://central-imagens.bancointer.com.br/images-without-small-versions/cartao-platinum-3d/image.webp": "/images/wallet/inter-platinum.webp",
  "https://central-imagens.bancointer.com.br/images-without-small-versions/cartao-win/image.png": "/images/wallet/inter-win.webp",
  "https://web.xpi.com.br/whitelabel/wp-content/uploads/sites/23/2026/07/cartao-de-credito-one.png": "/images/wallet/xp-one.webp",
  "https://web.xpi.com.br/whitelabel/wp-content/uploads/sites/23/2026/07/cartao-de-credito-legacy.png": "/images/wallet/xp-legacy.webp",
  "https://www.itau.com.br/media/dam/m/66cc910e9fe0c96e/original/592x345-pa-gina-black_1.png": "/images/wallet/itau-uniclass-black.webp",
  "https://www.datocms-assets.com/120597/1793314791-cartao_ultravioleta_2-4.webp?auto=format&crop=focalpoint&dpr=1&fit=crop&q=60&w=2000": "/images/wallet/nubank-ultravioleta.webp",

  'https://central-imagens.bancointer.com.br/images-without-small-versions/cartao-one-3d/image.webp': '/images/wallet/inter-one.webp',
  'https://central-imagens.bancointer.com.br/images-without-small-versions/cartao-prime-cartoes/image.webp': '/images/wallet/inter-prime.webp',
  'https://web.xpi.com.br/whitelabel/wp-content/uploads/sites/23/2026/07/cartao-de-credito-infinite.png': '/images/wallet/xp-infinite.webp',
};

export function walletArtwork(source: string | undefined): string | undefined {
  return source ? localArtwork[source] : undefined;
}
