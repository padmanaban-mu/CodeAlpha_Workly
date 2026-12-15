import { useCallback, useMemo, useState, type ReactNode } from 'react';
import {
  ActiveProjectContext,
  type ActiveProjectContextValue,
  type ActiveProjectRef,
} from './activeProjectContext';

/**
 * In-memory active project reference shared inside AppLayout so TopHeader breadcrumbs
 * display live backend project names without fixture lookups or extra API requests.
 */
export function ActiveProjectProvider({ children }: { children: ReactNode }) {
  const [activeProject, setActiveProjectState] = useState<ActiveProjectRef | null>(null);

  const setActiveProject = useCallback((project: ActiveProjectRef | null) => {
    setActiveProjectState((prev) => {
      if (prev?.id === project?.id && prev?.name === project?.name) {
        return prev;
      }
      return project;
    });
  }, []);

  const value = useMemo<ActiveProjectContextValue>(
    () => ({ activeProject, setActiveProject }),
    [activeProject, setActiveProject],
  );

  return (
    <ActiveProjectContext.Provider value={value}>{children}</ActiveProjectContext.Provider>
  );
}
