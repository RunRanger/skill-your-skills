import { createContext, useContext } from 'react';
import type { Backend } from './backend';

export type BackendStatus = 'loading' | 'ready' | 'fallback';

export interface BackendContextValue {
  backend: Backend;
  status: BackendStatus;
  /** Grund fuer den Fallback auf localStorage, falls Firebase nicht ging. */
  error: string | null;
  reload: () => void;
  /** Erhoeht sich bei jeder Aenderung — Hooks nutzen das als Refetch-Trigger. */
  revision: number;
}

export const BackendContext = createContext<BackendContextValue | null>(null);

export function useBackend(): BackendContextValue {
  const value = useContext(BackendContext);
  if (!value) throw new Error('useBackend muss innerhalb von <BackendProvider> genutzt werden');
  return value;
}
