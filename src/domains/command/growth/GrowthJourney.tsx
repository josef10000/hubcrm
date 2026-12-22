import { useEffect, useState } from "react";
import { ArrowLeft, Clock, ExternalLink, Pause, Play, RotateCcw } from "lucide-react";
import { stageNames, type JourneyEvent } from "@/shared/growth/contracts";
import { growthRequest } from "@/shared/growth/growthApi";
import { useCRM } from "@crm";
import { useUI } from "@/contexts/UIContext";
import { money } from "./growthModel";
import { gapLabel, journeySteps } from "./journeyReplay";
interface JourneyReply {
  visitor: {
    id: string;
    clientId: string | null;
    firstTouch: { at: number; source: string; path: string } | null;
    lastTouch: { at: number; source: string; path: string } | null;
  };
  events: JourneyEvent[];
  orders: {
    id: string;
    productName: string;
    amount: number;
    status: string;
    paidAt: number | null;
  }[];
  nextBefore: string | null;
  relatedPartial?: boolean;
  ordersPartial: boolean;
}
export function GrowthJourney({
  orgId,
  visitorKey,
  onClose,
}: {
  orgId: string;
  visitorKey: string;
  onClose: () => void;
}) {
  const { clients, setEditingClient } = useCRM();
  const { setIsModalOpen } = useUI();
  const [data, setData] = useState<JourneyReply | null>(null),
    [error, setError] = useState(""),
    [loading, setLoading] = useState(false);
  const [replay, setReplay] = useState(false);
  const [step, setStep] = useState(0);
  const [speed, setSpeed] = useState(1);
  useEffect(() => { setReplay(false); setStep(0); }, [visitorKey]);
  useEffect(() => {
    const abort = new AbortController();
    setData(null);
    setError("");
    void growthRequest<JourneyReply>(
      orgId,
      "journey",
      undefined,
      { visitorKey },
      abort.signal,
    )
      .then(setData)
      .catch((e) => {
        if (!abort.signal.aborted) setError(e.message);
      });
    return () => abort.abort();
  }, [orgId, visitorKey]);
  async function more() {
    if (!data?.nextBefore || loading) return;
    setLoading(true);
    try {
      const next = await growthRequest<JourneyReply>(
        orgId,
        "journey",
        undefined,
        { visitorKey, before: String(data.nextBefore) },
      );
      setData({ ...next, events: [...data.events, ...next.events] });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Falha ao carregar a jornada.");
    } finally {
      setLoading(false);
    }
  }
  const steps = data ? journeySteps(data.events, data.orders) : [];
  useEffect(() => {
    if (!replay || steps.length < 2 || step >= steps.length - 1) return;
    const timer = window.setTimeout(() => setStep(current => current + 1), 1200 / speed);
    return () => window.clearTimeout(timer);
  }, [replay, step, speed, steps.length]);
  const firstSale = data?.orders
    .filter((o) => o.status === "paid" && o.paidAt)
    .sort((a, b) => a.paidAt! - b.paidAt!)[0];
  const elapsed =
    firstSale?.paidAt &&
    data?.visitor.firstTouch &&
    firstSale.paidAt >= data.visitor.firstTouch.at
      ? firstSale.paidAt - data.visitor.firstTouch.at
      : null;
  return (
    <section
      className="growth-panel growth-journey"
      aria-label="Jornada do visitante"
    >
      <button className="growth-text-button" onClick={onClose}>
        <ArrowLeft size={15} />
        Voltar aos visitantes
      </button>
      <header className="growth-panel-heading">
        <div>
          <span className="growth-eyebrow">JORNADA INDIVIDUAL</span>
          <h2>
            {data?.visitor.clientId
              ? "Lead identificado"
              : "Visitante " + visitorKey.slice(0, 8)}
          </h2>
        </div>
        <Clock size={20} />
      </header>
      {error && <p role="alert">{error}</p>}
      {!data && !error && (
        <p role="status">Carregando os contatos registrados…</p>
      )}
      {data && (
        <>
          <div className="growth-journey-summary">
            <div>
              <small>Primeiro contato</small>
              <strong>
                {data.visitor.firstTouch?.source || "Desconhecido"}
              </strong>
            </div>
            <div>
              <small>Último contato</small>
              <strong>
                {data.visitor.lastTouch?.source || "Desconhecido"}
              </strong>
            </div>
            <div>
              <small>Até a primeira compra</small>
              <strong>
                {elapsed === null
                  ? "Sem vínculo medido"
                  : elapsed >= 86400000
                    ? Math.floor(elapsed / 86400000) + " dias"
                    : Math.max(1, Math.round(elapsed / 60000)) + " min"}
              </strong>
            </div>
          </div>
          {steps.length > 0 && <div className="growth-replay hub-panel" aria-label="Reprodução da jornada">
            <div className="growth-replay-heading"><div><strong>Reproduzir jornada</strong><small>{steps.length} etapas observadas · {new Date(steps[step]?.at ?? 0).toLocaleString('pt-BR')}</small></div><span>{step + 1} / {steps.length}</span></div>
            <div className="flex flex-wrap gap-2">{steps.map((item,index)=>item.kind==='sale'?<button key={item.id} type="button" className="rounded-lg border border-current/20 px-3 py-2 text-sm aria-pressed:text-primary-400" aria-pressed={index===step} onClick={()=>{setReplay(false);setStep(index)}}>Ir à venda · {item.order.productName} · {new Date(item.at).toLocaleDateString('pt-BR')}</button>:null)}</div>
            <div className="growth-replay-controls">
              <button type="button" onClick={() => { if(step >= steps.length - 1) setStep(0); setReplay(value => !value); }} aria-label={replay ? 'Pausar reprodução' : 'Iniciar reprodução'}>{replay ? <Pause size={16}/> : <Play size={16}/>} {replay ? 'Pausar' : 'Reproduzir'}</button>
              <button type="button" onClick={() => {setReplay(false);setStep(0);}} aria-label="Recomeçar reprodução"><RotateCcw size={16}/> Início</button>
              <button type="button" onClick={() => setSpeed(value => value === 1 ? 2 : value === 2 ? 4 : 1)} aria-label="Velocidade da reprodução">{speed}×</button>
            </div>
            <label className="growth-replay-range">Etapa <input type="range" min={0} max={steps.length - 1} value={step} onChange={event => {setReplay(false);setStep(Number(event.target.value));}} aria-label="Selecionar etapa da jornada"/></label>
            <p className="growth-footnote">A reprodução acelera a passagem entre etapas para visualização. Os horários reais aparecem na linha do tempo.</p>
          </div>}
          <ol className="growth-timeline" aria-label="Eventos observados em ordem cronológica">
            {steps.map((item, index) => <li key={item.id} className={`${item.kind === 'sale' ? 'is-sale' : ''} ${index === step ? 'is-active' : ''} ${replay && index > step ? 'is-future' : ''}`}>
              <i />
              {index > 0 && <small className="growth-gap">Após {gapLabel(Math.max(0, item.at - steps[index - 1].at))}</small>}
              <time dateTime={new Date(item.at).toISOString()}>{new Date(item.at).toLocaleString('pt-BR')}</time>
              <h3>{item.kind === 'sale' ? 'Pagamento confirmado' : stageNames[item.event.kind]}</h3>
              {item.kind === 'sale' ? <p>{item.order.productName} · {money(item.order.amount)}</p> : <><p>{item.event.source} {item.event.medium ? '· ' + item.event.medium : ''}</p><code>{item.event.path}</code>{item.event.campaign && <small>Campanha · {item.event.campaign}</small>}</>}
            </li>)}
          </ol>
          {steps.length === 0 && <p className="growth-footnote">Ainda não há eventos observados ou pagamentos confirmados nesta jornada.</p>}
          {data.nextBefore && (
            <button disabled={loading} onClick={() => void more()}>
              Carregar contatos anteriores
            </button>
          )}
          {data.nextBefore && <p className="growth-footnote">A reprodução mostra os contatos carregados. Carregue os anteriores para ampliar a sequência.</p>}
          {data.relatedPartial && (
            <p className="growth-footnote">
              Esta jornada reúne até 20 identidades de navegador ou canal
              vinculadas ao mesmo lead.
            </p>
          )}
          {data.ordersPartial && (
            <p className="growth-footnote">
              Lista de pedidos limitada aos primeiros 100 registros vinculados.
            </p>
          )}
          {data.visitor.clientId &&
            clients.some((client) => client.id === data.visitor.clientId) && (
              <button
                className="growth-text-button"
                onClick={() => {
                  const client = clients.find(
                    (item) => item.id === data.visitor.clientId,
                  );
                  if (client) {
                    setEditingClient(client);
                    setIsModalOpen(true);
                  }
                }}
              >
                Abrir lead <ExternalLink size={14} />
              </button>
            )}
          <p className="growth-footnote">
            O histórico inclui os contatos observados nos sites cadastrados.
            Trocas de navegador ou aparelho podem gerar visitantes distintos. A
            ligação pelo link do checkout não confirma a identidade civil da
            pessoa.
          </p>
        </>
      )}
    </section>
  );
}
