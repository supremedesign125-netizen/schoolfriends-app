import React from 'react';
import { DesktopSidebar } from '../navigation/DesktopSidebar';
import { MobileTopBar } from '../navigation/MobileTopBar';
import { MobileBottomNav } from '../navigation/MobileBottomNav';
import { ThemeMode } from '../hooks/useTheme';
import { AppRoute, AuthSessionUser, UserProfile } from '../types';

interface AppShellLayoutProps {
  currentRoute: AppRoute;
  onNavigate: (route: AppRoute) => void;
  onBack: () => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
  profile: UserProfile;
  authUser?: AuthSessionUser | null;
  onLogout?: () => void;
  children: React.ReactNode;
}

export const AppShellLayout: React.FC<AppShellLayoutProps> = ({
  currentRoute,
  onNavigate,
  onBack,
  theme,
  onToggleTheme,
  profile,
  authUser,
  onLogout,
  children,
}) => {
  return (
    <div className="min-h-screen flex bg-[#FFF9FC] dark:bg-[#141020] text-[#29233A] dark:text-[#F9F5FF]">
      <DesktopSidebar
        currentRoute={currentRoute}
        onNavigate={onNavigate}
        theme={theme}
        onToggleTheme={onToggleTheme}
        profile={profile}
        authUser={authUser}
        onLogout={onLogout}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        <MobileTopBar
          currentRoute={currentRoute}
          onNavigate={onNavigate}
          onBack={onBack}
          theme={theme}
          onToggleTheme={onToggleTheme}
        />

        <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-6 pb-24 lg:pb-12">
          {children}
        </main>
      </div>

      <MobileBottomNav currentRoute={currentRoute} onNavigate={onNavigate} />
    </div>
  );
};
