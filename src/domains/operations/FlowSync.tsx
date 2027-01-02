import { useEffect, useState } from "react";
import { authFetch } from "@/lib/authFetch";
import { Button } from "@shared/design-system";
import { useHubPrivacy } from "@/shared/hooks/useHubPrivacy";
import { planSchema, storageKey } from "./teamPlan";
import { records } from "./missions/model";
import { parseCents } from "./operationsMeta";
import { direction } from "./flowDirection";
type Part = "missions" | "costs" | "team";
function valid(key: Part, value: string) {
  if (key === "costs") return parseCents(value) !== null;
  try {
    return (key === "team" ? planSchema : records).safeParse(JSON.parse(value))
      .success;
  } catch {
    return false;
  }
}
async function digest(s: string) {
  const bytes = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(s),
  );
  return Array.from(new Uint8Array(bytes), (n) =>
    n.toString(16).padStart(2, "0"),
  ).join("");
}
export function FlowSync({
  orgId,
  uid,
  part,
  children,
}: {
  orgId: string;
  uid: string;
  part: Part;
  children: React.ReactNode;
}) {
  const [state, set] = useState("Conferindo dados…");
  const [version, bump] = useState(0);
  const [retry, refresh] = useState(0);
  const hidden = useHubPrivacy();
  const [conflict, resolve] = useState<null | { cloud: string; local: string }>(
    null,
  );
  const key =
    part === "team"
      ? storageKey(orgId, uid)
      : JSON.stringify(["hub." + part + ".v1", orgId, uid]);
  const marker = key + ".synced";
  useEffect(() => {
    if (hidden) return;
    let active = true,
      running = false,
      again = false;
    const request = async (body: Record<string, unknown>) => {
      const r = await authFetch(
        "/api/system_handler?" +
          new URLSearchParams({ action: "operations", op: "hub-flow", orgId }),
        { method: "POST", body: JSON.stringify({ orgId, ...body }) },
      );
      if (!r.ok) throw Error();
      return r.json();
    };
    async function sync() {
      if (running) {
        again = true;
        return;
      }
      running = true;
      try {
        const local = localStorage.getItem(key);
        const cloud: string | null = (await request({ mode: "copy", part }))
          .content;
        if (!active) return;
        if (
          (cloud !== null && !valid(part, cloud)) ||
          (local !== null && !valid(part, local))
        )
          throw Error();
        const a = local === null ? null : await digest(local),
          b = cloud === null ? null : await digest(cloud);
        if (!active) return;
        if (local !== localStorage.getItem(key)) {
          again = true;
          return;
        }
        const action = direction(a, b, localStorage.getItem(marker));
        if (action === "conflict") {
          resolve({ local: local!, cloud: cloud! });
          set("Duas versões diferentes. Escolha qual manter.");
          return;
        }
        resolve(null);
        if (action === "pull") {
          localStorage.setItem(key, cloud!);
          bump((x) => x + 1);
        }
        if (action === "push") {
          set("Enviando alterações…");
          await request({
            mode: "sync",
            base: b,
            command: { action: "backup", key: part, content: local },
          });
        }
        const hash = action === "pull" ? b : a;
        if (hash) localStorage.setItem(marker, hash);
        if (active)
          set(hash ? "Sincronizado com a nuvem" : "Sincronização ativa");
      } catch {
        if (active) set("Sincronização pendente. Dados locais preservados.");
      } finally {
        running = false;
        if (active && again) {
          again = false;
          void sync();
        }
      }
    }
    const changed = () => void sync();
    window.addEventListener("flow-local-save", changed);
    window.addEventListener("online", changed);
    void sync();
    return () => {
      active = false;
      window.removeEventListener("flow-local-save", changed);
      window.removeEventListener("online", changed);
    };
  }, [part, orgId, key, marker, retry, hidden]);
  async function pick(cloud: boolean) {
    if (!conflict || !confirm("Substituir a outra versão?")) return;
    const hash = await digest(conflict.cloud);
    if (localStorage.getItem(key) === conflict.local) {
      if (cloud) {
        localStorage.setItem(key, conflict.cloud);
        bump((n) => n + 1);
      }
      localStorage.setItem(marker, hash);
    }
    refresh((n) => n + 1);
  }
  return (
    <>
      {!hidden && (
        <div className="flow-line">
          <small role="status">{state}</small>
          <Button size="sm" onClick={() => refresh((n) => n + 1)}>
            Sincronizar
          </Button>
          {conflict && (
            <>
              <Button size="sm" onClick={() => pick(true)}>
                Usar nuvem
              </Button>
              <Button size="sm" onClick={() => pick(false)}>
                Usar este aparelho
              </Button>
            </>
          )}
        </div>
      )}
      <div key={version}>{children}</div>
    </>
  );
}
