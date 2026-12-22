import { useId } from 'react';
import { File, Music2, Film } from 'lucide-react';
import type { MediaItem } from './types';
export function Cover({ item }: { item: MediaItem }) {
  const hue = Array.from(item.title).reduce((n, c) => ((n * 13) % 360) + c.charCodeAt(0), 0) % 360;
  const Icon = item.kind === 'audio' ? Music2 : item.kind === 'video' ? Film : File;
  return item.cover ? (
    <img className="hm-cover" src={item.cover} loading="lazy" alt="" />
  ) : (
    <span
      className="hm-cover"
      style={{ background: 'linear-gradient(135deg,hsl(' + hue + ' 50% 32%),hsl(' + (hue + 62) + ' 60% 12%))' }}
    >
      <Icon size={26} />
    </span>
  );
}
export function Art({ music }: { music: boolean }) {
  const k = 'hm' + useId().replace(/:/g, '');
  return (
    <svg aria-hidden="true" viewBox="0 0 560 280" className="hm-art">
      <defs>
        <radialGradient id={k + 'glow'}>
          <stop stopColor={music ? '#b774ff' : '#ff9860'} stopOpacity=".85" />
          <stop offset="1" stopColor={music ? '#602bcc' : '#ed4b83'} stopOpacity="0" />
        </radialGradient>
        <linearGradient id={k + 'sky'} x2="0" y2="1">
          <stop stopColor="#fffaba" />
          <stop offset="1" stopColor="#ff727b" />
        </linearGradient>
        <linearGradient id={k + 'disc'} x2=".8" y2=".6">
          <stop stopColor="#273251" />
          <stop offset=".4" stopColor="#090b1b" />
          <stop offset=".63" stopColor="#505078" />
          <stop offset=".83" stopColor="#141530" />
        </linearGradient>
      </defs>
      <ellipse cx="316" cy="137" rx="245" ry="205" fill={'url(#' + k + 'glow)'} />
      {Array.from({ length: 56 }, (_, i) => (
        <circle
          key={i}
          cx={83 + ((i * 71) % 465)}
          cy={(i * 133) % 246}
          r={i % 4 === 0 ? 1.1 : 0.55}
          fill="#fff"
          opacity=".6"
        />
      ))}
      {music ? (
        <>
          <circle cx="330" cy="151" r="122" fill={'url(#' + k + 'disc)'} stroke="#cfb2fc" strokeWidth="2" />
          {Array.from({ length: 23 }, (_, i) => (
            <circle key={i} cx="330" cy="151" r={48 + i * 3} fill="none" stroke="#fff" opacity=".13" />
          ))}
          <circle cx="330" cy="151" r="44" fill="#d59bff" />
          <circle cx="330" cy="151" r="6" fill="#171536" />
          {Array.from({ length: 54 }, (_, i) => (
            <rect
              key={i}
              x={60 + i * 4}
              y={170 - 32 * Math.abs(Math.sin(i * 0.23) * Math.cos(i * 0.83))}
              width="2"
              height={3 + 64 * Math.abs(Math.sin(i * 0.23) * Math.cos(i * 0.83))}
              rx="1"
              fill="#fbdcfe"
            />
          ))}
        </>
      ) : (
        <>
          <circle cx="319" cy="125" r="77" fill={'url(#' + k + 'sky)'} />
          <path fill="#6c365e" d="M65 241L187 131 226 153 261 120 342 181 445 92 560 166V280H65Z" />
          <path fill="#39274e" d="M75 262L228 169 256 187 320 156 380 184 504 117 560 132V280H75Z" />
          <path fill="#171932" d="M70 280L166 226 244 235 356 205 464 170 560 183V280Z" />
          <path fill="#f0998c" d="M331 216 Q455 220 339 235T369 280H298 Q250 253 334 231T331 216" />
          {Array.from({ length: 42 }, (_, i) => (
            <path
              key={i}
              transform={
                'translate(' +
                (390 + ((i * 11) % 180)) +
                ' ' +
                (176 + ((i * 17) % 130)) +
                ') scale(' +
                (0.4 + (i % 7) * 0.17) +
                ')'
              }
              fill="#101427"
              d="M0 0L-9 22H-5L-13 33H13L6 22H9Z"
            />
          ))}
        </>
      )}
    </svg>
  );
}
