import {
  MediaItem,
  ResolutionPreset,
  TimelineClip,
  TimelineEffect,
  TimelineTransition,
  YouTubeOverlayConfig,
} from '../types';

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  const num = parseInt(full, 16);
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `rgba(${r}, ${g}, ${b}, ${Math.max(0, Math.min(1, alpha))})`;
}

function easeProgress(p: number, easing: TimelineTransition['easing']): number {
  const clamped = Math.max(0, Math.min(1, p));
  if (easing === 'ease-in-out') {
    return clamped < 0.5
      ? 2 * clamped * clamped
      : 1 - Math.pow(-2 * clamped + 2, 2) / 2;
  }
  if (easing === 'bounce') {
    return Math.abs(Math.sin(clamped * Math.PI * 1.5)) * clamped;
  }
  return clamped;
}

function drawScaledMedia(
  ctx: CanvasRenderingContext2D,
  source: HTMLVideoElement | HTMLImageElement,
  srcW: number,
  srcH: number,
  targetW: number,
  targetH: number
) {
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  const srcAspect = srcW / Math.max(1, srcH);
  const dstAspect = targetW / Math.max(1, targetH);

  let drawW = targetW;
  let drawH = targetH;
  let offsetX = 0;
  let offsetY = 0;

  if (srcAspect > dstAspect) {
    drawW = targetW;
    drawH = targetW / srcAspect;
    offsetY = (targetH - drawH) / 2;
  } else {
    drawH = targetH;
    drawW = targetH * srcAspect;
    offsetX = (targetW - drawW) / 2;
  }

  ctx.drawImage(source, offsetX, offsetY, drawW, drawH);
}

function applyEffectOverlay(
  ctx: CanvasRenderingContext2D,
  fx: TimelineEffect,
  time: number,
  w: number,
  h: number
) {
  ctx.save();

  // Tint color wash
  if (fx.tintOpacity > 0) {
    ctx.fillStyle = hexToRgba(fx.tintColor, fx.tintOpacity);
    ctx.fillRect(0, 0, w, h);
  }

  // Procedural overlays for specific effect IDs
  switch (fx.effectId) {
    case 'vignette-pro': {
      const grad = ctx.createRadialGradient(w / 2, h / 2, w * 0.25, w / 2, h / 2, w * 0.72);
      grad.addColorStop(0, 'rgba(0,0,0,0)');
      grad.addColorStop(1, 'rgba(0,0,0,0.75)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
      break;
    }
    case 'letterbox': {
      const barH = h * 0.12;
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, w, barH);
      ctx.fillRect(0, h - barH, w, barH);
      break;
    }
    case 'crt-monitor':
    case 'vhs-tape': {
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      for (let y = 0; y < h; y += 6) {
        ctx.fillRect(0, y, w, 2);
      }
      break;
    }
    case 'camcorder': {
      ctx.strokeStyle = 'rgba(255,255,255,0.75)';
      ctx.lineWidth = Math.max(3, w * 0.004);
      const m = w * 0.05;
      const len = w * 0.05;
      // 4 corners
      ctx.beginPath();
      ctx.moveTo(m, m + len); ctx.lineTo(m, m); ctx.lineTo(m + len, m);
      ctx.moveTo(w - m - len, m); ctx.lineTo(w - m, m); ctx.lineTo(w - m, m + len);
      ctx.moveTo(m, h - m - len); ctx.lineTo(m, h - m); ctx.lineTo(m + len, h - m);
      ctx.moveTo(w - m - len, h - m); ctx.lineTo(w - m, h - m); ctx.lineTo(w - m, h - m - len);
      ctx.stroke();
      if (Math.floor(time * 2) % 2 === 0) {
        ctx.fillStyle = '#ef4444';
        ctx.beginPath();
        ctx.arc(m + 24, m + 28, 10, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#ffffff';
      ctx.font = `bold ${Math.round(h * 0.032)}px monospace`;
      ctx.fillText('REC', m + 42, m + 36);
      break;
    }
    case 'ember-sparks': {
      for (let i = 0; i < 24; i++) {
        const px = ((i * 197 + time * 90) % w);
        const py = h - ((i * 131 + time * 140) % h);
        ctx.fillStyle = i % 2 === 0 ? 'rgba(251,146,60,0.85)' : 'rgba(253,224,71,0.75)';
        ctx.beginPath();
        ctx.arc(px, py, 3 + (i % 4), 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'snowfall': {
      ctx.fillStyle = 'rgba(255,255,255,0.8)';
      for (let i = 0; i < 32; i++) {
        const px = ((i * 163 + Math.sin(time + i) * 35) % w + w) % w;
        const py = (i * 97 + time * 110) % h;
        ctx.beginPath();
        ctx.arc(px, py, 2 + (i % 4), 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'rain-streaks': {
      ctx.strokeStyle = 'rgba(125,211,252,0.55)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 35; i++) {
        const px = (i * 113 + time * 260) % w;
        const py = (i * 89 + time * 520) % h;
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(px - 8, py + 28);
        ctx.stroke();
      }
      break;
    }
    case 'frame-border': {
      ctx.strokeStyle = fx.tintColor;
      ctx.lineWidth = Math.max(12, w * 0.02);
      ctx.strokeRect(0, 0, w, h);
      break;
    }
    default:
      break;
  }

  ctx.restore();
}

function applyTransitionOverlay(
  ctx: CanvasRenderingContext2D,
  tr: TimelineTransition,
  rawP: number,
  w: number,
  h: number
) {
  const p = easeProgress(rawP, tr.easing);
  const bell = Math.sin(p * Math.PI) * tr.intensity;
  const col = tr.color || '#000000';

  ctx.save();
  switch (tr.transitionId) {
    case 'cross-dissolve':
    case 'dip-color':
      ctx.fillStyle = hexToRgba(col, bell * 0.85);
      ctx.fillRect(0, 0, w, h);
      break;
    case 'fade-black':
      ctx.fillStyle = `rgba(0, 0, 0, ${bell})`;
      ctx.fillRect(0, 0, w, h);
      break;
    case 'fade-white':
    case 'luma-fade':
      ctx.fillStyle = `rgba(255, 255, 255, ${bell})`;
      ctx.fillRect(0, 0, w, h);
      break;
    case 'flash-burn':
    case 'film-burn':
    case 'light-leak': {
      const grad = ctx.createRadialGradient(w * p, h / 2, 10, w / 2, h / 2, w * 0.8);
      grad.addColorStop(0, hexToRgba('#fff7ed', bell));
      grad.addColorStop(0.5, hexToRgba(col, bell * 0.8));
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
      break;
    }
    case 'lens-flare': {
      const grad = ctx.createLinearGradient(0, h * 0.42, 0, h * 0.58);
      grad.addColorStop(0, 'rgba(0,0,0,0)');
      grad.addColorStop(0.5, hexToRgba(col, bell));
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, h * 0.4, w, h * 0.2);
      break;
    }
    case 'strobe-flash':
      if (Math.floor(p * 12) % 2 === 0) {
        ctx.fillStyle = hexToRgba(col, tr.intensity * 0.85);
        ctx.fillRect(0, 0, w, h);
      }
      break;
    case 'slide-left':
    case 'whip-pan-left':
      ctx.fillStyle = hexToRgba(col, 0.88 * tr.intensity);
      ctx.fillRect(w * (1 - p), 0, w * 0.35, h);
      break;
    case 'slide-right':
    case 'whip-pan-right':
      ctx.fillStyle = hexToRgba(col, 0.88 * tr.intensity);
      ctx.fillRect(w * p - w * 0.35, 0, w * 0.35, h);
      break;
    case 'slide-up':
      ctx.fillStyle = hexToRgba(col, 0.88 * tr.intensity);
      ctx.fillRect(0, h * (1 - p), w, h * 0.35);
      break;
    case 'slide-down':
    case 'bounce-drop':
      ctx.fillStyle = hexToRgba(col, 0.88 * tr.intensity);
      ctx.fillRect(0, h * p - h * 0.35, w, h * 0.35);
      break;
    case 'wipe-left':
      ctx.fillStyle = col;
      ctx.fillRect(w * (1 - bell), 0, w * bell, h);
      break;
    case 'wipe-right':
      ctx.fillStyle = col;
      ctx.fillRect(0, 0, w * bell, h);
      break;
    case 'wipe-up':
      ctx.fillStyle = col;
      ctx.fillRect(0, h * (1 - bell), w, h * bell);
      break;
    case 'wipe-down':
      ctx.fillStyle = col;
      ctx.fillRect(0, 0, w, h * bell);
      break;
    case 'diagonal-wipe':
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(w * 2 * bell, 0);
      ctx.lineTo(0, h * 2 * bell);
      ctx.closePath();
      ctx.fill();
      break;
    case 'clock-wipe':
      ctx.fillStyle = hexToRgba(col, 0.9);
      ctx.beginPath();
      ctx.moveTo(w / 2, h / 2);
      ctx.arc(w / 2, h / 2, Math.hypot(w, h), -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * bell);
      ctx.closePath();
      ctx.fill();
      break;
    case 'diamond-wipe':
    case 'star-burst': {
      const r = Math.hypot(w, h) * 0.55 * bell;
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(w / 2, h / 2 - r);
      ctx.lineTo(w / 2 + r, h / 2);
      ctx.lineTo(w / 2, h / 2 + r);
      ctx.lineTo(w / 2 - r, h / 2);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'barn-doors':
    case 'curtain-split': {
      ctx.fillStyle = col;
      const panelW = (w / 2) * bell;
      ctx.fillRect(0, 0, panelW, h);
      ctx.fillRect(w - panelW, 0, panelW, h);
      break;
    }
    case 'checkerboard':
    case 'pixelate': {
      const cols = 10;
      const rows = 6;
      const cw = w / cols;
      const ch = h / rows;
      ctx.fillStyle = hexToRgba(col, bell);
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          if ((r + c) % 2 === 0) ctx.fillRect(c * cw, r * ch, cw, ch);
        }
      }
      break;
    }
    case 'zoom-in':
    case 'zoom-out':
    case 'warp-zoom':
      ctx.strokeStyle = hexToRgba(col, bell);
      ctx.lineWidth = Math.max(10, w * 0.05 * bell);
      ctx.strokeRect(
        w * 0.18 * (1 - p),
        h * 0.18 * (1 - p),
        w * (1 - 0.36 * (1 - p)),
        h * (1 - 0.36 * (1 - p))
      );
      break;
    case 'circle-iris':
    case 'heart-iris': {
      const maxR = Math.hypot(w, h) / 2;
      const r = maxR * (1 - bell * 0.9);
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.rect(0, 0, w, h);
      ctx.arc(w / 2, h / 2, Math.max(0, r), 0, Math.PI * 2, true);
      ctx.fill();
      break;
    }
    case 'spin-blur':
      ctx.translate(w / 2, h / 2);
      ctx.rotate(p * Math.PI * 2);
      ctx.fillStyle = hexToRgba(col, bell * 0.55);
      ctx.fillRect(-w / 2, -h * 0.15, w, h * 0.3);
      break;
    case 'glitch':
    case 'vhs-static':
    case 'rgb-pulse': {
      const slices = 10;
      for (let i = 0; i < slices; i++) {
        const sy = (h / slices) * i;
        ctx.fillStyle =
          i % 2 === 0 ? hexToRgba(col, bell * 0.6) : `rgba(56, 189, 248, ${bell * 0.5})`;
        const shift = Math.sin(p * 40 + i * 3) * w * 0.08 * bell;
        ctx.fillRect(shift, sy, w, (h / slices) * 0.55);
      }
      break;
    }
    case 'blinds':
    case 'shutter-snap': {
      const bars = tr.transitionId === 'shutter-snap' ? 2 : 8;
      const bh = h / bars;
      ctx.fillStyle = col;
      for (let i = 0; i < bars; i++) {
        ctx.fillRect(0, i * bh, w, bh * bell);
      }
      break;
    }
    default:
      ctx.fillStyle = hexToRgba(col, bell * 0.7);
      ctx.fillRect(0, 0, w, h);
  }
  ctx.restore();
}

function drawYouTubeOverlays(
  ctx: CanvasRenderingContext2D,
  yt: YouTubeOverlayConfig,
  w: number,
  h: number
) {
  ctx.save();

  if (yt.showTitleHook && yt.titleText.trim()) {
    const pad = Math.round(h * 0.025);
    ctx.font = `900 ${Math.round(h * 0.055)}px Inter, sans-serif`;
    const tw = ctx.measureText(yt.titleText).width;
    const boxW = Math.min(w * 0.9, tw + pad * 3);
    const boxH = Math.round(h * 0.1);
    const bx = (w - boxW) / 2;
    const by = Math.round(h * 0.05);
    ctx.fillStyle = yt.accentColor || '#ef4444';
    ctx.fillRect(bx, by, boxW, boxH);
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(yt.titleText, w / 2, by + boxH / 2);
  }

  if (yt.showSubscribeCta) {
    const boxW = Math.round(w * 0.28);
    const boxH = Math.round(h * 0.085);
    const bx = w - boxW - Math.round(w * 0.03);
    const by = h - boxH - Math.round(h * 0.05);
    ctx.fillStyle = 'rgba(15, 17, 23, 0.88)';
    ctx.fillRect(bx, by, boxW, boxH);
    ctx.fillStyle = yt.accentColor || '#ef4444';
    ctx.fillRect(bx, by, Math.round(boxW * 0.44), boxH);
    ctx.fillStyle = '#ffffff';
    ctx.font = `800 ${Math.round(h * 0.026)}px Inter, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('SUBSCRIBE', bx + boxW * 0.22, by + boxH / 2);
    ctx.font = `600 ${Math.round(h * 0.023)}px Inter, sans-serif`;
    ctx.fillText(yt.channelName || '@CinderCut', bx + boxW * 0.72, by + boxH / 2);
  }

  if (yt.showLowerThird && yt.lowerThirdText.trim()) {
    const boxW = Math.round(w * 0.42);
    const boxH = Math.round(h * 0.08);
    const bx = Math.round(w * 0.03);
    const by = h - boxH - Math.round(h * 0.05);
    ctx.fillStyle = 'rgba(15, 17, 23, 0.85)';
    ctx.fillRect(bx, by, boxW, boxH);
    ctx.fillStyle = yt.accentColor || '#f97316';
    ctx.fillRect(bx, by, 8, boxH);
    ctx.fillStyle = '#ffffff';
    ctx.font = `700 ${Math.round(h * 0.028)}px Inter, sans-serif`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(yt.lowerThirdText, bx + 22, by + boxH / 2);
  }

  if (yt.showEndScreen) {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = yt.accentColor || '#ef4444';
    ctx.lineWidth = 4;
    const cardW = w * 0.3;
    const cardH = h * 0.3;
    ctx.strokeRect(w * 0.08, h * 0.35, cardW, cardH);
    ctx.strokeRect(w * 0.62, h * 0.35, cardW, cardH);
    ctx.beginPath();
    ctx.arc(w / 2, h * 0.5, Math.min(w, h) * 0.09, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = `700 ${Math.round(h * 0.028)}px Inter, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText('NEXT VIDEO', w * 0.08 + cardW / 2, h * 0.5);
    ctx.fillText('PLAYLIST', w * 0.62 + cardW / 2, h * 0.5);
  }

  ctx.restore();
}

export function renderTimelineFrame(
  canvas: HTMLCanvasElement,
  time: number,
  resolution: ResolutionPreset,
  clips: TimelineClip[],
  transitions: TimelineTransition[],
  effects: TimelineEffect[],
  mediaMap: Map<string, MediaItem>,
  elementCache: Map<string, HTMLVideoElement | HTMLImageElement>,
  isPlaying = false,
  youtubeConfig?: YouTubeOverlayConfig,
  isExport = false
) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const w = resolution.width;
  const h = resolution.height;
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }

  const activeClip = clips.find(
    (c) => time >= c.startTime && time <= c.startTime + c.duration
  );

  // Active effects at `time`
  const activeEffects = effects.filter(
    (fx) => time >= fx.startTime && time <= fx.startTime + fx.duration
  );

  // Combine CSS canvas filters from active effects
  let filterStr = 'none';
  if (activeEffects.length > 0) {
    const fx = activeEffects[activeEffects.length - 1];
    const parts = [
      `brightness(${fx.brightness}%)`,
      `contrast(${fx.contrast}%)`,
      `saturate(${fx.saturation}%)`,
      `hue-rotate(${fx.hue}deg)`,
    ];
    if (fx.blur > 0) parts.push(`blur(${fx.blur}px)`);
    if (fx.effectId === 'invert-neg') parts.push('invert(100%)');
    filterStr = parts.join(' ');
  }

  elementCache.forEach((el, mediaId) => {
    if (el instanceof HTMLVideoElement) {
      const isActiveVideo = isPlaying && activeClip?.mediaId === mediaId;
      if (!isActiveVideo && !el.paused) {
        el.pause();
      }
    }
  });

  if (activeClip) {
    const media = mediaMap.get(activeClip.mediaId);
    const el = elementCache.get(activeClip.mediaId);
    if (media && el) {
      if (media.type === 'video' && el instanceof HTMLVideoElement) {
        const targetMediaTime = Math.min(
          media.duration,
          Math.max(0, activeClip.trimStart + (time - activeClip.startTime))
        );
        const drift = Math.abs(el.currentTime - targetMediaTime);

        if (isPlaying) {
          if (drift > 0.35 && !el.seeking) {
            el.currentTime = targetMediaTime;
          }
          if (el.paused) {
            el.play().catch(() => {});
          }
        } else {
          if (drift > 0.05 && !el.seeking) {
            el.currentTime = targetMediaTime;
          }
        }

        if (el.readyState >= 2) {
          ctx.fillStyle = '#000000';
          ctx.fillRect(0, 0, w, h);
          ctx.save();
          ctx.filter = filterStr;
          drawScaledMedia(
            ctx,
            el,
            el.videoWidth || media.width,
            el.videoHeight || media.height,
            w,
            h
          );
          ctx.restore();
        }
      } else if (media.type === 'image' && el instanceof HTMLImageElement && el.complete) {
        ctx.fillStyle = '#000000';
        ctx.fillRect(0, 0, w, h);
        ctx.save();
        ctx.filter = filterStr;
        drawScaledMedia(
          ctx,
          el,
          el.naturalWidth || media.width,
          el.naturalHeight || media.height,
          w,
          h
        );
        ctx.restore();
      }
    }
  } else {
    // Pure black during export; subtle placeholder only in live preview when empty
    ctx.fillStyle = isExport ? '#000000' : '#111827';
    ctx.fillRect(0, 0, w, h);
    if (!isExport && clips.length === 0) {
      ctx.fillStyle = '#64748b';
      ctx.font = `600 ${Math.round(h * 0.032)}px Inter, sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText(`Cinder Cut • ${resolution.width}×${resolution.height}`, w / 2, h / 2);
    }
  }

  // Apply effect overlays
  for (const fx of activeEffects) {
    applyEffectOverlay(ctx, fx, time, w, h);
  }

  // Apply active transitions
  for (const tr of transitions) {
    if (time >= tr.startTime && time <= tr.startTime + tr.duration) {
      const p = (time - tr.startTime) / Math.max(0.01, tr.duration);
      applyTransitionOverlay(ctx, tr, p, w, h);
    }
  }

  // Apply YouTube Video Maker overlays
  if (youtubeConfig) {
    drawYouTubeOverlays(ctx, youtubeConfig, w, h);
  }
}
