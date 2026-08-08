import { Channel, ID, Query, type Models } from 'appwrite';
import {
  DATABASE_ID,
  TABLE_ATHLETES,
  TABLE_REQUESTS,
  TABLE_TEAMS,
  TABLE_TEMPLATES,
  client,
  tablesDB,
} from '../lib/appwrite';
import { emptyGraph } from '../domain/graph';
import { seedTemplates } from '../domain/seed';
import type {
  Athlete,
  NewAthlete,
  NewRequest,
  NewTemplate,
  RequestStatus,
  SkillGraph,
  SkillRequest,
  SkillTemplate,
  Team,
} from '../domain/types';
import { newToken, type Backend, type ChangeTopic } from './backend';

type Row = Models.DefaultRow;

function parseGraph(raw: unknown): SkillGraph {
  if (typeof raw !== 'string' || !raw) return emptyGraph();
  try {
    const parsed = JSON.parse(raw) as SkillGraph;
    return { nodes: parsed.nodes ?? [], edges: parsed.edges ?? [] };
  } catch {
    return emptyGraph();
  }
}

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
    id: row.$id,
    name: (row.name as string) ?? '',
    description: (row.description as string) ?? '',
    graph: parseGraph(row.graph),
    updatedAt: row.$updatedAt,
  };
}

function toTeam(row: Row): Team {
  return {
    id: row.$id,
    name: (row.name as string) ?? '',
    description: (row.description as string) ?? '',
    emoji: (row.emoji as string) || '🏆',
    accentColor: (row.accentColor as string) || '#7c4dff',
    updatedAt: row.$updatedAt,
  };
}

function toAthlete(row: Row): Athlete {
  return {
    id: row.$id,
    name: (row.name as string) ?? '',
    teamId: (row.teamId as string) ?? '',
    token: (row.token as string) ?? '',
    accentColor: (row.accentColor as string) || '#7c4dff',
    emoji: (row.emoji as string) || '🏅',
    graph: parseGraph(row.graph),
    completed: parseCompleted(row.completed),
    updatedAt: row.$updatedAt,
  };
}

function toRequest(row: Row): SkillRequest {
  return {
    id: row.$id,
    athleteId: (row.athleteId as string) ?? '',
    athleteName: (row.athleteName as string) ?? '',
    nodeId: (row.nodeId as string) ?? '',
    nodeTitle: (row.nodeTitle as string) ?? '',
    message: (row.message as string) ?? '',
    coachNote: (row.coachNote as string) ?? '',
    status: ((row.status as RequestStatus) ?? 'pending'),
    createdAt: (row.createdAt as string) || row.$createdAt,
    resolvedAt: (row.resolvedAt as string) || null,
  };
}

async function listAll(tableId: string, queries: string[] = []): Promise<Row[]> {
  const rows: Row[] = [];
  let cursor: string | undefined;
  for (;;) {
    const page = await tablesDB.listRows({
      databaseId: DATABASE_ID,
      tableId,
      queries: [
        ...queries,
        Query.limit(100),
        ...(cursor ? [Query.cursorAfter(cursor)] : []),
      ],
    });
    rows.push(...page.rows);
    if (page.rows.length < 100) break;
    cursor = page.rows[page.rows.length - 1].$id;
  }
  return rows;
}

export class AppwriteBackend implements Backend {
  readonly kind = 'appwrite' as const;

  async init() {
    const existing = await tablesDB.listRows({
      databaseId: DATABASE_ID,
      tableId: TABLE_TEMPLATES,
      queries: [Query.limit(1)],
    });
    if (existing.rows.length) return;
    for (const template of seedTemplates) {
      await this.createTemplate(template);
    }
  }

  async listTeams() {
    const rows = await listAll(TABLE_TEAMS, [Query.orderAsc('name')]);
    return rows.map(toTeam);
  }

  async getTeam(id: string) {
    try {
      const row = await tablesDB.getRow({
        databaseId: DATABASE_ID,
        tableId: TABLE_TEAMS,
        rowId: id,
      });
      return toTeam(row);
    } catch {
      return null;
    }
  }

  async listTemplates() {
    const rows = await listAll(TABLE_TEMPLATES, [Query.orderDesc('$updatedAt')]);
    return rows.map(toTemplate);
  }

  async getTemplate(id: string) {
    try {
      const row = await tablesDB.getRow({
        databaseId: DATABASE_ID,
        tableId: TABLE_TEMPLATES,
        rowId: id,
      });
      return toTemplate(row);
    } catch {
      return null;
    }
  }

  async createTemplate(input: NewTemplate) {
    const row = await tablesDB.createRow({
      databaseId: DATABASE_ID,
      tableId: TABLE_TEMPLATES,
      rowId: ID.unique(),
      data: {
        name: input.name,
        description: input.description,
        graph: JSON.stringify(input.graph),
      },
    });
    return toTemplate(row);
  }

  async updateTemplate(id: string, patch: Partial<NewTemplate>) {
    const data: Record<string, unknown> = {};
    if (patch.name !== undefined) data.name = patch.name;
    if (patch.description !== undefined) data.description = patch.description;
    if (patch.graph !== undefined) data.graph = JSON.stringify(patch.graph);
    const row = await tablesDB.updateRow({
      databaseId: DATABASE_ID,
      tableId: TABLE_TEMPLATES,
      rowId: id,
      data,
    });
    return toTemplate(row);
  }

  async deleteTemplate(id: string) {
    await tablesDB.deleteRow({ databaseId: DATABASE_ID, tableId: TABLE_TEMPLATES, rowId: id });
  }

  async listAthletes(filter?: { teamId?: string }) {
    const queries = [Query.orderDesc('$updatedAt')];
    if (filter?.teamId) {
      queries.unshift(Query.equal('teamId', filter.teamId));
    } else if (filter?.teamId === '') {
      // Athleten aus der Zeit vor den Teams haben teamId = null, neue "" —
      // beide gehoeren in den Bereich "Ohne Team".
      queries.unshift(Query.or([Query.equal('teamId', ''), Query.isNull('teamId')]));
    }
    const rows = await listAll(TABLE_ATHLETES, queries);
    return rows.map(toAthlete);
  }

  async getAthlete(id: string) {
    try {
      const row = await tablesDB.getRow({
        databaseId: DATABASE_ID,
        tableId: TABLE_ATHLETES,
        rowId: id,
      });
      return toAthlete(row);
    } catch {
      return null;
    }
  }

  async getAthleteByToken(token: string) {
    const page = await tablesDB.listRows({
      databaseId: DATABASE_ID,
      tableId: TABLE_ATHLETES,
      queries: [Query.equal('token', token), Query.limit(1)],
    });
    return page.rows.length ? toAthlete(page.rows[0]) : null;
  }

  async createAthlete(input: NewAthlete) {
    const row = await tablesDB.createRow({
      databaseId: DATABASE_ID,
      tableId: TABLE_ATHLETES,
      rowId: ID.unique(),
      data: {
        name: input.name,
        teamId: input.teamId ?? '',
        token: input.token || newToken(),
        accentColor: input.accentColor,
        emoji: input.emoji,
        graph: JSON.stringify(input.graph),
        completed: JSON.stringify(input.completed ?? {}),
      },
    });
    return toAthlete(row);
  }

  async updateAthlete(id: string, patch: Partial<Omit<Athlete, 'id' | 'updatedAt'>>) {
    const data: Record<string, unknown> = {};
    if (patch.name !== undefined) data.name = patch.name;
    if (patch.teamId !== undefined) data.teamId = patch.teamId;
    if (patch.token !== undefined) data.token = patch.token;
    if (patch.accentColor !== undefined) data.accentColor = patch.accentColor;
    if (patch.emoji !== undefined) data.emoji = patch.emoji;
    if (patch.graph !== undefined) data.graph = JSON.stringify(patch.graph);
    if (patch.completed !== undefined) data.completed = JSON.stringify(patch.completed);
    const row = await tablesDB.updateRow({
      databaseId: DATABASE_ID,
      tableId: TABLE_ATHLETES,
      rowId: id,
      data,
    });
    return toAthlete(row);
  }

  async deleteAthlete(id: string) {
    const requests = await listAll(TABLE_REQUESTS, [Query.equal('athleteId', id)]);
    await Promise.all(
      requests.map((r) =>
        tablesDB.deleteRow({ databaseId: DATABASE_ID, tableId: TABLE_REQUESTS, rowId: r.$id }),
      ),
    );
    await tablesDB.deleteRow({ databaseId: DATABASE_ID, tableId: TABLE_ATHLETES, rowId: id });
  }

  async listRequests(filter?: { athleteId?: string; athleteIds?: string[] }) {
    if (filter?.athleteIds && filter.athleteIds.length === 0) return [];
    const queries = [Query.orderDesc('$createdAt')];
    if (filter?.athleteId) queries.unshift(Query.equal('athleteId', filter.athleteId));
    else if (filter?.athleteIds) queries.unshift(Query.equal('athleteId', filter.athleteIds));
    const rows = await listAll(TABLE_REQUESTS, queries);
    return rows.map(toRequest);
  }

  async createRequest(input: NewRequest) {
    const row = await tablesDB.createRow({
      databaseId: DATABASE_ID,
      tableId: TABLE_REQUESTS,
      rowId: ID.unique(),
      data: {
        athleteId: input.athleteId,
        athleteName: input.athleteName,
        nodeId: input.nodeId,
        nodeTitle: input.nodeTitle,
        message: input.message,
        coachNote: '',
        status: 'pending',
        createdAt: new Date().toISOString(),
        resolvedAt: '',
      },
    });
    return toRequest(row);
  }

  async resolveRequest(id: string, decision: 'approved' | 'rejected', coachNote = '') {
    const resolvedAt = new Date().toISOString();
    const row = await tablesDB.updateRow({
      databaseId: DATABASE_ID,
      tableId: TABLE_REQUESTS,
      rowId: id,
      data: { status: decision, coachNote, resolvedAt },
    });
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
    await tablesDB.deleteRow({ databaseId: DATABASE_ID, tableId: TABLE_REQUESTS, rowId: id });
  }

  subscribe(listener: (topic: ChangeTopic) => void) {
    const table = (tableId: string) =>
      Channel.tablesdb(DATABASE_ID).table(tableId).row();

    const unsubscribes = [
      client.subscribe(table(TABLE_TEAMS), () => listener('teams')),
      client.subscribe(table(TABLE_TEMPLATES), () => listener('templates')),
      client.subscribe(table(TABLE_ATHLETES), () => listener('athletes')),
      client.subscribe(table(TABLE_REQUESTS), () => listener('requests')),
    ];
    return () => unsubscribes.forEach((fn) => fn());
  }
}
