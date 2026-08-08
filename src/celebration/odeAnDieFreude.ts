import odeUrl from '../assets/OdeAnDieFreude.mp3';

/**
 * Fanfare zur Skill-Bestaetigung: die Aufnahme aus `src/assets`.
 */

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
  if (typeof Audio === 'undefined') {
    return { stop: () => {}, started: Promise.resolve(false), ended: Promise.resolve() };
  }

  const audio = new Audio(odeUrl);
  audio.volume = volume;
  audio.preload = 'auto';

  let resolveEnded: () => void = () => {};
  const ended = new Promise<void>((resolve) => {
    resolveEnded = resolve;
  });
  audio.addEventListener('ended', () => resolveEnded());
  audio.addEventListener('error', () => resolveEnded());

  const started = new Promise<boolean>((resolve) => {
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
