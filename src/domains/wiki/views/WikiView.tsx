import { HubSelect } from '@/shared/components/HubSelect';
import { Link, useSearchParams } from 'react-router-dom';
import { useState, useEffect, Suspense } from 'react';
import { BookOpen, Plus, Star, History, ScrollText, Bot, Search } from 'lucide-react';
import { useCRM, PromptLibrary } from '@crm';
import { useCRMStore } from '@/store/useCRMStore';
import { useAuth, usePermissions } from '@auth';
import type { WikiArticle } from '@/types';
import MemoryPanel from '../components/MemoryPanel';
import WikiEditorModal from '../components/WikiEditorModal';
import WikiArticleDetail from '../components/WikiArticleDetail';
import { topics, eligibleForDavinci, visibleTo } from '../knowledge';

const tabs = [
  ['docs', 'Documentos', BookOpen],
  ['prompts', 'Prompts', ScrollText],
  ['history', 'Revisões', History],
  ['memory', 'Memória dos agentes', Bot],
] as const;
export default function WikiView() {
  const { wikiArticles, userProfile, handleMarkWikiArticleAsRead, effectiveOrgId, offers, clients } = useCRM();
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  const tab =
    params.get('view') === 'memory' ? 'memory' : tabs.find(([id]) => id === params.get('tab'))?.[0] || 'docs';
  const [term, search] = useState('');
  const [category, filter] = useState('');
  const [limit, more] = useState(9);
  const [editor, edit] = useState<WikiArticle | null | undefined>();
  const { hasPermission } = usePermissions();
  const manage = hasPermission('MANAGE_WIKI');
  const subscribe = useCRMStore((s) => s.subscribeToWiki);
  const docs = tab === 'docs' || tab === 'history';
  useEffect(() => {
    if (effectiveOrgId && docs) return subscribe(effectiveOrgId);
  }, [effectiveOrgId, subscribe, docs]);
  const role =
    userProfile?.roleId || (typeof userProfile?.role === 'string' ? userProfile.role : userProfile?.role?.id);
  const visible = wikiArticles
    .filter((a) => visibleTo(a, user?.uid, role, manage))
    .sort((a, b) => b.updatedAt - a.updatedAt);
  const article = visible.find((a) => a.id === params.get('article'));
  const results = visible.filter(
    (a) =>
      (tab !== 'history' || a.revisions?.length) &&
      (!category || a.categories?.some((c) => c === category)) &&
      [a.title, a.content, ...(a.categories || [])].join(' ').toLowerCase().includes(term.toLowerCase().trim()),
  );
  const product = offers.find((o) => o.id === article?.productId);
  const project = clients.find((c) => c.id === article?.projectId);
  if (tab === 'memory')
    return (
      <MemoryPanel
        key={JSON.stringify([effectiveOrgId, user?.uid, params.get('id')])}
        initial={params.get('id') ?? ''}
        back={() => setParams({})}
        scope={{ orgId: effectiveOrgId || '', userId: user?.uid || '' }}
      />
    );
  return (
    <div className="p-4 md:p-7 space-y-5 max-w-7xl mx-auto">
      <header className="flex flex-wrap gap-4 items-center justify-between">
        <div>
          <h2 className="font-semibold text-2xl">Hub Knowledge</h2>
          <p className="text-sm text-text-muted">
            Conhecimento da equipe ·{' '}
            <Link className="text-primary-400" to="/workspace">
              Abrir meu Hub Space
            </Link>
          </p>
        </div>
        {tab === 'docs' && manage && !article && (
          <button
            onClick={() => edit(null)}
            className="inline-flex items-center gap-2 p-3 rounded-xl text-sm bg-primary-500/15 text-primary-400"
          >
            <Plus size={16} />
            Novo documento
          </button>
        )}
      </header>
      <nav aria-label="Hub Knowledge" className="flex flex-wrap gap-2">
        {tabs.map(([id, label, Icon]) => (
          <button
            key={id}
            aria-current={id === tab ? 'page' : undefined}
            onClick={() => {
              filter('');
              search('');
              more(9);
              setParams({ tab: id });
            }}
            className="inline-flex items-center gap-2 text-sm p-2 rounded-xl hover:bg-primary-500/10 aria-[current=page]:text-primary-400 aria-[current=page]:bg-primary-500/15"
          >
            <Icon size={16} />
            {label}
          </button>
        ))}
      </nav>
      {tab === 'prompts' ? (
        <Suspense fallback={<p>Carregando prompts…</p>}>
          <PromptLibrary viewMode="prompts" />
        </Suspense>
      ) : article ? (
        <div className="space-y-5">
          <div className="flex flex-wrap gap-4 text-sm text-primary-400">
            {product && (
              <Link to={'/products?context=' + encodeURIComponent(product.id)}>Produto · {product.name}</Link>
            )}
            {project && (
              <Link to={'/projects?project=' + encodeURIComponent(project.id)}>Projeto · {project.name}</Link>
            )}
            {manage && (
              <span className="text-text-muted">
                {eligibleForDavinci(article)
                  ? 'Leitura pelo DaVinci autorizada para a futura conexão'
                  : 'Leitura pelo DaVinci desativada'}
              </span>
            )}
          </div>
          {!!article.revisions?.length && (
            <details className="hub-panel p-4" open={tab === 'history'}>
              <summary className="cursor-pointer">Versões anteriores · {article.revisions.length}</summary>
              {article.revisions.map((r, i) => (
                <div key={i} className="py-3 text-sm border-t border-text-muted/15 mt-3">
                  <strong>{r.title}</strong> · {r.authorName} · {new Date(r.updatedAt).toLocaleString('pt-BR')}
                  <p className="text-text-muted line-clamp-4 break-words">
                    {r.content.replace(/<[^>]*>/g, ' ')}
                  </p>
                  {manage && (
                    <button
                      className="mt-2 text-primary-400"
                      onClick={() => edit({ ...article, title: r.title, content: r.content, agentRead: false })}
                    >
                      Revisar e restaurar
                    </button>
                  )}
                </div>
              ))}
            </details>
          )}
          <WikiArticleDetail article={article} onBack={() => setParams({ tab })} onEdit={() => edit(article)} />
        </div>
      ) : (
        <>
          <label className="flex items-center gap-2 rounded-xl p-3 border border-text-muted/20 max-w-xl">
            <Search size={16} />
            <input
              type="search"
              placeholder="Filtrar documentos"
              className="bg-transparent w-full text-sm"
              value={term}
              onChange={(e) => {
                search(e.target.value);
                more(9);
              }}
            />
          </label>
          <HubSelect
            value={category}
            aria-label="Categoria dos documentos"
            onChange={(e) => {
              filter(e.target.value);
              more(9);
            }}
          >
            <option value="">Todas as categorias</option>
            {topics.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </HubSelect>
          {tab === 'history' && (
            <p className="text-text-muted text-sm">
              Até cinco versões por documento, conforme o tamanho do texto. O histórico começa na próxima
              edição.
            </p>
          )}
          <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-3">
            {results.slice(0, limit).map((a) => (
              <button
                className="hub-panel p-5 text-left min-w-0 hover:border-primary-400"
                key={a.id}
                onClick={() => {
                  setParams({ tab, article: a.id });
                  void handleMarkWikiArticleAsRead(a.id);
                }}
              >
                <span className="flex gap-2 items-center text-xs text-primary-400">
                  {a.isPopular && <Star size={14} />}
                  {a.categories?.join(' · ')}
                </span>
                <strong className="block my-2 break-words">{a.title}</strong>
                <span className="line-clamp-2 break-words text-sm text-text-muted">
                  {a.content?.replace(/<[^>]*>/g, ' ')}
                </span>
                <small className="block mt-4 text-text-muted">
                  {a.authorName} · {new Date(a.updatedAt).toLocaleDateString('pt-BR')}
                </small>
              </button>
            ))}
          </div>
          {results.length > limit && (
            <button onClick={() => more(limit + 9)} className="text-primary-400">
              Mostrar mais documentos
            </button>
          )}
          {!results.length && (
            <div className="hub-panel p-6 text-sm">
              {term || category ? (
                <button
                  onClick={() => {
                    search('');
                    filter('');
                  }}
                >
                  Nenhum resultado · Limpar filtros
                </button>
              ) : tab === 'history' ? (
                'Nenhuma revisão disponível.'
              ) : manage ? (
                'Crie o primeiro documento da equipe em Novo documento.'
              ) : (
                'Nenhum documento disponível para o seu perfil.'
              )}
            </div>
          )}
        </>
      )}
      {manage && editor !== undefined && (
        <WikiEditorModal isOpen onClose={() => edit(undefined)} initialData={editor} />
      )}
    </div>
  );
}
