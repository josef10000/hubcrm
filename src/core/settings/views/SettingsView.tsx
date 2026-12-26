import RouteDiagnostics from './RouteDiagnostics'
import React from 'react';
import { AppearanceOptions, Presets } from './AppearanceOptions';
import { SessionSettings } from './SessionSettings';
import { AppearanceProfiles } from './AppearanceProfiles';
import { defaultStyle } from '@/contexts/useAppearance';
import { usePreference } from '@/shared/experience/SectionNav';
import { ProfilePreferences } from './ProfilePreferences';
import { getThemePalette } from '@/shared/utils/themePalette';
import { useAuth } from '@auth';
import { Link, useSearchParams } from 'react-router-dom';
import { Settings, LogOut, RotateCcw, Check, Eye, Sparkles, PanelsTopLeft, Palette } from 'lucide-react';
import { useCRM } from '@crm';
import { useUI } from '@/contexts/UIContext';
import { auth, db } from '@/lib/firebase';
import { signOut } from 'firebase/auth';
import { doc, setDoc } from 'firebase/firestore';
import { SaveButton } from '@/shared/components/SaveButton';
import { usePermissions } from '@auth';

export default function SettingsView() {
  const {
    themeColor,
    setThemeColor,
    atmosphere,
    setAtmosphere,
    glassLevel,
    setGlassLevel,
    densityChoice: density,
    setDensity,
    style,
    setStyle,
  } = useUI();
  const { churnRiskDays, setChurnRiskDays, effectiveOrgId } = useCRM();

  const { hasPermission } = usePermissions();

  const { user } = useAuth();
  const [params, change] = useSearchParams();
  const tabs = [
    ['profile', 'Perfil'],
    ['appearance', 'Aparência'],
    ['experience', 'Experiência'],
    ['security', 'Segurança'],
    ['system', 'Sistema'],
  ];
  const tab = tabs.find(([id]) => id === params.get('tab'))?.[0] || 'profile';
  const snapshot = { themeColor, atmosphere, glassLevel, density, style };
  const [before, remember] = React.useState(snapshot);
  const changed = JSON.stringify(before) !== JSON.stringify(snapshot);
  const favoriteKey = 'hub.theme.favorites.' + user?.uid;
  const [favorites, setFavorites] = usePreference<string[]>(favoriteKey, []);
  const [limit, setLimit] = React.useState(churnRiskDays);
  React.useEffect(() => setLimit(churnRiskDays), [churnRiskDays]);
  const colorThemes = [
    { id: 'orange', name: 'Laranja', color: 'bg-[#f97316]' },
    { id: 'blue', name: 'Azul', color: 'bg-[#3b82f6]' },
    { id: 'green', name: 'Verde', color: 'bg-[#22c55e]' },
    { id: 'purple', name: 'Roxo', color: 'bg-[#a855f7]' },
    { id: 'rose', name: 'Rosa', color: 'bg-[#f43f5e]' },
  ];

  const aestheticThemes = [
    { id: 'cyberpunk', name: 'Cyberpunk', color: 'bg-[#00f3ff]' },
    { id: 'minimalist', name: 'Minimalista', color: 'bg-[#111827]' },
    { id: 'forest', name: 'Forest', color: 'bg-[#10b981]' },
    { id: 'nordic', name: 'Nordic', color: 'bg-[#38bdf8]' },
    { id: 'midnight', name: 'Midnight', color: 'bg-[#8b5cf6]' },
    { id: 'barbie', name: 'Barbie', color: 'bg-[#f472b6]' },
    { id: 'branco-elite', name: 'Branco Elite', color: 'bg-[#ffffff] border border-gray-300' },
    { id: 'prata-platinum', name: 'Prata Platinum', color: 'bg-[#cbd5e1]' },
    { id: 'preto-absoluto', name: 'Preto Absoluto', color: 'bg-[#000000]' },
  ];

  return (
    <div className="flex-1 overflow-y-auto p-3 md:p-6 bg-transparent custom-scrollbar relative z-10">
      <div className="max-w-5xl mx-auto">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">Configurações</h2>
        <nav className="flex flex-wrap gap-2 mb-5" aria-label="Configurações">
          {tabs.map(([id, name]) => (
            <button
              key={id}
              aria-current={tab === id ? 'page' : undefined}
              className="rounded-xl px-3 py-2 text-sm hover:bg-primary-500/10 aria-[current=page]:bg-primary-500/15 aria-[current=page]:text-primary-400"
              onClick={() => change({ tab: id })}
            >
              {name}
            </button>
          ))}
        </nav>
        <div hidden={tab !== 'profile'}>
          <ProfilePreferences key={user?.uid} />
        </div>
        {tab === 'system' && (
          <>
            <RouteDiagnostics />
            <Link className="block mb-4 text-primary-400 text-sm" to="/recovery">
              Lixeira e recuperação
            </Link>
            {hasPermission('MANAGE_SETTINGS') && (
              <div className="flex flex-wrap gap-4 mb-5 text-primary-400 text-sm">
                <Link to="/admin?tab=tags">Etiquetas</Link>
                <Link to="/admin">Configurações da operação</Link>
                <Link to="/operations?tab=health">Saúde e custos</Link>
              </div>
            )}
            {hasPermission('MANAGE_SETTINGS') && (
              <Link
                to="/operations"
                className="mb-6 block rounded-xl border border-text-muted/20 bg-surface-elevated p-4 text-text-main hover:border-primary-400"
              >
                <span className="block font-semibold">Central de IA</span>
                <span className="mt-1 block text-sm text-text-muted">
                  Gerencie Hermes, OpenCode Go, WhatsApp, tarefas e a conexão com a VPS.
                </span>
              </Link>
            )}

            {!hasPermission('MANAGE_SETTINGS') && <p>Somente administradores podem ajustar a operação.</p>}
          </>
        )}
        {(tab === 'appearance' || tab === 'experience') && (
          <div className="hub-panel p-4 md:p-8 mb-8">
            <div className="flex flex-wrap gap-3 items-center mb-5 text-xs text-text-muted">
              {[before, snapshot].map((v, i) => (
                <span className="inline-flex gap-2 items-center" key={i}>
                  <span
                    className="size-4 rounded-full"
                    style={{ background: getThemePalette(v.themeColor).primaryHex }}
                  />
                  {i ? 'Atual' : 'Anterior'} ·{' '}
                  {[...colorThemes, ...aestheticThemes].find((t) => t.id === v.themeColor)?.name}
                </span>
              ))}
              {changed && (
                <>
                  <span role="status">Salvo neste dispositivo</span>
                  <button
                    className="text-primary-400"
                    onClick={() => {
                      setThemeColor(before.themeColor);
                      setAtmosphere(before.atmosphere);
                      setGlassLevel(before.glassLevel);
                      setDensity(before.density);
                      setStyle(before.style);
                    }}
                  >
                    Desfazer ajustes
                  </button>
                  <button onClick={() => remember(snapshot)}>Manter como referência</button>
                </>
              )}
            </div>
            {tab === 'appearance' ? (
              <>
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-6 flex items-center">
                  <Settings className="mr-2 text-primary-500" size={20} />
                  Estúdio de aparência
                </h3>

                <p className="text-sm text-text-muted mb-6">
                  Personalize o clima visual do Hub. As escolhas são aplicadas na hora e salvas neste
                  dispositivo.
                </p>

                <Presets />
                <div className="grid mt-6 gap-5 lg:grid-cols-[1fr_300px]">
                  <div className="space-y-6 min-w-0">
                    <div>
                      <div className="flex items-center gap-2 mb-2">
                        <Palette size={16} className="text-primary-400" />
                        <h4 className="font-medium text-text-main">Paleta e cor de destaque</h4>
                      </div>
                      <p className="text-xs text-text-muted mb-3">
                        A cor escolhida colore ações e detalhes; sinais de sucesso, atenção e erro continuam
                        verdes, âmbar e vermelhos.
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {[...colorThemes, ...aestheticThemes]
                          .sort((a, b) => Number(favorites.includes(b.id)) - Number(favorites.includes(a.id)))
                          .map((t) => (
                            <button
                              key={t.id}
                              type="button"
                              onClick={() => setThemeColor(t.id)}
                              aria-pressed={themeColor === t.id}
                              className={`inline-flex items-center gap-2 rounded-xl px-3 py-2 text-xs transition-colors ${themeColor === t.id ? 'bg-primary-500/15 text-text-main ring-1 ring-primary-400/50' : 'bg-surface-glass/60 text-text-muted hover:text-text-main'}`}
                            >
                              <span className={`h-3 w-3 rounded-full ${t.color}`} />
                              {favorites.includes(t.id) && '★ '}
                              {t.name}
                              {themeColor === t.id && <Check size={13} className="text-primary-400" />}
                            </button>
                          ))}
                      </div>
                    </div>

                    <ChoiceGroup
                      title="Atmosfera do fundo"
                      icon={<Sparkles size={16} />}
                      value={atmosphere}
                      onChange={setAtmosphere}
                      choices={[
                        { id: 'warm', label: 'Âmbar', note: 'Carvão quente padrão' },
                        { id: 'ocean', label: 'Oceano', note: 'Azul profundo' },
                        { id: 'aurora', label: 'Aurora', note: 'Verde e violeta' },
                        { id: 'neutral', label: 'Neutro', note: 'Grafite discreto' },
                      ]}
                    />

                    <ChoiceGroup
                      title="Intensidade do vidro"
                      icon={<Eye size={16} />}
                      value={glassLevel}
                      onChange={setGlassLevel}
                      choices={[
                        { id: 'subtle', label: 'Sutil', note: 'Mais transparência' },
                        { id: 'balanced', label: 'Equilibrado', note: 'Padrão recomendado' },
                        { id: 'defined', label: 'Definido', note: 'Painéis mais visíveis' },
                      ]}
                    />

                    <button
                      className="text-xs text-primary-400"
                      onClick={() => {
                        const list = favorites.includes(themeColor)
                          ? favorites.filter((k) => k !== themeColor)
                          : [...favorites, themeColor];
                        setFavorites(list);
                      }}
                    >
                      {favorites.includes(themeColor) ? 'Remover tema dos favoritos' : 'Favoritar tema atual'}
                    </button>
                    <AppearanceOptions appearance />
                    <AppearanceProfiles colors={[...colorThemes, ...aestheticThemes].map((t) => t.id)} />
                    <button
                      type="button"
                      onClick={() => {
                        setStyle(defaultStyle);
                        setThemeColor('orange');
                        setAtmosphere('warm');
                        setGlassLevel('balanced');
                        setDensity('comfortable');
                      }}
                      className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-xs text-text-muted hover:bg-surface-glass/60 hover:text-text-main"
                    >
                      <RotateCcw size={14} /> Restaurar aparência padrão
                    </button>
                  </div>

                  <aside className="hub-panel self-start lg:sticky lg:top-5 p-4">
                    <span className="text-[10px] uppercase tracking-[.16em] text-primary-400">
                      Prévia visual
                    </span>
                    <div className="mt-3 flex items-start justify-between gap-3">
                      <div>
                        <p className="text-sm font-semibold text-text-main">Visão de operação</p>
                        <p className="mt-1 text-xs text-text-muted">Aparência aplicada no Hub</p>
                      </div>
                      <span className="rounded-lg bg-primary-500/15 p-2 text-primary-400">
                        <Sparkles size={16} />
                      </span>
                    </div>
                    <div className="mt-5">
                      <p className="text-xs text-text-muted">Exemplo de métrica</p>
                      <strong className="mt-1 block text-2xl tabular-nums text-text-main">R$ 12.480</strong>
                      <div className="mt-2 flex items-center gap-2 text-xs">
                        <span className="text-emerald-400">+12,8%</span>
                        <span className="text-text-muted">dados ilustrativos</span>
                      </div>
                    </div>
                    <div className="mt-4 h-px bg-text-muted/15" />
                    <div className="mt-3 flex flex-wrap gap-3 items-center justify-between text-xs">
                      <span className="text-text-muted">Indicador semântico</span>
                      <span className="text-emerald-400">Saudável</span>
                    </div>
                  </aside>
                </div>
              </>
            ) : (
              <div className="space-y-5">
                <h3 className="text-lg font-semibold">Experiência neste dispositivo</h3>
                <ChoiceGroup
                  title="Densidade da interface"
                  icon={<PanelsTopLeft size={16} />}
                  value={density}
                  onChange={setDensity}
                  choices={[
                    {id:'auto',label:'Automática',note:'Conforme a largura'},
                    { id: 'comfortable', label: 'Equilibrada', note: 'Respiro padrão' },
                    { id: 'spacious', label: 'Confortável', note: 'Mais espaço entre itens' },
                    { id: 'compact', label: 'Compacta', note: 'Mais conteúdo nos painéis' },
                  ]}
                />

                <button
                  className="rounded-xl bg-primary-500/15 text-primary-400 p-3 text-sm"
                  onClick={() =>
                    setStyle({
                      ...style,
                      globe: 'minimal',
                      motion: 'off',
                      particles: 'off',
                      magnify: 'none',
                      blur: '6px',
                      background: 'gradient',
                    })
                  }
                >
                  Otimizar para desempenho
                </button>
                <details className="text-sm">
                  <summary className="cursor-pointer text-primary-400">Atalhos e navegação</summary>
                  <p className="my-3">
                    <kbd>Ctrl / ⌘ + K</kbd> abre a paleta de comandos. <kbd>Esc</kbd> fecha o painel ativo.
                  </p>
                  <Link className="text-primary-400" to="/workspace">
                    Abrir Meu Espaço e organizar favoritos
                  </Link>
                </details>
                <AppearanceOptions />
              </div>
            )}
          </div>
        )}
        {tab === 'system' && hasPermission('MANAGE_SETTINGS') && (
          <div className="hub-panel p-5 mb-6">
            <div className="space-y-6">
              <div>
                <h4 className="font-medium text-text-main">Configuração operacional</h4>
                <p className="mt-1 text-sm text-text-muted">
                  O limite de atraso usado para alertas de risco de cancelamento.
                </p>
              </div>
              <div className="flex flex-wrap gap-3 items-center justify-between">
                <div>
                  <h4 className="text-gray-900 dark:text-white font-medium mb-1">
                    Risco de Cancelamento (Churn)
                  </h4>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    Dias de atraso na fatura para alertar risco
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min="1"
                    max="90"
                    value={limit}
                    onChange={(e) => setLimit(Number(e.target.value))}
                    className="w-20 px-3 py-2 bg-white dark:bg-black/20 border border-gray-300 dark:border-white/10 text-gray-900 dark:text-white rounded-xl focus:ring-2 focus:ring-primary-500 outline-none text-center"
                  />
                  <span className="text-sm text-gray-500 dark:text-gray-400">dias</span>
                </div>
              </div>

              <div className="h-px bg-gray-200 dark:bg-white/10 w-full"></div>

              <div className="flex flex-wrap items-center gap-2 justify-end">
                {limit !== churnRiskDays && (
                  <span role="status" className="text-xs mr-3">
                    Alteração pendente
                  </span>
                )}
                <SaveButton
                  disabled={!Number.isInteger(limit) || limit < 1 || limit > 90 || limit === churnRiskDays}
                  onClick={async () => {
                    if (!effectiveOrgId) return;
                    await setDoc(
                      doc(db, 'organizations', effectiveOrgId, 'settings', 'preferences'),
                      { churnRiskDays: limit },
                      { merge: true },
                    );
                    setChurnRiskDays(limit);
                  }}
                  className="px-6 py-2 bg-primary-500 text-white rounded-xl font-bold hover:bg-primary-600 transition-all"
                >
                  Salvar limite de atraso
                </SaveButton>
              </div>
            </div>
          </div>
        )}
        {tab === 'security' && (
          <>
            <SessionSettings />
            <div className="bg-red-500/5 backdrop-blur-xl border border-red-500/20 rounded-3xl p-8 shadow-lg mb-8">
              <h3 className="text-lg font-semibold text-red-500 mb-6 flex items-center">
                <LogOut className="mr-2" size={20} />
                Conta
              </h3>
              <div className="flex flex-wrap gap-3 items-center justify-between">
                <div>
                  <p className="text-gray-900 dark:text-white font-medium">Sair do Sistema</p>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    Encerre sua sessão atual com segurança
                  </p>
                </div>
                <button
                  onClick={() => signOut(auth)}
                  className="flex items-center gap-2 px-6 py-3 bg-red-500 hover:bg-red-600 text-white rounded-2xl transition-all font-bold shadow-lg shadow-red-500/20 active:scale-95"
                >
                  <LogOut size={18} />
                  Sair da Conta
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function ChoiceGroup<T extends string>({
  title,
  icon,
  value,
  onChange,
  choices,
}: {
  title: string;
  icon: React.ReactNode;
  value: T;
  onChange: (value: T) => void;
  choices: Array<{ id: T; label: string; note: string }>;
}) {
  return (
    <section>
      <div className="flex items-center gap-2 mb-2 text-primary-400">
        {icon}
        <h4 className="font-medium text-text-main">{title}</h4>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2">
        {choices.map((choice) => (
          <button
            key={choice.id}
            type="button"
            onClick={() => onChange(choice.id)}
            aria-pressed={value === choice.id}
            className={`rounded-xl px-3 py-2.5 text-left transition-colors ${value === choice.id ? 'bg-primary-500/15 ring-1 ring-primary-400/50' : 'bg-surface-glass/50 hover:bg-surface-glass/80'}`}
          >
            <span className="block text-xs font-medium text-text-main">{choice.label}</span>
            <span className="mt-1 block text-[11px] text-text-muted">{choice.note}</span>
          </button>
        ))}
      </div>
    </section>
  );
}
