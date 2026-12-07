import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Ban,
  Loader2,
  MessageCircle,
  Send,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { Avatar } from '../components/Avatar';
import { SegmentedToggle } from '../components/FormFields';
import { SafetyModal } from '../components/SafetyModal';
import { SupabaseStatusBanner } from '../components/SupabaseStatusBanner';
import { isSupabaseConfigured, supabase } from '../configuration/supabase';
import { supabaseMessageService } from '../services';
import { AuthSessionUser, ChatMessageItem, ConversationPreview } from '../types';

interface MessagesPageProps {
  initialTab?: 'conversations' | 'requests';
  authUser?: AuthSessionUser | null;
  initialPartnerId?: string | null;
  onClearInitialPartner?: () => void;
}

export const MessagesPage: React.FC<MessagesPageProps> = ({
  initialTab = 'conversations',
  authUser,
  initialPartnerId,
  onClearInitialPartner,
}) => {
  const [tab, setTab] = useState<'conversations' | 'requests'>(initialTab);
  const [conversations, setConversations] = useState<ConversationPreview[]>([]);
  const [requests, setRequests] = useState<ConversationPreview[]>([]);
  const [draftPartner, setDraftPartner] = useState<ConversationPreview | null>(null);
  const [selectedPartnerId, setSelectedPartnerId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessageItem[]>([]);
  const [loadingList, setLoadingList] = useState(true);
  const [loadingThread, setLoadingThread] = useState(false);
  const [draftBody, setDraftBody] = useState('');
  const [sending, setSending] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [safetyModal, setSafetyModal] = useState<{
    open: boolean;
    targetName: string;
    targetId: string;
    mode: 'report' | 'block';
  }>({ open: false, targetName: '', targetId: '', mode: 'report' });

  const threadEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  const loadConversationLists = useCallback(async () => {
    setLoadingList(true);
    setErrorMessage('');
    const [convRes, reqRes] = await Promise.all([
      supabaseMessageService.listConversations(false),
      supabaseMessageService.listConversations(true),
    ]);
    setLoadingList(false);

    if (!convRes.ok) {
      setErrorMessage(convRes.errorMessage ?? 'Impossible de charger les conversations.');
    }
    if (!reqRes.ok) {
      setErrorMessage(reqRes.errorMessage ?? 'Impossible de charger les demandes de messages.');
    }

    const nextConvs = convRes.data ?? [];
    const nextReqs = reqRes.data ?? [];
    setConversations(nextConvs);
    setRequests(nextReqs);

    return { nextConvs, nextReqs };
  }, []);

  useEffect(() => {
    let active = true;
    const init = async () => {
      const lists = await loadConversationLists();
      if (!active) return;

      if (initialPartnerId && isSupabaseConfigured && authUser) {
        const existingInConv = lists.nextConvs.find((c) => c.participantId === initialPartnerId);
        const existingInReq = lists.nextReqs.find((c) => c.participantId === initialPartnerId);

        if (existingInConv) {
          setTab('conversations');
          setSelectedPartnerId(existingInConv.participantId);
          setDraftPartner(null);
        } else if (existingInReq) {
          setTab('requests');
          setSelectedPartnerId(existingInReq.participantId);
          setDraftPartner(null);
        } else if (supabase) {
          const { data: partnerRow } = await supabase
            .from('public_student_profiles')
            .select('id, first_name, last_name, declared_school_name, class_name, avatar_url')
            .eq('id', initialPartnerId)
            .maybeSingle();

          if (active && partnerRow) {
            const starter: ConversationPreview = {
              id: String(partnerRow.id),
              participantId: String(partnerRow.id),
              participantName: `${partnerRow.first_name} ${partnerRow.last_name}`.trim(),
              participantAvatar: (partnerRow.avatar_url as string | null) ?? undefined,
              participantSchool: `${partnerRow.declared_school_name}${partnerRow.class_name ? ` · ${partnerRow.class_name}` : ''}`,
              lastMessage: 'Nouvelle conversation',
              timeLabel: 'Maintenant',
              unreadCount: 0,
              isRequest: false,
            };
            setTab('conversations');
            setDraftPartner(starter);
            setSelectedPartnerId(starter.participantId);
          }
        }
        onClearInitialPartner?.();
        return;
      }

      const activeList = initialTab === 'requests' ? lists.nextReqs : lists.nextConvs;
      setSelectedPartnerId((prev) => {
        if (prev && activeList.some((c) => c.participantId === prev)) return prev;
        return activeList[0]?.participantId ?? null;
      });
    };

    void init();
    return () => {
      active = false;
    };
  }, [loadConversationLists, authUser?.id, initialPartnerId, initialTab, onClearInitialPartner]);

  const filteredList = useMemo(() => {
    const base = tab === 'requests' ? requests : conversations;
    if (
      tab === 'conversations' &&
      draftPartner &&
      !base.some((c) => c.participantId === draftPartner.participantId)
    ) {
      return [draftPartner, ...base];
    }
    return base;
  }, [tab, conversations, requests, draftPartner]);

  const selectedConversation = useMemo(() => {
    const all = [...filteredList, ...conversations, ...requests];
    return all.find((c) => c.participantId === selectedPartnerId) ?? filteredList[0] ?? null;
  }, [filteredList, conversations, requests, selectedPartnerId]);

  useEffect(() => {
    const partnerId = selectedConversation?.participantId;
    if (!partnerId) {
      setMessages([]);
      return;
    }

    if (!isSupabaseConfigured || !authUser) {
      setMessages([]);
      return;
    }

    let active = true;
    const loadThread = async () => {
      setLoadingThread(true);
      const res = await supabaseMessageService.listThreadMessages(partnerId);
      if (!active) return;
      setLoadingThread(false);
      if (res.ok && res.data) {
        setMessages(res.data);
      }
      await supabaseMessageService.markThreadAsRead(partnerId);
      setConversations((prev) =>
        prev.map((c) => (c.participantId === partnerId ? { ...c, unreadCount: 0 } : c))
      );
      setRequests((prev) =>
        prev.map((c) => (c.participantId === partnerId ? { ...c, unreadCount: 0 } : c))
      );
    };

    void loadThread();
    return () => {
      active = false;
    };
  }, [selectedConversation?.participantId, authUser]);

  // Abonnement Supabase Realtime sur les nouveaux messages
  useEffect(() => {
    if (!isSupabaseConfigured || !authUser?.id) return;

    const unsubscribe = supabaseMessageService.subscribeToIncomingMessages(
      authUser.id,
      (incoming) => {
        const partnerId =
          incoming.senderId === authUser.id ? incoming.recipientId : incoming.senderId;

        if (selectedConversation?.participantId === partnerId) {
          setMessages((prev) =>
            prev.some((m) => m.id === incoming.id) ? prev : [...prev, incoming]
          );
          if (incoming.recipientId === authUser.id) {
            void supabaseMessageService.markThreadAsRead(partnerId);
          }
        }

        void loadConversationLists();
      }
    );

    return () => {
      unsubscribe();
    };
  }, [authUser?.id, selectedConversation?.participantId, loadConversationLists]);

  useEffect(() => {
    threadEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    const partnerId = selectedConversation?.participantId;
    if (!partnerId || !draftBody.trim()) return;

    if (!isSupabaseConfigured || !authUser) {
      setErrorMessage(
        !isSupabaseConfigured
          ? 'Configuration Supabase en attente : l’envoi de messages nécessite VITE_SUPABASE_URL et VITE_SUPABASE_ANON_KEY.'
          : 'Connecte-toi pour envoyer un message.'
      );
      return;
    }

    setSending(true);
    const res = await supabaseMessageService.sendMessage(partnerId, draftBody.trim());
    setSending(false);

    if (!res.ok || !res.data) {
      setErrorMessage(res.errorMessage ?? 'Impossible d’envoyer ce message.');
      return;
    }

    const created = res.data;
    setMessages((prev) => (prev.some((m) => m.id === created.id) ? prev : [...prev, created]));
    setDraftBody('');
    setDraftPartner(null);
    await loadConversationLists();
  };

  const canCompose = Boolean(isSupabaseConfigured && authUser && selectedConversation);

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display font-extrabold text-2xl text-[#29233A] dark:text-white">
            Messages
          </h2>
          <p className="text-sm text-[#655E7A] dark:text-[#B6ACC9]">
            Messagerie protégée avec filtrage automatique des demandes hors amis.
          </p>
        </div>

        <div className="w-full sm:w-80">
          <SegmentedToggle
            value={tab}
            onChange={(val) => {
              setTab(val);
              const targetList = val === 'requests' ? requests : conversations;
              setSelectedPartnerId(targetList[0]?.participantId ?? null);
            }}
            options={[
              { value: 'conversations', label: `Toutes (${conversations.length})` },
              { value: 'requests', label: `Demandes (${requests.length})` },
            ]}
          />
        </div>
      </div>

      <SupabaseStatusBanner compact />

      {errorMessage && (
        <div
          role="alert"
          className="rounded-2xl bg-[#F47C98]/15 border border-[#F47C98]/40 px-4 py-3 text-xs font-medium text-[#B4234D] dark:text-[#FF9EB5] flex items-start gap-2"
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{errorMessage}</span>
        </div>
      )}

      <div className="grid lg:grid-cols-12 gap-5 items-start">
        {/* Liste des discussions */}
        <div className="lg:col-span-5 rounded-3xl bg-white dark:bg-[#1D1730] sf-card-shadow border border-[#8650CF]/12 dark:border-white/10 divide-y divide-[#8650CF]/10 dark:divide-white/10 overflow-hidden">
          {loadingList ? (
            <div className="p-8 text-center flex flex-col items-center gap-2">
              <Loader2 className="w-5 h-5 text-[#8650CF] animate-spin" />
              <p className="text-xs text-[#655E7A] dark:text-[#B6ACC9]">
                Chargement des discussions...
              </p>
            </div>
          ) : filteredList.length === 0 ? (
            <div className="p-8 text-center space-y-2">
              <div className="w-11 h-11 rounded-2xl bg-[#8650CF]/12 dark:bg-[#8650CF]/20 text-[#8650CF] dark:text-[#B994F2] flex items-center justify-center mx-auto">
                <MessageCircle className="w-5 h-5" />
              </div>
              <p className="font-display font-bold text-sm text-[#29233A] dark:text-white">
                {tab === 'requests'
                  ? 'Aucune demande de message filtrée'
                  : 'Aucune conversation pour le moment'}
              </p>
              <p className="text-xs text-[#655E7A] dark:text-[#B6ACC9]">
                {tab === 'requests'
                  ? 'Les messages reçus d’élèves qui ne sont pas encore tes amis apparaîtront ici.'
                  : 'Écris à un ami depuis ta liste d’amis pour démarrer une discussion.'}
              </p>
            </div>
          ) : (
            filteredList.map((conv) => {
              const active = selectedConversation?.participantId === conv.participantId;
              return (
                <button
                  key={conv.participantId}
                  type="button"
                  onClick={() => setSelectedPartnerId(conv.participantId)}
                  className={`w-full p-4 flex items-center gap-3 text-left transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#F7F1FA] dark:bg-[#261E3D]'
                      : 'hover:bg-[#FFF9FC] dark:hover:bg-[#261E3D]/60'
                  }`}
                >
                  <Avatar name={conv.participantName} src={conv.participantAvatar} size="md" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-display font-bold text-sm text-[#29233A] dark:text-white truncate">
                        {conv.participantName}
                      </p>
                      <span className="text-[11px] font-medium text-[#655E7A] dark:text-[#B6ACC9] shrink-0 tabular-nums">
                        {conv.timeLabel}
                      </span>
                    </div>
                    <p className="text-xs text-[#655E7A] dark:text-[#B6ACC9] truncate mt-0.5">
                      {conv.lastMessage}
                    </p>
                  </div>
                  {conv.unreadCount > 0 && (
                    <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-[#8650CF] text-white text-[11px] font-bold flex items-center justify-center tabular-nums">
                      {conv.unreadCount}
                    </span>
                  )}
                </button>
              );
            })
          )}
        </div>

        {/* Zone de discussion */}
        <div className="lg:col-span-7 rounded-3xl bg-white dark:bg-[#1D1730] sf-card-shadow border border-[#8650CF]/12 dark:border-white/10 overflow-hidden flex flex-col min-h-[420px]">
          {selectedConversation ? (
            <>
              <div className="px-5 py-4 border-b border-[#8650CF]/10 dark:border-white/10 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <Avatar
                    name={selectedConversation.participantName}
                    src={selectedConversation.participantAvatar}
                    size="sm"
                  />
                  <div className="min-w-0">
                    <h3 className="font-display font-bold text-base text-[#29233A] dark:text-white truncate">
                      {selectedConversation.participantName}
                    </h3>
                    <p className="text-xs text-[#655E7A] dark:text-[#B6ACC9] truncate">
                      {selectedConversation.participantSchool}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() =>
                      setSafetyModal({
                        open: true,
                        targetName: selectedConversation.participantName,
                        targetId: selectedConversation.participantId,
                        mode: 'report',
                      })
                    }
                    aria-label="Signaler"
                    className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#655E7A] dark:text-[#B6ACC9] hover:text-[#C82854] hover:bg-[#F47C98]/15 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8650CF]"
                  >
                    <ShieldAlert className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setSafetyModal({
                        open: true,
                        targetName: selectedConversation.participantName,
                        targetId: selectedConversation.participantId,
                        mode: 'block',
                      })
                    }
                    aria-label="Bloquer"
                    className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#655E7A] dark:text-[#B6ACC9] hover:text-[#C82854] hover:bg-[#F47C98]/15 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8650CF]"
                  >
                    <Ban className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {selectedConversation.isRequest && (
                <div className="px-5 py-2.5 bg-[#FFF4D6] dark:bg-[#FFD66B]/12 border-b border-[#FFD66B]/40 flex items-center gap-2 text-xs text-[#6B4700] dark:text-[#FFD66B]">
                  <ShieldCheck className="w-4 h-4 shrink-0" />
                  <span>
                    Demande filtrée : cet élève n’est pas encore dans tes amis. En répondant, tu acceptes de poursuivre l’échange.
                  </span>
                </div>
              )}

              <div className="flex-1 p-5 space-y-3 bg-[#FFF9FC] dark:bg-[#161124] max-h-[380px] overflow-y-auto">
                {!isSupabaseConfigured || !authUser ? (
                  <>
                    <div className="max-w-md rounded-2xl rounded-tl-sm bg-white dark:bg-[#261E3D] p-3.5 text-sm text-[#29233A] dark:text-[#F9F5FF] shadow-xs border border-[#8650CF]/10 dark:border-white/10">
                      {selectedConversation.lastMessage}
                    </div>
                    <div className="rounded-2xl bg-[#8650CF]/10 p-3.5 text-xs text-[#6B36B8] dark:text-[#D5BCFA]">
                      {!isSupabaseConfigured
                        ? 'Aperçu d’interface : configure Supabase (VITE_SUPABASE_URL et VITE_SUPABASE_ANON_KEY) pour activer la messagerie temps réel.'
                        : 'Connecte-toi pour échanger des messages en temps réel.'}
                    </div>
                  </>
                ) : loadingThread ? (
                  <div className="py-10 flex justify-center">
                    <Loader2 className="w-5 h-5 text-[#8650CF] animate-spin" />
                  </div>
                ) : messages.length === 0 ? (
                  <p className="text-xs text-center text-[#655E7A] dark:text-[#B6ACC9] py-8">
                    Aucun message pour le moment. Envoie un premier message bienveillant !
                  </p>
                ) : (
                  messages.map((msg) => {
                    const isMine = msg.senderId === authUser.id;
                    return (
                      <div
                        key={msg.id}
                        className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}
                      >
                        <div
                          className={`max-w-md rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                            isMine
                              ? 'bg-[#8650CF] text-white rounded-tr-sm'
                              : 'bg-white dark:bg-[#261E3D] text-[#29233A] dark:text-[#F9F5FF] rounded-tl-sm border border-[#8650CF]/10 dark:border-white/10'
                          }`}
                        >
                          <p>{msg.body}</p>
                        </div>
                      </div>
                    );
                  })
                )}
                <div ref={threadEndRef} />
              </div>

              <form
                onSubmit={handleSendMessage}
                className="p-3.5 border-t border-[#8650CF]/10 dark:border-white/10 flex items-center gap-2"
              >
                <input
                  type="text"
                  value={draftBody}
                  disabled={!canCompose || sending}
                  maxLength={1000}
                  onChange={(e) => setDraftBody(e.target.value)}
                  placeholder={
                    canCompose
                      ? `Écrire à ${selectedConversation.participantName}...`
                      : 'Messagerie temps réel en attente de connexion Supabase'
                  }
                  className="flex-1 min-h-[44px] rounded-full bg-[#F7F1FA] dark:bg-[#261E3D] px-4 text-sm text-[#29233A] dark:text-white placeholder:text-[#655E7A] dark:placeholder:text-[#B6ACC9] disabled:opacity-70 focus:outline-none focus:ring-2 focus:ring-[#8650CF]/40"
                />
                <button
                  type="submit"
                  disabled={!canCompose || sending || !draftBody.trim()}
                  aria-label="Envoyer"
                  className="min-h-[44px] min-w-[44px] rounded-full bg-[#8650CF] hover:bg-[#6B36B8] disabled:bg-[#8650CF]/40 text-white flex items-center justify-center transition-colors cursor-pointer disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8650CF]"
                >
                  {sending ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Send className="w-4 h-4" />
                  )}
                </button>
              </form>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center space-y-2.5">
              <div className="w-12 h-12 rounded-2xl bg-[#8650CF]/12 dark:bg-[#8650CF]/20 text-[#8650CF] dark:text-[#B994F2] flex items-center justify-center">
                <MessageCircle className="w-6 h-6" />
              </div>
              <p className="font-display font-bold text-sm text-[#29233A] dark:text-white">
                Aucune discussion sélectionnée
              </p>
              <p className="text-xs text-[#655E7A] dark:text-[#B6ACC9] max-w-xs">
                Sélectionne une conversation dans la liste ou démarre un échange depuis la liste d’amis.
              </p>
            </div>
          )}
        </div>
      </div>

      <SafetyModal
        open={safetyModal.open}
        targetName={safetyModal.targetName}
        targetId={safetyModal.targetId}
        targetType="message"
        mode={safetyModal.mode}
        onClose={() => setSafetyModal((prev) => ({ ...prev, open: false }))}
        onActionCompleted={() => {
          setSelectedPartnerId(null);
          setMessages([]);
          void loadConversationLists();
        }}
      />
    </div>
  );
};
