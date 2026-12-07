import React, { useCallback, useEffect, useState } from 'react';
import {
  Search,
  UserPlus,
  Check,
  ShieldAlert,
  Clock,
  MessageCircle,
  Loader2,
  AlertCircle,
  ChevronDown,
  RotateCcw,
} from 'lucide-react';
import { Avatar } from '../components/Avatar';
import { SafetyModal } from '../components/SafetyModal';
import { SupabaseStatusBanner } from '../components/SupabaseStatusBanner';
import { VerificationBadge } from '../components/VerificationBadge';
import { SENEGAL_REGIONS, STUDENT_INTERESTS } from '../config/senegal';
import { isSupabaseConfigured } from '../configuration/supabase';
import { supabaseSocialService } from '../services';
import { AppRoute, AuthSessionUser, SchoolLevel, SenegalRegionId, StudentCardItem } from '../types';

interface DiscoverPageProps {
  authUser?: AuthSessionUser | null;
  initialQuery?: string;
  onClearInitialQuery?: () => void;
  onNavigate?: (route: AppRoute) => void;
}

export const DiscoverPage: React.FC<DiscoverPageProps> = ({
  authUser,
  initialQuery = '',
  onClearInitialQuery,
  onNavigate,
}) => {
  const [query, setQuery] = useState(initialQuery);
  const [regionFilter, setRegionFilter] = useState<string>('all');
  const [levelFilter, setLevelFilter] = useState<string>('all');
  const [interestFilter, setInterestFilter] = useState<string>('all');
  const [students, setStudents] = useState<StudentCardItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [actionMessage, setActionMessage] = useState('');
  const [busyStudentId, setBusyStudentId] = useState<string | null>(null);
  const [safetyTarget, setSafetyTarget] = useState<StudentCardItem | null>(null);

  useEffect(() => {
    const trimmed = initialQuery.trim();
    if (!trimmed) return;
    setQuery(trimmed);
    onClearInitialQuery?.();
  }, [initialQuery, onClearInitialQuery]);

  const loadStudents = useCallback(async () => {
    setLoading(true);
    setErrorMessage('');
    const res = await supabaseSocialService.discoverStudents({
      query: query.trim() || undefined,
      regionId: regionFilter !== 'all' ? (regionFilter as SenegalRegionId) : undefined,
      level: levelFilter !== 'all' ? (levelFilter as SchoolLevel) : undefined,
      interest: interestFilter !== 'all' ? interestFilter : undefined,
    });
    setLoading(false);

    if (!res.ok) {
      setStudents([]);
      setErrorMessage(res.errorMessage ?? 'Impossible de charger les profils.');
      return;
    }

    setStudents(res.data ?? []);
  }, [query, regionFilter, levelFilter, interestFilter]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadStudents();
    }, 180);
    return () => window.clearTimeout(timer);
  }, [loadStudents]);

  const handleFriendAction = async (student: StudentCardItem) => {
    setActionMessage('');

    if (!isSupabaseConfigured || !authUser) {
      setActionMessage(
        !isSupabaseConfigured
          ? 'Configuration Supabase en attente : les demandes d’amitié réelles nécessitent VITE_SUPABASE_URL et VITE_SUPABASE_ANON_KEY.'
          : 'Connecte-toi avec ton compte élève pour envoyer une demande d’amitié.'
      );
      return;
    }

    if (student.friendshipStatus === 'accepted') {
      onNavigate?.('messages');
      return;
    }

    if (student.friendshipStatus === 'pending_incoming') {
      onNavigate?.('friend-requests');
      return;
    }

    setBusyStudentId(student.id);

    if (student.friendshipStatus === 'pending_outgoing' && student.friendshipId) {
      const cancelRes = await supabaseSocialService.cancelOrRemoveFriendship(student.friendshipId);
      setBusyStudentId(null);
      if (!cancelRes.ok) {
        setActionMessage(cancelRes.errorMessage ?? 'Impossible d’annuler cette demande.');
        return;
      }
      setStudents((prev) =>
        prev.map((s) =>
          s.id === student.id
            ? { ...s, friendshipId: undefined, friendshipStatus: 'none', requestSent: false }
            : s
        )
      );
      return;
    }

    const res = await supabaseSocialService.sendFriendRequest(student.id);
    setBusyStudentId(null);

    if (!res.ok) {
      setActionMessage(res.errorMessage ?? 'Impossible d’envoyer la demande.');
      return;
    }

    setStudents((prev) =>
      prev.map((s) =>
        s.id === student.id
          ? {
              ...s,
              friendshipId: res.data?.friendshipId,
              friendshipStatus: 'pending_outgoing',
              requestSent: true,
            }
          : s
      )
    );
  };

  return (
    <div className="space-y-5">
      <div className="space-y-1">
        <h2 className="font-display font-extrabold text-2xl text-[#29233A] dark:text-white">
          Découvrir
        </h2>
        <p className="text-sm text-[#655E7A] dark:text-[#B6ACC9]">
          Rencontre des élèves à travers les 14 régions du Sénégal.
        </p>
      </div>

      <SupabaseStatusBanner compact />

      {/* Barre de recherche & filtres Région / Classe / Intérêts */}
      <div className="rounded-3xl bg-white dark:bg-[#1D1730] p-4 sm:p-5 sf-card-shadow border border-[#8650CF]/12 dark:border-white/10 space-y-3">
        <div className="relative">
          <Search className="w-4 h-4 text-[#655E7A] dark:text-[#B6ACC9] absolute left-4 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Rechercher un élève..."
            className="w-full min-h-[44px] rounded-full bg-[#FFF9FC] dark:bg-[#261E3D] pl-11 pr-4 text-sm border border-[#8650CF]/15 dark:border-white/10 focus:outline-none focus:ring-2 focus:ring-[#8650CF]/40 transition-colors"
          />
        </div>

        <div className="grid grid-cols-3 gap-2 sm:gap-2.5">
          <div className="relative">
            <select
              aria-label="Filtrer par région"
              value={regionFilter}
              onChange={(e) => setRegionFilter(e.target.value)}
              className="w-full appearance-none min-h-[42px] rounded-2xl bg-[#F7F1FA] dark:bg-[#261E3D] pl-3 sm:pl-3.5 pr-8 text-xs font-semibold text-[#29233A] dark:text-white border border-[#8650CF]/15 dark:border-white/10 hover:border-[#8650CF]/45 focus:outline-none focus:ring-2 focus:ring-[#8650CF]/40 transition-colors cursor-pointer truncate"
            >
              <option value="all">Région</option>
              {SENEGAL_REGIONS.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
            <ChevronDown className="w-4 h-4 text-[#655E7A] dark:text-[#B6ACC9] pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2" />
          </div>

          <div className="relative">
            <select
              aria-label="Filtrer par classe"
              value={levelFilter}
              onChange={(e) => setLevelFilter(e.target.value)}
              className="w-full appearance-none min-h-[42px] rounded-2xl bg-[#F7F1FA] dark:bg-[#261E3D] pl-3 sm:pl-3.5 pr-8 text-xs font-semibold text-[#29233A] dark:text-white border border-[#8650CF]/15 dark:border-white/10 hover:border-[#8650CF]/45 focus:outline-none focus:ring-2 focus:ring-[#8650CF]/40 transition-colors cursor-pointer truncate"
            >
              <option value="all">Classe</option>
              <option value="6ème">6ème</option>
              <option value="5ème">5ème</option>
              <option value="4ème">4ème</option>
              <option value="3ème">3ème</option>
              <option value="Seconde">Seconde</option>
              <option value="Première">Première</option>
              <option value="Terminale">Terminale</option>
            </select>
            <ChevronDown className="w-4 h-4 text-[#655E7A] dark:text-[#B6ACC9] pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2" />
          </div>

          <div className="relative">
            <select
              aria-label="Filtrer par intérêts"
              value={interestFilter}
              onChange={(e) => setInterestFilter(e.target.value)}
              className="w-full appearance-none min-h-[42px] rounded-2xl bg-[#F7F1FA] dark:bg-[#261E3D] pl-3 sm:pl-3.5 pr-8 text-xs font-semibold text-[#29233A] dark:text-white border border-[#8650CF]/15 dark:border-white/10 hover:border-[#8650CF]/45 focus:outline-none focus:ring-2 focus:ring-[#8650CF]/40 transition-colors cursor-pointer truncate"
            >
              <option value="all">Intérêts</option>
              {STUDENT_INTERESTS.map((i) => (
                <option key={i} value={i}>
                  {i}
                </option>
              ))}
            </select>
            <ChevronDown className="w-4 h-4 text-[#655E7A] dark:text-[#B6ACC9] pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2" />
          </div>
        </div>

        {(query.trim() !== '' ||
          regionFilter !== 'all' ||
          levelFilter !== 'all' ||
          interestFilter !== 'all') && (
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setRegionFilter('all');
                setLevelFilter('all');
                setInterestFilter('all');
              }}
              className="min-h-[34px] px-3 rounded-full text-xs font-semibold text-[#8650CF] dark:text-[#B994F2] hover:bg-[#8650CF]/10 inline-flex items-center gap-1.5 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8650CF]"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Réinitialiser les filtres</span>
            </button>
          </div>
        )}
      </div>

      {actionMessage && (
        <div
          role="alert"
          className="rounded-2xl bg-[#F47C98]/15 border border-[#F47C98]/40 px-4 py-3 text-xs font-medium text-[#B4234D] dark:text-[#FF9EB5] flex items-start gap-2"
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{actionMessage}</span>
        </div>
      )}

      {loading ? (
        <div className="rounded-3xl bg-white dark:bg-[#1D1730] p-10 text-center sf-card-shadow border border-[#8650CF]/12 dark:border-white/10 flex flex-col items-center gap-3">
          <Loader2 className="w-6 h-6 text-[#8650CF] animate-spin" />
          <p className="text-sm text-[#655E7A] dark:text-[#B6ACC9]">
            Recherche des élèves en cours...
          </p>
        </div>
      ) : errorMessage ? (
        <div className="rounded-3xl bg-white dark:bg-[#1D1730] p-8 text-center sf-card-shadow border border-[#F47C98]/30 space-y-2">
          <p className="font-display font-bold text-base text-[#29233A] dark:text-white">
            {errorMessage}
          </p>
          {!authUser && onNavigate && (
            <button
              type="button"
              onClick={() => onNavigate('login')}
              className="mt-2 min-h-[40px] px-5 rounded-full bg-[#8650CF] text-white text-xs font-bold cursor-pointer"
            >
              Se connecter
            </button>
          )}
        </div>
      ) : students.length === 0 ? (
        <div className="rounded-3xl bg-white dark:bg-[#1D1730] p-8 sm:p-10 text-center sf-card-shadow border border-[#8650CF]/12 dark:border-white/10 space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-[#8650CF]/12 dark:bg-[#8650CF]/20 text-[#8650CF] dark:text-[#B994F2] flex items-center justify-center mx-auto">
            <Search className="w-6 h-6" />
          </div>
          <div>
            <p className="font-display font-bold text-base text-[#29233A] dark:text-white">
              Aucun élève trouvé pour ces critères
            </p>
            <p className="text-sm text-[#655E7A] dark:text-[#B6ACC9] mt-1">
              Essaie d’élargir la région ou de réinitialiser les filtres.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setRegionFilter('all');
              setLevelFilter('all');
              setInterestFilter('all');
            }}
            className="min-h-[42px] px-5 rounded-full bg-[#F7F1FA] dark:bg-[#261E3D] text-xs font-bold text-[#8650CF] dark:text-[#B994F2] hover:bg-[#8650CF] hover:text-white transition-colors inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Réinitialiser la recherche</span>
          </button>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {students.map((student) => {
            const status = student.friendshipStatus ?? 'none';
            const busy = busyStudentId === student.id;
            return (
              <article
                key={student.id}
                className="relative rounded-3xl bg-white dark:bg-[#1D1730] p-5 sf-card-shadow sf-card-interactive border border-[#8650CF]/12 dark:border-white/10 flex flex-col justify-between gap-4"
              >
                <button
                  type="button"
                  onClick={() => setSafetyTarget(student)}
                  aria-label={`Signaler ${student.fullName}`}
                  title="Signaler ou bloquer"
                  className="absolute top-3.5 right-3.5 min-h-[36px] min-w-[36px] flex items-center justify-center rounded-xl text-[#655E7A] hover:text-[#C82854] hover:bg-[#F47C98]/15 cursor-pointer"
                >
                  <ShieldAlert className="w-4 h-4" />
                </button>

                <div className="space-y-3 text-center pt-1">
                  <div className="flex justify-center">
                    <Avatar name={student.fullName} src={student.avatarUrl} size="xl" />
                  </div>

                  <div className="space-y-1">
                    <h3 className="font-display font-bold text-lg text-[#29233A] dark:text-white">
                      {student.fullName}
                    </h3>
                    <p className="text-xs font-semibold text-[#8650CF] dark:text-[#B994F2]">
                      {student.level} · {student.regionName}
                    </p>
                    <p className="text-xs font-medium text-[#655E7A] dark:text-[#B6ACC9]">
                      {student.declaredSchoolName}
                      {student.className ? ` · ${student.className}` : ''}
                    </p>
                    <div className="pt-0.5 flex justify-center">
                      <VerificationBadge status={student.verificationStatus} compact />
                    </div>
                  </div>

                  {student.interests.length > 0 && (
                    <p className="text-xs text-[#655E7A] dark:text-[#B6ACC9]">
                      {student.interests.join(' · ')}
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleFriendAction(student)}
                  className={`w-full min-h-[44px] rounded-full text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8650CF] ${
                    status === 'accepted'
                      ? 'bg-[#75D8B2]/20 text-[#15805A] dark:text-[#75D8B2]'
                      : status === 'pending_outgoing'
                        ? 'bg-[#F7F1FA] dark:bg-[#261E3D] text-[#8650CF] dark:text-[#B994F2] border border-[#8650CF]/30'
                        : status === 'pending_incoming'
                          ? 'bg-[#FFD66B]/30 text-[#6B4700] dark:text-[#FFD66B]'
                          : 'bg-[#8650CF] text-white hover:bg-[#6B36B8]'
                  }`}
                >
                  {busy ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : status === 'accepted' ? (
                    <>
                      <MessageCircle className="w-4 h-4" />
                      <span>Amis · Écrire</span>
                    </>
                  ) : status === 'pending_outgoing' ? (
                    <>
                      <Check className="w-4 h-4" />
                      <span>Demande envoyée (annuler)</span>
                    </>
                  ) : status === 'pending_incoming' ? (
                    <>
                      <Clock className="w-4 h-4" />
                      <span>Demande reçue · Répondre</span>
                    </>
                  ) : (
                    <>
                      <UserPlus className="w-4 h-4" />
                      <span>Ajouter</span>
                    </>
                  )}
                </button>
              </article>
            );
          })}
        </div>
      )}

      <SafetyModal
        open={Boolean(safetyTarget)}
        targetName={safetyTarget?.fullName ?? ''}
        targetId={safetyTarget?.id ?? ''}
        targetType="user"
        mode="report"
        onClose={() => setSafetyTarget(null)}
        onActionCompleted={() => void loadStudents()}
      />
    </div>
  );
};
