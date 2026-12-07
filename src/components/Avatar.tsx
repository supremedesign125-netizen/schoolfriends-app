import React, { useEffect, useState } from 'react';

interface AvatarProps {
  name: string;
  src?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

export const Avatar: React.FC<AvatarProps> = ({
  name,
  src,
  size = 'md',
  className = '',
}) => {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  const initials = name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('');

  const sizeClasses = {
    sm: 'w-9 h-9 text-xs',
    md: 'w-11 h-11 text-sm',
    lg: 'w-16 h-16 text-lg',
    xl: 'w-24 h-24 text-2xl',
  }[size];

  if (!src || failed) {
    return (
      <div
        aria-label={name}
        className={`${sizeClasses} rounded-full flex items-center justify-center font-display font-bold text-white shrink-0 bg-gradient-to-br from-[#8650CF] to-[#F47C98] shadow-xs ${className}`}
      >
        {initials || 'SF'}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={name}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`${sizeClasses} rounded-full object-cover shrink-0 ring-2 ring-[#8650CF]/15 dark:ring-white/15 ${className}`}
    />
  );
};
