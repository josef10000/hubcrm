import type { SVGProps } from 'react';

/** Identidade compacta do Estúdio de Ideias usada no app e na tela de entrada. */
export function IdeasStudioLogo(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 64 64" fill="none" role="img" aria-label="Estúdio de Ideias" {...props}>
      <defs>
        <linearGradient id="ideas-studio-tile" x1="8" y1="4" x2="58" y2="62" gradientUnits="userSpaceOnUse">
          <stop stopColor="#17324a" />
          <stop offset="1" stopColor="#101827" />
        </linearGradient>
        <linearGradient id="ideas-studio-orbit" x1="14" y1="15" x2="51" y2="49" gradientUnits="userSpaceOnUse">
          <stop stopColor="#99f6e4" />
          <stop offset=".55" stopColor="#5eead4" />
          <stop offset="1" stopColor="#a78bfa" />
        </linearGradient>
        <radialGradient id="ideas-studio-core" cx="0" cy="0" r="1" gradientTransform="matrix(0 17 -17 0 32 29)" gradientUnits="userSpaceOnUse">
          <stop stopColor="#f0fdfa" />
          <stop offset=".45" stopColor="#99f6e4" />
          <stop offset="1" stopColor="#2dd4bf" />
        </radialGradient>
        <filter id="ideas-studio-glow" x="13" y="9" width="39" height="47" colorInterpolationFilters="sRGB" filterUnits="userSpaceOnUse">
          <feGaussianBlur stdDeviation="3" />
        </filter>
      </defs>
      <rect x="2" y="2" width="60" height="60" rx="20" fill="url(#ideas-studio-tile)" />
      <rect x="2.75" y="2.75" width="58.5" height="58.5" rx="19.25" stroke="#99f6e4" strokeOpacity=".18" strokeWidth="1.5" />
      <path d="M17 42.5 25 20l17 5.5 5 18-15 7-15-8Z" stroke="url(#ideas-studio-orbit)" strokeOpacity=".72" strokeWidth="1.8" />
      <path d="m25 20 7 12 10-6M32 32l-15 10.5m15-10.5 15 11.5M32 32l-1 18.5" stroke="url(#ideas-studio-orbit)" strokeOpacity=".62" strokeWidth="1.5" />
      <circle cx="32" cy="32" r="11" fill="#5eead4" fillOpacity=".26" filter="url(#ideas-studio-glow)" />
      <path d="M32 22.5c-5 0-8.7 3.7-8.7 8.3 0 3.2 1.5 5.1 3.4 7.2 1.2 1.3 1.8 2.3 1.9 3.8h6.8c.1-1.5.7-2.5 1.9-3.8 1.9-2.1 3.4-4 3.4-7.2 0-4.6-3.7-8.3-8.7-8.3Z" fill="url(#ideas-studio-core)" />
      <path d="M28.8 45h6.4m-5.2 3.2h4m-2-25.7v-2.2" stroke="#d5fffa" strokeWidth="1.8" strokeLinecap="round" />
      <circle cx="25" cy="20" r="3" fill="#a7f3d0" stroke="#102332" strokeWidth="1.6" />
      <circle cx="42" cy="25.5" r="3" fill="#c4b5fd" stroke="#102332" strokeWidth="1.6" />
      <circle cx="47" cy="43.5" r="3" fill="#99f6e4" stroke="#102332" strokeWidth="1.6" />
      <circle cx="17" cy="42.5" r="3" fill="#99f6e4" stroke="#102332" strokeWidth="1.6" />
      <circle cx="31" cy="50.5" r="2.6" fill="#c4b5fd" stroke="#102332" strokeWidth="1.5" />
      <path d="M11 15.5h3m-1.5-1.5v3M50 13h2.5m-1.25-1.25v2.5" stroke="#e9fffc" strokeOpacity=".75" strokeWidth="1.2" strokeLinecap="round" />
    </svg>
  );
}
