import React from 'react';
import { Palette } from 'lucide-react';
import { ThemeId } from '../types';

export const THEME_OPTIONS: { id: ThemeId; label: string; swatch: string }[] = [
  { id: 'dark', label: 'Dark', swatch: '#161922' },
  { id: 'light', label: 'Light', swatch: '#f1f5f9' },
  { id: 'high-contrast', label: 'High Contrast', swatch: '#ffff00' },
  { id: 'black', label: 'Black', swatch: '#000000' },
  { id: 'purple', label: 'Purple', swatch: '#a855f7' },
  { id: 'blue', label: 'Blue', swatch: '#38bdf8' },
  { id: 'pink', label: 'Pink', swatch: '#ec4899' },
];

interface ThemeSelectorProps {
  theme: ThemeId;
  onChange: (theme: ThemeId) => void;
}

export const ThemeSelector: React.FC<ThemeSelectorProps> = ({ theme, onChange }) => {
  return (
    <div className="theme-selector" title="Select Theme">
      <Palette size={15} className="theme-icon" />
      <select
        value={theme}
        onChange={(e) => onChange(e.target.value as ThemeId)}
        aria-label="Theme"
        className="theme-select"
      >
        {THEME_OPTIONS.map((t) => (
          <option key={t.id} value={t.id}>
            {t.label}
          </option>
        ))}
      </select>
    </div>
  );
};
