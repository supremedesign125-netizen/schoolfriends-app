import React, { useState } from 'react';
import {
  Users,
  MessageCircle,
  Trophy,
  HeartHandshake,
  ShieldCheck,
  GraduationCap,
  Lock,
  Sparkles,
  CheckCircle2,
  ArrowRight,
  MapPin,
  Lightbulb,
} from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { Button } from '../components/Button';
import { BRAND_ASSETS, BRAND_IDENTITY } from '../config/brand';
import { SENEGAL_REGIONS } from '../config/senegal';
import { AppRoute } from '../types';

interface PublicHomePageProps {
  onNavigate: (route: AppRoute) => void;
}

export const PublicHomePage: React.FC<PublicHomePageProps> = ({ onNavigate }) => {
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [activeSlide, setActiveSlide] = useState<0 | 1 | 2>(0);

  const scrollToFeatures = () => {
    document.getElementById('fonctionnalites')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="overflow-hidden">
      {/* Hero plein écran / pleine largeur avec l'affiche officielle SCHOOLFRIENDS */}
      <section className="relative w-full lg:min-h-[calc(100vh-5rem)] flex flex-col justify-end overflow-hidden bg-[#FFF9FC] dark:bg-[#141020]">
        {/* Visuel mobile & tablette en pleine largeur bord à bord */}
        <div className="relative w-full lg:hidden bg-[#FFF9FC] dark:bg-[#141020]">
          {heroImgFailed ? (
            <div className="w-full aspect-video sf-gradient-primary flex flex-col items-center justify-center text-white p-6 text-center">
              <GraduationCap className="w-12 h-12 mb-2 text-[#FFD66B]" />
              <p className="font-display font-bold text-xl">SCHOOLFRIENDS — L’amitié commence ici !</p>
              <p className="text-xs text-white/85 mt-1">Collèges & Lycées du Sénégal</p>
            </div>
          ) : (
            <div className="relative w-full aspect-[16/9] overflow-hidden">
              <img
                src={BRAND_ASSETS.welcomePoster}
                alt="Affiche officielle SCHOOLFRIENDS : L’amitié commence ici ! avec des élèves des collèges et lycées du Sénégal"
                referrerPolicy="no-referrer"
                onError={() => setHeroImgFailed(true)}
                className="w-full h-full object-cover object-center dark:brightness-95"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#FFF9FC] via-[#FFF9FC]/60 to-transparent dark:from-[#141020] dark:via-[#141020]/70"
              />
            </div>
          )}
        </div>

        {/* Visuel desktop plein écran / pleine largeur immersif */}
        <div className="hidden lg:block absolute inset-0 w-full h-full pointer-events-none">
          {heroImgFailed ? (
            <div className="w-full h-full sf-gradient-primary opacity-90" />
          ) : (
            <>
              <img
                src={BRAND_ASSETS.welcomePoster}
                alt="Affiche officielle SCHOOLFRIENDS : L’amitié commence ici ! avec des élèves des collèges et lycées du Sénégal"
                referrerPolicy="no-referrer"
                onError={() => setHeroImgFailed(true)}
                className="w-full h-full object-cover object-[center_18%] dark:brightness-90"
              />
              {/* Dégradé supérieur léger pour l'équilibre en mode sombre */}
              <div
                aria-hidden="true"
                className="absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-[#FFF9FC]/25 to-transparent dark:from-[#141020]/55"
              />
              {/* Dégradé inférieur progressif garantissant un contraste net sans masquer le logo ni les visages */}
              <div
                aria-hidden="true"
                className="absolute inset-x-0 bottom-0 h-[62%] bg-gradient-to-t from-[#FFF9FC] via-[#FFF9FC]/92 via-55% to-transparent dark:from-[#141020] dark:via-[#141020]/94 dark:via-58% dark:to-transparent"
              />
            </>
          )}
        </div>

        {/* Espace libre sur desktop pour laisser respirer le logo central et les personnages */}
        <div aria-hidden="true" className="hidden lg:block h-[42vh] min-h-[270px] shrink-0" />

        {/* Contenu d'accueil lisible au-dessus du dégradé */}
        <div className="relative z-10 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-2 pb-10 sm:pb-12">
          <div className="rounded-3xl bg-white/88 dark:bg-[#1D1730]/88 backdrop-blur-md p-5 sm:p-7 lg:p-8 sf-card-shadow border border-[#8650CF]/15 dark:border-white/12 space-y-6">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
              <div className="space-y-3.5 max-w-3xl">
                <div className="flex flex-wrap items-center gap-3">
                  <div className="inline-flex items-center gap-2.5 rounded-2xl sf-gradient-primary text-white px-4 py-2 shadow-md shadow-[#8650CF]/25">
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
                    <span className="text-xs sm:text-sm font-bold leading-snug">
                      {BRAND_IDENTITY.subtitle}
                    </span>
                  </div>

                  <span className="inline-flex items-center px-3.5 py-1.5 rounded-2xl bg-[#F7F1FA] dark:bg-[#261E3D] text-[#8650CF] dark:text-[#B994F2] font-display font-bold text-xs sm:text-sm border border-[#8650CF]/20 dark:border-white/10">
                    {BRAND_IDENTITY.motto}
                  </span>
                </div>

                <h1 className="font-display font-extrabold text-2xl sm:text-4xl lg:text-[2.65rem] tracking-tight leading-[1.12] text-[#29233A] dark:text-white [text-wrap:balance]">
                  Connecte-toi. Fais connaissance.{' '}
                  <span className="inline sm:block sm:mt-1">
                    Échange. <span className="text-[#1B7EC2] dark:text-[#58B9F5]">Partage.</span>{' '}
                    <span className="text-[#8650CF] dark:text-[#B994F2]">Réussis ensemble.</span>
                  </span>
                </h1>
              </div>

              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <Button
                  variant="primary"
                  size="lg"
                  rightIcon={<ArrowRight className="w-4 h-4" />}
                  onClick={() => onNavigate('register')}
                >
                  Créer un compte
                </Button>
                <Button
                  variant="secondary"
                  size="lg"
                  onClick={() => onNavigate('login')}
                >
                  Se connecter
                </Button>
                <Button
                  variant="ghost"
                  size="lg"
                  onClick={scrollToFeatures}
                >
                  En savoir plus
                </Button>
              </div>
            </div>

            {/* 4 actions clés + lien direct vers l'espace élève */}
            <div className="pt-4 border-t border-[#8650CF]/12 dark:border-white/10 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-4 flex-1">
                <div className="rounded-2xl bg-[#FFF9FC] dark:bg-[#261E3D] px-3.5 py-2.5 border border-[#8650CF]/12 dark:border-white/10 flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-full bg-[#8650CF]/14 dark:bg-[#8650CF]/25 text-[#8650CF] dark:text-[#B994F2] flex items-center justify-center shrink-0">
                    <MessageCircle className="w-4 h-4" />
                  </div>
                  <span className="text-xs sm:text-sm font-bold text-[#29233A] dark:text-white whitespace-nowrap">
                    Échanger
                  </span>
                </div>

                <div className="rounded-2xl bg-[#FFF9FC] dark:bg-[#261E3D] px-3.5 py-2.5 border border-[#58B9F5]/20 dark:border-white/10 flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-full bg-[#58B9F5]/16 dark:bg-[#58B9F5]/25 text-[#1B7EC2] dark:text-[#58B9F5] flex items-center justify-center shrink-0">
                    <Users className="w-4 h-4" />
                  </div>
                  <span className="text-xs sm:text-sm font-bold text-[#29233A] dark:text-white whitespace-nowrap">
                    Partager
                  </span>
                </div>

                <div className="rounded-2xl bg-[#FFF9FC] dark:bg-[#261E3D] px-3.5 py-2.5 border border-[#F47C98]/20 dark:border-white/10 flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-full bg-[#F47C98]/16 dark:bg-[#F47C98]/25 text-[#D13B66] dark:text-[#F47C98] flex items-center justify-center shrink-0">
                    <HeartHandshake className="w-4 h-4" />
                  </div>
                  <span className="text-xs sm:text-sm font-bold text-[#29233A] dark:text-white whitespace-nowrap">
                    Collaborer
                  </span>
                </div>

                <div className="rounded-2xl bg-[#FFF9FC] dark:bg-[#261E3D] px-3.5 py-2.5 border border-[#FFD66B]/30 dark:border-white/10 flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-full bg-[#FFD66B]/30 dark:bg-[#FFD66B]/20 text-[#9A6B00] dark:text-[#FFD66B] flex items-center justify-center shrink-0">
                    <Trophy className="w-4 h-4" />
                  </div>
                  <span className="text-xs sm:text-sm font-bold text-[#29233A] dark:text-white whitespace-nowrap">
                    Réussir ensemble
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onNavigate('feed')}
                className="text-xs sm:text-sm font-bold text-[#8650CF] dark:text-[#B994F2] hover:underline cursor-pointer whitespace-nowrap shrink-0 self-start lg:self-center rounded-md px-1 py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8650CF]"
              >
                Aperçu de l’espace élève →
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Parcours de bienvenue 1-2-3 fidèle aux écrans Splash / Présentation 1 / Présentation 2 de image_3.jpg */}
      <section className="py-12 lg:py-16 bg-white/75 dark:bg-[#19132B]/70 border-t border-[#8650CF]/10 dark:border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-1.5">
              <p className="text-xs font-bold uppercase tracking-wider text-[#8650CF] dark:text-[#B994F2]">
                Découverte guidée
              </p>
              <h2 className="font-display font-extrabold text-2xl sm:text-3xl text-[#29233A] dark:text-white [text-wrap:balance]">
                Bienvenue sur SCHOOLFRIENDS en 3 étapes
              </h2>
            </div>

            <div className="inline-flex items-center gap-1.5 p-1 rounded-2xl bg-[#F3ECF9] dark:bg-[#261E3D]">
              {[
                { idx: 0 as const, label: '1. Accueil' },
                { idx: 1 as const, label: '2. Présentation 1' },
                { idx: 2 as const, label: '3. Présentation 2' },
              ].map((step) => (
                <button
                  key={step.idx}
                  type="button"
                  onClick={() => setActiveSlide(step.idx)}
                  className={`min-h-[36px] px-3 rounded-xl text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                    activeSlide === step.idx
                      ? 'bg-[#8650CF] text-white shadow-xs'
                      : 'text-[#655E7A] dark:text-[#B6ACC9] hover:text-[#29233A] dark:hover:text-white'
                  }`}
                >
                  {step.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid md:grid-cols-3 gap-6 items-stretch">
            {/* Carte 1 : Accueil / Splash */}
            <article
              className={`rounded-3xl bg-white dark:bg-[#1D1730] p-6 sf-card-shadow border transition-all flex flex-col justify-between gap-5 ${
                activeSlide === 0
                  ? 'border-[#8650CF] ring-2 ring-[#8650CF]/20'
                  : 'border-[#8650CF]/14 dark:border-white/10'
              }`}
            >
              <div className="space-y-4 text-center pt-2">
                <div className="flex justify-center">
                  <BrandLogo size="md" />
                </div>
                <div className="space-y-1.5">
                  <h3 className="font-display font-extrabold text-xl text-[#29233A] dark:text-white [text-wrap:balance]">
                    Connecte-toi avec des élèves du Sénégal
                  </h3>
                  <p className="text-xs text-[#655E7A] dark:text-[#B6ACC9]">
                    Collèges & lycées · {BRAND_IDENTITY.slogan}
                  </p>
                </div>
              </div>

              <div className="space-y-2.5">
                <Button variant="primary" fullWidth onClick={() => onNavigate('register')}>
                  Créer un compte
                </Button>
                <Button variant="secondary" fullWidth onClick={() => onNavigate('login')}>
                  Se connecter
                </Button>
                <div className="pt-2 flex items-center justify-between text-[11px] font-semibold text-[#655E7A] dark:text-[#B6ACC9]">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="inline-flex h-2.5 w-4 rounded-xs overflow-hidden" aria-hidden="true">
                      <span className="w-1/3 bg-[#00853F]" />
                      <span className="w-1/3 bg-[#FDEF42]" />
                      <span className="w-1/3 bg-[#E31B23]" />
                    </span>
                    <span>Sénégal</span>
                  </span>
                  <span>14 régions</span>
                </div>
              </div>
            </article>

            {/* Carte 2 : Présentation 1 */}
            <article
              className={`rounded-3xl bg-white dark:bg-[#1D1730] p-6 sf-card-shadow border transition-all flex flex-col justify-between gap-5 ${
                activeSlide === 1
                  ? 'border-[#8650CF] ring-2 ring-[#8650CF]/20'
                  : 'border-[#8650CF]/14 dark:border-white/10'
              }`}
            >
              <div className="space-y-4 text-center">
                <div className="relative rounded-2xl overflow-hidden bg-[#FFF9FC] dark:bg-[#261E3D] aspect-[4/3] ring-1 ring-[#8650CF]/10">
                  <img
                    src={BRAND_ASSETS.heroStudents}
                    alt="Rencontre des élèves de tout le Sénégal"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="space-y-1.5">
                  <h3 className="font-display font-extrabold text-xl text-[#29233A] dark:text-white [text-wrap:balance]">
                    Rencontre des élèves de tout le Sénégal
                  </h3>
                  <p className="text-xs sm:text-sm text-[#655E7A] dark:text-[#B6ACC9]">
                    du collège au lycée, dans les 14 régions.
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between gap-3 pt-1">
                <div className="flex items-center gap-1.5" aria-hidden="true">
                  <span className="w-5 h-1.5 rounded-full bg-[#8650CF]" />
                  <span className="w-1.5 h-1.5 rounded-full bg-[#8650CF]/30" />
                  <span className="w-1.5 h-1.5 rounded-full bg-[#8650CF]/30" />
                </div>
                <Button
                  variant="primary"
                  size="sm"
                  rightIcon={<ArrowRight className="w-3.5 h-3.5" />}
                  onClick={() => setActiveSlide(2)}
                >
                  Suivant
                </Button>
              </div>
            </article>

            {/* Carte 3 : Présentation 2 */}
            <article
              className={`rounded-3xl bg-white dark:bg-[#1D1730] p-6 sf-card-shadow border transition-all flex flex-col justify-between gap-5 ${
                activeSlide === 2
                  ? 'border-[#8650CF] ring-2 ring-[#8650CF]/20'
                  : 'border-[#8650CF]/14 dark:border-white/10'
              }`}
            >
              <div className="space-y-4 text-center">
                <div className="relative rounded-2xl overflow-hidden bg-[#FFF9FC] dark:bg-[#261E3D] aspect-[4/3] ring-1 ring-[#8650CF]/10">
                  <img
                    src={BRAND_ASSETS.avatarAwa}
                    alt="Partage tes idées et prépare ton avenir"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover object-top"
                  />
                  <div className="absolute top-3 right-3 w-9 h-9 rounded-full bg-[#FFD66B] text-[#29233A] flex items-center justify-center shadow-md">
                    <Lightbulb className="w-5 h-5" />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <h3 className="font-display font-extrabold text-xl text-[#29233A] dark:text-white [text-wrap:balance]">
                    Partage tes idées et prépare ton avenir
                  </h3>
                  <p className="text-xs sm:text-sm text-[#655E7A] dark:text-[#B6ACC9]">
                    Étudie, échange, découvre de nouvelles opportunités.
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between gap-3 pt-1">
                <div className="flex items-center gap-1.5" aria-hidden="true">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#8650CF]/30" />
                  <span className="w-5 h-1.5 rounded-full bg-[#8650CF]" />
                  <span className="w-1.5 h-1.5 rounded-full bg-[#8650CF]/30" />
                </div>
                <Button
                  variant="primary"
                  size="sm"
                  rightIcon={<ArrowRight className="w-3.5 h-3.5" />}
                  onClick={() => onNavigate('register')}
                >
                  Suivant
                </Button>
              </div>
            </article>
          </div>
        </div>
      </section>

      {/* Section Pourquoi choisir SCHOOLFRIENDS ? */}
      <section id="fonctionnalites" className="py-14 lg:py-20 bg-white dark:bg-[#19132B] border-y border-[#8650CF]/10 dark:border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto space-y-2.5 mb-10">
            <h2 className="font-display font-extrabold text-2xl sm:text-3xl text-[#29233A] dark:text-white [text-wrap:balance]">
              Pourquoi choisir <span className="text-[#8650CF] dark:text-[#B994F2]">SCHOOLFRIENDS</span> ?
            </h2>
            <p className="text-sm sm:text-base text-[#655E7A] dark:text-[#B6ACC9]">
              Une communauté soudée et bienveillante pensée pour accompagner chaque élève au collège et au lycée.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
            <article className="rounded-3xl bg-[#FFF9FC] dark:bg-[#261E3D] p-6 border border-[#8650CF]/15 dark:border-white/10 sf-card-interactive space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-[#8650CF]/12 dark:bg-[#8650CF]/20 text-[#8650CF] dark:text-[#B994F2] flex items-center justify-center">
                <Users className="w-6 h-6" />
              </div>
              <h3 className="font-display font-bold text-lg text-[#29233A] dark:text-white">
                Découvre de nouveaux amis
              </h3>
              <p className="text-sm text-[#655E7A] dark:text-[#B6ACC9] leading-relaxed">
                Rencontre des élèves de ton établissement ou d’autres régions du Sénégal partageant ta classe et tes objectifs.
              </p>
            </article>

            <article className="rounded-3xl bg-[#FFF9FC] dark:bg-[#261E3D] p-6 border border-[#F47C98]/20 dark:border-white/10 sf-card-interactive space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-[#F47C98]/15 dark:bg-[#F47C98]/20 text-[#D13B66] dark:text-[#F47C98] flex items-center justify-center">
                <HeartHandshake className="w-6 h-6" />
              </div>
              <h3 className="font-display font-bold text-lg text-[#29233A] dark:text-white">
                Partage tes passions
              </h3>
              <p className="text-sm text-[#655E7A] dark:text-[#B6ACC9] leading-relaxed">
                Rejoins des groupes de révision BAC/BFEM, clubs de sciences, sport scolaire, lecture ou musique.
              </p>
            </article>

            <article className="rounded-3xl bg-[#FFF9FC] dark:bg-[#261E3D] p-6 border border-[#58B9F5]/20 dark:border-white/10 sf-card-interactive space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-[#58B9F5]/15 dark:bg-[#58B9F5]/20 text-[#1B7EC2] dark:text-[#58B9F5] flex items-center justify-center">
                <GraduationCap className="w-6 h-6" />
              </div>
              <h3 className="font-display font-bold text-lg text-[#29233A] dark:text-white">
                Retrouve tes futurs camarades
              </h3>
              <p className="text-sm text-[#655E7A] dark:text-[#B6ACC9] leading-relaxed">
                Prépare ton entrée dans ton futur lycée ou collège et fais connaissance avant même la rentrée.
              </p>
            </article>

            <article className="rounded-3xl bg-[#FFF9FC] dark:bg-[#261E3D] p-6 border border-[#75D8B2]/25 dark:border-white/10 sf-card-interactive space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-[#75D8B2]/20 dark:bg-[#75D8B2]/20 text-[#15805A] dark:text-[#75D8B2] flex items-center justify-center">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <h3 className="font-display font-bold text-lg text-[#29233A] dark:text-white">
                Protège ta vie privée
              </h3>
              <p className="text-sm text-[#655E7A] dark:text-[#B6ACC9] leading-relaxed">
                Confidentialité activée par défaut, demandes de messages filtrées, blocage et signalement accessibles en un geste.
              </p>
            </article>
          </div>
        </div>
      </section>

      {/* Section Fonctionnement ouvert + Sécurité des mineurs */}
      <section id="securite" className="py-14 lg:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid lg:grid-cols-2 gap-8 items-start">
          <div className="rounded-3xl bg-white dark:bg-[#1D1730] p-7 sm:p-8 sf-card-shadow border border-[#8650CF]/12 dark:border-white/10 space-y-5">
            <div className="inline-flex items-center gap-2 text-xs font-bold text-[#8650CF] dark:text-[#B994F2] uppercase tracking-wider">
              <Sparkles className="w-4 h-4" />
              <span>Fonctionnement ouvert et transparent</span>
            </div>
            <h2 className="font-display font-extrabold text-2xl text-[#29233A] dark:text-white [text-wrap:balance]">
              Accessible à tous les élèves admissibles du Sénégal
            </h2>
            <ul className="space-y-3.5 text-sm text-[#655E7A] dark:text-[#B6ACC9]">
              <li className="flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-[#75D8B2] shrink-0 mt-0.5" />
                <span>
                  <strong className="text-[#29233A] dark:text-white">Aucune autorisation scolaire ni code obligatoire :</strong> ton compte ne dépend d’aucun partenariat avec ton établissement.
                </span>
              </li>
              <li className="flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-[#75D8B2] shrink-0 mt-0.5" />
                <span>
                  <strong className="text-[#29233A] dark:text-white">Déclaration libre d’établissement :</strong> si ton collège ou lycée n’apparaît pas encore dans la liste, tu peux le proposer immédiatement sans bloquer ton inscription.
                </span>
              </li>
              <li className="flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-[#75D8B2] shrink-0 mt-0.5" />
                <span>
                  <strong className="text-[#29233A] dark:text-white">Transparence claire :</strong> la plateforme distingue toujours un <em>établissement déclaré</em> d’une <em>scolarité officiellement vérifiée</em>.
                </span>
              </li>
            </ul>

            <div className="pt-2">
              <p className="text-xs font-semibold text-[#655E7A] dark:text-[#B6ACC9] mb-2 flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-[#8650CF]" />
                <span>Les 14 régions du Sénégal couvertes dès le lancement :</span>
              </p>
              <p className="text-xs text-[#655E7A] dark:text-[#B6ACC9] leading-relaxed">
                {SENEGAL_REGIONS.map((r) => r.name).join(' · ')}
              </p>
            </div>
          </div>

          <div className="rounded-3xl sf-gradient-primary text-white p-7 sm:p-8 sf-card-shadow space-y-5">
            <div className="inline-flex items-center gap-2 text-xs font-bold text-[#FFD66B] uppercase tracking-wider">
              <Lock className="w-4 h-4" />
              <span>Sécurité & protection des mineurs</span>
            </div>
            <h2 className="font-display font-extrabold text-2xl">
              Un cadre sain, modéré et respectueux
            </h2>
            <p className="text-sm text-white/90 leading-relaxed">
              Parce que SCHOOLFRIENDS s’adresse aux collégiens et lycéens, la sécurité est intégrée dès la conception de chaque écran :
            </p>
            <div className="grid sm:grid-cols-2 gap-3 text-sm">
              <div className="rounded-2xl bg-white/12 p-4 space-y-1">
                <p className="font-bold">Confidentialité par défaut</p>
                <p className="text-xs text-white/80">Numéro et e-mail masqués ; contrôle total de tes contacts.</p>
              </div>
              <div className="rounded-2xl bg-white/12 p-4 space-y-1">
                <p className="font-bold">Consentement adapté à l’âge</p>
                <p className="text-xs text-white/80">Vérification d’âge et accord parental pour les mineurs.</p>
              </div>
              <div className="rounded-2xl bg-white/12 p-4 space-y-1">
                <p className="font-bold">Demandes de messages filtrées</p>
                <p className="text-xs text-white/80">Aucun inconnu ne s’impose dans tes conversations principales.</p>
              </div>
              <div className="rounded-2xl bg-white/12 p-4 space-y-1">
                <p className="font-bold">Blocage & modération</p>
                <p className="text-xs text-white/80">Outils immédiats pour bloquer et signaler tout abus.</p>
              </div>
            </div>

            <div className="pt-2 flex flex-wrap gap-3">
              <Button
                variant="secondary"
                className="!bg-white !text-[#29233A] !border-transparent hover:!bg-[#FFF9FC]"
                onClick={() => onNavigate('register')}
              >
                Rejoindre SCHOOLFRIENDS
              </Button>
              <Button
                variant="ghost"
                className="!text-white hover:!bg-white/15"
                onClick={() => onNavigate('profile-setup')}
              >
                Tester la configuration du profil
              </Button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
