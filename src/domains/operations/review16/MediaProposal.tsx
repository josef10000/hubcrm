import { Link } from 'react-router-dom';
import { useHubPrivacy } from '@/shared/hooks/useHubPrivacy';
import { validMediaIntent, type MediaIntent } from '@/shared/mediaIntent';
import type { Execution } from '@/shared/operations/contracts';

const actions = {
  play_music: ['Ouvir música', 'music'],
  playlist: ['Revisar playlist', 'music'],
  resume_video: ['Continuar assistindo', 'cinema'],
  recommend: ['Escolher título', 'cinema'],
  storage: ['Ver armazenamento', 'files'],
  duplicates: ['Revisar duplicatas', 'files'],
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
        A proposta abre apenas a seção. Escolha o item e confirme qualquer ação no Hub Media.
      </p>
      <Link className="text-primary-400 hover:underline" to={'/media/' + slug}>
        Abrir {slug === 'music' ? 'Hub Music' : slug === 'cinema' ? 'Hub Cinema' : 'Central de arquivos'} →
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
