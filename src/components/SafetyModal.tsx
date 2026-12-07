import React, { useState } from 'react';
import { ShieldAlert, Ban, X, CheckCircle2, AlertCircle } from 'lucide-react';
import { isSupabaseConfigured } from '../configuration/supabase';
import { supabaseSafetyService } from '../services';
import { Button } from './Button';
import { SupabaseStatusBanner } from './SupabaseStatusBanner';

interface SafetyModalProps {
  open: boolean;
  targetName: string;
  targetId?: string;
  targetType?: 'user' | 'post' | 'message' | 'group';
  mode: 'report' | 'block';
  onClose: () => void;
  onActionCompleted?: () => void;
}

export const SafetyModal: React.FC<SafetyModalProps> = ({
  open,
  targetName,
  targetId,
  targetType = 'user',
  mode,
  onClose,
  onActionCompleted,
}) => {
  const [reason, setReason] = useState('Comportement irrespectueux ou harcèlement');
  const [details, setDetails] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);

  if (!open) return null;

  const handleConfirm = async () => {
    setErrorMessage('');
    if (!isSupabaseConfigured) {
      setErrorMessage(
        'Configuration Supabase en attente : le signalement/blocage réel nécessite VITE_SUPABASE_URL et VITE_SUPABASE_ANON_KEY.'
      );
      return;
    }

    setLoading(true);
    const resolvedTargetId = targetId || targetName;

    const result =
      mode === 'report'
        ? await supabaseSafetyService.submitReport({
            targetId: resolvedTargetId,
            targetLabel: targetName,
            targetType,
            reason,
            details: details.trim(),
          })
        : await supabaseSafetyService.blockUser(resolvedTargetId, targetName);

    setLoading(false);

    if (!result.ok) {
      setErrorMessage(result.errorMessage ?? 'Action impossible pour le moment.');
      return;
    }

    setSubmitted(true);
    onActionCompleted?.();
  };

  const handleClose = () => {
    setSubmitted(false);
    setErrorMessage('');
    setDetails('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="safety-modal-title"
    >
      <div className="w-full max-w-md rounded-3xl bg-white dark:bg-[#1D1730] p-6 sf-card-shadow border border-[#8650CF]/15 dark:border-white/10">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#F47C98]/15 text-[#C82854] dark:text-[#F47C98] flex items-center justify-center shrink-0">
              {mode === 'report' ? <ShieldAlert className="w-5 h-5" /> : <Ban className="w-5 h-5" />}
            </div>
            <div>
              <h3
                id="safety-modal-title"
                className="font-display font-bold text-lg text-[#29233A] dark:text-white"
              >
                {mode === 'report' ? 'Signaler un contenu ou élève' : 'Bloquer cet utilisateur'}
              </h3>
              <p className="text-xs text-[#655E7A] dark:text-[#B6ACC9]">{targetName}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Fermer"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-[#655E7A] hover:bg-[#8650CF]/10 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <SupabaseStatusBanner compact className="mt-4" />

        {submitted ? (
          <div className="mt-5 space-y-4">
            <div className="rounded-2xl bg-[#75D8B2]/15 p-4 flex items-start gap-3 text-sm text-[#15805A] dark:text-[#75D8B2]">
              <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
              <p>
                {mode === 'report'
                  ? 'Signalement enregistré dans la base sécurisée Supabase. L’équipe de modération SCHOOLFRIENDS pourra l’examiner.'
                  : `${targetName} a bien été bloqué dans vos paramètres de sécurité.`}
              </p>
            </div>
            <Button fullWidth onClick={handleClose}>
              Fermer
            </Button>
          </div>
        ) : (
          <div className="mt-5 space-y-4">
            {mode === 'report' ? (
              <div className="space-y-3">
                <div className="space-y-1.5">
                  <label
                    htmlFor="report-reason"
                    className="block text-sm font-semibold text-[#29233A] dark:text-white"
                  >
                    Motif du signalement
                  </label>
                  <select
                    id="report-reason"
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    className="w-full min-h-[44px] rounded-2xl bg-[#FFF9FC] dark:bg-[#261E3D] px-3.5 py-2 text-sm border border-[#8650CF]/20 dark:border-white/15"
                  >
                    <option>Comportement irrespectueux ou harcèlement</option>
                    <option>Usurpation d’identité</option>
                    <option>Contenu inapproprié pour des mineurs</option>
                    <option>Messages indésirables</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label
                    htmlFor="report-details"
                    className="block text-xs font-semibold text-[#655E7A] dark:text-[#B6ACC9]"
                  >
                    Précisions facultatives
                  </label>
                  <textarea
                    id="report-details"
                    rows={2}
                    maxLength={250}
                    value={details}
                    onChange={(e) => setDetails(e.target.value)}
                    placeholder="Décris brièvement la situation..."
                    className="w-full rounded-2xl bg-[#FFF9FC] dark:bg-[#261E3D] px-3.5 py-2 text-sm border border-[#8650CF]/20 dark:border-white/15"
                  />
                </div>
              </div>
            ) : (
              <p className="text-sm text-[#655E7A] dark:text-[#B6ACC9] leading-relaxed">
                En bloquant {targetName}, cette personne ne pourra plus voir votre profil, vous envoyer de demande d’amitié ni vous écrire dans la messagerie.
              </p>
            )}

            {errorMessage && (
              <div
                role="alert"
                className="rounded-2xl bg-[#F47C98]/15 border border-[#F47C98]/40 p-3 flex items-start gap-2 text-xs font-medium text-[#B4234D] dark:text-[#FF9EB5]"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{errorMessage}</span>
              </div>
            )}

            <div className="flex items-center justify-end gap-3 pt-2">
              <Button variant="ghost" onClick={handleClose} disabled={loading}>
                Annuler
              </Button>
              <Button variant="danger" onClick={handleConfirm} disabled={loading}>
                {loading
                  ? 'Enregistrement...'
                  : mode === 'report'
                    ? 'Envoyer le signalement'
                    : 'Confirmer le blocage'}
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
