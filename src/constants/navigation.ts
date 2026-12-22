import {
  Clapperboard, Server, FolderOpen,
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
  BarChart3,
  BookOpen,
  Bell,
  Zap,
  LayoutGrid,
  FlaskConical,
  GitFork,
  ListChecks,
  Bot,
  Cpu,
  FolderGit2,
  FolderKanban,
  Lightbulb,
  Store
} from 'lucide-react';

interface NavigationItem {
  icon: any;
  label: string;
  path: string;
  permission?: string;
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
    label: 'Central de Comando',
    icon: Globe,
    items: [
      { icon: LayoutDashboard, label: 'Visão Executiva (Hub Central)', path: '/' },
      { icon: FolderKanban, label: 'Hub Office', path: '/workspace' },
      { icon: Bot, label: 'Escritório de Agentes', path: '/workspace/office' },
      { icon: Calendar, label: 'Agenda & Prazos', path: '/calendar' }
    ]
  },
  {
    id: 'media',
    label: 'Hub Media',
    icon: Clapperboard,
    items: [
      {icon: Clapperboard, label:'Hub Media', path:'/media'},
      {icon: Server,label:'Infraestrutura',path:'/media/infra'},
      {icon: FolderOpen,label:'Acervo',path:'/media/library'},
      {icon: ListChecks,label:'Processamento',path:'/media/processing'},
    ]
  },
  {
    id: 'agents',
    label: 'Squad de IA',
    icon: Bot,
    items: [
      { icon: MessageCircle, label: 'Central de Mensagens', path: '/chat' },
      { icon: Cpu, label: 'Integrações & Agentes', path: '/operations', permission: 'MANAGE_SETTINGS' },
      { icon: Cpu, label: 'Automações & Uptime', path: '/monitoring' }
    ]
  },
  {
    id: 'labs',
    label: 'Laboratórios',
    icon: FlaskConical,
    items: [
      { icon: FlaskConical, label: 'Laboratório de Ofertas', path: '/offers' },
      { icon: GitFork, label: 'Arquiteto de Funis', path: '/funnels' },
      { icon: LayoutGrid, label: 'HubAds & Criativos', path: '/hub-ads' },
      { icon: FolderGit2, label: 'Projetos & Sites', path: '/projects' }
    ]
  },
  {
    id: 'business',
    label: 'Clientes & Ofertas',
    icon: Target,
    items: [
      { icon: Package, label: 'Catálogo de Produtos', path: '/products' },
      { icon: Target, label: 'Perfis de ICP', path: '/icp' },
      { icon: MessageCircle, label: 'Suporte & Tickets', path: '/support' },
      { icon: Zap, label: 'Programa de Indicações', path: '/referrals' }
    ]
  },
  {
    id: 'ecommerce',
    label: 'Hub Commerce',
    icon: Store,
    items: [
      { icon: Store, label: 'Hub Commerce', path: '/ecommerce', permission: 'MANAGE_SETTINGS' }
    ]
  },
  {
    id: 'ideas_canvas',
    label: 'Ideias & Canvas',
    icon: Lightbulb,
    items: [
      { icon: Lightbulb, label: 'Ideas Studio', path: '/ideas-studio', newTab: true }
    ]
  },
  {
    id: 'finance',
    label: 'Financeiro & RevOps',
    icon: DollarSign,
    items: [
      { icon: Wallet, label: 'Finanças Pessoais', path: '/personal-finance' },
      { icon: DollarSign, label: 'Financeiro Estratégico', path: '/finance', permission: 'MANAGE_FINANCE' },
      { icon: CreditCard, label: 'Cobrança & Asaas', path: '/billing', permission: 'MANAGE_FINANCE' },
      { icon: BarChart3, label: 'Analytics de Vendas', path: '/analytics', permission: 'VIEW_REPORTS' }
    ]
  },
  {
    id: 'knowledge_system',
    label: 'Segundo Cérebro',
    icon: BookOpen,
    items: [
      { icon: BookOpen, label: 'Wiki & Memória', path: '/wiki' },
      { icon: Bell, label: 'Notificações', path: '/notifications' },
      { icon: Settings, label: 'Configurações', path: '/settings' }
    ]
  }
];
