import { sha256 } from "@noble/hashes/sha256";
import { bytesToHex } from "@noble/hashes/utils";

export type SeedFile = {
  name: string;
  size: number;
  folder: string;
  etag: string;
  matches: { hash: string; id: string; name: string; folder: string }[];
};
export const part = 4 * 1024 * 1024;
export async function copyVerified(
  file: SeedFile,
  read: (offset: number) => Promise<Uint8Array>,
  write: undefined | ((offset: number, bytes: Uint8Array) => Promise<void>),
  report: (n: number) => void,
) {
  const digest = sha256.create();
  for (let start = 0; start < file.size; start += part) {
    const bytes = await read(start);
    if (bytes.length !== Math.min(part, file.size - start))
      throw Error("Bloco incompleto. Preserve o original.");
    digest.update(bytes);
    if (write) await write(start, bytes);
    report(start + bytes.length);
  }
  return bytesToHex(digest.digest());
}
export function confirmed(
  file: SeedFile,
  sha: string,
  record: {
    size: string;
    sha256Checksum: string;
    parents: string[];
    trashed: boolean;
    id: string;
  },
  folder: string,
) {
  if (
    !record.id ||
    record.trashed !== false ||
    !record.parents?.includes(folder) ||
    Number(record.size) !== file.size ||
    !/^([a-f0-9]{64})$/.test(sha) ||
    record.sha256Checksum !== sha
  )
    throw Error("Cópia não confirmada. Mantenha o original no Seedr.");
  return record.id;
}

export function pairFiles(files: SeedFile[]) {
  const videos = files.filter((f) => /\.(mp4|mkv)$/i.test(f.name));
  const subtitles = files.filter((f) => /\.(vtt|srt)$/i.test(f.name));
  if (
    videos.length !== 1 ||
    subtitles.length > 1 ||
    files.length !== 1 + subtitles.length
  )
    throw Error(
      "Use um vídeo MP4 ou MKV e, se quiser, uma legenda SRT ou VTT.",
    );
  return { video: videos[0], subtitle: subtitles[0] };
}
export function subtitleName(video: string, subtitle: string) {
  const stem = video.replace(/\.[^.]+$/, "");
  const base = subtitle.replace(/\.[^.]+$/, "");
  const suffix =
    base === stem
      ? ""
      : base.match(
          /(?:\.(?:pt|por|en|eng|es|spa|it|ita|fr|fra|de|deu|ja|jpn|zh|zho|ko|kor|ru|rus)(?:[-_][a-z]{2})?)?(?:\.forced)?$/i,
        )?.[0] || "";
  return (
    stem + suffix + subtitle.slice(subtitle.lastIndexOf(".")).toLowerCase()
  );
}
export function checkCaption(bytes: Uint8Array, name: string) {
  const text = new TextDecoder().decode(bytes);
  if (
    bytes.length > 5000000 ||
    text.includes("\0") ||
    (/\.vtt$/i.test(name) && !/^WEBVTT(?:\s|$)/.test(text)) ||
    !/^\s*(?:\d+:)?\d{2}:\d{2}[,.]\d{3}\s+-->\s+(?:\d+:)?\d{2}:\d{2}[,.]\d{3}/m.test(
      text,
    )
  )
    throw Error("Legenda inválida. Confira os tempos e o formato SRT ou VTT.");
}
