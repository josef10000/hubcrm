// Preview-only. No agent tool, persistence, network access or automatic execution.
export function mediaProposal(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const { version, action, minutes, query } = value;
  if (
    Object.keys(value).some((k) => !['version', 'action', 'query', 'minutes'].includes(k)) ||
    version !== 1 ||
    !['play_music', 'resume_video', 'recommend', 'storage', 'duplicates', 'playlist'].includes(action) ||
    (query !== undefined &&
      (typeof query !== 'string' ||
        !query.trim() ||
        query.length > 180 ||
        /[:/\\@]|\p{Cc}|\b(?:senha|token|bearer|password|credencial)\b|hubrt_|cfut_|sk-/iu.test(query))) ||
    (minutes !== undefined &&
      (action !== 'recommend' || !Number.isInteger(minutes) || minutes < 1 || minutes > 600))
  )
    return null;
  return {
    reviewRequired: true,
    intent: { version, action, ...(minutes ? { minutes } : {}), ...(query ? { query } : {}) },
  };
}

export function normalizeMediaResult(execution, text) {
  if (execution.source !== 'hub' || execution.parentExecutionId || !execution.title?.startsWith('[Hub Media]'))
    return text;
  try {
    const proposal = mediaProposal(JSON.parse(text));
    if (proposal) return JSON.stringify(proposal);
  } catch {
    /* Preserve ordinary text for manual review. */
  }
  return text;
}
