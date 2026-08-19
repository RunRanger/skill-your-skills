import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Box, CircularProgress, Stack, Typography } from '@mui/material';
import { FIREBASE_CONFIG, isFirebaseConfigured } from '../lib/firebase';
import { FirebaseBackend } from './firebaseBackend';
import { LocalBackend } from './localBackend';
import type { Backend } from './backend';
import { BackendContext, type BackendStatus } from './backendContext';

/**
 * Firestore wiederholt fehlgeschlagene Anfragen still im Hintergrund, statt
 * abzubrechen. Ohne dieses Limit haengt die App bei falscher Config oder ohne
 * Netz dauerhaft im Ladezustand, anstatt in den localStorage-Fallback zu gehen.
 */
const CONNECT_TIMEOUT_MS = 8000;

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout>;
  const limit = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error(`Keine Antwort innerhalb von ${ms / 1000} s.`)), ms);
  });
  return Promise.race([promise, limit]).finally(() => clearTimeout(timer));
}

export function BackendProvider({ children }: { children: ReactNode }) {
  const [backend, setBackend] = useState<Backend | null>(null);
  const [status, setStatus] = useState<BackendStatus>('loading');
  const [error, setError] = useState<string | null>(null);
  const [revision, setRevision] = useState(0);
  const bump = useCallback(() => setRevision((r) => r + 1), []);
  const startedRef = useRef(false);

  useEffect(() => {
    if (startedRef.current) return;
    startedRef.current = true;

    // Bewusst ohne cancelled-Flag: der StrictMode-Doppellauf wird ueber
    // startedRef abgefangen, ein Abbruch im Cleanup wuerde den Start blockieren.
    void (async () => {
      if (isFirebaseConfigured) {
        try {
          // `init()` liest die Templates und ist damit zugleich der
          // Verbindungscheck: falsche Projekt-ID oder gesperrte Rules fallen
          // hier auf und nicht erst mitten in der Oberflaeche.
          const firebase = new FirebaseBackend();
          await withTimeout(firebase.init(), CONNECT_TIMEOUT_MS);
          console.info('[Firebase] verbunden →', FIREBASE_CONFIG.projectId);
          setBackend(firebase);
          setStatus('ready');
          return;
        } catch (e) {
          const message = e instanceof Error ? e.message : String(e);
          console.warn('[Backend] Firebase nicht nutzbar, Fallback auf localStorage:', message);
          setError(message);
        }
      } else {
        setError('VITE_FIREBASE_API_KEY und VITE_FIREBASE_PROJECT_ID sind nicht gesetzt.');
      }

      const local = new LocalBackend();
      await local.init();
      setBackend(local);
      setStatus('fallback');
    })();
  }, []);

  useEffect(() => {
    if (!backend) return;
    return backend.subscribe(() => bump());
  }, [backend, bump]);

  const value = useMemo(
    () => (backend ? { backend, status, error, reload: bump, revision } : null),
    [backend, status, error, bump, revision],
  );

  if (!value) {
    return (
      <Box sx={{ display: 'grid', placeItems: 'center', minHeight: '100vh' }}>
        <Stack spacing={2} sx={{ alignItems: 'center' }}>
          <CircularProgress />
          <Typography color="text.secondary">Verbinde mit Firebase …</Typography>
        </Stack>
      </Box>
    );
  }

  return <BackendContext.Provider value={value}>{children}</BackendContext.Provider>;
}
