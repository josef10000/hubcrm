import { useEffect, useRef, useState } from 'react';
import { HubSelect } from '@/shared/components/HubSelect';
import { useHubPrivacy } from '@/shared/hooks/useHubPrivacy';

export function AgentVoiceControls({ scope, reply }: { scope: string; reply: string }) {
  const privacy = useHubPrivacy();
  const engine = typeof window !== 'undefined' ? window.speechSynthesis : undefined;
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [selected, select] = useState(() => {
    try {
      return localStorage.getItem(scope) || '';
    } catch {
      return '';
    }
  });
  const current = useRef<SpeechSynthesisUtterance | null>(null);
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!engine) return;
    const refresh = () =>
      setVoices(engine.getVoices().filter((voice) => voice.localService && /^pt(?:-|$)/i.test(voice.lang)));
    refresh();
    engine.addEventListener('voiceschanged', refresh);
    return () => engine.removeEventListener('voiceschanged', refresh);
  }, [engine]);
  useEffect(() => {
    setPlaying(false);
    return () => {
      if (current.current) {
        current.current = null;
        engine?.cancel();
      }
    };
  }, [engine, privacy, reply]);
  const voice = voices.find((v) => v.voiceURI === selected) ?? voices.find((v) => v.lang === 'pt-BR') ?? voices[0];
  function read(text: string) {
    if (!engine || privacy || !voice || !text) return;
    setFailed(false);
    if (current.current) {
      current.current = null;
      engine.cancel();
      setPlaying(false);
      return;
    }
    const utterance = new SpeechSynthesisUtterance(text.slice(0, 4000));
    utterance.voice = voice;
    utterance.lang = voice.lang;
    const end = (error = false) => {
      if (current.current !== utterance) return;
      current.current = null;
      setPlaying(false);
      setFailed(error);
    };
    utterance.onend = () => end();
    utterance.onerror = () => end(true);
    current.current = utterance;
    setPlaying(true);
    engine.speak(utterance);
  }
  if (privacy) return <small>Leitura desativada no modo privacidade.</small>;
  if (!voice) return <small>Nenhuma voz local em português disponível neste navegador.</small>;
  return (
    <div className="flex flex-wrap items-center gap-2">
      <HubSelect
        aria-label="Voz local do agente"
        value={voice.voiceURI}
        onChange={(event) => {
          const id = event.target.value;
          select(id);
          try {
            localStorage.setItem(scope, id);
          } catch {
            /* Session only. */
          }
        }}
      >
        {voices.map((v) => (
          <option key={v.voiceURI} value={v.voiceURI}>
            {v.name}
          </option>
        ))}
      </HubSelect>
      {playing ? (
        <button type="button" className="min-h-8 text-primary-400" onClick={() => read('parar')}>
          Parar leitura
        </button>
      ) : (
        <>
          <button
            type="button"
            className="min-h-8 text-primary-400"
            onClick={() => read('Olá, estou pronto para ajudar.')}
          >
            Testar voz
          </button>
          {reply && (
            <button type="button" className="min-h-8 text-primary-400" onClick={() => read(reply)}>
              Ouvir última resposta
            </button>
          )}
        </>
      )}
      {failed && <span role="alert">Não foi possível iniciar a leitura.</span>}
    </div>
  );
}
