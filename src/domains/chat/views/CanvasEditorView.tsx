import React, { lazy, Suspense, useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import type { Editor, TLAssetStore } from 'tldraw';
import { canvasService, CanvasDocument } from '@/services/canvasService';
import { ArrowLeft, MonitorPlay, Save, Building2, Lightbulb } from 'lucide-react';
import { useAuth } from '@auth';
import { toast } from 'sonner';
import CanvasVersions from '../components/CanvasVersions';
import { useFirestoreSync } from '@/hooks/useFirestoreSync';

const CanvasSurface = lazy(() => import('../components/CanvasSurface'));

/**
 * Verifica se um objeto JSON parseado é um snapshot tldraw válido.
 * O snapshot da tldraw v3 deve conter pelo menos a key 'store' e 'schema'.
 */
function isValidTldrawSnapshot(obj: unknown): boolean {
  if (!obj || typeof obj !== 'object') return false;
  const snap = obj as Record<string, unknown>;
  if (!snap.store || typeof snap.store !== 'object') return false;
  if (!snap.schema || typeof snap.schema !== 'object') return false;
  return Object.keys(snap.store).length > 0;
}

export default function CanvasEditorView({ standalone = false }: { standalone?: boolean }) {
  const { id } = useParams<{ id: string }>();
  const { userProfile } = useAuth();
  const orgId = userProfile?.orgId;

  if (!orgId || !id) return <LoadingCanvas />;
  return <CanvasDocumentEditor key={`${orgId}/${id}`} orgId={orgId} canvasId={id} standalone={standalone} />;
}

function LoadingCanvas() {
  return (
    <div className="flex flex-1 items-center justify-center bg-gray-50 dark:bg-gray-900" role="status">
      <span className="sr-only">Carregando quadro</span>
      <div className="h-8 w-8 animate-spin rounded-full border-b-2 border-indigo-600" />
    </div>
  );
}

function CanvasDocumentEditor({ orgId, canvasId, standalone }: { orgId: string; canvasId: string; standalone: boolean }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const importIdeaId = searchParams.get('ideaId');
  const returnPath = searchParams.get('from') === 'ideas-studio' ? '/ideas-studio' : searchParams.get('from') === 'ideas' ? '/ideas' : standalone ? '/ideas-studio/canvas' : '/canvas';
  const [canvas, setCanvas] = useState<CanvasDocument | null>(null);
  const [loading, setLoading] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [editor, setEditor] = useState<Editor | null>(null);
  
  const containerRef = useRef<HTMLDivElement>(null);
  const importedIdeaRef = useRef('');
  
  // Configuração do Asset Store para ImgBB (Memoizado para evitar re-renders infinitos)
  const assetStore = useMemo<TLAssetStore>(() => ({
    async upload(_asset, file) {
      try {
        const { uploadImageToImgBB } = await import('@/lib/imgbb');
        const url = await uploadImageToImgBB(file);
        if (url) return { src: url };
        throw new Error("Upload failed");
      } catch (e) {
        console.error("Hub Canvas: Erro no upload ImgBB:", e);
        throw e;
      }
    },
    resolve(asset) {
      return asset.props.src;
    }
  }), []);

  // Hook para Multiplayer via Firestore
  const { isSynced, isSaving } = useFirestoreSync(editor, orgId, canvasId);

  useEffect(() => {
    let cancelled = false;
    void canvasService.getCanvas(orgId, canvasId)
      .then(data => {
        if (cancelled) return;
        if (data) {
          setCanvas(data);
        } else {
          toast.error('Quadro não encontrado.');
          navigate(standalone ? '/ideas-studio/canvas' : '/canvas');
        }
      })
      .catch(error => {
        if (cancelled) return;
        console.error('Error loading canvas:', error);
        toast.error('Erro ao carregar o quadro.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, [canvasId, navigate, orgId]);

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
    };
  }, []);

  const handleMount = useCallback((newEditor: Editor) => {
    setEditor(newEditor);
    
    // Carregar dados iniciais do snapshot salvo (fallback para quadros antigos)
    const docString = canvas?.document;
    if (docString && docString !== '{}') {
      try {
        const parsed = JSON.parse(docString);
        
        if (isValidTldrawSnapshot(parsed)) {
          // Sanitização preventiva do snapshot antes de carregar
          const store = parsed.store as Record<string, any>;
          Object.values(store).forEach(record => {
            if (record.typeName === 'shape' && record.type === 'geo') {
              if (record.props && 'text' in record.props) {
                delete record.props.text;
              }
            }
          });
          newEditor.store.loadSnapshot(parsed as any);
        } else {
          console.warn('Hub Canvas: snapshot salvo não é válido, iniciando canvas limpo.', parsed);
        }
      } catch (e) {
        console.error('Hub Canvas: erro ao restaurar snapshot:', e);
        toast.error('Não foi possível restaurar o conteúdo anterior do quadro.');
      }
    }
  }, [canvas?.document]);

  useEffect(() => {
    if (!editor || !importIdeaId || importedIdeaRef.current === importIdeaId) return;
    importedIdeaRef.current = importIdeaId;
    void Promise.all([import('@/domains/ideas/ideasService'), import('tldraw')]).then(async ([{ ideasService }, { toRichText }]) => ideasService.get(orgId, importIdeaId).then(async idea => {
      if (!idea) { toast.error('A ideia vinculada não foi encontrada.'); return; }
      const existing = editor.getCurrentPageShapes().some(shape => shape.meta?.ideaId === idea.id);
      if (!existing) {
        const viewport = editor.getViewportPageBounds();
        editor.createShape({
          type: 'note',
          x: viewport.x + viewport.w / 2 - 100,
          y: viewport.y + viewport.h / 2 - 80,
          props: { richText: toRichText(`${idea.title}\n\n${idea.body}${idea.url ? `\n\n${idea.url}` : ''}`), color: 'yellow' },
          meta: { ideaId: idea.id },
        });
      }
      if (!idea.canvasIds.includes(canvasId)) await ideasService.update(orgId, idea.id, { canvasIds: [...idea.canvasIds, canvasId] });
      toast.success(existing ? 'Ideia já estava nesta prancheta.' : 'Ideia adicionada como nota vinculada.');
    })).catch(() => toast.error('Não foi possível adicionar a ideia ao Canvas.'));
  }, [canvasId, editor, importIdeaId, orgId]);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      containerRef.current?.requestFullscreen().catch(err => {
        console.error(`Error attempting to enable fullscreen: ${err.message}`);
      });
    } else {
      document.exitFullscreen();
    }
  };

  if (loading) {
    return <LoadingCanvas />;
  }

  if (!canvas) return null;

  return (
    <div className="flex-1 flex flex-col h-full bg-gray-50 dark:bg-gray-900 overflow-hidden">
      {/* Header Panel */}
      <div className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 px-4 py-3 flex items-center justify-between shrink-0 z-10">
        <div className="flex min-w-0 items-center gap-2">
          <button
            aria-label="Voltar"
            onClick={() => navigate(returnPath)}
            className="p-2 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          
          <div className="min-w-0">
            <h1 className="truncate text-lg font-semibold text-gray-900 dark:text-white">
              {canvas.title}
            </h1>
            <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
              {!isSynced ? (
                <span>Sincronizando…</span>
              ) : isSaving ? (
                <span className="flex items-center gap-1 text-indigo-500">
                  <div className="w-2 h-2 rounded-full bg-indigo-500 animate-pulse"></div>
                  Salvando...
                </span>
              ) : (
                <span className="flex items-center gap-1 text-green-500">
                  <Save className="w-3 h-3" />
                  Salvo
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1 sm:gap-3">
          {user && editor && <CanvasVersions orgId={orgId} canvasId={canvasId} userId={user.uid}
            title={canvas.title} editor={editor} standalone={standalone} disabled={!isSynced || isSaving}/>}
          <button onClick={() => navigate(standalone ? `/ideas-studio?canvasId=${encodeURIComponent(canvasId)}` : `/ideas?canvasId=${encodeURIComponent(canvasId)}`)} className="flex items-center gap-2 rounded-lg border border-teal-300/20 bg-teal-300/10 px-3 py-2 text-sm text-teal-200 hover:bg-teal-300/15" title="Escolher uma ideia para esta prancheta">
            <Lightbulb className="h-4 w-4" /><span className="hidden sm:inline">Ideias</span>
          </button>
          <button
            onClick={toggleFullscreen}
            className="flex items-center gap-2 px-4 py-2 bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-100 dark:hover:bg-indigo-900/50 rounded-lg font-medium transition-colors"
            title="Modo Apresentação (Tela Cheia)"
          >
            <MonitorPlay className="w-4 h-4" />
            <span className="hidden sm:inline">Apresentar</span>
          </button>
        </div>
      </div>

      {/* Canvas Area */}
      <div 
        ref={containerRef} 
        className="flex flex-1 relative bg-[#F8F9FA] dark:bg-[#121212]"
        style={{ width: '100%', height: '100%' }}
      >
        <Suspense fallback={<LoadingCanvas />}>
          <CanvasSurface onMount={handleMount} assets={assetStore} />
        </Suspense>
        
        {/* Floating exit fullscreen button when in fullscreen */}
        {isFullscreen && (
          <button
            onClick={toggleFullscreen}
            className="absolute top-4 right-4 z-[9999] bg-gray-900/80 text-white px-4 py-2 rounded-full hover:bg-gray-800 backdrop-blur shadow-lg flex items-center gap-2"
          >
            Sair da Apresentação (Esc)
          </button>
        )}
      </div>
    </div>
  );
}
