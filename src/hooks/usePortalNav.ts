// 📁 src/hooks/usePortalNav.ts

import { useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import type { PortalView } from '../types';

export function usePortalNav() {
  const [searchParams, setSearchParams] = useSearchParams();

  const currentView = (searchParams.get('view') as PortalView) ?? 'dashboard';

  const navigate = useCallback(
    (view: PortalView, extra?: Record<string, string>) => {
      setSearchParams({ view, ...extra });
    },
    [setSearchParams]
  );

  const getParam = useCallback(
    (key: string) => searchParams.get(key),
    [searchParams]
  );

  return { currentView, navigate, getParam };
}
