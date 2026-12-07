import React, { useEffect, useState } from 'react';
import {
  Lock,
  Bell,
  User,
  Ban,
  HelpCircle,
  Info,
  ChevronRight,
  ShieldCheck,
  LogOut,
  Trash2,
} from 'lucide-react';
import { Avatar } from '../components/Avatar';
import { Button } from '../components/Button';
import { SupabaseStatusBanner } from '../components/SupabaseStatusBanner';
import { ThemeToggle } from '../components/ThemeToggle';
import { isSupabaseConfigured } from '../configuration/supabase';
import { ThemeMode } from '../hooks/useTheme';
import { supabaseProfileService, supabaseSafetyService } from '../services';
import { AppRoute, AuthSessionUser, SafetyRecordItem, UserProfile } from '../types';

interface SettingsPageProps {
  profile: UserProfile;
  authUser: AuthSessionUser | null;
  onUpdateProfile: (next: UserProfile) => void;
  onLogout: () => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onNavigate: (route: AppRoute) => void;
}

export const SettingsPage: React.FC<SettingsPageProps> = ({
  profile,
  authUser,
  onUpdateProfile,
  onLogout,
  theme,
  onToggleTheme,
  onNavigate,
}) => {
  const [openSection, setOpenSection] = useState<'privacy' | 'safety' | 'help' | 'about' | null>(
    'privacy'
  );
  const [savingPrivacy, setSavingPrivacy] = useState(false);
  const [privacyFeedback, setPrivacyFeedback] = useState('');
  const [safetyRecords, setSafetyRecords] = useState<SafetyRecordItem[]>([]);
  const [loadingSafety, setLoadingSafety] = useState(false);

  useEffect(() => {
    if (!isSupabaseConfigured || !authUser) {
      setSafetyRecords([]);
      return;
    }
    let active = true;
    setLoadingSafety(true);
    supabaseSafetyService.listMySafetyRecords().then((res) => {
      if (!active) return;
      setLoadingSafety(false);
      if (res.ok && res.data) {
        setSafetyRecords(res.data);
      }
    });
    return () => {
      active = false;
    };
  }, [authUser]);

  const togglePrivacyFlag = async (
    key: 'isPrivateProfile' | 'allowMessageRequestsFromNonFriends' | 'hidePhoneAndEmail'
  ) => {
    const nextPrivacy = {
      ...profile.privacyDefaults,
      [key]: !profile.privacyDefaults[key],
    };
    if (key === 'hidePhoneAndEmail') {
      nextPrivacy.showContactInfo = !nextPrivacy.hidePhoneAndEmail;
    }

    const optimistic: UserProfile = {
      ...profile,
      privacyDefaults: nextPrivacy,
    };
    onUpdateProfile(optimistic);

    if (isSupabaseConfigured && authUser) {
      setSavingPrivacy(true);
      setPrivacyFeedback('');
      const res = await supabaseProfileService.updateProfile(authUser.id, {
        privacyDefaults: nextPrivacy,
      });
      setSavingPrivacy(false);
      if (res.ok && res.data) {
        onUpdateProfile(res.data);
        setPrivacyFeedback('Préférences enregistrées dans Supabase.');
      } else {
        setPrivacyFeedback(res.errorMessage ?? 'Erreur lors de la sauvegarde.');
      }
    }
  };

  const handleUnblock = async (recordId: string) => {
    const res = await supabaseSafetyService.unblockRecord(recordId);
    if (res.ok) {
      setSafetyRecords((prev) => prev.filter((item) => item.id !== recordId));
    }
  };

  const blockedRecords = safetyRecords.filter((r) => r.actionType === 'block');

  return (
    <div className="max-w-2xl mx-auto space-y-5">
      <div>
        <h2 className="font-display font-extrabold text-2xl text-[#29233A] dark:text-white">
          Paramètres
        </h2>
        <p className="text-sm text-[#655E7A] dark:text-[#B6ACC9]">
          Confidentialité par défaut, sécurité des mineurs et préférences d’affichage.
        </p>
      </div>

      <SupabaseStatusBanner />

      {/* Carte profil */}
      <div className="rounded-3xl bg-white dark:bg-[#1D1730] p-4 sm:p-5 sf-card-shadow border border-[#8650CF]/12 dark:border-white/10 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3.5 min-w-0">
          <Avatar
            name={`${profile.firstName} ${profile.lastName}`}
            src={profile.avatarUrl}
            size="lg"
          />
          <div className="min-w-0">
            <h3 className="font-display font-bold text-lg text-[#29233A] dark:text-white truncate">
              {profile.firstName} {profile.lastName}
            </h3>
            <p className="text-xs text-[#655E7A] dark:text-[#B6ACC9]">
              @{profile.handle} · {authUser ? 'Connecté' : 'Mode aperçu'}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('profile-setup')}
          className="min-h-[44px] px-4 rounded-full bg-[#F7F1FA] dark:bg-[#261E3D] text-xs font-bold text-[#8650CF] dark:text-[#B994F2] hover:bg-[#8650CF] hover:text-white transition-colors cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8650CF]"
        >
          Modifier
        </button>
      </div>

      <div className="rounded-3xl bg-white dark:bg-[#1D1730] sf-card-shadow border border-[#8650CF]/12 dark:border-white/10 divide-y divide-[#8650CF]/10 dark:divide-white/10 overflow-hidden">
        {/* Confidentialité */}
        <div>
          <button
            type="button"
            aria-expanded={openSection === 'privacy'}
            onClick={() => setOpenSection(openSection === 'privacy' ? null : 'privacy')}
            className="w-full min-h-[60px] p-4 sm:p-5 flex items-center justify-between gap-3 hover:bg-[#FFF9FC] dark:hover:bg-[#261E3D]/60 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#8650CF]"
          >
            <span className="flex items-center gap-3.5">
              <span className="w-10 h-10 rounded-2xl bg-[#FFD66B]/25 dark:bg-[#FFD66B]/20 text-[#9A6B00] dark:text-[#FFD66B] flex items-center justify-center shrink-0">
                <Lock className="w-5 h-5" />
              </span>
              <span className="font-display font-bold text-sm sm:text-base text-[#29233A] dark:text-white">
                Confidentialité
              </span>
            </span>
            <ChevronRight
              className={`w-4 h-4 text-[#655E7A] dark:text-[#B6ACC9] transition-transform ${
                openSection === 'privacy' ? 'rotate-90' : ''
              }`}
            />
          </button>

          {openSection === 'privacy' && (
            <div className="px-5 pb-5 space-y-3 text-sm">
              <label className="flex items-center justify-between gap-4 p-3 rounded-2xl bg-[#FFF9FC] dark:bg-[#261E3D] cursor-pointer">
                <span className="text-xs sm:text-sm text-[#29233A] dark:text-[#F9F5FF]">
                  Garder mon profil privé par défaut (recommandé pour les mineurs)
                </span>
                <input
                  type="checkbox"
                  checked={profile.privacyDefaults.isPrivateProfile}
                  onChange={() => togglePrivacyFlag('isPrivateProfile')}
                  disabled={savingPrivacy}
                  className="w-4 h-4 accent-[#8650CF]"
                />
              </label>

              <label className="flex items-center justify-between gap-4 p-3 rounded-2xl bg-[#FFF9FC] dark:bg-[#261E3D] cursor-pointer">
                <span className="text-xs sm:text-sm text-[#29233A] dark:text-[#F9F5FF]">
                  Masquer mon téléphone et mon e-mail par défaut
                </span>
                <input
                  type="checkbox"
                  checked={profile.privacyDefaults.hidePhoneAndEmail}
                  onChange={() => togglePrivacyFlag('hidePhoneAndEmail')}
                  disabled={savingPrivacy}
                  className="w-4 h-4 accent-[#8650CF]"
                />
              </label>

              <label className="flex items-center justify-between gap-4 p-3 rounded-2xl bg-[#FFF9FC] dark:bg-[#261E3D] cursor-pointer">
                <span className="text-xs sm:text-sm text-[#29233A] dark:text-[#F9F5FF]">
                  Filtrer les messages des non-amis dans « Demandes »
                </span>
                <input
                  type="checkbox"
                  checked={profile.privacyDefaults.allowMessageRequestsFromNonFriends}
                  onChange={() => togglePrivacyFlag('allowMessageRequestsFromNonFriends')}
                  disabled={savingPrivacy}
                  className="w-4 h-4 accent-[#8650CF]"
                />
              </label>

              {privacyFeedback && (
                <p className="text-xs font-semibold text-[#15805A] dark:text-[#75D8B2]">
                  {privacyFeedback}
                </p>
              )}
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={() => onNavigate('notifications')}
          className="w-full min-h-[60px] p-4 sm:p-5 flex items-center justify-between gap-3 hover:bg-[#FFF9FC] dark:hover:bg-[#261E3D]/60 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#8650CF]"
        >
          <span className="flex items-center gap-3.5">
            <span className="w-10 h-10 rounded-2xl bg-[#F47C98]/18 dark:bg-[#F47C98]/20 text-[#D13B66] dark:text-[#F47C98] flex items-center justify-center shrink-0">
              <Bell className="w-5 h-5" />
            </span>
            <span className="font-display font-bold text-sm sm:text-base text-[#29233A] dark:text-white">
              Notifications
            </span>
          </span>
          <ChevronRight className="w-4 h-4 text-[#655E7A] dark:text-[#B6ACC9]" />
        </button>

        <button
          type="button"
          onClick={() => onNavigate('profile')}
          className="w-full min-h-[60px] p-4 sm:p-5 flex items-center justify-between gap-3 hover:bg-[#FFF9FC] dark:hover:bg-[#261E3D]/60 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#8650CF]"
        >
          <span className="flex items-center gap-3.5">
            <span className="w-10 h-10 rounded-2xl bg-[#58B9F5]/18 dark:bg-[#58B9F5]/20 text-[#1B7EC2] dark:text-[#58B9F5] flex items-center justify-center shrink-0">
              <User className="w-5 h-5" />
            </span>
            <span className="font-display font-bold text-sm sm:text-base text-[#29233A] dark:text-white">
              Compte et sécurité
            </span>
          </span>
          <ChevronRight className="w-4 h-4 text-[#655E7A] dark:text-[#B6ACC9]" />
        </button>

        <div>
          <button
            type="button"
            aria-expanded={openSection === 'safety'}
            onClick={() => setOpenSection(openSection === 'safety' ? null : 'safety')}
            className="w-full min-h-[60px] p-4 sm:p-5 flex items-center justify-between gap-3 hover:bg-[#FFF9FC] dark:hover:bg-[#261E3D]/60 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#8650CF]"
          >
            <span className="flex items-center gap-3.5">
              <span className="w-10 h-10 rounded-2xl bg-[#F47C98]/15 dark:bg-[#F47C98]/20 text-[#C82854] dark:text-[#FF9EB5] flex items-center justify-center shrink-0">
                <Ban className="w-5 h-5" />
              </span>
              <span className="font-display font-bold text-sm sm:text-base text-[#29233A] dark:text-white">
                Blocage / Signalement ({blockedRecords.length})
              </span>
            </span>
            <ChevronRight
              className={`w-4 h-4 text-[#655E7A] dark:text-[#B6ACC9] transition-transform ${
                openSection === 'safety' ? 'rotate-90' : ''
              }`}
            />
          </button>

          {openSection === 'safety' && (
            <div className="px-5 pb-5 text-xs sm:text-sm text-[#655E7A] dark:text-[#B6ACC9] space-y-2.5">
              {loadingSafety ? (
                <p>Chargement de tes éléments bloqués...</p>
              ) : blockedRecords.length === 0 ? (
                <p>
                  Aucun utilisateur bloqué pour le moment. Tu peux bloquer ou signaler un élève depuis sa fiche ou la messagerie.
                </p>
              ) : (
                <div className="space-y-2">
                  {blockedRecords.map((rec) => (
                    <div
                      key={rec.id}
                      className="flex items-center justify-between gap-3 rounded-2xl bg-[#FFF9FC] dark:bg-[#261E3D] p-3"
                    >
                      <span className="font-semibold text-[#29233A] dark:text-white truncate">
                        {rec.reportedTargetLabel || rec.reportedUserId}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleUnblock(rec.id)}
                        className="min-h-[36px] px-2 inline-flex items-center gap-1 text-xs font-bold text-[#8650CF] dark:text-[#B994F2] hover:underline cursor-pointer shrink-0 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8650CF]"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Débloquer</span>
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        <div>
          <button
            type="button"
            aria-expanded={openSection === 'help'}
            onClick={() => setOpenSection(openSection === 'help' ? null : 'help')}
            className="w-full min-h-[60px] p-4 sm:p-5 flex items-center justify-between gap-3 hover:bg-[#FFF9FC] dark:hover:bg-[#261E3D]/60 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#8650CF]"
          >
            <span className="flex items-center gap-3.5">
              <span className="w-10 h-10 rounded-2xl bg-[#75D8B2]/20 text-[#15805A] dark:text-[#75D8B2] flex items-center justify-center shrink-0">
                <HelpCircle className="w-5 h-5" />
              </span>
              <span className="font-display font-bold text-sm sm:text-base text-[#29233A] dark:text-white">
                Aide & Support
              </span>
            </span>
            <ChevronRight
              className={`w-4 h-4 text-[#655E7A] dark:text-[#B6ACC9] transition-transform ${
                openSection === 'help' ? 'rotate-90' : ''
              }`}
            />
          </button>

          {openSection === 'help' && (
            <div className="px-5 pb-5 text-xs sm:text-sm text-[#655E7A] dark:text-[#B6ACC9] space-y-2">
              <p>
                Besoin d’aide ou envie de signaler un contenu inapproprié ? Utilise le bouton de signalement présent sur chaque fiche élève, publication ou discussion pour alerter l’équipe de modération.
              </p>
            </div>
          )}
        </div>

        <div>
          <button
            type="button"
            aria-expanded={openSection === 'about'}
            onClick={() => setOpenSection(openSection === 'about' ? null : 'about')}
            className="w-full min-h-[60px] p-4 sm:p-5 flex items-center justify-between gap-3 hover:bg-[#FFF9FC] dark:hover:bg-[#261E3D]/60 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#8650CF]"
          >
            <span className="flex items-center gap-3.5">
              <span className="w-10 h-10 rounded-2xl bg-[#58B9F5]/18 dark:bg-[#58B9F5]/20 text-[#1B7EC2] dark:text-[#58B9F5] flex items-center justify-center shrink-0">
                <Info className="w-5 h-5" />
              </span>
              <span className="font-display font-bold text-sm sm:text-base text-[#29233A] dark:text-white">
                À propos
              </span>
            </span>
            <ChevronRight
              className={`w-4 h-4 text-[#655E7A] dark:text-[#B6ACC9] transition-transform ${
                openSection === 'about' ? 'rotate-90' : ''
              }`}
            />
          </button>

          {openSection === 'about' && (
            <div className="px-5 pb-5 text-xs sm:text-sm text-[#655E7A] dark:text-[#B6ACC9] space-y-2">
              <p className="flex items-start gap-2">
                <Info className="w-4 h-4 text-[#8650CF] shrink-0 mt-0.5" />
                <span>
                  SCHOOLFRIENDS — L’amitié commence ici ! Plateforme dédiée aux collèges et lycées des 14 régions du Sénégal.
                </span>
              </p>
            </div>
          )}
        </div>

        <div className="min-h-[60px] p-4 sm:p-5 flex items-center justify-between gap-3">
          <span className="flex items-center gap-3.5">
            <span className="w-10 h-10 rounded-2xl bg-[#8650CF]/15 dark:bg-[#8650CF]/20 text-[#8650CF] dark:text-[#B994F2] flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </span>
            <span className="font-display font-bold text-sm sm:text-base text-[#29233A] dark:text-white">
              Apparence (Clair / Sombre)
            </span>
          </span>
          <ThemeToggle theme={theme} onToggle={onToggleTheme} showLabel />
        </div>
      </div>

      {/* Bandeau SCHOOLFRIENDS — Une plateforme 100% Sénégalaise fidèle à image_3.jpg (écran 12) */}
      <div className="rounded-3xl sf-gradient-primary text-white p-5 sf-card-shadow flex items-center gap-4">
        <span
          className="inline-flex h-7 w-11 rounded-md overflow-hidden shrink-0 ring-2 ring-white/25"
          aria-hidden="true"
        >
          <span className="w-1/3 bg-[#00853F]" />
          <span className="w-1/3 bg-[#FDEF42] flex items-center justify-center text-[10px] text-[#00853F] font-bold">
            ★
          </span>
          <span className="w-1/3 bg-[#E31B23]" />
        </span>
        <div>
          <p className="font-display font-extrabold text-base tracking-tight">
            SCHOOLFRIENDS
          </p>
          <p className="text-xs sm:text-sm text-white/90 font-medium">
            Une plateforme 100% Sénégalaise ❤️
          </p>
        </div>
      </div>

      {authUser && (
        <Button
          variant="danger"
          fullWidth
          leftIcon={<LogOut className="w-4 h-4" />}
          onClick={onLogout}
        >
          Se déconnecter de SCHOOLFRIENDS
        </Button>
      )}
    </div>
  );
};
