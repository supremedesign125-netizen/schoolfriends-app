import React from 'react';
import { Database, AlertCircle } from 'lucide-react';
import { isSupabaseConfigured, supabaseConfigStatus } from '../configuration/supabase';

interface SupabaseStatusBannerProps {
  compact?: boolean;
  className?: string;
}

export const SupabaseStatusBanner: React.FC<SupabaseStatusBannerProps> = ({
  compact = false,
  className = '',
}) => {
  if (isSupabaseConfigured) return null;

  return (
    <div
      role="status"
      className={`rounded-2xl bg-[#FFF4D6] dark:bg-[#FFD66B]/12 border border-[#FFD66B]/60 p-3.5 text-xs text-[#6B4700] dark:text-[#FFD66B] flex items-start gap-2.5 ${className}`}
    >
      {compact ? (
        <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
      ) : (
        <Database className="w-4 h-4 shrink-0 mt-0.5" />
      )}
      <div className="space-y-0.5 leading-relaxed">
        <p className="font-bold">Configuration Supabase en attente</p>
        {!compact && <p>{supabaseConfigStatus.message}</p>}
      </div>
    </div>
  );
};
