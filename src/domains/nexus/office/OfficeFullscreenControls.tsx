import { media as symplesSites } from "@/shared/mediaOrigins";
import { Music2, Map, Building2, Landmark, Minimize2, Pause, Play, Volume2, VolumeX } from 'lucide-react';
import type { Route } from './city';
import './OfficeFullscreenControls.css';

interface Props {
  onPanorama:()=>void;
  route: Route;
  floorName?: string;
  cityAvailable: boolean;
  insideAvailable: boolean;
  onRoute: (route: Route) => void;
  paused: boolean;
  onPause: () => void;
  sound: boolean;
  onSound: () => void;
  onExit: () => void;
}

export function OfficeFullscreenControls({
  onPanorama, route, floorName, cityAvailable, insideAvailable, onRoute, paused, onPause, sound, onSound, onExit,
}: Props) {
  const station = route==='city' ? 'Mix' : /academia|jogos|arcade/i.test(floorName||'') ? 'Neon Drive' : /caf[eé]|recep|refeit/i.test(floorName||'') ? 'Café Central' : /terraço|observat/i.test(floorName||'') ? 'After Hours' : 'Deep Focus';
  const Playback = paused ? Play : Pause;
  const AudioIcon = sound ? Volume2 : VolumeX;
  const action = paused ? 'Continuar' : 'Pausar';
  return (
    <nav className="office-tour-dock" aria-label="Passeio automático">
      <button type="button" disabled={!insideAvailable} aria-pressed={route === 'inside'}
        onClick={() => onRoute('inside')} aria-label="Office" title="Office">
        <Building2 size={18} aria-hidden="true"/><span>Office</span>
      </button>
      <button type="button" disabled={!cityAvailable} aria-pressed={route === 'city'}
        onClick={() => onRoute('city')} aria-label="Cidade" title="Cidade">
        <Landmark size={18} aria-hidden="true"/><span>Cidade</span>
      </button>
      <button type="button" onClick={onPanorama} aria-label="Hub City" title="Hub City · Panorama fixo">
        <Map size={18} aria-hidden="true"/><span>Hub City</span>
      </button>
      <button type="button" onClick={onPause} aria-label={action + ' passeio'} title={action + ' passeio'}>
        <Playback size={18} aria-hidden="true"/><span>{action}</span>
      </button>
      <button type="button" aria-label="Symples Music" title="Ouvir no Symples Music" onClick={()=>window.open(symplesSites.music+'/#city='+route+'&station='+encodeURIComponent(station),'_blank','noopener,noreferrer')}>
        <Music2 size={18} aria-hidden="true"/><span>Música</span>
      </button>
      <button type="button" onClick={onSound} aria-label="Som" aria-pressed={sound}
        title={sound ? 'Silenciar' : 'Ativar som'}>
        <AudioIcon size={18} aria-hidden="true"/><span>Som</span>
      </button>
      <button type="button" onClick={onExit} aria-label="Sair da tela cheia" title="Sair da tela cheia">
        <Minimize2 size={18} aria-hidden="true"/><span>Sair</span>
      </button>
    </nav>
  );
}
