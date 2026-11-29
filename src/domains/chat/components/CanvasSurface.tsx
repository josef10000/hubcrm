import { Tldraw, type Editor, type TLAssetStore } from 'tldraw';
import 'tldraw/tldraw.css';

interface CanvasSurfaceProps {
  onMount: (editor: Editor) => void;
  assets: TLAssetStore;
}

export default function CanvasSurface({ onMount, assets }: CanvasSurfaceProps) {
  return <Tldraw onMount={onMount} inferDarkMode assets={assets} />;
}
