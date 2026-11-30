/**
 * HubCRM Design Tokens — Padrão Dark Absolute
 * Estes tokens definem a identidade visual central do ecossistema.
 */

export const HUB_TOKENS = {
  colors: {
    background: 'var(--surface-bg)', // Black Absolute
    surface: 'var(--surface-glass)', // Glassmorphism surface
    border: 'var(--hub-border)',
    primary: {
      DEFAULT: 'var(--primary-500)',
      hover: 'var(--primary-600)',
      glow: 'color-mix(in srgb, var(--primary-500) 50%, transparent)',
    },
    success: 'var(--color-success)',
    warning: 'var(--color-warning)',
    error: 'var(--color-error)',
  },
  
  blur: {
    sm: 'blur(4px)',
    md: 'blur(8px)',
    lg: 'blur(12px)',
    xl: 'blur(20px)',
  },

  transitions: {
    default: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
    slow: 'all 0.5s ease-in-out',
    spring: 'all 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275)',
  },

  shadows: {
    glass: '0 8px 32px 0 rgba(0, 0, 0, 0.37)',
    glow: '0 0 15px color-mix(in srgb, var(--primary-500) 30%, transparent)',
  },

  spacing: {
    container: 'max-w-7xl mx-auto px-4 sm:px-6 lg:px-8',
    card: 'p-6 rounded-2xl',
  }
} as const;

export const GLASS_STYLES = {
  base: {
    backgroundColor: HUB_TOKENS.colors.surface,
    backdropFilter: HUB_TOKENS.blur.xl,
    WebkitBackdropFilter: HUB_TOKENS.blur.xl,
    border: `1px solid ${HUB_TOKENS.colors.border}`,
    boxShadow: HUB_TOKENS.shadows.glass,
  },
  hover: {
    borderColor: 'color-mix(in srgb, var(--text-muted) 40%, transparent)',
    backgroundColor: 'var(--surface-elevated)',
  }
};
