import { Account, Client, TablesDB } from 'appwrite';

export const APPWRITE_ENDPOINT =
  import.meta.env.VITE_APPWRITE_ENDPOINT ?? 'https://fra.cloud.appwrite.io/v1';
export const APPWRITE_PROJECT_ID = import.meta.env.VITE_APPWRITE_PROJECT_ID ?? '';
export const DATABASE_ID = import.meta.env.VITE_APPWRITE_DATABASE_ID ?? 'skillyourskills';

export const TABLE_TEAMS = 'teams';
export const TABLE_TEMPLATES = 'templates';
export const TABLE_ATHLETES = 'athletes';
export const TABLE_REQUESTS = 'requests';

export const client = new Client()
  .setEndpoint(APPWRITE_ENDPOINT)
  .setProject(APPWRITE_PROJECT_ID);

export const account = new Account(client);

/**
 * Ab Appwrite 1.8 / Web-SDK 26 ist `Databases` deprecated, `TablesDB` ist die
 * aktuelle API (Collections -> Tables, Documents -> Rows).
 */
export const tablesDB = new TablesDB(client);

export const isAppwriteConfigured = Boolean(APPWRITE_PROJECT_ID);

/**
 * Wird beim App-Start einmal aufgerufen und prueft die Verbindung zum Backend.
 * Ergebnis landet in der Netzwerk-Konsole und im Appwrite-Dashboard
 * ("Connect your app" wird dadurch als erledigt markiert).
 */
export async function pingAppwrite(): Promise<boolean> {
  if (!isAppwriteConfigured) return false;
  try {
    await client.ping();
    console.info('[Appwrite] ping ok →', APPWRITE_ENDPOINT);
    return true;
  } catch (error) {
    console.warn('[Appwrite] ping fehlgeschlagen:', error);
    return false;
  }
}
