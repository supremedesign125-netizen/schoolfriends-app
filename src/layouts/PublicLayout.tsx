import React from 'react';
import { CheckCircle2, Heart, Star } from 'lucide-react';
import { PublicHeader } from '../navigation/PublicHeader';
import { ThemeMode } from '../hooks/useTheme';
import { AppRoute } from '../types';

interface PublicLayoutProps {
  currentRoute: AppRoute;
  onNavigate: (route: AppRoute) => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
  children: React.ReactNode;
}

export const PublicLayout: React.FC<PublicLayoutProps> = ({
  currentRoute,
  onNavigate,
  theme,
  onToggleTheme,
  children,
}) => {
  return (
    <div className="min-h-screen flex flex-col bg-[#FFF9FC] dark:bg-[#141020] text-[#29233A] dark:text-[#F9F5FF]">
      <PublicHeader
        currentRoute={currentRoute}
        onNavigate={onNavigate}
        theme={theme}
        onToggleTheme={onToggleTheme}
      />
      <main className="flex-1">{children}</main>

      {/* Bandeau bas fidèle à image_3.jpg */}
      <footer className="sf-gradient-primary text-white border-t border-white/15">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-4">
          <div className="flex flex-col lg:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2.5 text-center sm:text-left">
              <Star className="w-5 h-5 text-[#FFD66B] fill-[#FFD66B] shrink-0" />
              <p className="font-display font-bold text-base sm:text-lg tracking-tight flex flex-wrap items-center justify-center gap-1.5">
                <span>SCHOOLFRIENDS — L’amitié commence ici !</span>
                <Heart className="w-4 h-4 text-[#F47C98] fill-[#F47C98] inline shrink-0" />
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs sm:text-sm font-semibold text-white/95">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-[#75D8B2] shrink-0" />
                <span>Sécurité renforcée</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-[#75D8B2] shrink-0" />
                <span>Respect de la vie privée</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-[#75D8B2] shrink-0" />
                <span>Pour tous les élèves du Sénégal</span>
              </span>
              <span
                className="inline-flex h-4 w-6 rounded-xs overflow-hidden shrink-0 ring-1 ring-white/25"
                aria-hidden="true"
              >
                <span className="w-1/3 bg-[#00853F]" />
                <span className="w-1/3 bg-[#FDEF42] flex items-center justify-center text-[7px] text-[#00853F] font-bold">
                  ★
                </span>
                <span className="w-1/3 bg-[#E31B23]" />
              </span>
            </div>
          </div>

          <div className="pt-3 border-t border-white/15 flex flex-wrap items-center justify-center lg:justify-between gap-x-6 gap-y-2 text-xs text-white/85">
            <span>Plateforme scolaire ouverte aux collèges et lycées des 14 régions du Sénégal</span>
            <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-1">
              <button
                type="button"
                onClick={() => onNavigate('public-home')}
                className="py-1 hover:text-white transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60 rounded-md"
              >
                Accueil
              </button>
              <button
                type="button"
                onClick={() => onNavigate('register')}
                className="py-1 hover:text-white transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60 rounded-md"
              >
                Créer un compte
              </button>
              <button
                type="button"
                onClick={() => onNavigate('login')}
                className="py-1 hover:text-white transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60 rounded-md"
              >
                Se connecter
              </button>
              <button
                type="button"
                onClick={() => onNavigate('settings')}
                className="py-1 hover:text-white transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60 rounded-md"
              >
                Confidentialité & Sécurité
              </button>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};
