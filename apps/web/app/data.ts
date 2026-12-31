import type { Published } from "../../../packages/data-providers";
export type { Published };
export const url = process.env.API_URL || "http://127.0.0.1:8787";
export async function api<T>(path: string): Promise<T | undefined> {
  try {
    const options = {
      next: { revalidate: 120, tags: ["draws"] },
      signal: AbortSignal.timeout(5000),
    };
    const r = await fetch(url + "/v1/" + path, options);
    if (!r.ok) return;
    return ((await r.json()) as { data: T }).data;
  } catch {
    return;
  }
}
export const latest = () => api<Published[]>("results/latest");
