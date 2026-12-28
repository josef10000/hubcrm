export function pilotOrigin(value: string) {
  try {
    const url = new URL(value.trim());
    if (
      url.protocol !== 'https:' ||
      url.username ||
      url.password ||
      url.search ||
      url.hash ||
      url.pathname !== '/' ||
      url.port ||
      (!['filmes.hubsymples.com.br','hubsymples-filmes.vercel.app'].includes(url.hostname) &&
        !/^hub-media-pilot\.[a-z0-9-]+\.workers\.dev$/.test(url.hostname))
    )
      return '';
    return url.origin;
  } catch {
    return '';
  }
}
export async function inspectPilot(input: string) {
  const origin = pilotOrigin(input);
  if (!origin)
    throw Error(
      'Use o endereço HTTPS do Worker hub-media-pilot ou de filmes.hubsymples.com.br, sem caminhos ou parâmetros.',
    );
  const response = await fetch(origin + '/hub-media/health', {
    credentials: 'omit',
    redirect: 'error',
    cache: 'no-store',
    referrerPolicy: 'no-referrer',
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok)
    throw Error(
      response.status === 503 ? 'Confira os segredos e o banco do piloto.' : 'Worker indisponível.',
    );
  const data = await response.json();
  if (
    data?.service !== 'hub-media-2' ||
    data.database !== true ||
    typeof data.drive !== 'boolean' ||
    typeof data.tmdb !== 'boolean'
  )
    throw Error('O endereço não respondeu como Hub Media 2.0.');
  return { drive: data.drive as boolean, tmdb: data.tmdb as boolean };
}
