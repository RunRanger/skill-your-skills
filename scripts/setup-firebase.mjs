/**
 * Legt die zusammengesetzten Firestore-Indizes fuer "Skill your Skills" an.
 *
 *   npm run setup:firebase
 *
 * Firestore hat kein Schema — Collections und Felder entstehen beim ersten
 * Schreiben von selbst. Von Hand anzulegen sind nur die Indizes fuer Abfragen,
 * die filtern und sortieren zugleich. Das Skript ist idempotent: was es schon
 * gibt, wird uebersprungen.
 *
 * Braucht in .env den Pfad zu einem Service-Account-Key (FIREBASE_SERVICE_ACCOUNT).
 * Die Security Rules bleiben bewusst aussen vor — die stehen in firestore.rules
 * und werden mit der Firebase CLI ausgerollt (siehe Ausgabe am Ende).
 */
import 'dotenv/config';
import { readFileSync } from 'node:fs';
import admin from 'firebase-admin';

const projectId = process.env.VITE_FIREBASE_PROJECT_ID ?? process.env.FIREBASE_PROJECT_ID;
const keyPath = process.env.FIREBASE_SERVICE_ACCOUNT ?? process.env.GOOGLE_APPLICATION_CREDENTIALS;
const databaseId = process.env.FIREBASE_DATABASE_ID ?? '(default)';

if (!projectId) {
  console.error('❌ VITE_FIREBASE_PROJECT_ID muss in .env stehen.');
  process.exit(1);
}
if (!keyPath) {
  console.error(
    '❌ FIREBASE_SERVICE_ACCOUNT fehlt in .env.\n' +
      '   Firebase Console → Projekteinstellungen → Dienstkonten → "Neuen privaten Schluessel generieren"\n' +
      '   Die JSON-Datei ablegen und den Pfad eintragen, z. B. FIREBASE_SERVICE_ACCOUNT=./serviceAccountKey.json',
  );
  process.exit(1);
}

let serviceAccount;
try {
  serviceAccount = JSON.parse(readFileSync(keyPath, 'utf8'));
} catch (error) {
  console.error(`❌ Service-Account-Key nicht lesbar (${keyPath}): ${error.message}`);
  process.exit(1);
}

/**
 * Abfragen, die zugleich filtern und sortieren, brauchen in Firestore einen
 * zusammengesetzten Index. Einzelne Felder (z. B. `token`) indiziert Firestore
 * automatisch — die tauchen hier deshalb nicht auf.
 */
const INDEXES = [
  {
    collection: 'athletes',
    label: 'Athleten eines Teams, neueste zuerst',
    fields: [
      { fieldPath: 'teamId', order: 'ASCENDING' },
      { fieldPath: 'updatedAt', order: 'DESCENDING' },
    ],
  },
  {
    collection: 'requests',
    label: 'Anfragen je Athlet, neueste zuerst',
    fields: [
      { fieldPath: 'athleteId', order: 'ASCENDING' },
      { fieldPath: 'createdAt', order: 'DESCENDING' },
    ],
  },
];

const credential = admin.credential.cert(serviceAccount);

async function firestoreAdmin(method, path, body) {
  const { access_token: token } = await credential.getAccessToken();
  const url = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/${databaseId}${path}`;
  const response = await fetch(url, {
    method,
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await response.text();
  const json = text ? JSON.parse(text) : {};
  if (!response.ok) {
    throw new Error(json.error?.message ?? `${response.status} ${response.statusText}`);
  }
  return json;
}

/** Vergleicht nur die selbst gesetzten Felder — `__name__` haengt Firestore an. */
function sameFields(existing, wanted) {
  const relevant = (existing.fields ?? []).filter((f) => f.fieldPath !== '__name__');
  if (relevant.length !== wanted.length) return false;
  return wanted.every(
    (f, i) => relevant[i].fieldPath === f.fieldPath && relevant[i].order === f.order,
  );
}

async function main() {
  console.log(`\nFirebase-Projekt: ${projectId}\nDatenbank:        ${databaseId}\n`);

  // Zugleich der Verbindungstest: schlaegt hier der Zugriff fehl, stimmt der Key nicht.
  admin.initializeApp({ credential, projectId });
  const templates = await admin.firestore().collection('templates').limit(1).get();
  console.log(`  · Verbindung ok (${templates.size} Template${templates.size === 1 ? '' : 's'} gefunden)\n`);

  for (const index of INDEXES) {
    const path = `/collectionGroups/${index.collection}/indexes`;
    const { indexes = [] } = await firestoreAdmin('GET', path);
    const exists = indexes.some((i) => sameFields(i, index.fields));
    const columns = index.fields.map((f) => `${f.fieldPath} ${f.order === 'ASCENDING' ? '↑' : '↓'}`);

    if (exists) {
      console.log(`  · Index ${index.collection}: ${columns.join(', ')} (existiert bereits)`);
      continue;
    }
    await firestoreAdmin('POST', path, { queryScope: 'COLLECTION', fields: index.fields });
    console.log(`  ✓ Index ${index.collection}: ${columns.join(', ')} — ${index.label}`);
  }

  console.log(
    '\nIndizes werden im Hintergrund aufgebaut (Status: Firebase Console → Firestore → Indizes).' +
      '\n\nFehlen noch die Security Rules — einmalig ausrollen mit:' +
      '\n  npx firebase deploy --only firestore' +
      '\n(nutzt firebase.json, firestore.rules und firestore.indexes.json aus dem Projekt)' +
      '\n\n✅ Fertig. Jetzt `npm run dev` starten — die Seed-Templates legt die App selbst an.\n',
  );
}

main().catch((error) => {
  console.error('\n❌ Setup fehlgeschlagen:', error?.message ?? error);
  console.error(
    '   Alternative ohne dieses Skript: `npx firebase deploy --only firestore` rollt Rules und\n' +
      '   Indizes aus firestore.indexes.json aus.',
  );
  process.exit(1);
});
