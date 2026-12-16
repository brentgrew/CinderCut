import React, { useCallback, useEffect, useState } from 'react';
import {
  Monitor,
  AppWindow,
  Circle,
  Square,
  RefreshCw,
  Mic,
  X,
} from 'lucide-react';
import { formatTime } from '../utils/media';

export interface DesktopSourceItem {
  id: string;
  name: string;
  kind: 'screen' | 'window';
  thumbnail: string;
}

declare global {
  interface Window {
    cinderElectron?: {
      isElectron: boolean;
      getDesktopSources: (types?: ('screen' | 'window')[]) => Promise<DesktopSourceItem[]>;
    };
  }
}

interface ScreenRecorderModalProps {
  isOpen: boolean;
  isRecording: boolean;
  recordingSeconds: number;
  onClose: () => void;
  onStartRecording: (opts: {
    mode: 'screen' | 'window';
    sourceId?: string;
    sourceName?: string;
    includeMic: boolean;
    useSystemPicker?: boolean;
  }) => void;
  onStopRecording: () => void;
}

export const ScreenRecorderModal: React.FC<ScreenRecorderModalProps> = ({
  isOpen,
  isRecording,
  recordingSeconds,
  onClose,
  onStartRecording,
  onStopRecording,
}) => {
  const isElectron = Boolean(window.cinderElectron?.isElectron);
  const [mode, setMode] = useState<'screen' | 'window'>('screen');
  const [sources, setSources] = useState<DesktopSourceItem[]>([]);
  const [selectedId, setSelectedId] = useState<string>('');
  const [includeMic, setIncludeMic] = useState<boolean>(true);
  const [loading, setLoading] = useState<boolean>(false);

  const loadSources = useCallback(async () => {
    if (!window.cinderElectron?.getDesktopSources) return;
    setLoading(true);
    try {
      const list = await window.cinderElectron.getDesktopSources(['screen', 'window']);
      setSources(list);
      const matching = list.filter((s) => s.kind === mode);
      if (matching.length > 0 && !matching.some((m) => m.id === selectedId)) {
        setSelectedId(matching[0].id);
      }
    } finally {
      setLoading(false);
    }
  }, [mode, selectedId]);

  useEffect(() => {
    if (isOpen && isElectron) {
      loadSources();
    }
  }, [isOpen, isElectron, loadSources]);

  if (!isOpen) return null;

  const filteredSources = sources.filter((s) => s.kind === mode);
  const activeSource = filteredSources.find((s) => s.id === selectedId) || filteredSources[0];

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card recorder-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title-row">
            <Circle size={14} className={isRecording ? 'rec-dot pulse' : 'rec-dot'} />
            <h3>Screen Recorder</h3>
          </div>
          <button type="button" className="btn-icon-xs" onClick={onClose} title="Close">
            <X size={14} />
          </button>
        </div>

        {/* Mode Toggle: Full Screen vs Dynamic Window */}
        <div className="recorder-mode-tabs">
          <button
            type="button"
            className={`recorder-mode-btn ${mode === 'screen' ? 'active' : ''}`}
            onClick={() => setMode('screen')}
            disabled={isRecording}
          >
            <Monitor size={15} />
            Full Screen
          </button>
          <button
            type="button"
            className={`recorder-mode-btn ${mode === 'window' ? 'active' : ''}`}
            onClick={() => setMode('window')}
            disabled={isRecording}
          >
            <AppWindow size={15} />
            Dynamic Window
          </button>
        </div>

        {/* Source Picker (Electron) or Browser Info */}
        {isElectron ? (
          <div className="recorder-sources-section">
            <div className="recorder-sources-bar">
              <span>
                Select {mode === 'screen' ? 'a display' : 'an open window'} to capture:
              </span>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={loadSources}
                disabled={loading || isRecording}
              >
                <RefreshCw size={12} className={loading ? 'spin' : ''} />
                Refresh
              </button>
            </div>

            <div className="recorder-sources-grid">
              {filteredSources.length === 0 ? (
                <div className="recorder-empty">
                  {loading
                    ? 'Scanning available sources…'
                    : `No ${mode === 'screen' ? 'screens' : 'windows'} found.`}
                </div>
              ) : (
                filteredSources.map((src) => (
                  <button
                    key={src.id}
                    type="button"
                    className={`recorder-source-card ${
                      activeSource?.id === src.id ? 'selected' : ''
                    }`}
                    onClick={() => setSelectedId(src.id)}
                    disabled={isRecording}
                  >
                    {src.thumbnail ? (
                      <img src={src.thumbnail} alt={src.name} />
                    ) : (
                      <div className="recorder-thumb-fallback">
                        {src.kind === 'screen' ? <Monitor size={24} /> : <AppWindow size={24} />}
                      </div>
                    )}
                    <span title={src.name}>{src.name}</span>
                  </button>
                ))
              )}
            </div>
          </div>
        ) : (
          <div className="recorder-browser-note">
            Click <strong>Start Recording</strong> below to pick your{' '}
            <strong>{mode === 'screen' ? 'Full Screen' : 'Dynamic Window'}</strong> in the
            system capture dialog.
          </div>
        )}

        {/* Options & Action Footer */}
        <div className="recorder-footer">
          <label className="yt-toggle">
            <input
              type="checkbox"
              checked={includeMic}
              onChange={(e) => setIncludeMic(e.target.checked)}
              disabled={isRecording}
            />
            <Mic size={14} />
            <span>Include Microphone Audio</span>
          </label>

          <div className="recorder-footer-actions">
            {isRecording ? (
              <button
                type="button"
                className="btn btn-danger btn-sm"
                onClick={onStopRecording}
              >
                <Square size={13} />
                Stop &amp; Save ({formatTime(recordingSeconds)})
              </button>
            ) : (
              <>
                {isElectron && (
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() =>
                      onStartRecording({
                        mode,
                        includeMic,
                        useSystemPicker: true,
                      })
                    }
                    title="Open Windows native screen & window picker"
                  >
                    <Monitor size={13} />
                    System Picker
                  </button>
                )}
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  disabled={isElectron && !activeSource}
                  onClick={() =>
                    onStartRecording({
                      mode,
                      sourceId: activeSource?.id,
                      sourceName: activeSource?.name,
                      includeMic,
                    })
                  }
                >
                  <Circle size={13} />
                  Start Recording
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
