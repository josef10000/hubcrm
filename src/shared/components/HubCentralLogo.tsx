import type { CSSProperties } from 'react';
import { homeAngles, homeDuration } from './hubHomeMotion';

export function animateHubHome(button: HTMLButtonElement) {
  const icon = button.querySelector('img');
  if (document.hidden || document.documentElement.dataset.hubMotion === 'off' || !icon?.animate || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  icon.getAnimations().find(animation => animation.id === 'hub-home')?.cancel();
  icon.animate(homeAngles.map(angle => ({ transform: `rotate(${angle}deg)` })), {
    id: 'hub-home',
    duration: homeDuration,
  });
}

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
    <span data-hub-logo="" className={`inline-flex items-center gap-2.5 ${className}`} style={styles}>
      <HubCentralMark size={size} className="shrink-0" alt={showName ? "" : "Hub Central"} />
      {showName && <span data-hub-name="" className={`whitespace-nowrap font-semibold tracking-tight ${nameSize === 'sm' ? 'text-sm' : nameSize === 'lg' ? 'text-3xl' : 'text-xl'} ${nameClassName}`}>Hub Central</span>}
    </span>
  );
}
