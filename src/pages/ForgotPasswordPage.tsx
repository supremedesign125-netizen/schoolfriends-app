import React, { useState } from 'react';
import { AlertCircle, ArrowLeft, CheckCircle2, Smartphone } from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { Button } from '../components/Button';
import { TextField } from '../components/FormFields';
import { SupabaseStatusBanner } from '../components/SupabaseStatusBanner';
import { supabaseAuthService } from '../services';
import { AppRoute } from '../types';

interface ForgotPasswordPageProps {
  onNavigate: (route: AppRoute) => void;
}

const EnvelopeIllustration: React.FC = () => (
  <svg
    width="104"
    height="84"
    viewBox="0 0 104 84"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
    className="mx-auto"
  >
    <rect x="20" y="10" width="64" height="44" rx="10" fill="#FFF9FC" stroke="#8650CF" strokeOpacity="0.22" strokeWidth="2" />
    <path d="M32 22H72M32 30H60" stroke="#FFD66B" strokeWidth="4" strokeLinecap="round" />
    <rect x="12" y="24" width="80" height="50" rx="12" fill="#58B9F5" />
    <path d="M14 27L52 54L90 27" stroke="#FFFFFF" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
    <circle cx="84" cy="64" r="13" fill="#75D8B2" stroke="#FFFFFF" strokeWidth="3" />
    <path d="M78.5 64L82.2 67.7L89.5 60.5" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const ForgotPasswordPage: React.FC<ForgotPasswordPageProps> = ({ onNavigate }) => {
  const [identifier, setIdentifier] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!identifier.trim()) {
      setError('Indique l’adresse e-mail ou le téléphone associé à ton compte.');
      return;
    }
    setError('');
    setLoading(true);
    const result = await supabaseAuthService.requestPasswordReset(identifier.trim());
    setLoading(false);

    if (!result.ok) {
      setError(result.errorMessage ?? 'Impossible d’envoyer le lien pour le moment.');
      return;
    }
    setSubmitted(true);
  };

  return (
    <div className="sf-gradient-hero-wash py-10 px-4">
      <div className="max-w-md mx-auto rounded-3xl overflow-hidden bg-white dark:bg-[#1D1730] sf-card-shadow border border-[#8650CF]/15 dark:border-white/10">
        <div className="sf-gradient-primary px-6 py-3.5 text-white flex items-center justify-between">
          <button
            type="button"
            onClick={() => onNavigate('login')}
            className="min-h-[40px] -ml-2 px-2 rounded-xl inline-flex items-center gap-1.5 text-xs font-semibold text-white/95 hover:text-white hover:bg-white/12 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Retour</span>
          </button>
          <span className="text-xs font-semibold text-white/95">6. Mot de passe oublié</span>
        </div>

        <div className="p-6 sm:p-8 space-y-6">
          <div className="text-center space-y-2.5">
            <BrandLogo size="md" />
            <h1 className="font-display font-extrabold text-2xl text-[#29233A] dark:text-white pt-1">
              Mot de passe oublié ?
            </h1>
            <p className="text-sm text-[#655E7A] dark:text-[#B6ACC9] max-w-xs mx-auto leading-relaxed">
              Entre ton e-mail ou ton téléphone pour recevoir un lien de réinitialisation.
            </p>
          </div>

          <SupabaseStatusBanner />

          {submitted ? (
            <div className="rounded-2xl bg-[#75D8B2]/18 border border-[#75D8B2]/45 p-4 space-y-3">
              <div className="flex items-start gap-2.5 text-sm text-[#15805A] dark:text-[#75D8B2]">
                <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
                <p>
                  Si un compte correspond à <strong>{identifier}</strong>, un e-mail de
                  réinitialisation vient d’être envoyé.
                </p>
              </div>
              <Button fullWidth onClick={() => onNavigate('login')}>
                Revenir à la connexion
              </Button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <TextField
                id="forgot-identifier"
                label="Téléphone ou e-mail"
                type="text"
                placeholder="Téléphone ou e-mail"
                leftIcon={<Smartphone className="w-4 h-4" />}
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
              />

              {error && (
                <div
                  role="alert"
                  className="rounded-2xl bg-[#F47C98]/15 border border-[#F47C98]/40 p-3 flex items-start gap-2 text-xs text-[#B4234D] dark:text-[#FF9EB5]"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              <Button type="submit" variant="primary" size="lg" fullWidth disabled={loading}>
                {loading ? 'Envoi en cours...' : 'Envoyer le lien'}
              </Button>
            </form>
          )}

          <div className="pt-2">
            <EnvelopeIllustration />
          </div>
        </div>
      </div>
    </div>
  );
};
