import { z } from "zod";

export const categories = [
  "Pessoal",
  "DaVinci",
  "Empresa",
  "Agente",
  "Produto",
  "Nicho",
  "Projeto",
  "Campanha",
  "Desenvolvimento",
  "Decisão",
  "Experimento",
  "Erro e aprendizado",
] as const;
export const kinds = ["Fato", "Hipótese", "Opinião", "Decisão", "Conclusão"] as const;
export const states = ["Em análise", "Aprovada", "Rejeitada", "Lixeira"] as const;
const id = z.string().uuid();
const short = z.string().trim().max(180);
const text = z.string().trim().max(2500);
const time = z.number().int().min(1).max(8640000000000000);
const count = z.number().int().min(0).max(1_000_000_000);
const sample = z
  .object({ visitors: count.min(1), conversions: count })
  .refine((row) => row.conversions <= row.visitors);
const fields = z.object({
  title: short.min(1),
  body: text.min(1),
  category: z.enum(categories),
  type: z.enum(kinds),
  subject: short,
  source: short,
  evidence: text,
  confidence: z.enum(["Baixa", "Média", "Alta"]),
  agents: z.array(z.string().regex(/^[\w-]{1,80}$/)).max(50),
  links: z.array(z.string().min(1).max(230)).max(80),
  expires: z.union([z.literal(""), z.iso.date()]),
  favorite: z.boolean(),
  comparison: z.object({ control: sample, variant: sample }).optional(),
});
const revision = fields.extend({ state: z.enum(states), updatedAt: time });
const schema = revision.extend({ id, history: z.array(revision).max(20) });
export const librarySchema = z
  .array(schema)
  .max(1000)
  .refine((rows) => new Set(rows.map((r) => r.id)).size === rows.length);
export type Memory = z.infer<typeof schema>;
export type Fields = z.infer<typeof fields>;
export type Scope = { orgId: string; userId: string };
export const empty: Fields = {
  title: "",
  body: "",
  category: "Empresa",
  type: "Fato",
  subject: "",
  source: "",
  evidence: "",
  confidence: "Média",
  agents: [],
  links: [],
  expires: "",
  favorite: false,
};
export const normalize = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, " ")
    .toLowerCase()
    .trim();
export const expired = (m: Fields, now = Date.now()) =>
  !!m.expires && new Date(m.expires + "T23:59:59.999").getTime() < now;
export const memoryId = (id: string) => "studio:memory:" + id;
export function issue(m: Fields, rows: Memory[], except?: string) {
  for (const r of rows) {
    if (r.id === except || r.state === "Lixeira" || r.state === "Rejeitada") continue;
    if (normalize(m.body) === normalize(r.body)) return "Conteúdo duplicado em " + r.title;
    if (normalize(r.subject) === normalize(m.subject) && normalize(r.title) === normalize(m.title))
      return "Versões divergentes de “" + r.title + "”. Revise os dados.";
  }
  return "";
}
export function revise(
  previous: Memory | undefined,
  next: Fields,
  state: Memory["state"] = "Em análise",
  now = Date.now(),
): Memory {
  const f = fields.parse(next);
  if (state === "Aprovada") {
    if (!f.source || ((f.comparison || ["Fato", "Conclusão"].includes(f.type)) && !f.evidence))
      throw Error("Informe a fonte e inclua evidência para fatos e conclusões.");
    if (expired(f, now)) throw Error("A validade já passou.");
  }
  return schema.parse({
    ...f,
    id: previous?.id ?? crypto.randomUUID(),
    updatedAt: now,
    state,
    history: previous ? [revision.parse(previous), ...previous.history].slice(0, 20) : [],
  });
}
// Keep local references, evidence, access lists and revision history out of the agent snapshot.
const sensitive =
  /(?:bearer\s+|hubrt_|sk-[\w-]{12}|cfut_|-----BEGIN|password|senha|credential|api.?key|\btoken\b|financeir|\bpix\b|\bcpf\b|\biban\b|conta banc|\b(?:\d[ -]?){13,19}\b)/i;
export function approved(rows: Memory[], agentId: string, now = Date.now()) {
  const bodies = new Map<string, number>(),
    topics = new Map<string, number>();
  const topic = (m: Memory) => JSON.stringify([normalize(m.subject), normalize(m.title)]);
  for (const m of rows) {
    if (m.state === "Lixeira" || m.state === "Rejeitada") continue;
    const body = normalize(m.body),
      key = topic(m);
    bodies.set(body, (bodies.get(body) ?? 0) + 1);
    topics.set(key, (topics.get(key) ?? 0) + 1);
  }
  return rows
    .filter(
      (m) =>
        m.state === "Aprovada" &&
        m.category !== "Pessoal" &&
        m.agents.includes(agentId) &&
        !expired(m, now) &&
        !!m.source &&
        (!["Fato", "Conclusão"].includes(m.type) || !!m.evidence) &&
        bodies.get(normalize(m.body)) === 1 &&
        topics.get(topic(m)) === 1 &&
        !sensitive.test([m.title, m.subject, m.body, m.source, m.evidence].join(" ")),
    )
    .map(({ title, body, category, type, confidence, expires }) => ({
      title,
      body,
      category,
      type,
      confidence,
      expires,
    }));
}
export const storageKey = ({ orgId, userId }: Scope) => "hub-memory:" + JSON.stringify([orgId, userId]);
export function restore(json: string, scope: Scope, existing: Memory[]) {
  const data = z
    .object({
      version: z.literal(1),
      orgId: z.literal(scope.orgId),
      userId: z.literal(scope.userId),
      records: librarySchema,
    })
    .parse(JSON.parse(json));
  // Restoring can never silently authorize an agent, even for a formerly approved note.
  const ids = new Set(existing.map((m) => m.id));
  const added = data.records
    .filter((m) => !ids.has(m.id))
    .map((m) => ({
      ...m,
      agents: [],
      state: m.state === "Lixeira" ? ("Lixeira" as const) : ("Em análise" as const),
    }));
  return librarySchema.parse([...added, ...existing]);
}

export function comparisonResults(item: NonNullable<Fields["comparison"]>) {
  const control = item.control.conversions / item.control.visitors;
  const variant = item.variant.conversions / item.variant.visitors;
  const points = (variant - control) * 100;
  return { control, variant, points };
}
