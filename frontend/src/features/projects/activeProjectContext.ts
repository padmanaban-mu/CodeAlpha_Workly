import { createContext, useContext } from 'react';

export interface ActiveProjectRef {
  id: string;
  name: string;
}

export interface ActiveProjectContextValue {
  activeProject: ActiveProjectRef | null;
  setActiveProject: (project: ActiveProjectRef | null) => void;
}

export const ActiveProjectContext = createContext<ActiveProjectContextValue | undefined>(undefined);

export function useActiveProject(): ActiveProjectContextValue {
  const ctx = useContext(ActiveProjectContext);
  if (!ctx) {
    throw new Error('useActiveProject must be used inside an ActiveProjectProvider.');
  }
  return ctx;
}
