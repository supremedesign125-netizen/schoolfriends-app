import React, { useState } from 'react';
import { BRAND_ASSETS, BRAND_IDENTITY } from '../config/brand';

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export const CompactBrandMark: React.FC<{ size?: number; className?: string }> = ({
  size = 36,
  className = '',
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 64 64"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-label="Symbole compact SCHOOLFRIENDS"
    className={`shrink-0 ${className}`}
  >
    <defs>
      <linearGradient id="sf-compact-grad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#8650CF" />
        <stop offset="58%" stopColor="#F47C98" />
        <stop offset="100%" stopColor="#FFD66B" />
      </linearGradient>
    </defs>
    <rect width="64" height="64" rx="18" fill="url(#sf-compact-grad)" />
    <path
      d="M42.5 20.5C40 17.3 35.8 15.6 31.2 15.6C24.5 15.6 19.5 19.3 19.5 24.6C19.5 30.1 24.4 32.3 31.1 33.8C36.4 35 38.4 36.2 38.4 38.7C38.4 41.3 35.4 43.2 31.3 43.2C27.1 43.2 23.5 41.6 21.1 38.7L16.5 44C19.8 47.8 25.1 50 31.1 50C39.6 50 45.1 45.7 45.1 39.5C45.1 33.7 40.7 31.2 33.2 29.5C28.1 28.4 26.2 27.3 26.2 25.1C26.2 22.9 28.4 21.4 31.9 21.4C35.2 21.4 38.1 22.5 40 24.7L42.5 20.5Z"
      fill="#FFFFFF"
    />
  </svg>
);

export const BrandLogo: React.FC<BrandLogoProps> = ({ size = 'md', className = '' }) => {
  const [imgError, setImgError] = useState(false);

  const sizeStyles = {
    sm: 'h-10 sm:h-11 w-auto',
    md: 'h-20 w-auto',
    lg: 'h-28 sm:h-36 w-auto',
  }[size];

  if (imgError) {
    return (
      <div className={`inline-flex items-center gap-2.5 ${className}`}>
        <CompactBrandMark size={size === 'lg' ? 48 : 34} />
        <span className="font-display font-extrabold tracking-tight text-[#29233A] dark:text-white text-xl">
          {BRAND_IDENTITY.name}
        </span>
      </div>
    );
  }

  return (
    <div
      className={`inline-flex items-center justify-center rounded-2xl bg-white px-2.5 py-1.5 shadow-sm ring-1 ring-[#8650CF]/12 dark:ring-white/20 transition-transform duration-150 ${className}`}
    >
      <img
        src={BRAND_ASSETS.officialLogo}
        alt={`${BRAND_IDENTITY.name} — ${BRAND_IDENTITY.slogan}`}
        referrerPolicy="no-referrer"
        onError={() => setImgError(true)}
        className={`${sizeStyles} object-contain select-none`}
      />
    </div>
  );
};
