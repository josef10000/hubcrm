import { auth } from "@/lib/firebase";
export async function growthRequest<T>(
  orgId: string,
  op: string,
  input?: unknown,
  query: Record<string, string> = {},
  signal?: AbortSignal,
): Promise<T> {
  const token = await auth.currentUser?.getIdToken();
  if (!token) throw new Error("Entre novamente para acessar o painel.");
  const params = new URLSearchParams({ action: "growth", op, orgId, ...query });
  const response = await fetch("/api/system_handler?" + params, {
    method: input === undefined ? "GET" : "POST",
    headers: {
      Authorization: "Bearer " + token,
      "Content-Type": "application/json",
    },
    ...(input === undefined ? {} : { body: JSON.stringify({ orgId, input }) }),
    signal,
  });
  const data = await response.json();
  if (!response.ok)
    throw new Error(
      typeof data.error === "string"
        ? data.error
        : "Não foi possível carregar o crescimento.",
    );
  return data;
}
