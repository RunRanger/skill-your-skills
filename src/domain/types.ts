export interface XY {
  x: number;
  y: number;
}

export interface SkillNode {
  id: string;
  title: string;
  /** Kurze Beschreibung, was der Skill ist. */
  description: string;
  /** Woran der Coach erkennt, dass der Skill sitzt. */
  criteria: string;
  emoji: string;
  xp: number;
  position: XY;
}

export interface SkillEdge {
  id: string;
  source: string;
  target: string;
}

export interface SkillGraph {
  nodes: SkillNode[];
  edges: SkillEdge[];
}

/**
 * Teams werden manuell in Appwrite angelegt — die App liest sie nur.
 * Deshalb gibt es dafuer bewusst kein CRUD im Coach-Bereich.
 */
export interface Team {
  id: string;
  name: string;
  description: string;
  emoji: string;
  accentColor: string;
  updatedAt: string;
}

export interface SkillTemplate {
  id: string;
  name: string;
  description: string;
  graph: SkillGraph;
  updatedAt: string;
}

export interface Athlete {
  id: string;
  name: string;
  /** Leer = noch keinem Team zugeordnet. */
  teamId: string;
  /** Geheimer URL-Teil: /a/:token — ersetzt den Login. */
  token: string;
  accentColor: string;
  emoji: string;
  graph: SkillGraph;
  /** nodeId -> ISO-Zeitpunkt der Bestaetigung. */
  completed: Record<string, string>;
  updatedAt: string;
}

export type RequestStatus = 'pending' | 'approved' | 'rejected';

export interface SkillRequest {
  id: string;
  athleteId: string;
  athleteName: string;
  nodeId: string;
  nodeTitle: string;
  message: string;
  coachNote: string;
  status: RequestStatus;
  createdAt: string;
  resolvedAt: string | null;
}

/** Zustand eines Skills fuer einen konkreten Athleten. */
export type SkillState = 'locked' | 'available' | 'requested' | 'done';

export interface AthleteProgress {
  level: number;
  xp: number;
  xpForNextLevel: number;
  doneCount: number;
  totalCount: number;
  states: Record<string, SkillState>;
}

export type NewTemplate = Omit<SkillTemplate, 'id' | 'updatedAt'>;
export type NewAthlete = Omit<Athlete, 'id' | 'updatedAt' | 'token'> & { token?: string };
export type NewRequest = Pick<
  SkillRequest,
  'athleteId' | 'athleteName' | 'nodeId' | 'nodeTitle' | 'message'
>;
