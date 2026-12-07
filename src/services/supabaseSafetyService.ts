import { supabase, supabaseConfigStatus } from '../configuration/supabase';
import { ModerationQueueItem, NotificationItem, SafetyRecordItem } from '../types';
import { ISafetyModerationService, ServiceResult } from './contracts';
import { PREVIEW_MODERATION_QUEUE, PREVIEW_NOTIFICATIONS } from './previewData';

interface SafetyReportRow {
  id: string;
  reported_user_id: string;
  reported_target_label: string | null;
  action_type: 'block' | 'report';
  reason: string;
  details: string | null;
  created_at: string;
}

export const supabaseSafetyService: ISafetyModerationService = {
  async blockUser(targetUserId: string, targetLabel?: string): Promise<ServiceResult<void>> {
    if (!supabase) {
      return {
        ok: false,
        unconfigured: true,
        errorMessage: supabaseConfigStatus.message,
      };
    }

    try {
      const { data: userData } = await supabase.auth.getUser();
      const reporterId = userData.user?.id;
      if (!reporterId) {
        return {
          ok: false,
          errorMessage: 'Tu dois être connecté pour enregistrer un blocage.',
        };
      }

      const { error } = await supabase.from('safety_reports').insert({
        reporter_id: reporterId,
        reported_user_id: targetUserId,
        reported_target_label: targetLabel ?? targetUserId,
        action_type: 'block',
        reason: 'Blocage volontaire par l’utilisateur',
        details: '',
      });

      if (error) {
        return { ok: false, errorMessage: error.message };
      }

      return { ok: true };
    } catch {
      return {
        ok: false,
        errorMessage: 'Impossible d’enregistrer le blocage pour le moment.',
      };
    }
  },

  async unblockRecord(recordId: string): Promise<ServiceResult<void>> {
    if (!supabase) {
      return {
        ok: false,
        unconfigured: true,
        errorMessage: supabaseConfigStatus.message,
      };
    }

    try {
      const { error } = await supabase
        .from('safety_reports')
        .delete()
        .eq('id', recordId);

      if (error) {
        return { ok: false, errorMessage: error.message };
      }
      return { ok: true };
    } catch {
      return {
        ok: false,
        errorMessage: 'Impossible de retirer ce blocage.',
      };
    }
  },

  async submitReport(payload: {
    targetId: string;
    targetLabel?: string;
    targetType: 'user' | 'post' | 'message' | 'group';
    reason: string;
    details?: string;
  }): Promise<ServiceResult<void>> {
    if (!supabase) {
      return {
        ok: false,
        unconfigured: true,
        errorMessage: supabaseConfigStatus.message,
      };
    }

    try {
      const { data: userData } = await supabase.auth.getUser();
      const reporterId = userData.user?.id;
      if (!reporterId) {
        return {
          ok: false,
          errorMessage: 'Tu dois être connecté pour envoyer un signalement.',
        };
      }

      const { error } = await supabase.from('safety_reports').insert({
        reporter_id: reporterId,
        reported_user_id: payload.targetId,
        reported_target_label: payload.targetLabel ?? payload.targetId,
        action_type: 'report',
        reason: payload.reason,
        details: `[${payload.targetType}] ${payload.details ?? ''}`.trim(),
      });

      if (error) {
        return { ok: false, errorMessage: error.message };
      }

      return { ok: true };
    } catch {
      return {
        ok: false,
        errorMessage: 'Impossible d’envoyer le signalement pour le moment.',
      };
    }
  },

  async listMySafetyRecords(): Promise<ServiceResult<SafetyRecordItem[]>> {
    if (!supabase) {
      return {
        ok: false,
        unconfigured: true,
        errorMessage: supabaseConfigStatus.message,
      };
    }

    try {
      const { data, error } = await supabase
        .from('safety_reports')
        .select('id, reported_user_id, reported_target_label, action_type, reason, details, created_at')
        .order('created_at', { ascending: false });

      if (error) {
        return { ok: false, errorMessage: error.message };
      }

      const items: SafetyRecordItem[] = ((data ?? []) as SafetyReportRow[]).map((row) => ({
        id: row.id,
        reportedUserId: row.reported_user_id,
        reportedTargetLabel: row.reported_target_label ?? undefined,
        actionType: row.action_type,
        reason: row.reason,
        details: row.details ?? undefined,
        createdAt: row.created_at,
      }));

      return { ok: true, data: items };
    } catch {
      return {
        ok: false,
        errorMessage: 'Impossible de charger ton historique de sécurité.',
      };
    }
  },

  async listNotifications(): Promise<NotificationItem[]> {
    return PREVIEW_NOTIFICATIONS;
  },

  async listModerationQueue(): Promise<ModerationQueueItem[]> {
    return PREVIEW_MODERATION_QUEUE;
  },
};
