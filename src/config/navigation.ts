import { AppRoute } from '../types';

export interface NavItemConfig {
  route: AppRoute;
  label: string;
  shortLabel?: string;
  section: 'core' | 'community' | 'system';
  badgeCount?: number;
}

export const MOBILE_BOTTOM_TABS: NavItemConfig[] = [
  { route: 'feed', label: 'Accueil', section: 'core' },
  { route: 'discover', label: 'Découvrir', section: 'core' },
  { route: 'friends', label: 'Amis', section: 'core' },
  { route: 'messages', label: 'Messages', section: 'core', badgeCount: 2 },
  { route: 'profile', label: 'Profil', section: 'core' },
];

export const DESKTOP_SIDEBAR_ITEMS: NavItemConfig[] = [
  { route: 'feed', label: 'Accueil', section: 'core' },
  { route: 'discover', label: 'Découvrir des élèves', shortLabel: 'Découvrir', section: 'core' },
  { route: 'friends', label: 'Amis', section: 'core' },
  { route: 'friend-requests', label: "Demandes d'amitié", section: 'core', badgeCount: 3 },
  { route: 'messages', label: 'Messagerie', section: 'core', badgeCount: 2 },
  { route: 'message-requests', label: 'Demandes de messages', section: 'core', badgeCount: 2 },
  { route: 'groups', label: 'Groupes & Communautés', section: 'community' },
  { route: 'future-school', label: 'Mon futur établissement', section: 'community' },
  { route: 'notifications', label: 'Notifications', section: 'community', badgeCount: 4 },
  { route: 'profile', label: 'Mon profil', section: 'system' },
  { route: 'settings', label: 'Paramètres', section: 'system' },
  { route: 'admin', label: 'Administration', section: 'system' },
];

export const ROUTE_TITLES: Record<AppRoute, string> = {
  'public-home': 'SCHOOLFRIENDS',
  register: 'Créer un compte',
  login: 'Connexion',
  'forgot-password': 'Mot de passe oublié ?',
  'profile-setup': 'Configuration de mon profil',
  feed: 'SCHOOLFRIENDS',
  discover: 'Découvrir',
  profile: 'Profil élève',
  friends: 'Mes amis',
  'friend-requests': "Demandes d'amitié",
  messages: 'Messages',
  'message-requests': 'Demandes de messages',
  groups: 'Groupes & Mon futur établissement',
  'future-school': 'Mon futur établissement',
  notifications: 'Notifications',
  settings: 'Paramètres',
  admin: 'Administration',
};
