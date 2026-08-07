import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef } from 'react';

const PALETTE = [
  '#ff4d6d',
  '#ffd166',
  '#7c4dff',
  '#38bdf8',
  '#34d399',
  '#f472b6',
  '#fb923c',
  '#ffffff',
];

const WILLOW_COLOR = '#ffd28a';
const CONFETTI_COLORS = ['#7c4dff', '#38bdf8', '#34d399', '#fbbf24', '#f472b6', '#f87171', '#ffffff'];

type ShellType = 'sphere' | 'ring' | 'willow' | 'crackle';

const SHELL_TYPES: ShellType[] = ['sphere', 'ring', 'willow', 'crackle', 'sphere', 'ring'];

/**
 * Qualitaetsstufen. Handys bekommen weniger Partikel, kuerzere Schweife und
 * ein niedrigeres Pixelverhaeltnis — die Fuellrate ist dort der Flaschenhals,
 * nicht die Physik.
 */
interface Quality {
  maxDpr: number;
  particleScale: number;
  trailPoints: number;
  confettiPerFrame: number;
  rocketGap: number;
  maxParticles: number;
  glowScale: number;
}

const QUALITY: Record<'high' | 'medium' | 'low', Quality> = {
  high: {
    maxDpr: 2,
    particleScale: 1,
    trailPoints: 9,
    confettiPerFrame: 4.2,
    rocketGap: 13,
    maxParticles: 2600,
    glowScale: 4,
  },
  medium: {
    maxDpr: 1.25,
    particleScale: 0.55,
    trailPoints: 5,
    confettiPerFrame: 2.2,
    rocketGap: 20,
    maxParticles: 900,
    glowScale: 3.4,
  },
  low: {
    maxDpr: 1,
    particleScale: 0.3,
    trailPoints: 0,
    confettiPerFrame: 1.2,
    rocketGap: 30,
    maxParticles: 400,
    glowScale: 3,
  },
};

type TierName = keyof typeof QUALITY;
const TIER_ORDER: TierName[] = ['high', 'medium', 'low'];

function detectTier(): TierName {
  if (typeof window === 'undefined') return 'high';
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return 'low';

  const coarse = window.matchMedia?.('(pointer: coarse)').matches ?? false;
  const small = Math.min(window.innerWidth, window.innerHeight) < 820;
  const cores = navigator.hardwareConcurrency ?? 8;
  const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8;

  if ((coarse && small) || cores <= 4 || memory <= 4) return 'medium';
  return 'high';
}

interface Particle {
  kind: 'rocket' | 'spark' | 'confetti' | 'streamer' | 'flash';
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  gravity: number;
  drag: number;
  /** Flache Liste [x0,y0,x1,y1,…] der letzten Positionen fuer den Schweif. */
  trail?: number[];
  twinkle?: boolean;
  crackle?: boolean;
  rotation?: number;
  spin?: number;
  sway?: number;
  swaySpeed?: number;
  shell?: BurstOptions;
}

export interface BurstOptions {
  count?: number;
  power?: number;
  color?: string;
  type?: ShellType;
  /** Mehrfarbige Bombe statt einer Farbe. */
  rainbow?: boolean;
}

export interface CelebrationCanvasHandle {
  /** Feuerwerksbombe an einer Bildschirmposition (z. B. auf dem Level-Badge). */
  burst: (x: number, y: number, options?: BurstOptions) => void;
}

export interface CelebrationCanvasProps {
  /** Solange true: Konfettiregen, Luftschlangen und aufsteigende Raketen. */
  running: boolean;
}

const pick = <T,>(items: T[]): T => items[Math.floor(Math.random() * items.length)];

function withAlpha(hex: string, alpha: number): string {
  const value = hex.replace('#', '');
  const r = parseInt(value.slice(0, 2), 16);
  const g = parseInt(value.slice(2, 4), 16);
  const b = parseInt(value.slice(4, 6), 16);
  return `rgba(${r},${g},${b},${alpha})`;
}

const SPRITE_SIZE = 64;
const spriteCache = new Map<string, HTMLCanvasElement>();

/**
 * Vorgerenderter Leuchtpunkt. Ersetzt `shadowBlur`, das pro Zeichenaufruf einen
 * Weichzeichner startet und auf Mobilgeraeten die Framerate zerlegt.
 */
function glowSprite(color: string): HTMLCanvasElement {
  const cached = spriteCache.get(color);
  if (cached) return cached;

  const sprite = document.createElement('canvas');
  sprite.width = SPRITE_SIZE;
  sprite.height = SPRITE_SIZE;
  const g = sprite.getContext('2d')!;
  const half = SPRITE_SIZE / 2;
  const gradient = g.createRadialGradient(half, half, 0, half, half, half);
  gradient.addColorStop(0, 'rgba(255,255,255,1)');
  gradient.addColorStop(0.18, withAlpha(color, 0.95));
  gradient.addColorStop(0.45, withAlpha(color, 0.4));
  gradient.addColorStop(1, withAlpha(color, 0));
  g.fillStyle = gradient;
  g.fillRect(0, 0, SPRITE_SIZE, SPRITE_SIZE);

  spriteCache.set(color, sprite);
  return sprite;
}

/**
 * Vollflaechiges Canvas fuer Konfetti und Feuerwerk: Raketen steigen mit
 * Funkenschweif auf und zerplatzen in Kugel-, Ring-, Weiden- oder Knallbomben.
 *
 * Performance: keine Schatten-Filter (stattdessen vorgerenderte Sprites), alle
 * Zeichenaufrufe nach Zeichenmodus gebuendelt, Physik ueber Delta-Zeit (damit
 * die Show bei 30 fps genauso lang laeuft wie bei 120), plus ein Governor, der
 * die Qualitaetsstufe senkt, wenn die Framerate einbricht.
 */
export const CelebrationCanvas = forwardRef<CelebrationCanvasHandle, CelebrationCanvasProps>(
  function CelebrationCanvas({ running }, ref) {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const particlesRef = useRef<Particle[]>([]);
    const runningRef = useRef(running);
    const frameRef = useRef<number | null>(null);
    const nextRocketRef = useRef(6);
    const confettiCarryRef = useRef(0);
    const tierRef = useRef<TierName>('high');
    const slowFramesRef = useRef(0);
    const lastTimeRef = useRef(0);
    const dprRef = useRef(1);
    const burstRef = useRef<(x: number, y: number, options?: BurstOptions) => void>(() => {});
    const startLoopRef = useRef<() => void>(() => {});
    const applySizeRef = useRef<() => void>(() => {});

    const burst = useCallback((x: number, y: number, options?: BurstOptions) => {
      burstRef.current(x, y, options);
      startLoopRef.current();
    }, []);

    useImperativeHandle(ref, () => ({ burst }), [burst]);

    useEffect(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const context = canvas.getContext('2d', { alpha: true });
      if (!context) return;

      tierRef.current = detectTier();
      const particles = particlesRef.current;
      const quality = () => QUALITY[tierRef.current];

      const applySize = () => {
        const dpr = Math.min(window.devicePixelRatio || 1, quality().maxDpr);
        dprRef.current = dpr;
        // Zum Nachsehen auf echten Geraeten: <canvas data-quality="medium">
        canvas.dataset.quality = tierRef.current;
        canvas.width = Math.round(window.innerWidth * dpr);
        canvas.height = Math.round(window.innerHeight * dpr);
        canvas.style.width = `${window.innerWidth}px`;
        canvas.style.height = `${window.innerHeight}px`;
        context.setTransform(dpr, 0, 0, dpr, 0, 0);
      };
      applySize();
      applySizeRef.current = applySize;
      window.addEventListener('resize', applySize);

      /** Wie viele Partikel noch ins Budget passen. */
      const room = () => Math.max(0, quality().maxParticles - particles.length);

      const addSpark = (p: Omit<Particle, 'kind' | 'life' | 'trail'>) => {
        particles.push({
          ...p,
          kind: 'spark',
          life: 0,
          trail: quality().trailPoints ? [] : undefined,
        });
      };

      const explode = (x: number, y: number, options: BurstOptions = {}) => {
        const q = quality();
        const type = options.type ?? pick(SHELL_TYPES);
        const power = options.power ?? 7;
        const color = options.color ?? pick(PALETTE);
        const colorFor = () => (options.rainbow ? pick(PALETTE) : color);

        // Lichtblitz im Moment der Zuendung.
        particles.push({
          kind: 'flash',
          x,
          y,
          vx: 0,
          vy: 0,
          life: 0,
          maxLife: 16,
          size: power * 26,
          color: '#fff3c4',
          gravity: 0,
          drag: 1,
        });

        const wanted = Math.round((options.count ?? 130) * q.particleScale);
        const count = Math.min(wanted, room());
        if (count <= 0) return;

        if (type === 'ring') {
          // Planarer Ring, zufaellig gekippt — wirkt wie eine Ringbombe von der Seite.
          const tilt = Math.random() * Math.PI;
          const squash = 0.25 + Math.random() * 0.45;
          const ringCount = Math.max(12, Math.round(count * 0.75));
          for (let i = 0; i < ringCount; i += 1) {
            const angle = (Math.PI * 2 * i) / ringCount;
            const speed = power * (0.95 + Math.random() * 0.1);
            const rx = Math.cos(angle) * speed;
            const ry = Math.sin(angle) * speed * squash;
            addSpark({
              x,
              y,
              vx: rx * Math.cos(tilt) - ry * Math.sin(tilt),
              vy: rx * Math.sin(tilt) + ry * Math.cos(tilt),
              maxLife: 70 + Math.random() * 30,
              size: 1.8 + Math.random() * 1.4,
              color: colorFor(),
              gravity: 0.05,
              drag: 0.986,
              twinkle: Math.random() < 0.25,
            });
          }
          return;
        }

        if (type === 'willow') {
          // Weniger Funken, lange goldene Schweife, die langsam herabsinken.
          const willowCount = Math.max(10, Math.round(count * 0.55));
          for (let i = 0; i < willowCount; i += 1) {
            const angle = Math.random() * Math.PI * 2;
            const speed = power * (0.35 + Math.random() * 0.55);
            addSpark({
              x,
              y,
              vx: Math.cos(angle) * speed,
              vy: Math.sin(angle) * speed,
              maxLife: 130 + Math.random() * 70,
              size: 1.9 + Math.random() * 1.6,
              color: options.rainbow ? pick(PALETTE) : WILLOW_COLOR,
              gravity: 0.075,
              drag: 0.994,
              twinkle: Math.random() < 0.5,
            });
          }
          return;
        }

        const crackling = type === 'crackle';
        for (let i = 0; i < count; i += 1) {
          const angle = (Math.PI * 2 * i) / count + Math.random() * 0.3;
          const speed = power * (0.4 + Math.random() * 0.8);
          addSpark({
            x,
            y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            maxLife: 60 + Math.random() * 50,
            size: 1.7 + Math.random() * 2.2,
            color: colorFor(),
            gravity: 0.055,
            drag: 0.982,
            twinkle: Math.random() < 0.3,
            crackle: crackling && Math.random() < 0.55,
          });
        }
      };

      burstRef.current = explode;

      /** Nachzuender: kleine Funken, wenn ein Knallfunke ausbrennt. */
      const crackleAt = (p: Particle) => {
        const count = Math.min(7, room());
        for (let i = 0; i < count; i += 1) {
          const angle = Math.random() * Math.PI * 2;
          const speed = 0.7 + Math.random() * 1.6;
          particles.push({
            kind: 'spark',
            x: p.x,
            y: p.y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            life: 0,
            maxLife: 16 + Math.random() * 14,
            size: 1.2 + Math.random(),
            color: '#ffffff',
            gravity: 0.03,
            drag: 0.94,
            twinkle: true,
          });
        }
      };

      const launchRocket = (width: number, height: number) => {
        const x = width * (0.1 + Math.random() * 0.8);
        const targetY = height * (0.08 + Math.random() * 0.34);
        const gravity = 0.09;
        // Startgeschwindigkeit so, dass der Scheitel etwa auf targetY liegt.
        const vy = -Math.sqrt(2 * gravity * (height - targetY));
        particles.push({
          kind: 'rocket',
          x,
          y: height + 12,
          vx: (Math.random() - 0.5) * 1.6,
          vy,
          life: 0,
          maxLife: 400,
          size: 2.4,
          color: pick(PALETTE),
          gravity,
          drag: 1,
          trail: quality().trailPoints ? [] : undefined,
          shell: {
            power: 6.5 + Math.random() * 5,
            count: 110 + Math.floor(Math.random() * 90),
            rainbow: Math.random() < 0.25,
          },
        });
      };

      const spawnConfetti = (amount: number, width: number) => {
        const count = Math.min(amount, room());
        for (let i = 0; i < count; i += 1) {
          const streamer = Math.random() < 0.22;
          particles.push({
            kind: streamer ? 'streamer' : 'confetti',
            x: Math.random() * width,
            y: -20 - Math.random() * 120,
            vx: (Math.random() - 0.5) * 2.4,
            vy: 1.6 + Math.random() * 2.8,
            life: 0,
            maxLife: 300 + Math.random() * 200,
            size: streamer ? 12 + Math.random() * 16 : 5 + Math.random() * 8,
            color: pick(CONFETTI_COLORS),
            gravity: 0.012,
            drag: 1,
            rotation: Math.random() * Math.PI,
            spin: (Math.random() - 0.5) * 0.3,
            sway: Math.random() * Math.PI * 2,
            swaySpeed: 0.04 + Math.random() * 0.05,
          });
        }
      };

      /** Bricht die Framerate ein, faellt die Qualitaetsstufe eine Stufe tiefer. */
      const governor = (deltaMs: number) => {
        if (deltaMs > 26) slowFramesRef.current += 1;
        else if (slowFramesRef.current > 0) slowFramesRef.current -= 1;

        if (slowFramesRef.current < 24) return;
        slowFramesRef.current = 0;
        const index = TIER_ORDER.indexOf(tierRef.current);
        if (index >= TIER_ORDER.length - 1) return;
        tierRef.current = TIER_ORDER[index + 1];
        applySize();
        // Ueberzaehlige Partikel sofort abwerfen, sonst wirkt die Stufe erst spaet.
        const max = quality().maxParticles;
        if (particles.length > max) particles.splice(0, particles.length - max);
      };

      const tick = (now: number) => {
        const width = window.innerWidth;
        const height = window.innerHeight;
        const raw = lastTimeRef.current ? now - lastTimeRef.current : 16.7;
        lastTimeRef.current = now;
        governor(raw);
        // Auf 60-fps-Schritte normieren und Ausreisser (Tab-Wechsel) kappen.
        const dt = Math.min(raw / 16.667, 3);
        const q = quality();

        context.clearRect(0, 0, width, height);

        if (runningRef.current) {
          confettiCarryRef.current += q.confettiPerFrame * dt;
          const amount = Math.floor(confettiCarryRef.current);
          confettiCarryRef.current -= amount;
          if (amount) spawnConfetti(amount, width);

          nextRocketRef.current -= dt;
          if (nextRocketRef.current <= 0 && particles.length < q.maxParticles * 0.8) {
            const salvo = Math.random() < 0.3 ? 2 + Math.floor(Math.random() * 3) : 1;
            for (let i = 0; i < salvo; i += 1) launchRocket(width, height);
            nextRocketRef.current = q.rocketGap + Math.random() * q.rocketGap;
          }
        }

        // ---- Physik in einem Durchlauf ----
        for (let i = particles.length - 1; i >= 0; i -= 1) {
          const p = particles[i];
          p.life += dt;

          if (p.kind !== 'flash') {
            p.vy += p.gravity * dt;
            if (p.drag !== 1) {
              const damp = p.drag ** dt;
              p.vx *= damp;
              p.vy *= damp;
            }
            if (p.kind === 'confetti' || p.kind === 'streamer') {
              p.sway! += p.swaySpeed! * dt;
              p.x += (p.vx + Math.sin(p.sway!) * 1.5) * dt;
              p.rotation! += p.spin! * dt;
            } else {
              p.x += p.vx * dt;
            }
            p.y += p.vy * dt;

            if (p.trail) {
              p.trail.push(p.x, p.y);
              const max = q.trailPoints * 2;
              if (p.trail.length > max) p.trail.splice(0, p.trail.length - max);
            }
          }

          // Rakete zuendet im Scheitelpunkt.
          if (p.kind === 'rocket' && (p.vy >= -1.1 || p.y < 40)) {
            explode(p.x, p.y, { ...p.shell, color: p.color });
            particles.splice(i, 1);
            continue;
          }

          if (p.life >= p.maxLife || p.y > height + 80) {
            if (p.crackle && p.y <= height) crackleAt(p);
            particles.splice(i, 1);
          }
        }

        // ---- Zeichnen, nach Zeichenmodus gebuendelt ----
        // Additiv: Blitze, Schweife, Funken. Ein einziger Moduswechsel statt einem pro Partikel.
        context.globalCompositeOperation = 'lighter';
        context.lineCap = 'round';

        for (const p of particles) {
          if (p.kind !== 'flash') continue;
          const fade = 1 - p.life / p.maxLife;
          const radius = p.size * (0.35 + (p.life / p.maxLife) * 1.4);
          context.globalAlpha = 0.5 * fade;
          context.drawImage(glowSprite(p.color), p.x - radius, p.y - radius, radius * 2, radius * 2);
        }

        if (q.trailPoints) {
          for (const p of particles) {
            if (!p.trail || p.trail.length < 4) continue;
            const alpha = Math.max(0, 1 - p.life / p.maxLife);
            if (alpha <= 0.02) continue;
            context.globalAlpha = alpha * 0.4;
            context.strokeStyle = p.color;
            context.lineWidth = p.size * 0.9;
            // Ein Pfad pro Partikel statt eines Aufrufs pro Segment.
            context.beginPath();
            context.moveTo(p.trail[0], p.trail[1]);
            for (let t = 2; t < p.trail.length; t += 2) {
              context.lineTo(p.trail[t], p.trail[t + 1]);
            }
            context.stroke();
          }
        }

        for (const p of particles) {
          if (p.kind !== 'spark' && p.kind !== 'rocket') continue;
          const progress = p.life / p.maxLife;
          const flicker = p.twinkle ? 0.55 + 0.45 * Math.sin(p.life * 0.9) : 1;
          const alpha = Math.max(0, 1 - progress) * flicker;
          if (alpha <= 0.02) continue;
          const radius = p.size * q.glowScale;
          context.globalAlpha = alpha;
          context.drawImage(glowSprite(p.color), p.x - radius, p.y - radius, radius * 2, radius * 2);
        }

        // Konfetti deckend obendrauf.
        context.globalCompositeOperation = 'source-over';
        for (const p of particles) {
          if (p.kind !== 'confetti' && p.kind !== 'streamer') continue;
          const progress = p.life / p.maxLife;
          context.globalAlpha = Math.min(1, 2.6 - progress * 2.6);
          context.fillStyle = p.color;
          context.save();
          context.translate(p.x, p.y);
          context.rotate(p.rotation!);
          if (p.kind === 'streamer') context.fillRect(-1.5, -p.size / 2, 3, p.size);
          else context.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
          context.restore();
        }
        context.globalAlpha = 1;

        // Nichts mehr zu tun? Schleife anhalten, statt im Leerlauf zu rendern.
        if (!runningRef.current && particles.length === 0) {
          frameRef.current = null;
          lastTimeRef.current = 0;
          context.clearRect(0, 0, width, height);
          return;
        }
        frameRef.current = requestAnimationFrame(tick);
      };

      const startLoop = () => {
        if (frameRef.current !== null) return;
        lastTimeRef.current = 0;
        frameRef.current = requestAnimationFrame(tick);
      };
      startLoopRef.current = startLoop;
      if (runningRef.current) startLoop();

      return () => {
        window.removeEventListener('resize', applySize);
        if (frameRef.current) cancelAnimationFrame(frameRef.current);
        frameRef.current = null;
        particles.length = 0;
      };
    }, []);

    useEffect(() => {
      runningRef.current = running;
      if (running) {
        // Jede Show startet wieder auf der Stufe, die zum Geraet passt.
        tierRef.current = detectTier();
        slowFramesRef.current = 0;
        applySizeRef.current();
        startLoopRef.current();
      }
    }, [running]);

    return (
      <canvas
        ref={canvasRef}
        style={{
          position: 'fixed',
          inset: 0,
          pointerEvents: 'none',
          zIndex: 2000,
        }}
      />
    );
  },
);
