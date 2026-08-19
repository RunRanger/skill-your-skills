import { useOutletContext, useParams } from 'react-router-dom';
import type { Team } from '../../domain/types';

/**
 * Athleten ohne Teamzuordnung bekommen einen eigenen Bereich, damit sie nicht
 * unsichtbar werden. Als einziger Coach-Pfad hat er keinen Token — er ist nur
 * aus dem Admin-Bereich heraus verlinkt.
 */
export const NO_TEAM_SEGMENT = 'ohne-team';

/** Der Link, den ein Coach bekommt — der Token ersetzt den Login. */
export function coachLink(team: Team): string {
  return `${window.location.origin}/coach/${team.token}`;
}

export interface TeamRoute {
  /** Token aus der URL, oder NO_TEAM_SEGMENT fuer den Sammelbereich. */
  segment: string;
  /** Basispfad des Bereichs, z. B. "/coach/4bqw67wg3gvk". */
  base: string;
}

/** Liest nur die URL — das Team dahinter loest <CoachLayout> auf. */
export function useTeamRoute(): TeamRoute {
  const { token = NO_TEAM_SEGMENT } = useParams();
  return { segment: token, base: `/coach/${token}` };
}

export interface TeamContext {
  /** Leer = Sammelbereich "Ohne Team". */
  teamId: string;
  team: Team | null;
  base: string;
}

/**
 * Das aufgeloeste Team des aktuellen Bereichs. Kommt von <CoachLayout>, weil
 * der Weg vom Token zur teamId eine Abfrage ist — die soll nicht jede
 * Unterseite einzeln machen.
 */
export function useTeamContext(): TeamContext {
  return useOutletContext<TeamContext>();
}
