import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Camera,
  Check,
  Edit3,
  GraduationCap,
  LogOut,
  MapPin,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import { Avatar } from '../components/Avatar';
import { Button } from '../components/Button';
import { SupabaseStatusBanner } from '../components/SupabaseStatusBanner';
import { VerificationBadge } from '../components/VerificationBadge';
import { SENEGAL_REGIONS } from '../config/senegal';
import { isSupabaseConfigured } from '../configuration/supabase';
import { supabaseProfileService } from '../services';
import { AppRoute, AuthSessionUser, UserProfile } from '../types';

interface ProfilePageProps {
  profile: UserProfile;
  authUser: AuthSessionUser | null;
  onUpdateProfile?: (updated: UserProfile) => void;
  onLogout: () => void;
  onNavigate: (route: AppRoute) => void;
}

const ALLOWED_AVATAR_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_AVATAR_BYTES = 3 * 1024 * 1024;

export const ProfilePage: React.FC<ProfilePageProps> = ({
  profile,
  authUser,
  onUpdateProfile,
  onLogout,
  onNavigate,
}) => {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [avatarFeedback, setAvatarFeedback] = useState('');
  const avatarInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const regionName =
    SENEGAL_REGIONS.find((r) => r.id === profile.regionId)?.name ?? profile.regionId;

  const clearPendingAvatar = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(null);
    setPreviewUrl(null);
    if (avatarInputRef.current) avatarInputRef.current.value = '';
  };

  const handleSelectAvatar = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAvatarFeedback('');

    if (!ALLOWED_AVATAR_TYPES.includes(file.type)) {
      setAvatarFeedback('Format d’image non pris en charge (JPG, PNG ou WebP uniquement).');
      e.target.value = '';
      return;
    }

    if (file.size > MAX_AVATAR_BYTES) {
      setAvatarFeedback('La photo de profil ne doit pas dépasser 3 Mo.');
      e.target.value = '';
      return;
    }

    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleUploadAvatar = async () => {
    if (!selectedFile) return;
    setAvatarFeedback('');

    if (!isSupabaseConfigured || !authUser) {
      setAvatarFeedback(
        !isSupabaseConfigured
          ? 'Configuration Supabase en attente : le téléversement d’avatar nécessite VITE_SUPABASE_URL et VITE_SUPABASE_ANON_KEY.'
          : 'Connecte-toi pour enregistrer ton avatar sur Supabase.'
      );
      return;
    }

    setUploadingAvatar(true);
    const uploadRes = await supabaseProfileService.uploadOptionalAvatar(authUser.id, selectedFile);
    if (!uploadRes.ok || !uploadRes.data) {
      setUploadingAvatar(false);
      setAvatarFeedback(uploadRes.errorMessage ?? 'Échec du téléversement de la photo.');
      return;
    }

    const saveRes = await supabaseProfileService.updateProfile(authUser.id, {
      avatarUrl: uploadRes.data.publicUrl,
    });
    setUploadingAvatar(false);

    if (!saveRes.ok || !saveRes.data) {
      setAvatarFeedback(saveRes.errorMessage ?? 'Impossible de sauvegarder l’avatar.');
      return;
    }

    onUpdateProfile?.(saveRes.data);
    clearPendingAvatar();
  };

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      <SupabaseStatusBanner compact />

      <div className="rounded-3xl overflow-hidden bg-white dark:bg-[#1D1730] sf-card-shadow border border-[#8650CF]/12 dark:border-white/10">
        <div className="h-32 sm:h-40 sf-gradient-primary relative overflow-hidden">
          <div className="absolute inset-0 sf-gradient-hero-wash opacity-40" />
          <div
            aria-hidden="true"
            className="absolute -right-10 -top-10 w-44 h-44 rounded-full bg-white/10 blur-xl"
          />
          <div
            aria-hidden="true"
            className="absolute left-1/4 -bottom-12 w-36 h-36 rounded-full bg-[#FFD66B]/20 blur-xl"
          />
        </div>

        <div className="px-5 sm:px-7 pb-6">
          <div className="-mt-12 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="flex items-end gap-4">
              <div className="relative">
                <Avatar
                  name={`${profile.firstName} ${profile.lastName}`}
                  src={previewUrl ?? profile.avatarUrl}
                  size="xl"
                  className="ring-4 ring-white dark:ring-[#1D1730]"
                />
                <label
                  htmlFor="profile-page-avatar-upload"
                  title="Changer la photo de profil"
                  className="absolute -bottom-1 -right-1 w-10 h-10 rounded-full bg-[#8650CF] text-white flex items-center justify-center shadow-md ring-2 ring-white dark:ring-[#1D1730] cursor-pointer hover:bg-[#6B36B8] transition-colors"
                >
                  <Camera className="w-4 h-4" />
                  <input
                    ref={avatarInputRef}
                    id="profile-page-avatar-upload"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleSelectAvatar}
                    className="sr-only"
                  />
                </label>
              </div>
              <div className="pb-1">
                <h2 className="font-display font-extrabold text-2xl text-[#29233A] dark:text-white">
                  {`${profile.firstName} ${profile.lastName}`.trim() || 'Profil à compléter'}
                </h2>
                <p className="text-sm font-medium text-[#655E7A] dark:text-[#B6ACC9]">
                  @{profile.handle}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {selectedFile && (
                <>
                  <Button
                    size="sm"
                    disabled={uploadingAvatar}
                    leftIcon={<Check className="w-4 h-4" />}
                    onClick={() => void handleUploadAvatar()}
                  >
                    {uploadingAvatar ? 'Envoi...' : 'Enregistrer la photo'}
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={uploadingAvatar}
                    leftIcon={<X className="w-4 h-4" />}
                    onClick={clearPendingAvatar}
                  >
                    Retirer
                  </Button>
                </>
              )}
              <Button
                variant="secondary"
                size="sm"
                leftIcon={<Edit3 className="w-4 h-4" />}
                onClick={() => onNavigate('profile-setup')}
              >
                Modifier le profil
              </Button>
              {authUser && (
                <Button
                  variant="ghost"
                  size="sm"
                  leftIcon={<LogOut className="w-4 h-4" />}
                  onClick={onLogout}
                >
                  Déconnexion
                </Button>
              )}
            </div>
          </div>

          {avatarFeedback && (
            <div
              role="alert"
              className="mt-4 rounded-2xl bg-[#F47C98]/15 border border-[#F47C98]/40 px-3.5 py-2.5 text-xs font-medium text-[#B4234D] dark:text-[#FF9EB5] flex items-start gap-2"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{avatarFeedback}</span>
            </div>
          )}

          <div className="mt-6 grid sm:grid-cols-3 gap-3.5 text-sm">
            <div className="rounded-2xl bg-[#FFF9FC] dark:bg-[#261E3D] p-4 border border-[#8650CF]/12 dark:border-white/10 space-y-1.5">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#655E7A] dark:text-[#B6ACC9]">
                <GraduationCap className="w-4 h-4 text-[#8650CF] dark:text-[#B994F2]" />
                <span>Établissement & Classe</span>
              </div>
              <p className="font-bold text-[#29233A] dark:text-white leading-snug">
                {profile.declaredSchoolName}
              </p>
              <p className="text-xs text-[#655E7A] dark:text-[#B6ACC9]">
                {profile.level} · {profile.className}
              </p>
              <VerificationBadge status={profile.schoolVerificationStatus} />
            </div>

            <div className="rounded-2xl bg-[#FFF9FC] dark:bg-[#261E3D] p-4 border border-[#8650CF]/12 dark:border-white/10 space-y-1.5">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#655E7A] dark:text-[#B6ACC9]">
                <MapPin className="w-4 h-4 text-[#F47C98]" />
                <span>Localisation</span>
              </div>
              <p className="font-bold text-[#29233A] dark:text-white">{profile.city}</p>
              <p className="text-xs text-[#655E7A] dark:text-[#B6ACC9]">Région de {regionName}</p>
            </div>

            <div className="rounded-2xl bg-[#FFF9FC] dark:bg-[#261E3D] p-4 border border-[#8650CF]/12 dark:border-white/10 space-y-1.5">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#655E7A] dark:text-[#B6ACC9]">
                <Users className="w-4 h-4 text-[#58B9F5]" />
                <span>Réseau scolaire</span>
              </div>
              <p className="font-bold text-[#29233A] dark:text-white tabular-nums">
                {profile.friendsCount} amis
              </p>
              <button
                type="button"
                onClick={() => onNavigate('friends')}
                className="text-xs font-semibold text-[#8650CF] dark:text-[#B994F2] hover:underline cursor-pointer rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8650CF]"
              >
                Voir la liste d’amis →
              </button>
            </div>
          </div>

          <div className="mt-5 space-y-4">
            <div>
              <h3 className="font-display font-bold text-sm text-[#29233A] dark:text-white mb-1">
                À propos de moi
              </h3>
              <p className="text-sm text-[#655E7A] dark:text-[#B6ACC9] leading-relaxed">
                {profile.bio || 'Aucune biographie renseignée pour le moment.'}
              </p>
            </div>

            <div>
              <h3 className="font-display font-bold text-sm text-[#29233A] dark:text-white mb-2">
                Centres d’intérêt
              </h3>
              <p className="text-sm text-[#655E7A] dark:text-[#B6ACC9]">
                {profile.interests.length > 0
                  ? profile.interests.join(' · ')
                  : 'Aucun centre d’intérêt sélectionné.'}
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="rounded-3xl bg-white dark:bg-[#1D1730] p-5 sf-card-shadow border border-[#8650CF]/12 dark:border-white/10 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-[#75D8B2]/20 text-[#15805A] dark:text-[#75D8B2] flex items-center justify-center shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <p className="text-sm font-bold text-[#29233A] dark:text-white">
              {profile.privacyDefaults.isPrivateProfile
                ? 'Profil privé par défaut activé'
                : 'Profil visible par les élèves de la plateforme'}
            </p>
            <p className="text-xs text-[#655E7A] dark:text-[#B6ACC9]">
              Tes coordonnées personnelles (téléphone, e-mail, date de naissance) ne sont jamais exposées publiquement.
            </p>
          </div>
        </div>
        <Button variant="ghost" size="sm" onClick={() => onNavigate('settings')}>
          Gérer
        </Button>
      </div>
    </div>
  );
};
