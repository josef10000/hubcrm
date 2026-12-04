import type { CSSProperties } from 'react';

type HubCentralLogoProps = {
  size?: number;
  className?: string;
  showName?: boolean;
  variant?: 'dark' | 'light';
  nameSize?: 'sm' | 'md' | 'lg';
  nameClassName?: string;
};

/** Mark vetorial oficial do Hub Central, baseado na rede multicolorida da marca. */
export function HubCentralMark({ size = 40, className = '' }: Pick<HubCentralLogoProps, 'size' | 'className'>) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 96 96"
      fill="none"
      role="img"
      aria-label="Hub Central"
      xmlns="http://www.w3.org/2000/svg"
    >
      <g strokeLinecap="round" strokeWidth="7.5">
        <path d="M48 48V20" stroke="#FF9A24" />
        <path d="m48 48 19.8-19.8" stroke="#8FC65B" />
        <path d="M48 48h28" stroke="#0C9FCB" />
        <path d="m48 48 19.8 19.8" stroke="#28B894" />
        <path d="M48 48v28" stroke="#0BB1AA" />
        <path d="M48 48 28.2 67.8" stroke="#E9C13B" />
        <path d="M48 48H20" stroke="#F06432" />
        <path d="M48 48 28.2 28.2" stroke="#F27A2B" />
      </g>
      <g>
        <circle cx="48" cy="17" r="9" fill="#FF9A24" />
        <circle cx="69.2" cy="26.8" r="9" fill="#8FC65B" />
        <circle cx="79" cy="48" r="9" fill="#0C9FCB" />
        <circle cx="69.2" cy="69.2" r="9" fill="#28B894" />
        <circle cx="48" cy="79" r="9" fill="#0BB1AA" />
        <circle cx="26.8" cy="69.2" r="9" fill="#E9C13B" />
        <circle cx="17" cy="48" r="9" fill="#F06432" />
        <circle cx="26.8" cy="26.8" r="9" fill="#F27A2B" />
      </g>
      <circle cx="48" cy="48" r="5.5" fill="#F8FAFC" stroke="#0F172A" strokeWidth="3" />
    </svg>
  );
}

export default function HubCentralLogo({ size = 40, className = '', showName = true, variant = 'dark', nameSize = 'md', nameClassName = '' }: HubCentralLogoProps) {
  const styles: CSSProperties = {
    color: variant === 'light' ? '#0f172a' : '#f8fafc',
    '--hub-central-accent': variant === 'light' ? '#0f766e' : '#5eead4',
  } as CSSProperties;

  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`} style={styles}>
      <HubCentralMark size={size} className="shrink-0" />
      {showName && <span className={`whitespace-nowrap font-semibold tracking-tight ${nameSize === 'sm' ? 'text-sm' : nameSize === 'lg' ? 'text-3xl' : 'text-xl'} ${nameClassName}`}><span>Hub</span> <span style={{ color: 'var(--hub-central-accent)' }}>Central</span></span>}
    </span>
  );
}
