import React, { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { Button } from '../components/Button';
import { ThemeToggle } from '../components/ThemeToggle';
import { ThemeMode } from '../hooks/useTheme';
import { AppRoute } from '../types';

interface PublicHeaderProps {
  currentRoute: AppRoute;
  onNavigate: (route: AppRoute) => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
}

export const PublicHeader: React.FC<PublicHeaderProps> = ({
  currentRoute,
  onNavigate,
  theme,
  onToggleTheme,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleAnchorOrRoute = (route: AppRoute, hash?: string) => {
    setMobileMenuOpen(false);
    onNavigate(route);
    if (hash) {
      setTimeout(() => {
        const el = document.getElementById(hash);
        el?.scrollIntoView({ behavior: 'smooth' });
      }, 60);
    }
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#8650CF]/12 dark:border-white/10 bg-[#FFF9FC]/90 dark:bg-[#141020]/90 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between gap-6">
        <button
          type="button"
          onClick={() => handleAnchorOrRoute('public-home')}
          className="flex items-center shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8650CF] rounded-2xl transition-transform active:scale-[0.99]"
        >
          <BrandLogo size="sm" />
        </button>

        <nav
          aria-label="Navigation publique"
          className="hidden md:flex items-center gap-7 text-sm font-semibold text-[#655E7A] dark:text-[#B6ACC9]"
        >
          <button
            type="button"
            onClick={() => handleAnchorOrRoute('public-home')}
            className={`relative py-2 whitespace-nowrap shrink-0 cursor-pointer transition-colors hover:text-[#8650CF] dark:hover:text-[#B994F2] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8650CF] rounded-lg ${
              currentRoute === 'public-home'
                ? 'text-[#8650CF] dark:text-[#B994F2]'
                : ''
            }`}
          >
            Accueil
            {currentRoute === 'public-home' && (
              <span
                aria-hidden="true"
                className="absolute bottom-0 left-0 right-0 h-0.5 rounded-full sf-gradient-primary"
              />
            )}
          </button>
          <button
            type="button"
            onClick={() => handleAnchorOrRoute('public-home', 'fonctionnalites')}
            className="py-2 whitespace-nowrap shrink-0 cursor-pointer transition-colors hover:text-[#8650CF] dark:hover:text-[#B994F2] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8650CF] rounded-lg"
          >
            Découvrir
          </button>
          <button
            type="button"
            onClick={() => handleAnchorOrRoute('public-home', 'securite')}
            className="py-2 whitespace-nowrap shrink-0 cursor-pointer transition-colors hover:text-[#8650CF] dark:hover:text-[#B994F2] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8650CF] rounded-lg"
          >
            Sécurité
          </button>
          <button
            type="button"
            onClick={() => handleAnchorOrRoute('feed')}
            className="py-2 whitespace-nowrap shrink-0 cursor-pointer transition-colors hover:text-[#8650CF] dark:hover:text-[#B994F2] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8650CF] rounded-lg"
          >
            Aperçu espace élève
          </button>
        </nav>

        <div className="hidden md:flex items-center gap-3 shrink-0">
          <ThemeToggle theme={theme} onToggle={onToggleTheme} />
          <Button
            variant="secondary"
            size="sm"
            onClick={() => handleAnchorOrRoute('login')}
          >
            Se connecter
          </Button>
          <Button
            variant="gradient"
            size="sm"
            onClick={() => handleAnchorOrRoute('register')}
          >
            Créer un compte
          </Button>
        </div>

        <div className="flex md:hidden items-center gap-1.5">
          <ThemeToggle theme={theme} onToggle={onToggleTheme} />
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label={mobileMenuOpen ? 'Fermer le menu' : 'Ouvrir le menu'}
            aria-expanded={mobileMenuOpen}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#29233A] dark:text-white hover:bg-[#8650CF]/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8650CF] transition-colors cursor-pointer"
          >
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <div className="md:hidden border-t border-[#8650CF]/12 dark:border-white/10 bg-white/95 dark:bg-[#1D1730]/95 backdrop-blur-md px-4 py-4 space-y-1.5">
          <button
            type="button"
            onClick={() => handleAnchorOrRoute('public-home')}
            className="w-full min-h-[44px] text-left px-4 py-2.5 rounded-xl text-sm font-semibold text-[#29233A] dark:text-white hover:bg-[#F7F1FA] dark:hover:bg-[#261E3D] transition-colors cursor-pointer"
          >
            Accueil
          </button>
          <button
            type="button"
            onClick={() => handleAnchorOrRoute('public-home', 'fonctionnalites')}
            className="w-full min-h-[44px] text-left px-4 py-2.5 rounded-xl text-sm font-semibold text-[#29233A] dark:text-white hover:bg-[#F7F1FA] dark:hover:bg-[#261E3D] transition-colors cursor-pointer"
          >
            Découvrir les fonctionnalités
          </button>
          <button
            type="button"
            onClick={() => handleAnchorOrRoute('public-home', 'securite')}
            className="w-full min-h-[44px] text-left px-4 py-2.5 rounded-xl text-sm font-semibold text-[#29233A] dark:text-white hover:bg-[#F7F1FA] dark:hover:bg-[#261E3D] transition-colors cursor-pointer"
          >
            Sécurité des mineurs
          </button>
          <button
            type="button"
            onClick={() => handleAnchorOrRoute('feed')}
            className="w-full min-h-[44px] text-left px-4 py-2.5 rounded-xl text-sm font-semibold text-[#8650CF] dark:text-[#B994F2] hover:bg-[#F7F1FA] dark:hover:bg-[#261E3D] transition-colors cursor-pointer"
          >
            Aperçu espace élève
          </button>
          <div className="pt-3 grid grid-cols-2 gap-2.5">
            <Button variant="secondary" fullWidth onClick={() => handleAnchorOrRoute('login')}>
              Se connecter
            </Button>
            <Button variant="gradient" fullWidth onClick={() => handleAnchorOrRoute('register')}>
              Créer un compte
            </Button>
          </div>
        </div>
      )}
    </header>
  );
};
