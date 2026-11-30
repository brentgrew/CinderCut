import React, { useRef, useState } from 'react';
import {
  Sparkles,
  Plus,
  Sliders,
  Volume2,
  PlaySquare,
  Camera,
  Copy,
  Upload,
} from 'lucide-react';
import { TRANSITIONS } from '../constants/transitions';
import { EFFECTS } from '../constants/effects';
import { CARTOON_SOUNDS } from '../constants/cartoonSounds';
import {
  CartoonSoundDefinition,
  EffectDefinition,
  TimelineClip,
  TimelineEffect,
  TimelineTransition,
  TransitionDefinition,
  YouTubeOverlayConfig,
} from '../types';
import { playCartoonSound } from '../utils/soundSynth';
import { formatTime } from '../utils/media';

interface TransitionsPanelProps {
  selectedTransition: TimelineTransition | null;
  selectedEffect: TimelineEffect | null;
  youtubeConfig: YouTubeOverlayConfig;
  clips: TimelineClip[];
  onAddTransitionAtNearestSeam: (transition: TransitionDefinition) => void;
  onUpdateTransition: (id: string, patch: Partial<TimelineTransition>) => void;
  onAddEffectAtPlayhead: (effect: EffectDefinition) => void;
  onUpdateEffect: (id: string, patch: Partial<TimelineEffect>) => void;
  onAddSoundAtPlayhead: (sound: CartoonSoundDefinition) => void;
  onImportAudioFile: (file: File) => void;
  onUpdateYoutubeConfig: (patch: Partial<YouTubeOverlayConfig>) => void;
  onApplyResolution: (resId: string) => void;
  onCaptureThumbnail: () => void;
  onCopyChapters: (text: string) => void;
}

type PanelTab = 'transitions' | 'effects' | 'sounds' | 'youtube';

const TR_CATS = ['All', 'Fade', 'Slide', 'Wipe', 'Zoom', 'Stylized', 'Light'] as const;
const FX_CATS = ['All', 'Color', 'Light', 'Retro', 'Stylized', 'Overlay'] as const;
const SFX_CATS = ['All', 'Comedy', 'Impact', 'Musical', 'Action', 'UI & Retro'] as const;

export const TransitionsPanel: React.FC<TransitionsPanelProps> = ({
  selectedTransition,
  selectedEffect,
  youtubeConfig,
  clips,
  onAddTransitionAtNearestSeam,
  onUpdateTransition,
  onAddEffectAtPlayhead,
  onUpdateEffect,
  onAddSoundAtPlayhead,
  onImportAudioFile,
  onUpdateYoutubeConfig,
  onApplyResolution,
  onCaptureThumbnail,
  onCopyChapters,
}) => {
  const [tab, setTab] = useState<PanelTab>('transitions');
  const [trCat, setTrCat] = useState<(typeof TR_CATS)[number]>('All');
  const [fxCat, setFxCat] = useState<(typeof FX_CATS)[number]>('All');
  const [sfxCat, setSfxCat] = useState<(typeof SFX_CATS)[number]>('All');
  const audioInputRef = useRef<HTMLInputElement>(null);

  const filteredTr =
    trCat === 'All' ? TRANSITIONS : TRANSITIONS.filter((t) => t.category === trCat);
  const filteredFx =
    fxCat === 'All' ? EFFECTS : EFFECTS.filter((e) => e.category === fxCat);
  const filteredSfx =
    sfxCat === 'All'
      ? CARTOON_SOUNDS
      : CARTOON_SOUNDS.filter((s) => s.category === sfxCat);

  const chaptersText = [...clips]
    .sort((a, b) => a.startTime - b.startTime)
    .map((c) => `${formatTime(c.startTime).slice(0, 5)} ${c.name.replace(/\.[^/.]+$/, '')}`)
    .join('\n');

  return (
    <aside className="panel panel-right studio-panel-right">
      {/* 4-Tab Bar */}
      <div className="right-tabs">
        <button
          type="button"
          className={`right-tab ${tab === 'transitions' ? 'active' : ''}`}
          onClick={() => setTab('transitions')}
          title="40 Transitions"
        >
          <Sparkles size={13} />
          <span>Trans</span>
        </button>
        <button
          type="button"
          className={`right-tab ${tab === 'effects' ? 'active' : ''}`}
          onClick={() => setTab('effects')}
          title="40 Effects"
        >
          <Sliders size={13} />
          <span>Effects</span>
        </button>
        <button
          type="button"
          className={`right-tab ${tab === 'sounds' ? 'active' : ''}`}
          onClick={() => setTab('sounds')}
          title="40 Cartoon Sounds"
        >
          <Volume2 size={13} />
          <span>SFX</span>
        </button>
        <button
          type="button"
          className={`right-tab ${tab === 'youtube' ? 'active' : ''}`}
          onClick={() => setTab('youtube')}
          title="YouTube Video Maker"
        >
          <PlaySquare size={13} />
          <span>YT</span>
        </button>
      </div>

      {/* ==================== TRANSITIONS TAB ==================== */}
      {tab === 'transitions' && (
        <>
          <div className="panel-header">
            <span className="panel-title">Transitions</span>
            <span className="badge">{TRANSITIONS.length}</span>
          </div>

          {selectedTransition && (
            <div className="inspector-box">
              <div className="inspector-title">
                Edit Transition: {selectedTransition.name}
              </div>
              <label className="inspector-row">
                <span>Length ({selectedTransition.duration.toFixed(1)}s)</span>
                <input
                  type="range"
                  min={0.2}
                  max={4.0}
                  step={0.1}
                  value={selectedTransition.duration}
                  onChange={(e) => {
                    const dur = parseFloat(e.target.value);
                    onUpdateTransition(selectedTransition.id, {
                      duration: dur,
                      startTime: Math.max(0, selectedTransition.seamTime - dur / 2),
                    });
                  }}
                />
              </label>
              <label className="inspector-row">
                <span>Color</span>
                <input
                  type="color"
                  value={selectedTransition.color}
                  onChange={(e) =>
                    onUpdateTransition(selectedTransition.id, { color: e.target.value })
                  }
                />
              </label>
              <label className="inspector-row">
                <span>Intensity ({Math.round(selectedTransition.intensity * 100)}%)</span>
                <input
                  type="range"
                  min={0.1}
                  max={1}
                  step={0.05}
                  value={selectedTransition.intensity}
                  onChange={(e) =>
                    onUpdateTransition(selectedTransition.id, {
                      intensity: parseFloat(e.target.value),
                    })
                  }
                />
              </label>
              <label className="inspector-row">
                <span>Easing</span>
                <select
                  value={selectedTransition.easing}
                  onChange={(e) =>
                    onUpdateTransition(selectedTransition.id, {
                      easing: e.target.value as TimelineTransition['easing'],
                    })
                  }
                  className="inspector-select"
                >
                  <option value="linear">Linear</option>
                  <option value="ease-in-out">Ease In/Out</option>
                  <option value="bounce">Bounce</option>
                </select>
              </label>
            </div>
          )}

          <div className="transition-categories">
            {TR_CATS.map((cat) => (
              <button
                key={cat}
                type="button"
                className={`cat-pill ${trCat === cat ? 'active' : ''}`}
                onClick={() => setTrCat(cat)}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="transitions-list">
            {filteredTr.map((tr) => (
              <div
                key={tr.id}
                className="transition-card"
                draggable
                onDragStart={(e) => {
                  e.dataTransfer.setData(
                    'application/x-cindercut-transition',
                    JSON.stringify({
                      transitionId: tr.id,
                      name: tr.name,
                      color: tr.accent,
                    })
                  );
                  e.dataTransfer.effectAllowed = 'copy';
                }}
                title="Drag between two clips on the timeline"
              >
                <div
                  className="transition-swatch"
                  style={{
                    background: `linear-gradient(135deg, ${tr.accent}, rgba(0,0,0,0.65))`,
                  }}
                >
                  <Sparkles size={13} />
                </div>
                <div className="transition-info">
                  <div className="transition-name">{tr.name}</div>
                  <div className="transition-desc">{tr.description}</div>
                </div>
                <button
                  type="button"
                  className="btn-icon-xs"
                  title="Place at nearest cut between clips"
                  onClick={() => onAddTransitionAtNearestSeam(tr)}
                >
                  <Plus size={13} />
                </button>
              </div>
            ))}
          </div>
        </>
      )}

      {/* ==================== EFFECTS TAB ==================== */}
      {tab === 'effects' && (
        <>
          <div className="panel-header">
            <span className="panel-title">Effects</span>
            <span className="badge">{EFFECTS.length}</span>
          </div>

          {selectedEffect && (
            <div className="inspector-box">
              <div className="inspector-title">Edit Effect: {selectedEffect.name}</div>
              <label className="inspector-row">
                <span>Duration ({selectedEffect.duration.toFixed(1)}s)</span>
                <input
                  type="range"
                  min={0.5}
                  max={60}
                  step={0.5}
                  value={selectedEffect.duration}
                  onChange={(e) =>
                    onUpdateEffect(selectedEffect.id, {
                      duration: parseFloat(e.target.value),
                    })
                  }
                />
              </label>
              <label className="inspector-row">
                <span>Brightness ({selectedEffect.brightness}%)</span>
                <input
                  type="range"
                  min={20}
                  max={200}
                  value={selectedEffect.brightness}
                  onChange={(e) =>
                    onUpdateEffect(selectedEffect.id, {
                      brightness: Number(e.target.value),
                    })
                  }
                />
              </label>
              <label className="inspector-row">
                <span>Contrast ({selectedEffect.contrast}%)</span>
                <input
                  type="range"
                  min={20}
                  max={220}
                  value={selectedEffect.contrast}
                  onChange={(e) =>
                    onUpdateEffect(selectedEffect.id, {
                      contrast: Number(e.target.value),
                    })
                  }
                />
              </label>
              <label className="inspector-row">
                <span>Saturation ({selectedEffect.saturation}%)</span>
                <input
                  type="range"
                  min={0}
                  max={250}
                  value={selectedEffect.saturation}
                  onChange={(e) =>
                    onUpdateEffect(selectedEffect.id, {
                      saturation: Number(e.target.value),
                    })
                  }
                />
              </label>
              <label className="inspector-row">
                <span>Hue ({selectedEffect.hue}°)</span>
                <input
                  type="range"
                  min={-180}
                  max={180}
                  value={selectedEffect.hue}
                  onChange={(e) =>
                    onUpdateEffect(selectedEffect.id, { hue: Number(e.target.value) })
                  }
                />
              </label>
              <label className="inspector-row">
                <span>Blur ({selectedEffect.blur}px)</span>
                <input
                  type="range"
                  min={0}
                  max={20}
                  step={0.5}
                  value={selectedEffect.blur}
                  onChange={(e) =>
                    onUpdateEffect(selectedEffect.id, {
                      blur: parseFloat(e.target.value),
                    })
                  }
                />
              </label>
              <label className="inspector-row">
                <span>Tint Color</span>
                <input
                  type="color"
                  value={selectedEffect.tintColor}
                  onChange={(e) =>
                    onUpdateEffect(selectedEffect.id, { tintColor: e.target.value })
                  }
                />
              </label>
              <label className="inspector-row">
                <span>Tint ({Math.round(selectedEffect.tintOpacity * 100)}%)</span>
                <input
                  type="range"
                  min={0}
                  max={0.85}
                  step={0.05}
                  value={selectedEffect.tintOpacity}
                  onChange={(e) =>
                    onUpdateEffect(selectedEffect.id, {
                      tintOpacity: parseFloat(e.target.value),
                    })
                  }
                />
              </label>
            </div>
          )}

          <div className="transition-categories">
            {FX_CATS.map((cat) => (
              <button
                key={cat}
                type="button"
                className={`cat-pill ${fxCat === cat ? 'active' : ''}`}
                onClick={() => setFxCat(cat)}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="transitions-list">
            {filteredFx.map((fx) => (
              <div
                key={fx.id}
                className="transition-card"
                draggable
                onDragStart={(e) => {
                  e.dataTransfer.setData(
                    'application/x-cindercut-effect',
                    JSON.stringify({ effectId: fx.id })
                  );
                  e.dataTransfer.effectAllowed = 'copy';
                }}
              >
                <div
                  className="transition-swatch"
                  style={{
                    background: `linear-gradient(135deg, ${fx.accent}, rgba(0,0,0,0.65))`,
                  }}
                >
                  <Sliders size={13} />
                </div>
                <div className="transition-info">
                  <div className="transition-name">{fx.name}</div>
                  <div className="transition-desc">{fx.description}</div>
                </div>
                <button
                  type="button"
                  className="btn-icon-xs"
                  title="Add to Effects Track at playhead"
                  onClick={() => onAddEffectAtPlayhead(fx)}
                >
                  <Plus size={13} />
                </button>
              </div>
            ))}
          </div>
        </>
      )}

      {/* ==================== CARTOON SOUNDS TAB ==================== */}
      {tab === 'sounds' && (
        <>
          <div className="panel-header">
            <span className="panel-title">Cartoon SFX</span>
            <span className="badge">{CARTOON_SOUNDS.length}</span>
          </div>

          <div className="media-add-bar">
            <input
              ref={audioInputRef}
              type="file"
              accept="audio/*"
              style={{ display: 'none' }}
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) {
                  onImportAudioFile(f);
                  e.target.value = '';
                }
              }}
            />
            <button
              type="button"
              className="btn btn-secondary btn-full"
              onClick={() => audioInputRef.current?.click()}
            >
              <Upload size={14} />
              Import Audio File (.mp3 / .wav)
            </button>
          </div>

          <div className="transition-categories">
            {SFX_CATS.map((cat) => (
              <button
                key={cat}
                type="button"
                className={`cat-pill ${sfxCat === cat ? 'active' : ''}`}
                onClick={() => setSfxCat(cat)}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="transitions-list">
            {filteredSfx.map((sfx) => (
              <div
                key={sfx.id}
                className="transition-card"
                draggable
                onDragStart={(e) => {
                  e.dataTransfer.setData(
                    'application/x-cindercut-sound',
                    JSON.stringify({ soundId: sfx.id })
                  );
                  e.dataTransfer.effectAllowed = 'copy';
                }}
              >
                <button
                  type="button"
                  className="transition-swatch sfx-play-btn"
                  style={{ background: sfx.accent }}
                  title="Preview sound"
                  onClick={() => playCartoonSound(sfx.id, 0.8)}
                >
                  <Volume2 size={13} />
                </button>
                <div className="transition-info">
                  <div className="transition-name">{sfx.name}</div>
                  <div className="transition-desc">
                    {sfx.category} • {sfx.duration.toFixed(2)}s
                  </div>
                </div>
                <button
                  type="button"
                  className="btn-icon-xs"
                  title="Add to Audio Track at playhead"
                  onClick={() => onAddSoundAtPlayhead(sfx)}
                >
                  <Plus size={13} />
                </button>
              </div>
            ))}
          </div>
        </>
      )}

      {/* ==================== YOUTUBE MAKER TAB ==================== */}
      {tab === 'youtube' && (
        <>
          <div className="panel-header">
            <span className="panel-title">
              <PlaySquare size={14} /> YouTube Maker
            </span>
          </div>

          <div className="youtube-panel-body">
            <div className="yt-section">
              <div className="yt-section-title">Format Presets</div>
              <div className="yt-btn-row">
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => onApplyResolution('1080p')}
                >
                  YT 16:9 (1080p)
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => onApplyResolution('vertical-1080')}
                >
                  Shorts (9:16)
                </button>
              </div>
              <button
                type="button"
                className="btn btn-primary btn-full"
                onClick={onCaptureThumbnail}
              >
                <Camera size={14} />
                Capture 1280×720 Thumbnail
              </button>
            </div>

            <div className="yt-section">
              <div className="yt-section-title">Live Video Overlays</div>
              <label className="yt-toggle">
                <input
                  type="checkbox"
                  checked={youtubeConfig.showTitleHook}
                  onChange={(e) =>
                    onUpdateYoutubeConfig({ showTitleHook: e.target.checked })
                  }
                />
                <span>Title Hook Banner</span>
              </label>
              {youtubeConfig.showTitleHook && (
                <input
                  type="text"
                  className="text-input yt-input"
                  value={youtubeConfig.titleText}
                  onChange={(e) =>
                    onUpdateYoutubeConfig({ titleText: e.target.value })
                  }
                  placeholder="WATCH TILL THE END!"
                />
              )}

              <label className="yt-toggle">
                <input
                  type="checkbox"
                  checked={youtubeConfig.showSubscribeCta}
                  onChange={(e) =>
                    onUpdateYoutubeConfig({ showSubscribeCta: e.target.checked })
                  }
                />
                <span>Subscribe &amp; Bell CTA</span>
              </label>
              {youtubeConfig.showSubscribeCta && (
                <input
                  type="text"
                  className="text-input yt-input"
                  value={youtubeConfig.channelName}
                  onChange={(e) =>
                    onUpdateYoutubeConfig({ channelName: e.target.value })
                  }
                  placeholder="@YourChannel"
                />
              )}

              <label className="yt-toggle">
                <input
                  type="checkbox"
                  checked={youtubeConfig.showLowerThird}
                  onChange={(e) =>
                    onUpdateYoutubeConfig({ showLowerThird: e.target.checked })
                  }
                />
                <span>Lower Third Tag</span>
              </label>
              {youtubeConfig.showLowerThird && (
                <input
                  type="text"
                  className="text-input yt-input"
                  value={youtubeConfig.lowerThirdText}
                  onChange={(e) =>
                    onUpdateYoutubeConfig({ lowerThirdText: e.target.value })
                  }
                  placeholder="Like & Comment Below!"
                />
              )}

              <label className="yt-toggle">
                <input
                  type="checkbox"
                  checked={youtubeConfig.showEndScreen}
                  onChange={(e) =>
                    onUpdateYoutubeConfig({ showEndScreen: e.target.checked })
                  }
                />
                <span>End Screen Template</span>
              </label>

              <label className="inspector-row">
                <span>Brand Accent</span>
                <input
                  type="color"
                  value={youtubeConfig.accentColor}
                  onChange={(e) =>
                    onUpdateYoutubeConfig({ accentColor: e.target.value })
                  }
                />
              </label>
            </div>

            <div className="yt-section">
              <div className="yt-section-title">Chapters &amp; Metadata</div>
              <input
                type="text"
                className="text-input yt-input"
                value={youtubeConfig.videoTitle}
                onChange={(e) =>
                  onUpdateYoutubeConfig({ videoTitle: e.target.value })
                }
                placeholder="YouTube Video Title"
              />
              <textarea
                rows={3}
                className="text-input yt-input"
                value={youtubeConfig.videoDescription}
                onChange={(e) =>
                  onUpdateYoutubeConfig({ videoDescription: e.target.value })
                }
                placeholder="Video description..."
              />
              <div className="yt-chapters-preview">
                <strong>Auto Chapters:</strong>
                <pre>{chaptersText || '00:00 Intro (add clips to timeline)'}</pre>
              </div>
              <button
                type="button"
                className="btn btn-secondary btn-full"
                onClick={() =>
                  onCopyChapters(
                    `${youtubeConfig.videoTitle}\n\n${youtubeConfig.videoDescription}\n\nChapters:\n${chaptersText}`
                  )
                }
              >
                <Copy size={13} />
                Copy Description &amp; Chapters
              </button>
            </div>
          </div>
        </>
      )}
    </aside>
  );
};
