import React, { useRef, useState } from 'react';
import {
  Play,
  Pause,
  SkipBack,
  Trash2,
  Sparkles,
  Film,
  ZoomIn,
  ZoomOut,
  ArrowUpCircle,
  Sliders,
  Volume2,
} from 'lucide-react';
import {
  ResolutionPreset,
  TimelineAudioClip,
  TimelineClip,
  TimelineEffect,
  TimelineTransition,
} from '../types';
import { formatTime } from '../utils/media';

interface MainTimelineProps {
  clips: TimelineClip[];
  transitions: TimelineTransition[];
  effects: TimelineEffect[];
  audioClips: TimelineAudioClip[];
  selectedTransitionId: string | null;
  selectedEffectId: string | null;
  resolution: ResolutionPreset;
  playhead: number;
  totalDuration: number;
  isPlaying: boolean;
  onTogglePlay: () => void;
  onSeek: (time: number) => void;
  onSelectTransition: (id: string | null) => void;
  onSelectEffect: (id: string | null) => void;
  onDropCanvasSlot: (payload: {
    mediaId: string;
    trimStart: number;
    trimEnd: number;
    dropTime: number;
  }) => void;
  onDropMedia: (mediaId: string, dropTime: number) => void;
  onDropTransition: (payload: {
    transitionId: string;
    name: string;
    color: string;
    dropTime: number;
  }) => void;
  onDropEffect: (effectId: string, dropTime: number) => void;
  onDropSound: (soundId: string, dropTime: number) => void;
  onRemoveClip: (clipId: string) => void;
  onRemoveTransition: (trId: string) => void;
  onRemoveEffect: (fxId: string) => void;
  onRemoveAudio: (audioId: string) => void;
  onMoveClip: (clipId: string, newStartTime: number) => void;
  onMoveTransition: (trId: string, dropTime: number) => void;
  onMoveEffect: (fxId: string, newStartTime: number) => void;
  onMoveAudio: (audioId: string, newStartTime: number) => void;
  onUpdateClipDuration: (clipId: string, newDuration: number) => void;
  onDuplicateClip: (clipId: string) => void;
  onSplitClipAtPlayhead: (clipId: string) => void;
  onSnapAllClipsLeft: () => void;
  onDuplicateEffect: (fxId: string) => void;
  onDuplicateAudio: (audioId: string) => void;
  onPreviewAudio: (audioId: string) => void;
}

export const MainTimeline: React.FC<MainTimelineProps> = ({
  clips,
  transitions,
  effects,
  audioClips,
  selectedTransitionId,
  selectedEffectId,
  resolution,
  playhead,
  totalDuration,
  isPlaying,
  onTogglePlay,
  onSeek,
  onSelectTransition,
  onSelectEffect,
  onDropCanvasSlot,
  onDropMedia,
  onDropTransition,
  onDropEffect,
  onDropSound,
  onRemoveClip,
  onRemoveTransition,
  onRemoveEffect,
  onRemoveAudio,
  onMoveClip,
  onMoveTransition,
  onMoveEffect,
  onMoveAudio,
  onUpdateClipDuration,
  onDuplicateClip,
  onSplitClipAtPlayhead,
  onSnapAllClipsLeft,
  onDuplicateEffect,
  onDuplicateAudio,
  onPreviewAudio,
}) => {
  const [pxPerSec, setPxPerSec] = useState(55);
  const [isDragOver, setIsDragOver] = useState(false);
  const [ctxMenu, setCtxMenu] = useState<{
    x: number;
    y: number;
    kind: 'clip' | 'transition' | 'effect' | 'audio' | 'track';
    id?: string;
    time: number;
  } | null>(null);
  const tracksRef = useRef<HTMLDivElement>(null);

  const openContextMenu = (
    e: React.MouseEvent,
    kind: 'clip' | 'transition' | 'effect' | 'audio' | 'track',
    id?: string
  ) => {
    e.preventDefault();
    e.stopPropagation();
    setCtxMenu({
      x: Math.min(e.clientX, window.innerWidth - 200),
      y: Math.min(e.clientY, window.innerHeight - 210),
      kind,
      id,
      time: clientXToTime(e.clientX),
    });
  };

  const timelineLengthSec = Math.max(30, totalDuration + 10);
  const timelineWidthPx = timelineLengthSec * pxPerSec;

  const clientXToTime = (clientX: number): number => {
    const el = tracksRef.current;
    if (!el) return 0;
    const rect = el.getBoundingClientRect();
    const x = clientX - rect.left + el.scrollLeft;
    return Math.max(0, x / pxPerSec);
  };

  const handleRulerClick = (e: React.MouseEvent) => {
    onSeek(clientXToTime(e.clientX));
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    const dropTime = clientXToTime(e.clientX);

    const slotRaw = e.dataTransfer.getData('application/x-cindercut-canvas-slot');
    if (slotRaw) {
      try {
        const data = JSON.parse(slotRaw);
        onDropCanvasSlot({
          mediaId: data.mediaId,
          trimStart: data.trimStart,
          trimEnd: data.trimEnd,
          dropTime,
        });
        return;
      } catch {
        // ignore
      }
    }

    const trRaw = e.dataTransfer.getData('application/x-cindercut-transition');
    if (trRaw) {
      try {
        const data = JSON.parse(trRaw);
        onDropTransition({
          transitionId: data.transitionId,
          name: data.name,
          color: data.color || '#a855f7',
          dropTime,
        });
        return;
      } catch {
        // ignore
      }
    }

    const fxRaw = e.dataTransfer.getData('application/x-cindercut-effect');
    if (fxRaw) {
      try {
        const data = JSON.parse(fxRaw);
        onDropEffect(data.effectId, dropTime);
        return;
      } catch {
        // ignore
      }
    }

    const sfxRaw = e.dataTransfer.getData('application/x-cindercut-sound');
    if (sfxRaw) {
      try {
        const data = JSON.parse(sfxRaw);
        onDropSound(data.soundId, dropTime);
        return;
      } catch {
        // ignore
      }
    }

    const mediaRaw = e.dataTransfer.getData('application/x-cindercut-media');
    if (mediaRaw) {
      try {
        const data = JSON.parse(mediaRaw);
        onDropMedia(data.mediaId, dropTime);
        return;
      } catch {
        // ignore
      }
    }

    const moveClipRaw = e.dataTransfer.getData('application/x-cindercut-move-clip');
    if (moveClipRaw) {
      try {
        const { id, grabOffset } = JSON.parse(moveClipRaw);
        onMoveClip(id, Math.max(0, dropTime - (grabOffset || 0)));
        return;
      } catch {
        onMoveClip(moveClipRaw, dropTime);
        return;
      }
    }

    const moveTrId = e.dataTransfer.getData('application/x-cindercut-move-transition');
    if (moveTrId) {
      onMoveTransition(moveTrId, dropTime);
      return;
    }

    const moveFxRaw = e.dataTransfer.getData('application/x-cindercut-move-effect');
    if (moveFxRaw) {
      try {
        const { id, grabOffset } = JSON.parse(moveFxRaw);
        onMoveEffect(id, Math.max(0, dropTime - (grabOffset || 0)));
        return;
      } catch {
        // ignore
      }
    }

    const moveAudioRaw = e.dataTransfer.getData('application/x-cindercut-move-audio');
    if (moveAudioRaw) {
      try {
        const { id, grabOffset } = JSON.parse(moveAudioRaw);
        onMoveAudio(id, Math.max(0, dropTime - (grabOffset || 0)));
      } catch {
        // ignore
      }
    }
  };

  const ticks: number[] = [];
  const step = pxPerSec < 30 ? 5 : pxPerSec < 60 ? 2 : 1;
  for (let s = 0; s <= timelineLengthSec; s += step) {
    ticks.push(s);
  }

  return (
    <section
      className={`timeline-panel ${isDragOver ? 'drag-over' : ''}`}
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragOver(true);
      }}
      onDragLeave={() => setIsDragOver(false)}
      onDrop={handleDrop}
    >
      {/* Timeline Transport Controls */}
      <div className="timeline-toolbar">
        <div className="transport-controls">
          <button
            type="button"
            className="btn-icon"
            title="Jump to start"
            onClick={() => onSeek(0)}
          >
            <SkipBack size={15} />
          </button>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={onTogglePlay}
          >
            {isPlaying ? <Pause size={14} /> : <Play size={14} />}
            {isPlaying ? 'Pause' : 'Play'}
          </button>
          <span className="timecode">
            {formatTime(playhead)} / {formatTime(totalDuration)}
          </span>
        </div>

        <div className="timeline-hint">
          Transitions snap between clips • Click any Transition or Effect to customize options
        </div>

        <div className="timeline-zoom">
          <button
            type="button"
            className="btn-icon-xs"
            onClick={() => setPxPerSec((z) => Math.max(20, z - 15))}
            title="Zoom out"
          >
            <ZoomOut size={14} />
          </button>
          <input
            type="range"
            min={20}
            max={140}
            value={pxPerSec}
            onChange={(e) => setPxPerSec(Number(e.target.value))}
          />
          <button
            type="button"
            className="btn-icon-xs"
            onClick={() => setPxPerSec((z) => Math.min(140, z + 15))}
            title="Zoom in"
          >
            <ZoomIn size={14} />
          </button>
        </div>
      </div>

      {/* Scrollable Tracks Area */}
      <div className="timeline-body">
        <div className="track-labels">
          <div className="track-label ruler-spacer">Time</div>
          <div className="track-label track-h-sm">
            <Sparkles size={12} /> Transitions
          </div>
          <div className="track-label track-h-sm">
            <Sliders size={12} /> Effects
          </div>
          <div className="track-label track-h-video">
            <Film size={12} /> Video Track
          </div>
          <div className="track-label track-h-sm">
            <Volume2 size={12} /> Audio
          </div>
        </div>

        <div className="tracks-scroll" ref={tracksRef}>
          <div className="tracks-canvas" style={{ width: `${timelineWidthPx}px` }}>
            {/* Time Ruler */}
            <div className="timeline-ruler" onClick={handleRulerClick}>
              {ticks.map((sec) => (
                <div
                  key={sec}
                  className="ruler-tick"
                  style={{ left: `${sec * pxPerSec}px` }}
                >
                  <span>{formatTime(sec)}</span>
                </div>
              ))}
            </div>

            {/* Transition Drop-Down Seam Lines spanning from Transitions Track down across Video Track */}
            {transitions.map((tr) => (
              <div
                key={`seam_${tr.id}`}
                className="transition-seam-line"
                style={{
                  left: `${tr.seamTime * pxPerSec}px`,
                  borderColor: tr.color,
                }}
                title={`Transition seam at ${formatTime(tr.seamTime)}`}
              />
            ))}

            {/* Transition Track (Seam-Only) */}
            <div
              className="timeline-track track-h-sm"
              onClick={handleRulerClick}
              onContextMenu={(e) => openContextMenu(e, 'track')}
            >
              {transitions.map((tr) => (
                <div
                  key={tr.id}
                  className={`timeline-transition-item ${
                    selectedTransitionId === tr.id ? 'selected' : ''
                  }`}
                  style={{
                    left: `${tr.startTime * pxPerSec}px`,
                    width: `${Math.max(46, tr.duration * pxPerSec)}px`,
                    background: tr.color,
                  }}
                  draggable
                  onDragStart={(e) => {
                    e.stopPropagation();
                    e.dataTransfer.setData(
                      'application/x-cindercut-move-transition',
                      tr.id
                    );
                  }}
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectTransition(tr.id);
                    onSelectEffect(null);
                  }}
                  onContextMenu={(e) => openContextMenu(e, 'transition', tr.id)}
                  title={`${tr.name} (${tr.duration.toFixed(1)}s) — Click to edit options`}
                >
                  <Sparkles size={10} />
                  <span className="clip-label">{tr.name}</span>
                  <button
                    type="button"
                    className="clip-delete-btn"
                    onClick={(e) => {
                      e.stopPropagation();
                      onRemoveTransition(tr.id);
                    }}
                    title="Remove transition"
                  >
                    <Trash2 size={10} />
                  </button>
                </div>
              ))}
            </div>

            {/* Effects Track */}
            <div
              className="timeline-track track-h-sm"
              onClick={handleRulerClick}
              onContextMenu={(e) => openContextMenu(e, 'track')}
            >
              {effects.map((fx) => (
                <div
                  key={fx.id}
                  className={`timeline-effect-item ${
                    selectedEffectId === fx.id ? 'selected' : ''
                  }`}
                  style={{
                    left: `${fx.startTime * pxPerSec}px`,
                    width: `${Math.max(48, fx.duration * pxPerSec)}px`,
                  }}
                  draggable
                  onDragStart={(e) => {
                    e.stopPropagation();
                    const grabOffset = Math.max(0, clientXToTime(e.clientX) - fx.startTime);
                    e.dataTransfer.setData(
                      'application/x-cindercut-move-effect',
                      JSON.stringify({ id: fx.id, grabOffset })
                    );
                  }}
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectEffect(fx.id);
                    onSelectTransition(null);
                  }}
                  onContextMenu={(e) => openContextMenu(e, 'effect', fx.id)}
                  title={`${fx.name} (${fx.duration.toFixed(1)}s) — Click to adjust Brightness/Contrast/Tint`}
                >
                  <Sliders size={10} />
                  <span className="clip-label">{fx.name}</span>
                  <button
                    type="button"
                    className="clip-delete-btn"
                    onClick={(e) => {
                      e.stopPropagation();
                      onRemoveEffect(fx.id);
                    }}
                    title="Remove effect"
                  >
                    <Trash2 size={10} />
                  </button>
                </div>
              ))}
            </div>

            {/* Video / Image Track */}
            <div
              className="timeline-track track-h-video"
              onClick={handleRulerClick}
              onContextMenu={(e) => openContextMenu(e, 'track')}
            >
              {clips.map((clip) => {
                const upscaled =
                  clip.sourceWidth < resolution.width ||
                  clip.sourceHeight < resolution.height;
                return (
                  <div
                    key={clip.id}
                    className="timeline-clip-item"
                    style={{
                      left: `${clip.startTime * pxPerSec}px`,
                      width: `${Math.max(48, clip.duration * pxPerSec)}px`,
                    }}
                    draggable
                    onDragStart={(e) => {
                      e.stopPropagation();
                      const grabOffset = Math.max(
                        0,
                        clientXToTime(e.clientX) - clip.startTime
                      );
                      e.dataTransfer.setData(
                        'application/x-cindercut-move-clip',
                        JSON.stringify({ id: clip.id, grabOffset })
                      );
                    }}
                    onClick={(e) => e.stopPropagation()}
                    onContextMenu={(e) => openContextMenu(e, 'clip', clip.id)}
                    title={`${clip.name} | Trimmed: ${formatTime(clip.trimStart)}–${formatTime(
                      clip.trimEnd
                    )}`}
                  >
                    {clip.thumbnail && (
                      <img src={clip.thumbnail} alt="" className="clip-thumb-bg" />
                    )}
                    <div className="clip-content-overlay">
                      <div className="clip-meta">
                        <span className="clip-label">{clip.name}</span>
                        <span className="clip-sub">
                          {clip.type === 'image' ? (
                            <span
                              className="clip-dur-editor"
                              onClick={(e) => e.stopPropagation()}
                              onMouseDown={(e) => e.stopPropagation()}
                              title="Edit image duration (seconds)"
                            >
                              <input
                                type="number"
                                min={0.5}
                                max={300}
                                step={0.5}
                                value={Number(clip.duration.toFixed(1))}
                                onChange={(e) => {
                                  const val = parseFloat(e.target.value);
                                  if (Number.isFinite(val) && val >= 0.5) {
                                    onUpdateClipDuration(clip.id, Math.min(300, val));
                                  }
                                }}
                                className="clip-dur-input"
                                aria-label="Image duration in seconds"
                              />
                              s
                            </span>
                          ) : (
                            formatTime(clip.duration)
                          )}
                          {upscaled && (
                            <ArrowUpCircle
                              size={10}
                              style={{ marginLeft: 4, verticalAlign: 'middle' }}
                            />
                          )}
                        </span>
                      </div>
                      <button
                        type="button"
                        className="clip-delete-btn"
                        onClick={() => onRemoveClip(clip.id)}
                        title="Remove clip"
                      >
                        <Trash2 size={11} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Audio Track */}
            <div
              className="timeline-track track-h-sm"
              onClick={handleRulerClick}
              onContextMenu={(e) => openContextMenu(e, 'track')}
            >
              {audioClips.map((aud) => (
                <div
                  key={aud.id}
                  className="timeline-audio-item"
                  style={{
                    left: `${aud.startTime * pxPerSec}px`,
                    width: `${Math.max(44, aud.duration * pxPerSec)}px`,
                  }}
                  draggable
                  onDragStart={(e) => {
                    e.stopPropagation();
                    const grabOffset = Math.max(0, clientXToTime(e.clientX) - aud.startTime);
                    e.dataTransfer.setData(
                      'application/x-cindercut-move-audio',
                      JSON.stringify({ id: aud.id, grabOffset })
                    );
                  }}
                  onClick={(e) => e.stopPropagation()}
                  onContextMenu={(e) => openContextMenu(e, 'audio', aud.id)}
                  title={`${aud.name} (${aud.duration.toFixed(1)}s)`}
                >
                  <Volume2 size={10} />
                  <span className="clip-label">{aud.name}</span>
                  <button
                    type="button"
                    className="clip-delete-btn"
                    onClick={() => onRemoveAudio(aud.id)}
                    title="Remove audio"
                  >
                    <Trash2 size={10} />
                  </button>
                </div>
              ))}
            </div>

            {/* Playhead Needle */}
            <div
              className="playhead-line"
              style={{ left: `${playhead * pxPerSec}px` }}
            >
              <div className="playhead-head" />
            </div>
          </div>
        </div>
      </div>

      {/* Right-Click Context Menu */}
      {ctxMenu && (
        <div
          className="ctx-backdrop"
          onClick={() => setCtxMenu(null)}
          onContextMenu={(e) => {
            e.preventDefault();
            setCtxMenu(null);
          }}
        >
          <div
            className="ctx-menu"
            style={{ left: ctxMenu.x, top: ctxMenu.y }}
            onClick={(e) => e.stopPropagation()}
          >
            {ctxMenu.kind === 'clip' && ctxMenu.id && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    onSplitClipAtPlayhead(ctxMenu.id!);
                    setCtxMenu(null);
                  }}
                >
                  Split at Playhead
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onDuplicateClip(ctxMenu.id!);
                    setCtxMenu(null);
                  }}
                >
                  Duplicate Clip
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onSnapAllClipsLeft();
                    setCtxMenu(null);
                  }}
                >
                  Close Gaps (Snap Left)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onSeek(ctxMenu.time);
                    setCtxMenu(null);
                  }}
                >
                  Jump Playhead Here
                </button>
                <button
                  type="button"
                  className="danger"
                  onClick={() => {
                    onRemoveClip(ctxMenu.id!);
                    setCtxMenu(null);
                  }}
                >
                  Delete Clip
                </button>
              </>
            )}

            {ctxMenu.kind === 'transition' && ctxMenu.id && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    onSelectTransition(ctxMenu.id!);
                    onSelectEffect(null);
                    setCtxMenu(null);
                  }}
                >
                  Edit Transition Options
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onSeek(ctxMenu.time);
                    setCtxMenu(null);
                  }}
                >
                  Jump Playhead to Cut
                </button>
                <button
                  type="button"
                  className="danger"
                  onClick={() => {
                    onRemoveTransition(ctxMenu.id!);
                    setCtxMenu(null);
                  }}
                >
                  Delete Transition
                </button>
              </>
            )}

            {ctxMenu.kind === 'effect' && ctxMenu.id && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    onSelectEffect(ctxMenu.id!);
                    onSelectTransition(null);
                    setCtxMenu(null);
                  }}
                >
                  Edit Effect Options
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onDuplicateEffect(ctxMenu.id!);
                    setCtxMenu(null);
                  }}
                >
                  Duplicate Effect
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onSeek(ctxMenu.time);
                    setCtxMenu(null);
                  }}
                >
                  Jump Playhead Here
                </button>
                <button
                  type="button"
                  className="danger"
                  onClick={() => {
                    onRemoveEffect(ctxMenu.id!);
                    setCtxMenu(null);
                  }}
                >
                  Delete Effect
                </button>
              </>
            )}

            {ctxMenu.kind === 'audio' && ctxMenu.id && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    onPreviewAudio(ctxMenu.id!);
                    setCtxMenu(null);
                  }}
                >
                  Preview Sound
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onDuplicateAudio(ctxMenu.id!);
                    setCtxMenu(null);
                  }}
                >
                  Duplicate Audio
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onSeek(ctxMenu.time);
                    setCtxMenu(null);
                  }}
                >
                  Jump Playhead Here
                </button>
                <button
                  type="button"
                  className="danger"
                  onClick={() => {
                    onRemoveAudio(ctxMenu.id!);
                    setCtxMenu(null);
                  }}
                >
                  Delete Audio
                </button>
              </>
            )}

            {ctxMenu.kind === 'track' && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    onSeek(ctxMenu.time);
                    setCtxMenu(null);
                  }}
                >
                  Jump Playhead Here
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onSnapAllClipsLeft();
                    setCtxMenu(null);
                  }}
                >
                  Close All Gaps (Snap Left)
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </section>
  );
};
