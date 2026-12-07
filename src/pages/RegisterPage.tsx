import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Info,
  Lock,
  Mail,
  ShieldCheck,
  Smartphone,
  User,
} from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { Button } from '../components/Button';
import { PasswordField, SegmentedToggle, TextField } from '../components/FormFields';
import { SupabaseStatusBanner } from '../components/SupabaseStatusBanner';
import { supabaseAuthService } from '../services';
import { AppRoute, UserProfile } from '../types';

interface RegisterPageProps {
  onNavigate: (route: AppRoute) => void;
  onSyncDraftProfile: (patch: Partial<UserProfile>) => void;
}

const GoogleMark: React.FC = () => (
  <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
    <path
      fill="#4285F4"
      d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
    />
    <path
      fill="#34A853"
      d="M12 24c3.3 0 6.08-1.09 8.1-2.96l-3.88-3.05c-1.1.74-2.51 1.18-4.22 1.18-3.24 0-5.99-2.19-6.97-5.14H1.03v3.14C3.05 21.18 7.21 24 12 24Z"
    />
    <path
      fill="#FBBC05"
      d="M5.03 14.03A7.2 7.2 0 0 1 4.65 12c0-.7.13-1.38.38-2.03V6.83H1.03A11.98 11.98 0 0 0 0 12c0 1.94.46 3.77 1.03 5.17l4-3.14Z"
    />
    <path
      fill="#EA4335"
      d="M12 4.75c1.8 0 3.41.62 4.68 1.84l3.51-3.51C18.07 1.19 15.3 0 12 0 7.21 0 3.05 2.82 1.03 6.83l4 3.14C6.01 6.94 8.76 4.75 12 4.75Z"
    />
  </svg>
);

function computeAge(dateStr: string): number | null {
  if (!dateStr) return null;
  const dob = new Date(dateStr);
  if (Number.isNaN(dob.getTime())) return null;
  const today = new Date();
  let age = today.getFullYear() - dob.getFullYear();
  const m = today.getMonth() - dob.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < dob.getDate())) {
    age--;
  }
  return age;
}

export const RegisterPage: React.FC<RegisterPageProps> = ({
  onNavigate,
  onSyncDraftProfile,
}) => {
  const [contactMethod, setContactMethod] = useState<'phone' | 'email'>('email');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [birthDate, setBirthDate] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [minorConsentConfirmed, setMinorConsentConfirmed] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [serverError, setServerError] = useState('');
  const [successInfo, setSuccessInfo] = useState<{
    requiresVerification: boolean;
  } | null>(null);

  const computedAge = useMemo(() => computeAge(birthDate), [birthDate]);
  const requiresMinorConsent = computedAge !== null && computedAge >= 13 && computedAge < 18;
  const isTooYoung = computedAge !== null && computedAge < 13;

  const validate = () => {
    const next: Record<string, string> = {};
    if (!firstName.trim()) next.firstName = 'Le prénom est requis.';
    if (!lastName.trim()) next.lastName = 'Le nom est requis.';
    if (!birthDate) {
      next.birthDate = 'La date de naissance est requise pour vérifier l’âge.';
    } else if (computedAge === null || computedAge < 13) {
      next.birthDate = "L’inscription est réservée aux élèves âgés d’au moins 13 ans.";
    } else if (computedAge > 25) {
      next.birthDate = 'Vérifie la date de naissance saisie (collège / lycée).';
    }

    if (contactMethod === 'phone') {
      const cleaned = phone.replace(/\s+/g, '');
      if (!/^(\+221)?7[05678]\d{7}$/.test(cleaned)) {
        next.phone =
          'Entre un numéro sénégalais valide (ex. 77 123 45 67 ou +221 77 123 45 67).';
      }
    } else {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
        next.email = 'Entre une adresse e-mail valide.';
      }
    }

    if (password.length < 8) {
      next.password = 'Le mot de passe doit contenir au moins 8 caractères.';
    }
    if (confirmPassword !== password) {
      next.confirmPassword = 'Les deux mots de passe ne correspondent pas.';
    }
    if (!acceptedTerms) {
      next.acceptedTerms = 'Tu dois accepter les conditions d’utilisation.';
    }
    if (requiresMinorConsent && !minorConsentConfirmed) {
      next.minorConsentConfirmed =
        'L’accord du parent ou tuteur légal est requis pour les élèves de moins de 18 ans.';
    }

    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError('');
    setSuccessInfo(null);

    if (!validate()) {
      return;
    }

    onSyncDraftProfile({
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      birthDate,
      consentAcknowledged: minorConsentConfirmed || acceptedTerms,
      handle: `${firstName.trim()}${lastName.trim().slice(0, 1)}`.replace(/\s+/g, ''),
      isMinor: computedAge !== null ? computedAge < 18 : true,
    });

    setLoading(true);
    const result = await supabaseAuthService.register({
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      birthDate,
      contactMethod,
      phone: contactMethod === 'phone' ? phone : undefined,
      email: contactMethod === 'email' ? email : undefined,
      password,
      acceptedTerms,
      minorConsentConfirmed: requiresMinorConsent ? minorConsentConfirmed : true,
    });
    setLoading(false);

    if (!result.ok || !result.data) {
      setServerError(
        result.errorMessage ?? 'Impossible de finaliser l’inscription pour le moment.'
      );
      return;
    }

    setSuccessInfo({ requiresVerification: result.data.requiresVerification });
  };

  const handleGoogleContinue = async () => {
    setServerError('');
    setGoogleLoading(true);
    const res = await supabaseAuthService.loginWithGoogle();
    setGoogleLoading(false);
    if (!res.ok) {
      setServerError(res.errorMessage ?? 'Inscription Google indisponible pour le moment.');
    }
  };

  return (
    <div className="sf-gradient-hero-wash py-8 sm:py-12 px-4">
      <div className="max-w-lg mx-auto rounded-3xl overflow-hidden bg-white dark:bg-[#1D1730] sf-card-shadow border border-[#8650CF]/15 dark:border-white/10">
        <div className="sf-gradient-primary px-6 py-3.5 text-white flex items-center justify-between">
          <button
            type="button"
            onClick={() => onNavigate('public-home')}
            className="min-h-[40px] -ml-2 px-2 rounded-xl inline-flex items-center gap-1.5 text-xs font-semibold text-white/95 hover:text-white hover:bg-white/12 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Accueil</span>
          </button>
          <span className="text-xs font-semibold text-white/95">5. Inscription · Étape 1 / 2</span>
        </div>
        <div className="h-1 bg-[#8650CF]/15 dark:bg-white/10">
          <div className="h-full w-1/2 sf-gradient-cta transition-all duration-300" />
        </div>

        <div className="p-6 sm:p-8 space-y-5">
          <div className="text-center space-y-2">
            <BrandLogo size="md" />
            <h1 className="font-display font-extrabold text-2xl text-[#29233A] dark:text-white pt-1">
              Créer un compte
            </h1>
            <p className="text-sm text-[#655E7A] dark:text-[#B6ACC9]">
              Rejoins la grande famille SCHOOLFRIENDS — aucune autorisation scolaire requise.
            </p>
          </div>

          <SupabaseStatusBanner />

          <SegmentedToggle
            value={contactMethod}
            onChange={(val) => {
              setContactMethod(val);
              setErrors((prev) => ({ ...prev, phone: '', email: '' }));
              setServerError('');
            }}
            options={[
              { value: 'phone', label: 'Téléphone' },
              { value: 'email', label: 'E-mail' },
            ]}
          />

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <TextField
                id="reg-firstname"
                label="Prénom"
                placeholder="Prénom"
                leftIcon={<User className="w-4 h-4" />}
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                error={errors.firstName}
              />
              <TextField
                id="reg-lastname"
                label="Nom"
                placeholder="Nom"
                leftIcon={<User className="w-4 h-4" />}
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                error={errors.lastName}
              />
            </div>

            <TextField
              id="reg-birthdate"
              label="Date de naissance"
              type="date"
              leftIcon={<Calendar className="w-4 h-4" />}
              value={birthDate}
              onChange={(e) => setBirthDate(e.target.value)}
              error={errors.birthDate}
              helperText={
                computedAge !== null && !isTooYoung
                  ? `Âge calculé : ${computedAge} ans`
                  : 'Pour assurer la protection adaptée à ton âge.'
              }
            />

            {contactMethod === 'phone' ? (
              <TextField
                id="reg-phone"
                label="Téléphone ou e-mail"
                type="tel"
                placeholder="77 123 45 67"
                leftIcon={<Smartphone className="w-4 h-4" />}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                error={errors.phone}
                helperText="Restera strictement masqué par défaut sur ton profil."
              />
            ) : (
              <TextField
                id="reg-email"
                label="Adresse e-mail"
                type="email"
                placeholder="Téléphone ou e-mail (ex. eleve@exemple.sn)"
                leftIcon={<Mail className="w-4 h-4" />}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                error={errors.email}
                helperText="Restera strictement masquée par défaut sur ton profil."
              />
            )}

            <PasswordField
              id="reg-password"
              label="Mot de passe"
              placeholder="Mot de passe (min. 8 caractères)"
              leftIcon={<Lock className="w-4 h-4" />}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              error={errors.password}
            />

            <PasswordField
              id="reg-password-confirm"
              label="Confirmer le mot de passe"
              placeholder="Confirmer le mot de passe"
              leftIcon={<Lock className="w-4 h-4" />}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              error={errors.confirmPassword}
            />

            <div className="space-y-3 pt-1">
              <label className="flex items-start gap-3 text-sm text-[#29233A] dark:text-[#F9F5FF] cursor-pointer">
                <input
                  type="checkbox"
                  checked={acceptedTerms}
                  onChange={(e) => setAcceptedTerms(e.target.checked)}
                  className="mt-1 w-4 h-4 rounded accent-[#8650CF]"
                />
                <span>
                  J’accepte les{' '}
                  <span className="font-semibold underline text-[#8650CF] dark:text-[#B994F2]">
                    conditions d’utilisation
                  </span>{' '}
                  et la politique de protection des données personnelles.
                </span>
              </label>
              {errors.acceptedTerms && (
                <p className="text-xs font-medium text-[#C82854] dark:text-[#FF94AF]">
                  {errors.acceptedTerms}
                </p>
              )}

              {requiresMinorConsent && (
                <div className="rounded-2xl bg-[#FFF4D6] dark:bg-[#FFD66B]/12 border border-[#FFD66B]/60 p-3.5 space-y-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-[#7B5200] dark:text-[#FFD66B]">
                    <ShieldCheck className="w-4 h-4 shrink-0" />
                    <span>Protection des mineurs (moins de 18 ans)</span>
                  </div>
                  <label className="flex items-start gap-3 text-xs sm:text-sm text-[#29233A] dark:text-[#F9F5FF] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={minorConsentConfirmed}
                      onChange={(e) => setMinorConsentConfirmed(e.target.checked)}
                      className="mt-0.5 w-4 h-4 rounded accent-[#8650CF]"
                    />
                    <span>
                      Je confirme avoir l’autorisation de mes parents ou de mon tuteur légal pour
                      créer mon compte élève sur SCHOOLFRIENDS.
                    </span>
                  </label>
                  {errors.minorConsentConfirmed && (
                    <p className="text-xs font-medium text-[#C82854] dark:text-[#FF94AF]">
                      {errors.minorConsentConfirmed}
                    </p>
                  )}
                </div>
              )}
            </div>

            {serverError && (
              <div
                role="alert"
                className="rounded-2xl bg-[#F47C98]/15 border border-[#F47C98]/40 p-3.5 flex items-start gap-2.5 text-xs sm:text-sm text-[#B4234D] dark:text-[#FF9EB5]"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{serverError}</span>
              </div>
            )}

            {successInfo && (
              <div className="rounded-2xl bg-[#75D8B2]/18 border border-[#75D8B2]/45 p-4 space-y-3">
                <div className="flex items-start gap-2.5 text-sm text-[#15805A] dark:text-[#75D8B2]">
                  <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold">Compte SCHOOLFRIENDS créé !</p>
                    <p className="text-xs mt-1 leading-relaxed">
                      {successInfo.requiresVerification
                        ? 'Un message de confirmation vient d’être envoyé. Vérifie ton e-mail (ou code SMS) avant de te connecter.'
                        : 'Ta session élève est active. Tu peux maintenant configurer ton profil scolaire.'}
                    </p>
                  </div>
                </div>
                <Button
                  variant="primary"
                  fullWidth
                  onClick={() =>
                    onNavigate(successInfo.requiresVerification ? 'login' : 'profile-setup')
                  }
                >
                  {successInfo.requiresVerification
                    ? 'Aller à la connexion'
                    : 'Continuer vers la configuration du profil'}
                </Button>
              </div>
            )}

            <Button type="submit" variant="primary" size="lg" fullWidth disabled={loading}>
              {loading ? 'Création du compte...' : 'S’inscrire'}
            </Button>
          </form>

          <div className="relative flex items-center justify-center py-0.5">
            <span className="h-px flex-1 bg-[#8650CF]/15 dark:bg-white/12" />
            <span className="px-3 text-xs font-semibold text-[#655E7A] dark:text-[#B6ACC9]">
              ou
            </span>
            <span className="h-px flex-1 bg-[#8650CF]/15 dark:bg-white/12" />
          </div>

          <Button
            type="button"
            variant="secondary"
            size="lg"
            fullWidth
            disabled={googleLoading}
            leftIcon={<GoogleMark />}
            onClick={() => void handleGoogleContinue()}
          >
            {googleLoading ? 'Redirection Google...' : 'Continuer avec Google'}
          </Button>

          <div className="pt-1 text-center space-y-2">
            <p className="text-sm text-[#655E7A] dark:text-[#B6ACC9]">
              Déjà un compte ?{' '}
              <button
                type="button"
                onClick={() => onNavigate('login')}
                className="font-bold text-[#8650CF] dark:text-[#B994F2] hover:underline cursor-pointer py-1 px-1 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8650CF]"
              >
                Se connecter
              </button>
            </p>
            <p className="text-xs text-[#655E7A] dark:text-[#B6ACC9] flex items-center justify-center gap-1.5">
              <Info className="w-3.5 h-3.5 text-[#8650CF] dark:text-[#B994F2] shrink-0" />
              <span>Aucun code d’établissement requis pour rejoindre la plateforme.</span>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
