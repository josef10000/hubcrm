import { hubMotion } from '@shared/motion/hubMotion';
import { navGroups } from '@/constants/navigation';
import { directory } from '@/app/explore/directory';
import { score188, personal188, finance188, fiscal188 } from '../search188';
import { useCatalog188 } from './useCatalog188';
import { intent } from './commandIntent';
import { useHubPrivacy } from '@/shared/hooks/useHubPrivacy';
import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@auth';
import { useUI } from '@/contexts/UIContext';
import { useCRM } from '@crm';
import { useClients } from '@/hooks/queries/useClients';
import { usePermissions } from '@auth';
import { useOrgQueryScope } from '@/hooks/queries/useOrgQueryScope';
import { RecordPreview, type RecordPreviewData } from './RecordPreview';
import { AppPermission } from '@/constants/permissions';
import {
  Search,
  LayoutDashboard,
  MessageSquare,
  LifeBuoy,
  Calendar,
  Users,
  LineChart,
  DollarSign,
  Compass,
  Package,
  ShieldAlert,
  Bell,
  Settings,
  User,
  BookOpen,
  Lightbulb,
  Map as MapIcon,
  CreditCard,
  Wallet,
  UserCheck,
  Target,
  Sparkles,
  Gamepad2,
  ShoppingBag,
  Store,
  LayoutTemplate,
  Info,
  FlaskConical,
  GitFork,
  Tv,
  LayoutGrid,
  Bot,
} from 'lucide-react';

interface CommandItem {
  keywords?: string;
  id: string;
  name: string;
  description: string;
  path?: string;
  newTab?: boolean;
  onSelect?: () => void;
  shortcut: string;
  icon: React.ComponentType<any>;
  permission?: AppPermission;
  ownerOnly?: boolean;
}

export function CommandPalette() {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const navigate = useNavigate();
  const { userProfile } = useAuth();
  const { hasPermission } = usePermissions();
  const { themeColor, setIsModalOpen, focusMode, setFocusMode } = useUI();
  const { setEditingClient, offers, setEditingOffer, setIsOfferModalOpen } = useCRM();
  const masked = useHubPrivacy();
  const { isOwner } = useOrgQueryScope();
  const [preview, setPreview] = useState<RecordPreviewData | null>(null);
  const { data: clients = [] } = useClients();
  const inputRef = useRef<HTMLInputElement>(null);
  const paletteRef = useRef<HTMLDivElement>(null);

  const openPalette = (initialSearch = '') => {
    setIsOpen(true);
    setSearch(initialSearch);
    setSelectedIndex(0);
    setTimeout(() => inputRef.current?.focus(), 50);
  };

  // Lista de destinos completa e detalhada baseada nas rotas internas
  const allDestinations: CommandItem[] = useMemo(
    () => [
      {
        id: 'vault19',
        ownerOnly: true,
        name: 'Cofre',
        description: 'Abrir cofre de credenciais',
        path: '/operations?tab=secrets',
        icon: ShieldAlert,
        shortcut: 'hs',
      },
      {
        id: 'agent19',
        ownerOnly: true,
        name: 'Abrir agentes',
        description: 'Equipe, funções e ferramentas',
        path: '/operations?tab=agents',
        icon: Bot,
        shortcut: 'ag',
      },
      {
        id: 'commerce19',
        permission: 'MANAGE_SETTINGS',
        name: 'Cadastrar produto físico',
        description: 'Novo produto no E Commerce',
        path: '/ecommerce?action=new-product',
        icon: Store,
        shortcut: 'pf',
      },
      {
        id: 'expense19',
        name: 'Registrar despesa',
        description: 'Novo lançamento pessoal',
        path: '/personal-finance?action=expense',
        icon: Wallet,
        shortcut: 'de',
      },
      {
        id: 'funnel19',
        name: 'Criar funil',
        description: 'Novo projeto no Arquiteto',
        path: '/funnels?action=create',
        icon: GitFork,
        shortcut: 'nf',
      },
      {
        ownerOnly: true,
        id: 'media',
        name: 'Mídia',
        description: 'Administração de mídia, VPS e Storage Box',
        path: '/media',
        icon: Tv,
        shortcut: 'hm',
      },
      {
        ownerOnly: true,
        id: 'media-infra',
        name: 'Infraestrutura de mídia',
        description: 'VPS e serviços',
        path: '/media/infra',
        icon: Tv,
        shortcut: 'hmi',
      },
      {
        ownerOnly: true,
        id: 'media-jobs',
        name: 'Processamento de mídia',
        description: 'DaVinci e fila de importação',
        path: '/media/processing',
        icon: LayoutGrid,
        shortcut: 'hmp',
      },
      {
        id: 'studio17',
        name: 'Estúdio de cenários',
        description: 'Gêmeo digital, DNA empresarial, Hub Blueprint, radar e Hub Vault',
        path: '/business?tab=studio',
        icon: LayoutGrid,
        shortcut: 'e17',
        ownerOnly: true,
      },
      {
        id: 'day',
        name: 'Meu dia',
        description: 'Ver vendas de ontem e agenda',
        path: '/business?tab=dia',
        icon: Calendar,
        shortcut: 'dia',
        ownerOnly: true,
      },
      {
        id: 'test',
        name: 'Ambiente de testes',
        description: 'Ensaiar lançamento fictício',
        path: '/business?tab=testes',
        icon: FlaskConical,
        shortcut: 'lab',
        ownerOnly: true,
      },
      {
        id: 'dna',
        name: 'DNA do produto',
        description: 'Visão consolidada',
        path: '/business?tab=dna',
        icon: Package,
        shortcut: 'dna',
        ownerOnly: true,
      },
      {
        id: 'quality',
        name: 'Qualidade dos dados',
        description: 'Verificar vínculos e cadastros',
        path: '/business?tab=qualidade',
        icon: ShieldAlert,
        shortcut: 'qa',
        ownerOnly: true,
      },
      {
        id: 'stock',
        name: 'Estoque',
        description: 'Abrir estoque de produtos físicos',
        path: '/ecommerce?tab=inventory',
        icon: Store,
        shortcut: 'est',
        permission: 'MANAGE_SETTINGS',
      },
      {
        id: 'city',
        name: 'Hub City',
        description: 'Abrir em outra guia',
        path: '/world/',
        newTab: true,
        icon: Tv,
        shortcut: 'tv',
      },
      {
        id: 'cmd-recovery',
        name: 'Lixeira e recuperação',
        description: 'Restaurar ideias, lançamentos e backups',
        path: '/recovery',
        icon: LayoutGrid,
        shortcut: 'li',
      },
      {
        id: 'cmd-opportunities',
        name: 'Central de oportunidades',
        description: 'Revisar produtos e campanhas',
        path: '/products?opportunities=1',
        icon: Target,
        shortcut: 'op',
      },
      {
        id: 'cmd-new-product',
        name: 'Criar produto',
        description: 'Abrir um novo cadastro no catálogo',
        shortcut: 'np',
        icon: Package,
        permission: 'MANAGE_CLIENTS',
        onSelect: () => {
          setEditingOffer(null);
          setIsOfferModalOpen(true);
        },
      },
      {
        id: 'cmd-focus',
        name: focusMode ? 'Sair do modo foco' : 'Ativar modo foco',
        description: 'Alternar cabeçalho e dock',
        shortcut: 'fo',
        icon: LayoutDashboard,
        onSelect: () => setFocusMode(!focusMode),
      },
      {
        id: 'cmd-office',
        name: 'Escritório',
        description: 'Escritório de agentes',
        path: '/workspace/office',
        shortcut: 'ea',
        icon: Bot,
      },
      {
        id: 'cmd-business',
        name: 'Negócios',
        description: 'Visão geral e pendências comerciais',
        path: '/business',
        shortcut: 'cn',
        icon: LineChart,
        ownerOnly: true,
      },
      {
        id: 'cmd-scenario',
        name: 'Simulador de cenários',
        description: 'Simular faturamento e custos de produtos',
        path: '/business?tab=simulador',
        shortcut: 'si',
        icon: FlaskConical,
        ownerOnly: true,
      },
      {
        id: 'cmd-timeline',
        name: 'Linha do tempo',
        description: 'Máquina do tempo e comparação da operação',
        path: '/business?tab=historico',
        shortcut: 'lt',
        icon: Calendar,
        ownerOnly: true,
      },
      {
        id: 'cmd-decisions',
        name: 'Decisões',
        description: 'Revisar pendências e resultados',
        path: '/business?tab=decisoes',
        shortcut: 'de',
        icon: Target,
        ownerOnly: true,
      },
      {
        id: 'cmd-distribution',
        name: 'Canais e sites',
        description: 'Contas sociais, publicações e métricas observadas',
        path: '/business?tab=distribuicao',
        shortcut: 'cs',
        icon: Compass,
        ownerOnly: true,
      },
      {
        id: 'cmd-links',
        name: 'Hub Links',
        description: 'Links rastreados, UTMs, expiração e cliques',
        path: '/business?tab=links',
        shortcut: 'lk',
        icon: Compass,
        ownerOnly: true,
      },
      {
        id: 'cmd-health',
        name: 'Saúde das integrações',
        description: 'Conexões, filas e diagnóstico da operação',
        path: '/operations?tab=health',
        shortcut: 'sa',
        icon: ShieldAlert,
        permission: 'MANAGE_SETTINGS',
      },
      {
        id: 'cmd-operations',
        name: 'Central de IA',
        description: 'Conexões, Hermes, OpenCode Go, WhatsApp e VPS',
        path: '/operations',
        shortcut: 'co',
        icon: Bot,
        permission: 'MANAGE_SETTINGS',
      },
      {
        id: 'cmd-growth',
        name: 'Crescimento e jornada',
        description: 'Nichos, produtos, funil, visitantes e canais',
        path: '/growth',
        shortcut: 'cj',
        icon: GitFork,
        permission: 'MANAGE_SETTINGS',
      },
      {
        id: 'cmd-operation-desk',
        name: 'Lançamentos e aprovações',
        description: 'Checklists de produtos e decisões da operação',
        path: '/operation-desk',
        shortcut: 'la',
        icon: LayoutDashboard,
      },
      {
        id: 'cmd-home',
        name: 'Visão Geral',
        description: 'Central de comando executiva em tempo real',
        path: '/',
        shortcut: 'hc',
        icon: LayoutDashboard,
      },
      {
        id: 'cmd-offers',
        name: 'Ofertas',
        description: 'Criação, modelagem e validação de ofertas',
        path: '/offers',
        shortcut: 'of',
        icon: FlaskConical,
      },
      {
        id: 'cmd-funnels',
        name: 'Funis',
        description: 'Orquestração de funis, páginas VSL e quizzes',
        path: '/funnels',
        shortcut: 'fu',
        icon: GitFork,
      },
      {
        id: 'cmd-hubads',
        name: 'Criativos',
        description: 'Gestão de criativos, tracking e performance de tráfego',
        path: '/hub-ads',
        shortcut: 'ad',
        icon: LayoutGrid,
      },
      {
        id: 'cmd-icp',
        name: 'Públicos',
        description: 'Mapeamento estratégico de cliente ideal',
        path: '/icp',
        shortcut: 'ic',
        icon: Target,
      },
      {
        id: 'cmd-chat',
        name: 'Chat Central',
        description: 'Comunicação interna do time e mensagens de voz',
        path: '/chat',
        shortcut: 'ch',
        icon: MessageSquare,
      },
      {
        id: 'cmd-support',
        name: 'Atendimento',
        description: 'Central de chamados, tickets abertos e SLA',
        path: '/support',
        shortcut: 'su',
        icon: LifeBuoy,
      },
      {
        id: 'cmd-notifications',
        name: 'Notificações',
        description: 'Alertas de sistema, aniversário e atualizações',
        path: '/notifications',
        shortcut: 'no',
        icon: Bell,
      },
      {
        id: 'cmd-calendar',
        name: 'Calendário',
        description: 'Agenda de reuniões, prazos e compromissos',
        path: '/calendar',
        shortcut: 'ca',
        icon: Calendar,
      },
      {
        id: 'cmd-products',
        name: 'Produtos',
        description: 'Gestão de produtos, planos e ofertas ativas',
        path: '/products',
        shortcut: 'pr',
        icon: Package,
      },
      {
        id: 'cmd-ecommerce',
        name: 'E Commerce',
        description: 'Produtos físicos, preços, compras, estoque e pedidos',
        path: '/ecommerce',
        shortcut: 'ec',
        icon: Store,
        permission: 'MANAGE_SETTINGS',
      },
      {
        id: 'cmd-monitoring',
        name: 'Automações & Monitoramento Uptime',
        description: 'Monitoramento nativo de servidores e sites',
        path: '/monitoring',
        shortcut: 'mo',
        icon: ShieldAlert,
      },
      {
        id: 'cmd-map',
        name: 'Mapa de Clientes',
        description: 'Distribuição geográfica e localização de clientes',
        path: '/map',
        shortcut: 'ma',
        icon: MapIcon,
      },
      {
        id: 'cmd-billing',
        name: 'Cobrança & Asaas',
        description: 'Integrações financeiras, faturas Asaas e extrato',
        path: '/billing',
        shortcut: 'fa',
        icon: CreditCard,
        permission: 'MANAGE_FINANCE',
      },
      {
        id: 'cmd-projects',
        name: 'Projetos & Engenharia',
        description: 'Acompanhamento de projetos e templates personalizados',
        path: '/projects',
        shortcut: 'pj',
        icon: LayoutTemplate,
      },
      {
        id: 'cmd-analytics',
        name: 'Resultados da empresa',
        description: 'Métricas de conversão e relatórios avançados',
        path: '/analytics',
        shortcut: 'an',
        icon: LineChart,
        permission: 'VIEW_REPORTS',
      },
      {
        id: 'cmd-finance',
        name: 'Financeiro',
        description: 'Snapshot diário de DRE, fluxo de caixa e BI',
        path: '/finance',
        shortcut: 'gf',
        icon: DollarSign,
        permission: 'MANAGE_FINANCE',
      },
      {
        id: 'cmd-personal-finance',
        name: 'Patrimônio',
        description: 'Carteira, orçamento, vencimentos e patrimônio',
        path: '/personal-finance',
        shortcut: 'fp',
        icon: Wallet,
      },
      {
        id: 'cmd-admin',
        name: 'Configurações da Operação',
        description: 'Fluxos comerciais, checkout, planejamento e rotinas do Hub',
        path: '/admin',
        shortcut: 'adm',
        icon: Settings,
        permission: 'MANAGE_SETTINGS',
      },
      {
        id: 'cmd-ideas',
        name: 'Estúdio de Ideias',
        description: 'Banco de ideias, referências e mapa de conexões',
        path: '/ideas-studio',
        newTab: true,
        shortcut: 'id',
        icon: Lightbulb,
      },
      {
        id: 'cmd-wiki',
        name: 'Conhecimento',
        description: 'Base de conhecimento e segundo cérebro',
        path: '/wiki',
        shortcut: 'wi',
        icon: BookOpen,
      },
      {
        id: 'cmd-settings',
        name: 'Configurações',
        description: 'Aparência, temas, dock, perfis e preferências da conta',
        path: '/settings',
        shortcut: 'cf',
        icon: Settings,
      },
      {
        id: 'cmd-workspace',
        name: 'Meu Espaço',
        description: 'Notas, tarefas, biblioteca, metas e favoritos',
        path: '/workspace',
        shortcut: 'wo',
        icon: Sparkles,
      },
    ],
    [userProfile?.uid, setEditingOffer, setIsOfferModalOpen, focusMode, setFocusMode],
  );

  const activeSearch = isOpen && !masked && search.trim().length >= 2;
  const catalog = useCatalog188(
    activeSearch,
    userProfile?.roleId || (typeof userProfile?.role === 'string' ? userProfile.role : userProfile?.role?.id),
  );
  const pages = catalog.data?.pages;
  const pageControls = useMemo(() => {
    if (!isOpen || masked) return [];
    const controls = new Map<string, CommandItem>();
    for (const el of document.querySelectorAll<HTMLElement>(
      'main h1,main h2,main h3,main summary,main label,main button',
    )) {
      if (!el.getClientRects().length || el.closest('[role=dialog],dialog,[aria-hidden=true]')) continue;
      const name = (el.getAttribute('aria-label') || el.innerText || '').trim();
      if (!name || name.length > 90 || controls.has(name)) continue;
      controls.set(name, {
        id: 'focus-' + controls.size,
        name,
        description: 'Nesta tela · Ir até o elemento',
        icon: Target,
        shortcut: 'VER',
        onSelect: () =>
          requestAnimationFrame(() => {
            if (!el.isConnected) return;
            el.scrollIntoView({ block: 'center' });
            if (el.tabIndex < 0 && !el.hasAttribute('tabindex')) el.tabIndex = -1;
            el.focus({ preventScroll: true });
          }),
      });
    }
    return Array.from(controls.values());
  }, [isOpen, masked]);
  const destinations = useMemo(() => {
    const items: CommandItem[] = allDestinations.filter(
      (c) => (!c.ownerOnly || isOwner) && (!c.permission || hasPermission(c.permission)),
    );
    for (const a of directory(isOwner, hasPermission))
      for (const i of a.items) {
        const old = items.find((c) => c.path === i.href);
        const description = [a.name, i.group, i.description].filter(Boolean).join(' · ');
        if (old) {
          const at = items.indexOf(old);
          items[at] = { ...old, keywords: i.label + ' ' + description };
          continue;
        }
        items.push({
          id: 'nav' + i.href,
          name: i.label,
          description,
          shortcut: 'IR',
          path: i.href,
          icon: i.icon,
          newTab: i.newTab,
        });
      }
    for (const area of navGroups)
      for (const i of area.items) {
        if (
          (i.owner && !isOwner) ||
          (i.permission && !hasPermission(i.permission as AppPermission)) ||
          items.some((c) => c.path === i.path)
        )
          continue;
        items.push({
          id: 'link' + i.path,
          path: i.path,
          name: i.label,
          description: 'Navegação',
          icon: i.icon,
          newTab: i.newTab,
          shortcut: 'IR',
        });
      }
    function group(path: string, section: string, rows: Record<string, string>) {
      for (const [id, label] of Object.entries(rows))
        items.push({
          id: path + id,
          path: path + id,
          name: label.split(' | ')[0],
          keywords: label,
          description: section,
          icon: Wallet,
          shortcut: 'IR',
        });
    }
    group('/personal-finance?section=', 'Financeiro pessoal', personal188);
    if (hasPermission('MANAGE_FINANCE')) {
      group('/finance?tab=', 'Financeiro empresarial', finance188);
      if (isOwner) {
        group('/finance?tab=', 'Financeiro empresarial', {
          company148: 'Empresa e tributação | CNPJ CNAE regime Simples Nacional',
        });
        items.push({
          id: 'hub-fiscal',
          name: 'Hub Fiscal',
          description: 'Financeiro empresarial',
          path: '/finance?tab=books58',
          icon: Wallet,
          shortcut: 'IR',
        });
        group('/finance?fiscal=', 'Hub Fiscal', fiscal188);
        group('/finance?fiscal=livros&report=', 'Hub Fiscal · Livros e resultados', {
          balanco: 'Balanço patrimonial | BP',
          dre: 'DRE contábil',
          dfc: 'DFC | fluxo de caixa direto',
          dmpl: 'DMPL | mutações do patrimônio',
          bens: 'Depreciação | bens',
          recebimentos: 'Checkout e recebimentos',
          margem: 'Margem por produto | rentabilidade reserva por venda',
          lucros: 'Distribuição de lucros',
        });
      }
    }
    return items;
  }, [allDestinations, hasPermission, isOwner]);
  // Filtra comandos e clientes reais baseado no termo pesquisado e nas permissões do usuário
  const filteredCommands = useMemo(() => {
    const normalize = (value: string) =>
      value
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase();
    const { query: searchLower, expenses, funnel } = intent(search);
    if (isOwner && expenses !== null && !masked)
      return [
        {
          id: 'expenses',
          name: 'Despesas acima de R$ ' + expenses.toLocaleString('pt-BR'),
          description: 'Últimos 7 dias e hoje',
          path: '/business?tab=dia&min=' + expenses,
          icon: DollarSign,
          shortcut: 'R$',
        },
      ] as CommandItem[];
    if (
      funnel &&
      !masked &&
      isOwner &&
      offers.some((o) => o.productConfig?.linkedFunnelId && normalize(o.name).includes(funnel))
    )
      return offers
        .filter((o) => o.productConfig?.linkedFunnelId && normalize(o.name).includes(funnel))
        .slice(0, 8)
        .map(
          (o) =>
            ({
              id: 'flow' + o.id,
              name: 'Funil de ' + o.name,
              description: 'Vínculo do produto',
              shortcut: 'FUNIL',
              icon: GitFork,
              path: '/funnels/' + encodeURIComponent(o.productConfig!.linkedFunnelId!),
            }) as CommandItem,
        );

    if (!searchLower || !isOpen)
      return allDestinations.filter((c) => destinations.some((d) => d.id === c.id));
    const records: CommandItem[] = masked
      ? []
      : [
          ...clients.map((client) => ({
            id: 'client-' + client.id,
            name: client.name || 'Cliente sem nome',
            description: 'Cliente · ' + (client.status || 'Cadastro'),
            shortcut: 'CLIENTE',
            keywords: [client.id, client.email, client.whatsapp, client.plan].join(' '),
            icon: Users,
            onSelect: () =>
              setPreview({
                title: client.name || 'Cliente',
                kind: 'Cliente',
                fields: [
                  { label: 'Situação', value: client.status || 'Cadastro' },
                  { label: 'Plano', value: client.plan || 'Não informado' },
                ],
                open: () => {
                  setEditingClient(client);
                  setIsModalOpen(true);
                },
              }),
          })),
          ...offers.map((offer) => ({
            id: 'product-' + offer.id,
            name: offer.name || 'Produto sem nome',
            description: 'Produto · Consultar cadastro',
            shortcut: 'PRODUTO',
            keywords: offer.id,
            icon: Package,
            path: '/products?offerId=' + encodeURIComponent(offer.id),
          })),
          ...(activeSearch
            ? pages?.flat(2).flatMap((p) => p.items.map((i) => ({ ...i, icon: BookOpen }))) || []
            : []),
        ];
    return [...records, ...destinations, ...pageControls]
      .map((c) => ({
        c,
        score: score188(
          searchLower,
          c.name,
          [c.description, c.shortcut, c.keywords, c.path?.split('?')[0]].join(' '),
        ),
      }))
      .filter((r) => r.score >= 0)
      .sort((a, b) => b.score - a.score)
      .map((r) => r.c);
  }, [
    pageControls,
    activeSearch,
    pages,
    destinations,
    isOpen,
    masked,
    search,
    allDestinations,
    clients,
    setEditingClient,
    setIsModalOpen,
    offers,
    isOwner,
  ]);

  // Encontra a melhor sugestão para auto-complete
  const autocompleteSuggestion = useMemo(() => {
    if (!search) return null;
    const match = filteredCommands[0];
    if (match && match.name.toLowerCase().startsWith(search.toLowerCase())) {
      return match.name;
    }
    return null;
  }, [search, filteredCommands]);

  // Escuta evento customizado para abrir a paleta a partir de qualquer botão/barra de busca
  useEffect(() => {
    const handleCustomOpen = (e: Event) => {
      const detail = (e as CustomEvent<{ query?: string }>).detail;
      openPalette(detail?.query || '');
    };
    window.addEventListener('hub:open-command-palette', handleCustomOpen);
    return () => window.removeEventListener('hub:open-command-palette', handleCustomOpen);
  }, []);

  // Escuta Ctrl+K / Cmd+K e tecla / global
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLButtonElement && e.key === 'Enter') return;
      if (e.defaultPrevented || document.querySelector('dialog[open]')) return;
      const activeEl = document.activeElement;
      const isInput =
        activeEl &&
        (activeEl.tagName === 'INPUT' ||
          activeEl.tagName === 'TEXTAREA' ||
          activeEl.getAttribute('contenteditable') === 'true');

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        openPalette('');
        return;
      }

      if (e.key === '/' && !isInput && !document.querySelector('.on182-nav')) {
        e.preventDefault();
        openPalette('');
        return;
      }

      if (!isOpen) return;

      switch (e.key) {
        case 'Escape':
          e.preventDefault();
          setIsOpen(false);
          break;
        case 'ArrowDown':
          e.preventDefault();
          setSelectedIndex((prev) => (prev + 1) % Math.max(1, filteredCommands.length));
          break;
        case 'ArrowUp':
          e.preventDefault();
          setSelectedIndex(
            (prev) => (prev - 1 + filteredCommands.length) % Math.max(1, filteredCommands.length),
          );
          break;
        case 'Tab':
        case 'ArrowRight':
          if (autocompleteSuggestion) {
            e.preventDefault();
            setSearch(autocompleteSuggestion);
          } else if (e.key === 'Tab') {
            e.preventDefault();
            inputRef.current?.focus();
          }
          break;
        case 'Enter': {
          e.preventDefault();
          const chosen = filteredCommands[selectedIndex];
          if (chosen) {
            if (chosen.onSelect) {
              chosen.onSelect();
            } else if (chosen.path) {
              chosen.newTab
                ? window.open(chosen.path, '_blank', 'noopener,noreferrer')
                : navigate(chosen.path);
            }
            setIsOpen(false);
          }
          break;
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, filteredCommands, selectedIndex, autocompleteSuggestion, navigate]);

  useEffect(() => {
    if (!isOpen) return;
    const previous = document.activeElement as HTMLElement | null;
    return () => {
      if (previous?.isConnected) previous.focus();
    };
  }, [isOpen]);

  // Fechar ao clicar fora
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (paletteRef.current && !paletteRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen]);

  useEffect(() => {
    setPreview(null);
    setIsOpen(false);
  }, [userProfile?.uid, userProfile?.orgId]);

  useEffect(() => {
    if (isOpen)
      paletteRef.current
        ?.querySelector('[data-command-selected="true"]')
        ?.scrollIntoView({ block: 'nearest' });
  }, [selectedIndex, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const panel = paletteRef.current;
    const motion = hubMotion();
    motion?.play(panel, 'menu');
    if (panel) motion?.cascade(panel.querySelectorAll('[role=option]'));
  }, [isOpen]);

  useEffect(() => {
    if (isOpen) hubMotion()?.play(paletteRef.current?.querySelector('[data-command-selected="true"] svg'), 'pop');
  }, [selectedIndex, isOpen]);

  if (!isOpen) return preview ? <RecordPreview data={preview} onClose={() => setPreview(null)} /> : null;

  const glowStyles: Record<string, string> = {
    blue: 'shadow-[0_0_25px_rgba(59,130,246,0.2)] border-blue-500/30',
    green: 'shadow-[0_0_25px_rgba(16,185,129,0.2)] border-emerald-500/30',
    orange: 'shadow-[0_0_25px_rgba(249,115,22,0.2)] border-orange-500/30',
    purple: 'shadow-[0_0_25px_rgba(139,92,246,0.2)] border-purple-500/30',
    rose: 'shadow-[0_0_25px_rgba(244,63,94,0.2)] border-rose-500/30',
    gold: 'shadow-[0_0_25px_rgba(234,179,8,0.2)] border-yellow-500/30',
    cyberpunk: 'shadow-[0_0_25px_rgba(6,182,212,0.3)] border-cyan-400/40',
  };

  const activeGlow = glowStyles[themeColor] || 'shadow-[0_0_20px_rgba(255,255,255,0.05)] border-white/10';

  return (
    <div className="fixed inset-0 z-[9999] flex items-start justify-center pt-[14vh] px-4 bg-slate-950/65 backdrop-blur-sm animate-fade-in">
      <div
        ref={paletteRef}
        role="dialog"
        aria-modal="true"
        aria-label="Busca e ações do Hub Central"
        className={`hub-panel w-full max-w-lg overflow-hidden rounded-2xl border backdrop-blur-xl transition-all motion-reduce:transition-none duration-300 ${activeGlow}`}
      >
        {/* Input de Busca com auto-complete */}
        <div className="relative flex items-center px-4 py-3.5 border-b border-white/10">
          <Search className="w-5 h-5 mr-3 text-primary-400 shrink-0" />

          {autocompleteSuggestion && (
            <div className="absolute left-[44px] pointer-events-none text-slate-600 font-medium select-none text-sm leading-5">
              {search}
              <span className="opacity-45">{autocompleteSuggestion.slice(search.length)}</span>
            </div>
          )}

          <input
            ref={inputRef}
            type="text"
            className="w-full bg-transparent border-0 outline-none text-white text-sm font-medium placeholder-slate-500 focus:ring-0"
            aria-label="Pesquisar clientes, produtos e módulos"
            role="combobox"
            aria-expanded="true"
            aria-controls="hub-command-results"
            aria-activedescendant={
              filteredCommands[selectedIndex] ? `command-${filteredCommands[selectedIndex].id}` : undefined
            }
            placeholder="Buscar clientes, produtos ou módulos..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setSelectedIndex(0);
            }}
          />

          {search ? (
            <div className="flex items-center gap-1.5 px-1.5 py-0.5 rounded bg-white/5 border border-white/10 text-[10px] text-slate-400 font-bold uppercase select-none shrink-0">
              Tab
            </div>
          ) : (
            <div className="flex items-center gap-1 px-1.5 py-0.5 rounded bg-white/5 border border-white/10 text-[10px] text-slate-400 font-bold uppercase select-none shrink-0">
              ESC
            </div>
          )}
        </div>

        {activeSearch && (
          <div role="status" className="text-xs px-5 text-slate-300">
            {catalog.isFetching ? (
              'Consultando cadastros…'
            ) : catalog.hasNextPage ? (
              <button className="py-2 text-primary-400" onClick={() => catalog.fetchNextPage()}>
                Buscar em mais registros
              </button>
            ) : null}
            {pages?.flat().some((p) => 'failed' in p && p.failed) && ' Alguns cadastros estão indisponíveis.'}
          </div>
        )}
        {/* Lista de Resultados */}
        <div
          id="hub-command-results"
          role="listbox"
          aria-label="Resultados da busca"
          className="max-h-[min(360px,55dvh)] overflow-y-auto py-2 custom-scrollbar"
        >
          {filteredCommands.length > 0 ? (
            filteredCommands.map((cmd, idx) => {
              const Icon = cmd.icon;
              const isSelected = idx === selectedIndex;
              return (
                <div
                  key={cmd.id}
                  id={`command-${cmd.id}`}
                  role="option"
                  aria-selected={isSelected}
                  data-command-selected={isSelected}
                  className={`flex items-center justify-between px-4 py-2.5 mx-2 rounded-xl cursor-pointer transition-colors ${
                    isSelected
                      ? 'bg-primary-500/15 text-white border border-primary-500/30'
                      : 'text-slate-400 hover:bg-white/5 hover:text-white border border-transparent'
                  }`}
                  onClick={() => {
                    if (cmd.onSelect) {
                      cmd.onSelect();
                    } else if (cmd.path) {
                      cmd.newTab
                        ? window.open(cmd.path, '_blank', 'noopener,noreferrer')
                        : navigate(cmd.path);
                    }
                    setIsOpen(false);
                  }}
                  onMouseEnter={() => setSelectedIndex(idx)}
                >
                  <div className="flex items-center min-w-0 mr-4">
                    <div
                      className={`p-1.5 rounded-lg mr-3 shrink-0 ${isSelected ? 'bg-primary-500/20 text-primary-400' : 'bg-slate-900/70'}`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold truncate">{cmd.name}</p>
                      <p className="text-xs text-slate-500 truncate mt-0.5">{cmd.description}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-900 border border-white/10 text-slate-400 font-semibold uppercase">
                      {cmd.shortcut}
                    </span>
                  </div>
                </div>
              );
            })
          ) : (
            <div className="flex flex-col items-center justify-center py-8 text-center px-4">
              <Info className="w-8 h-8 text-slate-600 mb-2" />
              <p className="text-sm font-semibold text-slate-400">Nenhum resultado encontrado</p>
              <p className="text-xs text-slate-500 mt-1 max-w-[280px]">
                Tente buscar pelo nome de um cliente ou módulo do Hub Central.
              </p>
            </div>
          )}
        </div>

        {/* Rodapé Informativo */}
        <div className="flex items-center justify-between px-4 py-2 border-t border-white/5 bg-transparent text-[10px] text-slate-500 font-medium">
          <div className="flex items-center gap-1">
            <span>Use</span>
            <kbd className="px-1.5 py-0.5 rounded bg-white/5 border border-white/10 text-slate-400 font-bold uppercase select-none">
              ↓↑
            </kbd>
            <span>para navegar</span>
            <span className="mx-1">•</span>
            <kbd className="px-1.5 py-0.5 rounded bg-white/5 border border-white/10 text-slate-400 font-bold uppercase select-none">
              Enter
            </kbd>
            <span>para abrir</span>
          </div>
          <div className="flex items-center gap-1">
            <span>Atalhos:</span>
            <kbd className="px-1.5 py-0.5 rounded bg-white/5 border border-white/10 text-slate-400 font-bold uppercase select-none">
              Ctrl K
            </kbd>
            <span>ou</span>
            <kbd className="px-1.5 py-0.5 rounded bg-white/5 border border-white/10 text-slate-400 font-bold uppercase select-none">
              /
            </kbd>
          </div>
        </div>
      </div>
    </div>
  );
}
