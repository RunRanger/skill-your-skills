import type { Team } from './types';

/**
 * Alles, was sich mit Levels freischalten laesst — Avatarteile wie Banner.
 * Der Katalog steht im Code, die noetigen Level kann der Coach je Team
 * ueberschreiben (`Team.unlocks`). So bleibt in der Datenbank nur, was
 * tatsaechlich vom Standard abweicht.
 */
export interface Unlockable {
  id: string;
  label: string;
  /** Standard-Level aus dem Katalog. */
  level: number;
}

/** Coach-Einstellung schlaegt den Katalogwert. */
export function requiredLevel(item: Unlockable, team: Team | null): number {
  const override = team?.unlocks?.[item.id];
  return typeof override === 'number' && Number.isFinite(override) ? override : item.level;
}

export function isUnlocked(item: Unlockable, level: number, team: Team | null): boolean {
  return level >= requiredLevel(item, team);
}

export function unlockedOf<T extends Unlockable>(
  items: readonly T[],
  level: number,
  team: Team | null,
): T[] {
  return items.filter((item) => isUnlocked(item, level, team));
}

/**
 * Teile, die genau mit diesem Level dazugekommen sind — Grundlage fuer den
 * Hinweis "Neu freigeschaltet" nach einem Level-Up.
 */
export function newlyUnlocked<T extends Unlockable>(
  items: readonly T[],
  level: number,
  team: Team | null,
): T[] {
  return items.filter((item) => requiredLevel(item, team) === level);
}

export interface Banner extends Unlockable {
  /** CSS-Hintergrund der Kopfzeile. */
  background: string;
  /** Groesse noetig, damit sich ein Verlauf ueberhaupt verschieben kann. */
  backgroundSize?: string;
  /** CSS-Animation des Hintergrunds. Keyframes stehen in `index.css`. */
  backgroundAnimation?: string;
  /** Optionale Deko-Ebene darueber, z. B. Sterne oder Glanz. */
  overlay?: string;
  overlaySize?: string;
  overlayAnimation?: string;
  /**
   * Dritte Ebene ganz oben. Erst damit lassen sich mehrere Bewegungen
   * stapeln — etwa driftender Verlauf, ziehende Sterne und ein Glanz, der
   * unabhaengig davon darueber laeuft.
   */
  accent?: string;
  accentSize?: string;
  accentAnimation?: string;
  /** Auf die gesamte Flaeche gelegt, z. B. `banner-hue 12s linear infinite`. */
  filterAnimation?: string;
}

/**
 * Rund alle ein bis drei Level kommt ein Banner dazu, spaeter werden die
 * Abstaende groesser — sonst ist nach kurzer Zeit nichts mehr zu holen.
 * Ab Level 2 laeuft ueberall Bewegung: der Verlauf wandert, die Deko-Ebene
 * zieht darueber, der Akzent blitzt unabhaengig davon auf.
 */
export const BANNERS: readonly Banner[] = [
  {
    id: 'banner-start',
    label: 'Startblock',
    level: 1,
    background: 'linear-gradient(120deg, #1e293b, #0f172a 60%, #1e293b)',
    backgroundSize: '200% 200%',
    backgroundAnimation: 'banner-drift 22s ease-in-out infinite',
    overlay:
      'repeating-linear-gradient(115deg, rgba(148,163,184,0.14) 0 2px, transparent 2px 22px)',
  },
  {
    id: 'banner-sunrise',
    label: 'Sonnenaufgang',
    level: 2,
    background: 'linear-gradient(120deg, #f97316, #db2777 55%, #1e1b4b)',
    backgroundSize: '240% 240%',
    backgroundAnimation: 'banner-drift 12s ease-in-out infinite',
    overlay: 'radial-gradient(200px 120px at 50% 130%, rgba(253,224,71,0.85), transparent 70%)',
    overlayAnimation: 'banner-pulse 4s ease-in-out infinite',
    accent:
      'repeating-linear-gradient(0deg, rgba(255,255,255,0.16) 0 1px, transparent 1px 14px)',
    accentSize: '100% 56px',
    accentAnimation: 'banner-rise 7s linear infinite',
  },
  {
    id: 'banner-ocean',
    label: 'Ozean',
    level: 4,
    background: 'linear-gradient(120deg, #22d3ee, #0369a1 50%, #0c1a3a)',
    backgroundSize: '260% 260%',
    backgroundAnimation: 'banner-drift 9s ease-in-out infinite',
    overlay:
      'radial-gradient(160px 70px at 20% 120%, rgba(255,255,255,0.4), transparent 70%),' +
      'radial-gradient(160px 70px at 70% 130%, rgba(255,255,255,0.35), transparent 70%)',
    overlaySize: '200% 200%',
    overlayAnimation: 'banner-drift 6s ease-in-out infinite reverse',
    accent: 'linear-gradient(100deg, transparent 42%, rgba(224,242,254,0.5) 50%, transparent 58%)',
    accentSize: '250% 100%',
    accentAnimation: 'banner-shine 5s linear infinite',
  },
  {
    id: 'banner-forest',
    label: 'Waldlauf',
    level: 6,
    background: 'linear-gradient(120deg, #4ade80, #15803d 45%, #052e2b)',
    backgroundSize: '220% 220%',
    backgroundAnimation: 'banner-drift 13s ease-in-out infinite',
    overlay:
      'repeating-linear-gradient(75deg, rgba(6,78,59,0.5) 0 8px, transparent 8px 30px)',
    overlaySize: '200% 100%',
    overlayAnimation: 'banner-slide 9s linear infinite',
    accent: 'radial-gradient(3px 3px at 30% 40%, rgba(253,224,71,0.9), transparent),' +
      'radial-gradient(2px 2px at 62% 70%, rgba(253,224,71,0.8), transparent),' +
      'radial-gradient(2.5px 2.5px at 84% 30%, rgba(253,224,71,0.85), transparent)',
    accentAnimation: 'banner-twinkle 3.4s ease-in-out infinite',
  },
  {
    id: 'banner-dusk',
    label: 'Abendrot',
    level: 8,
    background: 'linear-gradient(120deg, #7c3aed, #db2777 45%, #f59e0b)',
    backgroundSize: '260% 260%',
    backgroundAnimation: 'banner-drift 8s ease-in-out infinite',
    overlay:
      'repeating-linear-gradient(90deg, rgba(255,255,255,0.12) 0 3px, transparent 3px 34px)',
    overlaySize: '200% 100%',
    overlayAnimation: 'banner-slide 6s linear infinite',
    filterAnimation: 'banner-hue 18s linear infinite',
  },
  {
    id: 'banner-neon',
    label: 'Neon-Gitter',
    level: 10,
    background: 'linear-gradient(120deg, #d946ef, #06b6d4)',
    backgroundSize: '220% 220%',
    backgroundAnimation: 'banner-drift 6s linear infinite',
    overlay:
      'repeating-linear-gradient(90deg, rgba(255,255,255,0.2) 0 1px, transparent 1px 22px),' +
      'repeating-linear-gradient(0deg, rgba(255,255,255,0.2) 0 1px, transparent 1px 22px)',
    overlaySize: '22px 22px',
    overlayAnimation: 'banner-rise 3.2s linear infinite',
    accent: 'linear-gradient(105deg, transparent 40%, rgba(255,255,255,0.55) 50%, transparent 60%)',
    accentSize: '250% 100%',
    accentAnimation: 'banner-shine 2.8s linear infinite',
  },
  {
    id: 'banner-fire',
    label: 'Feuerprobe',
    level: 13,
    background: 'linear-gradient(0deg, #facc15, #dc2626 55%, #450a0a)',
    backgroundSize: '100% 260%',
    backgroundAnimation: 'banner-drift 4.5s ease-in-out infinite',
    overlay:
      'radial-gradient(180px 90px at 20% 120%, rgba(253,224,71,0.9), transparent 70%),' +
      'radial-gradient(160px 80px at 72% 125%, rgba(251,146,60,0.9), transparent 70%)',
    overlayAnimation: 'banner-pulse 1.8s ease-in-out infinite',
    accent:
      'radial-gradient(3px 3px at 18% 70%, rgba(254,240,138,0.95), transparent),' +
      'radial-gradient(2px 2px at 44% 40%, rgba(254,240,138,0.9), transparent),' +
      'radial-gradient(2.5px 2.5px at 76% 60%, rgba(254,240,138,0.9), transparent)',
    accentSize: '100% 140px',
    accentAnimation: 'banner-rise 2.6s linear infinite',
  },
  {
    id: 'banner-storm',
    label: 'Gewitter',
    level: 15,
    background: 'linear-gradient(120deg, #0f172a, #334155 50%, #1e293b)',
    backgroundSize: '220% 220%',
    backgroundAnimation: 'banner-drift 15s ease-in-out infinite',
    overlay:
      'linear-gradient(100deg, transparent 40%, rgba(191,219,254,0.85) 48%, transparent 56%)',
    overlaySize: '250% 100%',
    overlayAnimation: 'banner-shine 4.5s steps(1, end) infinite',
    accent:
      'radial-gradient(420px 220px at 30% -40%, rgba(226,232,240,0.9), transparent 70%)',
    accentAnimation: 'banner-flicker 3.6s linear infinite',
  },
  {
    id: 'banner-aurora',
    label: 'Polarlicht',
    level: 17,
    background: 'linear-gradient(120deg, #042f2e, #0f766e 40%, #4338ca)',
    backgroundSize: '300% 300%',
    backgroundAnimation: 'banner-drift 11s ease-in-out infinite',
    overlay:
      'radial-gradient(260px 130px at 25% -25%, rgba(45,212,191,0.75), transparent 70%),' +
      'radial-gradient(240px 120px at 72% -15%, rgba(167,139,250,0.7), transparent 70%)',
    overlaySize: '220% 220%',
    overlayAnimation: 'banner-drift 7s ease-in-out infinite reverse',
    accent:
      'radial-gradient(2px 2px at 14% 60%, #fff, transparent),' +
      'radial-gradient(1.5px 1.5px at 38% 30%, #fff, transparent),' +
      'radial-gradient(2px 2px at 66% 70%, #fff, transparent),' +
      'radial-gradient(1.5px 1.5px at 88% 40%, #fff, transparent)',
    accentAnimation: 'banner-twinkle 2.8s ease-in-out infinite',
  },
  {
    id: 'banner-matrix',
    label: 'Datenstrom',
    level: 19,
    background: 'linear-gradient(180deg, #022c22, #011a14)',
    overlay:
      'repeating-linear-gradient(0deg, rgba(34,197,94,0.6) 0 2px, transparent 2px 11px)',
    overlaySize: '100% 55px',
    overlayAnimation: 'banner-rise 1.8s linear infinite',
    accent:
      'repeating-linear-gradient(90deg, rgba(134,239,172,0.35) 0 1px, transparent 1px 16px)',
    accentSize: '100% 100%',
    accentAnimation: 'banner-pulse 2.4s ease-in-out infinite',
  },
  {
    id: 'banner-galaxy',
    label: 'Galaxie',
    level: 21,
    background: 'linear-gradient(120deg, #1e1b4b, #6d28d9 50%, #0b1020)',
    backgroundSize: '260% 260%',
    backgroundAnimation: 'banner-drift 16s ease-in-out infinite',
    overlay:
      'radial-gradient(2px 2px at 12% 30%, #fff, transparent),' +
      'radial-gradient(2px 2px at 32% 65%, #fff, transparent),' +
      'radial-gradient(1.5px 1.5px at 55% 25%, #fff, transparent),' +
      'radial-gradient(2px 2px at 72% 60%, #fff, transparent),' +
      'radial-gradient(1.5px 1.5px at 88% 35%, #fff, transparent),' +
      'radial-gradient(2px 2px at 46% 82%, #fff, transparent)',
    overlayAnimation: 'banner-twinkle 3.2s ease-in-out infinite',
    accent:
      'repeating-linear-gradient(115deg, rgba(196,181,253,0.25) 0 1px, transparent 1px 40px)',
    accentSize: '200% 100%',
    accentAnimation: 'banner-slide 12s linear infinite',
  },
  {
    id: 'banner-lava',
    label: 'Lavastrom',
    level: 23,
    background: 'linear-gradient(180deg, #1c0a05, #7f1d1d 55%, #f97316)',
    backgroundSize: '100% 280%',
    backgroundAnimation: 'banner-drift 5s ease-in-out infinite',
    overlay:
      'radial-gradient(180px 80px at 30% 125%, rgba(253,224,71,0.9), transparent 70%),' +
      'radial-gradient(150px 70px at 75% 130%, rgba(248,113,113,0.9), transparent 70%)',
    overlayAnimation: 'banner-pulse 1.5s ease-in-out infinite',
    accent: 'radial-gradient(circle at 50% 120%, rgba(255,255,255,0.35), transparent 60%)',
    accentAnimation: 'banner-zoom 3.2s ease-in-out infinite',
  },
  {
    id: 'banner-champion',
    label: 'Champion',
    level: 25,
    background: 'linear-gradient(120deg, #78350f, #fbbf24 45%, #b45309)',
    backgroundSize: '240% 240%',
    backgroundAnimation: 'banner-drift 7s ease-in-out infinite',
    overlay:
      'repeating-linear-gradient(60deg, rgba(255,255,255,0.16) 0 4px, transparent 4px 26px)',
    overlaySize: '200% 100%',
    overlayAnimation: 'banner-slide 8s linear infinite',
    accent: 'linear-gradient(105deg, transparent 35%, rgba(255,255,255,0.7) 48%, transparent 62%)',
    accentSize: '250% 100%',
    accentAnimation: 'banner-shine 2.6s linear infinite',
  },
  {
    id: 'banner-eclipse',
    label: 'Sonnenfinsternis',
    level: 27,
    background:
      'radial-gradient(circle at 50% 45%, #0b1020 20%, #f97316 27%, #7c2d12 52%, #020617 100%)',
    backgroundAnimation: 'banner-zoom 6s ease-in-out infinite',
    overlay:
      'conic-gradient(from 0deg at 50% 45%, transparent 0deg, rgba(251,146,60,0.5) 12deg, transparent 24deg,' +
      'transparent 84deg, rgba(253,186,116,0.4) 94deg, transparent 104deg,' +
      'transparent 176deg, rgba(251,146,60,0.5) 188deg, transparent 200deg,' +
      'transparent 268deg, rgba(253,186,116,0.4) 278deg, transparent 288deg)',
    overlayAnimation: 'banner-spin-cover 18s linear infinite',
    accent:
      'radial-gradient(2px 2px at 18% 22%, #fff, transparent),' +
      'radial-gradient(1.5px 1.5px at 74% 18%, #fff, transparent),' +
      'radial-gradient(2px 2px at 88% 68%, #fff, transparent)',
    accentAnimation: 'banner-twinkle 2.6s ease-in-out infinite',
  },
  {
    id: 'banner-legend',
    label: 'Legende',
    level: 30,
    background:
      'conic-gradient(from 0deg, #f43f5e, #f59e0b, #22c55e, #06b6d4, #8b5cf6, #f43f5e)',
    backgroundAnimation: 'banner-spin-cover 14s linear infinite',
    overlay: 'radial-gradient(circle at 50% 50%, rgba(11,15,26,0.88) 28%, transparent 72%)',
    overlayAnimation: 'banner-pulse 3.4s ease-in-out infinite',
    accent: 'linear-gradient(105deg, transparent 38%, rgba(255,255,255,0.6) 50%, transparent 62%)',
    accentSize: '250% 100%',
    accentAnimation: 'banner-shine 2.2s linear infinite',
    filterAnimation: 'banner-hue 10s linear infinite',
  },
];

export const DEFAULT_LEADERBOARD_SIZE = 5;
export const MIN_LEADERBOARD_SIZE = 3;
export const MAX_LEADERBOARD_SIZE = 20;

export function leaderboardSize(team: Team | null): number {
  const size = team?.leaderboardSize;
  if (typeof size !== 'number' || !Number.isFinite(size)) return DEFAULT_LEADERBOARD_SIZE;
  return Math.min(MAX_LEADERBOARD_SIZE, Math.max(MIN_LEADERBOARD_SIZE, Math.round(size)));
}

/** Das hoechste freigeschaltete Banner — greift, solange nichts gewaehlt ist. */
export function autoBanner(level: number, team: Team | null): Banner {
  const unlocked = unlockedOf(BANNERS, level, team);
  if (!unlocked.length) return BANNERS[0];
  return unlocked.reduce((best, b) =>
    requiredLevel(b, team) >= requiredLevel(best, team) ? b : best,
  );
}

/**
 * Leeres `bannerId` heisst "automatisch": das Banner waechst dann mit dem
 * Level mit. Waehlt der Athlet bewusst eins, bleibt es — solange es noch
 * freigeschaltet ist, sonst faellt er auf die Automatik zurueck.
 */
export function resolveBanner(bannerId: string, level: number, team: Team | null): Banner {
  if (!bannerId) return autoBanner(level, team);
  const chosen = BANNERS.find((b) => b.id === bannerId);
  if (chosen && isUnlocked(chosen, level, team)) return chosen;
  return autoBanner(level, team);
}
