import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Box, CircularProgress, Stack, Typography } from '@mui/material';
import { isAppwriteConfigured, pingAppwrite } from '../lib/appwrite';
import { AppwriteBackend } from './appwriteBackend';
import { LocalBackend } from './localBackend';
import type { Backend } from './backend';
import { BackendContext, type BackendStatus } from './backendContext';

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
      if (isAppwriteConfigured) {
        // Verbindungscheck beim App-Start (taucht im Appwrite-Dashboard auf).
        await pingAppwrite();
        try {
          const appwrite = new AppwriteBackend();
          await appwrite.init();
          setBackend(appwrite);
          setStatus('ready');
          return;
        } catch (e) {
          const message = e instanceof Error ? e.message : String(e);
          console.warn('[Backend] Appwrite nicht nutzbar, Fallback auf localStorage:', message);
          setError(message);
        }
      } else {
        setError('VITE_APPWRITE_PROJECT_ID ist nicht gesetzt.');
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
          <Typography color="text.secondary">Verbinde mit Appwrite …</Typography>
        </Stack>
      </Box>
    );
  }

  return <BackendContext.Provider value={value}>{children}</BackendContext.Provider>;
}
