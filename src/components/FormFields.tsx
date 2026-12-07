import React, { useState } from 'react';
import { ChevronDown, Eye, EyeOff } from 'lucide-react';

interface BaseFieldProps {
  label: string;
  id: string;
  error?: string;
  helperText?: string;
  leftIcon?: React.ReactNode;
}

interface TextFieldProps
  extends BaseFieldProps,
    Omit<React.InputHTMLAttributes<HTMLInputElement>, 'id'> {}

export const TextField: React.FC<TextFieldProps> = ({
  label,
  id,
  error,
  helperText,
  leftIcon,
  className = '',
  ...props
}) => (
  <div className="space-y-1.5">
    <label
      htmlFor={id}
      className="block text-sm font-semibold text-[#29233A] dark:text-[#F9F5FF]"
    >
      {label}
    </label>
    <div className="relative">
      {leftIcon && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#655E7A] dark:text-[#B6ACC9] flex items-center justify-center"
        >
          {leftIcon}
        </span>
      )}
      <input
        id={id}
        className={`w-full min-h-[46px] rounded-2xl bg-white dark:bg-[#261E3D] ${
          leftIcon ? 'pl-10' : 'pl-4'
        } pr-4 py-2.5 text-sm text-[#29233A] dark:text-[#F9F5FF] placeholder:text-[#655E7A]/60 dark:placeholder:text-[#B6ACC9]/60 border transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-[#8650CF]/40 ${
          error
            ? 'border-[#F47C98] focus:border-[#F47C98]'
            : 'border-[#8650CF]/20 dark:border-white/15 hover:border-[#8650CF]/45 focus:border-[#8650CF]'
        } ${className}`}
        {...props}
      />
    </div>
    {error ? (
      <p className="text-xs font-medium text-[#C82854] dark:text-[#FF94AF]" role="alert">
        {error}
      </p>
    ) : helperText ? (
      <p className="text-xs text-[#655E7A] dark:text-[#B6ACC9]">{helperText}</p>
    ) : null}
  </div>
);

export const PasswordField: React.FC<TextFieldProps> = ({
  label,
  id,
  error,
  helperText,
  leftIcon,
  className = '',
  ...props
}) => {
  const [visible, setVisible] = useState(false);

  return (
    <div className="space-y-1.5">
      <label
        htmlFor={id}
        className="block text-sm font-semibold text-[#29233A] dark:text-[#F9F5FF]"
      >
        {label}
      </label>
      <div className="relative">
        {leftIcon && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#655E7A] dark:text-[#B6ACC9] flex items-center justify-center"
          >
            {leftIcon}
          </span>
        )}
        <input
          id={id}
          type={visible ? 'text' : 'password'}
          className={`w-full min-h-[46px] rounded-2xl bg-white dark:bg-[#261E3D] ${
            leftIcon ? 'pl-10' : 'pl-4'
          } pr-12 py-2.5 text-sm text-[#29233A] dark:text-[#F9F5FF] placeholder:text-[#655E7A]/60 dark:placeholder:text-[#B6ACC9]/60 border transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-[#8650CF]/40 ${
            error
              ? 'border-[#F47C98] focus:border-[#F47C98]'
              : 'border-[#8650CF]/20 dark:border-white/15 hover:border-[#8650CF]/45 focus:border-[#8650CF]'
          } ${className}`}
          {...props}
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
          className="absolute right-1.5 top-1/2 -translate-y-1/2 min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-[#655E7A] dark:text-[#B6ACC9] hover:text-[#8650CF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8650CF] cursor-pointer"
        >
          {visible ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
        </button>
      </div>
      {error ? (
        <p className="text-xs font-medium text-[#C82854] dark:text-[#FF9EB5]" role="alert">
          {error}
        </p>
      ) : helperText ? (
        <p className="text-xs text-[#655E7A] dark:text-[#B6ACC9]">{helperText}</p>
      ) : null}
    </div>
  );
};

interface SelectFieldProps
  extends BaseFieldProps,
    Omit<React.SelectHTMLAttributes<HTMLSelectElement>, 'id'> {
  options: { value: string; label: string }[];
}

export const SelectField: React.FC<SelectFieldProps> = ({
  label,
  id,
  error,
  helperText,
  options,
  className = '',
  ...props
}) => (
  <div className="space-y-1.5">
    <label
      htmlFor={id}
      className="block text-sm font-semibold text-[#29233A] dark:text-[#F9F5FF]"
    >
      {label}
    </label>
    <div className="relative">
      <select
        id={id}
        className={`w-full min-h-[46px] appearance-none rounded-2xl bg-white dark:bg-[#261E3D] pl-4 pr-10 py-2.5 text-sm text-[#29233A] dark:text-[#F9F5FF] border transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-[#8650CF]/40 ${
          error
            ? 'border-[#F47C98]'
            : 'border-[#8650CF]/20 dark:border-white/15 hover:border-[#8650CF]/45 focus:border-[#8650CF]'
        } ${className}`}
        {...props}
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
      <ChevronDown
        aria-hidden="true"
        className="w-4 h-4 text-[#655E7A] dark:text-[#B6ACC9] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
      />
    </div>
    {error ? (
      <p className="text-xs font-medium text-[#C82854] dark:text-[#FF94AF]" role="alert">
        {error}
      </p>
    ) : helperText ? (
      <p className="text-xs text-[#655E7A] dark:text-[#B6ACC9]">{helperText}</p>
    ) : null}
  </div>
);

interface SegmentedToggleProps<T extends string> {
  value: T;
  onChange: (val: T) => void;
  options: { value: T; label: string }[];
}

export function SegmentedToggle<T extends string>({
  value,
  onChange,
  options,
}: SegmentedToggleProps<T>) {
  return (
    <div className="grid grid-cols-2 gap-1.5 p-1.5 rounded-2xl bg-[#F3ECF9] dark:bg-[#261E3D] border border-[#8650CF]/10 dark:border-white/10">
      {options.map((opt) => {
        const active = value === opt.value;
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => onChange(opt.value)}
            className={`min-h-[40px] rounded-xl px-3 py-2 text-xs sm:text-sm font-semibold transition-all duration-150 whitespace-nowrap truncate cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8650CF] ${
              active
                ? 'bg-[#8650CF] text-white shadow-sm'
                : 'text-[#655E7A] dark:text-[#B6ACC9] hover:text-[#29233A] dark:hover:text-white'
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
