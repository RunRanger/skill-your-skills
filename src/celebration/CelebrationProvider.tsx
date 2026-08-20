import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { CelebrationCanvas, type CelebrationCanvasHandle } from './CelebrationCanvas';
import { LevelUpOverlay, type OverlayPhase } from './LevelUpOverlay';
import { CelebrationContext, type CelebrateOptions } from './celebrationContext';
import { playExplosion, playOdeAnDieFreude, primeAudio, type OdePlayback } from './odeAnDieFreude';

const REVEAL_MS = 2200;
const FLY_MS = 750;
/** Obergrenze, falls das Musikstueck mal ausgetauscht wird und laenger laeuft. */
const MAX_SHOW_MS = 25_000;

interface ActiveCelebration extends CelebrateOptions {
  phase: OverlayPhase;
}

export function CelebrationProvider({ children }: { children: ReactNode }) {
  const [active, setActive] = useState<ActiveCelebration | null>(null);
  const [confetti, setConfetti] = useState(false);
  const [frozenLevel, setFrozenLevel] = useState<number | null>(null);
  const [badgeExploding, setBadgeExploding] = useState(false);
  const [flyTo, setFlyTo] = useState<{ dx: number; dy: number } | null>(null);
  const [audioBlocked, setAudioBlocked] = useState(false);

  const canvasRef = useRef<CelebrationCanvasHandle | null>(null);
  const badgeRef = useRef<HTMLElement | null>(null);
  const contentRef = useRef<HTMLDivElement | null>(null);
  const timers = useRef<number[]>([]);
  const playbackRef = useRef<OdePlayback | null>(null);
  const showIdRef = useRef(0);

  const clearTimers = () => {
    timers.current.forEach((id) => window.clearTimeout(id));
    timers.current = [];
  };
  const later = (fn: () => void, ms: number) => {
    timers.current.push(window.setTimeout(fn, ms));
  };

  // Audio-Freigabe des Browsers bei der ersten Interaktion einsammeln.
  useEffect(() => {
    const unlock = () => primeAudio();
    window.addEventListener('pointerdown', unlock, { once: true });
    window.addEventListener('keydown', unlock, { once: true });
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, []);

  useEffect(() => () => clearTimers(), []);

  const registerBadge = useCallback((element: HTMLElement | null) => {
    badgeRef.current = element;
  }, []);

  /** Eroeffnungssalve quer ueber den Bildschirm. */
  const openingVolley = useCallback(() => {
    const spots: [number, number][] = [
      [0.22, 0.3],
      [0.78, 0.24],
      [0.5, 0.16],
    ];
    spots.forEach(([fx, fy], index) => {
      later(
        () =>
          canvasRef.current?.burst(window.innerWidth * fx, window.innerHeight * fy, {
            power: 9 + index * 1.5,
            count: 170,
            rainbow: index === 2,
          }),
        index * 260,
      );
    });
  }, []);

  const startMusic = useCallback(() => {
    playbackRef.current?.stop();
    const playback = playOdeAnDieFreude();
    playbackRef.current = playback;

    const showId = showIdRef.current;
    void playback.started.then((started) => setAudioBlocked(!started));
    // Konfetti und Raketen laufen, solange die Musik spielt.
    void playback.ended.then(() => {
      if (showIdRef.current === showId) setConfetti(false);
    });
    return playback;
  }, []);

  const celebrate = useCallback(
    ({ skillTitle, fromLevel, newLevel, xpGained }: CelebrateOptions) => {
      clearTimers();
      showIdRef.current += 1;
      // Seit die Level aus den XP kommen, ist ein Sprung nicht mehr zwingend
      // genau eins — und ein kleiner Skill bringt womoeglich keinen.
      const levelUp = newLevel > fromLevel;

      setFrozenLevel(fromLevel);
      setFlyTo(null);
      setBadgeExploding(false);
      setConfetti(true);
      setActive({ skillTitle, fromLevel, newLevel, xpGained, phase: 'reveal' });
      startMusic();
      openingVolley();

      later(() => {
        // Zielpunkt bestimmen: Mitte des Level-Badges im Header.
        const badge = badgeRef.current?.getBoundingClientRect();
        const content = contentRef.current?.getBoundingClientRect();
        if (badge && content) {
          setFlyTo({
            dx: badge.left + badge.width / 2 - (content.left + content.width / 2),
            dy: badge.top + badge.height / 2 - (content.top + content.height / 2),
          });
        }
        setActive((prev) => (prev ? { ...prev, phase: 'fly' } : prev));
      }, REVEAL_MS);

      later(() => {
        // Einschlag: altes Level wird weggesprengt, neues erscheint.
        const badge = badgeRef.current?.getBoundingClientRect();
        if (badge) {
          const bx = badge.left + badge.width / 2;
          const by = badge.top + badge.height / 2;
          canvasRef.current?.burst(bx, by, { count: 200, power: 12, rainbow: true });
          later(() => canvasRef.current?.burst(bx - 70, by + 30, { count: 120, power: 7, type: 'ring' }), 130);
          later(() => canvasRef.current?.burst(bx + 80, by + 20, { count: 120, power: 7, type: 'crackle' }), 260);
          later(() => canvasRef.current?.burst(bx, by + 60, { count: 100, power: 8, type: 'willow' }), 420);
        }
        playExplosion();
        // Ohne Levelaufstieg gibt es nichts wegzusprengen.
        setBadgeExploding(levelUp);
        setFrozenLevel(null);
        setActive(null);
      }, REVEAL_MS + FLY_MS);

      later(() => setBadgeExploding(false), REVEAL_MS + FLY_MS + 900);
      // Notbremse, falls das 'ended'-Event der Musik ausbleibt.
      later(() => setConfetti(false), MAX_SHOW_MS);
    },
    [openingVolley, startMusic],
  );

  const value = useMemo(
    () => ({ celebrate, frozenLevel, badgeExploding, registerBadge }),
    [celebrate, frozenLevel, badgeExploding, registerBadge],
  );

  return (
    <CelebrationContext.Provider value={value}>
      {children}
      <CelebrationCanvas ref={canvasRef} running={confetti} />
      {active && (
        <LevelUpOverlay
          phase={active.phase}
          skillTitle={active.skillTitle}
          fromLevel={active.fromLevel}
          newLevel={active.newLevel}
          xpGained={active.xpGained}
          flyTo={flyTo}
          contentRef={contentRef}
          audioBlocked={audioBlocked}
          onEnableAudio={() => {
            primeAudio();
            startMusic();
            setAudioBlocked(false);
          }}
        />
      )}
    </CelebrationContext.Provider>
  );
}
