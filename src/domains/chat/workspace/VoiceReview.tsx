import { useEffect, useState } from "react";
import { useAuth } from "@auth";
import { ideasService } from "@/domains/ideas";
import { uploadFileToR2 } from "@/lib/r2";
import { toast } from "sonner";
export type Recording = { file: File; transcript: string };
export function VoiceReview({
  recording,
  chatId,
  send,
  close,
}: {
  recording: Recording;
  chatId: string;
  send: (url: string, transcript: string) => Promise<void>;
  close: () => void;
}) {
  const { user, userProfile } = useAuth();
  const [text, setText] = useState(recording.transcript);
  const [busy, setBusy] = useState(false);
  const [source, setSource] = useState("");
  const [uploaded, setUploaded] = useState("");
  useEffect(() => {
    const url = URL.createObjectURL(recording.file);
    setSource(url);
    return () => URL.revokeObjectURL(url);
  }, [recording.file]);
  async function finish(idea: boolean) {
    if (busy || !user || !userProfile?.orgId) return;
    setBusy(true);
    try {
      const url = uploaded || (await uploadFileToR2(recording.file, chatId));
      setUploaded(url);
      if (idea) {
        const body = text.trim() || "Nota de voz";
        await ideasService.create(userProfile.orgId, {
          title: body.slice(0, 80),
          body,
          url,
          imageUrl: "",
          tags: ["voz"],
          collection: "",
          status: "inbox",
          relations: [],
          canvasIds: [],
          createdBy: user.uid,
        });
        toast.success("Nota de voz guardada no Estúdio de Ideias.");
      } else await send(url, text.trim());
      close();
    } catch {
      toast.error(
        "Não foi possível salvar o áudio. Sua gravação está disponível para tentar novamente.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="grid gap-2" aria-label="Revisar gravação">
      <audio controls src={source} />
      <textarea
        aria-label="Transcrição da gravação"
        placeholder="Transcrição ou nota opcional"
        value={text}
        onChange={(e) => setText(e.target.value)}
      />
      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          disabled={busy}
          onClick={() => void finish(false)}
        >
          Enviar áudio
        </button>
        <button type="button" disabled={busy} onClick={() => void finish(true)}>
          Guardar no Estúdio de Ideias
        </button>
        <button type="button" disabled={busy} onClick={close}>
          Descartar
        </button>
      </div>
    </section>
  );
}
