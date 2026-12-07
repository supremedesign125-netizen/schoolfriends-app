import React from 'react';

export type ButtonVariant = 'primary' | 'secondary' | 'gradient' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

export const Button: React.FC<ButtonProps> = ({
  variant = 'primary',
  size = 'md',
  fullWidth = false,
  leftIcon,
  rightIcon,
  className = '',
  children,
  type = 'button',
  ...rest
}) => {
  const base =
    'inline-flex items-center justify-center gap-2 font-semibold rounded-full transition-all duration-150 ease-out whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8650CF] focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#141020] disabled:opacity-50 disabled:cursor-not-allowed disabled:active:scale-100 active:scale-[0.98]';

  const sizes: Record<ButtonSize, string> = {
    sm: 'min-h-[40px] px-4 py-2 text-xs',
    md: 'min-h-[44px] px-5 py-2.5 text-sm',
    lg: 'min-h-[48px] px-7 py-3 text-base',
  };

  const variants: Record<ButtonVariant, string> = {
    primary:
      'bg-[#8650CF] hover:bg-[#713BC0] text-white shadow-md shadow-[#8650CF]/20 hover:shadow-lg hover:shadow-[#8650CF]/25',
    secondary:
      'bg-white dark:bg-[#261E3D] text-[#29233A] dark:text-[#F9F5FF] border border-[#8650CF]/28 dark:border-white/15 hover:border-[#8650CF] hover:bg-[#F7F1FA] dark:hover:bg-[#31274E]',
    gradient:
      'sf-gradient-cta text-white shadow-md shadow-[#8650CF]/25 hover:brightness-105 hover:shadow-lg',
    ghost:
      'bg-transparent text-[#655E7A] dark:text-[#B6ACC9] hover:text-[#29233A] dark:hover:text-white hover:bg-[#8650CF]/10 dark:hover:bg-white/10',
    danger:
      'bg-[#F47C98]/15 text-[#B4234D] dark:text-[#FF9EB5] border border-[#F47C98]/40 hover:bg-[#F47C98]/25',
  };

  return (
    <button
      type={type}
      className={`${base} ${sizes[size]} ${variants[variant]} ${fullWidth ? 'w-full' : ''} ${className}`}
      {...rest}
    >
      {leftIcon && <span className="shrink-0">{leftIcon}</span>}
      <span>{children}</span>
      {rightIcon && <span className="shrink-0">{rightIcon}</span>}
    </button>
  );
};
