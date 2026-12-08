import { createHash } from "node:crypto";

export const keyOf = (...parts: string[]) =>
  createHash("sha256").update(parts.join("|")).digest("hex");

const saoPauloDay = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit", day: "2-digit",
});
const firestoreDay = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/Los_Angeles", year: "numeric", month: "2-digit", day: "2-digit",
});
export const reportDay = (time: number) => saoPauloDay.format(time);
export const firebaseQuotaDay = (time: number) => firestoreDay.format(time);
