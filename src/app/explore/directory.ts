import {
  BookOpen,
  BriefcaseBusiness,
  CalendarDays,
  ChartNoAxesCombined,
  CirclePlus,
  Compass,
  FlaskConical,
  FolderHeart,
  Gauge,
  Goal,
  Layers,
  ListChecks,
  MapPinned,
  Network,
  NotebookPen,
  PanelsTopLeft,
  Radio,
  RotateCcw,
  Settings,
  ShieldCheck,
  StickyNote,
  Store,
  Wallet,
  type LucideIcon,
} from 'lucide-react';
import { navGroups } from '@/constants/navigation';
import type { AppPermission } from '@/constants/permissions';
import { businessAreas } from '@/domains/command/businessCatalog';
import { groups } from '@/domains/operations/views/sections182';
import { sections } from '@/domains/ecommerce/navigation';

export type Destination = {
  label: string;
  href: string;
  icon: LucideIcon;
  description?: string;
  newTab?: boolean;
  group?: string;
};
export type Area = { name: string; summary: string; icon: LucideIcon; items: Destination[] };
const entries = navGroups.flatMap((g) => g.items);
export function directory(owner: boolean, can: (permission: AppPermission) => boolean) {
  const areas: Area[] = [];
  function add(name: string, summary: string, icon: LucideIcon, items: Destination[]) {
    if (items.length) areas.push({ name, summary, icon, items });
  }
  function from(...paths: string[]): Destination[] {
    return paths.flatMap((path) => {
      const item = entries.find((x) => x.path === path);
      return !item || (item.owner && !owner) || (item.permission && !can(item.permission as AppPermission))
        ? []
        : [{ ...item, href: item.path }];
    });
  }
  const settings = can('MANAGE_SETTINGS');
  add('Dia a dia', 'Visão geral, agenda, chat e escritório', CalendarDays, [
    ...from('/', '/calendar', '/chat', '/notifications', '/workspace/office', '/screens'),
    {
      href: '/world/',
      label: 'Hub City',
      description: 'Acompanhar a cidade em outra guia',
      icon: Radio,
      newTab: true,
    },
  ]);
  add('Meu Espaço', 'Notas, leitura, tarefas e metas pessoais', NotebookPen, [
    ...from('/workspace').map((i) => ({
      ...i,
      label: 'Meu espaço',
      description: 'Painel pessoal e itens recentes',
    })),
    {
      label: 'Notas',
      href: '/workspace?tab=notes',
      icon: StickyNote,
      description: 'Escrever e conectar ideias',
    },
    {
      label: 'Biblioteca',
      href: '/workspace?tab=library',
      icon: BookOpen,
      description: 'Estante, leitura e destaques',
    },
    {
      label: 'Tarefas',
      href: '/workspace?tab=tasks',
      icon: ListChecks,
      description: 'Organizar o dia e iniciar o foco',
    },
    { label: 'Metas', href: '/workspace?tab=goals', icon: Goal, description: 'Acompanhar objetivos pessoais' },
    {
      label: 'Favoritos',
      href: '/workspace?tab=links',
      icon: FolderHeart,
      description: 'Guardar e organizar links',
    },
  ]);
  if (owner)
    add(
      'Negócios',
      'Hoje, resultados, estratégia, estrutura e saúde',
      BriefcaseBusiness,
      businessAreas.flatMap((area, index) =>
        area.items.map((i) => ({
          ...i,
          group: area.label,
          icon: [CalendarDays, ChartNoAxesCombined, Compass, Network, ShieldCheck][index],
          href: i.id === 'inicio' ? '/business' : i.href,
        })),
      ),
    );
  add('Produtos e clientes', 'Catálogo, jornada, lançamentos e suporte', Layers, [
    ...from('/products', '/icp', '/support','/audience','/mail'),
    { label: 'Oportunidades', href: '/products?opportunities=1', icon: Compass },
    ...(settings ? [{ label: 'Lançamentos e aprovações', href: '/operation-desk', icon: ListChecks }] : []),
    { label: 'Mapa de clientes', href: '/map', icon: MapPinned },
    ...(settings ? [{ label: 'Crescimento e jornada', href: '/growth', icon: ChartNoAxesCombined }] : []),
  ]);
  add('Criação', 'Ideias, ofertas, funis, anúncios e sites', FlaskConical, [
    ...from('/studio30','/ideas-studio', '/offers', '/funnels', '/hub-ads', '/projects'),
    { label: 'Criar funil', href: '/funnels?action=create', icon: CirclePlus },
    ...(can('MANAGE_TEAM') || settings ? [{ label: 'Canvas', href: '/canvas', icon: PanelsTopLeft }] : []),
  ]);
  if (settings)
    add('E Commerce', 'Produtos físicos, estoque, pedidos e lojas', Store, [
      ...sections.map(({ label, icon, id, group }) => ({
        label,
        icon,
        group,
        href: id === 'today' ? '/ecommerce' : '/ecommerce?tab=' + id,
      })),
      {
        label: 'Cadastrar produto físico',
        href: '/ecommerce?action=new-product',
        icon: CirclePlus,
        group: 'Produtos',
      },
    ]);
  add('Finanças', 'Pessoal, empresa, cobranças e relatórios', Wallet, [
    ...from('/personal-finance', '/finance', '/billing'),
    ...(can('VIEW_REPORTS')
      ? [{ label: 'Resultados da empresa', href: '/analytics', icon: ChartNoAxesCombined }]
      : []),
    { label: 'Registrar despesa pessoal', href: '/personal-finance?action=expense', icon: CirclePlus },
  ]);
  if (owner)
    add(
      'Central de IA',
      'Missões, conexões, Cofre e custos',
      Network,
      groups.flatMap((g) =>
        g.items.map((i) => ({
          ...i,
          group: g.name,
          href: i.id === 'overview' ? '/operations' : '/operations?tab=' + i.id,
        })),
      ),
    );
  if (owner)
    add('Mídia', 'Acervo, processamento e portais', Radio, [
      ...from('/evolucao').map(item => ({ ...item, description: 'Evolução pessoal, leitura, saúde, estilo e rotina' })),
      ...from('/sorte').map(item => ({ ...item, description: 'Loterias, concursos, resultados e finanças do portal' })),
      ...from('/media', '/media/library', '/media/processing', '/media/infra'),
      { label: 'Armazenamento', href: '/media/storage', icon: Store },
      { label: 'Usuários do acervo', href: '/media/users', icon: ShieldCheck },
      { label: 'Inteligência de mídia', href: '/media/insights', icon: ChartNoAxesCombined },
    ]);
  add('Sistema', 'Conhecimento, monitoramento, recuperação e preferências', Settings, [
    { label: 'Biblioteca de prompts', href: '/wiki?tab=prompts', icon: BookOpen },
    ...from('/wiki', '/monitoring', '/settings'),
    { label: 'Lixeira e recuperação', href: '/recovery', icon: RotateCcw },
    ...(settings
      ? [
          { label: 'Configurações da operação', href: '/admin', icon: Gauge },
          { label: 'Auditoria', href: '/compliance', icon: ShieldCheck },
        ]
      : []),
  ]);
  return areas;
}
