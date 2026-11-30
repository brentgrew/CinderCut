let sharedCtx: AudioContext | null = null;

function getAudioCtx(): AudioContext {
  if (!sharedCtx) {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    sharedCtx = new Ctx();
  }
  if (sharedCtx.state === 'suspended') {
    sharedCtx.resume().catch(() => {});
  }
  return sharedCtx;
}

function playNoise(ctx: AudioContext, duration: number, volume: number, highpass = 0, lowpass = 12000) {
  const bufferSize = Math.max(1, Math.floor(ctx.sampleRate * duration));
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  const src = ctx.createBufferSource();
  src.buffer = buffer;

  let node: AudioNode = src;
  if (highpass > 0) {
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = highpass;
    node.connect(hp);
    node = hp;
  }
  if (lowpass < 12000) {
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = lowpass;
    node.connect(lp);
    node = lp;
  }

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(volume, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
  node.connect(gain);
  gain.connect(ctx.destination);
  src.start();
}

function playTone(
  ctx: AudioContext,
  type: OscillatorType,
  startFreq: number,
  endFreq: number,
  duration: number,
  volume: number,
  delay = 0
) {
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(Math.max(20, startFreq), t0);
  if (endFreq !== startFreq) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t0 + duration);
  }
  gain.gain.setValueAtTime(Math.max(0.001, volume), t0);
  gain.gain.exponentialRampToValueAtTime(0.001, t0 + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + duration + 0.02);
}

export function playCartoonSound(soundId: string, volume = 0.7) {
  const ctx = getAudioCtx();
  const v = Math.max(0.05, Math.min(1, volume)) * 0.45;
  const t = ctx.currentTime;

  switch (soundId) {
    case 'boing':
    case 'sproing': {
      const osc = ctx.createOscillator();
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(160, t);
      osc.frequency.exponentialRampToValueAtTime(520, t + 0.55);
      lfo.frequency.value = soundId === 'boing' ? 18 : 26;
      lfoGain.gain.value = 65;
      lfo.connect(lfoGain);
      lfoGain.connect(osc.frequency);
      gain.gain.setValueAtTime(v, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.65);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      lfo.start(t);
      osc.stop(t + 0.68);
      lfo.stop(t + 0.68);
      break;
    }
    case 'slide-up':
      playTone(ctx, 'sine', 350, 1800, 0.65, v);
      break;
    case 'slide-down':
      playTone(ctx, 'sine', 1800, 300, 0.65, v);
      break;
    case 'banana-slip':
      playTone(ctx, 'sine', 600, 1900, 0.28, v, 0);
      playTone(ctx, 'sine', 1900, 240, 0.35, v, 0.28);
      playTone(ctx, 'triangle', 140, 50, 0.2, v * 1.2, 0.62);
      break;
    case 'sad-trombone':
      playTone(ctx, 'sawtooth', 311, 305, 0.32, v * 0.6, 0);
      playTone(ctx, 'sawtooth', 293, 288, 0.32, v * 0.6, 0.35);
      playTone(ctx, 'sawtooth', 277, 272, 0.32, v * 0.6, 0.7);
      playTone(ctx, 'sawtooth', 261, 235, 0.55, v * 0.6, 1.05);
      break;
    case 'honk-horn':
      playTone(ctx, 'sawtooth', 290, 280, 0.16, v * 0.7, 0);
      playTone(ctx, 'sawtooth', 290, 265, 0.22, v * 0.7, 0.2);
      break;
    case 'duck-quack':
      playTone(ctx, 'sawtooth', 420, 260, 0.14, v * 0.6, 0);
      playTone(ctx, 'sawtooth', 390, 220, 0.16, v * 0.6, 0.16);
      break;
    case 'bonk':
      playTone(ctx, 'triangle', 320, 95, 0.28, v * 1.2);
      break;
    case 'pop':
      playTone(ctx, 'sine', 180, 920, 0.12, v * 1.1);
      break;
    case 'bubble-pop':
      playTone(ctx, 'sine', 300, 1400, 0.1, v);
      break;
    case 'squish':
      playTone(ctx, 'sawtooth', 220, 80, 0.35, v * 0.7);
      playNoise(ctx, 0.25, v * 0.5, 400, 2000);
      break;
    case 'punch-bam':
      playTone(ctx, 'sine', 180, 42, 0.25, v * 1.3);
      playNoise(ctx, 0.18, v * 0.8, 200, 2500);
      break;
    case 'boom':
      playTone(ctx, 'sine', 120, 28, 0.75, v * 1.3);
      playNoise(ctx, 0.7, v * 0.8, 40, 900);
      break;
    case 'glass-crash':
      playNoise(ctx, 0.55, v * 0.7, 3500, 12000);
      playTone(ctx, 'sine', 2400, 1600, 0.25, v * 0.4, 0.05);
      playTone(ctx, 'sine', 3200, 2100, 0.3, v * 0.35, 0.12);
      break;
    case 'thud':
      playTone(ctx, 'sine', 110, 35, 0.38, v * 1.4);
      break;
    case 'rimshot':
      playTone(ctx, 'triangle', 160, 70, 0.14, v, 0);
      playTone(ctx, 'triangle', 190, 80, 0.14, v, 0.2);
      playNoise(ctx, 0.45, v * 0.65, 4000, 12000);
      break;
    case 'tada':
      playTone(ctx, 'triangle', 523, 523, 0.18, v, 0);
      playTone(ctx, 'triangle', 659, 659, 0.18, v, 0.16);
      playTone(ctx, 'triangle', 784, 784, 0.18, v, 0.32);
      playTone(ctx, 'triangle', 1046, 1046, 0.55, v * 1.1, 0.48);
      break;
    case 'ding':
    case 'notif-pop':
      playTone(ctx, 'sine', 1318, 1318, 0.55, v);
      playTone(ctx, 'sine', 2637, 2637, 0.4, v * 0.4, 0.03);
      break;
    case 'cowbell':
      playTone(ctx, 'square', 540, 540, 0.22, v * 0.6);
      playTone(ctx, 'square', 800, 800, 0.22, v * 0.6);
      break;
    case 'twang':
      playTone(ctx, 'sawtooth', 140, 290, 0.45, v * 0.7);
      break;
    case 'drum-roll':
      for (let i = 0; i < 10; i++) {
        playTone(ctx, 'triangle', 190 + (i % 2) * 20, 90, 0.08, v * 0.7, i * 0.1);
      }
      break;
    case 'harp-gliss':
      [523, 587, 659, 784, 880, 1046, 1174, 1318].forEach((f, idx) =>
        playTone(ctx, 'sine', f, f, 0.25, v * 0.65, idx * 0.09)
      );
      break;
    case 'victory':
      [523, 659, 784, 1046].forEach((f, idx) =>
        playTone(ctx, 'square', f, f, 0.22, v * 0.45, idx * 0.14)
      );
      break;
    case 'whoosh':
      playNoise(ctx, 0.4, v * 0.8, 300, 3000);
      break;
    case 'zip':
      playTone(ctx, 'sawtooth', 300, 2600, 0.24, v * 0.6);
      break;
    case 'laser':
      playTone(ctx, 'sawtooth', 1500, 140, 0.35, v * 0.65);
      break;
    case 'siren':
      playTone(ctx, 'sine', 600, 1200, 0.45, v * 0.8, 0);
      playTone(ctx, 'sine', 1200, 600, 0.45, v * 0.8, 0.48);
      break;
    case 'record-scratch':
      playTone(ctx, 'sawtooth', 900, 180, 0.16, v * 0.7, 0);
      playTone(ctx, 'sawtooth', 220, 1100, 0.2, v * 0.7, 0.18);
      break;
    case 'whip-crack':
      playNoise(ctx, 0.15, v * 1.1, 2000, 12000);
      playTone(ctx, 'sine', 1800, 300, 0.12, v * 0.6);
      break;
    case 'rocket-launch':
      playNoise(ctx, 1.1, v * 0.75, 100, 2500);
      playTone(ctx, 'sawtooth', 120, 640, 1.0, v * 0.4);
      break;
    case 'magic-sparkle':
      [1200, 1500, 1800, 2200, 2600, 3100].forEach((f, idx) =>
        playTone(ctx, 'sine', f, f * 1.1, 0.22, v * 0.45, idx * 0.08)
      );
      break;
    case 'coin':
      playTone(ctx, 'square', 987, 987, 0.1, v * 0.5, 0);
      playTone(ctx, 'square', 1318, 1318, 0.3, v * 0.5, 0.1);
      break;
    case 'power-up':
      [330, 440, 554, 659, 880, 1108].forEach((f, idx) =>
        playTone(ctx, 'square', f, f, 0.12, v * 0.45, idx * 0.09)
      );
      break;
    case 'game-over':
      [440, 392, 349, 261].forEach((f, idx) =>
        playTone(ctx, 'square', f, f * 0.92, 0.2, v * 0.45, idx * 0.18)
      );
      break;
    case 'cash-register':
      playTone(ctx, 'sine', 1600, 1600, 0.25, v * 0.7, 0);
      playTone(ctx, 'sine', 2400, 2400, 0.4, v * 0.7, 0.15);
      break;
    case 'camera-snap':
      playNoise(ctx, 0.09, v * 0.9, 1500, 10000);
      break;
    case 'alarm-bell':
      for (let i = 0; i < 6; i++) {
        playTone(ctx, 'square', 1100, 1100, 0.07, v * 0.45, i * 0.12);
      }
      break;
    case 'clock-tick':
      playTone(ctx, 'triangle', 1200, 800, 0.06, v * 0.7, 0);
      playTone(ctx, 'triangle', 900, 600, 0.06, v * 0.7, 0.3);
      break;
    default:
      playTone(ctx, 'sine', 660, 440, 0.3, v);
  }
}
