import { useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
} from 'firebase/auth';
import { getAuthClient, isFirebaseConfigured } from '../lib/firebase';
import { AuthContext, type AuthContextValue, type AuthStatus } from './authContext';

/**
 * Firebase liefert Fehlercodes statt Saetze. Alle Varianten von "stimmt nicht"
 * bekommen bewusst dieselbe Meldung — sonst verraet das Formular, welche
 * E-Mail-Adressen es gibt.
 */
const MESSAGES: Record<string, string> = {
  'auth/invalid-email': 'Diese E-Mail-Adresse sieht nicht richtig aus.',
  'auth/invalid-credential': 'E-Mail oder Passwort stimmt nicht.',
  'auth/wrong-password': 'E-Mail oder Passwort stimmt nicht.',
  'auth/user-not-found': 'E-Mail oder Passwort stimmt nicht.',
  'auth/user-disabled': 'Dieses Konto ist deaktiviert.',
  'auth/too-many-requests': 'Zu viele Versuche. Warte kurz und probier es noch mal.',
  'auth/network-request-failed': 'Keine Verbindung zu Firebase.',
  // Beide Codes bedeuten dasselbe: in der Firebase Console fehlt unter
  // Authentication der aktivierte Anbieter "E-Mail/Passwort".
  'auth/operation-not-allowed':
    'Anmeldung per E-Mail und Passwort ist im Firebase-Projekt nicht aktiviert.',
  'auth/configuration-not-found':
    'Anmeldung per E-Mail und Passwort ist im Firebase-Projekt nicht aktiviert ' +
    '(Firebase Console → Authentication → Sign-in method).',
};

function toMessage(error: unknown): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error ? String(error.code) : '';
  if (MESSAGES[code]) return MESSAGES[code];
  return error instanceof Error ? error.message : 'Anmeldung fehlgeschlagen.';
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>(
    isFirebaseConfigured ? 'loading' : 'unavailable',
  );
  const [email, setEmail] = useState<string | null>(null);

  useEffect(() => {
    if (!isFirebaseConfigured) return;
    // Firebase stellt die Sitzung aus dem lokalen Speicher wieder her — bis der
    // erste Aufruf kommt, weiss niemand, ob jemand angemeldet ist.
    return onAuthStateChanged(getAuthClient(), (user) => {
      setEmail(user?.email ?? null);
      setStatus(user ? 'signed-in' : 'signed-out');
    });
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      status,
      email,
      async signIn(mail, password) {
        try {
          await signInWithEmailAndPassword(getAuthClient(), mail, password);
        } catch (error) {
          throw new Error(toMessage(error));
        }
      },
      async signOut() {
        await firebaseSignOut(getAuthClient());
      },
    }),
    [status, email],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
