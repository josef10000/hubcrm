import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Play, Pause, SkipBack, SkipForward } from 'lucide-react';
import type { Overview } from '@/shared/operations/contracts';
import { executionFor, type Mission } from './model';
import { formatDate, statusLabels } from '../operationsMeta';
import { Modal } from '../components/OperationsElements';

type Frame = { at: number; title: string; detail: string; execution?: string };
function sequence(m: Mission, data: Overview) {
  const frames: Frame[] = m.log.map((l) => ({ at: l.at, title: 'Plano', detail: l.text }));
  const ids = new Set<string>();
  for (const step of m.steps) {
    const task = executionFor(step, data.executions);
    if (task) ids.add(task.id);
    else if (step.executionId) ids.add(step.executionId);
    if (step.acceptedAt)
      frames.push({
        at: step.acceptedAt,
        title: 'Entrega aprovada · ' + step.title,
        detail: step.evidence || 'Aprovação registrada no plano.',
      });
  }
  for (let i = 0; i < 3; i++)
    for (const e of data.executions) {
      if (e.parentExecutionId && ids.has(e.parentExecutionId)) ids.add(e.id);
    }
  for (const e of data.executions.filter((t) => ids.has(t.id))) {
    const agent = data.agents.find((a) => a.id === e.agentId)?.name || e.agentId;
    const add = (at: number, title: string, detail = e.title) =>
      frames.push({ at, title: agent + ' · ' + title, detail, execution: e.id });
    add(e.createdAtMs, e.parentExecutionId ? 'Recebeu uma delegação' : 'Pedido registrado');
    if (e.startedAtMs) add(e.startedAtMs, 'Início da tentativa ' + e.attempt);
    if (e.updatedAtMs > e.createdAtMs && e.status !== 'running') {
      add(
        e.updatedAtMs,
        statusLabels[e.status] || e.status,
        [e.title, e.errorCode, ...e.artifactLinks.map((a) => a.label)].filter(Boolean).join(' · '),
      );
    }
  }
  return frames.sort((a, b) => a.at - b.at);
}

export function MissionReplay({ mission, data }: { mission: Mission; data: Overview }) {
  const [frames, set] = useState<Frame[]>([]);
  const [index, seek] = useState(0);
  const [playing, play] = useState(false);
  const [speed, change] = useState(1);
  const last = frames.length - 1;
  const frame = frames[index];
  useEffect(() => {
    if (!playing) return;
    if (index >= last) {
      play(false);
      return;
    }
    const timer = setTimeout(() => seek(index + 1), 2800 / speed);
    const pause = () => {
      if (document.hidden) play(false);
    };
    document.addEventListener('visibilitychange', pause);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', pause);
    };
  }, [playing, index, last, speed]);
  function move(next: number) {
    play(false);
    seek(next);
  }
  return (
    <>
      <button
        type="button"
        className="ops-text-button flex items-center gap-2"
        disabled={
          !mission.log.length && !mission.steps.some((s) => s.acceptedAt || executionFor(s, data.executions))
        }
        onClick={() => {
          set(sequence(mission, data));
          move(0);
        }}
      >
        <Play size={15} />
        Reproduzir missão
      </button>
      {frame && (
        <Modal
          title="Reprodução da missão"
          onClose={() => {
            move(0);
            set([]);
          }}
        >
          <p className="ops-note">
            {mission.title} · Histórico local e pedidos ainda presentes nas 50 execuções recentes. A reprodução não
            executa ações.
          </p>
          <section className="min-h-32 space-y-2 break-words" aria-live="polite">
            <time className="text-xs text-primary-400">
              {formatDate(frame.at)} · {index + 1} de {frames.length}
            </time>
            <h3>{frame.title}</h3>
            <p className="text-sm">{frame.detail}</p>
            {frame.execution && (
              <Link
                className="ops-text-button"
                to={'/operations?executionId=' + encodeURIComponent(frame.execution)}
              >
                Ver execução →
              </Link>
            )}
          </section>
          <input
            aria-label="Evento da missão"
            type="range"
            min={0}
            max={last}
            value={index}
            onChange={(e) => move(Number(e.target.value))}
          />
          <div className="ops-actions">
            <button disabled={!index} aria-label="Evento anterior" onClick={() => move(index - 1)}>
              <SkipBack size={16} />
            </button>
            <button
              className="ops-text-button inline-flex items-center gap-2"
              disabled={!last}
              onClick={() => {
                if (index === last) seek(0);
                play(!playing);
              }}
            >
              {playing ? <Pause size={16} /> : <Play size={16} />}
              {playing ? 'Pausar' : index === last ? 'Repetir' : 'Reproduzir'}
            </button>
            <button disabled={index === last} aria-label="Próximo evento" onClick={() => move(index + 1)}>
              <SkipForward size={16} />
            </button>
            {[1, 2, 4].map((s) => (
              <button
                className="px-2 aria-pressed:text-primary-400"
                key={s}
                aria-pressed={s === speed}
                onClick={() => change(s)}
              >
                {s}×
              </button>
            ))}
          </div>
          <ol className="max-h-40 space-y-2 overflow-auto text-sm">
            {frames.map((f, i) => (
              <li key={i}>
                <button
                  className="text-left aria-current:text-primary-400"
                  aria-current={i === index}
                  onClick={() => move(i)}
                >
                  {i + 1} · {f.title}
                </button>
              </li>
            ))}
          </ol>
        </Modal>
      )}
    </>
  );
}
