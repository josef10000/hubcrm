import { AUDIO_TRANSCRIPTION_INSTRUCTION, sourceAudioFromAttachments, type ExecutionInput } from '@/shared/operations/contracts';

export function agentMessageRequest(input: {
  agentId: string; chatId: string; messageId: string; text: string; transcription?: string;
  attachments?: string[]; kind?: ExecutionInput['kind'];
}): ExecutionInput {
  const audio = sourceAudioFromAttachments(input.attachments);
  const content = input.transcription?.trim() || (audio ? AUDIO_TRANSCRIPTION_INSTRUCTION : input.text.trim());
  const coding = /^\/(?:c[oó]digo|code)\s+/i.test(content);
  const instructions = coding ? content.replace(/^\/(?:c[oó]digo|code)\s+/i, '').trim() : content;
  if (!instructions || instructions.length > 20_000) throw new Error('Envie um pedido com até 20.000 caracteres.');
  return {
    requestKey: `chat:${input.messageId}`, agentId: input.agentId, chatId: input.chatId, messageId: input.messageId,
    title: audio ? 'Pedido por áudio' : instructions.slice(0, 150), instructions,
    kind: coding ? 'coding' : input.kind || 'general', source: 'chat',
  };
}
