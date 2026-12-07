import React from 'react';
import { ArrowLeft, Bell, Search, Settings } from 'lucide-react';
import { ROUTE_TITLES } from '../config/navigation';
import { CompactBrandMark } from '../components/BrandLogo';
import { ThemeToggle } from '../components/ThemeToggle';
import { ThemeMode } from '../hooks/useTheme';
import { AppRoute } from '../types';

interface MobileTopBarProps {
  currentRoute: AppRoute;
  onNavigate: (route: AppRoute) => void;
  onBack: () => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
}

export const MobileTopBar: React.FC<MobileTopBarProps> = ({
  currentRoute,
  onNavigate,
  onBack,
  theme,
  onToggleTheme,
}) => {
  const isFeedRoot = currentRoute === 'feed';

  return (
    <header className="lg:hidden sticky top-0 z-30 sf-gradient-primary text-white shadow-md shadow-[#8650CF]/20">
      <div className="h-14 px-3 sm:px-4 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          {isFeedRoot ? (
            <CompactBrandMark size={30} className="ring-2 ring-white/40 rounded-xl shrink-0" />
          ) : (
            <button
              type="button"
              onClick={onBack}
              aria-label="Retour"
              className="min-h-[44px] min-w-[44px] -ml-1.5 flex items-center justify-center rounded-xl hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
          )}
          <h1 className="font-display font-extrabold text-base tracking-tight truncate">
            {ROUTE_TITLES[currentRoute]}
          </h1>
        </div>

        <div className="flex items-center gap-0.5 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('discover')}
            aria-label="Rechercher un élève"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white transition-colors cursor-pointer"
          >
            <Search className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={() => onNavigate('notifications')}
            aria-label="Notifications"
            className="relative min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white transition-colors cursor-pointer"
          >
            <Bell className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={() => onNavigate('settings')}
            aria-label="Paramètres"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white transition-colors cursor-pointer"
          >
            <Settings className="w-5 h-5" />
          </button>
          <ThemeToggle theme={theme} onToggle={onToggleTheme} tone="on-primary" />
        </div>
      </div>
    </header>
  );
};
