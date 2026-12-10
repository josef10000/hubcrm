import React, { useState, useEffect } from 'react';
import {
  DollarSign, TrendingUp, ShieldAlert, Award,
  HelpCircle, Percent, ArrowRight, RefreshCw, Calculator,
  TrendingDown, CheckCircle, Info, Sparkles
} from 'lucide-react';
import { db } from '@/lib/firebase';
import { collection, query, where, onSnapshot, doc, setDoc } from 'firebase/firestore';
import { Building, Save, Settings, Pencil, Lock, Unlock } from 'lucide-react';
import { SaveButton } from '@/shared/components/SaveButton';
import { HubSelect } from '@/shared/components/HubSelect';

interface CFOSimulatorProps {
  effectiveOrgId: string;
}

export default function CFOSimulator({ effectiveOrgId }: CFOSimulatorProps) {

  // Dados Financeiros Reais do CRM
  const [realCash, setRealCash] = useState(0);
  const [realMRR, setRealMRR] = useState(0);

  // Estados Editáveis para Simulação
  const [simulatedCash, setSimulatedCash] = useState(0);
  const [simulatedMRR, setSimulatedMRR] = useState(0);

  const [companyRegime, setCompanyRegime] = useState<'SIMPLES_III' | 'SIMPLES_V' | 'LUCRO_PRESUMIDO'>('SIMPLES_III');

  // Configurações Fiscais Oficiais (Salvas no Firestore para DRE e Financeiro real)
  const [officialRegime, setOfficialRegime] = useState<'Simples Nacional III' | 'Simples Nacional V' | 'Lucro Presumido' | 'MEI'>('Simples Nacional III');
  const [officialPorte, setOfficialPorte] = useState<'MEI' | 'ME' | 'EPP' | 'LTDA'>('LTDA');
  const [isOfficialLocked, setIsOfficialLocked] = useState<boolean>(true);

  // Estados de Simulação do Sócio / Pró-labore
  const [socioNet, setSocioNet] = useState<number>(6000);
  const [priorFactorRAmount, setPriorFactorRAmount] = useState<number>(0);

  // Carrega Caixa e MRR reais do Firebase e preferências tributárias oficiais
  useEffect(() => {
    if (!effectiveOrgId) return;

    // Assina transações para calcular Caixa atual
    const qTrans = query(collection(db, 'organizations', effectiveOrgId, 'transactions'));
    const unsubTrans = onSnapshot(qTrans, (snap) => {
      let income = 0;
      let expense = 0;
      snap.docs.forEach(doc => {
        const data = doc.data();
        if (data.type === 'INCOME') {
          income += data.amount || 0;
        } else if (data.type === 'EXPENSE') {
          expense += data.amount || 0;
        }
      });
      const balance = income - expense;
      setRealCash(balance);
      setSimulatedCash(balance);
    });

    // Assina clientes para calcular MRR real
    const qClients = query(collection(db, 'organizations', effectiveOrgId, 'clients'), where('status', '==', 'Ativo'));
    const unsubClients = onSnapshot(qClients, (snap) => {
      let mrrSum = 0;
      snap.docs.forEach(doc => {
        const c = doc.data();
        let price = 0;
        if (c.plan === 'PLATINUM') price = 997;
        else if (c.plan === 'GOLD') price = 497;
        else if (c.plan === 'BRONZE') price = 197;
        else price = Number(c.customPrice) || 0;

        if (c.billingCycle === 'YEARLY') {
          mrrSum += price / 12;
        } else {
          mrrSum += price;
        }
      });
      setRealMRR(mrrSum);
      setSimulatedMRR(mrrSum);
    });

    // Assina preferências fiscais oficiais da empresa
    const prefRef = doc(db, 'organizations', effectiveOrgId, 'settings', 'preferences');
    const unsubPref = onSnapshot(prefRef, (snap) => {
      if (snap.exists()) {
        const data = snap.data();
        let hasData = false;
        if (data.companyRegime) {
          setOfficialRegime(data.companyRegime);
          hasData = true;
          // Inicializa a simulação para coincidir com o regime oficial
          setCompanyRegime(
            data.companyRegime === 'Simples Nacional V'
              ? 'SIMPLES_V'
              : data.companyRegime === 'Lucro Presumido'
                ? 'LUCRO_PRESUMIDO'
                : 'SIMPLES_III'
          );
        }
        if (data.companyPorte) {
          setOfficialPorte(data.companyPorte);
          hasData = true;
        }

        // Se já existem preferências salvas, inicia bloqueado para evitar cliques acidentais
        setIsOfficialLocked(hasData);
      } else {
        setIsOfficialLocked(false);
      }
    });

    return () => {
      unsubTrans();
      unsubClients();
      unsubPref();
    };
  }, [effectiveOrgId]);

  const handleSaveOfficialConfig = async () => {
    const prefRef = doc(db, 'organizations', effectiveOrgId, 'settings', 'preferences');
    await setDoc(prefRef, {
      companyRegime: officialRegime,
      companyPorte: officialPorte,
      updatedAt: Date.now()
    }, { merge: true });

    // Pequeno atraso para a animação do botão ser percebida antes de fechar/travar
    setTimeout(() => {
      setIsOfficialLocked(true);
    }, 1000);
  };

  // --- MOTOR DE CÁLCULO BRASILEIRO VIGENTE (Gross-up e Encargos) ---

  // Teto INSS 2026/vigente aproximado
  const TETO_INSS = 7786.02;

  // --- MOTOR DE PRÓ-LABORE & FATOR R ---
  const getSocioDetails = (netSocio: number) => {
    // Sócio desconta 11% de INSS retido (limitado ao teto) + IRRF progressivo
    let gross = netSocio;
    const tolerance = 0.01;
    const maxIterations = 100;

    for (let i = 0; i < maxIterations; i++) {
      // INSS Sócio é 11% fixo limitado ao Teto do INSS
      const inss = Math.min(gross * 0.11, TETO_INSS * 0.11);

      // IRRF Progressivo
      const baseIrrf = gross - inss;
      let irrf = 0;
      if (baseIrrf <= 2259.20) {
        irrf = 0;
      } else if (baseIrrf <= 2828.65) {
        irrf = (baseIrrf * 0.075) - 169.44;
      } else if (baseIrrf <= 3751.05) {
        irrf = (baseIrrf * 0.15) - 381.44;
      } else if (baseIrrf <= 4664.68) {
        irrf = (baseIrrf * 0.225) - 662.77;
      } else {
        irrf = (baseIrrf * 0.275) - 896.00;
      }
      irrf = Math.max(0, irrf);

      const calculatedNet = gross - inss - irrf;
      const diff = netSocio - calculatedNet;
      if (Math.abs(diff) < tolerance) {
        break;
      }
      gross += diff;
    }

    const inssRetido = Math.min(gross * 0.11, TETO_INSS * 0.11);
    const baseIrrf = gross - inssRetido;
    let irrfRetido = 0;
    if (baseIrrf <= 2259.20) irrfRetido = 0;
    else if (baseIrrf <= 2828.65) irrfRetido = (baseIrrf * 0.075) - 169.44;
    else if (baseIrrf <= 3751.05) irrfRetido = (baseIrrf * 0.15) - 381.44;
    else if (baseIrrf <= 4664.68) irrfRetido = (baseIrrf * 0.225) - 662.77;
    else irrfRetido = (baseIrrf * 0.275) - 896.00;
    irrfRetido = Math.max(0, irrfRetido);

    // INSS Patronal de Pró-labore para Lucro Presumido
    let inssPatronal = 0;
    if (companyRegime === 'LUCRO_PRESUMIDO') {
      inssPatronal = gross * 0.20; // 20% sobre pró-labore
    }

    const custoTotalEmpresa = gross + inssPatronal;

    return {
      gross,
      inssRetido,
      irrfRetido,
      inssPatronal,
      custoTotalEmpresa
    };
  };

  const socio = getSocioDetails(socioNet);

  // Fator R usa a remuneração elegível informada e o pró-labore simulado.
  const simulatedPayrollTotal = priorFactorRAmount + socio.gross;
  const faturamentoAnual = simulatedMRR * 12;
  const fatorRPercentage = faturamentoAnual > 0 ? (simulatedPayrollTotal / simulatedMRR) * 100 : 0;
  const isFatorREligible = fatorRPercentage >= 28;

  return (
    <div className="space-y-8 animate-in slide-in-from-bottom duration-500">
      {/* Seção 0: Configuração Fiscal Oficial (Persistida para DRE e Financeiro real) */}
      <div className="bg-gradient-to-r from-[#1e293b]/80 to-[#0f172a]/80 backdrop-blur-xl border border-primary-500/20 rounded-[2.5rem] p-6 shadow-2xl text-left relative overflow-hidden group">
        <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:rotate-12 transition-transform text-white">
          <Settings size={100} />
        </div>

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
          <div className="space-y-1">
            <div className="flex items-center space-x-2">
              <Building className="text-primary-500" size={20} />
              <h3 className="text-base font-black text-white uppercase tracking-wider">
                Configuração Fiscal Oficial da Empresa
              </h3>
            </div>
            <p className="text-xs text-gray-400">
              Esses dados orientam o planejamento tributário da empresa e do pró-labore do proprietário.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <div className="space-y-1">
              <span className="text-[10px] font-black uppercase text-gray-500 block ml-1">Porte Jurídico</span>
              <HubSelect
                disabled={isOfficialLocked}
                value={officialPorte}
                onChange={e => setOfficialPorte(e.target.value as any)}
                className="bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-xs text-gray-200 focus:outline-none focus:border-primary-500 font-bold cursor-pointer mt-1 disabled:opacity-60 disabled:cursor-not-allowed transition-all"
              >
                <option value="MEI" className="bg-[#0f1117] text-white">MEI (Microempreendedor Individual)</option>
                <option value="ME" className="bg-[#0f1117] text-white">ME (Microempresa)</option>
                <option value="EPP" className="bg-[#0f1117] text-white">EPP (Empresa de Pequeno Porte)</option>
                <option value="LTDA" className="bg-[#0f1117] text-white">LTDA / S.A. (Sociedade Limitada)</option>
              </HubSelect>
            </div>

            <div className="space-y-1">
              <span className="text-[10px] font-black uppercase text-gray-500 block ml-1">Regime Fiscal</span>
              <HubSelect
                disabled={isOfficialLocked}
                value={officialRegime}
                onChange={e => setOfficialRegime(e.target.value as any)}
                className="bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-xs text-gray-200 focus:outline-none focus:border-primary-500 font-bold cursor-pointer mt-1 disabled:opacity-60 disabled:cursor-not-allowed transition-all"
              >
                <option value="MEI" className="bg-[#0f1117] text-white">MEI (DAS Fixo Mensal)</option>
                <option value="Simples Nacional III" className="bg-[#0f1117] text-white">Simples Nacional - Anexo III (6%)</option>
                <option value="Simples Nacional V" className="bg-[#0f1117] text-white">Simples Nacional - Anexo V (15.5%)</option>
                <option value="Lucro Presumido" className="bg-[#0f1117] text-white">Lucro Presumido (~15% total)</option>
              </HubSelect>
            </div>

            {isOfficialLocked ? (
              <button
                type="button"
                onClick={() => setIsOfficialLocked(false)}
                className="md:mt-5 flex items-center gap-1.5 px-5 py-2.5 bg-white/5 hover:bg-white/10 border border-white/10 text-white rounded-xl text-xs font-black uppercase shadow-lg hover:shadow-xl active:scale-95 transition-all cursor-pointer"
                title="Editar Configuração Fiscal"
              >
                <Pencil size={14} className="text-primary-500" />
                <span>Editar</span>
              </button>
            ) : (
              <SaveButton
                onClick={handleSaveOfficialConfig}
                className="md:mt-5 flex items-center gap-1.5 px-5 py-2.5 bg-primary-500 hover:bg-primary-600 text-white rounded-xl text-xs font-black uppercase shadow-lg shadow-primary-500/20 active:scale-95 cursor-pointer"
              >
                Salvar Oficial
              </SaveButton>
            )}
          </div>
        </div>
      </div>

      {/* 1. Indicadores de Saúde Financeira do CRM */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Caixa da Empresa */}
        <div className="bg-white/5 border border-white/10 rounded-3xl p-6 shadow-xl text-left relative overflow-hidden group">
          <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:scale-110 transition-transform text-white">
            <DollarSign size={80} />
          </div>
          <span className="text-[10px] font-black uppercase tracking-widest text-gray-500 mb-1 block">Saldo em Caixa Real (CRM)</span>
          <h3 className="text-3xl font-black font-mono tracking-tight text-white mb-2">
            R$ {realCash.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
          </h3>
          <div className="flex items-center gap-2 mt-4 bg-white/5 p-2 rounded-xl border border-white/5">
            <span className="text-[10px] text-gray-400 font-bold uppercase">Simular Caixa:</span>
            <input
              type="number"
              value={simulatedCash}
              onChange={e => setSimulatedCash(Number(e.target.value))}
              className="bg-transparent border-none text-xs text-primary-400 font-bold font-mono focus:outline-none w-full"
            />
          </div>
        </div>

        {/* MRR Recorrente */}
        <div className="bg-white/5 border border-white/10 rounded-3xl p-6 shadow-xl text-left relative overflow-hidden group">
          <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:scale-110 transition-transform text-white">
            <TrendingUp size={80} />
          </div>
          <span className="text-[10px] font-black uppercase tracking-widest text-gray-500 mb-1 block">MRR Recorrente Real (CRM)</span>
          <h3 className="text-3xl font-black font-mono tracking-tight text-primary-500 mb-2">
            R$ {realMRR.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
          </h3>
          <div className="flex items-center gap-2 mt-4 bg-white/5 p-2 rounded-xl border border-white/5">
            <span className="text-[10px] text-gray-400 font-bold uppercase">Simular MRR:</span>
            <input
              type="number"
              value={simulatedMRR}
              onChange={e => setSimulatedMRR(Number(e.target.value))}
              className="bg-transparent border-none text-xs text-primary-400 font-bold font-mono focus:outline-none w-full"
            />
          </div>
        </div>

        {/* Seletor de Regime Tributário */}
        <div className="bg-white/5 border border-white/10 rounded-3xl p-6 shadow-xl text-left flex flex-col justify-between">
          <div>
            <span className="text-[10px] font-black uppercase tracking-widest text-gray-500 mb-1 block">Enquadramento Tributário da Empresa</span>
            <HubSelect
              value={companyRegime}
              onChange={e => setCompanyRegime(e.target.value as any)}
              className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-gray-200 focus:outline-none focus:border-primary-500 transition-all font-bold cursor-pointer mt-2"
            >
              <option value="SIMPLES_III" className="bg-[#0f1117] text-white">Simples Nacional - Anexo III (6%)</option>
              <option value="SIMPLES_V" className="bg-[#0f1117] text-white">Simples Nacional - Anexo V (15.5%)</option>
              <option value="LUCRO_PRESUMIDO" className="bg-[#0f1117] text-white">Lucro Presumido (~15%)</option>
            </HubSelect>
          </div>
          <p className="text-[10px] text-gray-500 leading-tight mt-4">
            * O regime tributário da empresa impacta diretamente a taxa de INSS Patronal incidente sobre a contratação (20% no Lucro Presumido).
          </p>
        </div>
      </div>

      <div className="text-center text-xs font-bold uppercase tracking-widest text-gray-500">Planejamento de pró-labore do proprietário</div>

      {/* 4. Área 2: Simulador de Pró-labore */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 text-left">
          {/* Coluna Esquerda: Configurador de Pró-labore */}
          <div className="lg:col-span-5 bg-black/40 backdrop-blur-xl border border-gray-200 dark:border-white/10 rounded-[2.5rem] p-8 shadow-xl space-y-6">
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <Sparkles className="text-primary-500" size={20} />
              Configurar Retirada de Pró-labore
            </h3>

            {/* Salário Líquido Sócio */}
            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <label className="text-xs font-bold text-gray-400 uppercase">Valor Líquido Desejado no Bolso</label>
                <span className="text-sm font-black font-mono text-primary-400">
                  R$ {socioNet.toLocaleString('pt-BR')}
                </span>
              </div>
              <input
                type="range"
                min="0"
                max="35000"
                step="100"
                value={socioNet}
                onChange={e => setSocioNet(Number(e.target.value))}
                className="w-full h-2 bg-white/5 rounded-lg appearance-none cursor-pointer accent-primary-500 focus:outline-none"
              />
              <div className="flex gap-2 items-center bg-white/5 p-2 rounded-xl border border-white/5 mt-1">
                <span className="text-xs text-gray-500 font-bold uppercase">Editar valor:</span>
                <input
                  type="number"
                  value={socioNet}
                  onChange={e => setSocioNet(Number(e.target.value))}
                  className="bg-transparent border-none text-xs text-white font-mono font-bold focus:outline-none w-full"
                />
              </div>
            </div>

            <hr className="border-white/5" />

            {/* Parametrização para Fator R */}
            {companyRegime === 'SIMPLES_V' && (
              <div className="space-y-4">
                <div className="p-4 bg-amber-500/10 border border-amber-500/20 text-amber-500 rounded-2xl text-xs font-bold">
                  ⚠️ Sua empresa está configurada no **Simples Anexo V**. Podemos atingir os **28% de Fator R** para migrar para o **Anexo III (6%)** de imposto corporativo!
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-bold text-gray-400 uppercase block">Outras remunerações elegíveis acumuladas (média mensal):</label>
                  <div className="flex items-center bg-white/5 border border-white/10 rounded-xl px-3 py-2 max-w-full">
                    <span className="text-xs text-gray-500 font-bold mr-1">R$</span>
                    <input
                      type="number"
                      value={priorFactorRAmount}
                      onChange={e => setPriorFactorRAmount(Number(e.target.value))}
                      className="bg-transparent border-none text-sm text-white font-mono focus:outline-none w-full font-bold"
                      placeholder="Outras remunerações elegíveis já informadas..."
                    />
                  </div>
                </div>
              </div>
            )}

            <div className="p-4 bg-white/5 rounded-2xl border border-white/5 text-[10px] text-gray-500 leading-relaxed">
              <strong>Entenda as Regras de Pró-labore:</strong><br />
              O pró-labore é a remuneração do sócio-administrador. A estimativa considera INSS e IRRF; valide os valores e o enquadramento com sua contabilidade.
            </div>
          </div>

          {/* Coluna Direita: Demonstrativo Tributário do Sócio e Fator R */}
          <div className="lg:col-span-7 space-y-6">
            {/* Ficha Técnica Detalhada: Pró-labore */}
            <div className="bg-black/40 backdrop-blur-xl border border-gray-200 dark:border-white/10 rounded-[2.5rem] p-8 shadow-xl text-xs space-y-4">
              <h3 className="text-sm font-black uppercase text-gray-400 tracking-wider mb-2 flex items-center gap-1.5">
                <Info size={16} className="text-primary-500" /> Detalhamento de Tributos do Pró-labore
              </h3>
              <div className="grid grid-cols-2 gap-x-8 gap-y-2 text-left leading-relaxed">
                <div className="flex justify-between border-b border-white/5 py-1">
                  <span className="text-gray-400">Pró-labore Bruto Calculado:</span>
                  <span className="font-bold font-mono text-white">R$ {socio.gross.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</span>
                </div>
                <div className="flex justify-between border-b border-white/5 py-1">
                  <span className="text-gray-400">INSS Retido (11% - Limitado ao teto):</span>
                  <span className="font-bold font-mono text-rose-400">- R$ {socio.inssRetido.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</span>
                </div>
                <div className="flex justify-between border-b border-white/5 py-1">
                  <span className="text-gray-400">IRRF Retido (Tabela Progressiva):</span>
                  <span className="font-bold font-mono text-rose-400">- R$ {socio.irrfRetido.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</span>
                </div>
                <div className="flex justify-between border-b border-white/5 py-1">
                  <span className="text-gray-400">Retirada Líquida no Bolso (Sócio):</span>
                  <span className="font-black font-mono text-emerald-400">R$ {socioNet.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</span>
                </div>
              </div>

              {companyRegime === 'LUCRO_PRESUMIDO' && (
                <div className="mt-4 pt-2 border-t border-white/5">
                  <h4 className="text-[10px] font-black uppercase text-gray-500 tracking-wider mb-2">Encargo da Empresa sobre o Pró-labore</h4>
                  <div className="grid grid-cols-2 gap-x-8 gap-y-2 leading-relaxed">
                    <div className="flex justify-between border-b border-white/5 py-1">
                      <span className="text-gray-400">INSS Patronal (20% s/ Pró-labore):</span>
                      <span className="font-bold font-mono text-white">R$ {socio.inssPatronal.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</span>
                    </div>
                  </div>
                </div>
              )}

              <div className="flex justify-between font-bold text-primary-400 border-t border-white/5 pt-3">
                <span>CUSTO MENSAL TOTAL PARA A EMPRESA:</span>
                <span className="font-mono">R$ {socio.custoTotalEmpresa.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</span>
              </div>
            </div>

            {/* Calculadora do Fator R (Apenas se Simples Nacional V) */}
            {companyRegime === 'SIMPLES_V' && (
              <div className="bg-black/40 backdrop-blur-xl border border-gray-200 dark:border-white/10 rounded-[2.5rem] p-8 shadow-xl text-left space-y-4">
                <h3 className="text-sm font-black uppercase text-gray-400 tracking-wider mb-2 flex items-center gap-1.5">
                  <Percent size={16} className="text-primary-500" /> Diagnóstico de Fator R (Simples Nacional)
                </h3>

                <div className="space-y-4">
                  <div className="flex justify-between text-xs font-bold">
                    <span>Base mensal estimada para o Fator R:</span>
                    <span className="font-mono text-white">
                      R$ {simulatedPayrollTotal.toLocaleString('pt-BR')} / R$ {simulatedMRR.toLocaleString('pt-BR')} (Mensal)
                    </span>
                  </div>

                  {/* Barra de Progresso Fator R */}
                  <div className="space-y-2">
                    <div className="flex justify-between text-xs">
                      <span className="text-gray-400 font-bold">Meta de Fator R (Mínimo 28%):</span>
                      <span className={`font-black font-mono ${isFatorREligible ? 'text-emerald-500' : 'text-amber-500'}`}>
                        {fatorRPercentage.toFixed(1)}% / 28.0%
                      </span>
                    </div>
                    <div className="w-full h-4 bg-white/5 rounded-full overflow-hidden relative">
                      <div
                        style={{ width: `${Math.min(fatorRPercentage, 100)}%` }}
                        className={`h-full rounded-full transition-all duration-500 ${
                          isFatorREligible
                            ? 'bg-gradient-to-r from-emerald-600 to-emerald-400'
                            : 'bg-gradient-to-r from-amber-600 to-amber-400'
                        }`}
                      />
                      <div className="absolute top-0 bottom-0 left-[28%] w-0.5 bg-rose-500 z-10" title="Linha de corte: 28%" />
                    </div>
                  </div>

                  {/* Alerta de Elegibilidade */}
                  {isFatorREligible ? (
                    <div className="p-4 bg-emerald-500/5 border border-emerald-500/20 text-emerald-400 rounded-2xl text-xs font-bold flex items-start gap-2">
                      <CheckCircle size={16} className="shrink-0 mt-0.5" />
                      <div>
                        <span>🎉 FATOR R ALCANÇADO!</span>
                        <p className="text-[10px] text-emerald-500/80 font-normal leading-tight mt-1">
                          A proporção de remuneração elegível atingiu {fatorRPercentage.toFixed(1)}%. Com isso, a sua empresa pode tributar os serviços no **Anexo III (alíquota inicial de 6%)** ao invés do Anexo V (15.5%), gerando uma economia de **9.5% de imposto** sobre todo o seu faturamento mensal!
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div className="p-4 bg-amber-500/5 border border-amber-500/20 text-amber-500 rounded-2xl text-xs font-bold flex items-start gap-2">
                      <Info size={16} className="shrink-0 mt-0.5 animate-pulse" />
                      <div>
                        <span>⚠️ FATOR R ABAIXO DO MÍNIMO ({fatorRPercentage.toFixed(1)}%)</span>
                        <p className="text-[10px] text-amber-500/80 font-normal leading-tight mt-1">
                          O simulador estima a diferença de remuneração elegível necessária para atingir a meta de 28%. Use o resultado como referência para conversar com sua contabilidade.
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
    </div>
  );
}
