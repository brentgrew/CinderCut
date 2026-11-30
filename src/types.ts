export type ThemeId =
  | 'dark'
  | 'light'
  | 'high-contrast'
  | 'black'
  | 'purple'
  | 'blue'
  | 'pink';

export interface ResolutionPreset {
  id: string;
  label: string;
  width: number;
  height: number;
  aspect: string;
}

export const RESOLUTION_PRESETS: ResolutionPreset[] = [
  { id: '480p', label: '480p SD (854×480)', width: 854, height: 480, aspect: '16:9' },
  { id: '720p', label: '720p HD (1280×720)', width: 1280, height: 720, aspect: '16:9' },
  { id: '1080p', label: '1080p Full HD (1920×1080)', width: 1920, height: 1080, aspect: '16:9' },
  { id: '1440p', label: '1440p QHD (2560×1440)', width: 2560, height: 1440, aspect: '16:9' },
  { id: '4k', label: '4K UHD (3840×2160)', width: 3840, height: 2160, aspect: '16:9' },
  { id: 'vertical-1080', label: '1080×1920 Vertical / Shorts (9:16)', width: 1080, height: 1920, aspect: '9:16' },
  { id: 'square-1080', label: '1080×1080 Square (1:1)', width: 1080, height: 1080, aspect: '1:1' },
];

export type MediaType = 'video' | 'image';

export interface MediaItem {
  id: string;
  name: string;
  type: MediaType;
  url: string;
  thumbnail: string;
  duration: number;
  width: number;
  height: number;
  fileSize?: number;
  mimeType?: string;
}

export interface CanvasSlot {
  id: string;
  mediaId: string;
  trimStart: number;
  trimEnd: number;
  currentTime: number;
  isPlaying: boolean;
}

export interface TimelineClip {
  id: string;
  mediaId: string;
  name: string;
  type: MediaType;
  thumbnail: string;
  startTime: number;
  trimStart: number;
  trimEnd: number;
  duration: number;
  sourceWidth: number;
  sourceHeight: number;
}

export interface TransitionDefinition {
  id: string;
  name: string;
  category: 'Fade' | 'Slide' | 'Zoom' | 'Wipe' | 'Stylized' | 'Light';
  description: string;
  accent: string;
}

export interface TimelineTransition {
  id: string;
  transitionId: string;
  name: string;
  seamTime: number;  // exact boundary time between two clips
  startTime: number; // seamTime - duration / 2
  duration: number;  // seconds
  color: string;     // customizable hex color
  intensity: number; // 0.1 to 1.0
  easing: 'linear' | 'ease-in-out' | 'bounce';
}

export interface EffectDefinition {
  id: string;
  name: string;
  category: 'Color' | 'Light' | 'Retro' | 'Stylized' | 'Overlay';
  description: string;
  accent: string;
  defaults: {
    brightness: number; // 0..200 (100 normal)
    contrast: number;   // 0..200 (100 normal)
    saturation: number; // 0..200 (100 normal)
    hue: number;        // -180..180
    blur: number;       // 0..20 px
    tintColor: string;
    tintOpacity: number; // 0..1
  };
}

export interface TimelineEffect {
  id: string;
  effectId: string;
  name: string;
  startTime: number;
  duration: number;
  brightness: number;
  contrast: number;
  saturation: number;
  hue: number;
  blur: number;
  tintColor: string;
  tintOpacity: number;
}

export interface CartoonSoundDefinition {
  id: string;
  name: string;
  category: 'Comedy' | 'Impact' | 'Musical' | 'Action' | 'UI & Retro';
  duration: number;
  accent: string;
}

export interface TimelineAudioClip {
  id: string;
  soundId?: string; // if synthesized cartoon sound
  name: string;
  startTime: number;
  duration: number;
  volume: number; // 0..1
  url?: string;   // if imported audio file
}

export interface YouTubeOverlayConfig {
  showTitleHook: boolean;
  titleText: string;
  showSubscribeCta: boolean;
  channelName: string;
  showLowerThird: boolean;
  lowerThirdText: string;
  showEndScreen: boolean;
  accentColor: string;
  videoTitle: string;
  videoDescription: string;
  tags: string;
}

export interface ProjectData {
  id: string;
  name: string;
  resolutionId: string;
  createdAt: number;
  updatedAt: number;
  thumbnail: string;
  media: MediaItem[];
  canvasSlots: CanvasSlot[];
  timelineClips: TimelineClip[];
  timelineTransitions: TimelineTransition[];
  timelineEffects?: TimelineEffect[];
  timelineAudio?: TimelineAudioClip[];
  youtubeConfig?: YouTubeOverlayConfig;
}

export interface RecentProjectSummary {
  id: string;
  name: string;
  resolutionId: string;
  updatedAt: number;
  thumbnail: string;
  clipCount: number;
}
