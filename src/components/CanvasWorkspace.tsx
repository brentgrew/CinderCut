import React, { useRef } from 'react';
import {
  Play,
  Pause,
  X,
  GripVertical,
  ArrowUpRight,
  ArrowDownLeft,
  ChevronDown,
  ChevronUp,
  ArrowUpCircle,
  Monitor,
  Grid,
} from 'lucide-react';
import { CanvasSlot, MediaItem, ResolutionPreset } from '../types';
import { formatTime } from '../utils/media';

interface CanvasSlotCardProps {
  slot: CanvasSlot;
  media: MediaItem;
  resolution: ResolutionPreset;
  isMaximized: boolean;
  onToggleMaximize: () => void;
  onUpdateSlot: (patch: Partial<CanvasSlot>) => void;
  onRemoveSlot: () => void;
}

const CanvasSlotCard: React.FC<CanvasSlotCardProps> = ({
  slot,
  media,
  resolution,
  isMaximized,
  onToggleMaximize,
  onUpdateSlot,
  onRemoveSlot,
}) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const willUpscale = media.width < resolution.width || media.height < resolution.height;
  const trimmedDuration = Math.max(0.1, slot.trimEnd - slot.trimStart);

  const handleTogglePlay = () => {
    const vid = videoRef.current;
    if (!vid || media.type !== 'video') return;
    if (vid.paused) {
      if (vid.currentTime < slot.trimStart || vid.currentTime >= slot.trimEnd - 0.05) {
        vid.currentTime = slot.trimStart;
      }
      onUpdateSlot({ isPlaying: true });
      const playPromise = vid.play();
      if (playPromise !== undefined) {
        playPromise.catch(() => {
          vid.muted = true;
          vid.play().catch(() => {
            onUpdateSlot({ isPlaying: false });
          });
        });
      }
    } else {
      vid.pause();
      onUpdateSlot({ isPlaying: false });
    }
  };

  const handleTimeUpdate = () => {
    const vid = videoRef.current;
    if (!vid) return;
    if (vid.currentTime >= slot.trimEnd) {
      vid.currentTime = slot.trimStart;
      if (slot.isPlaying) {
        vid.pause();
        onUpdateSlot({ isPlaying: false, currentTime: slot.trimStart });
      }
    } else {
      onUpdateSlot({ currentTime: vid.currentTime });
    }
  };

  const handleSeek = (val: number) => {
    const clamped = Math.max(slot.trimStart, Math.min(slot.trimEnd, val));
    if (videoRef.current) {
      videoRef.current.currentTime = clamped;
    }
    onUpdateSlot({ currentTime: clamped });
  };

  const handleTrimStartChange = (val: number) => {
    const nextStart = Math.min(val, slot.trimEnd - 0.2);
    const nextCurrent = Math.max(slot.currentTime, nextStart);
    if (videoRef.current) videoRef.current.currentTime = nextCurrent;
    onUpdateSlot({ trimStart: Math.max(0, nextStart), currentTime: nextCurrent });
  };

  const handleTrimEndChange = (val: number) => {
    const nextEnd = Math.max(val, slot.trimStart + 0.2);
    const nextCurrent = Math.min(slot.currentTime, nextEnd);
    if (videoRef.current) videoRef.current.currentTime = nextCurrent;
    onUpdateSlot({ trimEnd: Math.min(media.duration, nextEnd), currentTime: nextCurrent });
  };

  const startPct = (slot.trimStart / media.duration) * 100;
  const widthPct = ((slot.trimEnd - slot.trimStart) / media.duration) * 100;

  const handleDragStart = (e: React.DragEvent) => {
    e.dataTransfer.setData(
      'application/x-cindercut-canvas-slot',
      JSON.stringify({
        slotId: slot.id,
        mediaId: media.id,
        trimStart: slot.trimStart,
        trimEnd: slot.trimEnd,
      })
    );
    e.dataTransfer.effectAllowed = 'copy';
  };

  return (
    <div className={`canvas-slot-card ${isMaximized ? 'maximized' : ''}`}>
      {/* Slot Top Bar (draggable) */}
      <div
        className="slot-header"
        draggable
        onDragStart={handleDragStart}
        title="Drag header or video preview onto the main timeline"
      >
        <div className="slot-drag-handle" title="Drag onto main timeline with trim applied">
          <GripVertical size={13} />
          <span className="slot-title" title={media.name}>
            {media.name}
          </span>
        </div>
        <div className="slot-header-actions">
          {willUpscale && (
            <span
              className="slot-upscale-tag"
              title={`Upscaling ${media.width}×${media.height} → ${resolution.width}×${resolution.height}`}
            >
              <ArrowUpCircle size={11} />
              {resolution.id}
            </span>
          )}
          <button
            type="button"
            className="btn-icon-xs"
            title={isMaximized ? 'Minimize video' : 'Maximize video'}
            onClick={onToggleMaximize}
          >
            {isMaximized ? <ArrowDownLeft size={13} /> : <ArrowUpRight size={13} />}
          </button>
          <button
            type="button"
            className="btn-icon-xs danger"
            title="Remove from canvas"
            onClick={onRemoveSlot}
          >
            <X size={13} />
          </button>
        </div>
      </div>

      {/* Video / Image Viewport (draggable) */}
      <div
        className="slot-viewport"
        draggable
        onDragStart={handleDragStart}
        title="Drag onto main timeline with trim applied"
      >
        {media.type === 'video' ? (
          <video
            ref={videoRef}
            src={media.url}
            poster={media.thumbnail}
            preload="auto"
            className="slot-media"
            onLoadedData={() => {
              const vid = videoRef.current;
              if (vid && vid.currentTime === 0 && !slot.isPlaying) {
                vid.currentTime = Math.min(media.duration, Math.max(slot.trimStart, 0.05));
              }
            }}
            onTimeUpdate={handleTimeUpdate}
            onEnded={() => onUpdateSlot({ isPlaying: false, currentTime: slot.trimStart })}
            playsInline
          />
        ) : (
          <img src={media.url} alt={media.name} className="slot-media" />
        )}
      </div>

      {/* Individual Mini-Timeline for Trimming / Image Duration */}
      <div className="slot-mini-timeline">
        {media.type === 'image' ? (
          <div className="slot-image-duration-row">
            <span className="slot-time">Image Duration:</span>
            <label className="image-dur-control">
              <input
                type="number"
                min={0.5}
                max={300}
                step={0.5}
                value={Number(trimmedDuration.toFixed(1))}
                onChange={(e) => {
                  const val = parseFloat(e.target.value);
                  if (Number.isFinite(val) && val >= 0.5) {
                    onUpdateSlot({ trimStart: 0, trimEnd: Math.min(300, val) });
                  }
                }}
                className="slot-dur-input"
              />
              <span>sec</span>
            </label>
          </div>
        ) : (
          <>
            <div className="slot-controls-row">
              <button
                type="button"
                className="btn-icon-xs"
                onClick={handleTogglePlay}
                title={slot.isPlaying ? 'Pause' : 'Play trimmed segment'}
              >
                {slot.isPlaying ? <Pause size={12} /> : <Play size={12} />}
              </button>
              <span className="slot-time">
                {formatTime(slot.trimStart)} – {formatTime(slot.trimEnd)}
              </span>
              <span className="slot-dur">({formatTime(trimmedDuration)})</span>
            </div>

            {/* Visual Trim Bar */}
            <div className="mini-trim-track">
              <div
                className="mini-trim-active"
                style={{ left: `${startPct}%`, width: `${widthPct}%` }}
              />
              <input
                type="range"
                min={0}
                max={media.duration}
                step={0.05}
                value={slot.currentTime}
                onChange={(e) => handleSeek(parseFloat(e.target.value))}
                className="mini-playhead-slider"
                title="Scrub video"
              />
            </div>

            {/* Trim In / Out Sliders */}
            <div className="mini-trim-inputs">
              <label title="Trim In">
                <span>In</span>
                <input
                  type="range"
                  min={0}
                  max={media.duration}
                  step={0.05}
                  value={slot.trimStart}
                  onChange={(e) => handleTrimStartChange(parseFloat(e.target.value))}
                />
              </label>
              <label title="Trim Out">
                <span>Out</span>
                <input
                  type="range"
                  min={0}
                  max={media.duration}
                  step={0.05}
                  value={slot.trimEnd}
                  onChange={(e) => handleTrimEndChange(parseFloat(e.target.value))}
                />
              </label>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

interface CanvasWorkspaceProps {
  slots: CanvasSlot[];
  mediaMap: Map<string, MediaItem>;
  resolution: ResolutionPreset;
  maximizedSlotId: string | null;
  canvasMinimized: boolean;
  viewMode: 'multi' | 'program';
  onViewModeChange: (mode: 'multi' | 'program') => void;
  onToggleMaximizeSlot: (slotId: string | null) => void;
  onToggleCanvasMinimized: () => void;
  onUpdateSlot: (slotId: string, patch: Partial<CanvasSlot>) => void;
  onRemoveSlot: (slotId: string) => void;
  onDropMediaToCanvas: (mediaId: string) => void;
  programCanvasRef: React.RefObject<HTMLCanvasElement | null>;
}

export const CanvasWorkspace: React.FC<CanvasWorkspaceProps> = ({
  slots,
  mediaMap,
  resolution,
  maximizedSlotId,
  canvasMinimized,
  viewMode,
  onViewModeChange,
  onToggleMaximizeSlot,
  onToggleCanvasMinimized,
  onUpdateSlot,
  onRemoveSlot,
  onDropMediaToCanvas,
  programCanvasRef,
}) => {
  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const raw = e.dataTransfer.getData('application/x-cindercut-media');
    if (raw) {
      try {
        const { mediaId } = JSON.parse(raw);
        if (mediaId) onDropMediaToCanvas(mediaId);
      } catch {
        // ignore
      }
    }
  };

  const visibleSlots = maximizedSlotId
    ? slots.filter((s) => s.id === maximizedSlotId)
    : slots;

  const gridCols =
    maximizedSlotId || visibleSlots.length <= 1
      ? 1
      : visibleSlots.length <= 4
      ? 2
      : visibleSlots.length <= 9
      ? 3
      : 4;

  return (
    <section
      className={`canvas-workspace ${canvasMinimized ? 'minimized' : ''}`}
      onDragOver={(e) => e.preventDefault()}
      onDrop={handleDrop}
    >
      {/* Canvas Header Bar */}
      <div className="canvas-toolbar">
        <div className="canvas-mode-tabs">
          <button
            type="button"
            className={`tab-btn ${viewMode === 'multi' ? 'active' : ''}`}
            onClick={() => onViewModeChange('multi')}
          >
            <Grid size={14} />
            Multi-Video Canvas ({slots.length}/12)
          </button>
          <button
            type="button"
            className={`tab-btn ${viewMode === 'program' ? 'active' : ''}`}
            onClick={() => onViewModeChange('program')}
          >
            <Monitor size={14} />
            Timeline Preview ({resolution.width}×{resolution.height})
          </button>
        </div>

        <div className="canvas-toolbar-right">
          {maximizedSlotId && viewMode === 'multi' && (
            <button
              type="button"
              className="btn btn-sm btn-secondary"
              onClick={() => onToggleMaximizeSlot(null)}
            >
              <ArrowDownLeft size={14} />
              Show All Videos
            </button>
          )}
          <button
            type="button"
            className="btn btn-sm btn-secondary"
            onClick={onToggleCanvasMinimized}
            title={
              canvasMinimized
                ? 'Maximize videos on main canvas'
                : 'Minimize videos on main canvas'
            }
          >
            {canvasMinimized ? <ChevronDown size={15} /> : <ChevronUp size={15} />}
            {canvasMinimized ? 'Maximize Canvas' : 'Minimize Canvas'}
          </button>
        </div>
      </div>

      {/* Main Canvas Body */}
      {!canvasMinimized && (
        <div className="canvas-body">
          {/* Keep Program Canvas mounted so export & preview always work */}
          <div
            className="program-monitor-wrap"
            style={{ display: viewMode === 'program' ? 'flex' : 'none' }}
          >
            <canvas
              ref={programCanvasRef}
              width={resolution.width}
              height={resolution.height}
              className="program-canvas"
            />
          </div>

          {viewMode === 'multi' && (
            slots.length === 0 ? (
              <div className="canvas-empty">
                <Grid size={36} />
                <h3>Multi-Video Canvas (Up to 12 Videos)</h3>
                <p>
                  Drag videos or images here from the Media Library on the left, or click the{' '}
                  <strong>Add to Canvas</strong> icon on any media item.
                </p>
                <p className="hint-sub">
                  Each video has its own trim timeline — drag any video from here onto the main
                  timeline below to add it trimmed!
                </p>
              </div>
            ) : (
              <div
                className="canvas-grid"
                style={{
                  gridTemplateColumns: `repeat(${gridCols}, minmax(0, 1fr))`,
                }}
              >
                {visibleSlots.map((slot) => {
                  const media = mediaMap.get(slot.mediaId);
                  if (!media) return null;
                  return (
                    <CanvasSlotCard
                      key={slot.id}
                      slot={slot}
                      media={media}
                      resolution={resolution}
                      isMaximized={maximizedSlotId === slot.id}
                      onToggleMaximize={() =>
                        onToggleMaximizeSlot(maximizedSlotId === slot.id ? null : slot.id)
                      }
                      onUpdateSlot={(patch) => onUpdateSlot(slot.id, patch)}
                      onRemoveSlot={() => onRemoveSlot(slot.id)}
                    />
                  );
                })}
              </div>
            )
          )}
        </div>
      )}
    </section>
  );
};
