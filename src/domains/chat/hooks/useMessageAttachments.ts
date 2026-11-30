import React, { useRef, useState } from 'react';
import { toast } from 'sonner';
import { uploadFileToR2 } from '@/lib/r2';
import type { MessageInputProps } from '../components/messageInputTypes';
interface Options { onSend: MessageInputProps['onSend']; members: string[]; chatId?: string | null; setUploading: (value: boolean) => void }
export function useMessageAttachments({ onSend, members, chatId, setUploading }: Options) {
  const [isDragActive, setIsDragActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setIsDragActive(true);
    } else if (e.type === "dragleave") {
      setIsDragActive(false);
    }
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      setUploading(true);
      const id = toast.loading(`Enviando arquivo arrastado: ${file.name}...`);
      try {
        const activeChatId = chatId || 'general';
        const url = await uploadFileToR2(file, activeChatId);
        onSend(`Enviou o arquivo: ${file.name}`, [], [url], null, members, "text");
        toast.success('Anexo enviado com sucesso!', { id });
      } catch (error: any) {
        console.error('[DRAG_DROP_UPLOAD_ERROR]', error);
        toast.error(`Erro ao enviar arquivo: ${error.message || 'tente novamente'}`, { id });
      } finally {
        setUploading(false);
      }
    }
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    const id = toast.loading(`Enviando anexo: ${file.name}...`);
    try {
      const activeChatId = chatId || 'general';
      const url = await uploadFileToR2(file, activeChatId);
      onSend(`Enviou o arquivo: ${file.name}`, [], [url], null, members, "text");
      toast.success('Anexo enviado com sucesso!', { id });
    } catch (error: any) {
      console.error('[UPLOAD_ERROR]', error);
      toast.error(`Erro ao enviar anexo: ${error.message || 'tente novamente'}`, { id });
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  return { isDragActive, fileInputRef, handleDrag, handleDrop, handleFileSelect };
}
