import { z } from "zod";
import { OperationsError } from "./errors.js";
const base = "https://api.prod.adaptionlabs.ai/api/v1/";
const api = async (key: string, path: string, payload?: unknown) => {
  let response: Response;
  try {
    response = await fetch(base + path, {
      headers: {
        Authorization: "Bearer " + key,
        "Content-Type": "application/json",
      },
      method: payload ? "POST" : "GET",
      body: payload ? JSON.stringify(payload) : undefined,
      redirect: "error",
      signal: AbortSignal.timeout(payload ? 15000 : 8000),
    });
  } catch {
    throw new OperationsError(
      502,
      "adaption",
      "Sem resposta da Adaption. Confira o consumo antes de repetir.",
    );
  }
  if (!response.ok)
    throw new OperationsError(
      502,
      "adaption",
      response.status === 401 || response.status === 403
        ? "A Adaption recusou a chave ou o acesso."
        : response.status === 429
          ? "Limite da Adaption alcançado."
          : "Adaption indisponível ou modelo incompatível. HTTP " +
            response.status,
    );
  return response.json();
};
export async function hosted(key: string) {
  const result = z
    .object({ data: z.array(z.object({ id: z.string().min(1).max(180) })) })
    .safeParse(await api(key, "models?type=hosted"));
  if (!result.success)
    throw new OperationsError(502, "catalog", "Resposta de catálogo inválida.");
  return [...new Set(result.data.data.map((m) => m.id))];
}
export async function probe(key: string, model: string) {
  const start = Date.now();
  const r = z
    .object({
      choices: z
        .array(
          z.object({ message: z.object({ content: z.string().nullable() }) }),
        )
        .min(1),
      usage: z
        .object({ total_tokens: z.number().int().nonnegative() })
        .nullish(),
    })
    .safeParse(
      await api(key, "chat/completions", {
        model,
        max_completion_tokens: 32,
        messages: [{ role: "user", content: "Reply with only the word OK." }],
      }),
    );
  if (!r.success)
    throw new OperationsError(502, "probe", "Resposta de teste inválida.");
  return {
    ms: Date.now() - start,
    ok: r.data.choices[0].message.content?.trim() === "OK",
    tokens: r.data.usage?.total_tokens ?? null,
  };
}
export function reserve(
  records: { id: string; at: number; state: string }[],
  id: string,
  now: number,
  paused: boolean,
) {
  if (paused) throw new OperationsError(409, "paused", "Operação pausada.");
  if (records.some((x) => x.id === id))
    throw new OperationsError(409, "duplicate", "Teste já registrado.");
  if (records.some((x) => x.state === "pending" && now - x.at < 30000))
    throw new OperationsError(409, "pending", "Outro teste está em curso.");
  if (
    records.filter(
      (x) =>
        new Date(x.at).toISOString().slice(0, 10) ===
        new Date(now).toISOString().slice(0, 10),
    ).length >= 5
  )
    throw new OperationsError(
      429,
      "daily",
      "Limite de cinco testes por dia UTC atingido.",
    );
}

function clean(value: string | undefined, name: string) {
  let v = (value ?? "").trim();
  if (v.startsWith(name + "=")) v = v.slice(name.length + 1).trim();
  if (v.length >= 2 && ['"', "'", "`"].includes(v[0]) && v.endsWith(v[0]))
    v = v.slice(1, -1).trim();
  return v;
}

export function adaptionConfig(org: string) {
  const key = clean(process.env.ADAPTION_API_KEY, "ADAPTION_API_KEY");
  const scope = clean(process.env.ADAPTION_ORG_ID, "ADAPTION_ORG_ID");
  if (!key)
    return {
      error:
        "ADAPTION_API_KEY ausente ou vazia. Confira Production na Vercel e faça um novo deploy.",
    };
  if (!scope)
    return {
      error:
        "ADAPTION_ORG_ID ausente ou vazia. Copie o ID abaixo para Production e faça um novo deploy.",
    };
  if (scope !== org)
    return {
      error:
        "ADAPTION_ORG_ID não corresponde à organização ativa. Confira a organização selecionada. Se for a correta, copie o ID abaixo, atualize a variável e faça um novo deploy.",
    };
  if (/\s/.test(key))
    return {
      error:
        "ADAPTION_API_KEY contém espaços internos. Confira a chave na Vercel.",
    };
  return { key };
}
