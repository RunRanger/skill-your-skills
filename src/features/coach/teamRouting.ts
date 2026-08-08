import { useParams } from 'react-router-dom';

/**
 * Athleten ohne Teamzuordnung (z. B. aus der Zeit vor den Teams) bekommen einen
 * eigenen Bereich, damit sie nicht unsichtbar werden.
 */
export const NO_TEAM_SEGMENT = 'ohne-team';

export const teamIdFromSegment = (segment: string): string =>
  segment === NO_TEAM_SEGMENT ? '' : segment;

export const segmentForTeam = (teamId: string): string => teamId || NO_TEAM_SEGMENT;

export const coachPath = (teamId: string, sub = ''): string =>
  `/coach/${segmentForTeam(teamId)}${sub}`;

export interface TeamRoute {
  segment: string;
  teamId: string;
  /** Basispfad des Team-Bereichs, z. B. "/coach/64ab…". */
  base: string;
}

export function useTeamRoute(): TeamRoute {
  const { teamId: segment = NO_TEAM_SEGMENT } = useParams();
  return { segment, teamId: teamIdFromSegment(segment), base: `/coach/${segment}` };
}
