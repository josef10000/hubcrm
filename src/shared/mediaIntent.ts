export const actions = [
  'play_music',
  'resume_video',
  'recommend',
  'storage',
  'duplicates',
  'playlist',
] as const;
export type MediaIntent = { version: 1; action: (typeof actions)[number]; query?: string; minutes?: number };
export function validMediaIntent(value: unknown): value is MediaIntent {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const v = value as Record<string, unknown>;
  return (
    Object.keys(v).every((k) => ['version', 'action', 'query', 'minutes'].includes(k)) &&
    v.version === 1 &&
    actions.some((action) => action === v.action) &&
    (v.query === undefined ||
      (typeof v.query === 'string' &&
        v.query.trim().length > 0 &&
        v.query.length <= 180 &&
        !/[:/\\@]|\p{Cc}|\b(?:senha|token|bearer|password|credencial)\b|hubrt_|cfut_|sk-/iu.test(v.query))) &&
    (v.minutes === undefined ||
      (v.action === 'recommend' &&
        typeof v.minutes === 'number' &&
        Number.isInteger(v.minutes) &&
        v.minutes >= 1 &&
        v.minutes <= 600))
  );
}
export function parseMediaIntent(raw: string): MediaIntent | null {
  const text = raw
    .trim()
    .replace(/^da\s*vinci[,! ]+\s*/i, '')
    .trim();
  if (text.length > 180 || !text) return null;
  const s = text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
  if (
    /\b(apague|apagar|delete|exclua|excluir|remova|remover|publique|publicar|execute|transfira|enviar|envie)\b/.test(
      s,
    )
  )
    return null;
  const action = /\b(duplicad[ao]s?|repetid[ao]s?|duplicatas?)\b/.test(s)
    ? 'duplicates'
    : /\b(espaco|armazenamento|disco)\b/.test(s)
      ? 'storage'
      : /\b(continue|continuar|retome|retomar|onde parei)\b/.test(s)
        ? 'resume_video'
        : /\b(playlist|lista de reproducao)\b/.test(s)
          ? 'playlist'
          : /\b(filmes?|series?|recomende|recomendar|sugira|assistir|comedia|documentario|anime)\b/.test(s)
            ? 'recommend'
            : /\b(ouvir|toque|tocar|musicas?|reproduza|cancao|album)\b/.test(s)
              ? 'play_music'
              : null;
  if (!action) return null;
  const hours = s.match(/\b(\d+|uma|duas)\s*(?:h|horas?)\b/),
    minutes = s.match(/\b(\d+)\s*(?:min|minutos?)\b/);
  const duration =
    60 * (hours ? (hours[1] === 'uma' ? 1 : hours[1] === 'duas' ? 2 : +hours[1]) : 0) +
    (minutes ? +minutes[1] : 0);
  const result: MediaIntent = {
    version: 1,
    action,
    query: text,
    ...(action === 'recommend' && (minutes || hours) ? { minutes: duration } : {}),
  };
  return validMediaIntent(result) ? result : null;
}
