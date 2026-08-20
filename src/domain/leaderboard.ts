import { computeProgress } from './graph';
import type { Athlete } from './types';

export interface RankedAthlete {
  athlete: Athlete;
  /** 1-basiert. Gleichstand bekommt denselben Platz. */
  rank: number;
  level: number;
  xp: number;
  doneCount: number;
  totalCount: number;
}

/**
 * Sortiert nach XP, nicht nach Anzahl Skills: so zaehlt ein schwerer Skill
 * mehr als drei leichte. Bei Gleichstand entscheidet die Anzahl bestaetigter
 * Skills, danach der Name — damit die Reihenfolge stabil bleibt und nicht bei
 * jedem Laden springt.
 */
export function rankAthletes(athletes: Athlete[]): RankedAthlete[] {
  const scored = athletes.map((athlete) => {
    const progress = computeProgress(athlete);
    return {
      athlete,
      rank: 0,
      level: progress.level,
      xp: progress.xp,
      doneCount: progress.doneCount,
      totalCount: progress.totalCount,
    };
  });

  scored.sort(
    (a, b) =>
      b.xp - a.xp ||
      b.doneCount - a.doneCount ||
      a.athlete.name.localeCompare(b.athlete.name, 'de'),
  );

  // Gleichstand teilt sich den Platz: zwei Erste, dann Platz 3.
  let lastRank = 0;
  scored.forEach((entry, index) => {
    const previous = scored[index - 1];
    const tied = previous && previous.xp === entry.xp && previous.doneCount === entry.doneCount;
    lastRank = tied ? lastRank : index + 1;
    entry.rank = lastRank;
  });

  return scored;
}
