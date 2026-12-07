import React from 'react';
import { CheckCircle2, Clock, Info } from 'lucide-react';
import { SchoolVerificationStatus } from '../types';

interface VerificationBadgeProps {
  status: SchoolVerificationStatus;
  compact?: boolean;
}

export const VerificationBadge: React.FC<VerificationBadgeProps> = ({
  status,
  compact = false,
}) => {
  if (status === 'verified') {
    return (
      <span
        title="Scolarité officiellement vérifiée par la modération SCHOOLFRIENDS"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#15805A] dark:text-[#75D8B2]"
      >
        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
        <span>{compact ? 'Scolarité vérifiée' : 'Scolarité officiellement vérifiée'}</span>
      </span>
    );
  }

  if (status === 'pending_review') {
    return (
      <span
        title="Demande de vérification scolaire en cours d’examen"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-[#8B5D00] dark:text-[#FFD66B]"
      >
        <Clock className="w-3.5 h-3.5 shrink-0" />
        <span>{compact ? 'Vérification en cours' : 'Scolarité en cours d’examen'}</span>
      </span>
    );
  }

  return (
    <span
      title="Établissement déclaré librement par l’élève (distinct d’une vérification officielle)"
      className="inline-flex items-center gap-1.5 text-xs font-medium text-[#655E7A] dark:text-[#B6ACC9]"
    >
      <Info className="w-3.5 h-3.5 shrink-0 text-[#8650CF] dark:text-[#B994F2]" />
      <span>{compact ? 'Établissement déclaré' : 'Établissement déclaré (non vérifié)'}</span>
    </span>
  );
};
