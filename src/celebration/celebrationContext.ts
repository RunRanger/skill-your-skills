import { createContext, useContext } from 'react';

export interface CelebrateOptions {
  skillTitle: string;
  newLevel: number;
}

export interface CelebrationContextValue {
  celebrate: (options: CelebrateOptions) => void;
  /** Solange eine Feier laeuft, zeigt das Header-Badge diesen (alten) Level. */
  frozenLevel: number | null;
  /** true fuer den Moment, in dem das alte Level weggesprengt wird. */
  badgeExploding: boolean;
  registerBadge: (element: HTMLElement | null) => void;
}

export const CelebrationContext = createContext<CelebrationContextValue | null>(null);

export function useCelebration(): CelebrationContextValue {
  const value = useContext(CelebrationContext);
  if (!value) throw new Error('useCelebration muss innerhalb von <CelebrationProvider> genutzt werden');
  return value;
}
