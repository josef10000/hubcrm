import { Link } from 'react-router-dom';
import { useHubPrivacy } from '@/shared/hooks/useHubPrivacy';
import { validMediaIntent, type MediaIntent } from '@/shared/mediaIntent';
import type { Execution } from '@/shared/operations/contracts';

const actions = {
  download_movie: ['Revisar aquisição de filme', 'processing'],
  play_music: ['Consultar música', 'library'],
  playlist: ['Revisar playlist', 'library'],
  resume_video: ['Consultar vídeo', 'library'],
  recommend: ['Consultar título', 'library'],
  storage: ['Ver armazenamento', 'storage'],
  duplicates: ['Revisar duplicatas', 'library'],
} as const;
export function Preview({ intent }: { intent: MediaIntent }) {
  const [title, slug] = actions[intent.action];
  return (
    <div className="ops-callout space-y-2">
      <h4>
        {title}
        {intent.minutes ? ' · ' + intent.minutes + ' min' : ''}
      </h4>
      <p className="break-words">{intent.query}</p>
      <p className="ops-note">
        {intent.action === 'download_movie'
          ? 'Confira o título, o ano e a fonte antes de confirmar o download no Hub Media.'
          : 'Consulte os dados no painel administrativo do Hub Media.'}
      </p>
      <Link
        className="text-primary-400 hover:underline"
        to={'/media/' + slug}
        state={intent.action === 'download_movie' ? { movieTitle: intent.query } : undefined}
      >
        Abrir {slug === 'processing' ? 'Processamento' : slug === 'storage' ? 'Armazenamento' : 'Acervo'} →
      </Link>
    </div>
  );
}
export function MediaProposal({ execution: e }: { execution: Execution }) {
  const masked = useHubPrivacy();
  if (
    masked ||
    !e.resultText ||
    e.source !== 'hub' ||
    e.parentExecutionId ||
    e.status !== 'completed' ||
    !e.title.startsWith('[Hub Media]')
  )
    return null;
  try {
    const proposal = JSON.parse(e.resultText);
    return proposal?.reviewRequired === true && validMediaIntent(proposal.intent) ? (
      <Preview intent={proposal.intent} />
    ) : null;
  } catch {
    return null;
  }
}
