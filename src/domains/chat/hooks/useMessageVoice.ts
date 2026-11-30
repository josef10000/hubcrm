import { speechRecognitionConstructor, type SpeechRecognitionInstance, type SpeechResultEvent, type SpeechErrorEvent } from './speechRecognition';
import { useEffect, useRef, useState, type Dispatch, type SetStateAction, type RefObject } from 'react';
import { uploadFileToR2 } from '@/lib/r2';
import { toast } from 'sonner';
import type { MessageInputProps } from '../components/messageInputTypes';
interface Options { onSend: MessageInputProps['onSend']; members: string[]; parentMessageId?: string; chatId?: string | null; text: string; setText: Dispatch<SetStateAction<string>>; setDraft: (chatId: string, text: string) => void; textareaRef: RefObject<HTMLTextAreaElement | null>; setUploading: (value: boolean) => void }
export function useMessageVoice({ onSend, members, parentMessageId, chatId, text, setText, setDraft, textareaRef, setUploading }: Options) {
  // Estados para Digitação por Voz no input de texto
  const [isDictating, setIsDictating] = useState(false);
  const dictationRecognitionRef = useRef<SpeechRecognitionInstance | null>(null);

  // Refs para Transcrição Silenciosa na gravação de áudio
  const audioSpeechRecognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const audioTranscriptionRef = useRef<string>('');

  // Estados e Refs de Gravação de Áudio e Drag & Drop
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const isCancelledRef = useRef(false);
  const disposedRef = useRef(false);
  const recordingActiveRef = useRef(false);
  const recordingSecondsRef = useRef(0);

  // Analisador de áudio para waveform em tempo real
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Limpeza de timers de gravação e animações
  useEffect(() => {
    disposedRef.current = false;
    return () => {
      disposedRef.current = true;
      recordingActiveRef.current = false;
      isCancelledRef.current = true;
      const recorder = mediaRecorderRef.current;
      if (recorder) {
        recorder.onstop = null;
        if (recorder.state !== 'inactive') recorder.stop();
        recorder.stream.getTracks().forEach(track => track.stop());
      }
      if (timerRef.current) clearInterval(timerRef.current);
      cleanupAudioAnalyser();
      if (dictationRecognitionRef.current) {
        try {
          dictationRecognitionRef.current.stop();
        } catch (e) {}
      }
      if (audioSpeechRecognitionRef.current) {
        try {
          audioSpeechRecognitionRef.current.stop();
        } catch (e) {}
      }
    };
  }, []);

  const cleanupAudioAnalyser = () => {
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = null;
    }
    if (audioContextRef.current) {
      if (audioContextRef.current.state !== 'closed') {
        audioContextRef.current.close().catch(() => {});
      }
      audioContextRef.current = null;
    }
    analyserRef.current = null;
  };

  const getThemeColorHex = () => {
    try {
      const classList = document.documentElement.classList;
      const isDark = classList.contains('dark');
      if (classList.contains('theme-blue')) return { primary: '#3b82f6', primary600: '#2563eb' };
      if (classList.contains('theme-green')) return { primary: '#22c55e', primary600: '#16a34a' };
      if (classList.contains('theme-purple')) return { primary: '#a855f7', primary600: '#9333ea' };
      if (classList.contains('theme-rose')) return { primary: '#f43f5e', primary600: '#e11d48' };
      if (classList.contains('theme-orange')) return { primary: '#f97316', primary600: '#ea580c' };
      if (classList.contains('theme-cyberpunk')) return { primary: '#00f3ff', primary600: '#00d8e6' };
      if (classList.contains('theme-minimalist')) {
        return isDark ? { primary: '#f9fafb', primary600: '#ffffff' } : { primary: '#111827', primary600: '#000000' };
      }
      if (classList.contains('theme-forest')) return { primary: '#10b981', primary600: '#059669' };
      if (classList.contains('theme-nordic')) return { primary: '#0ea5e9', primary600: '#0284c7' };
      if (classList.contains('theme-midnight')) return { primary: '#8b5cf6', primary600: '#7c3aed' };
      if (classList.contains('theme-barbie')) return { primary: '#f472b6', primary600: '#db2777' };
      if (classList.contains('theme-branco-elite')) return { primary: '#0f172a', primary600: '#020617' };
    } catch (e) {
      console.warn('Erro ao ler classList do documentElement:', e);
    }
    // Tenta fallback dinâmico pelo getComputedStyle
    try {
      const computed500 = getComputedStyle(document.documentElement).getPropertyValue('--primary-500').trim();
      const computed600 = getComputedStyle(document.documentElement).getPropertyValue('--primary-600').trim();
      if (computed500) {
        return { primary: computed500, primary600: computed600 || computed500 };
      }
    } catch (e) {}
    // Fallback padrão se tudo falhar (laranja)
    return { primary: '#f97316', primary600: '#ea580c' };
  };

  const drawWaveform = () => {
    if (!analyserRef.current || !canvasRef.current) {
      animationFrameRef.current = requestAnimationFrame(drawWaveform);
      return;
    }

    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const analyser = analyserRef.current;
    const bufferLength = analyser.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);

    const draw = () => {
      if (!analyserRef.current || !canvasRef.current) return;
      animationFrameRef.current = requestAnimationFrame(draw);

      analyser.getByteFrequencyData(dataArray);

      const width = canvas.width;
      const height = canvas.height;
      ctx.clearRect(0, 0, width, height);

      // Desenhar barras simétricas elegantes no centro do canvas
      const barWidth = 2.5;
      const gap = 2;
      const totalBarWidth = barWidth + gap;
      const numBars = Math.floor(width / totalBarWidth);

      // Obter cor primária do tema dinâmico de forma ultra robusta
      const colors = getThemeColorHex();

      const gradient = ctx.createLinearGradient(0, 0, width, 0);
      gradient.addColorStop(0, colors.primary);
      gradient.addColorStop(1, colors.primary600);

      ctx.fillStyle = gradient;

      for (let i = 0; i < numBars; i++) {
        // Mapear o índice da barra para os dados do analisador (espelhado)
        const dataIdx = i < numBars / 2 
          ? Math.floor((i / (numBars / 2)) * (bufferLength / 2))
          : Math.floor(((numBars - i) / (numBars / 2)) * (bufferLength / 2));
        
        const value = dataArray[dataIdx] || 0;
        const percent = value / 255;
        const barHeight = Math.max(3, percent * height * 0.95);

        const x = i * totalBarWidth;
        const y = (height - barHeight) / 2; // Centralizado verticalmente

        ctx.beginPath();
        // Desenhar com cantos levemente arredondados
        if (ctx.roundRect) {
          ctx.roundRect(x, y, barWidth, barHeight, 1.25);
        } else {
          ctx.rect(x, y, barWidth, barHeight);
        }
        ctx.fill();
      }
    };

    draw();
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (disposedRef.current) { stream.getTracks().forEach(track => track.stop()); return; }
      audioChunksRef.current = [];
      isCancelledRef.current = false;
      audioTranscriptionRef.current = '';
      const mediaRecorder = new MediaRecorder(stream, { mimeType: 'audio/webm' });
      mediaRecorderRef.current = mediaRecorder;

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = async () => {
        cleanupAudioAnalyser();
        // Para o reconhecimento de fala silencioso
        if (audioSpeechRecognitionRef.current) {
          try { audioSpeechRecognitionRef.current.stop(); } catch (e) {}
          audioSpeechRecognitionRef.current = null;
        }
        if (isCancelledRef.current) {
          stream.getTracks().forEach(track => track.stop());
          return;
        }
        if (audioChunksRef.current.length === 0) { stream.getTracks().forEach(track => track.stop()); return; }
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });

        // Captura a transcrição acumulada antes de limpar
        const finalTranscription = audioTranscriptionRef.current.trim() || undefined;
        audioTranscriptionRef.current = '';

        setUploading(true);
        const id = toast.loading('Enviando mensagem de voz...');
        try {
          const file = new File([audioBlob], `audio-${Date.now()}_duration_${recordingSecondsRef.current}.webm`, { type: 'audio/webm' });
          const activeChatId = chatId || 'general';
          const url = await uploadFileToR2(file, activeChatId);
          onSend('Enviou uma mensagem de voz 🎙️', [], [url], null, members, "text", undefined, undefined, undefined, parentMessageId, undefined, undefined, undefined, finalTranscription);
          toast.success('Mensagem de voz enviada!', { id });
        } catch (error: any) {
          console.error('[AUDIO_RECORD_UPLOAD_ERROR]', error);
          toast.error(`Erro ao enviar mensagem de voz: ${error.message || 'tente novamente'}`, { id });
        } finally {
          setUploading(false);
        }

        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorder.start(250);
      recordingActiveRef.current = true;
      recordingSecondsRef.current = 0;
      setIsRecording(true);
      setRecordingTime(0);

      timerRef.current = setInterval(() => {
        recordingSecondsRef.current += 1;
        setRecordingTime(recordingSecondsRef.current);
      }, 1000);

      // Inicia transcrição silenciosa em paralelo (Speech-to-Text)
      try {
        const SpeechRecognitionClass = speechRecognitionConstructor();
        if (SpeechRecognitionClass) {
          const recognition = new SpeechRecognitionClass();
          recognition.lang = 'pt-BR';
          recognition.continuous = true;
          recognition.interimResults = false;
          recognition.maxAlternatives = 1;

          recognition.onresult = (event: SpeechResultEvent) => {
            let transcript = '';
            for (let i = event.resultIndex; i < event.results.length; i++) {
              if (event.results[i].isFinal) {
                transcript += event.results[i][0].transcript;
              }
            }
            if (transcript) {
              audioTranscriptionRef.current += (audioTranscriptionRef.current ? ' ' : '') + transcript;
            }
          };

          recognition.onerror = (event: SpeechErrorEvent) => {
            if (event.error !== 'aborted' && event.error !== 'no-speech') {
              console.warn('[STT_AUDIO] Erro no reconhecimento silencioso:', event.error);
            }
          };

          recognition.onend = () => {
            // Reinicia automaticamente se ainda estiver gravando
            if (recordingActiveRef.current && !isCancelledRef.current && audioSpeechRecognitionRef.current) {
              try { recognition.start(); } catch (e) {}
            }
          };

          audioSpeechRecognitionRef.current = recognition;
          recognition.start();
        }
      } catch (sttErr) {
        console.warn('[STT_AUDIO] Speech Recognition não disponível:', sttErr);
      }

      // Inicia a Waveform em tempo real
      setTimeout(() => {
        if (disposedRef.current || isCancelledRef.current) return;
        try {
          const AudioContextClass = window.AudioContext || (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
          if (AudioContextClass) {
            const audioCtx = new AudioContextClass();
            audioContextRef.current = audioCtx;
            const source = audioCtx.createMediaStreamSource(stream);
            const analyser = audioCtx.createAnalyser();
            analyser.fftSize = 64;
            source.connect(analyser);
            analyserRef.current = analyser;
            
            drawWaveform();
          }
        } catch (audioErr) {
          console.warn('Erro ao inicializar analisador de áudio:', audioErr);
        }
      }, 100);

    } catch (err) {
      console.error('Erro ao acessar microfone:', err);
      toast.error('Não foi possível acessar o microfone.');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      // O STT silencioso será parado no onstop do mediaRecorder
      mediaRecorderRef.current.stop();
      recordingActiveRef.current = false;
      setIsRecording(false);
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    }
  };

  const cancelRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      isCancelledRef.current = true;
      audioChunksRef.current = [];
      audioTranscriptionRef.current = '';
      
      // Para o reconhecimento de fala silencioso
      if (audioSpeechRecognitionRef.current) {
        try { audioSpeechRecognitionRef.current.stop(); } catch (e) {}
        audioSpeechRecognitionRef.current = null;
      }
      
      const recorder = mediaRecorderRef.current;
      recorder.onstop = null; // Previne que o envio ocorra ao disparar stop
      
      try {
        recorder.stop();
      } catch (e) {
        console.error('Erro ao parar recorder:', e);
      }
      
      // Garante que todas as faixas da stream sejam paradas imediatamente
      if (recorder.stream) {
        recorder.stream.getTracks().forEach(track => track.stop());
      }
      
      cleanupAudioAnalyser();
      recordingActiveRef.current = false;
      setIsRecording(false);
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
      toast.info('Gravação cancelada');
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  // Digitação por Voz — toggle de ditado em tempo real no textarea
  const toggleDictation = () => {
    const SpeechRecognitionClass = speechRecognitionConstructor();
    if (!SpeechRecognitionClass) {
      toast.error('Reconhecimento de voz não suportado neste navegador.');
      return;
    }

    if (isDictating) {
      // Parar ditado
      if (dictationRecognitionRef.current) {
        try { dictationRecognitionRef.current.stop(); } catch (e) {}
        dictationRecognitionRef.current = null;
      }
      setIsDictating(false);
      toast.info('Ditado encerrado');
      return;
    }

    // Iniciar ditado
    const recognition = new SpeechRecognitionClass();
    recognition.lang = 'pt-BR';
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;

    let finalizedText = text; // O texto base no momento de iniciar o ditado

    recognition.onresult = (event: SpeechResultEvent) => {
      let interim = '';
      let newFinal = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcript = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          newFinal += transcript;
        } else {
          interim += transcript;
        }
      }
      if (newFinal) {
        finalizedText += (finalizedText ? ' ' : '') + newFinal;
      }
      const displayText = finalizedText + (interim ? ' ' + interim : '');
      setText(displayText);
      if (chatId) {
        setDraft(chatId, displayText);
      }
    };

    recognition.onerror = (event: SpeechErrorEvent) => {
      if (event.error !== 'aborted' && event.error !== 'no-speech') {
        console.warn('[STT_DICTATION] Erro:', event.error);
        toast.error('Erro no reconhecimento de voz: ' + event.error);
      }
    };

    recognition.onend = () => {
      // Reinicia automaticamente se o ditado está ativo
      if (isDictating && dictationRecognitionRef.current) {
        try { recognition.start(); } catch (e) {}
      } else {
        setIsDictating(false);
      }
    };

    dictationRecognitionRef.current = recognition;
    recognition.start();
    setIsDictating(true);
    toast.success('🎤 Ditado ativado — fale agora!');
    textareaRef.current?.focus();
  };

  return { analyserRef, isDictating, toggleDictation, isRecording, recordingTime, canvasRef, startRecording, stopRecording, cancelRecording, formatTime };
}
