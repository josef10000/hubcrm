import type { CSSProperties } from 'react';

type HubCentralLogoProps = {
  size?: number;
  className?: string;
  showName?: boolean;
  variant?: 'dark' | 'light';
  nameSize?: 'sm' | 'md' | 'lg';
  nameClassName?: string;
};

export function HubCentralMark({
  size = 40,
  className,
  alt = 'Hub Central',
}: Pick<HubCentralLogoProps, 'size' | 'className'> & { alt?: string }) {
  return <img src="/hub-central.svg" width={size} height={size} className={className} alt={alt} />;
}

export default function HubCentralLogo({ size = 40, className = '', showName = true, variant = 'dark', nameSize = 'md', nameClassName = '' }: HubCentralLogoProps) {
  const styles: CSSProperties = {
    color: variant === 'light' ? '#0f172a' : '#f8fafc',
  } as CSSProperties;

  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`} style={styles}>
      <HubCentralMark size={size} className="shrink-0" alt={showName ? "" : "Hub Central"} />
      {showName && <span className={`whitespace-nowrap font-semibold tracking-tight ${nameSize === 'sm' ? 'text-sm' : nameSize === 'lg' ? 'text-3xl' : 'text-xl'} ${nameClassName}`}>Hub Central</span>}
    </span>
  );
}
