import { seedTemplates } from '../domain/seed';
import type {
  Athlete,
  NewAthlete,
  NewRequest,
  NewTemplate,
  SkillRequest,
  SkillTemplate,
} from '../domain/types';
import { newId, newToken, type Backend, type ChangeTopic } from './backend';

const STORAGE_KEY = 'skill-your-skills.db.v1';

interface Db {
  templates: SkillTemplate[];
  athletes: Athlete[];
  requests: SkillRequest[];
}

const emptyDb = (): Db => ({ templates: [], athletes: [], requests: [] });

/**
 * Fallback-Backend ohne Server: haelt alles im localStorage und synchronisiert
 * offene Tabs ueber einen BroadcastChannel. Wird benutzt, wenn Appwrite nicht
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
    if (db.templates.length) return;
    db.templates = seedTemplates.map((t) => ({
      ...t,
      id: newId(),
      updatedAt: new Date().toISOString(),
    }));
    this.write(db, 'templates');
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

  async listAthletes() {
    return this.read().athletes;
  }

  async getAthlete(id: string) {
    return this.read().athletes.find((a) => a.id === id) ?? null;
  }

  async getAthleteByToken(token: string) {
    return this.read().athletes.find((a) => a.token === token) ?? null;
  }

  async createAthlete(input: NewAthlete) {
    const db = this.read();
    const athlete: Athlete = {
      ...input,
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

  async listRequests(filter?: { athleteId?: string }) {
    const requests = this.read().requests;
    const filtered = filter?.athleteId
      ? requests.filter((r) => r.athleteId === filter.athleteId)
      : requests;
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
