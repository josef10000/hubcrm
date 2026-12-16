import { soundscape, type Cue } from "./soundscape";
import { useEffect, useRef, useState } from "react";
import { Volume2, VolumeX, Plus, Minus } from "lucide-react";

export function Ambience({
  zoom,
  channel,
}: {
  channel: { current: ((kind: Cue) => void) | undefined };
  zoom: (n: number) => void;
}) {
  const [sound, setSound] = useState(false);
  const [level, setLevel] = useState(() => {
    try {
      const value = Number(localStorage.getItem("hub-office-volume") ?? 35);
      if (Number.isFinite(value) && value >= 0 && value <= 100) return value;
    } catch {
      /* Session only */
    }
    return 35;
  });
  const [failed, setFailed] = useState(false);
  const audio = useRef<ReturnType<typeof soundscape> | null>(null);
  useEffect(
    () => () => {
      channel.current = undefined;
      void audio.current?.context.close();
      audio.current = null;
    },
    [channel],
  );
  function play() {
    setFailed(false);
    if (audio.current) {
      channel.current = undefined;
      void audio.current.context.close();
      audio.current = null;
      setSound(false);
      return;
    }
    try {
      const synth = soundscape(level);
      audio.current = synth;
      channel.current = synth.cue;
      void synth.context.resume().catch(() => setFailed(true));
      setSound(true);
    } catch {
      setFailed(true);
    }
  }
  useEffect(() => {
    const update = () => {
      if (audio.current)
        void (document.hidden ? audio.current.context.suspend() : audio.current.context.resume());
    };
    document.addEventListener("visibilitychange", update);
    return () => document.removeEventListener("visibilitychange", update);
  }, []);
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
            onChange={(e) => {
              const volume = e.currentTarget.valueAsNumber;
              audio.current?.gain(volume);
              setLevel(volume);
              try {
                localStorage.setItem("hub-office-volume", String(volume));
              } catch {
                /* Session only */
              }
            }}
          />
        </label>
      )}
      {failed && <span role="status">Som indisponível</span>}
    </div>
  );
}
