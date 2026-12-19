import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Flame,
  Home,
  Upload,
  Save,
  FileDown,
  Download,
  Monitor,
  Loader2,
  Video,
  Square,
} from 'lucide-react';
import {
  CanvasSlot,
  CartoonSoundDefinition,
  EffectDefinition,
  MediaItem,
  ProjectData,
  RESOLUTION_PRESETS,
  RecentProjectSummary,
  ThemeId,
  TimelineAudioClip,
  TimelineClip,
  TimelineEffect,
  TimelineTransition,
  TransitionDefinition,
  YouTubeOverlayConfig,
} from './types';
import { EFFECTS } from './constants/effects';
import { CARTOON_SOUNDS } from './constants/cartoonSounds';
import {
  deleteProjectFromDB,
  downloadProjectFile,
  listRecentProjects,
  loadProjectFromDB,
  parseProjectFile,
  saveProjectToDB,
} from './utils/storage';
import {
  createMediaItemFromFile,
  generateId,
  generateProjectThumbnail,
} from './utils/media';
import { renderTimelineFrame } from './utils/compositor';
import { playCartoonSound } from './utils/soundSynth';
import { StartPage } from './components/StartPage';
import { ThemeSelector } from './components/ThemeSelector';
import { MediaLibrary } from './components/MediaLibrary';
import { CanvasWorkspace } from './components/CanvasWorkspace';
import { TransitionsPanel } from './components/TransitionsPanel';
import { MainTimeline } from './components/MainTimeline';
import { ScreenRecorderModal } from './components/ScreenRecorderModal';
import './App.css';

const THEME_STORAGE_KEY = 'cindercut_theme';

const DEFAULT_YOUTUBE_CONFIG: YouTubeOverlayConfig = {
  showTitleHook: false,
  titleText: 'WATCH TILL THE END!',
  showSubscribeCta: false,
  channelName: '@CinderCut',
  showLowerThird: false,
  lowerThirdText: 'Like & Subscribe for More!',
  showEndScreen: false,
  accentColor: '#ef4444',
  videoTitle: '',
  videoDescription: '',
  tags: '',
};

export default function App() {
  const [theme, setTheme] = useState<ThemeId>(() => {
    const saved = localStorage.getItem(THEME_STORAGE_KEY) as ThemeId | null;
    return saved || 'dark';
  });

  const [screen, setScreen] = useState<'start' | 'editor'>('start');
  const [recentProjects, setRecentProjects] = useState<RecentProjectSummary[]>([]);
  const [toast, setToast] = useState<string | null>(null);

  // Active Project State
  const [projectId, setProjectId] = useState<string>(() => generateId('proj'));
  const [projectName, setProjectName] = useState<string>('Untitled Cinder Project');
  const [resolutionId, setResolutionId] = useState<string>('1080p');
  const [media, setMedia] = useState<MediaItem[]>([]);
  const [canvasSlots, setCanvasSlots] = useState<CanvasSlot[]>([]);
  const [timelineClips, setTimelineClips] = useState<TimelineClip[]>([]);
  const [timelineTransitions, setTimelineTransitions] = useState<TimelineTransition[]>([]);
  const [timelineEffects, setTimelineEffects] = useState<TimelineEffect[]>([]);
  const [timelineAudio, setTimelineAudio] = useState<TimelineAudioClip[]>([]);
  const [youtubeConfig, setYoutubeConfig] = useState<YouTubeOverlayConfig>(
    DEFAULT_YOUTUBE_CONFIG
  );

  // Selection State
  const [selectedTransitionId, setSelectedTransitionId] = useState<string | null>(null);
  const [selectedEffectId, setSelectedEffectId] = useState<string | null>(null);

  // Editor UI State
  const [viewMode, setViewMode] = useState<'multi' | 'program'>('multi');
  const [maximizedSlotId, setMaximizedSlotId] = useState<string | null>(null);
  const [canvasMinimized, setCanvasMinimized] = useState<boolean>(false);
  const [playhead, setPlayhead] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [exportProgress, setExportProgress] = useState<number>(0);

  // Screen Recording State
  const [recorderOpen, setRecorderOpen] = useState<boolean>(false);
  const [isRecording, setIsRecording] = useState<boolean>(false);
  const [recordingSeconds, setRecordingSeconds] = useState<number>(0);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordingStreamRef = useRef<MediaStream | null>(null);
  const recordingChunksRef = useRef<BlobPart[]>([]);
  const recordingTimerRef = useRef<number | null>(null);

  const importInputRef = useRef<HTMLInputElement>(null);
  const programCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const elementCacheRef = useRef<Map<string, HTMLVideoElement | HTMLImageElement>>(
    new Map()
  );
  const triggeredAudioRef = useRef<Set<string>>(new Set());

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((cur) => (cur === msg ? null : cur)), 3200);
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  }, [theme]);

  const refreshRecent = useCallback(async () => {
    const list = await listRecentProjects();
    setRecentProjects(list);
  }, []);

  useEffect(() => {
    refreshRecent();
  }, [refreshRecent]);

  const resolution = useMemo(
    () =>
      RESOLUTION_PRESETS.find((r) => r.id === resolutionId) ||
      RESOLUTION_PRESETS[2],
    [resolutionId]
  );

  const mediaMap = useMemo(() => {
    const m = new Map<string, MediaItem>();
    media.forEach((item) => m.set(item.id, item));
    return m;
  }, [media]);

  useEffect(() => {
    const cache = elementCacheRef.current;
    media.forEach((item) => {
      if (!cache.has(item.id)) {
        if (item.type === 'video') {
          const v = document.createElement('video');
          v.src = item.url;
          v.muted = true;
          v.playsInline = true;
          v.preload = 'auto';
          cache.set(item.id, v);
        } else {
          const img = new Image();
          img.src = item.url;
          cache.set(item.id, img);
        }
      }
    });
  }, [media]);

  const totalDuration = useMemo(() => {
    const clipMax = timelineClips.reduce(
      (max, c) => Math.max(max, c.startTime + c.duration),
      0
    );
    const trMax = timelineTransitions.reduce(
      (max, t) => Math.max(max, t.startTime + t.duration),
      0
    );
    const fxMax = timelineEffects.reduce(
      (max, f) => Math.max(max, f.startTime + f.duration),
      0
    );
    const audMax = timelineAudio.reduce(
      (max, a) => Math.max(max, a.startTime + a.duration),
      0
    );
    return Math.max(clipMax, trMax, fxMax, audMax, 5);
  }, [timelineClips, timelineTransitions, timelineEffects, timelineAudio]);

  // Render compositor frame
  useEffect(() => {
    if (screen !== 'editor' || !programCanvasRef.current) return;
    renderTimelineFrame(
      programCanvasRef.current,
      playhead,
      resolution,
      timelineClips,
      timelineTransitions,
      timelineEffects,
      mediaMap,
      elementCacheRef.current,
      isPlaying,
      youtubeConfig
    );
  }, [
    screen,
    playhead,
    resolution,
    timelineClips,
    timelineTransitions,
    timelineEffects,
    mediaMap,
    isPlaying,
    youtubeConfig,
  ]);

  // Trigger audio clips during playback
  useEffect(() => {
    if (!isPlaying) {
      triggeredAudioRef.current.clear();
      return;
    }
    for (const aud of timelineAudio) {
      if (
        playhead >= aud.startTime &&
        playhead < aud.startTime + 0.15 &&
        !triggeredAudioRef.current.has(aud.id)
      ) {
        triggeredAudioRef.current.add(aud.id);
        if (aud.soundId) {
          playCartoonSound(aud.soundId, aud.volume);
        } else if (aud.url) {
          const audioEl = new Audio(aud.url);
          audioEl.volume = aud.volume;
          audioEl.play().catch(() => {});
        }
      }
    }
  }, [isPlaying, playhead, timelineAudio]);

  // Playback loop
  useEffect(() => {
    if (!isPlaying) return;
    setViewMode('program');
    let rafId = 0;
    let lastTs = performance.now();

    const tick = (now: number) => {
      const dt = (now - lastTs) / 1000;
      lastTs = now;
      setPlayhead((prev) => {
        const next = prev + dt;
        if (next >= totalDuration) {
          setIsPlaying(false);
          return 0;
        }
        return next;
      });
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying, totalDuration]);

  // Project Lifecycle
  const buildProjectSnapshot = useCallback((): ProjectData => {
    return {
      id: projectId,
      name: projectName,
      resolutionId,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      thumbnail: generateProjectThumbnail(media, projectName),
      media,
      canvasSlots,
      timelineClips,
      timelineTransitions,
      timelineEffects,
      timelineAudio,
      youtubeConfig,
    };
  }, [
    projectId,
    projectName,
    resolutionId,
    media,
    canvasSlots,
    timelineClips,
    timelineTransitions,
    timelineEffects,
    timelineAudio,
    youtubeConfig,
  ]);

  const loadProjectIntoEditor = (proj: ProjectData) => {
    setProjectId(proj.id);
    setProjectName(proj.name);
    setResolutionId(proj.resolutionId || '1080p');
    setMedia(proj.media || []);
    setCanvasSlots(proj.canvasSlots || []);
    setTimelineClips(proj.timelineClips || []);
    setTimelineTransitions(proj.timelineTransitions || []);
    setTimelineEffects(proj.timelineEffects || []);
    setTimelineAudio(proj.timelineAudio || []);
    setYoutubeConfig(proj.youtubeConfig || DEFAULT_YOUTUBE_CONFIG);
    setSelectedTransitionId(null);
    setSelectedEffectId(null);
    setPlayhead(0);
    setIsPlaying(false);
    setMaximizedSlotId(null);
    setCanvasMinimized(false);
    setViewMode('multi');
    setScreen('editor');
  };

  const handleNewProject = (name: string, resId: string) => {
    setProjectId(generateId('proj'));
    setProjectName(name);
    setResolutionId(resId);
    setMedia([]);
    setCanvasSlots([]);
    setTimelineClips([]);
    setTimelineTransitions([]);
    setTimelineEffects([]);
    setTimelineAudio([]);
    setYoutubeConfig(DEFAULT_YOUTUBE_CONFIG);
    setSelectedTransitionId(null);
    setSelectedEffectId(null);
    setPlayhead(0);
    setIsPlaying(false);
    setMaximizedSlotId(null);
    setCanvasMinimized(false);
    setViewMode('multi');
    setScreen('editor');
  };

  const handleOpenRecent = async (id: string) => {
    const proj = await loadProjectFromDB(id);
    if (proj) {
      loadProjectIntoEditor(proj);
    } else {
      showToast('Could not load recent project.');
    }
  };

  const handleDeleteRecent = async (id: string) => {
    await deleteProjectFromDB(id);
    await refreshRecent();
  };

  const handleOpenExistingFile = async (file: File) => {
    try {
      const proj = await parseProjectFile(file);
      loadProjectIntoEditor(proj);
      await saveProjectToDB({ ...proj, updatedAt: Date.now() });
      await refreshRecent();
      showToast(`Opened "${proj.name}"`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to open project file.');
    }
  };

  const handleSave = async () => {
    const snapshot = buildProjectSnapshot();
    await saveProjectToDB(snapshot);
    await refreshRecent();
    showToast(`Saved "${snapshot.name}"`);
  };

  const handleSaveAs = async () => {
    const nextName = window.prompt('Save project as:', projectName);
    if (!nextName || !nextName.trim()) return;
    const trimmed = nextName.trim();
    setProjectName(trimmed);
    const snapshot: ProjectData = {
      ...buildProjectSnapshot(),
      name: trimmed,
      updatedAt: Date.now(),
    };
    await saveProjectToDB(snapshot);
    await refreshRecent();
    downloadProjectFile(snapshot, trimmed);
    showToast(`Saved "${trimmed}.cindercut"`);
  };

  // Media & Canvas Actions
  const handleAddFiles = async (files: FileList) => {
    const added: MediaItem[] = [];
    for (const file of Array.from(files)) {
      try {
        const item = await createMediaItemFromFile(file);
        added.push(item);
      } catch (err) {
        showToast(err instanceof Error ? err.message : `Skipped ${file.name}`);
      }
    }
    if (added.length > 0) {
      setMedia((prev) => [...prev, ...added]);
      showToast(`Added ${added.length} file${added.length > 1 ? 's' : ''}`);
    }
  };

  const handleAddToCanvas = (mediaId: string) => {
    if (canvasSlots.length >= 12) {
      showToast('Main canvas supports up to 12 separate videos.');
      return;
    }
    const item = mediaMap.get(mediaId);
    if (!item) return;
    const newSlot: CanvasSlot = {
      id: generateId('slot'),
      mediaId: item.id,
      trimStart: 0,
      trimEnd: item.duration,
      currentTime: 0,
      isPlaying: false,
    };
    setCanvasSlots((prev) => [...prev, newSlot]);
    setViewMode('multi');
    setCanvasMinimized(false);
  };

  const handleRemoveMedia = (mediaId: string) => {
    setMedia((prev) => prev.filter((m) => m.id !== mediaId));
    setCanvasSlots((prev) => prev.filter((s) => s.mediaId !== mediaId));
    setTimelineClips((prev) => prev.filter((c) => c.mediaId !== mediaId));
  };

  const handleUpdateSlot = (slotId: string, patch: Partial<CanvasSlot>) => {
    setCanvasSlots((prev) =>
      prev.map((s) => (s.id === slotId ? { ...s, ...patch } : s))
    );
  };

  const handleRemoveSlot = (slotId: string) => {
    setCanvasSlots((prev) => prev.filter((s) => s.id !== slotId));
    if (maximizedSlotId === slotId) setMaximizedSlotId(null);
  };

  // Magnetic snapping for placing or moving clips on the timeline
  const snapClipStart = useCallback(
    (proposedStart: number, duration: number, otherClips: TimelineClip[]): number => {
      const SNAP_THRESHOLD = 0.75;
      let snapped = Math.max(0, proposedStart);
      if (snapped < SNAP_THRESHOLD) snapped = 0;

      let bestDist = SNAP_THRESHOLD;
      let bestPos = snapped;

      for (const other of otherClips) {
        const otherEnd = other.startTime + other.duration;
        const distToEnd = Math.abs(snapped - otherEnd);
        if (distToEnd < bestDist) {
          bestDist = distToEnd;
          bestPos = otherEnd;
        }
        const alignBeforeStart = other.startTime - duration;
        if (alignBeforeStart >= 0) {
          const distToStart = Math.abs(snapped - alignBeforeStart);
          if (distToStart < bestDist) {
            bestDist = distToStart;
            bestPos = alignBeforeStart;
          }
        }
      }
      return Math.max(0, bestPos);
    },
    []
  );

  // Snap point finder: transitions snap to the start/end of any scene or between scenes
  const findNearestSeam = useCallback(
    (targetTime: number, clips: TimelineClip[]): number => {
      if (clips.length === 0) return 0;
      const sorted = [...clips].sort((a, b) => a.startTime - b.startTime);
      const snapPoints: number[] = [];

      for (let i = 0; i < sorted.length; i++) {
        const start = sorted[i].startTime;
        const end = sorted[i].startTime + sorted[i].duration;
        snapPoints.push(start, end);
        if (i < sorted.length - 1) {
          const nextStart = sorted[i + 1].startTime;
          snapPoints.push((end + nextStart) / 2);
        }
      }

      let nearest = snapPoints[0];
      let minDist = Math.abs(targetTime - nearest);
      for (const pt of snapPoints) {
        const d = Math.abs(targetTime - pt);
        if (d < minDist) {
          minDist = d;
          nearest = pt;
        }
      }
      return nearest;
    },
    []
  );

  // Timeline Actions — initial drops snap to the furthest-left available snap point
  const handleDropCanvasSlotToTimeline = ({
    mediaId,
    trimStart,
    trimEnd,
  }: {
    mediaId: string;
    trimStart: number;
    trimEnd: number;
    dropTime: number;
  }) => {
    const item = mediaMap.get(mediaId);
    if (!item) return;
    const duration = Math.max(0.2, trimEnd - trimStart);
    setTimelineClips((prev) => {
      // Find the furthest-left non-overlapping snap point (0 if empty, else right after the last clip)
      const startTime = prev.reduce(
        (maxEnd, c) => Math.max(maxEnd, c.startTime + c.duration),
        0
      );
      const clip: TimelineClip = {
        id: generateId('clip'),
        mediaId: item.id,
        name: item.name,
        type: item.type,
        thumbnail: item.thumbnail,
        startTime,
        trimStart,
        trimEnd,
        duration,
        sourceWidth: item.width,
        sourceHeight: item.height,
      };
      return [...prev, clip];
    });
    showToast(`Added "${item.name}" to timeline`);
  };

  const handleDropMediaToTimeline = (mediaId: string, dropTime: number) => {
    const item = mediaMap.get(mediaId);
    if (!item) return;
    handleDropCanvasSlotToTimeline({
      mediaId: item.id,
      trimStart: 0,
      trimEnd: item.duration,
      dropTime,
    });
  };

  const handleDropTransition = ({
    transitionId,
    name,
    color,
    dropTime,
  }: {
    transitionId: string;
    name: string;
    color: string;
    dropTime: number;
  }) => {
    const seam = findNearestSeam(dropTime, timelineClips);
    const duration = 1.2;
    const tr: TimelineTransition = {
      id: generateId('tr'),
      transitionId,
      name,
      seamTime: seam,
      startTime: Math.max(0, seam - duration / 2),
      duration,
      color,
      intensity: 0.9,
      easing: 'ease-in-out',
    };
    setTimelineTransitions((prev) => [...prev, tr]);
    setSelectedTransitionId(tr.id);
    setSelectedEffectId(null);
  };

  const handleAddTransitionAtNearestSeam = (tr: TransitionDefinition) => {
    handleDropTransition({
      transitionId: tr.id,
      name: tr.name,
      color: tr.accent,
      dropTime: playhead,
    });
  };

  const handleDropEffect = (effectId: string, dropTime: number) => {
    const def = EFFECTS.find((e) => e.id === effectId);
    if (!def) return;
    const fx: TimelineEffect = {
      id: generateId('fx'),
      effectId: def.id,
      name: def.name,
      startTime: Math.max(0, dropTime),
      duration: 5.0,
      ...def.defaults,
    };
    setTimelineEffects((prev) => [...prev, fx]);
    setSelectedEffectId(fx.id);
    setSelectedTransitionId(null);
    showToast(`Added "${def.name}" effect to Effects Track`);
  };

  const handleAddEffectAtPlayhead = (fx: EffectDefinition) => {
    handleDropEffect(fx.id, playhead);
  };

  const handleDropSound = (soundId: string, dropTime: number) => {
    const def = CARTOON_SOUNDS.find((s) => s.id === soundId);
    if (!def) return;
    const aud: TimelineAudioClip = {
      id: generateId('aud'),
      soundId: def.id,
      name: def.name,
      startTime: Math.max(0, dropTime),
      duration: def.duration,
      volume: 0.8,
    };
    setTimelineAudio((prev) => [...prev, aud]);
    playCartoonSound(def.id, 0.7);
    showToast(`Added "${def.name}" to Audio Track`);
  };

  const handleAddSoundAtPlayhead = (sfx: CartoonSoundDefinition) => {
    handleDropSound(sfx.id, playhead);
  };

  const handleImportAudioFile = (file: File) => {
    const url = URL.createObjectURL(file);
    const audioEl = new Audio(url);
    audioEl.onloadedmetadata = () => {
      const dur = Number.isFinite(audioEl.duration) ? audioEl.duration : 5;
      setTimelineAudio((prev) => [
        ...prev,
        {
          id: generateId('aud'),
          name: file.name,
          startTime: playhead,
          duration: dur,
          volume: 0.85,
          url,
        },
      ]);
      showToast(`Imported audio "${file.name}"`);
    };
  };

  // Screen Recording (Full Screen or Dynamic Window)
  const handleStopScreenRecording = useCallback(() => {
    if (recordingTimerRef.current !== null) {
      window.clearInterval(recordingTimerRef.current);
      recordingTimerRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    if (recordingStreamRef.current) {
      recordingStreamRef.current.getTracks().forEach((t) => t.stop());
      recordingStreamRef.current = null;
    }
    setIsRecording(false);
  }, []);

  const handleStartScreenRecording = async ({
    mode,
    sourceId,
    sourceName,
    includeMic,
    useSystemPicker,
  }: {
    mode: 'screen' | 'window';
    sourceId?: string;
    sourceName?: string;
    includeMic: boolean;
    useSystemPicker?: boolean;
  }) => {
    try {
      let videoStream: MediaStream;

      if (window.cinderElectron?.isElectron && sourceId && !useSystemPicker) {
        videoStream = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: {
            mandatory: {
              chromeMediaSource: 'desktop',
              chromeMediaSourceId: sourceId,
              maxFrameRate: 30,
            },
          } as unknown as MediaTrackConstraints,
        });
      } else {
        videoStream = await navigator.mediaDevices.getDisplayMedia({
          video: {
            displaySurface: mode === 'screen' ? 'monitor' : 'window',
          } as MediaTrackConstraints,
          audio: true,
        });
      }

      const tracks: MediaStreamTrack[] = [...videoStream.getVideoTracks()];

      if (includeMic) {
        try {
          const micStream = await navigator.mediaDevices.getUserMedia({ audio: true });
          tracks.push(...micStream.getAudioTracks());
        } catch {
          showToast('Microphone unavailable — recording video only.');
        }
      } else if (videoStream.getAudioTracks().length > 0) {
        tracks.push(...videoStream.getAudioTracks());
      }

      const combined = new MediaStream(tracks);
      recordingStreamRef.current = combined;
      recordingChunksRef.current = [];

      const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
        ? 'video/webm;codecs=vp9'
        : 'video/webm';
      const recorder = new MediaRecorder(combined, {
        mimeType,
        videoBitsPerSecond: 5_000_000,
      });
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) recordingChunksRef.current.push(e.data);
      };

      recorder.onstop = async () => {
        const blob = new Blob(recordingChunksRef.current, { type: mimeType });
        const label = sourceName
          ? sourceName.replace(/[^a-z0-9_\-\s]/gi, '').slice(0, 24).trim()
          : mode === 'screen'
          ? 'FullScreen'
          : 'Window';
        const fileName = `Recording_${label}_${Date.now().toString().slice(-4)}.webm`;
        const file = new File([blob], fileName, { type: mimeType });
        try {
          const item = await createMediaItemFromFile(file);
          setMedia((prev) => [...prev, item]);
          showToast(`Saved "${fileName}" to Media Library!`);
        } catch {
          showToast('Recording saved, but failed to read metadata.');
        }
      };

      // Auto-stop if the user stops sharing from OS/browser bar
      videoStream.getVideoTracks()[0]?.addEventListener('ended', () => {
        handleStopScreenRecording();
      });

      recorder.start(250);
      setRecordingSeconds(0);
      setIsRecording(true);
      setRecorderOpen(false);
      recordingTimerRef.current = window.setInterval(() => {
        setRecordingSeconds((s) => s + 1);
      }, 1000);
      showToast(`Recording ${mode === 'screen' ? 'Full Screen' : 'Window'}…`);
    } catch {
      showToast('Screen recording was cancelled or blocked.');
    }
  };

  // Capture YouTube 1280x720 Thumbnail
  const handleCaptureThumbnail = () => {
    const canvas = programCanvasRef.current;
    if (!canvas) return;
    const thumbCanvas = document.createElement('canvas');
    thumbCanvas.width = 1280;
    thumbCanvas.height = 720;
    const ctx = thumbCanvas.getContext('2d');
    if (ctx) {
      ctx.drawImage(canvas, 0, 0, 1280, 720);
      const url = thumbCanvas.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = url;
      a.download = `${projectName.replace(/[^a-z0-9_\-\s]/gi, '_')}_thumbnail.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      showToast('Downloaded 1280×720 YouTube thumbnail!');
    }
  };

  // Export Timeline Video
  const handleExport = async () => {
    if (timelineClips.length === 0) {
      showToast('Add at least one clip to the main timeline before exporting.');
      return;
    }
    const canvas = programCanvasRef.current;
    if (!canvas) return;
    if (typeof MediaRecorder === 'undefined') {
      showToast('MediaRecorder is not supported in this browser.');
      return;
    }

    setIsPlaying(false);
    setViewMode('program');
    setIsExporting(true);
    setExportProgress(0);

    try {
      const stream = canvas.captureStream(30);
      const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
        ? 'video/webm;codecs=vp9'
        : 'video/webm';
      const recorder = new MediaRecorder(stream, {
        mimeType,
        videoBitsPerSecond: 6_000_000,
      });
      const chunks: BlobPart[] = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunks.push(e.data);
      };

      const donePromise = new Promise<void>((resolve) => {
        recorder.onstop = () => {
          const blob = new Blob(chunks, { type: mimeType });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `${projectName.replace(/[^a-z0-9_\-\s]/gi, '_')}_${resolution.id}.webm`;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          URL.revokeObjectURL(url);
          resolve();
        };
      });

      recorder.start();
      const fps = 30;
      const frameTime = 1 / fps;
      const exportDuration = timelineClips.reduce(
        (max, c) => Math.max(max, c.startTime + c.duration),
        0
      );
      let t = 0;

      while (t < exportDuration) {
        renderTimelineFrame(
          canvas,
          t,
          resolution,
          timelineClips,
          timelineTransitions,
          timelineEffects,
          mediaMap,
          elementCacheRef.current,
          true,
          youtubeConfig,
          true
        );
        setPlayhead(t);
        setExportProgress(Math.min(100, Math.round((t / Math.max(0.1, exportDuration)) * 100)));
        await new Promise((r) => setTimeout(r, 1000 / fps));
        t += frameTime;
      }

      recorder.stop();
      await donePromise;
      showToast(`Exported ${resolution.label} video!`);
    } catch {
      showToast('Export failed. Please try again.');
    } finally {
      setIsExporting(false);
      setExportProgress(0);
    }
  };

  const selectedTransition =
    timelineTransitions.find((t) => t.id === selectedTransitionId) || null;
  const selectedEffect =
    timelineEffects.find((f) => f.id === selectedEffectId) || null;

  if (screen === 'start') {
    return (
      <>
        <StartPage
          theme={theme}
          onThemeChange={setTheme}
          recentProjects={recentProjects}
          onNewProject={handleNewProject}
          onOpenRecent={handleOpenRecent}
          onDeleteRecent={handleDeleteRecent}
          onOpenExistingFile={handleOpenExistingFile}
        />
        {toast && <div className="toast">{toast}</div>}
      </>
    );
  }

  return (
    <div className="editor-shell">
      <header className="editor-topbar">
        <div className="topbar-left">
          <button
            type="button"
            className="btn-icon"
            title="Back to Start Page"
            onClick={() => {
              setIsPlaying(false);
              refreshRecent();
              setScreen('start');
            }}
          >
            <Home size={16} />
          </button>

          <div className="topbar-brand">
            <Flame size={18} className="accent-icon" />
            <span>Cinder Cut</span>
          </div>

          <input
            type="text"
            value={projectName}
            onChange={(e) => setProjectName(e.target.value)}
            className="project-name-input"
            aria-label="Project Name"
          />
        </div>

        <div className="topbar-center">
          <input
            ref={importInputRef}
            type="file"
            accept="video/*,image/*,.cindercut,.json"
            multiple
            style={{ display: 'none' }}
            onChange={(e) => {
              const files = e.target.files;
              if (!files || files.length === 0) return;
              if (
                files.length === 1 &&
                (files[0].name.endsWith('.cindercut') ||
                  files[0].name.endsWith('.json'))
              ) {
                handleOpenExistingFile(files[0]);
              } else {
                handleAddFiles(files);
              }
              e.target.value = '';
            }}
          />
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => importInputRef.current?.click()}
          >
            <Upload size={14} />
            Import
          </button>
          {isRecording ? (
            <button
              type="button"
              className="btn btn-danger btn-sm"
              onClick={handleStopScreenRecording}
              title="Stop screen recording and add to Media Library"
            >
              <Square size={13} />
              Stop REC ({recordingSeconds}s)
            </button>
          ) : (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setRecorderOpen(true)}
              title="Capture Full Screen or Dynamic Window"
            >
              <Video size={14} />
              Record Screen
            </button>
          )}
          <button type="button" className="btn btn-secondary btn-sm" onClick={handleSave}>
            <Save size={14} />
            Save
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={handleSaveAs}
          >
            <FileDown size={14} />
            Save As
          </button>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={handleExport}
            disabled={isExporting}
          >
            {isExporting ? (
              <>
                <Loader2 size={14} className="spin" />
                Exporting {exportProgress}%
              </>
            ) : (
              <>
                <Download size={14} />
                Export
              </>
            )}
          </button>
        </div>

        <div className="topbar-right">
          <div className="resolution-picker" title="Target Export Resolution">
            <Monitor size={14} />
            <select
              value={resolutionId}
              onChange={(e) => setResolutionId(e.target.value)}
              aria-label="Resolution"
            >
              {RESOLUTION_PRESETS.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.label}
                </option>
              ))}
            </select>
          </div>
          <ThemeSelector theme={theme} onChange={setTheme} />
        </div>
      </header>

      <div className="editor-workspace">
        <div className="editor-middle">
          <MediaLibrary
            media={media}
            resolution={resolution}
            canvasSlotCount={canvasSlots.length}
            onAddFiles={handleAddFiles}
            onAddToCanvas={handleAddToCanvas}
            onRemoveMedia={handleRemoveMedia}
          />

          <CanvasWorkspace
            slots={canvasSlots}
            mediaMap={mediaMap}
            resolution={resolution}
            maximizedSlotId={maximizedSlotId}
            canvasMinimized={canvasMinimized}
            viewMode={viewMode}
            onViewModeChange={setViewMode}
            onToggleMaximizeSlot={setMaximizedSlotId}
            onToggleCanvasMinimized={() => setCanvasMinimized((v) => !v)}
            onUpdateSlot={handleUpdateSlot}
            onRemoveSlot={handleRemoveSlot}
            onDropMediaToCanvas={handleAddToCanvas}
            programCanvasRef={programCanvasRef}
          />

          <TransitionsPanel
            selectedTransition={selectedTransition}
            selectedEffect={selectedEffect}
            youtubeConfig={youtubeConfig}
            clips={timelineClips}
            onAddTransitionAtNearestSeam={handleAddTransitionAtNearestSeam}
            onUpdateTransition={(id, patch) =>
              setTimelineTransitions((prev) =>
                prev.map((t) => (t.id === id ? { ...t, ...patch } : t))
              )
            }
            onAddEffectAtPlayhead={handleAddEffectAtPlayhead}
            onUpdateEffect={(id, patch) =>
              setTimelineEffects((prev) =>
                prev.map((f) => (f.id === id ? { ...f, ...patch } : f))
              )
            }
            onAddSoundAtPlayhead={handleAddSoundAtPlayhead}
            onImportAudioFile={handleImportAudioFile}
            onUpdateYoutubeConfig={(patch) =>
              setYoutubeConfig((prev) => ({ ...prev, ...patch }))
            }
            onApplyResolution={(resId) => {
              setResolutionId(resId);
              showToast(`Switched resolution to ${resId}`);
            }}
            onCaptureThumbnail={handleCaptureThumbnail}
            onCopyChapters={(text) => {
              navigator.clipboard?.writeText(text).catch(() => {});
              showToast('Copied YouTube description & chapters!');
            }}
          />
        </div>

        <MainTimeline
          clips={timelineClips}
          transitions={timelineTransitions}
          effects={timelineEffects}
          audioClips={timelineAudio}
          selectedTransitionId={selectedTransitionId}
          selectedEffectId={selectedEffectId}
          resolution={resolution}
          playhead={playhead}
          totalDuration={totalDuration}
          isPlaying={isPlaying}
          onTogglePlay={() => setIsPlaying((p) => !p)}
          onSeek={(t) => setPlayhead(Math.max(0, Math.min(totalDuration, t)))}
          onSelectTransition={setSelectedTransitionId}
          onSelectEffect={setSelectedEffectId}
          onDropCanvasSlot={handleDropCanvasSlotToTimeline}
          onDropMedia={handleDropMediaToTimeline}
          onDropTransition={handleDropTransition}
          onDropEffect={handleDropEffect}
          onDropSound={handleDropSound}
          onRemoveClip={(id) =>
            setTimelineClips((prev) => prev.filter((c) => c.id !== id))
          }
          onRemoveTransition={(id) => {
            setTimelineTransitions((prev) => prev.filter((t) => t.id !== id));
            if (selectedTransitionId === id) setSelectedTransitionId(null);
          }}
          onRemoveEffect={(id) => {
            setTimelineEffects((prev) => prev.filter((f) => f.id !== id));
            if (selectedEffectId === id) setSelectedEffectId(null);
          }}
          onRemoveAudio={(id) =>
            setTimelineAudio((prev) => prev.filter((a) => a.id !== id))
          }
          onMoveClip={(id, newStart) =>
            setTimelineClips((prev) => {
              const target = prev.find((c) => c.id === id);
              if (!target) return prev;
              const others = prev.filter((c) => c.id !== id);
              const snappedStart = snapClipStart(newStart, target.duration, others);
              return prev.map((c) =>
                c.id === id ? { ...c, startTime: snappedStart } : c
              );
            })
          }
          onMoveTransition={(id, dropTime) => {
            const seam = findNearestSeam(dropTime, timelineClips);
            setTimelineTransitions((prev) =>
              prev.map((t) =>
                t.id === id
                  ? {
                      ...t,
                      seamTime: seam,
                      startTime: Math.max(0, seam - t.duration / 2),
                    }
                  : t
              )
            );
          }}
          onMoveEffect={(id, newStart) =>
            setTimelineEffects((prev) =>
              prev.map((f) =>
                f.id === id ? { ...f, startTime: Math.max(0, newStart) } : f
              )
            )
          }
          onMoveAudio={(id, newStart) =>
            setTimelineAudio((prev) =>
              prev.map((a) =>
                a.id === id ? { ...a, startTime: Math.max(0, newStart) } : a
              )
            )
          }
          onUpdateClipDuration={(id, newDuration) =>
            setTimelineClips((prev) =>
              prev.map((c) =>
                c.id === id
                  ? {
                      ...c,
                      duration: newDuration,
                      trimEnd: c.trimStart + newDuration,
                    }
                  : c
              )
            )
          }
          onDuplicateClip={(id) =>
            setTimelineClips((prev) => {
              const target = prev.find((c) => c.id === id);
              if (!target) return prev;
              const endPos = prev.reduce(
                (maxEnd, c) => Math.max(maxEnd, c.startTime + c.duration),
                0
              );
              return [...prev, { ...target, id: generateId('clip'), startTime: endPos }];
            })
          }
          onSplitClipAtPlayhead={(id) =>
            setTimelineClips((prev) => {
              const target = prev.find((c) => c.id === id);
              if (!target) return prev;
              const splitOffset = playhead - target.startTime;
              if (splitOffset <= 0.2 || splitOffset >= target.duration - 0.2) {
                showToast('Move the playhead inside the clip to split it.');
                return prev;
              }
              const first: TimelineClip = {
                ...target,
                trimEnd: target.trimStart + splitOffset,
                duration: splitOffset,
              };
              const second: TimelineClip = {
                ...target,
                id: generateId('clip'),
                startTime: target.startTime + splitOffset,
                trimStart: target.trimStart + splitOffset,
                duration: target.duration - splitOffset,
              };
              return prev.flatMap((c) => (c.id === id ? [first, second] : [c]));
            })
          }
          onSnapAllClipsLeft={() =>
            setTimelineClips((prev) => {
              const sorted = [...prev].sort((a, b) => a.startTime - b.startTime);
              let cursor = 0;
              return sorted.map((c) => {
                const next = { ...c, startTime: cursor };
                cursor += c.duration;
                return next;
              });
            })
          }
          onDuplicateEffect={(id) =>
            setTimelineEffects((prev) => {
              const target = prev.find((f) => f.id === id);
              if (!target) return prev;
              return [
                ...prev,
                {
                  ...target,
                  id: generateId('fx'),
                  startTime: target.startTime + target.duration,
                },
              ];
            })
          }
          onDuplicateAudio={(id) =>
            setTimelineAudio((prev) => {
              const target = prev.find((a) => a.id === id);
              if (!target) return prev;
              return [
                ...prev,
                {
                  ...target,
                  id: generateId('aud'),
                  startTime: target.startTime + target.duration,
                },
              ];
            })
          }
          onPreviewAudio={(id) => {
            const aud = timelineAudio.find((a) => a.id === id);
            if (!aud) return;
            if (aud.soundId) {
              playCartoonSound(aud.soundId, aud.volume);
            } else if (aud.url) {
              const a = new Audio(aud.url);
              a.volume = aud.volume;
              a.play().catch(() => {});
            }
          }}
        />
      </div>

      <ScreenRecorderModal
        isOpen={recorderOpen}
        isRecording={isRecording}
        recordingSeconds={recordingSeconds}
        onClose={() => setRecorderOpen(false)}
        onStartRecording={handleStartScreenRecording}
        onStopRecording={handleStopScreenRecording}
      />

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
