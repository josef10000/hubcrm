import { sha256 } from "@noble/hashes/sha256";
import { bytesToHex } from "@noble/hashes/utils";

export type SeedFile = {
  name: string;
  size: number;
  folder: string;
  etag: string;
  matches: { hash: string; id: string }[];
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
