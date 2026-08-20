export interface XY {
  x: number;
  y: number;
}

/**
 * Woher ein uebernommener Skill stammt. Die Herkunft ist der Schluessel fuer
 * alles Weitere: sie verhindert doppelte Importe und sagt beim Speichern eines
 * Templates, welcher Skill beim Athleten dazu gehoert.
 */
export interface SkillOrigin {
  templateId: string;
  /** ID des Skills im Template — nicht die lokale ID beim Athleten. */
  nodeId: string;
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
  /** Gesetzt, sobald der Skill aus einem Template uebernommen wurde. */
  origin?: SkillOrigin;
  /**
   * Vom Template geloest. Passiert automatisch, sobald der Coach den Skill
   * beim Athleten inhaltlich aendert — ab dann kommen Template-Aenderungen
   * hier nicht mehr an, damit die Handarbeit nicht ueberschrieben wird.
   * Die Position zaehlt bewusst nicht dazu: der Baum darf beim Athleten
   * anders liegen, ohne die Verbindung zu kappen.
   */
  detached?: boolean;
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
 * Teams werden im Admin-Bereich (`/admin`) gepflegt — der einzige Teil der App
 * hinter einem echten Login. Der Coach-Bereich liest sie und darf nur die
 * Spielregeln aendern (`leaderboardSize`, `unlocks`), nicht Name oder Token.
 */
export interface Team {
  id: string;
  name: string;
  description: string;
  emoji: string;
  accentColor: string;
  /** Geheimer URL-Teil: /coach/:token — jedes Team hat seinen eigenen Zugang. */
  token: string;
  /** Wie viele Plaetze die Rangliste zeigt. Fehlt = Standard (5). */
  leaderboardSize?: number;
  /**
   * Abweichende Freischalt-Level je Avatarteil oder Banner: itemId -> Level.
   * Nur was der Coach geaendert hat — alles andere kommt aus dem Katalog.
   */
  unlocks?: Record<string, number>;
  updatedAt: string;
}

export interface SkillTemplate {
  id: string;
  name: string;
  description: string;
  graph: SkillGraph;
  updatedAt: string;
}

/** Gewaehlte Avatarteile, je Kategorie eine Teile-ID. */
export interface AvatarConfig {
  background: string;
  skin: string;
  face: string;
  hair: string;
  outfit: string;
  headgear: string;
  accessory: string;
}

export interface Athlete {
  id: string;
  name: string;
  /** Leer = noch keinem Team zugeordnet. */
  teamId: string;
  /** Alter Zugangsweg. Neue Links nutzen die Dokument-ID (siehe `athleteLink`). */
  token: string;
  accentColor: string;
  emoji: string;
  /** Selbst gebauter Avatar. Fehlt bei Athleten aus der Zeit davor. */
  avatar?: AvatarConfig;
  /** Gewaehltes Banner. Leer = automatisch das hoechste freigeschaltete. */
  bannerId?: string;
  graph: SkillGraph;
  /** nodeId -> ISO-Zeitpunkt der Bestaetigung. */
  completed: Record<string, string>;
  /**
   * Vom Coach empfohlene Skills: nodeId -> ISO-Zeitpunkt. Eine Empfehlung ist
   * ein Hinweis, keine Einschraenkung — der Athlet kann weiterhin jeden
   * offenen Skill angehen.
   */
  recommended?: Record<string, string>;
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
  /** XP innerhalb des aktuellen Levels, 0 bis XP_PER_LEVEL - 1. */
  xpIntoLevel: number;
  /** Wie viele XP ein Level umfasst — zusammen mit `xpIntoLevel` der Fortschritt. */
  xpForNextLevel: number;
  doneCount: number;
  totalCount: number;
  states: Record<string, SkillState>;
}

export type NewTeam = Omit<Team, 'id' | 'updatedAt' | 'token'> & { token?: string };
export type NewTemplate = Omit<SkillTemplate, 'id' | 'updatedAt'>;
export type NewAthlete = Omit<Athlete, 'id' | 'updatedAt' | 'token'> & { token?: string };
export type NewRequest = Pick<
  SkillRequest,
  'athleteId' | 'athleteName' | 'nodeId' | 'nodeTitle' | 'message'
>;
