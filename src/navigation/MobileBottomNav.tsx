import React from 'react';
import { Home, Search, Users, MessageCircle, User } from 'lucide-react';
import { MOBILE_BOTTOM_TABS } from '../config/navigation';
import { AppRoute } from '../types';

interface MobileBottomNavProps {
  currentRoute: AppRoute;
  onNavigate: (route: AppRoute) => void;
}

const TAB_ICONS: Record<string, React.ReactNode> = {
  feed: <Home className="w-5 h-5" />,
  discover: <Search className="w-5 h-5" />,
  friends: <Users className="w-5 h-5" />,
  messages: <MessageCircle className="w-5 h-5" />,
  profile: <User className="w-5 h-5" />,
};

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({
  currentRoute,
  onNavigate,
}) => {
  const isTabActive = (route: AppRoute) => {
    if (route === 'friends' && currentRoute === 'friend-requests') return true;
    if (route === 'messages' && currentRoute === 'message-requests') return true;
    return currentRoute === route;
  };

  return (
    <nav
      aria-label="Navigation principale mobile"
      className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-[#1D1730]/95 backdrop-blur-md border-t border-[#8650CF]/15 dark:border-white/10"
    >
      <div className="grid grid-cols-5 h-16 max-w-lg mx-auto px-1">
        {MOBILE_BOTTOM_TABS.map((tab) => {
          const active = isTabActive(tab.route);
          return (
            <button
              key={tab.route}
              type="button"
              onClick={() => onNavigate(tab.route)}
              aria-current={active ? 'page' : undefined}
              className={`relative min-h-[44px] flex flex-col items-center justify-center gap-0.5 rounded-xl transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8650CF] ${
                active
                  ? 'text-[#8650CF] dark:text-[#B994F2]'
                  : 'text-[#655E7A] dark:text-[#B6ACC9] hover:text-[#29233A] dark:hover:text-white'
              }`}
            >
              {active && (
                <span
                  aria-hidden="true"
                  className="absolute top-0.5 w-6 h-0.5 rounded-full sf-gradient-primary"
                />
              )}
              <span className="relative">
                {TAB_ICONS[tab.route]}
                {tab.badgeCount ? (
                  <span className="absolute -top-1 -right-2 min-w-[16px] h-4 px-1 rounded-full bg-[#F47C98] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                    {tab.badgeCount}
                  </span>
                ) : null}
              </span>
              <span className="text-[11px] font-semibold tracking-tight whitespace-nowrap truncate max-w-full px-1">
                {tab.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
