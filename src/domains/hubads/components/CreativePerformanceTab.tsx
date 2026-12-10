import { Calculator } from 'lucide-react';
import type { CreativeEntity } from '../entities/creative.entity';
import { HubSelect } from '@/shared/components/HubSelect';

interface CreativePerformanceTabProps {
  investment: number; setInvestment: (value: number) => void;
  impressions: number; setImpressions: (value: number) => void;
  clicks: number; setClicks: (value: number) => void;
  conversions: number; setConversions: (value: number) => void;
  revenue: number; setRevenue: (value: number) => void;
  ctr: number; cpc: number; cpl: number; roas: number;
  formatCurrency: (value: number) => string;
  score: CreativeEntity['score']; setScore: (value: CreativeEntity['score']) => void;
  notes: string; setNotes: (value: string) => void;
}

export function CreativePerformanceTab({ investment, setInvestment, impressions, setImpressions, clicks, setClicks, conversions, setConversions, revenue, setRevenue, ctr, cpc, cpl, roas, formatCurrency, score, setScore, notes, setNotes }: CreativePerformanceTabProps) {
  return (
            <div className="space-y-6">
              {/* Entradas financeiras manuais */}
              <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">Investimento (R$)</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={investment}
                    onChange={(e) => setInvestment(Number(e.target.value))}
                    className="w-full px-4 py-3 bg-[#0d1117] border border-white/10 rounded-xl text-white font-mono focus:outline-none focus:border-primary-500 transition-colors"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">Impressões</label>
                  <input
                    type="number"
                    min="0"
                    value={impressions}
                    onChange={(e) => setImpressions(Number(e.target.value))}
                    className="w-full px-4 py-3 bg-[#0d1117] border border-white/10 rounded-xl text-white font-mono focus:outline-none focus:border-primary-500 transition-colors"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">Cliques</label>
                  <input
                    type="number"
                    min="0"
                    value={clicks}
                    onChange={(e) => setClicks(Number(e.target.value))}
                    className="w-full px-4 py-3 bg-[#0d1117] border border-white/10 rounded-xl text-white font-mono focus:outline-none focus:border-primary-500 transition-colors"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">Leads (Manuais)</label>
                  <input
                    type="number"
                    min="0"
                    value={conversions}
                    onChange={(e) => setConversions(Number(e.target.value))}
                    placeholder="Caso não use rastreio"
                    className="w-full px-4 py-3 bg-[#0d1117] border border-white/10 rounded-xl text-white font-mono focus:outline-none focus:border-primary-500 transition-colors"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">Receita (R$)</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={revenue}
                    onChange={(e) => setRevenue(Number(e.target.value))}
                    placeholder="Faturamento manual"
                    className="w-full px-4 py-3 bg-[#0d1117] border border-white/10 rounded-xl text-white font-mono focus:outline-none focus:border-primary-500 transition-colors"
                  />
                </div>
              </div>

              {/* Box de métricas calculadas em tempo real */}
              <div className="bg-[#0c1017] border border-white/10 rounded-2xl p-5">
                <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-4 flex items-center gap-1.5">
                  <Calculator className="w-4 h-4 text-primary-400" />
                  Métricas Calculadas em Tempo Real
                </h4>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                  <div className="p-3 bg-slate-900/60 rounded-xl border border-white/5 text-left">
                    <span className="text-[10px] text-gray-500 block uppercase font-bold tracking-wide">CTR</span>
                    <span className="text-lg font-bold text-white font-mono">{ctr.toFixed(2)}%</span>
                  </div>
                  <div className="p-3 bg-slate-900/60 rounded-xl border border-white/5 text-left">
                    <span className="text-[10px] text-gray-500 block uppercase font-bold tracking-wide">CPC</span>
                    <span className="text-lg font-bold text-white font-mono">{formatCurrency(cpc)}</span>
                  </div>
                  <div className="p-3 bg-slate-900/60 rounded-xl border border-white/5 text-left">
                    <span className="text-[10px] text-gray-500 block uppercase font-bold tracking-wide">CPL</span>
                    <span className="text-lg font-bold text-white font-mono">{formatCurrency(cpl)}</span>
                  </div>
                  <div className="p-3 bg-slate-900/60 rounded-xl border border-white/5 text-left">
                    <span className="text-[10px] text-gray-500 block uppercase font-bold tracking-wide">ROAS</span>
                    <span className={`text-lg font-bold font-mono ${roas >= 2 ? 'text-emerald-400' : roas > 0 ? 'text-amber-400' : 'text-white'}`}>
                      {roas.toFixed(2)}x
                    </span>
                  </div>
                </div>
              </div>

              {/* Avaliação e Notas */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-4 border-t border-white/5">
                <div>
                  <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">Classificação de Sucesso</label>
                  <HubSelect
                    value={score}
                    onChange={(e: any) => setScore(e.target.value)}
                    className="w-full px-4 py-3 bg-[#0d1117] border border-white/10 rounded-xl text-white focus:outline-none focus:border-primary-500 transition-colors"
                  >
                    <option value="pending">Pendente de Análise (Pending)</option>
                    <option value="success">Criativo Vencedor (🟢 Success)</option>
                    <option value="average">Criativo Mediano (🟡 Average)</option>
                    <option value="failure">Criativo Ruim (🔴 Failure)</option>
                  </HubSelect>
                </div>

                <div className="md:col-span-2">
                  <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">Notas / Observações / Aprendizados</label>
                  <textarea
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    rows={3}
                    placeholder="Pontos positivos, negativos, feedbacks dos clientes no anúncio..."
                    className="w-full px-4 py-3 bg-[#0d1117] border border-white/10 rounded-xl text-white focus:outline-none focus:border-primary-500 transition-colors resize-y"
                  />
                </div>
              </div>
            </div>
  );
}
