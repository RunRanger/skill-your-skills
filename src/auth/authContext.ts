import { createContext, useContext } from 'react';

/**
 * `unavailable` heisst: kein Firebase konfiguriert. Dann laeuft die App im
 * localStorage-Fallback, es gibt nichts zu schuetzen und der Admin-Bereich ist
 * ohne Anmeldung offen.
 */
export type AuthStatus = 'loading' | 'signed-in' | 'signed-out' | 'unavailable';

export interface AuthContextValue {
  status: AuthStatus;
  /** E-Mail des angemeldeten Admins, sonst null. */
  email: string | null;
  /** Wirft bei falschen Zugangsdaten einen Fehler mit lesbarer Meldung. */
  signIn(email: string, password: string): Promise<void>;
  signOut(): Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth(): AuthContextValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth muss innerhalb von <AuthProvider> genutzt werden');
  return value;
}
