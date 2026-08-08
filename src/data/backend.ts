import type {
  Athlete,
  NewAthlete,
  NewRequest,
  NewTemplate,
  SkillRequest,
  SkillTemplate,
  Team,
} from '../domain/types';

export type ChangeTopic = 'teams' | 'templates' | 'athletes' | 'requests';

export interface Backend {
  readonly kind: 'appwrite' | 'local';
  /** Legt Seed-Daten an, wenn noch nichts existiert. */
  init(): Promise<void>;

  /** Teams werden ausserhalb der App gepflegt, deshalb nur lesend. */
  listTeams(): Promise<Team[]>;
  getTeam(id: string): Promise<Team | null>;

  listTemplates(): Promise<SkillTemplate[]>;
  getTemplate(id: string): Promise<SkillTemplate | null>;
  createTemplate(input: NewTemplate): Promise<SkillTemplate>;
  updateTemplate(id: string, patch: Partial<NewTemplate>): Promise<SkillTemplate>;
  deleteTemplate(id: string): Promise<void>;

  listAthletes(filter?: { teamId?: string }): Promise<Athlete[]>;
  getAthlete(id: string): Promise<Athlete | null>;
  getAthleteByToken(token: string): Promise<Athlete | null>;
  createAthlete(input: NewAthlete): Promise<Athlete>;
  updateAthlete(id: string, patch: Partial<Omit<Athlete, 'id' | 'updatedAt'>>): Promise<Athlete>;
  deleteAthlete(id: string): Promise<void>;

  /**
   * `athleteIds` filtert die Inbox auf ein Team. Bewusst ueber die Athleten und
   * nicht ueber eine teamId an der Anfrage: so bleiben Anfragen sichtbar, die
   * vor der Team-Einfuehrung entstanden sind.
   */
  listRequests(filter?: { athleteId?: string; athleteIds?: string[] }): Promise<SkillRequest[]>;
  createRequest(input: NewRequest): Promise<SkillRequest>;
  /** Bestaetigen schreibt zusaetzlich den Skill in `athlete.completed`. */
  resolveRequest(
    id: string,
    decision: 'approved' | 'rejected',
    coachNote?: string,
  ): Promise<SkillRequest>;
  withdrawRequest(id: string): Promise<void>;

  subscribe(listener: (topic: ChangeTopic) => void): () => void;
}

export function newId(): string {
  return crypto.randomUUID().replace(/-/g, '').slice(0, 20);
}

const TOKEN_ALPHABET = 'abcdefghijkmnpqrstuvwxyz23456789';

export function newToken(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(12));
  return Array.from(bytes, (b) => TOKEN_ALPHABET[b % TOKEN_ALPHABET.length]).join('');
}
