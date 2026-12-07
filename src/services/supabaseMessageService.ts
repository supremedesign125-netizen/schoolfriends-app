import { supabase, supabaseConfigStatus } from '../configuration/supabase';
import { ChatMessageItem, ConversationPreview } from '../types';
import { IMessagingService, ServiceResult } from './contracts';
import { PREVIEW_CONVERSATIONS } from './previewData';

interface MessageRow {
  id: string;
  sender_id: string;
  recipient_id: string;
  body: string;
  is_message_request: boolean;
  created_at: string;
  read_at: string | null;
}

interface PartnerProfileRow {
  id: string;
  first_name: string;
  last_name: string;
  declared_school_name: string;
  class_name: string;
  avatar_url: string | null;
}

function mapMessageRow(row: MessageRow): ChatMessageItem {
  return {
    id: row.id,
    senderId: row.sender_id,
    recipientId: row.recipient_id,
    body: row.body,
    isMessageRequest: row.is_message_request,
    createdAt: row.created_at,
    readAt: row.read_at ?? undefined,
  };
}

function formatTimeShort(iso: string): string {
  const date = new Date(iso);
  const now = new Date();
  const sameDay =
    date.getDate() === now.getDate() &&
    date.getMonth() === now.getMonth() &&
    date.getFullYear() === now.getFullYear();

  if (sameDay) {
    return date.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  }
  return date.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' });
}

export const supabaseMessageService: IMessagingService = {
  async listConversations(
    includeRequests: boolean
  ): Promise<ServiceResult<ConversationPreview[]>> {
    if (!supabase) {
      return {
        ok: true,
        unconfigured: true,
        data: PREVIEW_CONVERSATIONS.filter((c) => c.isRequest === includeRequests),
      };
    }

    try {
      const { data: userData } = await supabase.auth.getUser();
      const currentUserId = userData.user?.id;
      if (!currentUserId) {
        return { ok: true, data: [] };
      }

      const { data: rows, error } = await supabase
        .from('messages')
        .select('id, sender_id, recipient_id, body, is_message_request, created_at, read_at')
        .or(`sender_id.eq.${currentUserId},recipient_id.eq.${currentUserId}`)
        .order('created_at', { ascending: false })
        .limit(200);

      if (error) return { ok: false, errorMessage: error.message };
      const msgRows = (rows ?? []) as MessageRow[];
      if (msgRows.length === 0) return { ok: true, data: [] };

      const partnerMap = new Map<
        string,
        { latest: MessageRow; unreadCount: number; hasNonRequest: boolean }
      >();

      for (const row of msgRows) {
        const partnerId = row.sender_id === currentUserId ? row.recipient_id : row.sender_id;
        const existing = partnerMap.get(partnerId);
        const isUnreadIncoming = row.recipient_id === currentUserId && !row.read_at;
        if (!existing) {
          partnerMap.set(partnerId, {
            latest: row,
            unreadCount: isUnreadIncoming ? 1 : 0,
            hasNonRequest: !row.is_message_request || row.sender_id === currentUserId,
          });
        } else {
          if (isUnreadIncoming) existing.unreadCount += 1;
          if (!row.is_message_request || row.sender_id === currentUserId) {
            existing.hasNonRequest = true;
          }
        }
      }

      const partnerIds = Array.from(partnerMap.keys());
      const { data: profilesData } = await supabase
        .from('public_student_profiles')
        .select('id, first_name, last_name, declared_school_name, class_name, avatar_url')
        .in('id', partnerIds);

      const profileLookup = new Map<string, PartnerProfileRow>(
        ((profilesData ?? []) as PartnerProfileRow[]).map((p) => [p.id, p])
      );

      const conversations: ConversationPreview[] = [];
      for (const [partnerId, info] of partnerMap.entries()) {
        const isIncomingRequest =
          info.latest.is_message_request && info.latest.recipient_id === currentUserId && !info.hasNonRequest;

        if (isIncomingRequest !== includeRequests) continue;

        const p = profileLookup.get(partnerId);
        conversations.push({
          id: partnerId,
          participantId: partnerId,
          participantName: p ? `${p.first_name} ${p.last_name}`.trim() : 'Élève SCHOOLFRIENDS',
          participantAvatar: p?.avatar_url ?? undefined,
          participantSchool: p
            ? `${p.declared_school_name}${p.class_name ? ` · ${p.class_name}` : ''}`
            : 'Établissement déclaré',
          lastMessage: info.latest.body,
          timeLabel: formatTimeShort(info.latest.created_at),
          unreadCount: info.unreadCount,
          isRequest: isIncomingRequest,
        });
      }

      return { ok: true, data: conversations };
    } catch {
      return { ok: false, errorMessage: 'Impossible de charger la messagerie.' };
    }
  },

  async listThreadMessages(partnerId: string): Promise<ServiceResult<ChatMessageItem[]>> {
    if (!supabase) {
      return { ok: true, unconfigured: true, data: [] };
    }

    try {
      const { data: userData } = await supabase.auth.getUser();
      const currentUserId = userData.user?.id;
      if (!currentUserId) return { ok: true, data: [] };

      const { data, error } = await supabase
        .from('messages')
        .select('id, sender_id, recipient_id, body, is_message_request, created_at, read_at')
        .or(
          `and(sender_id.eq.${currentUserId},recipient_id.eq.${partnerId}),and(sender_id.eq.${partnerId},recipient_id.eq.${currentUserId})`
        )
        .order('created_at', { ascending: true })
        .limit(100);

      if (error) return { ok: false, errorMessage: error.message };
      return {
        ok: true,
        data: ((data ?? []) as MessageRow[]).map(mapMessageRow),
      };
    } catch {
      return { ok: false, errorMessage: 'Impossible de charger la discussion.' };
    }
  },

  async sendMessage(
    recipientId: string,
    body: string
  ): Promise<ServiceResult<ChatMessageItem>> {
    if (!supabase) {
      return { ok: false, unconfigured: true, errorMessage: supabaseConfigStatus.message };
    }

    const trimmed = body.trim();
    if (!trimmed) {
      return { ok: false, errorMessage: 'Le message ne peut pas être vide.' };
    }

    try {
      const { data: userData } = await supabase.auth.getUser();
      const currentUserId = userData.user?.id;
      if (!currentUserId) {
        return { ok: false, errorMessage: 'Connecte-toi pour envoyer un message.' };
      }

      const { data, error } = await supabase
        .from('messages')
        .insert({
          sender_id: currentUserId,
          recipient_id: recipientId,
          body: trimmed,
        })
        .select('id, sender_id, recipient_id, body, is_message_request, created_at, read_at')
        .single();

      if (error) return { ok: false, errorMessage: error.message };
      return { ok: true, data: mapMessageRow(data as MessageRow) };
    } catch {
      return { ok: false, errorMessage: 'Erreur réseau lors de l’envoi du message.' };
    }
  },

  async markThreadAsRead(partnerId: string): Promise<ServiceResult<void>> {
    if (!supabase) return { ok: true, unconfigured: true };

    try {
      const { data: userData } = await supabase.auth.getUser();
      const currentUserId = userData.user?.id;
      if (!currentUserId) return { ok: true };

      await supabase
        .from('messages')
        .update({ read_at: new Date().toISOString() })
        .eq('sender_id', partnerId)
        .eq('recipient_id', currentUserId)
        .is('read_at', null);

      return { ok: true };
    } catch {
      return { ok: false, errorMessage: 'Erreur lors de la mise à jour.' };
    }
  },

  subscribeToIncomingMessages(
    currentUserId: string,
    onMessage: (message: ChatMessageItem) => void
  ): () => void {
    if (!supabase) return () => {};

    const channel = supabase
      .channel(`sf-messages-${currentUserId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `recipient_id=eq.${currentUserId}`,
        },
        (payload) => {
          onMessage(mapMessageRow(payload.new as MessageRow));
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `sender_id=eq.${currentUserId}`,
        },
        (payload) => {
          onMessage(mapMessageRow(payload.new as MessageRow));
        }
      )
      .subscribe();

    return () => {
      supabase?.removeChannel(channel);
    };
  },
};
