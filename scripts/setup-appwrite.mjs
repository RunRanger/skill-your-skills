/**
 * Legt Datenbank, Tabellen, Spalten und Indizes fuer "Skill your Skills" an.
 *
 *   npm run setup:appwrite
 *
 * Braucht in .env einen Server-API-Key (APPWRITE_API_KEY) mit den Scopes
 * databases.read und databases.write. Das Skript ist idempotent: was es schon
 * gibt, wird uebersprungen.
 */
import 'dotenv/config';
import { Client, Permission, Role, TablesDB, TablesDBIndexType } from 'node-appwrite';

const endpoint = process.env.VITE_APPWRITE_ENDPOINT ?? process.env.APPWRITE_ENDPOINT;
const projectId = process.env.VITE_APPWRITE_PROJECT_ID ?? process.env.APPWRITE_PROJECT_ID;
const apiKey = process.env.APPWRITE_API_KEY;
const databaseId = process.env.VITE_APPWRITE_DATABASE_ID ?? 'skillyourskills';

if (!endpoint || !projectId) {
  console.error('❌ VITE_APPWRITE_ENDPOINT und VITE_APPWRITE_PROJECT_ID muessen in .env stehen.');
  process.exit(1);
}
if (!apiKey) {
  console.error(
    '❌ APPWRITE_API_KEY fehlt in .env.\n' +
      '   Appwrite Console → Projekt → Overview → Integrations → API Keys → "Create API key"\n' +
      '   Scopes: databases.read, databases.write, tables.read, tables.write',
  );
  process.exit(1);
}

const client = new Client().setEndpoint(endpoint).setProject(projectId).setKey(apiKey);
const tablesDB = new TablesDB(client);

/** Ohne Login ist alles offen — die Athleten-URL ist das einzige Geheimnis. */
const OPEN_PERMISSIONS = [
  Permission.read(Role.any()),
  Permission.create(Role.any()),
  Permission.update(Role.any()),
  Permission.delete(Role.any()),
];

const TABLES = [
  {
    // Teams werden von Hand in der Appwrite Console angelegt — die App liest sie nur.
    id: 'teams',
    name: 'Teams',
    columns: [
      { key: 'name', type: 'string', size: 128, required: true },
      { key: 'description', type: 'string', size: 1000, required: false },
      { key: 'emoji', type: 'string', size: 16, required: false },
      { key: 'accentColor', type: 'string', size: 16, required: false },
    ],
    indexes: [],
  },
  {
    id: 'templates',
    name: 'Skill-Tree Templates',
    columns: [
      { key: 'name', type: 'string', size: 128, required: true },
      { key: 'description', type: 'string', size: 2000, required: false },
      { key: 'graph', type: 'text', required: false },
    ],
    indexes: [],
  },
  {
    id: 'athletes',
    name: 'Athleten',
    columns: [
      { key: 'name', type: 'string', size: 128, required: true },
      { key: 'teamId', type: 'string', size: 64, required: false },
      { key: 'token', type: 'string', size: 64, required: true },
      { key: 'accentColor', type: 'string', size: 16, required: false },
      { key: 'emoji', type: 'string', size: 16, required: false },
      { key: 'graph', type: 'text', required: false },
      { key: 'completed', type: 'text', required: false },
    ],
    indexes: [
      { key: 'token_unique', type: TablesDBIndexType.Unique, columns: ['token'] },
      { key: 'team_idx', type: TablesDBIndexType.Key, columns: ['teamId'] },
    ],
  },
  {
    id: 'requests',
    name: 'Skill-Anfragen',
    columns: [
      { key: 'athleteId', type: 'string', size: 64, required: true },
      { key: 'athleteName', type: 'string', size: 128, required: false },
      { key: 'nodeId', type: 'string', size: 64, required: true },
      { key: 'nodeTitle', type: 'string', size: 256, required: false },
      { key: 'message', type: 'string', size: 2000, required: false },
      { key: 'coachNote', type: 'string', size: 2000, required: false },
      { key: 'status', type: 'string', size: 32, required: false },
      { key: 'createdAt', type: 'string', size: 64, required: false },
      { key: 'resolvedAt', type: 'string', size: 64, required: false },
    ],
    indexes: [
      { key: 'athlete_idx', type: TablesDBIndexType.Key, columns: ['athleteId'] },
      { key: 'status_idx', type: TablesDBIndexType.Key, columns: ['status'] },
    ],
  },
];

/**
 * Legt etwas nur an, wenn es noch nicht da ist. Bewusst ueber ein vorheriges
 * Auflisten statt ueber Fehlercodes: auf dem Free-Plan scheitert das Anlegen
 * einer zweiten Datenbank mit 403 (Limit) statt mit 409 (existiert schon).
 */
async function ensure(label, present, create) {
  if (present) {
    console.log(`  · ${label} (existiert bereits)`);
    return;
  }
  await create();
  console.log(`  ✓ ${label}`);
}

async function main() {
  console.log(`\nAppwrite: ${endpoint}\nProjekt:  ${projectId}\nDatenbank: ${databaseId}\n`);

  const databases = await tablesDB.list({});
  await ensure(
    `Datenbank "${databaseId}"`,
    databases.databases.some((d) => d.$id === databaseId),
    () => tablesDB.create({ databaseId, name: 'Skill your Skills' }),
  );

  const existingTables = (await tablesDB.listTables({ databaseId })).tables.map((t) => t.$id);

  for (const table of TABLES) {
    console.log(`\nTabelle "${table.id}"`);
    await ensure(`Tabelle ${table.id}`, existingTables.includes(table.id), () =>
      tablesDB.createTable({
        databaseId,
        tableId: table.id,
        name: table.name,
        permissions: OPEN_PERMISSIONS,
        rowSecurity: false,
      }),
    );

    const existingColumns = (await tablesDB.listColumns({ databaseId, tableId: table.id })).columns.map(
      (c) => c.key,
    );
    let created = 0;

    for (const column of table.columns) {
      await ensure(`Spalte ${column.key} (${column.type})`, existingColumns.includes(column.key), () => {
        created += 1;
        return column.type === 'text'
          ? tablesDB.createTextColumn({
              databaseId,
              tableId: table.id,
              key: column.key,
              required: column.required,
            })
          : tablesDB.createStringColumn({
              databaseId,
              tableId: table.id,
              key: column.key,
              size: column.size,
              required: column.required,
            });
      });
    }

    if (!table.indexes.length) continue;

    // Ein Index laesst sich erst anlegen, wenn seine Spalten fertig sind.
    if (created) await new Promise((resolve) => setTimeout(resolve, 2500));
    const existingIndexes = (await tablesDB.listIndexes({ databaseId, tableId: table.id })).indexes.map(
      (i) => i.key,
    );
    for (const index of table.indexes) {
      await ensure(`Index ${index.key}`, existingIndexes.includes(index.key), () =>
        tablesDB.createIndex({
          databaseId,
          tableId: table.id,
          key: index.key,
          type: index.type,
          columns: index.columns,
        }),
      );
    }
  }

  console.log('\n✅ Fertig. Jetzt `npm run dev` starten — die Seed-Templates legt die App selbst an.\n');
}

main().catch((error) => {
  console.error('\n❌ Setup fehlgeschlagen:', error?.message ?? error);
  if (error?.response) console.error(error.response);
  process.exit(1);
});
