/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useNavigation } from './hooks/useNavigation';
import { useTheme } from './hooks/useTheme';
import { AppShellLayout } from './layouts/AppShellLayout';
import { PublicLayout } from './layouts/PublicLayout';
import { AdminPage } from './pages/AdminPage';
import { DiscoverPage } from './pages/DiscoverPage';
import { ForgotPasswordPage } from './pages/ForgotPasswordPage';
import { FriendsPage } from './pages/FriendsPage';
import { FutureSchoolPage } from './pages/FutureSchoolPage';
import { GroupsPage } from './pages/GroupsPage';
import { LoginPage } from './pages/LoginPage';
import { MessagesPage } from './pages/MessagesPage';
import { NotificationsPage } from './pages/NotificationsPage';
import { ProfilePage } from './pages/ProfilePage';
import { ProfileSetupPage } from './pages/ProfileSetupPage';
import { PublicHomePage } from './pages/PublicHomePage';
import { RegisterPage } from './pages/RegisterPage';
import { SettingsPage } from './pages/SettingsPage';
import { SplashEntryPage } from './pages/SplashEntryPage';
import { UserHomePage } from './pages/UserHomePage';
import { SENEGAL_SCHOOLS } from './config/senegal';
import { supabaseAuthService, supabaseProfileService } from './services';
import { DEFAULT_PREVIEW_PROFILE } from './services/previewData';
import { AppRoute, AuthSessionUser, UserProfile } from './types';

const PUBLIC_ROUTES: AppRoute[] = [
  'public-home',
  'register',
  'login',
  'forgot-password',
  'profile-setup',
];

function buildInitialAuthProfile(
  user: AuthSessionUser,
  registrationDraft: Partial<UserProfile> | null
): UserProfile {
  const firstName = (user.firstName ?? registrationDraft?.firstName ?? '').trim();
  const lastName = (user.lastName ?? registrationDraft?.lastName ?? '').trim();
  const handleBase = `${firstName}${lastName.slice(0, 1)}`.replace(/\s+/g, '');
  const handle = handleBase
    ? `${handleBase}_${user.id.slice(0, 4)}`
    : `eleve_${user.id.slice(0, 6)}`;

  return {
    id: user.id,
    firstName,
    lastName,
    handle,
    birthDate: user.birthDate ?? registrationDraft?.birthDate,
    consentAcknowledged:
      user.consentAcknowledged ?? registrationDraft?.consentAcknowledged ?? false,
    avatarUrl: user.avatarUrl,
    regionId: 'dakar',
    city: 'Dakar',
    declaredSchoolName: SENEGAL_SCHOOLS[0]?.name ?? 'Lycée Lamine Guèye',
    schoolVerificationStatus: 'declared',
    level: 'Terminale',
    className: 'Tle S1',
    bio: '',
    interests: [],
    friendsCount: 0,
    isMinor: registrationDraft?.isMinor ?? true,
    privacyDefaults: {
      profileVisibility: 'school_and_friends',
      isPrivateProfile: true,
      showContactInfo: false,
      allowMessageRequestsFromNonFriends: true,
      hidePhoneAndEmail: true,
    },
  };
}

export default function App() {
  const { currentRoute, navigate, goBack } = useNavigation('public-home');
  const { theme, toggleTheme } = useTheme();
  const [profile, setProfile] = useState<UserProfile>(DEFAULT_PREVIEW_PROFILE);
  const [authUser, setAuthUser] = useState<AuthSessionUser | null>(null);
  const registrationDraftRef = useRef<Partial<UserProfile> | null>(null);
  const previousAuthUserIdRef = useRef<string | null>(null);
  const [selectedChatPartnerId, setSelectedChatPartnerId] = useState<string | null>(null);
  const [discoverSearchQuery, setDiscoverSearchQuery] = useState<string>('');
  const [showEntrySplash, setShowEntrySplash] = useState(true);

  useEffect(() => {
    let active = true;

    const hydrateProfile = async (user: AuthSessionUser | null) => {
      if (!active) return;
      const hadAuthUser = previousAuthUserIdRef.current !== null;
      previousAuthUserIdRef.current = user?.id ?? null;
      setAuthUser(user);

      if (!user) {
        if (hadAuthUser) {
          setProfile(DEFAULT_PREVIEW_PROFILE);
        }
        return;
      }

      const res = await supabaseProfileService.getCurrentProfile(user.id);
      if (!active) return;

      if (res.ok && res.data) {
        setProfile(res.data);
      } else {
        setProfile((prev) =>
          prev.id === user.id ? prev : buildInitialAuthProfile(user, registrationDraftRef.current)
        );
      }
    };

    supabaseAuthService.getCurrentSessionUser().then(hydrateProfile);
    const unsubscribe = supabaseAuthService.onAuthStateChange(hydrateProfile);

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  const handleSyncDraftProfile = (patch: Partial<UserProfile>) => {
    registrationDraftRef.current = { ...(registrationDraftRef.current ?? {}), ...patch };
    setProfile((prev) => ({ ...prev, ...patch }));
  };

  const handleOpenChat = (partnerId: string) => {
    setSelectedChatPartnerId(partnerId);
    navigate('messages');
  };

  const handleOpenDiscover = (initialQuery: string) => {
    setDiscoverSearchQuery(initialQuery);
    navigate('discover');
  };

  const handleLogout = async () => {
    await supabaseAuthService.logout();
    previousAuthUserIdRef.current = null;
    registrationDraftRef.current = null;
    setAuthUser(null);
    setSelectedChatPartnerId(null);
    setDiscoverSearchQuery('');
    setProfile(DEFAULT_PREVIEW_PROFILE);
    navigate('public-home');
  };

  const renderMainApp = () => {
    if (PUBLIC_ROUTES.includes(currentRoute)) {
      return (
        <PublicLayout
          currentRoute={currentRoute}
          onNavigate={navigate}
          theme={theme}
          onToggleTheme={toggleTheme}
        >
          {currentRoute === 'public-home' && <PublicHomePage onNavigate={navigate} />}
          {currentRoute === 'register' && (
            <RegisterPage
              onNavigate={navigate}
              onSyncDraftProfile={handleSyncDraftProfile}
            />
          )}
          {currentRoute === 'login' && <LoginPage onNavigate={navigate} />}
          {currentRoute === 'forgot-password' && <ForgotPasswordPage onNavigate={navigate} />}
          {currentRoute === 'profile-setup' && (
            <ProfileSetupPage
              profile={profile}
              authUser={authUser}
              onSaveProfile={setProfile}
              onNavigate={navigate}
            />
          )}
        </PublicLayout>
      );
    }

    return (
      <AppShellLayout
        currentRoute={currentRoute}
        onNavigate={navigate}
        onBack={goBack}
        theme={theme}
        onToggleTheme={toggleTheme}
        profile={profile}
        authUser={authUser}
        onLogout={handleLogout}
      >
        {currentRoute === 'feed' && (
          <UserHomePage
            profile={profile}
            authUser={authUser}
            onNavigate={navigate}
            onOpenChat={handleOpenChat}
            onOpenDiscover={handleOpenDiscover}
          />
        )}
        {currentRoute === 'discover' && (
          <DiscoverPage
            authUser={authUser}
            initialQuery={discoverSearchQuery}
            onClearInitialQuery={() => setDiscoverSearchQuery('')}
            onNavigate={navigate}
          />
        )}
        {currentRoute === 'profile' && (
          <ProfilePage
            profile={profile}
            authUser={authUser}
            onUpdateProfile={setProfile}
            onLogout={handleLogout}
            onNavigate={navigate}
          />
        )}
        {currentRoute === 'friends' && (
          <FriendsPage
            initialTab="friends"
            authUser={authUser}
            onNavigate={navigate}
            onOpenChat={handleOpenChat}
          />
        )}
        {currentRoute === 'friend-requests' && (
          <FriendsPage
            initialTab="requests"
            authUser={authUser}
            onNavigate={navigate}
            onOpenChat={handleOpenChat}
          />
        )}
        {currentRoute === 'messages' && (
          <MessagesPage
            initialTab="conversations"
            authUser={authUser}
            initialPartnerId={selectedChatPartnerId}
            onClearInitialPartner={() => setSelectedChatPartnerId(null)}
          />
        )}
        {currentRoute === 'message-requests' && (
          <MessagesPage
            initialTab="requests"
            authUser={authUser}
            initialPartnerId={selectedChatPartnerId}
            onClearInitialPartner={() => setSelectedChatPartnerId(null)}
          />
        )}
        {currentRoute === 'groups' && (
          <GroupsPage profile={profile} authUser={authUser} onNavigate={navigate} />
        )}
        {currentRoute === 'future-school' && (
          <FutureSchoolPage profile={profile} authUser={authUser} />
        )}
        {currentRoute === 'notifications' && (
          <NotificationsPage authUser={authUser} onNavigate={navigate} />
        )}
        {currentRoute === 'settings' && (
          <SettingsPage
            profile={profile}
            authUser={authUser}
            onUpdateProfile={setProfile}
            onLogout={handleLogout}
            theme={theme}
            onToggleTheme={toggleTheme}
            onNavigate={navigate}
          />
        )}
        {currentRoute === 'admin' && <AdminPage authUser={authUser} onNavigate={navigate} />}
      </AppShellLayout>
    );
  };

  return (
    <AnimatePresence mode="wait">
      {showEntrySplash ? (
        <SplashEntryPage
          key="entry-splash"
          onComplete={() => setShowEntrySplash(false)}
        />
      ) : (
        <motion.div
          key="main-app"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
        >
          {renderMainApp()}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
