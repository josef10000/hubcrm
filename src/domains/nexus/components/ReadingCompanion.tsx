import React, { useState, useEffect, useRef } from 'react';
import { useNexusStore, type NexusBook } from '@store/useNexusStore';
import { toast } from 'sonner';
import { captureSpace } from '../space22/captureSpace';
import { button22 as btn, input22 } from './library/Book22';
import { Link } from 'react-router-dom';
export function ReadingCompanion({
  book,
  onClose,
  currentPage,
  excerpt,
  go,
}: {
  book: NexusBook;
  onClose: () => void;
  currentPage: number;
  excerpt?: string;
  go: (page: number) => void;
}) {
  const { notes, activityLogs, uid } = useNexusStore();
  const [noteTitle, setNoteTitle] = useState('');
  const [noteContent, setNoteContent] = useState(excerpt || '');
  const [busy, setBusy] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const recognitionRef = useRef<any>(null);
  const bookNotes = notes.filter(
    (n) =>
      !n.trashedAt &&
      (n.bookId === book.id || activityLogs.some((l) => l.noteId === n.id && l.bookId === book.id)),
  );
  useEffect(() => {
    // Inicializar Speech Recognition se disponível
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = true;
      recognitionRef.current.interimResults = true;
      recognitionRef.current.lang = 'pt-BR';

      recognitionRef.current.onresult = (event: any) => {
        let interimTranscript = '';
        let finalTranscript = '';

        for (let i = event.resultIndex; i < event.results.length; ++i) {
          if (event.results[i].isFinal) {
            finalTranscript += event.results[i][0].transcript;
          } else {
            interimTranscript += event.results[i][0].transcript;
          }
        }

        if (finalTranscript) {
          setNoteContent((prev) => prev + ' ' + finalTranscript);
        }
      };

      recognitionRef.current.onend = () => {
        setIsRecording(false);
      };
    }
    return () => recognitionRef.current?.abort();
  }, []);

  const toggleRecording = () => {
    if (isRecording) {
      recognitionRef.current?.stop();
    } else {
      setIsRecording(true);
      recognitionRef.current?.start();
      toast.info('Ouvindo... Fale sua nota.');
    }
  };

  const save = async (kind: 'note' | 'task') => {
    if (!uid || busy || !noteContent.trim()) return;
    setBusy(true);
    try {
      const title =
        noteTitle.trim() ||
        (kind === 'task' ? noteContent.slice(0, 140) : book.title + ' · página ' + currentPage);
      await captureSpace(uid, { kind, title, content: noteContent, bookId: book.id, page: currentPage });
      toast.success(kind === 'note' ? 'Destaque salvo nas notas privadas' : 'Tarefa criada');
      setNoteContent('');
      setNoteTitle('');
    } catch {
      toast.error('Não foi possível salvar no Meu Espaço');
    } finally {
      setBusy(false);
    }
  };
  return (
    <aside className="min-w-0 space-y-3 p-3 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <strong>Anotar · pág. {currentPage}</strong>
        <button className={btn} onClick={onClose}>
          Fechar
        </button>
      </div>
      <input
        aria-label="Título da anotação"
        className={input22}
        placeholder="Título opcional"
        value={noteTitle}
        onChange={(e) => setNoteTitle(e.target.value)}
      />
      <textarea
        aria-label="Trecho ou anotação"
        placeholder="Trecho ou anotação pessoal"
        className={input22}
        value={noteContent}
        onChange={(e) => setNoteContent(e.target.value)}
        rows={5}
      />
      <div className="flex flex-wrap gap-2">
        {('SpeechRecognition' in window || 'webkitSpeechRecognition' in window) && (
          <button className={btn} onClick={toggleRecording}>
            {isRecording ? 'Parar ditado' : 'Ditar'}
          </button>
        )}
        <button className={btn} disabled={busy || !noteContent.trim()} onClick={() => save('note')}>
          Salvar destaque
        </button>
        <button className={btn} disabled={busy || !noteContent.trim()} onClick={() => save('task')}>
          Criar tarefa
        </button>
      </div>
      <p className="text-xs text-text-muted">
        Os destaques ficam nas suas notas privadas. Compartilhar a obra mantém as anotações em sigilo.
      </p>
      {bookNotes.map((n) => (
        <div key={n.id} className="space-y-2 break-words border-t border-current/10 pt-3">
          <strong>{n.title}</strong>
          <p className="line-clamp-4">{n.content}</p>
          {n.page && (
            <button className={btn} onClick={() => go(n.page!)}>
              Pág. {n.page}
            </button>
          )}{' '}
          <Link className="text-primary-400" to={'/workspace?tab=notes&item=' + encodeURIComponent(n.id)}>
            Abrir nota
          </Link>
        </div>
      ))}
    </aside>
  );
}
