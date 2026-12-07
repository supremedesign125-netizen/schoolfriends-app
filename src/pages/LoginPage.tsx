import React, { useState } from 'react';
import { AlertCircle, ArrowLeft, CheckCircle2, Lock, Smartphone } from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { Button } from '../components/Button';
import { PasswordField, TextField } from '../components/FormFields';
import { SupabaseStatusBanner } from '../components/SupabaseStatusBanner';
import { isSupabaseConfigured } from '../configuration/supabase';
import { supabaseAuthService } from '../services';
import { AppRoute } from '../types';

interface LoginPageProps {
  onNavigate: (route: AppRoute) => void;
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

export const LoginPage: React.FC<LoginPageProps> = ({ onNavigate }) => {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [serverError, setServerError] = useState('');
  const [loggedInSuccess, setLoggedInSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError('');
    setLoggedInSuccess(false);

    const next: Record<string, string> = {};
    if (!identifier.trim()) {
      next.identifier = 'Entre ton numéro de téléphone ou ton adresse e-mail.';
    }
    if (!password) {
      next.password = 'Entre ton mot de passe.';
    }
    setErrors(next);
    if (Object.keys(next).length > 0) {
      return;
    }

    setLoading(true);
    const result = await supabaseAuthService.login({
      identifier: identifier.trim(),
      password,
      rememberMe,
    });
    setLoading(false);

    if (!result.ok) {
      setServerError(
        result.errorMessage ?? 'Impossible de te connecter pour le moment.'
      );
      return;
    }

    setLoggedInSuccess(true);
  };

  const handleGoogleLogin = async () => {
    setServerError('');
    setGoogleLoading(true);
    const res = await supabaseAuthService.loginWithGoogle();
    setGoogleLoading(false);
    if (!res.ok) {
      setServerError(res.errorMessage ?? 'Connexion Google indisponible pour le moment.');
    }
  };

  return (
    <div className="sf-gradient-hero-wash py-8 sm:py-12 px-4">
      <div className="max-w-md mx-auto rounded-3xl overflow-hidden bg-white dark:bg-[#1D1730] sf-card-shadow border border-[#8650CF]/15 dark:border-white/10">
        <div className="sf-gradient-primary px-6 py-3.5 text-white flex items-center justify-between">
          <button
            type="button"
            onClick={() => onNavigate('public-home')}
            className="min-h-[40px] -ml-2 px-2 rounded-xl inline-flex items-center gap-1.5 text-xs font-semibold text-white/95 hover:text-white hover:bg-white/12 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Accueil</span>
          </button>
          <span className="text-xs font-semibold text-white/95">4. Connexion</span>
        </div>

        <div className="p-6 sm:p-8 space-y-5">
          <div className="text-center space-y-2">
            <BrandLogo size="md" />
            <h1 className="font-display font-extrabold text-2xl text-[#29233A] dark:text-white pt-1">
              Se connecter
            </h1>
            <p className="text-sm text-[#655E7A] dark:text-[#B6ACC9]">
              Bon retour parmi nous !
            </p>
          </div>

          <SupabaseStatusBanner />

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <TextField
              id="login-identifier"
              label="Téléphone ou e-mail"
              placeholder="Téléphone ou e-mail"
              leftIcon={<Smartphone className="w-4 h-4" />}
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              error={errors.identifier}
            />

            <PasswordField
              id="login-password"
              label="Mot de passe"
              placeholder="Mot de passe"
              leftIcon={<Lock className="w-4 h-4" />}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              error={errors.password}
            />

            <div className="flex items-center justify-between gap-2 text-xs sm:text-sm">
              <label className="inline-flex items-center gap-2 text-[#29233A] dark:text-[#F9F5FF] cursor-pointer">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="w-4 h-4 rounded accent-[#8650CF]"
                />
                <span>Se souvenir de moi</span>
              </label>

              <button
                type="button"
                onClick={() => onNavigate('forgot-password')}
                className="font-semibold text-[#8650CF] dark:text-[#B994F2] hover:underline cursor-pointer py-1 px-1 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8650CF]"
              >
                Mot de passe oublié ?
              </button>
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

            {loggedInSuccess && (
              <div className="rounded-2xl bg-[#75D8B2]/18 border border-[#75D8B2]/45 p-4 space-y-3">
                <div className="flex items-start gap-2.5 text-sm text-[#15805A] dark:text-[#75D8B2]">
                  <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold">Connexion réussie !</p>
                    <p className="text-xs mt-1 leading-relaxed">
                      Ta session Supabase est maintenant active. Tu peux accéder à ton espace élève ou compléter ton profil.
                    </p>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <Button variant="primary" fullWidth onClick={() => onNavigate('feed')}>
                    Espace élève
                  </Button>
                  <Button
                    variant="secondary"
                    fullWidth
                    onClick={() => onNavigate('profile-setup')}
                  >
                    Mon profil
                  </Button>
                </div>
              </div>
            )}

            <Button type="submit" variant="primary" size="lg" fullWidth disabled={loading}>
              {loading ? 'Connexion en cours...' : 'Se connecter'}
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
            onClick={() => void handleGoogleLogin()}
          >
            {googleLoading ? 'Redirection Google...' : 'Continuer avec Google'}
          </Button>

          {!isSupabaseConfigured && (
            <div className="pt-2 border-t border-[#8650CF]/10 dark:border-white/10 text-center">
              <button
                type="button"
                onClick={() => onNavigate('feed')}
                className="min-h-[40px] px-2 text-xs font-semibold text-[#655E7A] dark:text-[#B6ACC9] hover:text-[#8650CF] dark:hover:text-[#B994F2] cursor-pointer rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8650CF]"
              >
                Explorer l’interface (mode aperçu hors connexion) →
              </button>
            </div>
          )}

          <p className="text-center text-sm text-[#655E7A] dark:text-[#B6ACC9]">
            Pas encore de compte ?{' '}
            <button
              type="button"
              onClick={() => onNavigate('register')}
              className="font-bold text-[#8650CF] dark:text-[#B994F2] hover:underline cursor-pointer py-1 px-1 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8650CF]"
            >
              Créer un compte
            </button>
          </p>
        </div>
      </div>
    </div>
  );
};
