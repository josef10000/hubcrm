import { useState } from "react";
import { HubSelect } from "@/shared/components/HubSelect";
import { categories, kinds, empty, issue, memoryId, type Memory, type Fields } from "@/shared/memory/library";

export default function MemoryForm({
  source,
  records,
  save,
  cancel,
}: {
  source?: Memory;
  records: Memory[];
  save: (f: Fields) => void;
  cancel: () => void;
}) {
  const [form, set] = useState<Fields>(source ?? empty);
  const [ids, setIds] = useState(form.agents.join(", "));
  const [link, choose] = useState("");
  const warning = form.title && form.body && issue(form, records, source?.id);
  function input(key: "title" | "subject" | "body" | "source" | "evidence", label: string, long = false) {
    const props = {
      value: form[key],
      maxLength: long ? 2500 : 180,
      required: key === "title" || key === "body",
      onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
        set({ ...form, [key]: e.target.value }),
    };
    return (
      <label className={long ? "wide" : ""}>
        {label}
        {long ? <textarea rows={key === "body" ? 5 : 3} {...props} /> : <input {...props} />}
      </label>
    );
  }
  return (
    <form
      className="kb-form"
      onSubmit={(e) => {
        e.preventDefault();
        save({
          ...form,
          agents:
            form.category === "Pessoal"
              ? []
              : [
                  ...new Set(
                    ids
                      .split(",")
                      .map((id) => id.trim())
                      .filter(Boolean),
                  ),
                ],
        });
      }}
    >
      {input("title", "Título")}
      {input("subject", "Assunto, projeto ou produto")}
      <label>
        Categoria
        <HubSelect
          value={form.category}
          onChange={(e) => set({ ...form, category: e.target.value as Fields["category"] })}
        >
          {categories.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </HubSelect>
      </label>
      <label>
        Registro
        <HubSelect
          value={form.type}
          onChange={(e) => set({ ...form, type: e.target.value as Fields["type"] })}
        >
          {kinds.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </HubSelect>
      </label>
      {input("body", "Observação, decisão ou hipótese", true)}
      {input("source", "Fonte ou referência")}
      <label>
        Confiança
        <HubSelect
          value={form.confidence}
          onChange={(e) => set({ ...form, confidence: e.target.value as Fields["confidence"] })}
        >
          {["Baixa", "Média", "Alta"].map((c) => (
            <option key={c}>{c}</option>
          ))}
        </HubSelect>
      </label>
      {input("evidence", "Evidência, resultado e impacto observado", true)}
      <div className="wide kb-actions">
        <button
          type="button"
          aria-pressed={!!form.comparison}
          onClick={() =>
            set({
              ...form,
              comparison: form.comparison
                ? undefined
                : { control: { visitors: 0, conversions: 0 }, variant: { visitors: 0, conversions: 0 } },
            })
          }
        >
          {form.comparison ? "Remover comparação" : "Comparar conversões A/B"}
        </button>
      </div>
      {form.comparison &&
        (["control", "variant"] as const).map((group) => {
          const comparison = form.comparison!;
          const sample = comparison[group];
          return (
            <fieldset className="grid gap-2" key={group}>
              <legend>{group === "control" ? "A · Controle" : "B · Variante"}</legend>
              {(["visitors", "conversions"] as const).map((field) => (
                <label key={field}>
                  {field === "visitors" ? "Visitantes" : "Pessoas que converteram"}
                  <input
                    inputMode="numeric"
                    pattern="[0-9]+"
                    maxLength={10}
                    required
                    value={Number.isNaN(sample[field]) ? "" : sample[field]}
                    onChange={(e) =>
                      set({
                        ...form,
                        comparison: {
                          ...comparison,
                          [group]: {
                            ...sample,
                            [field]: e.target.value === "" ? NaN : Number(e.target.value),
                          },
                        },
                      })
                    }
                  />
                </label>
              ))}
              {(!sample.visitors || sample.visitors < sample.conversions) && (
                <small>Informe visitantes suficientes para as conversões.</small>
              )}
            </fieldset>
          );
        })}
      <label>
        Válida até · vazio para permanente
        <input type="date" value={form.expires} onChange={(e) => set({ ...form, expires: e.target.value })} />
      </label>
      <label>
        IDs dos agentes em Operações
        <input
          disabled={form.category === "Pessoal"}
          placeholder="Privada por padrão"
          value={form.category === "Pessoal" ? "" : ids}
          pattern="[A-Za-z0-9_, ]*"
          onChange={(e) => setIds(e.target.value)}
        />
      </label>
      <small className="wide">
        Separe os IDs por vírgulas. Dados pessoais e financeiros devem ficar em Pessoal. Só registros
        aprovados e autorizados entram na exportação de agente.
      </small>
      <label className="wide">
        Conexões
        <HubSelect
          value={link}
          onChange={(e) => {
            choose("");
            if (e.target.value) set({ ...form, links: [...form.links, e.target.value] });
          }}
        >
          <option value="">Vincular outra memória…</option>
          {records
            .filter(
              (m) => m.state !== "Lixeira" && m.id !== source?.id && !form.links.includes(memoryId(m.id)),
            )
            .map((m) => (
              <option key={m.id} value={memoryId(m.id)}>
                {m.title}
              </option>
            ))}
        </HubSelect>
      </label>
      <div className="wide kb-actions">
        {form.links.map((id) => (
          <button
            key={id}
            type="button"
            onClick={() => set({ ...form, links: form.links.filter((l) => l !== id) })}
          >
            {records.find((m) => memoryId(m.id) === id)?.title ?? id} ×
          </button>
        ))}
      </div>
      {warning && (
        <p role="alert" className="wide text-amber-300">
          {warning}
        </p>
      )}
      <div className="wide kb-actions">
        <button className="primary">Salvar para análise</button>
        <button type="button" onClick={cancel}>
          Cancelar
        </button>
      </div>
    </form>
  );
}
