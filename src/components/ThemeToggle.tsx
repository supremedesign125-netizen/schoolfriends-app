import React from 'react';
import { Moon, Sun } from 'lucide-react';
import { ThemeMode } from '../hooks/useTheme';

interface ThemeToggleProps {
  theme: ThemeMode;
  onToggle: () => void;
  showLabel?: boolean;
  tone?: 'surface' | 'on-primary';
  className?: string;
}

export const ThemeToggle: React.FC<ThemeToggleProps> = ({
  theme,
  onToggle,
  showLabel = false,
  tone = 'surface',
  className = '',
}) => {
  const toneStyles =
    tone === 'on-primary'
      ? 'border-white/25 bg-white/15 hover:bg-white/25 text-white'
      : 'border-[#8650CF]/20 dark:border-white/15 bg-white/90 dark:bg-[#261E3D] text-[#29233A] dark:text-[#F9F5FF] hover:border-[#8650CF]';

  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={theme === 'dark' ? 'Passer au mode clair' : 'Passer au mode sombre'}
      className={`inline-flex items-center justify-center gap-2 min-h-[44px] min-w-[44px] px-3 rounded-full border transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8650CF] cursor-pointer whitespace-nowrap shrink-0 ${toneStyles} ${className}`}
    >
      {theme === 'dark' ? (
        <>
          <Sun className="w-4 h-4 text-[#FFD66B]" />
          {showLabel && <span className="text-xs font-semibold">Mode clair</span>}
        </>
      ) : (
        <>
          <Moon className={`w-4 h-4 ${tone === 'on-primary' ? 'text-white' : 'text-[#8650CF]'}`} />
          {showLabel && <span className="text-xs font-semibold">Mode sombre</span>}
        </>
      )}
    </button>
  );
};
