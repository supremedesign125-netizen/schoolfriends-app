import React from 'react';
import {
  Home,
  Search,
  Users,
  UserPlus,
  MessageCircle,
  MailQuestion,
  Layers,
  GraduationCap,
  Bell,
  User,
  Settings,
  ShieldCheck,
  ArrowLeft,
  LogOut,
} from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { ThemeToggle } from '../components/ThemeToggle';
import { VerificationBadge } from '../components/VerificationBadge';
import { DESKTOP_SIDEBAR_ITEMS } from '../config/navigation';
import { ThemeMode } from '../hooks/useTheme';
import { AppRoute, AuthSessionUser, UserProfile } from '../types';
import { Avatar } from '../components/Avatar';

interface DesktopSidebarProps {
  currentRoute: AppRoute;
  onNavigate: (route: AppRoute) => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
  profile: UserProfile;
  authUser?: AuthSessionUser | null;
  onLogout?: () => void;
}

const ROUTE_ICONS: Record<string, React.ReactNode> = {
  feed: <Home className="w-4 h-4" />,
  discover: <Search className="w-4 h-4" />,
  friends: <Users className="w-4 h-4" />,
  'friend-requests': <UserPlus className="w-4 h-4" />,
  messages: <MessageCircle className="w-4 h-4" />,
  'message-requests': <MailQuestion className="w-4 h-4" />,
  groups: <Layers className="w-4 h-4" />,
  'future-school': <GraduationCap className="w-4 h-4" />,
  notifications: <Bell className="w-4 h-4" />,
  profile: <User className="w-4 h-4" />,
  settings: <Settings className="w-4 h-4" />,
  admin: <ShieldCheck className="w-4 h-4" />,
};

export const DesktopSidebar: React.FC<DesktopSidebarProps> = ({
  currentRoute,
  onNavigate,
  theme,
  onToggleTheme,
  profile,
  authUser,
  onLogout,
}) => {
  const coreItems = DESKTOP_SIDEBAR_ITEMS.filter((i) => i.section === 'core');
  const communityItems = DESKTOP_SIDEBAR_ITEMS.filter((i) => i.section === 'community');
  const systemItems = DESKTOP_SIDEBAR_ITEMS.filter((i) => i.section === 'system');

  const renderGroup = (title: string, items: typeof DESKTOP_SIDEBAR_ITEMS) => (
    <div className="space-y-1">
      <p className="px-3 pb-1 text-[11px] font-bold tracking-wider uppercase text-[#655E7A]/80 dark:text-[#B6ACC9]/70">
        {title}
      </p>
      {items.map((item) => {
        const active = currentRoute === item.route;
        return (
          <button
            key={item.route}
            type="button"
            onClick={() => onNavigate(item.route)}
            aria-current={active ? 'page' : undefined}
            className={`w-full min-h-[44px] px-3.5 py-2 rounded-2xl flex items-center justify-between gap-2 text-sm font-semibold transition-all duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8650CF] ${
              active
                ? 'sf-gradient-primary text-white shadow-md shadow-[#8650CF]/25'
                : 'text-[#29233A] dark:text-[#F9F5FF] hover:bg-[#F7F1FA] dark:hover:bg-[#261E3D]'
            }`}
          >
            <span className="flex items-center gap-3 truncate">
              <span
                className={
                  active
                    ? 'text-white shrink-0'
                    : 'text-[#8650CF] dark:text-[#B994F2] shrink-0'
                }
              >
                {ROUTE_ICONS[item.route]}
              </span>
              <span className="truncate">{item.label}</span>
            </span>
            {item.badgeCount ? (
              <span
                className={`text-xs font-bold tabular-nums px-2 py-0.5 rounded-full shrink-0 ${
                  active
                    ? 'bg-white/20 text-white'
                    : 'bg-[#F47C98]/15 text-[#C82854] dark:text-[#FF9EB5]'
                }`}
              >
                {item.badgeCount}
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );

  return (
    <aside className="hidden lg:flex lg:flex-col lg:w-72 lg:shrink-0 lg:sticky lg:top-0 lg:h-screen border-r border-[#8650CF]/12 dark:border-white/10 bg-white/95 dark:bg-[#1D1730] px-4 py-5">
      <div className="flex items-center justify-between gap-2 pb-4 border-b border-[#8650CF]/10 dark:border-white/10">
        <button
          type="button"
          onClick={() => onNavigate('feed')}
          className="flex items-center gap-2.5 cursor-pointer rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8650CF]"
        >
          <BrandLogo size="sm" />
        </button>
        <ThemeToggle theme={theme} onToggle={onToggleTheme} />
      </div>

      <div className="flex-1 overflow-y-auto py-4 space-y-5 pr-1">
        {renderGroup('Espace élève', coreItems)}
        {renderGroup('Communauté & Avenir', communityItems)}
        {renderGroup('Compte & Modération', systemItems)}
      </div>

      <div className="pt-3 border-t border-[#8650CF]/10 dark:border-white/10 space-y-2">
        <button
          type="button"
          onClick={() => onNavigate('profile')}
          className="w-full p-2.5 rounded-2xl bg-[#FFF9FC] dark:bg-[#261E3D] border border-[#8650CF]/14 dark:border-white/10 flex items-center gap-3 text-left hover:border-[#8650CF]/40 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8650CF]"
        >
          <Avatar
            name={`${profile.firstName} ${profile.lastName}`}
            src={profile.avatarUrl}
            size="sm"
          />
          <div className="min-w-0 flex-1 space-y-0.5">
            <p className="text-sm font-bold text-[#29233A] dark:text-white truncate">
              {profile.firstName} {profile.lastName}
            </p>
            <p className="text-xs text-[#655E7A] dark:text-[#B6ACC9] truncate">
              {profile.declaredSchoolName}
            </p>
          </div>
          <VerificationBadge status={profile.schoolVerificationStatus} compact />
        </button>

        <button
          type="button"
          onClick={() => onNavigate('public-home')}
          className="w-full min-h-[40px] px-3 rounded-xl flex items-center gap-2 text-xs font-semibold text-[#655E7A] dark:text-[#B6ACC9] hover:text-[#8650CF] dark:hover:text-[#B994F2] hover:bg-[#8650CF]/8 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8650CF]"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Retour à l’accueil public</span>
        </button>

        {authUser && onLogout && (
          <button
            type="button"
            onClick={onLogout}
            className="w-full min-h-[40px] px-3 rounded-xl flex items-center gap-2 text-xs font-semibold text-[#B4234D] dark:text-[#FF9EB5] hover:bg-[#F47C98]/15 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F47C98]"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Se déconnecter</span>
          </button>
        )}
      </div>
    </aside>
  );
};
