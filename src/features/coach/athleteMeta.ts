import type { Athlete } from '../../domain/types';

export const ACCENT_COLORS = ['#7c4dff', '#38bdf8', '#34d399', '#fbbf24', '#f472b6', '#f87171'];
export const ATHLETE_EMOJIS = ['🏅', '🤸', '🏃', '🧗', '🥋', '⚽', '🏀', '🦸'];

/** Der Link, den der Athlet bekommt — der Token ersetzt den Login. */
export function athleteLink(athlete: Athlete): string {
  return `${window.location.origin}/a/${athlete.token}`;
}
