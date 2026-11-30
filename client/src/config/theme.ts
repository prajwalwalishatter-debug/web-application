/**
 * PlotPin Theme & Wallpaper Configuration
 * Centralized configuration for brand wallpapers, patterns, and visual styling.
 */

export const themeConfig = {
  hero: {
    desktopWebp: '/images/hero-bg.webp',
    mobileWebp: '/images/hero-bg-mobile.webp',
    jpgFallback: '/images/hero-bg.jpg',
    svgFallback: '/images/hero-bg.svg',
    darkWebp: '/images/hero-bg-dark.webp',
    darkSvg: '/images/hero-bg-dark.svg',
    aspectRatio: '16/9',
    width: 1920,
    height: 1080,
    mobileWidth: 768,
    mobileHeight: 1024,
  },
  body: {
    backgroundColor: '#f8fafc',
    patternOpacity: 0.04, // 4% subtle dotted grid
    patternGridSize: '24px 24px',
  },
  brand: {
    primary: '#059669', // Emerald 600
    hover: '#047857', // Emerald 700
    tint: '#ecfdf5', // Emerald 50
    border: '#a7f3d0', // Emerald 200
  },
} as const;

export type ThemeConfig = typeof themeConfig;
