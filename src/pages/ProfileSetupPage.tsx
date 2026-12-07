import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Camera,
  CheckCircle2,
  Info,
  PlusCircle,
  User,
} from 'lucide-react';
import { Avatar } from '../components/Avatar';
import { BrandLogo } from '../components/BrandLogo';
import { Button } from '../components/Button';
import { SelectField, TextField } from '../components/FormFields';
import { SupabaseStatusBanner } from '../components/SupabaseStatusBanner';
import {
  SCHOOL_LEVELS,
  SENEGAL_REGIONS,
  SENEGAL_SCHOOLS,
  STUDENT_INTERESTS,
} from '../config/senegal';
import { isSupabaseConfigured } from '../configuration/supabase';
import { supabaseProfileService, supabaseSchoolService } from '../services';
import {
  AppRoute,
  AuthSessionUser,
  School,
  SchoolLevel,
  SenegalRegionId,
  UserProfile,
} from '../types';

interface ProfileSetupPageProps {
  profile: UserProfile;
  authUser: AuthSessionUser | null;
  onSaveProfile: (updated: UserProfile) => void;
  onNavigate: (route: AppRoute) => void;
}

export const ProfileSetupPage: React.FC<ProfileSetupPageProps> = ({
  profile,
  authUser,
  onSaveProfile,
  onNavigate,
}) => {
  const [firstName, setFirstName] = useState(
    profile.firstName || authUser?.firstName || ''
  );
  const [lastName, setLastName] = useState(
    profile.lastName || authUser?.lastName || ''
  );
  const [avatarUrl, setAvatarUrl] = useState<string | undefined>(
    profile.avatarUrl || authUser?.avatarUrl
  );
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [regionId, setRegionId] = useState<SenegalRegionId>(profile.regionId);
  const [city, setCity] = useState(profile.city);
  const [declaredSchoolName, setDeclaredSchoolName] = useState(profile.declaredSchoolName);
  const [regionSchools, setRegionSchools] = useState<School[]>(() =>
    SENEGAL_SCHOOLS.filter((s) => s.regionId === profile.regionId)
  );
  const [isProposingSchool, setIsProposingSchool] = useState(false);
  const [customSchoolName, setCustomSchoolName] = useState('');
  const [customSchoolType, setCustomSchoolType] = useState<'Collège' | 'Lycée'>('Lycée');
  const [level, setLevel] = useState<SchoolLevel>(profile.level);
  const [className, setClassName] = useState(profile.className);
  const [bio, setBio] = useState(profile.bio);
  const [interests, setInterests] = useState<string[]>(profile.interests);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [savedMode, setSavedMode] = useState<'supabase' | 'local' | null>(null);
  const [proposalNotice, setProposalNotice] = useState('');

  const lastHydratedKeyRef = useRef<string>('');

  useEffect(() => {
    const hydrationKey = [
      profile.id,
      profile.firstName,
      profile.lastName,
      profile.avatarUrl ?? '',
      profile.regionId,
      profile.city,
      profile.declaredSchoolName,
      profile.level,
      profile.className,
      authUser?.id ?? '',
      authUser?.firstName ?? '',
      authUser?.lastName ?? '',
      authUser?.avatarUrl ?? '',
    ].join('|');

    if (lastHydratedKeyRef.current === hydrationKey) return;
    lastHydratedKeyRef.current = hydrationKey;

    setFirstName(profile.firstName || authUser?.firstName || '');
    setLastName(profile.lastName || authUser?.lastName || '');
    setAvatarUrl(profile.avatarUrl || authUser?.avatarUrl);
    setRegionId(profile.regionId);
    setCity(profile.city);
    setDeclaredSchoolName(profile.declaredSchoolName);
    setLevel(profile.level);
    setClassName(profile.className);
    setBio(profile.bio);
    setInterests(profile.interests);
  }, [profile, authUser]);

  useEffect(() => {
    let active = true;
    supabaseSchoolService.listSchoolsByRegion(regionId).then((schools) => {
      if (!active) return;
      setRegionSchools(schools.length > 0 ? schools : SENEGAL_SCHOOLS);
    });
    return () => {
      active = false;
    };
  }, [regionId]);

  const selectedRegion = useMemo(
    () => SENEGAL_REGIONS.find((r) => r.id === regionId) ?? SENEGAL_REGIONS[0],
    [regionId]
  );

  const availableClasses = useMemo(() => {
    return SCHOOL_LEVELS.find((l) => l.level === level)?.classes ?? ['Tle S1'];
  }, [level]);

  const handleRegionChange = (nextRegionId: SenegalRegionId) => {
    setRegionId(nextRegionId);
    const regionObj = SENEGAL_REGIONS.find((r) => r.id === nextRegionId);
    if (regionObj) {
      setCity(regionObj.cities[0] ?? '');
    }
    const firstSchool = SENEGAL_SCHOOLS.find((s) => s.regionId === nextRegionId);
    if (firstSchool && !isProposingSchool) {
      setDeclaredSchoolName(firstSchool.name);
    }
  };

  const handleLevelChange = (nextLevel: SchoolLevel) => {
    setLevel(nextLevel);
    const levelObj = SCHOOL_LEVELS.find((l) => l.level === nextLevel);
    if (levelObj && levelObj.classes.length > 0) {
      setClassName(levelObj.classes[0]);
    }
  };

  const handlePhotoSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');

    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
      setError('Format d’image non pris en charge (JPG, PNG ou WebP uniquement).');
      e.target.value = '';
      return;
    }

    if (file.size > 3 * 1024 * 1024) {
      setError('La photo de profil ne doit pas dépasser 3 Mo.');
      e.target.value = '';
      return;
    }

    setSelectedFile(file);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setAvatarUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleRemovePhoto = () => {
    setSelectedFile(null);
    setAvatarUrl(undefined);
    const input = document.getElementById('profile-photo-upload') as HTMLInputElement | null;
    if (input) input.value = '';
  };

  const toggleInterest = (interest: string) => {
    setInterests((prev) =>
      prev.includes(interest) ? prev.filter((item) => item !== interest) : [...prev, interest]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSavedMode(null);
    setProposalNotice('');

    const trimmedFirstName = firstName.trim();
    const trimmedLastName = lastName.trim();
    if (!trimmedFirstName || !trimmedLastName) {
      setError('Indique ton prénom et ton nom pour enregistrer ton profil.');
      return;
    }

    const finalSchool = isProposingSchool ? customSchoolName.trim() : declaredSchoolName.trim();
    if (!finalSchool) {
      setError('Indique ou propose le nom de ton établissement scolaire.');
      return;
    }

    const sanitizedHandleBase = `${trimmedFirstName}${trimmedLastName.slice(0, 1)}`.replace(
      /\s+/g,
      ''
    );
    const computedHandle =
      profile.handle && !profile.handle.startsWith('eleve_')
        ? profile.handle
        : authUser
          ? `${sanitizedHandleBase}_${authUser.id.slice(0, 4)}`
          : sanitizedHandleBase;

    setLoading(true);
    let finalAvatarUrl = avatarUrl;

    if (isSupabaseConfigured && authUser) {
      if (selectedFile) {
        const uploadRes = await supabaseProfileService.uploadOptionalAvatar(
          authUser.id,
          selectedFile
        );
        if (!uploadRes.ok) {
          setLoading(false);
          setError(uploadRes.errorMessage ?? 'Échec du téléversement de la photo.');
          return;
        }
        if (uploadRes.data) {
          finalAvatarUrl = uploadRes.data.publicUrl;
        }
      }

      if (isProposingSchool) {
        const proposalRes = await supabaseSchoolService.proposeMissingSchool({
          name: finalSchool,
          type: customSchoolType,
          regionId,
          city,
        });
        if (proposalRes.ok) {
          setProposalNotice(
            `Proposition « ${finalSchool} » envoyée pour examen sans bloquer ton profil.`
          );
        }
      }

      const saveRes = await supabaseProfileService.updateProfile(authUser.id, {
        ...profile,
        firstName: trimmedFirstName,
        lastName: trimmedLastName,
        handle: computedHandle,
        avatarUrl: finalAvatarUrl,
        regionId,
        city,
        declaredSchoolName: finalSchool,
        level,
        className,
        bio: bio.trim(),
        interests,
      });

      setLoading(false);
      if (!saveRes.ok || !saveRes.data) {
        setError(saveRes.errorMessage ?? 'Impossible d’enregistrer le profil sur Supabase.');
        return;
      }

      onSaveProfile(saveRes.data);
      setSavedMode('supabase');
      return;
    }

    // Mode aperçu local si Supabase n'est pas configuré ou utilisateur non connecté
    const updated: UserProfile = {
      ...profile,
      firstName: trimmedFirstName,
      lastName: trimmedLastName,
      handle: computedHandle,
      avatarUrl: finalAvatarUrl,
      regionId,
      city,
      declaredSchoolName: finalSchool,
      schoolVerificationStatus: 'declared',
      level,
      className,
      bio: bio.trim(),
      interests,
    };
    onSaveProfile(updated);
    setLoading(false);
    setSavedMode('local');
  };

  return (
    <div className="sf-gradient-hero-wash py-8 sm:py-12 px-4">
      <div className="max-w-2xl mx-auto rounded-3xl overflow-hidden bg-white dark:bg-[#1D1730] sf-card-shadow border border-[#8650CF]/15 dark:border-white/10">
        <div className="sf-gradient-primary px-6 py-4 text-white flex items-center justify-between">
          <button
            type="button"
            onClick={() => onNavigate(authUser ? 'profile' : 'public-home')}
            className="min-h-[44px] -ml-2 px-2 rounded-xl inline-flex items-center gap-1.5 text-xs font-semibold text-white/95 hover:text-white hover:bg-white/12 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{authUser ? 'Mon profil' : 'Accueil'}</span>
          </button>
          <span className="text-xs font-semibold text-white/95">7. Configuration de mon profil</span>
        </div>
        <div className="h-1 bg-[#8650CF]/15 dark:bg-white/10">
          <div className="h-full w-full sf-gradient-cta transition-all duration-300" />
        </div>

        <div className="p-6 sm:p-8 space-y-6">
          <div className="text-center space-y-2">
            <BrandLogo size="sm" />
            <h1 className="font-display font-extrabold text-2xl text-[#29233A] dark:text-white pt-1">
              Configuration de mon profil
            </h1>
            <p className="text-sm text-[#655E7A] dark:text-[#B6ACC9]">
              Pour mieux te connecter avec les élèves de ta région et de ta classe.
            </p>
          </div>

          <SupabaseStatusBanner />

          {isSupabaseConfigured && !authUser && (
            <div className="rounded-2xl bg-[#F7F1FA] dark:bg-[#261E3D] border border-[#8650CF]/20 p-3.5 text-xs text-[#655E7A] dark:text-[#B6ACC9] flex items-center justify-between gap-3">
              <span>Connecte-toi pour enregistrer ton profil directement sur PostgreSQL.</span>
              <button
                type="button"
                onClick={() => onNavigate('login')}
                className="font-bold text-[#8650CF] hover:underline shrink-0 cursor-pointer"
              >
                Se connecter
              </button>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="flex flex-col items-center gap-3">
              <div className="relative">
                <Avatar
                  name={`${firstName} ${lastName}`.trim() || 'Élève'}
                  src={avatarUrl}
                  size="xl"
                />
                <label
                  htmlFor="profile-photo-upload"
                  className="absolute -bottom-1 -right-1 w-10 h-10 rounded-full bg-[#8650CF] text-white flex items-center justify-center shadow-md ring-2 ring-white dark:ring-[#1D1730] cursor-pointer hover:bg-[#6B36B8] transition-colors"
                  title="Ajouter une photo facultative"
                >
                  <Camera className="w-4 h-4" />
                  <input
                    id="profile-photo-upload"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handlePhotoSelect}
                    className="sr-only"
                  />
                </label>
              </div>
              <p className="text-xs text-[#655E7A] dark:text-[#B6ACC9]">
                Photo de profil facultative (JPG, PNG ou WebP, max 3 Mo)
              </p>
              {(selectedFile || avatarUrl) && (
                <button
                  type="button"
                  onClick={handleRemovePhoto}
                  className="text-xs font-semibold text-[#C82854] hover:underline cursor-pointer"
                >
                  Retirer la photo
                </button>
              )}
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <TextField
                id="setup-firstname"
                label="Prénom"
                placeholder="Ton prénom"
                leftIcon={<User className="w-4 h-4" />}
                value={firstName}
                onChange={(e) => {
                  setFirstName(e.target.value);
                  if (error) setError('');
                }}
                required
              />
              <TextField
                id="setup-lastname"
                label="Nom"
                placeholder="Ton nom de famille"
                leftIcon={<User className="w-4 h-4" />}
                value={lastName}
                onChange={(e) => {
                  setLastName(e.target.value);
                  if (error) setError('');
                }}
                required
              />
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <SelectField
                id="setup-region"
                label="Région"
                value={regionId}
                onChange={(e) => handleRegionChange(e.target.value as SenegalRegionId)}
                options={SENEGAL_REGIONS.map((r) => ({ value: r.id, label: r.name }))}
              />

              <SelectField
                id="setup-city"
                label="Ville"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                options={selectedRegion.cities.map((c) => ({ value: c, label: c }))}
              />
            </div>

            <div className="rounded-2xl bg-[#FFF9FC] dark:bg-[#261E3D] p-4 border border-[#8650CF]/15 dark:border-white/10 space-y-3">
              {!isProposingSchool ? (
                <SelectField
                  id="setup-school"
                  label="Établissement (déclaré)"
                  value={declaredSchoolName}
                  onChange={(e) => setDeclaredSchoolName(e.target.value)}
                  options={regionSchools.map((s) => ({
                    value: s.name,
                    label: `${s.name} (${s.city})`,
                  }))}
                />
              ) : (
                <div className="space-y-3">
                  <TextField
                    id="setup-custom-school"
                    label="Proposer un établissement absent de la liste"
                    placeholder="Ex. CEM Thiaroye Gare ou Lycée de..."
                    value={customSchoolName}
                    onChange={(e) => setCustomSchoolName(e.target.value)}
                  />
                  <SelectField
                    id="setup-custom-type"
                    label="Type d’établissement"
                    value={customSchoolType}
                    onChange={(e) => setCustomSchoolType(e.target.value as 'Collège' | 'Lycée')}
                    options={[
                      { value: 'Collège', label: 'Collège (CEM)' },
                      { value: 'Lycée', label: 'Lycée' },
                    ]}
                  />
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setIsProposingSchool((v) => !v);
                    setError('');
                  }}
                  className="min-h-[36px] inline-flex items-center gap-1.5 text-xs font-bold text-[#8650CF] dark:text-[#B994F2] hover:underline cursor-pointer rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8650CF]"
                >
                  <PlusCircle className="w-4 h-4" />
                  <span>
                    {isProposingSchool
                      ? 'Choisir dans la liste des établissements'
                      : 'Mon établissement est absent — le proposer'}
                  </span>
                </button>

                <span className="inline-flex items-center gap-1 text-[11px] text-[#655E7A] dark:text-[#B6ACC9]">
                  <Info className="w-3.5 h-3.5 text-[#8650CF] dark:text-[#B994F2] shrink-0" />
                  <span>Statut : Établissement déclaré (distinct d’une vérification officielle)</span>
                </span>
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <SelectField
                id="setup-level"
                label="Niveau"
                value={level}
                onChange={(e) => handleLevelChange(e.target.value as SchoolLevel)}
                options={SCHOOL_LEVELS.map((l) => ({
                  value: l.level,
                  label: `${l.level} (${l.cycle})`,
                }))}
              />

              <SelectField
                id="setup-class"
                label="Classe"
                value={className}
                onChange={(e) => setClassName(e.target.value)}
                options={availableClasses.map((c) => ({ value: c, label: c }))}
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="setup-bio"
                  className="block text-sm font-semibold text-[#29233A] dark:text-[#F9F5FF]"
                >
                  Biographie
                </label>
                <span className="text-xs text-[#655E7A] dark:text-[#B6ACC9] tabular-nums">
                  {bio.length} / 220
                </span>
              </div>
              <textarea
                id="setup-bio"
                rows={3}
                maxLength={220}
                placeholder="Parle de tes matières préférées, de tes projets ou de tes passions..."
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                className="w-full rounded-2xl bg-white dark:bg-[#261E3D] px-4 py-3 text-sm text-[#29233A] dark:text-[#F9F5FF] placeholder:text-[#655E7A]/60 border border-[#8650CF]/20 dark:border-white/15 focus:outline-none focus:ring-2 focus:ring-[#8650CF]/40 focus:border-[#8650CF]"
              />
            </div>

            <div className="space-y-2.5">
              <p className="text-sm font-semibold text-[#29233A] dark:text-[#F9F5FF]">
                Mes centres d’intérêt ({interests.length} sélectionnés)
              </p>
              <div className="flex flex-wrap gap-2">
                {STUDENT_INTERESTS.map((interest) => {
                  const selected = interests.includes(interest);
                  return (
                    <button
                      key={interest}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => toggleInterest(interest)}
                      className={`min-h-[40px] px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8650CF] ${
                        selected
                          ? 'bg-[#8650CF] text-white shadow-sm shadow-[#8650CF]/25'
                          : 'bg-[#F7F1FA] dark:bg-[#261E3D] text-[#29233A] dark:text-[#F9F5FF] border border-[#8650CF]/15 dark:border-white/12 hover:border-[#8650CF]/60'
                      }`}
                    >
                      {interest}
                    </button>
                  );
                })}
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-2xl bg-[#F47C98]/15 border border-[#F47C98]/40 p-3.5 flex items-start gap-2 text-xs font-semibold text-[#B4234D] dark:text-[#FF9EB5]"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {savedMode && (
              <div className="rounded-2xl bg-[#75D8B2]/18 border border-[#75D8B2]/45 p-4 space-y-3">
                <div className="flex items-start gap-2.5 text-sm text-[#15805A] dark:text-[#75D8B2]">
                  <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <p>
                      {savedMode === 'supabase'
                        ? 'Profil enregistré dans Supabase PostgreSQL avec succès !'
                        : 'Profil mis à jour en aperçu local (connexion Supabase en attente).'}
                    </p>
                    {proposalNotice && <p className="text-xs font-semibold">{proposalNotice}</p>}
                  </div>
                </div>
                <Button fullWidth onClick={() => onNavigate('feed')}>
                  Accéder à mon espace élève
                </Button>
              </div>
            )}

            <Button type="submit" variant="primary" size="lg" fullWidth disabled={loading}>
              {loading ? 'Enregistrement...' : 'Enregistrer mon profil'}
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
};
