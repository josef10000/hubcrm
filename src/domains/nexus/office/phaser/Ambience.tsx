import { TourAudio } from '../tourSound';
import { useContext } from 'react';
import { Volume2, VolumeX, Plus, Minus } from 'lucide-react';

export function Ambience({zoom}: {zoom: (n:number) => void}) {
  const audio = useContext(TourAudio);
  if (!audio) return null;
  const { sound, toggle: play, level, failed } = audio;
  return (
    <div className="office-map-tools absolute bottom-3 left-3 z-20 flex gap-1 rounded-xl border border-white/20 bg-slate-950/80 p-1 text-white backdrop-blur-md">
      {(
        [
          ["Diminuir zoom", Minus, () => zoom(-0.25)],
          ["Aumentar zoom", Plus, () => zoom(0.25)],
          ["Som ambiente", sound ? Volume2 : VolumeX, play, sound],
        ] as const
      ).map(([title, Icon, action, pressed]) => (
        <button
          type="button"
          key={title}
          title={title}
          aria-label={title}
          aria-pressed={pressed}
          onClick={action}
          className="rounded-lg p-2 hover:bg-white/10 aria-pressed:bg-teal-300/20 aria-pressed:text-teal-200"
        >
          <Icon size={16} />
        </button>
      ))}
      {sound && (
        <label className="absolute bottom-full left-0 mb-1 flex items-center gap-2 rounded-lg bg-slate-950/85 px-3 py-2 text-xs backdrop-blur-md">
          Volume
          <input
            aria-label="Volume do escritório"
            className="w-24 accent-teal-300"
            type="range"
            min={0}
            max={100}
            value={level}
            onChange={event => audio.volume(event.currentTarget.valueAsNumber)}
          />
        </label>
      )}
      {failed && <span role="status">Som indisponível</span>}
    </div>
  );
}
