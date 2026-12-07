import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  Check,
  Clock,
  Loader2,
  MessageCircle,
  UserMinus,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { Avatar } from '../components/Avatar';
import { SegmentedToggle } from '../components/FormFields';
import { SupabaseStatusBanner } from '../components/SupabaseStatusBanner';
import { VerificationBadge } from '../components/VerificationBadge';
import { isSupabaseConfigured } from '../configuration/supabase';
import { supabaseSocialService } from '../services';
import { AppRoute, AuthSessionUser, FriendRequestItem, StudentCardItem } from '../types';

interface FriendsPageProps {
  initialTab?: 'friends' | 'requests';
  authUser?: AuthSessionUser | null;
  onNavigate: (route: AppRoute) => void;
  onOpenChat?: (partnerId: string) => void;
}

export const FriendsPage: React.FC<FriendsPageProps> = ({
  initialTab = 'friends',
  authUser,
  onNavigate,
  onOpenChat,
}) => {
  const [tab, setTab] = useState<'friends' | 'requests'>(initialTab);
  const [friends, setFriends] = useState<StudentCardItem[]>([]);
  const [requests, setRequests] = useState<FriendRequestItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedbackError, setFeedbackError] = useState('');

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  const loadData = useCallback(async () => {
    setLoading(true);
    setFeedbackError('');
    const [friendsRes, reqRes] = await Promise.all([
      supabaseSocialService.listFriends(),
      supabaseSocialService.listFriendRequests(),
    ]);
    setLoading(false);

    if (!friendsRes.ok) {
      setFeedbackError(friendsRes.errorMessage ?? 'Impossible de charger tes amis.');
    } else {
      setFriends(friendsRes.data ?? []);
    }

    if (!reqRes.ok) {
      setFeedbackError(reqRes.errorMessage ?? 'Impossible de charger les demandes.');
    } else {
      setRequests(reqRes.data ?? []);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData, authUser?.id]);

  const handleRespond = async (requestId: string, accept: boolean) => {
    setFeedbackError('');
    if (!isSupabaseConfigured || !authUser) {
      setFeedbackError(
        !isSupabaseConfigured
          ? 'Configuration Supabase en attente : impossible d’enregistrer cette réponse.'
          : 'Connecte-toi pour répondre aux demandes d’amitié.'
      );
      return;
    }

    setBusyId(requestId);
    const res = await supabaseSocialService.respondToFriendRequest(requestId, accept);
    setBusyId(null);

    if (!res.ok) {
      setFeedbackError(res.errorMessage ?? 'Action impossible.');
      return;
    }

    await loadData();
  };

  const handleCancelOrRemove = async (friendshipId?: string) => {
    if (!friendshipId) return;
    setFeedbackError('');
    if (!isSupabaseConfigured || !authUser) {
      setFeedbackError(
        !isSupabaseConfigured
          ? 'Configuration Supabase en attente : action impossible sans backend.'
          : 'Connecte-toi pour modifier tes relations.'
      );
      return;
    }

    setBusyId(friendshipId);
    const res = await supabaseSocialService.cancelOrRemoveFriendship(friendshipId);
    setBusyId(null);

    if (!res.ok) {
      setFeedbackError(res.errorMessage ?? 'Impossible de mettre à jour la relation.');
      return;
    }

    await loadData();
  };

  const incomingRequests = requests.filter((r) => r.direction === 'incoming');
  const outgoingRequests = requests.filter((r) => r.direction === 'outgoing');

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display font-extrabold text-2xl text-[#29233A] dark:text-white">
            {tab === 'friends' ? 'Mes amis' : 'Demandes d’amitié'}
          </h2>
          <p className="text-sm text-[#655E7A] dark:text-[#B6ACC9]">
            Connecte-toi avec tes camarades du Sénégal dans un cadre bienveillant.
          </p>
        </div>

        <div className="w-full sm:w-72">
          <SegmentedToggle
            value={tab}
            onChange={setTab}
            options={[
              { value: 'friends', label: `Mes amis (${friends.length})` },
              { value: 'requests', label: `Demandes (${requests.length})` },
            ]}
          />
        </div>
      </div>

      <SupabaseStatusBanner compact />

      {feedbackError && (
        <div
          role="alert"
          className="rounded-2xl bg-[#F47C98]/15 border border-[#F47C98]/40 px-4 py-3 text-xs font-medium text-[#B4234D] dark:text-[#FF9EB5] flex items-start gap-2"
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{feedbackError}</span>
        </div>
      )}

      {loading ? (
        <div className="rounded-3xl bg-white dark:bg-[#1D1730] p-10 text-center sf-card-shadow border border-[#8650CF]/12 dark:border-white/10 flex flex-col items-center gap-3">
          <Loader2 className="w-6 h-6 text-[#8650CF] animate-spin" />
          <p className="text-sm text-[#655E7A] dark:text-[#B6ACC9]">
            Chargement de ton cercle d’amis...
          </p>
        </div>
      ) : tab === 'friends' ? (
        friends.length === 0 ? (
          <div className="rounded-3xl bg-white dark:bg-[#1D1730] p-8 sm:p-10 text-center sf-card-shadow border border-[#8650CF]/12 dark:border-white/10 space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-[#8650CF]/12 dark:bg-[#8650CF]/20 text-[#8650CF] dark:text-[#B994F2] flex items-center justify-center mx-auto">
              <Users className="w-6 h-6" />
            </div>
            <p className="font-display font-bold text-base text-[#29233A] dark:text-white">
              Tu n’as pas encore d’amis dans cette liste
            </p>
            <p className="text-sm text-[#655E7A] dark:text-[#B6ACC9]">
              Découvre les élèves de ton lycée ou de ta région pour commencer.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('discover')}
              className="min-h-[44px] px-5 rounded-full bg-[#8650CF] hover:bg-[#6B36B8] text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <UserPlus className="w-4 h-4" />
              <span>Découvrir des élèves</span>
            </button>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 gap-4">
            {friends.map((friend) => (
              <div
                key={friend.id}
                className="rounded-3xl bg-white dark:bg-[#1D1730] p-4 sf-card-shadow sf-card-interactive border border-[#8650CF]/12 dark:border-white/10 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <Avatar name={friend.fullName} src={friend.avatarUrl} size="md" />
                  <div className="min-w-0">
                    <h3 className="font-display font-bold text-base text-[#29233A] dark:text-white truncate">
                      {friend.fullName}
                    </h3>
                    <p className="text-xs text-[#655E7A] dark:text-[#B6ACC9] truncate">
                      {friend.declaredSchoolName}
                      {friend.className ? ` · ${friend.className}` : ''}
                    </p>
                    <VerificationBadge status={friend.verificationStatus} compact />
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      if (onOpenChat) onOpenChat(friend.id);
                      else onNavigate('messages');
                    }}
                    aria-label={`Écrire à ${friend.fullName}`}
                    className="min-h-[42px] min-w-[42px] px-3 rounded-full bg-[#F7F1FA] dark:bg-[#261E3D] text-[#8650CF] dark:text-[#B994F2] hover:bg-[#8650CF] hover:text-white transition-colors inline-flex items-center gap-1.5 text-xs font-semibold cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8650CF]"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span className="hidden sm:inline">Message</span>
                  </button>
                  {friend.friendshipId && isSupabaseConfigured && authUser && (
                    <button
                      type="button"
                      disabled={busyId === friend.friendshipId}
                      onClick={() => void handleCancelOrRemove(friend.friendshipId)}
                      aria-label={`Retirer ${friend.fullName}`}
                      title="Retirer de mes amis"
                      className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-full text-[#655E7A] hover:text-[#C82854] hover:bg-[#F47C98]/15 cursor-pointer"
                    >
                      <UserMinus className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )
      ) : (
        <div className="space-y-5">
          {requests.length === 0 ? (
            <div className="rounded-3xl bg-white dark:bg-[#1D1730] p-8 sm:p-10 text-center sf-card-shadow border border-[#8650CF]/12 dark:border-white/10 space-y-2.5">
              <div className="w-12 h-12 rounded-2xl bg-[#8650CF]/12 dark:bg-[#8650CF]/20 text-[#8650CF] dark:text-[#B994F2] flex items-center justify-center mx-auto">
                <Clock className="w-6 h-6" />
              </div>
              <p className="font-display font-bold text-base text-[#29233A] dark:text-white">
                Aucune demande d’amitié en attente
              </p>
              <p className="text-sm text-[#655E7A] dark:text-[#B6ACC9]">
                Explore les établissements du Sénégal pour rencontrer de nouveaux camarades.
              </p>
            </div>
          ) : (
            <>
              {incomingRequests.length > 0 && (
                <div className="space-y-3">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#655E7A] dark:text-[#B6ACC9]">
                    Demandes reçues ({incomingRequests.length})
                  </h3>
                  {incomingRequests.map((req) => (
                    <div
                      key={req.id}
                      className="rounded-3xl bg-white dark:bg-[#1D1730] p-4 sm:p-5 sf-card-shadow border border-[#8650CF]/12 dark:border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <Avatar
                          name={req.student.fullName}
                          src={req.student.avatarUrl}
                          size="md"
                        />
                        <div className="min-w-0">
                          <h4 className="font-display font-bold text-base text-[#29233A] dark:text-white">
                            {req.student.fullName}
                          </h4>
                          <p className="text-xs text-[#655E7A] dark:text-[#B6ACC9]">
                            {req.student.declaredSchoolName} · {req.student.regionName} ·{' '}
                            {req.receivedAtLabel}
                          </p>
                          <VerificationBadge status={req.student.verificationStatus} compact />
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          disabled={busyId === req.id}
                          onClick={() => void handleRespond(req.id, true)}
                          className="min-h-[40px] px-4 rounded-full bg-[#8650CF] text-white text-xs font-bold inline-flex items-center gap-1.5 hover:bg-[#6B36B8] cursor-pointer disabled:opacity-60"
                        >
                          <Check className="w-4 h-4" />
                          <span>Accepter</span>
                        </button>
                        <button
                          type="button"
                          disabled={busyId === req.id}
                          onClick={() => void handleRespond(req.id, false)}
                          className="min-h-[40px] px-4 rounded-full bg-[#F7F1FA] dark:bg-[#261E3D] text-[#655E7A] dark:text-[#B6ACC9] text-xs font-bold inline-flex items-center gap-1.5 hover:bg-[#F47C98]/20 cursor-pointer disabled:opacity-60"
                        >
                          <X className="w-4 h-4" />
                          <span>Refuser</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {outgoingRequests.length > 0 && (
                <div className="space-y-3">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#655E7A] dark:text-[#B6ACC9]">
                    Demandes envoyées ({outgoingRequests.length})
                  </h3>
                  {outgoingRequests.map((req) => (
                    <div
                      key={req.id}
                      className="rounded-3xl bg-white dark:bg-[#1D1730] p-4 sm:p-5 sf-card-shadow border border-[#8650CF]/12 dark:border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <Avatar
                          name={req.student.fullName}
                          src={req.student.avatarUrl}
                          size="md"
                        />
                        <div className="min-w-0">
                          <h4 className="font-display font-bold text-base text-[#29233A] dark:text-white">
                            {req.student.fullName}
                          </h4>
                          <p className="text-xs text-[#655E7A] dark:text-[#B6ACC9] inline-flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5" />
                            <span>
                              {req.student.declaredSchoolName} · Envoyée {req.receivedAtLabel}
                            </span>
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={busyId === req.id}
                        onClick={() => void handleCancelOrRemove(req.id)}
                        className="min-h-[40px] px-4 rounded-full bg-[#F7F1FA] dark:bg-[#261E3D] text-[#655E7A] dark:text-[#B6ACC9] text-xs font-bold inline-flex items-center gap-1.5 hover:bg-[#F47C98]/20 cursor-pointer shrink-0"
                      >
                        <X className="w-4 h-4" />
                        <span>Annuler</span>
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}

          <div className="pt-2">
            <button
              type="button"
              onClick={() => onNavigate('discover')}
              className="inline-flex items-center gap-2 text-sm font-bold text-[#8650CF] dark:text-[#B994F2] hover:underline cursor-pointer rounded-lg px-1 py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8650CF]"
            >
              <UserPlus className="w-4 h-4" />
              <span>Découvrir d’autres élèves</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
