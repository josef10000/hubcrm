import React, { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { Play, Volume2, Download, FileText } from 'lucide-react';
export const AudioPlayer = ({ 
  url, 
  isMine, 
  messageId,
  transcription 
}: { 
  url: string; 
  isMine: boolean; 
  messageId: string; 
  transcription?: string;
}) => {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [showTranscription, setShowTranscription] = useState(false);
  const [copied, setCopied] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(() => {
    const match = url.match(/_duration_(\d+)\./);
    return match ? parseInt(match[1], 10) : 0;
  });
  const [playbackRate, setPlaybackRate] = useState(1);
  const [progress, setProgress] = useState(0);

  // Array fixo de alturas estéticas simétricas para simular a Waveform
  const waveHeights = [
    12, 16, 20, 26, 32, 28, 22, 16, 12, 18, 24, 30, 36, 40, 
    36, 30, 24, 18, 12, 16, 22, 28, 32, 26, 20, 16, 12, 8
  ];

  useEffect(() => {
    const audio = new Audio(url);
    audioRef.current = audio;

    const onTimeUpdate = () => {
      setCurrentTime(audio.currentTime);
      const activeDuration = (audio.duration && isFinite(audio.duration)) ? audio.duration : duration;
      if (activeDuration) {
        setProgress((audio.currentTime / activeDuration) * 100);
      }
    };

    const onLoadedMetadata = () => {
      if (audio.duration === Infinity) {
        audio.currentTime = 1e9;
        const onTimeUpdateForDuration = () => {
          if (audio.duration && isFinite(audio.duration)) {
            setDuration(audio.duration);
          }
          audio.currentTime = 0;
          audio.removeEventListener('timeupdate', onTimeUpdateForDuration);
        };
        audio.addEventListener('timeupdate', onTimeUpdateForDuration);
      } else if (audio.duration && isFinite(audio.duration)) {
        setDuration(audio.duration);
      }
    };

    const onEnded = () => {
      setIsPlaying(false);
      setProgress(0);
      setCurrentTime(0);
    };

    audio.addEventListener('timeupdate', onTimeUpdate);
    audio.addEventListener('loadedmetadata', onLoadedMetadata);
    audio.addEventListener('ended', onEnded);

    if (audio.readyState >= 1) {
      if (audio.duration === Infinity) {
        audio.currentTime = 1e9;
        const onTimeUpdateForDuration = () => {
          if (audio.duration && isFinite(audio.duration)) {
            setDuration(audio.duration);
          }
          audio.currentTime = 0;
          audio.removeEventListener('timeupdate', onTimeUpdateForDuration);
        };
        audio.addEventListener('timeupdate', onTimeUpdateForDuration);
      } else if (audio.duration && isFinite(audio.duration)) {
        setDuration(audio.duration);
      }
    }

    return () => {
      audio.pause();
      audio.removeEventListener('timeupdate', onTimeUpdate);
      audio.removeEventListener('loadedmetadata', onLoadedMetadata);
      audio.removeEventListener('ended', onEnded);
      audioRef.current = null;
    };
  }, [url, duration]);

  const togglePlay = () => {
    if (!audioRef.current) return;
    if (isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
    } else {
      audioRef.current.play().then(() => {
        setIsPlaying(true);
      }).catch(err => {
        console.error("Erro ao tocar áudio:", err);
      });
    }
  };

  const handlePlaybackRateChange = () => {
    if (!audioRef.current) return;
    let nextRate = 1;
    if (playbackRate === 1) nextRate = 1.5;
    else if (playbackRate === 1.5) nextRate = 2;
    else nextRate = 1;

    setPlaybackRate(nextRate);
    audioRef.current.playbackRate = nextRate;
  };

  const handleWaveformClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!audioRef.current || !duration) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const width = rect.width;
    const clickPercent = Math.min(Math.max(0, clickX / width), 1);
    
    audioRef.current.currentTime = clickPercent * duration;
    setCurrentTime(clickPercent * duration);
    setProgress(clickPercent * 100);
  };

  const formatTime = (time: number) => {
    if (isNaN(time) || !isFinite(time)) return "--:--";
    const mins = Math.floor(time / 60);
    const secs = Math.floor(time % 60);
    return `${mins < 10 ? '0' : ''}${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  const bubbleBg = isMine 
    ? 'bg-zinc-900/95 dark:bg-zinc-950/75 border border-white/10 shadow-xl shadow-zinc-950/20 backdrop-blur-xl hover:border-white/15 transition-all duration-300' 
    : 'bg-gradient-to-r from-primary-500/10 via-primary-500/5 to-primary-500/2 dark:from-primary-500/5 dark:via-primary-500/2 dark:to-primary-500/1 border border-primary-500/15 shadow-md shadow-primary-500/5 backdrop-blur-xl hover:border-primary-500/25 transition-all duration-300';

  const textColor = isMine ? 'text-white' : 'text-gray-800 dark:text-gray-100';
  const subTextColor = isMine ? 'text-white/60' : 'text-gray-500 dark:text-gray-400';
  
  const playButtonBg = isMine 
    ? 'bg-gradient-to-tr from-white to-zinc-150 text-zinc-950 hover:scale-[1.06] hover:shadow-md hover:shadow-white/10 active:scale-95 transition-all duration-200' 
    : 'bg-gradient-to-tr from-primary-500 to-primary-600 text-white hover:scale-[1.06] hover:shadow-lg hover:shadow-primary-500/25 active:scale-95 transition-all duration-200 shadow-md';

  return (
    <div className={`p-4 rounded-[2rem] ${bubbleBg} max-w-sm w-full flex flex-col gap-3 shadow-lg animate-in fade-in duration-300 relative z-30`}>
      <div className="flex items-center gap-3">
        <button 
          onClick={togglePlay}
          className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 shadow-sm ${playButtonBg}`}
        >
          {isPlaying ? (
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-4.5 h-4.5">
              <path fillRule="evenodd" d="M6.75 5.25a.75.75 0 0 1 .75-.75H9a.75.75 0 0 1 .75.75v13.5a.75.75 0 0 1-.75.75H7.5a.75.75 0 0 1-.75-.75V5.25Zm7.5 0A.75.75 0 0 1 15 4.5h1.5a.75.75 0 0 1 .75.75v13.5a.75.75 0 0 1-.75.75H15a.75.75 0 0 1-.75-.75V5.25Z" clipRule="evenodd" />
            </svg>
          ) : (
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-4.5 h-4.5 ml-0.5 animate-pulse">
              <path fillRule="evenodd" d="M4.5 5.653c0-1.427 1.529-2.33 2.779-1.643l11.54 6.347c1.295.712 1.295 2.573 0 3.286L7.28 19.99c-1.25.687-2.779-.217-2.779-1.643V5.653Z" clipRule="evenodd" />
            </svg>
          )}
        </button>

        <div className="flex-1 min-w-0">
          <p className={`text-xs font-black truncate leading-none mb-1.5 tracking-tight ${textColor}`}>
            Mensagem de voz
          </p>
          <div className="flex items-center gap-1.5 leading-none">
            <span className={`text-[9px] font-black uppercase tracking-widest ${subTextColor}`}>
              🎙️ {formatTime(currentTime)} / {formatTime(duration)}
            </span>
          </div>
        </div>

        <button
          onClick={handlePlaybackRateChange}
          className={`h-6 px-2.5 text-[10px] font-black tracking-wider uppercase rounded-full shrink-0 border transition-all duration-200 active:scale-95 flex items-center justify-center ${
            playbackRate !== 1 
              ? isMine ? 'bg-white text-zinc-950 border-white shadow-md' : 'bg-gradient-to-r from-primary-500 to-primary-600 text-white border-transparent shadow-md'
              : isMine ? 'bg-transparent text-white/70 border-white/20 hover:bg-white/10' : 'bg-transparent text-gray-500 dark:text-gray-400 hover:text-primary-500 border-gray-200 dark:border-white/10 hover:border-primary-500/30'
          }`}
        >
          {playbackRate}x
        </button>
      </div>

      <div 
        onClick={handleWaveformClick}
        className="h-10 w-full flex items-center justify-between gap-[3px] px-1 cursor-pointer select-none rounded-2xl hover:bg-black/5 dark:hover:bg-white/5 transition-colors group/wave"
      >
        {waveHeights.map((ht, idx) => {
          const barPercent = (idx / waveHeights.length) * 100;
          const isActive = progress >= barPercent;

          return (
            <div 
              key={idx}
              className="w-1.5 rounded-full transition-all duration-150 hover:scale-y-110"
              style={{ 
                height: `${ht}px`,
                backgroundColor: isActive 
                  ? (isMine ? '#ffffff' : 'var(--primary-500)') 
                  : (isMine ? 'rgba(255,255,255,0.18)' : 'rgba(156,163,175,0.25)'),
                opacity: isActive ? 1 : 0.7
              }}
            />
          );
        })}
      </div>

      <div className="flex items-center justify-end px-1.5 mt-1 leading-none select-none">
        <a 
          href={url} 
          download 
          target="_blank" 
          rel="noreferrer"
          className={`text-[9px] font-black uppercase tracking-widest flex items-center gap-1.5 hover:underline transition-all ${subTextColor}`}
          title="Baixar arquivo de áudio"
        >
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" className="w-3 h-3">
            <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5M16.5 12 12 16.5m0 0L7.5 12m4.5 4.5V3" />
          </svg>
          Salvar
        </a>
      </div>

      {transcription && (
        <div className="mt-2 border-t border-white/10 dark:border-white/5 pt-2">
          <button
            onClick={() => setShowTranscription(!showTranscription)}
            className={`w-full flex items-center justify-between text-[11px] font-black uppercase tracking-wider py-1 px-2 rounded-lg transition-all ${
              isMine
                ? 'text-white/80 hover:text-white hover:bg-white/10'
                : 'text-primary-600 dark:text-primary-400 hover:bg-primary-500/10'
            }`}
          >
            <span className="flex items-center gap-1.5">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="2.5" stroke="currentColor" className="w-3.5 h-3.5">
                <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 0 0-9-9Z" />
              </svg>
              {showTranscription ? 'Ocultar Transcrição' : '📝 Ver Transcrição'}
            </span>
            <svg
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth="2.5"
              stroke="currentColor"
              className={`w-3.5 h-3.5 transition-transform duration-200 ${showTranscription ? 'rotate-180' : ''}`}
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="m19.5 8.25-7.5 7.5-7.5-7.5" />
            </svg>
          </button>

          {showTranscription && (
            <div className={`mt-2 p-3 rounded-xl border text-[11px] leading-relaxed relative group/trans ${
              isMine
                ? 'bg-white/5 border-white/10 text-white/90 backdrop-blur-md'
                : 'bg-black/5 dark:bg-white/5 border-black/5 dark:border-white/10 text-gray-700 dark:text-gray-200 backdrop-blur-md'
            }`}>
              <p className="pr-6 whitespace-pre-wrap select-text font-medium text-left">{transcription}</p>
              
              <button
                onClick={() => {
                  navigator.clipboard.writeText(transcription);
                  setCopied(true);
                  toast.success('Transcrição copiada!');
                  setTimeout(() => setCopied(false), 2000);
                }}
                className={`absolute top-2 right-2 p-1.5 rounded-lg border opacity-0 group-hover/trans:opacity-100 focus:opacity-100 transition-all ${
                  isMine
                    ? 'bg-zinc-800 border-white/10 text-white hover:bg-zinc-700'
                    : 'bg-white dark:bg-zinc-800 border-gray-200 dark:border-white/10 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-zinc-700'
                }`}
                title="Copiar Transcrição"
              >
                {copied ? (
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="2.5" stroke="currentColor" className="w-3 h-3 text-emerald-500">
                    <path strokeLinecap="round" strokeLinejoin="round" d="m4.5 12.75 6 6 9-13.5" />
                  </svg>
                ) : (
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="2.5" stroke="currentColor" className="w-3.5 h-3.5">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M15.666 3.888A2.25 2.25 0 0 0 13.5 2.25h-3c-1.03 0-1.9.693-2.166 1.638m7.332 0c.055.194.084.4.084.612v0a.75.75 0 0 1-.75.75H9a.75.75 0 0 1-.75-.75v0c0-.212.03-.418.084-.612m7.332 0c.646.049 1.288.11 1.927.184 1.1.128 1.907 1.077 1.907 2.185V19.5a2.25 2.25 0 0 1-2.25 2.25H6.75A2.25 2.25 0 0 1 4.5 19.5V6.257c0-1.108.806-2.057 1.907-2.185a48.208 48.208 0 0 1 1.927-.184" />
                  </svg>
                )}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

