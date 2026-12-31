import {
  Mail, Users,
  Tv,
  BriefcaseBusiness,
  ChartNoAxesCombined,
  Clapperboard,
  Orbit,
  Clover,
  Server,
  FolderOpen,
  LayoutDashboard,
  DollarSign,
  Target,
  Settings,
  Package,
  Calendar,
  MessageCircle,
  Globe,
  CreditCard,
  Wallet,
  BookOpen,
  Bell,
  LayoutGrid,
  FlaskConical,
  GitFork,
  ListChecks,
  Bot,
  Cpu,
  FolderGit2,
  NotebookPen,
  Lightbulb,
  Store,
} from 'lucide-react';

interface NavigationItem {
  icon: any;
  label: string;
  path: string;
  permission?: string;
  owner?: boolean;
  newTab?: boolean;
}

interface NavigationGroup {
  id: string;
  label: string;
  icon: any;
  items: NavigationItem[];
}

export const navGroups: NavigationGroup[] = [
  {
    id: 'command',
    label: 'Início',
    icon: LayoutDashboard,
    items: [
      { icon: LayoutDashboard, label: 'Visão Geral', path: '/' },
      { icon: Calendar, label: 'Agenda & Prazos', path: '/calendar' },
      { icon: MessageCircle, label: 'Conversas', path: '/chat' },
      { icon: Bell, label: 'Notificações', path: '/notifications' },
    ],
  },
  {
    id: 'business',
    label: 'Negócios',
    icon: BriefcaseBusiness,
    items: [
      { icon: BriefcaseBusiness, label: 'Negócios', path: '/business', owner: true },
      { icon: Package, label: 'Produtos', path: '/products' },
      { icon: Store, label: 'E Commerce', path: '/ecommerce', permission: 'MANAGE_SETTINGS' },
      { icon: DollarSign, label: 'Financeiro', path: '/finance', permission: 'MANAGE_FINANCE' },
      { icon: CreditCard, label: 'Cobrança & Asaas', path: '/billing', permission: 'MANAGE_FINANCE' },
      { icon: ChartNoAxesCombined, label: 'Resultados', path: '/analytics', permission: 'VIEW_REPORTS' },
      { icon: MessageCircle, label: 'Atendimento', path: '/support' },
      {icon: Users,label:'Audiência',path:'/audience'},
      {icon: Mail,label:'E-mail',path:'/mail'},
      { icon: Target, label: 'Públicos', path: '/icp' },
    ],
  },
  {
    id: 'labs',
    label: 'Criação',
    icon: FlaskConical,
    items: [
      {icon:Lightbulb,label:'Estratégia',path:'/studio30',owner:true},
      { icon: Lightbulb, label: 'Estúdio de Ideias', path: '/ideas-studio', newTab: true },
      { icon: FlaskConical, label: 'Ofertas', path: '/offers' },
      { icon: GitFork, label: 'Funis', path: '/funnels' },
      { icon: LayoutGrid, label: 'Criativos', path: '/hub-ads' },
      { icon: FolderGit2, label: 'Projetos', path: '/projects' },
    ],
  },
  {
    id: 'agents',
    label: 'Inteligência',
    icon: Bot,
    items: [
      { owner: true, icon: Cpu, label: 'Central de IA', path: '/operations', permission: 'MANAGE_SETTINGS' },
      { icon: BookOpen, label: 'Conhecimento', path: '/wiki' },
      { icon: Cpu, label: 'Disponibilidade dos sites', path: '/monitoring' },
    ],
  },
  {
    id: 'environments',
    label: 'Ambientes',
    icon: Globe,
    items: [
      { icon: Bot, label: 'Escritório', path: '/workspace/office' },
      { icon: Tv, label: 'Sala de Comando', path: '/screens' },
      { icon: Globe, label: 'Hub City', path: '/world/', newTab: true },
    ],
  },
  {
    id: 'personal',
    label: 'Pessoal',
    icon: NotebookPen,
    items: [
      { icon: NotebookPen, label: 'Meu Espaço', path: '/workspace' },
      { icon: Wallet, label: 'Patrimônio', path: '/personal-finance' },
      { owner: true, icon: Orbit, label: "Symples Evolution", path: "/evolucao" },
      { owner: true, icon: Clover, label: 'Hub Sorte', path: '/sorte' },
      { owner: true, icon: Clapperboard, label: 'Mídia', path: '/media' },
      { owner: true, icon: Server, label: 'Infraestrutura', path: '/media/infra' },
      { owner: true, icon: FolderOpen, label: 'Acervo', path: '/media/library' },
      { owner: true, icon: ListChecks, label: 'Processamento', path: '/media/processing' },
      { icon: Settings, label: 'Configurações', path: '/settings' },
    ],
  },
];
