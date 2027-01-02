import { z } from "zod";
const value = z.number().int().min(0).max(10000000);
const name = z.string().trim().min(1).max(90);
const note = z.string().trim().min(1).max(3000);
const link = z
  .string()
  .url()
  .max(500)
  .refine((s) => {
    if (!URL.canParse(s)) return false;
    const u = new URL(s);
    return u.protocol === "https:" && !u.username && !u.password;
  })
  .or(z.literal(""));
export const command = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("project"),
    project: name,
    limit: value,
    memory: note,
  }),
  z.object({
    action: z.literal("create"),
    project: name,
    title: name,
    brief: note,
    url: link,
    kind: z.enum(["Página", "Engenharia", "Automação"]),
    reserve: value,
  }),
  z.object({
    action: z.literal("review"),
    id: name,
    evidence: note,
    brief: note.optional(),
    url: link,
  }),
  z.object({
    action: z.literal("decision"),
    id: name,
    decision: z.enum(["Aprovar", "Ajustar", "Cancelar", "Concluir"]),
    reason: note,
    cost: value,
  }),
  z.object({ action: z.literal("balance"), amount: value }),
  z.object({
    action: z.literal("backup"),
    key: z.enum(["missions", "team", "costs"]),
    content: z.string().min(1).max(70000),
  }),
]);
export type Command = z.infer<typeof command>;
type Task = Extract<Command, { action: "create" }> & {
  id: string;
  at: number;
  status: "Aberta" | "Em revisão" | "Aprovada" | "Concluída" | "Cancelada";
  evidence: string;
  preview: string;
  cost: number;
  closed: number;
  reason: string;
};
export type Board = {
  revision: number;
  projects: Extract<Command, { action: "project" }>[];
  tasks: Task[];
  balance?: { amount: number; at: number };
  copies: Partial<Record<"missions" | "team" | "costs", string>>;
};
export const emptyBoard = (): Board => ({
  revision: 0,
  projects: [],
  tasks: [],
  copies: {},
});
export function used(b: Board, project: string, now: number) {
  const start = new Date(now);
  start.setUTCDate(1);
  start.setUTCHours(0, 0, 0, 0);
  return b.tasks
    .filter((t) => t.project === project)
    .reduce(
      (n, t) => n + (t.closed ? (t.closed >= +start ? t.cost : 0) : t.reserve),
      0,
    );
}
export function apply(
  b: Board,
  c: Command,
  now: number,
  id: string,
  paused: boolean,
) {
  const next = structuredClone(b);
  next.revision++;
  if (c.action === "backup") {
    next.copies[c.key] = c.content;
    return next;
  }
  if (c.action === "balance") {
    next.balance = { amount: c.amount, at: now };
    return next;
  }
  if (c.action === "project") {
    if (c.limit < used(b, c.project, now))
      throw Error("Limite inferior ao valor já comprometido.");
    next.projects = [c, ...b.projects.filter((p) => p.project !== c.project)];
    return next;
  }
  if (c.action === "create") {
    const p = b.projects.find((x) => x.project === c.project);
    if (paused || !p) throw Error("Confira o projeto e a pausa da operação.");
    if (used(b, p.project, now) + c.reserve > p.limit)
      throw Error("Orçamento mensal insuficiente.");
    next.tasks.unshift({
      ...c,
      id,
      at: now,
      status: "Aberta",
      evidence: "",
      preview: "",
      cost: 0,
      closed: 0,
      reason: "",
    });
    return next;
  }
  const t = next.tasks.find((x) => x.id === c.id);
  if (!t || t.closed) throw Error("Demanda indisponível.");
  if (c.action === "review" && t.status === "Aberta") {
    t.evidence = c.evidence;
    if (c.brief) t.brief = c.brief;
    t.preview = c.url;
    t.status = "Em revisão";
  } else if (c.action === "decision") {
    t.reason = c.reason;
    if (
      c.decision === "Cancelar" ||
      (c.decision === "Concluir" && t.status === "Aprovada" && !paused)
    ) {
      if (c.cost > t.reserve)
        throw Error("O custo supera a reserva. Revise a conciliação.");
      t.cost = c.cost;
      t.closed = now;
      t.status = c.decision === "Cancelar" ? "Cancelada" : "Concluída";
    } else if (c.decision === "Ajustar") {
      t.status = "Aberta";
    } else if (c.decision === "Aprovar" && t.status === "Em revisão" && !paused)
      t.status = "Aprovada";
    else throw Error("Etapa bloqueada. Confira a pausa e a revisão.");
  } else throw Error("Revise o estado da demanda.");
  return next;
}
export function page(title: string, brief: string, url: string) {
  const escape = (s: string) =>
    s
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;");
  return `<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${escape(title)}</title><style>body{margin:0;background:radial-gradient(ellipse at top right,#503428,transparent 68%),#101017;color:#fff;font:18px/1.6 system-ui}main{margin:auto;max-width:780px;padding:12vh 7vw;min-height:76vh;overflow-wrap:anywhere}h1{font-size:clamp(36px,7vw,84px);line-height:1.04;letter-spacing:-.055em}p{white-space:pre-wrap;color:#ddd;margin-bottom:3rem}a{background:#ffbf70;color:#171415;border-radius:40px;padding:16px 24px;text-decoration:none;font-weight:bold}</style><main><h1>${escape(title)}</h1><p>${escape(brief)}</p>${link.parse(url) ? '<a href="' + escape(url) + '">Saiba mais →</a>' : ""}</main></html>`;
}
