import { initializeApp } from 'firebase/app';
import { getAuth, type Auth } from 'firebase/auth';
import {
  getFirestore,
  collection,
  type CollectionReference,
  type Firestore,
} from 'firebase/firestore';

export const FIREBASE_CONFIG = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY ?? '',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN ?? '',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID ?? '',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET ?? '',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID ?? '',
  appId: import.meta.env.VITE_FIREBASE_APP_ID ?? '',
};

export const COLLECTION_TEAMS = 'teams';
/**
 * Token -> teamId, der Token ist die Dokument-ID. Bewusst getrennt von `teams`:
 * so kann ein Coach genau das Team nachschlagen, dessen Token er kennt, ohne
 * die Team-Liste lesen zu duerfen.
 */
export const COLLECTION_TEAM_LINKS = 'teamLinks';
export const COLLECTION_TEMPLATES = 'templates';
export const COLLECTION_ATHLETES = 'athletes';
export const COLLECTION_REQUESTS = 'requests';

export const isFirebaseConfigured = Boolean(FIREBASE_CONFIG.apiKey && FIREBASE_CONFIG.projectId);

/**
 * Ohne Config wuerde `initializeApp` mit einem kryptischen Fehler abbrechen —
 * deshalb wird der Client nur angelegt, wenn `.env` gefuellt ist. Der
 * localStorage-Fallback laeuft dann ohne Firebase weiter.
 */
const app = isFirebaseConfigured ? initializeApp(FIREBASE_CONFIG) : null;
const firestore: Firestore | null = app ? getFirestore(app) : null;
const auth: Auth | null = app ? getAuth(app) : null;

export function getDb(): Firestore {
  if (!firestore) throw new Error('Firebase ist nicht konfiguriert (siehe .env).');
  return firestore;
}

/** Login gibt es nur mit Firebase — ohne Config laeuft die App als Spielwiese. */
export function getAuthClient(): Auth {
  if (!auth) throw new Error('Firebase ist nicht konfiguriert (siehe .env).');
  return auth;
}

export function col(name: string): CollectionReference {
  return collection(getDb(), name);
}
