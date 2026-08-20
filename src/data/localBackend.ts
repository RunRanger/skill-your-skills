import { DEFAULT_LEADERBOARD_SIZE } from './../domain/cosmetics';
import { seedTemplates } from '../domain/seed';
import type {
  Athlete,
  NewAthlete,
  NewRequest,
  NewTeam,
  NewTemplate,
  SkillRequest,
  SkillTemplate,
  Team,
} from '../domain/types';
import { newId, newToken, type Backend, type ChangeTopic } from './backend';

const STORAGE_KEY = 'skill-your-skills.db.v1';

interface Db {
  teams: Team[];
  templates: SkillTemplate[];
  athletes: Athlete[];
  requests: SkillRequest[];
}

const emptyDb = (): Db => ({ teams: [], templates: [], athletes: [], requests: [] });

/** Im Admin-Bereich legt der Coach die Teams selbst an — lokal brauchen wir Beispiele. */
const seedTeams: Omit<Team, 'id' | 'updatedAt' | 'token'>[] = [
  { name: 'Turnen Jugend', description: 'Trainingsgruppe Dienstag & Donnerstag', emoji: '🤸', accentColor: '#7c4dff' },
  { name: 'Calisthenics Park', description: 'Offene Gruppe, Samstag vormittags', emoji: '💪', accentColor: '#38bdf8' },
];

/**
 * Fallback-Backend ohne Server: haelt alles im localStorage und synchronisiert
 * offene Tabs ueber einen BroadcastChannel. Wird benutzt, wenn Firebase nicht
 * konfiguriert oder nicht erreichbar ist.
 */
export class LocalBackend implements Backend {
  readonly kind = 'local' as const;

  private listeners = new Set<(topic: ChangeTopic) => void>();
  private channel: BroadcastChannel | null =
    typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel(STORAGE_KEY) : null;

  constructor() {
    this.channel?.addEventListener('message', (event) => {
      const topic = (event as MessageEvent<ChangeTopic>).data;
      this.listeners.forEach((l) => l(topic));
    });
  }

  private read(): Db {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return emptyDb();
      return { ...emptyDb(), ...(JSON.parse(raw) as Db) };
    } catch {
      return emptyDb();
    }
  }

  private write(db: Db, topic: ChangeTopic) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
    this.listeners.forEach((l) => l(topic));
    this.channel?.postMessage(topic);
  }

  async init() {
    const db = this.read();
    if (db.templates.length && db.teams.length) return;
    const updatedAt = new Date().toISOString();
    if (!db.templates.length) {
      db.templates = seedTemplates.map((t) => ({ ...t, id: newId(), updatedAt }));
    }
    if (!db.teams.length) {
      db.teams = seedTeams.map((t) => ({ ...t, id: newId(), token: newToken(), updatedAt }));
    }
    this.write(db, 'templates');
  }

  async listTeams() {
    return [...this.read().teams].sort((a, b) => a.name.localeCompare(b.name));
  }

  async getTeam(id: string) {
    return this.read().teams.find((t) => t.id === id) ?? null;
  }

  async getTeamByToken(token: string) {
    if (!token) return null;
    return this.read().teams.find((t) => t.token === token) ?? null;
  }

  async createTeam(input: NewTeam) {
    const db = this.read();
    const team: Team = {
      ...input,
      token: input.token || newToken(),
      leaderboardSize: input.leaderboardSize ?? DEFAULT_LEADERBOARD_SIZE,
      unlocks: input.unlocks ?? {},
      id: newId(),
      updatedAt: new Date().toISOString(),
    };
    db.teams.push(team);
    this.write(db, 'teams');
    return team;
  }

  async updateTeam(id: string, patch: Partial<NewTeam>) {
    const db = this.read();
    const index = db.teams.findIndex((t) => t.id === id);
    if (index < 0) throw new Error('Team nicht gefunden');
    db.teams[index] = { ...db.teams[index], ...patch, updatedAt: new Date().toISOString() };
    this.write(db, 'teams');
    return db.teams[index];
  }

  async deleteTeam(id: string) {
    const db = this.read();
    const updatedAt = new Date().toISOString();
    db.teams = db.teams.filter((t) => t.id !== id);
    db.athletes = db.athletes.map((a) => (a.teamId === id ? { ...a, teamId: '', updatedAt } : a));
    this.write(db, 'teams');
    // Die Athleten haben ihr Team verloren — auch dafuer muessen Views neu laden.
    this.listeners.forEach((l) => l('athletes'));
    this.channel?.postMessage('athletes');
  }

  async listTemplates() {
    return this.read().templates;
  }

  async getTemplate(id: string) {
    return this.read().templates.find((t) => t.id === id) ?? null;
  }

  async createTemplate(input: NewTemplate) {
    const db = this.read();
    const template: SkillTemplate = { ...input, id: newId(), updatedAt: new Date().toISOString() };
    db.templates.push(template);
    this.write(db, 'templates');
    return template;
  }

  async updateTemplate(id: string, patch: Partial<NewTemplate>) {
    const db = this.read();
    const index = db.templates.findIndex((t) => t.id === id);
    if (index < 0) throw new Error('Template nicht gefunden');
    db.templates[index] = { ...db.templates[index], ...patch, updatedAt: new Date().toISOString() };
    this.write(db, 'templates');
    return db.templates[index];
  }

  async deleteTemplate(id: string) {
    const db = this.read();
    db.templates = db.templates.filter((t) => t.id !== id);
    this.write(db, 'templates');
  }

  async listAthletes(filter?: { teamId?: string }) {
    const athletes = this.read().athletes;
    if (filter?.teamId === undefined) return athletes;
    return athletes.filter((a) => (a.teamId ?? '') === filter.teamId);
  }

  async getAthlete(id: string) {
    return this.read().athletes.find((a) => a.id === id) ?? null;
  }

  async getAthleteByLink(value: string) {
    if (!value) return null;
    const athletes = this.read().athletes;
    return athletes.find((a) => a.id === value) ?? athletes.find((a) => a.token === value) ?? null;
  }

  async createAthlete(input: NewAthlete) {
    const db = this.read();
    const athlete: Athlete = {
      ...input,
      teamId: input.teamId ?? '',
      token: input.token || newToken(),
      id: newId(),
      updatedAt: new Date().toISOString(),
    };
    db.athletes.push(athlete);
    this.write(db, 'athletes');
    return athlete;
  }

  async updateAthlete(id: string, patch: Partial<Omit<Athlete, 'id' | 'updatedAt'>>) {
    const db = this.read();
    const index = db.athletes.findIndex((a) => a.id === id);
    if (index < 0) throw new Error('Athlet nicht gefunden');
    db.athletes[index] = { ...db.athletes[index], ...patch, updatedAt: new Date().toISOString() };
    this.write(db, 'athletes');
    return db.athletes[index];
  }

  async deleteAthlete(id: string) {
    const db = this.read();
    db.athletes = db.athletes.filter((a) => a.id !== id);
    db.requests = db.requests.filter((r) => r.athleteId !== id);
    this.write(db, 'athletes');
  }

  async listRequests(filter?: { athleteId?: string; athleteIds?: string[] }) {
    const requests = this.read().requests;
    let filtered = requests;
    if (filter?.athleteId) {
      filtered = requests.filter((r) => r.athleteId === filter.athleteId);
    } else if (filter?.athleteIds) {
      const ids = new Set(filter.athleteIds);
      filtered = requests.filter((r) => ids.has(r.athleteId));
    }
    return [...filtered].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  async createRequest(input: NewRequest) {
    const db = this.read();
    const request: SkillRequest = {
      ...input,
      id: newId(),
      coachNote: '',
      status: 'pending',
      createdAt: new Date().toISOString(),
      resolvedAt: null,
    };
    db.requests.push(request);
    this.write(db, 'requests');
    return request;
  }

  async resolveRequest(id: string, decision: 'approved' | 'rejected', coachNote = '') {
    const db = this.read();
    const index = db.requests.findIndex((r) => r.id === id);
    if (index < 0) throw new Error('Anfrage nicht gefunden');
    const resolvedAt = new Date().toISOString();
    db.requests[index] = { ...db.requests[index], status: decision, coachNote, resolvedAt };
    const request = db.requests[index];

    if (decision === 'approved') {
      const athleteIndex = db.athletes.findIndex((a) => a.id === request.athleteId);
      if (athleteIndex >= 0) {
        const athlete = db.athletes[athleteIndex];
        db.athletes[athleteIndex] = {
          ...athlete,
          completed: { ...athlete.completed, [request.nodeId]: resolvedAt },
          updatedAt: resolvedAt,
        };
      }
    }
    this.write(db, 'requests');
    this.listeners.forEach((l) => l('athletes'));
    this.channel?.postMessage('athletes');
    return request;
  }

  async withdrawRequest(id: string) {
    const db = this.read();
    db.requests = db.requests.filter((r) => r.id !== id);
    this.write(db, 'requests');
  }

  subscribe(listener: (topic: ChangeTopic) => void) {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }
}
