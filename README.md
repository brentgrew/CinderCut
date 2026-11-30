# Cinder Cut

**Cinder Cut** is a modern, Clipchamp-inspired multi-canvas desktop video editor built with **React**, **TypeScript**, **Vite**, and **Electron**. It runs either in the browser or as a standalone portable Windows executable (`CinderCut.exe`).

---

## Key Features

### Start Page & Project Management
- **Start a New Project**: Choose a project name and target video resolution.
- **Recent Projects**: Automatically saved locally (IndexedDB) with generated thumbnails, resolution badges, and clip counts.
- **Open Existing Project**: Load saved `.cindercut` project files.
- **Import / Save / Save As / Export**: Full project lifecycle right from the top toolbar.

### Multi-Video Canvas (Up to 12 Separate Videos)
- Load up to **12 separate videos or images** onto the main canvas simultaneously.
- Each video slot has its own **independent mini-timeline** with Play/Pause, scrubbing, and **Trim In / Trim Out** controls.
- Image slots include an inline **Image Duration (sec)** editor.
- **Arrow Maximize / Minimize** buttons on each video card and on the main canvas bar let you focus on a single video or view the full multi-video grid.
- **Drag & Drop to Main Timeline**: Drag any video from its header or preview area onto the bottom timeline to add it **with its exact trim applied**.

### Multi-Track Main Timeline
- **4 Dedicated Tracks**:
  1. **Transitions Track** — Seam-only placement between adjacent clips, with a colored **vertical drop-down line** marking the cut across the Video Track.
  2. **Effects Track** — Place and adjust visual effects over any time range.
  3. **Video Track** — Automatic left-snap on initial drop, magnetic edge-to-edge snapping when moving, inline image duration editing, and left-justified controls over thumbnails.
  4. **Audio Track** — Layer synthesized cartoon SFX or imported `.mp3` / `.wav` audio files.
- **Right-Click Context Menus**: Right-click any clip, transition, effect, audio item, or empty track area for quick actions (*Split at Playhead*, *Duplicate*, *Close Gaps / Snap Left*, *Edit Options*, *Preview Sound*, *Jump Playhead Here*, *Delete*).

### 40 Transitions, 40 Effects & 40 Cartoon Sounds
- **40 Transition Effects** across *Fade*, *Slide*, *Wipe*, *Zoom*, *Stylized*, and *Light* — each customizable with **Length**, **Color**, **Intensity**, and **Easing** (`Linear`, `Ease In/Out`, `Bounce`).
- **40 Visual Effects** across *Color*, *Light*, *Retro*, *Stylized*, and *Overlay* — each customizable with **Duration**, **Brightness**, **Contrast**, **Saturation**, **Hue**, **Blur**, **Tint Color**, and **Tint Opacity**.
- **40 Built-In Cartoon Sound Effects** synthesized offline via the **Web Audio API** (*Comedy*, *Impact*, *Musical*, *Action*, *UI & Retro*) with 1-click preview and synced timeline playback, plus custom audio file import.

### YouTube Video Maker Module
- **Format Presets**: 1-click switch between **YouTube 16:9 (1080p)** and **YouTube Shorts (9:16)**.
- **Live Video Overlays**: Toggleable **Title Hook Banner**, **Subscribe & Bell CTA**, **Lower Third Tag**, and **End Screen Template** with custom brand accent color.
- **1280×720 Thumbnail Capture**: Export the current preview frame as a YouTube-ready PNG thumbnail.
- **Auto-Generated Chapters**: Automatically builds YouTube timestamp chapters from your timeline clips with 1-click copy.

### Standard Resolutions & Automatic Upscaling
- Supports **480p SD**, **720p HD**, **1080p Full HD**, **1440p QHD**, **4K UHD**, **1080×1920 Vertical (9:16)**, and **1080×1080 Square (1:1)**.
- Adding media with a lower resolution than the selected target automatically **upscales** it with high-quality canvas smoothing during preview and export.

### 7 Built-In Themes
Switch themes anytime from the Start Page or Editor toolbar:
- `Dark` • `Light` • `High Contrast` • `Black` • `Purple` • `Blue` • `Pink`

---

## Getting Started

### Prerequisites
- [Node.js](https://nodejs.org/) v18+ (tested on Node v22)

### Install Dependencies
```bash
npm install
```

### Run in Development Mode (Browser)
```bash
npm run dev
```

### Build Production Web Bundle
```bash
npm run build
```

### Build Standalone Windows `.exe`
```bash
npm run build:exe
```
This compiles the app and packages a portable standalone executable at `release/CinderCut.exe`.

---

## Project Structure

```text
CinderCut/
├── build/                 # App icons (icon.png, icon.ico)
├── electron/
│   └── main.cjs           # Electron main process
├── src/
│   ├── components/
│   │   ├── StartPage.tsx          # Welcome screen & recent projects
│   │   ├── MediaLibrary.tsx       # Left panel media list & Add File
│   │   ├── CanvasWorkspace.tsx    # 12-slot multi-video canvas & preview
│   │   ├── TransitionsPanel.tsx   # Right studio panel (Transitions, Effects, SFX, YouTube)
│   │   ├── MainTimeline.tsx       # 4-track timeline & right-click context menus
│   │   └── ThemeSelector.tsx      # 7-theme switcher
│   ├── constants/
│   │   ├── transitions.ts         # 40 transition definitions
│   │   ├── effects.ts             # 40 visual effect definitions
│   │   └── cartoonSounds.ts       # 40 cartoon sound definitions
│   ├── utils/
│   │   ├── compositor.ts          # Real-time canvas renderer, upscaler & overlays
│   │   ├── soundSynth.ts          # Web Audio API cartoon sound synthesizer
│   │   ├── media.ts               # Media metadata & thumbnail extraction
│   │   └── storage.ts             # IndexedDB recent projects & .cindercut save/load
│   ├── types.ts
│   ├── themes.css
│   ├── App.css
│   └── App.tsx
├── package.json
└── vite.config.ts
```
