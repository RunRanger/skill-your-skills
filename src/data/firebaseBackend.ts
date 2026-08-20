import {
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  updateDoc,
  where,
  type DocumentData,
  type DocumentSnapshot,
  type QueryConstraint,
} from 'firebase/firestore';
import {
  COLLECTION_ATHLETES,
  COLLECTION_REQUESTS,
  COLLECTION_TEAMS,
  COLLECTION_TEAM_LINKS,
  COLLECTION_TEMPLATES,
  col,
} from '../lib/firebase';
import { DEFAULT_LEADERBOARD_SIZE } from '../domain/cosmetics';
import { emptyGraph } from '../domain/graph';
import { seedTemplates } from '../domain/seed';
import type {
  Athlete,
  AvatarConfig,
  NewAthlete,
  NewRequest,
  NewTeam,
  NewTemplate,
  RequestStatus,
  SkillGraph,
  SkillRequest,
  SkillTemplate,
  Team,
} from '../domain/types';
import { newToken, type Backend, type ChangeTopic } from './backend';

/** Ein gelesenes Dokument: seine Felder plus die Dokument-ID. */
type Row = DocumentData & { id: string };

/** Firestore erlaubt hoechstens 30 Werte in einem `in`-Filter. */
const IN_CHUNK = 30;

function toRow(snapshot: DocumentSnapshot): Row | null {
  const data = snapshot.data();
  return data ? { ...data, id: snapshot.id } : null;
}

function parseGraph(raw: unknown): SkillGraph {
  if (typeof raw !== 'string' || !raw) return emptyGraph();
  try {
    const parsed = JSON.parse(raw) as SkillGraph;
    return { nodes: parsed.nodes ?? [], edges: parsed.edges ?? [] };
  } catch {
    return emptyGraph();
  }
}

/** `unlocks` liegt als JSON-String, damit Teile-IDs keine Feldnamen werden. */
function parseUnlocks(raw: unknown): Record<string, number> | undefined {
  if (typeof raw !== 'string' || !raw) return undefined;
  try {
    return JSON.parse(raw) as Record<string, number>;
  } catch {
    return undefined;
  }
}

function parseAvatar(raw: unknown): AvatarConfig | undefined {
  if (typeof raw !== 'string' || !raw) return undefined;
  try {
    return JSON.parse(raw) as AvatarConfig;
  } catch {
    return undefined;
  }
}

/** Zeitstempel-Karten (`completed`, `recommended`) liegen als JSON im Dokument. */
function parseCompleted(raw: unknown): Record<string, string> {
  if (typeof raw !== 'string' || !raw) return {};
  try {
    return JSON.parse(raw) as Record<string, string>;
  } catch {
    return {};
  }
}

function toTemplate(row: Row): SkillTemplate {
  return {
    id: row.id,
    name: (row.name as string) ?? '',
    description: (row.description as string) ?? '',
    graph: parseGraph(row.graph),
    updatedAt: (row.updatedAt as string) ?? '',
  };
}

function toTeam(row: Row): Team {
  return {
    id: row.id,
    name: (row.name as string) ?? '',
    description: (row.description as string) ?? '',
    emoji: (row.emoji as string) || '🏆',
    accentColor: (row.accentColor as string) || '#7c4dff',
    token: (row.token as string) ?? '',
    leaderboardSize: typeof row.leaderboardSize === 'number' ? row.leaderboardSize : undefined,
    unlocks: parseUnlocks(row.unlocks),
    updatedAt: (row.updatedAt as string) ?? '',
  };
}

function toAthlete(row: Row): Athlete {
  return {
    id: row.id,
    name: (row.name as string) ?? '',
    teamId: (row.teamId as string) ?? '',
    token: (row.token as string) ?? '',
    accentColor: (row.accentColor as string) || '#7c4dff',
    emoji: (row.emoji as string) || '🏅',
    avatar: parseAvatar(row.avatar),
    bannerId: (row.bannerId as string) ?? '',
    graph: parseGraph(row.graph),
    completed: parseCompleted(row.completed),
    recommended: parseCompleted(row.recommended),
    updatedAt: (row.updatedAt as string) ?? '',
  };
}

function toRequest(row: Row): SkillRequest {
  return {
    id: row.id,
    athleteId: (row.athleteId as string) ?? '',
    athleteName: (row.athleteName as string) ?? '',
    nodeId: (row.nodeId as string) ?? '',
    nodeTitle: (row.nodeTitle as string) ?? '',
    message: (row.message as string) ?? '',
    coachNote: (row.coachNote as string) ?? '',
    status: ((row.status as RequestStatus) ?? 'pending'),
    createdAt: (row.createdAt as string) ?? '',
    resolvedAt: (row.resolvedAt as string) || null,
  };
}

/** Firestore liefert Abfragen immer vollstaendig — kein Blaettern noetig. */
async function listAll(collectionName: string, constraints: QueryConstraint[] = []): Promise<Row[]> {
  const snapshot = await getDocs(query(col(collectionName), ...constraints));
  return snapshot.docs.map((d) => ({ ...d.data(), id: d.id }));
}

async function getRow(collectionName: string, id: string): Promise<Row | null> {
  return toRow(await getDoc(doc(col(collectionName), id)));
}

function chunk<T>(items: T[], size: number): T[][] {
  const chunks: T[][] = [];
  for (let i = 0; i < items.length; i += size) chunks.push(items.slice(i, i + size));
  return chunks;
}

export class FirebaseBackend implements Backend {
  readonly kind = 'firebase' as const;

  async init() {
    const existing = await listAll(COLLECTION_TEMPLATES, [limit(1)]);
    if (existing.length) return;
    for (const template of seedTemplates) {
      await this.createTemplate(template);
    }
  }

  async listTeams() {
    const rows = await listAll(COLLECTION_TEAMS, [orderBy('name', 'asc')]);
    return rows.map(toTeam);
  }

  async getTeam(id: string) {
    try {
      const row = await getRow(COLLECTION_TEAMS, id);
      return row ? toTeam(row) : null;
    } catch {
      return null;
    }
  }

  /**
   * Der Umweg ueber `teamLinks` ist Absicht: ein Coach darf die Team-Liste
   * nicht lesen, aber sehr wohl das eine Dokument, dessen ID er kennt.
   */
  async getTeamByToken(token: string) {
    if (!token) return null;
    try {
      const link = await getRow(COLLECTION_TEAM_LINKS, token);
      if (!link) return null;
      return await this.getTeam(link.teamId as string);
    } catch {
      return null;
    }
  }

  async createTeam(input: NewTeam) {
    const ref = doc(col(COLLECTION_TEAMS));
    const data = {
      name: input.name,
      description: input.description,
      emoji: input.emoji,
      accentColor: input.accentColor,
      token: input.token || newToken(),
      leaderboardSize: input.leaderboardSize ?? DEFAULT_LEADERBOARD_SIZE,
      unlocks: JSON.stringify(input.unlocks ?? {}),
      updatedAt: new Date().toISOString(),
    };
    await setDoc(ref, data);
    await setDoc(doc(col(COLLECTION_TEAM_LINKS), data.token), { teamId: ref.id });
    return toTeam({ ...data, id: ref.id });
  }

  async updateTeam(id: string, patch: Partial<NewTeam>) {
    const before = await this.getTeam(id);
    const data: Record<string, unknown> = { updatedAt: new Date().toISOString() };
    if (patch.name !== undefined) data.name = patch.name;
    if (patch.description !== undefined) data.description = patch.description;
    if (patch.emoji !== undefined) data.emoji = patch.emoji;
    if (patch.accentColor !== undefined) data.accentColor = patch.accentColor;
    if (patch.token !== undefined) data.token = patch.token;
    if (patch.leaderboardSize !== undefined) data.leaderboardSize = patch.leaderboardSize;
    if (patch.unlocks !== undefined) data.unlocks = JSON.stringify(patch.unlocks);
    await updateDoc(doc(col(COLLECTION_TEAMS), id), data);

    // Neuer Token: erst den neuen Verweis anlegen, dann den alten entwerten.
    if (patch.token !== undefined && patch.token !== before?.token) {
      await setDoc(doc(col(COLLECTION_TEAM_LINKS), patch.token), { teamId: id });
      if (before?.token) {
        await deleteDoc(doc(col(COLLECTION_TEAM_LINKS), before.token));
      }
    }

    const row = await getRow(COLLECTION_TEAMS, id);
    if (!row) throw new Error('Team nicht gefunden');
    return toTeam(row);
  }

  async deleteTeam(id: string) {
    // Athleten bewusst nicht mitloeschen: sie tauchen danach unter "Ohne Team"
    // wieder auf, statt unsichtbar an einem geloeschten Team zu haengen.
    const before = await this.getTeam(id);
    const athletes = await listAll(COLLECTION_ATHLETES, [where('teamId', '==', id)]);
    const updatedAt = new Date().toISOString();
    await Promise.all(
      athletes.map((a) => updateDoc(doc(col(COLLECTION_ATHLETES), a.id), { teamId: '', updatedAt })),
    );
    if (before?.token) {
      await deleteDoc(doc(col(COLLECTION_TEAM_LINKS), before.token));
    }
    await deleteDoc(doc(col(COLLECTION_TEAMS), id));
  }

  async listTemplates() {
    const rows = await listAll(COLLECTION_TEMPLATES, [orderBy('updatedAt', 'desc')]);
    return rows.map(toTemplate);
  }

  async getTemplate(id: string) {
    try {
      const row = await getRow(COLLECTION_TEMPLATES, id);
      return row ? toTemplate(row) : null;
    } catch {
      return null;
    }
  }

  async createTemplate(input: NewTemplate) {
    const ref = doc(col(COLLECTION_TEMPLATES));
    const data = {
      name: input.name,
      description: input.description,
      graph: JSON.stringify(input.graph),
      updatedAt: new Date().toISOString(),
    };
    await setDoc(ref, data);
    return toTemplate({ ...data, id: ref.id });
  }

  async updateTemplate(id: string, patch: Partial<NewTemplate>) {
    const data: Record<string, unknown> = { updatedAt: new Date().toISOString() };
    if (patch.name !== undefined) data.name = patch.name;
    if (patch.description !== undefined) data.description = patch.description;
    if (patch.graph !== undefined) data.graph = JSON.stringify(patch.graph);
    await updateDoc(doc(col(COLLECTION_TEMPLATES), id), data);
    const row = await getRow(COLLECTION_TEMPLATES, id);
    if (!row) throw new Error('Template nicht gefunden');
    return toTemplate(row);
  }

  async deleteTemplate(id: string) {
    await deleteDoc(doc(col(COLLECTION_TEMPLATES), id));
  }

  async listAthletes(filter?: { teamId?: string }) {
    // "Ohne Team" wird bewusst im Client gefiltert: Athleten aus der Zeit vor
    // den Teams haben gar kein Feld `teamId`, neue "" — ein Firestore-Filter
    // wuerde immer nur eine der beiden Varianten treffen.
    if (filter?.teamId === '') {
      const rows = await listAll(COLLECTION_ATHLETES, [orderBy('updatedAt', 'desc')]);
      return rows.map(toAthlete).filter((a) => !a.teamId);
    }
    const constraints: QueryConstraint[] = [];
    if (filter?.teamId) constraints.push(where('teamId', '==', filter.teamId));
    constraints.push(orderBy('updatedAt', 'desc'));
    const rows = await listAll(COLLECTION_ATHLETES, constraints);
    return rows.map(toAthlete);
  }

  async getAthlete(id: string) {
    try {
      const row = await getRow(COLLECTION_ATHLETES, id);
      return row ? toAthlete(row) : null;
    } catch {
      return null;
    }
  }

  async getAthleteByLink(value: string) {
    if (!value) return null;
    // Der Regelfall: die Dokument-ID steht in der URL, ein einziger Lesezugriff.
    const direct = await this.getAthlete(value);
    if (direct) return direct;
    // Nur fuer Links aus der Zeit davor: Suche ueber das Token-Feld.
    const rows = await listAll(COLLECTION_ATHLETES, [where('token', '==', value), limit(1)]);
    return rows.length ? toAthlete(rows[0]) : null;
  }

  async createAthlete(input: NewAthlete) {
    const ref = doc(col(COLLECTION_ATHLETES));
    const data = {
      name: input.name,
      teamId: input.teamId ?? '',
      token: input.token || newToken(),
      accentColor: input.accentColor,
      emoji: input.emoji,
      avatar: JSON.stringify(input.avatar ?? {}),
      bannerId: input.bannerId ?? '',
      graph: JSON.stringify(input.graph),
      completed: JSON.stringify(input.completed ?? {}),
      recommended: JSON.stringify(input.recommended ?? {}),
      updatedAt: new Date().toISOString(),
    };
    await setDoc(ref, data);
    return toAthlete({ ...data, id: ref.id });
  }

  async updateAthlete(id: string, patch: Partial<Omit<Athlete, 'id' | 'updatedAt'>>) {
    const data: Record<string, unknown> = { updatedAt: new Date().toISOString() };
    if (patch.name !== undefined) data.name = patch.name;
    if (patch.teamId !== undefined) data.teamId = patch.teamId;
    if (patch.token !== undefined) data.token = patch.token;
    if (patch.accentColor !== undefined) data.accentColor = patch.accentColor;
    if (patch.emoji !== undefined) data.emoji = patch.emoji;
    if (patch.avatar !== undefined) data.avatar = JSON.stringify(patch.avatar);
    if (patch.bannerId !== undefined) data.bannerId = patch.bannerId;
    if (patch.graph !== undefined) data.graph = JSON.stringify(patch.graph);
    if (patch.completed !== undefined) data.completed = JSON.stringify(patch.completed);
    if (patch.recommended !== undefined) data.recommended = JSON.stringify(patch.recommended);
    await updateDoc(doc(col(COLLECTION_ATHLETES), id), data);
    const row = await getRow(COLLECTION_ATHLETES, id);
    if (!row) throw new Error('Athlet nicht gefunden');
    return toAthlete(row);
  }

  async deleteAthlete(id: string) {
    const requests = await listAll(COLLECTION_REQUESTS, [where('athleteId', '==', id)]);
    await Promise.all(requests.map((r) => deleteDoc(doc(col(COLLECTION_REQUESTS), r.id))));
    await deleteDoc(doc(col(COLLECTION_ATHLETES), id));
  }

  async listRequests(filter?: { athleteId?: string; athleteIds?: string[] }) {
    if (filter?.athleteId) {
      const rows = await listAll(COLLECTION_REQUESTS, [
        where('athleteId', '==', filter.athleteId),
        orderBy('createdAt', 'desc'),
      ]);
      return rows.map(toRequest);
    }

    if (filter?.athleteIds) {
      if (filter.athleteIds.length === 0) return [];
      // Grosse Teams sprengen das `in`-Limit — mehrere Abfragen, danach neu sortieren.
      const pages = await Promise.all(
        chunk(filter.athleteIds, IN_CHUNK).map((ids) =>
          listAll(COLLECTION_REQUESTS, [
            where('athleteId', 'in', ids),
            orderBy('createdAt', 'desc'),
          ]),
        ),
      );
      return pages
        .flat()
        .map(toRequest)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    }

    const rows = await listAll(COLLECTION_REQUESTS, [orderBy('createdAt', 'desc')]);
    return rows.map(toRequest);
  }

  async createRequest(input: NewRequest) {
    const ref = doc(col(COLLECTION_REQUESTS));
    const data = {
      athleteId: input.athleteId,
      athleteName: input.athleteName,
      nodeId: input.nodeId,
      nodeTitle: input.nodeTitle,
      message: input.message,
      coachNote: '',
      status: 'pending',
      createdAt: new Date().toISOString(),
      resolvedAt: '',
    };
    await setDoc(ref, data);
    return toRequest({ ...data, id: ref.id });
  }

  async resolveRequest(id: string, decision: 'approved' | 'rejected', coachNote = '') {
    const resolvedAt = new Date().toISOString();
    await updateDoc(doc(col(COLLECTION_REQUESTS), id), { status: decision, coachNote, resolvedAt });
    const row = await getRow(COLLECTION_REQUESTS, id);
    if (!row) throw new Error('Anfrage nicht gefunden');
    const request = toRequest(row);

    if (decision === 'approved') {
      const athlete = await this.getAthlete(request.athleteId);
      if (athlete && !athlete.completed[request.nodeId]) {
        await this.updateAthlete(athlete.id, {
          completed: { ...athlete.completed, [request.nodeId]: resolvedAt },
        });
      }
    }
    return request;
  }

  async withdrawRequest(id: string) {
    await deleteDoc(doc(col(COLLECTION_REQUESTS), id));
  }

  subscribe(listener: (topic: ChangeTopic) => void) {
    // `onSnapshot` liefert sofort den aktuellen Stand — dieser erste Aufruf ist
    // keine Aenderung und wuerde nur ein ueberfluessiges Refetch ausloesen.
    const watch = (collectionName: string, topic: ChangeTopic) => {
      let primed = false;
      return onSnapshot(
        col(collectionName),
        () => {
          if (!primed) {
            primed = true;
            return;
          }
          listener(topic);
        },
        (error) => console.warn(`[Firebase] Realtime "${collectionName}" abgebrochen:`, error),
      );
    };

    const unsubscribes = [
      watch(COLLECTION_TEAMS, 'teams'),
      watch(COLLECTION_TEMPLATES, 'templates'),
      watch(COLLECTION_ATHLETES, 'athletes'),
      watch(COLLECTION_REQUESTS, 'requests'),
    ];
    return () => unsubscribes.forEach((fn) => fn());
  }
}
