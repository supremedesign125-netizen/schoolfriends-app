import React, { useEffect, useState } from 'react';
import { motion, useMotionValue, useReducedMotion, useSpring, useTransform } from 'motion/react';
import { ArrowRight } from 'lucide-react';
import { CompactBrandMark } from '../components/BrandLogo';
import { BRAND_ASSETS, BRAND_IDENTITY } from '../config/brand';

interface SplashEntryPageProps {
  onComplete: () => void;
  durationMs?: number;
}

export const SplashEntryPage: React.FC<SplashEntryPageProps> = ({
  onComplete,
  durationMs = 3800,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const [logoError, setLogoError] = useState(false);

  // Valeurs de parallaxe 3D pilotées par le pointeur
  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);

  const springConfig = { stiffness: 120, damping: 18, mass: 0.6 };
  const smoothX = useSpring(pointerX, springConfig);
  const smoothY = useSpring(pointerY, springConfig);

  const tiltY = useTransform(smoothX, [-0.5, 0.5], [-10, 10]);
  const tiltX = useTransform(smoothY, [-0.5, 0.5], [8, -8]);
  const ringOffsetX = useTransform(smoothX, [-0.5, 0.5], [-16, 16]);
  const ringOffsetY = useTransform(smoothY, [-0.5, 0.5], [-12, 12]);

  useEffect(() => {
    const timer = window.setTimeout(
      onComplete,
      prefersReducedMotion ? Math.min(durationMs, 2200) : durationMs
    );
    return () => window.clearTimeout(timer);
  }, [durationMs, onComplete, prefersReducedMotion]);

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (prefersReducedMotion) return;
    const rect = event.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const nx = (event.clientX - rect.left) / rect.width - 0.5;
    const ny = (event.clientY - rect.top) / rect.height - 0.5;
    pointerX.set(nx);
    pointerY.set(ny);
  };

  const handlePointerLeave = () => {
    pointerX.set(0);
    pointerY.set(0);
  };

  return (
    <motion.main
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, scale: prefersReducedMotion ? 1 : 1.03 }}
      transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      aria-label="Écran de bienvenue SCHOOLFRIENDS"
      className="relative min-h-screen w-full overflow-hidden flex flex-col items-center justify-center px-4 py-10 bg-[#FFF9FC] dark:bg-[#141020] text-[#29233A] dark:text-white select-none"
    >
      {/* Halo ambiant strictement fidèle aux couleurs du logo SCHOOLFRIENDS */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <div
          className="absolute -top-24 -left-24 w-80 h-80 sm:w-[28rem] sm:h-[28rem] rounded-full blur-3xl opacity-35 dark:opacity-25"
          style={{
            background: 'radial-gradient(circle, #8650CF 0%, transparent 70%)',
          }}
        />
        <div
          className="absolute top-1/4 -right-24 w-72 h-72 sm:w-[26rem] sm:h-[26rem] rounded-full blur-3xl opacity-35 dark:opacity-20"
          style={{
            background: 'radial-gradient(circle, #58B9F5 0%, transparent 70%)',
          }}
        />
        <div
          className="absolute -bottom-24 left-1/4 w-72 h-72 sm:w-[24rem] sm:h-[24rem] rounded-full blur-3xl opacity-35 dark:opacity-20"
          style={{
            background: 'radial-gradient(circle, #F47C98 0%, transparent 70%)',
          }}
        />
        <div
          className="absolute bottom-8 right-1/4 w-64 h-64 rounded-full blur-3xl opacity-30 dark:opacity-15"
          style={{
            background: 'radial-gradient(circle, #FFD66B 0%, transparent 70%)',
          }}
        />
        <div
          className="absolute top-1/3 left-1/3 w-56 h-56 rounded-full blur-3xl opacity-25 dark:opacity-15"
          style={{
            background: 'radial-gradient(circle, #75D8B2 0%, transparent 72%)',
          }}
        />
      </div>

      {/* Scène centrale 3D épurée */}
      <div className="relative z-10 w-full max-w-2xl flex flex-col items-center text-center gap-8 sm:gap-10">
        {/* Conteneur perspective 3D */}
        <div
          className="relative flex items-center justify-center w-full py-6 sm:py-8"
          style={{ perspective: '1200px' }}
        >
          <motion.div
            style={{
              rotateX: prefersReducedMotion ? 0 : tiltX,
              rotateY: prefersReducedMotion ? 0 : tiltY,
              transformStyle: 'preserve-3d',
            }}
            animate={
              prefersReducedMotion
                ? undefined
                : {
                    y: [0, -10, 0],
                    rotateZ: [-0.6, 0.6, -0.6],
                  }
            }
            transition={{
              duration: 5.5,
              repeat: Infinity,
              ease: 'easeInOut',
            }}
            className="relative flex items-center justify-center"
          >
            {/* Plan arrière 3D : anneaux orbitaux aux couleurs du logo */}
            <motion.div
              aria-hidden="true"
              style={{
                x: prefersReducedMotion ? 0 : ringOffsetX,
                y: prefersReducedMotion ? 0 : ringOffsetY,
                transform: 'translateZ(-70px)',
                transformStyle: 'preserve-3d',
              }}
              className="pointer-events-none absolute inset-0 flex items-center justify-center"
            >
              {/* Anneau orbital principal Violet -> Rose -> Jaune */}
              <motion.div
                animate={
                  prefersReducedMotion
                    ? undefined
                    : { rotateZ: [0, 360] }
                }
                transition={{
                  duration: 22,
                  repeat: Infinity,
                  ease: 'linear',
                }}
                className="w-[290px] h-[290px] sm:w-[390px] sm:h-[390px] rounded-full border-[2.5px] opacity-65 dark:opacity-55"
                style={{
                  borderColor: 'transparent',
                  background:
                    'linear-gradient(135deg, #8650CF, #F47C98, #FFD66B, #58B9F5, #75D8B2) border-box',
                  WebkitMask:
                    'linear-gradient(#fff 0 0) padding-box, linear-gradient(#fff 0 0)',
                  WebkitMaskComposite: 'xor',
                  maskComposite: 'exclude',
                  transform: 'rotateX(68deg) rotateY(-14deg)',
                }}
              />

              {/* Anneau orbital secondaire Bleu ciel & Vert menthe */}
              <motion.div
                animate={
                  prefersReducedMotion
                    ? undefined
                    : { rotateZ: [360, 0] }
                }
                transition={{
                  duration: 18,
                  repeat: Infinity,
                  ease: 'linear',
                }}
                className="absolute w-[250px] h-[250px] sm:w-[340px] sm:h-[340px] rounded-full border-2 border-dashed border-[#58B9F5]/55 dark:border-[#58B9F5]/45"
                style={{
                  transform: 'rotateX(-62deg) rotateY(20deg)',
                }}
              />
            </motion.div>

            {/* Plan médian 3D : étoiles à 4 branches fidèles au logo officiel */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{ transform: 'translateZ(24px)' }}
            >
              <motion.svg
                viewBox="0 0 24 24"
                animate={prefersReducedMotion ? undefined : { y: [-5, 5, -5], rotate: [0, 12, 0] }}
                transition={{ duration: 4.2, repeat: Infinity, ease: 'easeInOut' }}
                className="absolute -top-4 left-3 sm:left-5 w-6 h-6 text-[#FFD66B] drop-shadow-sm"
                fill="currentColor"
              >
                <path d="M12 1L14.6 9.4L23 12L14.6 14.6L12 23L9.4 14.6L1 12L9.4 9.4L12 1Z" />
              </motion.svg>
              <motion.svg
                viewBox="0 0 24 24"
                animate={prefersReducedMotion ? undefined : { y: [4, -4, 4], rotate: [0, -10, 0] }}
                transition={{ duration: 3.8, repeat: Infinity, ease: 'easeInOut' }}
                className="absolute -bottom-3 right-4 sm:right-6 w-5 h-5 text-[#8650CF] dark:text-[#FFD66B] drop-shadow-sm"
                fill="currentColor"
              >
                <path d="M12 1L14.6 9.4L23 12L14.6 14.6L12 23L9.4 14.6L1 12L9.4 9.4L12 1Z" />
              </motion.svg>
            </div>

            {/* Plan principal 3D : Logo officiel SCHOOLFRIENDS uniquement */}
            <motion.div
              initial={{ opacity: 0, scale: 0.88, rotateX: 16 }}
              animate={{ opacity: 1, scale: 1, rotateX: 0 }}
              transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
              style={{ transform: 'translateZ(42px)' }}
              className="relative p-[3px] rounded-[2rem] shadow-[0_24px_56px_-14px_rgba(134,80,207,0.38)] dark:shadow-[0_26px_64px_-14px_rgba(134,80,207,0.55)]"
            >
              {/* Bordure biseautée 3D aux couleurs exactes du logo */}
              <div
                aria-hidden="true"
                className="absolute inset-0 rounded-[2rem]"
                style={{
                  background:
                    'linear-gradient(135deg, #8650CF 0%, #F47C98 34%, #FFD66B 66%, #58B9F5 84%, #75D8B2 100%)',
                }}
              />

              {/* Socle blanc fidèle préservant la lisibilité exacte du logo officiel */}
              <div className="relative rounded-[1.82rem] bg-white px-6 py-5 sm:px-10 sm:py-7 flex items-center justify-center">
                {logoError ? (
                  <div className="flex flex-col items-center gap-3 py-4 px-6">
                    <CompactBrandMark size={72} />
                    <span className="font-display font-extrabold text-2xl sm:text-3xl tracking-tight text-[#29233A]">
                      {BRAND_IDENTITY.name}
                    </span>
                  </div>
                ) : (
                  <img
                    src={BRAND_ASSETS.officialLogo}
                    alt={`${BRAND_IDENTITY.name} — ${BRAND_IDENTITY.slogan}`}
                    referrerPolicy="no-referrer"
                    onError={() => setLogoError(true)}
                    className="h-36 sm:h-48 md:h-52 w-auto max-w-[78vw] object-contain"
                  />
                )}
              </div>
            </motion.div>

            {/* Ombre portée 3D au sol */}
            <motion.div
              aria-hidden="true"
              animate={
                prefersReducedMotion
                  ? undefined
                  : { scaleX: [1, 0.9, 1], opacity: [0.32, 0.18, 0.32] }
              }
              transition={{ duration: 5.5, repeat: Infinity, ease: 'easeInOut' }}
              style={{ transform: 'translateY(118px) translateZ(-40px) rotateX(80deg)' }}
              className="pointer-events-none hidden sm:block absolute bottom-0 w-64 h-10 rounded-full bg-[#8650CF]/30 dark:bg-[#8650CF]/40 blur-xl"
            />
          </motion.div>
        </div>

        {/* Texte de bienvenue sobre et chaleureux */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
          className="space-y-2.5 max-w-xl"
        >
          <h1 className="font-display font-extrabold text-2xl sm:text-4xl tracking-tight text-[#29233A] dark:text-white [text-wrap:balance]">
            Bienvenue sur{' '}
            <span className="text-[#8650CF] dark:text-[#B994F2]">
              {BRAND_IDENTITY.name}
            </span>
          </h1>
          <p className="font-display font-bold text-base sm:text-xl text-[#655E7A] dark:text-[#B6ACC9]">
            {BRAND_IDENTITY.slogan}
          </p>
        </motion.div>

        {/* Barre de progression fluide & bouton discret Continuer / Passer */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, delay: 0.35, ease: [0.16, 1, 0.3, 1] }}
          className="flex flex-col items-center gap-4 pt-1"
        >
          <div
            aria-hidden="true"
            className="w-44 sm:w-52 h-1.5 rounded-full bg-[#8650CF]/15 dark:bg-white/15 overflow-hidden"
          >
            <motion.div
              initial={{ scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{
                duration: (prefersReducedMotion ? Math.min(durationMs, 2200) : durationMs) / 1000,
                ease: 'linear',
              }}
              style={{
                transformOrigin: 'left center',
                background:
                  'linear-gradient(90deg, #58B9F5 0%, #8650CF 38%, #F47C98 72%, #FFD66B 100%)',
              }}
              className="h-full w-full rounded-full"
            />
          </div>

          <button
            type="button"
            onClick={onComplete}
            className="inline-flex items-center justify-center gap-2 min-h-[44px] px-6 py-2.5 rounded-full bg-[#8650CF] hover:bg-[#6B36B8] text-white font-display font-bold text-sm shadow-md shadow-[#8650CF]/25 transition-all duration-150 active:scale-[0.98] cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8650CF] focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#141020]"
          >
            <span>Continuer</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </motion.div>
      </div>
    </motion.main>
  );
};
