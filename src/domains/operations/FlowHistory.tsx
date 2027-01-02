import { useState } from "react";
import { authFetch } from "@/lib/authFetch";
import { Button } from "@shared/design-system";
type Entry = {
  at: number;
  decision?: string;
  reason?: string;
  brief?: string;
  evidence?: string;
};
export function FlowHistory({
  orgId,
  id,
  editable,
}: {
  orgId: string;
  id: string;
  editable: boolean;
}) {
  const [rows, show] = useState<Entry[]>([]);
  const [msg, tell] = useState("");
  async function read() {
    tell("Consultando…");
    try {
      const res = await authFetch(
        "/api/system_handler?" +
          new URLSearchParams({ action: "operations", op: "hub-flow", orgId }),
        {
          method: "POST",
          body: JSON.stringify({ orgId, mode: "history", id }),
        },
      );
      if (!res.ok) throw Error();
      const entries: Entry[] = await res.json();
      show(entries);
      tell(entries.length ? "" : "Sem revisões registradas.");
    } catch {
      tell("Histórico indisponível.");
    }
  }
  return (
    <details
      onToggle={(e) => {
        if (e.currentTarget.open) void read();
      }}
    >
      <summary>Histórico de revisões</summary>
      {msg}
      {rows.map((r, i) => (
        <div key={i}>
          <strong>
            {new Date(r.at).toLocaleString("pt-BR")} · {r.decision || "Revisão"}
          </strong>
          <p>{r.reason || r.evidence}</p>
          {r.brief && (
            <>
              <p>{r.brief}</p>
              {editable && (
                <Button
                  size="sm"
                  onClick={(e) => {
                    const field = e.currentTarget
                      .closest("details")
                      ?.parentElement?.querySelector<HTMLTextAreaElement>(
                        "textarea[name=revision]",
                      );
                    if (
                      field &&
                      confirm("Substituir o rascunho por esta versão?")
                    ) {
                      field.value = r.brief!;
                      field.focus();
                    }
                  }}
                >
                  Recuperar como rascunho
                </Button>
              )}
            </>
          )}
        </div>
      ))}
    </details>
  );
}
