import { useEffect, useRef, useState } from "react";
import { CloudRain, Volume2, VolumeX, Plus, Minus } from "lucide-react";

export function Ambience({
  rain,
  toggle,
  zoom,
}: {
  rain: boolean;
  toggle: () => void;
  zoom: (n: number) => void;
}) {
  const [sound, setSound] = useState(false);
  const audio = useRef<AudioContext | null>(null);
  useEffect(
    () => () => {
      if (audio.current) void audio.current.close();
    },
    [],
  );
  function play() {
    if (audio.current) {
      void audio.current.close();
      audio.current = null;
      setSound(false);
      return;
    }
    const context = new AudioContext();
    const buffer = context.createBuffer(1, context.sampleRate * 4, context.sampleRate);
    const samples = buffer.getChannelData(0);
    let soft = 0;
    for (let i = 0; i < samples.length; i++) {
      soft = 0.96 * soft + 0.04 * (Math.random() - 0.5);
      samples[i] = soft * 0.32;
    }
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    source.connect(context.destination);
    source.start();
    audio.current = context;
    setSound(true);
  }
  useEffect(() => {
    const update = () => {
      if (audio.current) void (document.hidden ? audio.current.suspend() : audio.current.resume());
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
          ["Chuva nas janelas", CloudRain, toggle, rain],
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
    </div>
  );
}
