import React, { useRef, useState } from 'react';
import {
  Flame,
  FolderOpen,
  Plus,
  Clock,
  Trash2,
  Film,
  Sparkles,
} from 'lucide-react';
import {
  RESOLUTION_PRESETS,
  RecentProjectSummary,
  ThemeId,
} from '../types';
import { ThemeSelector } from './ThemeSelector';

interface StartPageProps {
  theme: ThemeId;
  onThemeChange: (theme: ThemeId) => void;
  recentProjects: RecentProjectSummary[];
  onNewProject: (name: string, resolutionId: string) => void;
  onOpenRecent: (id: string) => void;
  onDeleteRecent: (id: string) => void;
  onOpenExistingFile: (file: File) => void;
}

export const StartPage: React.FC<StartPageProps> = ({
  theme,
  onThemeChange,
  recentProjects,
  onNewProject,
  onOpenRecent,
  onDeleteRecent,
  onOpenExistingFile,
}) => {
  const [projectName, setProjectName] = useState('Untitled Cinder Project');
  const [resolutionId, setResolutionId] = useState('1080p');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    onNewProject(projectName.trim() || 'Untitled Cinder Project', resolutionId);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onOpenExistingFile(file);
      e.target.value = '';
    }
  };

  return (
    <div className="start-page">
      <header className="start-header">
        <div className="brand">
          <div className="brand-icon">
            <Flame size={22} />
          </div>
          <div>
            <h1 className="brand-title">Cinder Cut</h1>
            <span className="brand-sub">Modern Multi-Canvas Video Studio</span>
          </div>
        </div>
        <ThemeSelector theme={theme} onChange={onThemeChange} />
      </header>

      <main className="start-main">
        <div className="start-hero">
          <h2>What would you like to do?</h2>
          <p>
            Start a fresh timeline, open an existing <code>.cindercut</code> project, or jump back
            into a recent edit.
          </p>
        </div>

        <div className="start-actions-grid">
          {/* Start New Project */}
          <form className="start-card start-card-primary" onSubmit={handleCreate}>
            <div className="start-card-head">
              <div className="start-card-icon accent">
                <Plus size={22} />
              </div>
              <div>
                <h3>Start a New Project</h3>
                <p>Configure your project name &amp; target export resolution</p>
              </div>
            </div>

            <div className="start-form-fields">
              <label className="field-label">
                Project Name
                <input
                  type="text"
                  value={projectName}
                  onChange={(e) => setProjectName(e.target.value)}
                  placeholder="My Awesome Edit"
                  className="text-input"
                />
              </label>

              <label className="field-label">
                Video Resolution (lower-res media auto-upscales)
                <select
                  value={resolutionId}
                  onChange={(e) => setResolutionId(e.target.value)}
                  className="select-input"
                >
                  {RESOLUTION_PRESETS.map((res) => (
                    <option key={res.id} value={res.id}>
                      {res.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <button type="submit" className="btn btn-primary btn-lg">
              <Sparkles size={16} />
              Create &amp; Open Editor
            </button>
          </form>

          {/* Open Existing Project */}
          <div className="start-card">
            <div className="start-card-head">
              <div className="start-card-icon">
                <FolderOpen size={22} />
              </div>
              <div>
                <h3>Open Existing Project</h3>
                <p>Load a saved <code>.cindercut</code> project file from your computer</p>
              </div>
            </div>

            <div className="open-drop-hint">
              <Film size={28} />
              <span>Supports Cinder Cut project files (.cindercut, .json)</span>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept=".cindercut,.json,application/json"
              style={{ display: 'none' }}
              onChange={handleFileChange}
            />
            <button
              type="button"
              className="btn btn-secondary btn-lg"
              onClick={() => fileInputRef.current?.click()}
            >
              <FolderOpen size={16} />
              Browse Project File…
            </button>
          </div>
        </div>

        {/* Recent Projects */}
        <section className="recent-section">
          <div className="recent-header">
            <Clock size={18} />
            <h3>Recent Projects</h3>
            <span className="badge">{recentProjects.length}</span>
          </div>

          {recentProjects.length === 0 ? (
            <div className="recent-empty">
              No recent projects yet. Save a project in the editor and it will appear here with its
              thumbnail.
            </div>
          ) : (
            <div className="recent-grid">
              {recentProjects.map((proj) => {
                const res = RESOLUTION_PRESETS.find((r) => r.id === proj.resolutionId);
                return (
                  <div
                    key={proj.id}
                    className="recent-card"
                    onClick={() => onOpenRecent(proj.id)}
                  >
                    <div className="recent-thumb-wrap">
                      {proj.thumbnail ? (
                        <img
                          src={proj.thumbnail}
                          alt={proj.name}
                          className="recent-thumb"
                        />
                      ) : (
                        <div className="recent-thumb-placeholder">
                          <Film size={28} />
                        </div>
                      )}
                      <span className="recent-res-badge">
                        {res ? res.id.toUpperCase() : proj.resolutionId}
                      </span>
                      <button
                        type="button"
                        className="recent-delete-btn"
                        title="Remove from recent"
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteRecent(proj.id);
                        }}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                    <div className="recent-meta">
                      <div className="recent-name" title={proj.name}>
                        {proj.name}
                      </div>
                      <div className="recent-sub">
                        {proj.clipCount} clip{proj.clipCount === 1 ? '' : 's'} •{' '}
                        {new Date(proj.updatedAt).toLocaleDateString()}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </main>
    </div>
  );
};
