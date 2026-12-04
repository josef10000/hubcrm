import { useEffect, useState } from 'react';
import { toast } from 'sonner';

export function useFunnelFullscreen() {
  const [isFullscreen, setIsFullscreen] = useState(false);
  const toggleFullscreen = () => {
    const nextState = !isFullscreen;
    setIsFullscreen(nextState);
    if (nextState) {
      if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {});
      toast.success('Modo Tela Cheia ativado! Clique no ícone de restaurar para sair.');
    } else {
      if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
      toast.info('Modo Tela Cheia desativado.');
    }
  };

  useEffect(() => {
    const handleFullscreenChange = () => {
      if (!document.fullscreenElement) setIsFullscreen(false);
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  return { isFullscreen, toggleFullscreen };
}
