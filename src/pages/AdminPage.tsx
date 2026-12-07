import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Check,
  CheckCircle2,
  Clock,
  Loader2,
  Lock,
  School,
  ShieldCheck,
  X,
} from 'lucide-react';
import { Button } from '../components/Button';
import { SupabaseStatusBanner } from '../components/SupabaseStatusBanner';
import { VerificationBadge } from '../components/VerificationBadge';
import { isSupabaseConfigured } from '../configuration/supabase';
import { supabaseModerationService } from '../services';
import { PREVIEW_MODERATION_QUEUE } from '../services/previewData';
import {
  AppRoute,
  AuthSessionUser,
  ModerationReportItem,
  ModerationStats,
  SafetyReportStatus,
  SchoolProposalItem,
  SchoolProposalStatus,
  SchoolVerificationStatus,
  StudentVerificationItem,
  UserRole,
} from '../types';

interface AdminPageProps {
  authUser?: AuthSessionUser | null;
  onNavigate?: (route: AppRoute) => void;
}

export const AdminPage: React.FC<AdminPageProps> = ({ authUser, onNavigate }) => {
  const [role, setRole] = useState<UserRole>('student');
  const [checkingRole, setCheckingRole] = useState(true);
  const [activeTab, setActiveTab] = useState<'proposals' | 'reports' | 'verification'>('proposals');

  const [stats, setStats] = useState<ModerationStats | null>(null);
  const [proposals, setProposals] = useState<SchoolProposalItem[]>([]);
  const [reports, setReports] = useState<ModerationReportItem[]>([]);
  const [students, setStudents] = useState<StudentVerificationItem[]>([]);

  const [proposalFilter, setProposalFilter] = useState<SchoolProposalStatus | 'all'>('pending');
  const [reportFilter, setReportFilter] = useState<SafetyReportStatus | 'all'>('open');
  const [notesById, setNotesById] = useState<Record<string, string>>({});

  const [loadingData, setLoadingData] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  const isPrivileged = isSupabaseConfigured && Boolean(authUser) && (role === 'moderator' || role === 'admin');

  const loadRole = useCallback(async () => {
    setCheckingRole(true);
    const res = await supabaseModerationService.getCurrentUserRole(authUser?.id);
    setRole(res.data ?? 'student');
    setCheckingRole(false);
  }, [authUser?.id]);

  useEffect(() => {
    void loadRole();
  }, [loadRole]);

  const loadModerationData = useCallback(async () => {
    if (!isPrivileged) return;
    setLoadingData(true);
    const [statsRes, propRes, repRes, studRes] = await Promise.all([
      supabaseModerationService.getModerationStats(),
      supabaseModerationService.listSchoolProposals(proposalFilter),
      supabaseModerationService.listSafetyReports(reportFilter),
      supabaseModerationService.listStudentsForVerification(),
    ]);
    setLoadingData(false);

    if (statsRes.ok && statsRes.data) setStats(statsRes.data);
    if (propRes.ok && propRes.data) setProposals(propRes.data);
    if (repRes.ok && repRes.data) setReports(repRes.data);
    if (studRes.ok && studRes.data) setStudents(studRes.data);
  }, [isPrivileged, proposalFilter, reportFilter]);

  useEffect(() => {
    void loadModerationData();
  }, [loadModerationData]);

  const handleReviewProposal = async (
    proposalId: string,
    nextStatus: 'approved' | 'rejected'
  ) => {
    setFeedback(null);
    setBusyId(proposalId);
    const res = await supabaseModerationService.reviewSchoolProposal(
      proposalId,
      nextStatus,
      notesById[proposalId]
    );
    setBusyId(null);

    if (!res.ok) {
      setFeedback({
        type: 'error',
        text: res.errorMessage ?? 'Impossible de mettre à jour cette proposition.',
      });
      return;
    }

    setFeedback({
      type: 'success',
      text:
        nextStatus === 'approved'
          ? 'Établissement approuvé et ajouté au répertoire visible.'
          : 'Proposition d’établissement rejetée.',
    });
    await loadModerationData();
  };

  const handleReviewReport = async (
    reportId: string,
    nextStatus: 'reviewed' | 'resolved'
  ) => {
    setFeedback(null);
    setBusyId(reportId);
    const res = await supabaseModerationService.reviewSafetyReport(
      reportId,
      nextStatus,
      notesById[reportId]
    );
    setBusyId(null);

    if (!res.ok) {
      setFeedback({
        type: 'error',
        text: res.errorMessage ?? 'Impossible de traiter ce signalement.',
      });
      return;
    }

    setFeedback({
      type: 'success',
      text:
        nextStatus === 'resolved'
          ? 'Signalement clôturé avec succès.'
          : 'Signalement marqué en cours d’examen.',
    });
    await loadModerationData();
  };

  const handleUpdateVerification = async (
    studentId: string,
    nextStatus: SchoolVerificationStatus
  ) => {
    setFeedback(null);
    setBusyId(studentId);
    const res = await supabaseModerationService.updateStudentVerificationStatus(
      studentId,
      nextStatus
    );
    setBusyId(null);

    if (!res.ok) {
      setFeedback({
        type: 'error',
        text: res.errorMessage ?? 'Impossible de modifier le statut scolaire.',
      });
      return;
    }

    setFeedback({
      type: 'success',
      text: 'Statut de vérification scolaire mis à jour.',
    });
    await loadModerationData();
  };

  return (
    <div className="space-y-5">
      <div className="space-y-1">
        <h2 className="font-display font-extrabold text-2xl text-[#29233A] dark:text-white">
          Administration & Modération
        </h2>
        <p className="text-sm text-[#655E7A] dark:text-[#B6ACC9]">
          Validation des établissements proposés, suivi des signalements et vérification scolaire encadrée par RLS.
        </p>
      </div>

      <SupabaseStatusBanner />

      {/* Rappel clair sur la distinction Établissement déclaré vs Scolarité vérifiée */}
      <div className="grid sm:grid-cols-2 gap-4">
        <div className="rounded-3xl bg-white dark:bg-[#1D1730] p-5 sf-card-shadow border border-[#8650CF]/12 dark:border-white/10 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="w-10 h-10 rounded-2xl bg-[#8650CF]/15 text-[#8650CF] flex items-center justify-center">
              <School className="w-5 h-5" />
            </div>
            <VerificationBadge status="declared" />
          </div>
          <h3 className="font-display font-bold text-base text-[#29233A] dark:text-white">
            Établissement déclaré par l’élève
          </h3>
          <p className="text-xs text-[#655E7A] dark:text-[#B6ACC9] leading-relaxed">
            À l’inscription, chaque élève choisit ou propose un établissement sans blocage. Le statut reste toujours « déclaré » par défaut et ne peut jamais être auto-vérifié.
          </p>
        </div>

        <div className="rounded-3xl bg-white dark:bg-[#1D1730] p-5 sf-card-shadow border border-[#75D8B2]/30 dark:border-white/10 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="w-10 h-10 rounded-2xl bg-[#75D8B2]/20 text-[#15805A] dark:text-[#75D8B2] flex items-center justify-center">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <VerificationBadge status="verified" />
          </div>
          <h3 className="font-display font-bold text-base text-[#29233A] dark:text-white">
            Scolarité vérifiée (modération uniquement)
          </h3>
          <p className="text-xs text-[#655E7A] dark:text-[#B6ACC9] leading-relaxed">
            Seul un modérateur ou administrateur authentifié peut attribuer le badge « Scolarité vérifiée » via une fonction serveur contrôlée (`user_roles`).
          </p>
        </div>
      </div>

      {checkingRole ? (
        <div className="rounded-3xl bg-white dark:bg-[#1D1730] p-8 text-center sf-card-shadow border border-[#8650CF]/12 dark:border-white/10 flex flex-col items-center gap-2">
          <Loader2 className="w-6 h-6 text-[#8650CF] animate-spin" />
          <p className="text-sm text-[#655E7A] dark:text-[#B6ACC9]">
            Vérification de tes droits d’accès...
          </p>
        </div>
      ) : !isPrivileged ? (
        <div className="space-y-4">
          <div className="rounded-3xl bg-white dark:bg-[#1D1730] p-6 sf-card-shadow border border-[#F47C98]/30 dark:border-white/10 space-y-3">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-2xl bg-[#F47C98]/15 text-[#C82854] dark:text-[#F47C98] flex items-center justify-center shrink-0">
                <Lock className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h3 className="font-display font-bold text-base text-[#29233A] dark:text-white">
                  Droits modérateur / administrateur requis
                </h3>
                <p className="text-xs sm:text-sm text-[#655E7A] dark:text-[#B6ACC9] leading-relaxed">
                  {!isSupabaseConfigured
                    ? 'Supabase n’est pas encore configuré : aucune action privilégiée de modération n’est active dans cet aperçu.'
                    : !authUser
                      ? 'Connecte-toi avec un compte disposant du rôle « moderator » ou « admin » dans Supabase (`user_roles`).'
                      : `Ton compte actuel possède le rôle « ${role} ». Les actions d’approbation et de traitement des signalements sont strictement réservées aux comptes modérateurs et administrateurs.`}
                </p>
              </div>
            </div>
            {!authUser && isSupabaseConfigured && onNavigate && (
              <div>
                <Button size="sm" onClick={() => onNavigate('login')}>
                  Se connecter
                </Button>
              </div>
            )}
          </div>

          {!isSupabaseConfigured && (
            <div className="rounded-3xl bg-white dark:bg-[#1D1730] sf-card-shadow border border-[#8650CF]/12 dark:border-white/10 divide-y divide-[#8650CF]/10 dark:divide-white/10 overflow-hidden">
              <div className="px-5 py-3 bg-[#FFF9FC] dark:bg-[#261E3D] text-xs font-bold text-[#655E7A] dark:text-[#B6ACC9]">
                Aperçu statique de la file de modération (lecture seule)
              </div>
              {PREVIEW_MODERATION_QUEUE.map((item) => (
                <div key={item.id} className="p-4 sm:p-5 flex items-center justify-between gap-4">
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-[#F7F1FA] dark:bg-[#261E3D] flex items-center justify-center shrink-0">
                      {item.kind === 'proposed_school' ? (
                        <School className="w-4 h-4 text-[#8650CF]" />
                      ) : (
                        <AlertTriangle className="w-4 h-4 text-[#D13B66]" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="font-display font-bold text-sm text-[#29233A] dark:text-white truncate">
                        {item.subject}
                      </p>
                      <p className="text-xs text-[#655E7A] dark:text-[#B6ACC9]">
                        {item.regionName} · {item.submittedAtLabel}
                      </p>
                    </div>
                  </div>
                  <span className="text-xs font-bold text-[#8650CF] shrink-0">{item.status}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-5">
          {/* Compteurs & Statistiques de modération */}
          {stats && (
            <div className="grid grid-cols-2 lg:grid-cols-6 gap-3">
              {[
                { label: 'Écoles en attente', value: stats.pendingProposals, tone: 'text-[#8650CF] dark:text-[#B994F2]' },
                { label: 'Écoles approuvées', value: stats.approvedProposals, tone: 'text-[#15805A] dark:text-[#75D8B2]' },
                { label: 'Signalements ouverts', value: stats.openReports, tone: 'text-[#D13B66] dark:text-[#FF9EB5]' },
                { label: 'Signalements clôturés', value: stats.resolvedReports, tone: 'text-[#15805A] dark:text-[#75D8B2]' },
                { label: 'Scolarités vérifiées', value: stats.verifiedStudentsCount, tone: 'text-[#15805A] dark:text-[#75D8B2]' },
                { label: 'Profils déclarés', value: stats.declaredStudentsCount, tone: 'text-[#655E7A] dark:text-[#B6ACC9]' },
              ].map((kpi) => (
                <div
                  key={kpi.label}
                  className="rounded-2xl bg-white dark:bg-[#1D1730] p-4 sf-card-shadow sf-card-interactive border border-[#8650CF]/12 dark:border-white/10 space-y-1"
                >
                  <p className={`font-display font-extrabold text-2xl tabular-nums ${kpi.tone}`}>
                    {kpi.value}
                  </p>
                  <p className="text-xs font-medium text-[#655E7A] dark:text-[#B6ACC9]">
                    {kpi.label}
                  </p>
                </div>
              ))}
            </div>
          )}

          {/* Navigation onglets modération */}
          <div className="flex flex-wrap items-center gap-2">
            {[
              { id: 'proposals' as const, label: `Propositions d’établissements (${proposals.length})` },
              { id: 'reports' as const, label: `Signalements (${reports.length})` },
              { id: 'verification' as const, label: `Statuts scolaires (${students.length})` },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`min-h-[42px] px-4 rounded-full text-xs font-bold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8650CF] ${
                  activeTab === t.id
                    ? 'bg-[#8650CF] text-white'
                    : 'bg-white dark:bg-[#1D1730] text-[#655E7A] dark:text-[#B6ACC9] border border-[#8650CF]/15 dark:border-white/10 hover:border-[#8650CF]/45'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {feedback && (
            <div
              role="status"
              className={`rounded-2xl px-4 py-3 text-xs font-semibold flex items-start gap-2 ${
                feedback.type === 'success'
                  ? 'bg-[#75D8B2]/18 border border-[#75D8B2]/45 text-[#15805A] dark:text-[#75D8B2]'
                  : 'bg-[#F47C98]/15 border border-[#F47C98]/40 text-[#B4234D] dark:text-[#FF9EB5]'
              }`}
            >
              {feedback.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              )}
              <span>{feedback.text}</span>
            </div>
          )}

          {loadingData ? (
            <div className="rounded-3xl bg-white dark:bg-[#1D1730] p-8 text-center sf-card-shadow flex flex-col items-center gap-2">
              <Loader2 className="w-5 h-5 text-[#8650CF] animate-spin" />
              <p className="text-xs text-[#655E7A] dark:text-[#B6ACC9]">
                Chargement de la file de modération...
              </p>
            </div>
          ) : activeTab === 'proposals' ? (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                {(
                  [
                    { value: 'pending', label: 'En attente' },
                    { value: 'approved', label: 'Approuvées' },
                    { value: 'rejected', label: 'Rejetées' },
                    { value: 'all', label: 'Toutes' },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.value}
                    type="button"
                    onClick={() => setProposalFilter(f.value)}
                    className={`min-h-[34px] px-3 rounded-full text-xs font-semibold cursor-pointer ${
                      proposalFilter === f.value
                        ? 'bg-[#29233A] text-white dark:bg-white dark:text-[#29233A]'
                        : 'bg-[#F7F1FA] dark:bg-[#261E3D] text-[#655E7A] dark:text-[#B6ACC9]'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              {proposals.length === 0 ? (
                <div className="rounded-3xl bg-white dark:bg-[#1D1730] p-8 text-center text-sm text-[#655E7A] dark:text-[#B6ACC9] sf-card-shadow">
                  Aucune proposition d’établissement dans ce filtre.
                </div>
              ) : (
                <div className="space-y-3">
                  {proposals.map((prop) => {
                    const busy = busyId === prop.id;
                    return (
                      <div
                        key={prop.id}
                        className="rounded-3xl bg-white dark:bg-[#1D1730] p-5 sf-card-shadow border border-[#8650CF]/12 dark:border-white/10 space-y-3"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div>
                            <h4 className="font-display font-bold text-base text-[#29233A] dark:text-white">
                              {prop.schoolName}
                            </h4>
                            <p className="text-xs text-[#655E7A] dark:text-[#B6ACC9]">
                              {prop.schoolType} · {prop.city}, {prop.regionName}
                            </p>
                          </div>
                          <span
                            className={`inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1 rounded-full ${
                              prop.status === 'approved'
                                ? 'bg-[#75D8B2]/20 text-[#15805A] dark:text-[#75D8B2]'
                                : prop.status === 'rejected'
                                  ? 'bg-[#F47C98]/20 text-[#B4234D] dark:text-[#FF9EB5]'
                                  : 'bg-[#FFD66B]/30 text-[#6B4700] dark:text-[#FFD66B]'
                            }`}
                          >
                            {prop.status === 'approved' ? (
                              <>
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>Approuvé</span>
                              </>
                            ) : prop.status === 'rejected' ? (
                              <>
                                <X className="w-3.5 h-3.5" />
                                <span>Rejeté</span>
                              </>
                            ) : (
                              <>
                                <Clock className="w-3.5 h-3.5" />
                                <span>En attente</span>
                              </>
                            )}
                          </span>
                        </div>

                        <div className="flex flex-col sm:flex-row gap-2">
                          <input
                            type="text"
                            value={notesById[prop.id] ?? prop.moderatorNotes ?? ''}
                            onChange={(e) =>
                              setNotesById((prev) => ({ ...prev, [prop.id]: e.target.value }))
                            }
                            placeholder="Note de modération (facultative)..."
                            className="flex-1 min-h-[38px] rounded-2xl bg-[#FFF9FC] dark:bg-[#261E3D] px-3.5 text-xs border border-[#8650CF]/15 dark:border-white/10"
                          />
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => void handleReviewProposal(prop.id, 'approved')}
                              className="min-h-[38px] px-4 rounded-full bg-[#15805A] text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-60"
                            >
                              <Check className="w-3.5 h-3.5" />
                              <span>Approuver</span>
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => void handleReviewProposal(prop.id, 'rejected')}
                              className="min-h-[38px] px-4 rounded-full bg-[#F47C98]/20 text-[#B4234D] dark:text-[#FF9EB5] text-xs font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-60"
                            >
                              <X className="w-3.5 h-3.5" />
                              <span>Rejeter</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          ) : activeTab === 'reports' ? (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                {(
                  [
                    { value: 'open', label: 'Ouverts' },
                    { value: 'reviewed', label: 'En cours' },
                    { value: 'resolved', label: 'Clôturés' },
                    { value: 'all', label: 'Tous' },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.value}
                    type="button"
                    onClick={() => setReportFilter(f.value)}
                    className={`min-h-[34px] px-3 rounded-full text-xs font-semibold cursor-pointer ${
                      reportFilter === f.value
                        ? 'bg-[#29233A] text-white dark:bg-white dark:text-[#29233A]'
                        : 'bg-[#F7F1FA] dark:bg-[#261E3D] text-[#655E7A] dark:text-[#B6ACC9]'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              {reports.length === 0 ? (
                <div className="rounded-3xl bg-white dark:bg-[#1D1730] p-8 text-center text-sm text-[#655E7A] dark:text-[#B6ACC9] sf-card-shadow">
                  Aucun signalement dans ce filtre.
                </div>
              ) : (
                <div className="space-y-3">
                  {reports.map((rep) => {
                    const busy = busyId === rep.id;
                    return (
                      <div
                        key={rep.id}
                        className="rounded-3xl bg-white dark:bg-[#1D1730] p-5 sf-card-shadow border border-[#8650CF]/12 dark:border-white/10 space-y-3"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="space-y-0.5">
                            <h4 className="font-display font-bold text-base text-[#29233A] dark:text-white">
                              {rep.reason}
                            </h4>
                            <p className="text-xs text-[#655E7A] dark:text-[#B6ACC9]">
                              Cible : {rep.reportedTargetLabel || rep.reportedUserId}
                            </p>
                            {rep.details && (
                              <p className="text-xs text-[#29233A] dark:text-[#F9F5FF] pt-1">
                                {rep.details}
                              </p>
                            )}
                          </div>
                          <span
                            className={`inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1 rounded-full ${
                              rep.status === 'resolved'
                                ? 'bg-[#75D8B2]/20 text-[#15805A] dark:text-[#75D8B2]'
                                : rep.status === 'reviewed'
                                  ? 'bg-[#58B9F5]/20 text-[#1565A6] dark:text-[#58B9F5]'
                                  : 'bg-[#F47C98]/20 text-[#B4234D] dark:text-[#FF9EB5]'
                            }`}
                          >
                            {rep.status === 'resolved' ? (
                              <>
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>Clôturé</span>
                              </>
                            ) : rep.status === 'reviewed' ? (
                              <>
                                <Clock className="w-3.5 h-3.5" />
                                <span>En examen</span>
                              </>
                            ) : (
                              <>
                                <AlertTriangle className="w-3.5 h-3.5" />
                                <span>Ouvert</span>
                              </>
                            )}
                          </span>
                        </div>

                        <div className="flex flex-col sm:flex-row gap-2">
                          <input
                            type="text"
                            value={notesById[rep.id] ?? rep.moderatorNotes ?? ''}
                            onChange={(e) =>
                              setNotesById((prev) => ({ ...prev, [rep.id]: e.target.value }))
                            }
                            placeholder="Décision ou note interne de modération..."
                            className="flex-1 min-h-[38px] rounded-2xl bg-[#FFF9FC] dark:bg-[#261E3D] px-3.5 text-xs border border-[#8650CF]/15 dark:border-white/10"
                          />
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => void handleReviewReport(rep.id, 'reviewed')}
                              className="min-h-[38px] px-4 rounded-full bg-[#58B9F5]/20 text-[#1565A6] dark:text-[#58B9F5] text-xs font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-60"
                            >
                              <Clock className="w-3.5 h-3.5" />
                              <span>Examiner</span>
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => void handleReviewReport(rep.id, 'resolved')}
                              className="min-h-[38px] px-4 rounded-full bg-[#8650CF] text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-60"
                            >
                              <Check className="w-3.5 h-3.5" />
                              <span>Clôturer</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              {students.length === 0 ? (
                <div className="rounded-3xl bg-white dark:bg-[#1D1730] p-8 text-center text-sm text-[#655E7A] dark:text-[#B6ACC9] sf-card-shadow">
                  Aucun profil public visible pour vérification scolaire.
                </div>
              ) : (
                students.map((st) => {
                  const busy = busyId === st.id;
                  return (
                    <div
                      key={st.id}
                      className="rounded-3xl bg-white dark:bg-[#1D1730] p-4 sm:p-5 sf-card-shadow border border-[#8650CF]/12 dark:border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="space-y-1">
                        <h4 className="font-display font-bold text-sm text-[#29233A] dark:text-white">
                          {st.fullName}
                        </h4>
                        <p className="text-xs text-[#655E7A] dark:text-[#B6ACC9]">
                          {st.declaredSchoolName} · {st.className} · {st.city}, {st.regionName}
                        </p>
                        <VerificationBadge status={st.verificationStatus} />
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <button
                          type="button"
                          disabled={busy || st.verificationStatus === 'verified'}
                          onClick={() => void handleUpdateVerification(st.id, 'verified')}
                          className="min-h-[36px] px-3.5 rounded-full bg-[#15805A] text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                        >
                          Vérifier la scolarité
                        </button>
                        <button
                          type="button"
                          disabled={busy || st.verificationStatus === 'declared'}
                          onClick={() => void handleUpdateVerification(st.id, 'declared')}
                          className="min-h-[36px] px-3.5 rounded-full bg-[#F7F1FA] dark:bg-[#261E3D] text-[#655E7A] dark:text-[#B6ACC9] text-xs font-bold cursor-pointer disabled:opacity-50"
                        >
                          Repasser en déclaré
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
