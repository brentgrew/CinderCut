import { EffectDefinition } from '../types';

const base = (
  overrides: Partial<EffectDefinition['defaults']> = {}
): EffectDefinition['defaults'] => ({
  brightness: 100,
  contrast: 100,
  saturation: 100,
  hue: 0,
  blur: 0,
  tintColor: '#f97316',
  tintOpacity: 0,
  ...overrides,
});

export const EFFECTS: EffectDefinition[] = [
  // Color (10)
  { id: 'warm-glow', name: 'Warm Sunset', category: 'Color', description: 'Rich golden warmth', accent: '#f97316', defaults: base({ brightness: 105, saturation: 120, tintColor: '#f97316', tintOpacity: 0.14 }) },
  { id: 'cool-cinema', name: 'Cool Cinema', category: 'Color', description: 'Crisp icy blue grade', accent: '#38bdf8', defaults: base({ contrast: 112, saturation: 90, tintColor: '#0284c7', tintOpacity: 0.16 }) },
  { id: 'noir-bw', name: 'Noir B&W', category: 'Color', description: 'High-contrast monochrome', accent: '#94a3b8', defaults: base({ contrast: 135, saturation: 0 }) },
  { id: 'vintage-sepia', name: 'Vintage Sepia', category: 'Color', description: 'Classic warm sepia tone', accent: '#d97706', defaults: base({ saturation: 45, contrast: 108, tintColor: '#b45309', tintOpacity: 0.25 }) },
  { id: 'vivid-pop', name: 'Vivid Pop', category: 'Color', description: 'Punchy YouTube color boost', accent: '#ec4899', defaults: base({ brightness: 104, contrast: 115, saturation: 145 }) },
  { id: 'teal-orange', name: 'Teal & Orange', category: 'Color', description: 'Blockbuster movie grade', accent: '#14b8a6', defaults: base({ contrast: 118, saturation: 120, tintColor: '#0d9488', tintOpacity: 0.12 }) },
  { id: 'pastel-dream', name: 'Pastel Dream', category: 'Color', description: 'Soft lifted pastel tones', accent: '#f472b6', defaults: base({ brightness: 115, contrast: 88, saturation: 110, tintColor: '#f9a8d4', tintOpacity: 0.14 }) },
  { id: 'cyberpunk', name: 'Cyberpunk Neon', category: 'Color', description: 'Electric magenta-cyan vibe', accent: '#a855f7', defaults: base({ contrast: 130, saturation: 160, hue: 25, tintColor: '#a855f7', tintOpacity: 0.18 }) },
  { id: 'emerald-forest', name: 'Emerald Forest', category: 'Color', description: 'Lush moody greens', accent: '#10b981', defaults: base({ contrast: 110, saturation: 115, tintColor: '#059669', tintOpacity: 0.16 }) },
  { id: 'crimson-drama', name: 'Crimson Drama', category: 'Color', description: 'Deep red dramatic tint', accent: '#ef4444', defaults: base({ contrast: 122, tintColor: '#dc2626', tintOpacity: 0.2 }) },

  // Light (8)
  { id: 'high-key', name: 'High Key Bright', category: 'Light', description: 'Airy studio brightness', accent: '#fde047', defaults: base({ brightness: 128, contrast: 95 }) },
  { id: 'low-key', name: 'Low Key Moody', category: 'Light', description: 'Dark shadowed atmosphere', accent: '#334155', defaults: base({ brightness: 75, contrast: 130 }) },
  { id: 'golden-hour', name: 'Golden Hour', category: 'Light', description: 'Late afternoon sun glow', accent: '#fbbf24', defaults: base({ brightness: 110, saturation: 125, tintColor: '#f59e0b', tintOpacity: 0.2 }) },
  { id: 'dreamy-bloom', name: 'Dreamy Bloom', category: 'Light', description: 'Soft ethereal glow blur', accent: '#e879f9', defaults: base({ brightness: 112, blur: 2, tintColor: '#f5d0fe', tintOpacity: 0.12 }) },
  { id: 'sun-flare', name: 'Sun Flare', category: 'Light', description: 'Corner sunbeam overlay', accent: '#fb923c', defaults: base({ brightness: 108, tintColor: '#fb923c', tintOpacity: 0.18 }) },
  { id: 'moonlight', name: 'Moonlight', category: 'Light', description: 'Cool nocturnal silver-blue', accent: '#60a5fa', defaults: base({ brightness: 82, saturation: 65, tintColor: '#1d4ed8', tintOpacity: 0.22 }) },
  { id: 'overexpose', name: 'Flash Overexpose', category: 'Light', description: 'High-energy blown highlights', accent: '#f8fafc', defaults: base({ brightness: 150, contrast: 115 }) },
  { id: 'vignette-pro', name: 'Cinema Vignette', category: 'Light', description: 'Darkened edge focus', accent: '#475569', defaults: base({ contrast: 110 }) },

  // Retro (8)
  { id: 'vhs-tape', name: 'VHS Tape', category: 'Retro', description: '90s home video scanlines', accent: '#6366f1', defaults: base({ contrast: 112, saturation: 125, blur: 0.5 }) },
  { id: 'crt-monitor', name: 'CRT Scanlines', category: 'Retro', description: 'Arcade monitor horizontal lines', accent: '#22c55e', defaults: base({ contrast: 118, tintColor: '#22c55e', tintOpacity: 0.08 }) },
  { id: 'film-grain', name: '35mm Film Grain', category: 'Retro', description: 'Organic analog grain texture', accent: '#a8a29e', defaults: base({ contrast: 108, saturation: 92 }) },
  { id: 'old-projector', name: '1920s Projector', category: 'Retro', description: 'Sepia flicker & vertical scratches', accent: '#78716c', defaults: base({ saturation: 15, contrast: 130, tintColor: '#a16207', tintOpacity: 0.22 }) },
  { id: 'polaroid', name: 'Polaroid Fade', category: 'Retro', description: 'Faded blacks & warm highlights', accent: '#fb7185', defaults: base({ brightness: 108, contrast: 85, saturation: 90, tintColor: '#f43f5e', tintOpacity: 0.1 }) },
  { id: 'kodachrome', name: 'Kodachrome 64', category: 'Retro', description: 'Rich classic slide film', accent: '#ea580c', defaults: base({ contrast: 122, saturation: 130, tintColor: '#ea580c', tintOpacity: 0.08 }) },
  { id: 'gameboy', name: 'Pocket Green', category: 'Retro', description: 'Classic 4-shade green handheld', accent: '#84cc16', defaults: base({ saturation: 0, contrast: 140, tintColor: '#65a30d', tintOpacity: 0.45 }) },
  { id: 'camcorder', name: 'REC Camcorder', category: 'Retro', description: 'Red REC dot & viewfinder frame', accent: '#ef4444', defaults: base({ contrast: 105 }) },

  // Stylized (8)
  { id: 'soft-blur', name: 'Gaussian Blur', category: 'Stylized', description: 'Smooth background-style blur', accent: '#38bdf8', defaults: base({ blur: 6 }) },
  { id: 'hue-shift', name: 'Psychedelic Hue', category: 'Stylized', description: 'Bold 120° color wheel shift', accent: '#d946ef', defaults: base({ hue: 120, saturation: 150 }) },
  { id: 'invert-neg', name: 'Film Negative', category: 'Stylized', description: 'Inverted negative colors', accent: '#06b6d4', defaults: base({ contrast: 110 }) },
  { id: 'thermal', name: 'Thermal Vision', category: 'Stylized', description: 'Infrared heat-map look', accent: '#f97316', defaults: base({ contrast: 155, saturation: 180, hue: -40 }) },
  { id: 'night-vision', name: 'Night Vision', category: 'Stylized', description: 'Tactical green NVG optics', accent: '#22c55e', defaults: base({ brightness: 118, contrast: 135, saturation: 0, tintColor: '#16a34a', tintOpacity: 0.45 }) },
  { id: 'comic-pop', name: 'Comic Book Pop', category: 'Stylized', description: 'Hyper-saturated ink contrast', accent: '#eab308', defaults: base({ contrast: 165, saturation: 175 }) },
  { id: 'duotone-ember', name: 'Duotone Ember', category: 'Stylized', description: 'Cinder Cut signature orange-dark', accent: '#f97316', defaults: base({ saturation: 0, contrast: 135, tintColor: '#f97316', tintOpacity: 0.38 }) },
  { id: 'duotone-violet', name: 'Duotone Violet', category: 'Stylized', description: 'Deep purple duotone wash', accent: '#8b5cf6', defaults: base({ saturation: 0, contrast: 130, tintColor: '#7c3aed', tintOpacity: 0.4 }) },

  // Overlay (6)
  { id: 'letterbox', name: 'Cinema Letterbox', category: 'Overlay', description: '2.39:1 widescreen black bars', accent: '#1e293b', defaults: base() },
  { id: 'ember-sparks', name: 'Ember Sparks', category: 'Overlay', description: 'Floating glowing cinder particles', accent: '#fb923c', defaults: base({ tintColor: '#f97316', tintOpacity: 0.08 }) },
  { id: 'snowfall', name: 'Soft Snowfall', category: 'Overlay', description: 'Falling winter snow particles', accent: '#e2e8f0', defaults: base() },
  { id: 'rain-streaks', name: 'Neon Rain', category: 'Overlay', description: 'Diagonal rain streaks overlay', accent: '#38bdf8', defaults: base({ tintColor: '#0ea5e9', tintOpacity: 0.1 }) },
  { id: 'chromatic-split', name: 'RGB Fringe', category: 'Overlay', description: 'Subtle chromatic edge split', accent: '#f43f5e', defaults: base({ contrast: 108 }) },
  { id: 'frame-border', name: 'Studio Frame', category: 'Overlay', description: 'Clean colored accent border', accent: '#f97316', defaults: base({ tintColor: '#f97316', tintOpacity: 0 }) },
];
