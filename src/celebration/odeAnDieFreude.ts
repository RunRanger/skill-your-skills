import odeUrl from '../assets/OdeAnDieFreude.mp3';

/**
 * Fanfare zur Skill-Bestaetigung: primaer die Aufnahme aus `src/assets`.
 * Laesst sich die Datei nicht laden, springt ein Web-Audio-Synth mit dem
 * Hauptthema ein, damit die Feier nie stumm bleibt.
 */

const NOTE_FREQUENCIES: Record<string, number> = {
  G3: 196.0,
  A3: 220.0,
  B3: 246.94,
  C4: 261.63,
  D4: 293.66,
  E4: 329.63,
  F4: 349.23,
  G4: 392.0,
  A4: 440.0,
  B4: 493.88,
  C5: 523.25,
};

type Note = [note: string, beats: number];

/** Hauptthema, zwei Phrasen (die zweite endet auf der Tonika). */
const MELODY: Note[] = [
  ['E4', 1], ['E4', 1], ['F4', 1], ['G4', 1],
  ['G4', 1], ['F4', 1], ['E4', 1], ['D4', 1],
  ['C4', 1], ['C4', 1], ['D4', 1], ['E4', 1],
  ['E4', 1.5], ['D4', 0.5], ['D4', 2],
  ['E4', 1], ['E4', 1], ['F4', 1], ['G4', 1],
  ['G4', 1], ['F4', 1], ['E4', 1], ['D4', 1],
  ['C4', 1], ['C4', 1], ['D4', 1], ['E4', 1],
  ['D4', 1.5], ['C4', 0.5], ['C4', 2],
];

/** Schlichte Basslinie pro Takt. */
const BASS: Note[] = [
  ['C4', 4], ['G3', 4], ['C4', 4], ['G3', 4],
  ['C4', 4], ['G3', 4], ['C4', 4], ['G3', 2], ['C4', 2],
];

const BEAT_SECONDS = 0.32;

let sharedContext: AudioContext | null = null;

function getContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctor =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  sharedContext ??= new Ctor();
  return sharedContext;
}

/**
 * Browser blockieren Audio ohne Nutzerinteraktion. Wir entsperren beim ersten
 * Klick/Tastendruck, damit die Fanfare spaeter auch dann laeuft, wenn sie durch
 * ein Realtime-Event ausgeloest wird.
 */
export function primeAudio(): void {
  const context = getContext();
  if (context?.state === 'suspended') void context.resume();
}

export interface OdePlayback {
  stop: () => void;
  /** true, sobald wirklich Ton kommt — false, wenn der Browser die Wiedergabe blockt. */
  started: Promise<boolean>;
  /** Erfuellt, wenn das Stueck durch ist oder gestoppt wurde. */
  ended: Promise<void>;
}

export function playOdeAnDieFreude(volume = 0.7): OdePlayback {
  if (typeof Audio === 'undefined') return playSynthFallback();

  const audio = new Audio(odeUrl);
  audio.volume = volume;
  audio.preload = 'auto';

  let fallback: OdePlayback | null = null;
  let resolveEnded: () => void = () => {};
  const ended = new Promise<void>((resolve) => {
    resolveEnded = resolve;
  });
  audio.addEventListener('ended', () => resolveEnded());

  const started = new Promise<boolean>((resolve) => {
    // Datei nicht ladbar (fehlt, kaputt, Codec) -> Synth uebernimmt.
    audio.addEventListener('error', () => {
      fallback = playSynthFallback(volume * 0.4);
      void fallback.ended.then(resolveEnded);
      resolve(true);
    });
    audio.play().then(
      () => resolve(true),
      // Autoplay blockiert: der Aufrufer bietet dann einen Play-Button an.
      () => resolve(false),
    );
  });

  let stopped = false;
  return {
    started,
    ended,
    stop: () => {
      if (stopped) return;
      stopped = true;
      fallback?.stop();
      // Kurz ausblenden statt hart abschneiden.
      const step = audio.volume / 8;
      const fade = window.setInterval(() => {
        audio.volume = Math.max(0, audio.volume - step);
        if (audio.volume <= 0.001) {
          window.clearInterval(fade);
          audio.pause();
          audio.src = '';
        }
      }, 40);
      resolveEnded();
    },
  };
}

function scheduleVoice(
  context: AudioContext,
  destination: AudioNode,
  notes: Note[],
  startAt: number,
  config: { type: OscillatorType; gain: number; detune?: number },
): void {
  let time = startAt;
  for (const [name, beats] of notes) {
    const frequency = NOTE_FREQUENCIES[name];
    const duration = beats * BEAT_SECONDS;
    if (frequency) {
      const osc = context.createOscillator();
      const gain = context.createGain();
      osc.type = config.type;
      osc.frequency.value = frequency;
      if (config.detune) osc.detune.value = config.detune;

      const sustain = Math.max(duration - 0.06, 0.08);
      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.exponentialRampToValueAtTime(config.gain, time + 0.02);
      gain.gain.setValueAtTime(config.gain, time + sustain * 0.7);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + sustain);

      osc.connect(gain).connect(destination);
      osc.start(time);
      osc.stop(time + duration + 0.05);
    }
    time += duration;
  }
}

/** Notfall-Variante ohne Audiodatei. */
function playSynthFallback(volume = 0.28): OdePlayback {
  const context = getContext();
  const totalBeats = MELODY.reduce((sum, [, beats]) => sum + beats, 0);
  const durationMs = totalBeats * BEAT_SECONDS * 1000 + 400;
  if (!context) {
    return { stop: () => {}, started: Promise.resolve(false), ended: Promise.resolve() };
  }

  if (context.state === 'suspended') void context.resume();

  const master = context.createGain();
  master.gain.value = volume;
  master.connect(context.destination);

  const start = context.currentTime + 0.08;
  scheduleVoice(context, master, MELODY, start, { type: 'triangle', gain: 0.9 });
  scheduleVoice(context, master, MELODY, start, { type: 'square', gain: 0.18, detune: 6 });
  scheduleVoice(context, master, BASS, start, { type: 'sine', gain: 0.5, detune: -1200 });

  let stopped = false;
  const ended = new Promise<void>((resolve) => setTimeout(resolve, durationMs));
  return {
    started: Promise.resolve(context.state === 'running'),
    ended,
    stop: () => {
      if (stopped) return;
      stopped = true;
      const now = context.currentTime;
      master.gain.cancelScheduledValues(now);
      master.gain.setValueAtTime(master.gain.value, now);
      master.gain.exponentialRampToValueAtTime(0.0001, now + 0.25);
      setTimeout(() => master.disconnect(), 400);
    },
  };
}

/** Kurzer Impact-Sound fuer die Level-Explosion. */
export function playExplosion(volume = 0.35): void {
  const context = getContext();
  if (!context) return;
  if (context.state === 'suspended') void context.resume();

  const now = context.currentTime;
  const length = Math.floor(context.sampleRate * 0.9);
  const buffer = context.createBuffer(1, length, context.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) {
    data[i] = (Math.random() * 2 - 1) * (1 - i / length) ** 2.5;
  }

  const source = context.createBufferSource();
  source.buffer = buffer;

  const filter = context.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(2200, now);
  filter.frequency.exponentialRampToValueAtTime(180, now + 0.8);

  const gain = context.createGain();
  gain.gain.setValueAtTime(volume, now);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.9);

  source.connect(filter).connect(gain).connect(context.destination);
  source.start(now);
  source.stop(now + 0.95);
}
