import { MediaItem } from '../types';

export function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '00:00.0';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  const tenths = Math.floor((seconds % 1) * 10);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${tenths}`;
}

export function generateId(prefix = 'id'): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export async function createMediaItemFromFile(file: File): Promise<MediaItem> {
  const isVideo = file.type.startsWith('video/');
  const isImage = file.type.startsWith('image/');
  if (!isVideo && !isImage) {
    throw new Error(`Unsupported file type: ${file.name}`);
  }

  const url = URL.createObjectURL(file);

  if (isImage) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const tw = 320;
        const th = Math.max(180, Math.round((img.naturalHeight / img.naturalWidth) * tw) || 180);
        canvas.width = tw;
        canvas.height = th;
        const ctx = canvas.getContext('2d');
        ctx?.drawImage(img, 0, 0, tw, th);
        const thumbnail = canvas.toDataURL('image/jpeg', 0.78);
        resolve({
          id: generateId('media'),
          name: file.name,
          type: 'image',
          url,
          thumbnail,
          duration: 5,
          width: img.naturalWidth || 1280,
          height: img.naturalHeight || 720,
          fileSize: file.size,
          mimeType: file.type,
        });
      };
      img.onerror = () => reject(new Error(`Failed to load image: ${file.name}`));
      img.src = url;
    });
  }

  // Video
  return new Promise((resolve, reject) => {
    const video = document.createElement('video');
    video.preload = 'metadata';
    video.muted = true;
    video.playsInline = true;

    const cleanup = () => {
      video.removeAttribute('src');
      video.load();
    };

    video.onloadedmetadata = () => {
      const seekTarget = Math.min(0.5, (video.duration || 1) / 3);
      video.currentTime = seekTarget;
    };

    video.onseeked = () => {
      const canvas = document.createElement('canvas');
      const vw = video.videoWidth || 1280;
      const vh = video.videoHeight || 720;
      const tw = 320;
      const th = Math.max(180, Math.round((vh / vw) * tw) || 180);
      canvas.width = tw;
      canvas.height = th;
      const ctx = canvas.getContext('2d');
      ctx?.drawImage(video, 0, 0, tw, th);
      const thumbnail = canvas.toDataURL('image/jpeg', 0.78);
      const duration = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : 5;
      cleanup();
      resolve({
        id: generateId('media'),
        name: file.name,
        type: 'video',
        url,
        thumbnail,
        duration,
        width: vw,
        height: vh,
        fileSize: file.size,
        mimeType: file.type,
      });
    };

    video.onerror = () => {
      cleanup();
      reject(new Error(`Failed to load video: ${file.name}`));
    };

    video.src = url;
  });
}

export function generateProjectThumbnail(
  media: MediaItem[],
  projectName: string
): string {
  if (media.length > 0 && media[0].thumbnail) {
    return media[0].thumbnail;
  }
  const canvas = document.createElement('canvas');
  canvas.width = 320;
  canvas.height = 180;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 320, 180);
    grad.addColorStop(0, '#1e2230');
    grad.addColorStop(1, '#f97316');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 320, 180);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 20px Inter, sans-serif';
    ctx.fillText(projectName.slice(0, 22), 20, 100);
  }
  return canvas.toDataURL('image/jpeg', 0.8);
}
