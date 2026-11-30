import React, { useRef } from 'react';
import {
  Plus,
  Film,
  Image as ImageIcon,
  ArrowUpCircle,
  Trash2,
  MonitorPlay,
} from 'lucide-react';
import { MediaItem, ResolutionPreset } from '../types';
import { formatTime } from '../utils/media';

interface MediaLibraryProps {
  media: MediaItem[];
  resolution: ResolutionPreset;
  canvasSlotCount: number;
  onAddFiles: (files: FileList) => void;
  onAddToCanvas: (mediaId: string) => void;
  onRemoveMedia: (mediaId: string) => void;
}

export const MediaLibrary: React.FC<MediaLibraryProps> = ({
  media,
  resolution,
  canvasSlotCount,
  onAddFiles,
  onAddToCanvas,
  onRemoveMedia,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      onAddFiles(e.target.files);
      e.target.value = '';
    }
  };

  return (
    <aside className="panel panel-left">
      <div className="panel-header">
        <span className="panel-title">Media Library</span>
        <span className="badge">{media.length}</span>
      </div>

      {/* Add File at the top of the list on the left */}
      <div className="media-add-bar">
        <input
          ref={fileInputRef}
          type="file"
          accept="video/*,image/*"
          multiple
          style={{ display: 'none' }}
          onChange={handleFileChange}
        />
        <button
          type="button"
          className="btn btn-primary btn-full"
          onClick={() => fileInputRef.current?.click()}
        >
          <Plus size={16} />
          Add File (Video / Image)
        </button>
      </div>

      <div className="media-list">
        {media.length === 0 ? (
          <div className="empty-hint">
            <Film size={28} />
            <p>No media yet.</p>
            <span>Click &ldquo;Add File&rdquo; above to import any number of videos or images.</span>
          </div>
        ) : (
          media.map((item) => {
            const willUpscale =
              item.width < resolution.width || item.height < resolution.height;
            return (
              <div
                key={item.id}
                className="media-card"
                draggable
                onDragStart={(e) => {
                  e.dataTransfer.setData(
                    'application/x-cindercut-media',
                    JSON.stringify({ mediaId: item.id })
                  );
                  e.dataTransfer.effectAllowed = 'copy';
                }}
              >
                <div className="media-thumb-wrap">
                  <img src={item.thumbnail} alt={item.name} className="media-thumb" />
                  <span className="media-type-pill">
                    {item.type === 'video' ? <Film size={11} /> : <ImageIcon size={11} />}
                    {formatTime(item.duration)}
                  </span>
                  {willUpscale && (
                    <span
                      className="upscale-pill"
                      title={`Source ${item.width}×${item.height} will upscale to ${resolution.width}×${resolution.height}`}
                    >
                      <ArrowUpCircle size={11} />
                      Upscale
                    </span>
                  )}
                </div>

                <div className="media-info">
                  <div className="media-name" title={item.name}>
                    {item.name}
                  </div>
                  <div className="media-sub">
                    {item.width}×{item.height}
                  </div>
                </div>

                <div className="media-actions">
                  <button
                    type="button"
                    className="btn-icon"
                    title={
                      canvasSlotCount >= 12
                        ? 'Canvas is full (max 12 videos)'
                        : 'Add to Main Canvas'
                    }
                    disabled={canvasSlotCount >= 12}
                    onClick={() => onAddToCanvas(item.id)}
                  >
                    <MonitorPlay size={14} />
                  </button>
                  <button
                    type="button"
                    className="btn-icon danger"
                    title="Remove media"
                    onClick={() => onRemoveMedia(item.id)}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </aside>
  );
};
