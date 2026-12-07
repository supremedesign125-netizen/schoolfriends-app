import { useCallback, useState } from 'react';
import { AppRoute } from '../types';

export function useNavigation(initialRoute: AppRoute = 'public-home') {
  const [currentRoute, setCurrentRoute] = useState<AppRoute>(initialRoute);
  const [history, setHistory] = useState<AppRoute[]>([initialRoute]);

  const navigate = useCallback((route: AppRoute) => {
    setCurrentRoute(route);
    setHistory((prev) => (prev[prev.length - 1] === route ? prev : [...prev, route]));
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  const goBack = useCallback(() => {
    setHistory((prev) => {
      if (prev.length <= 1) {
        setCurrentRoute('public-home');
        return ['public-home'];
      }
      const next = prev.slice(0, -1);
      setCurrentRoute(next[next.length - 1]);
      return next;
    });
  }, []);

  return { currentRoute, navigate, goBack, canGoBack: history.length > 1 };
}
