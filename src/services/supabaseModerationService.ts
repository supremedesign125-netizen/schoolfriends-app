import { SENEGAL_REGIONS } from '../config/senegal';
import { supabase, supabaseConfigStatus } from '../configuration/supabase';
import {
  ModerationReportItem,
  ModerationStats,
  SafetyReportStatus,
  SchoolProposalItem,
  SchoolProposalStatus,
  SchoolVerificationStatus,
  SenegalRegionId,
  StudentVerificationItem,
  UserRole,
} from '../types';
import { IModerationService, ServiceResult } from './contracts';

interface SchoolProposalDbRow {
  id: string;
  proposed_by: string;
  school_name: string;
  region: string;
  city: string;
  school_type: 'Collège' | 'Lycée' | 'Collège & Lycée';
  status: SchoolProposalStatus;
  moderator_notes: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_at: string;
}

interface SafetyReportDbRow {
  id: string;
  reporter_id: string;
  reported_user_id: string;
  reported_target_label: string | null;
  action_type: 'block' | 'report';
  reason: string;
  details: string | null;
  status: SafetyReportStatus | null;
  moderator_notes: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_at: string;
}

interface PublicStudentRow {
  id: string;
  first_name: string;
  last_name: string;
  declared_school_name: string;
  region: string;
  city: string;
  class_name: string;
  school_verification_status: SchoolVerificationStatus;
}

function getRegionName(regionId: string): string {
  return SENEGAL_REGIONS.find((r) => r.id === regionId)?.name ?? regionId;
}

export const supabaseModerationService: IModerationService = {
  async getCurrentUserRole(userId?: string): Promise<ServiceResult<UserRole>> {
    if (!supabase) {
      return { ok: true, unconfigured: true, data: 'student' };
    }

    try {
      let targetUserId = userId;
      if (!targetUserId) {
        const { data: userData } = await supabase.auth.getUser();
        targetUserId = userData.user?.id;
      }
      if (!targetUserId) {
        return { ok: true, data: 'student' };
      }

      const { data, error } = await supabase
        .from('user_roles')
        .select('role')
        .eq('user_id', targetUserId)
        .maybeSingle();

      if (error || !data) {
        return { ok: true, data: 'student' };
      }

      const role = data.role as UserRole;
      if (role === 'moderator' || role === 'admin') {
        return { ok: true, data: role };
      }
      return { ok: true, data: 'student' };
    } catch {
      return { ok: true, data: 'student' };
    }
  },

  async getModerationStats(): Promise<ServiceResult<ModerationStats>> {
    if (!supabase) {
      return {
        ok: false,
        unconfigured: true,
        errorMessage: supabaseConfigStatus.message,
      };
    }

    try {
      const [
        pendingPropRes,
        approvedPropRes,
        openReportRes,
        resolvedReportRes,
        verifiedStudRes,
        declaredStudRes,
      ] = await Promise.all([
        supabase
          .from('school_proposals')
          .select('id', { count: 'exact', head: true })
          .eq('status', 'pending'),
        supabase
          .from('school_proposals')
          .select('id', { count: 'exact', head: true })
          .eq('status', 'approved'),
        supabase
          .from('safety_reports')
          .select('id', { count: 'exact', head: true })
          .eq('action_type', 'report')
          .eq('status', 'open'),
        supabase
          .from('safety_reports')
          .select('id', { count: 'exact', head: true })
          .eq('action_type', 'report')
          .eq('status', 'resolved'),
        supabase
          .from('public_student_profiles')
          .select('id', { count: 'exact', head: true })
          .eq('school_verification_status', 'verified'),
        supabase
          .from('public_student_profiles')
          .select('id', { count: 'exact', head: true })
          .neq('school_verification_status', 'verified'),
      ]);

      return {
        ok: true,
        data: {
          pendingProposals: pendingPropRes.count ?? 0,
          approvedProposals: approvedPropRes.count ?? 0,
          openReports: openReportRes.count ?? 0,
          resolvedReports: resolvedReportRes.count ?? 0,
          verifiedStudentsCount: verifiedStudRes.count ?? 0,
          declaredStudentsCount: declaredStudRes.count ?? 0,
        },
      };
    } catch {
      return {
        ok: false,
        errorMessage: 'Impossible de charger les statistiques de modération.',
      };
    }
  },

  async listSchoolProposals(
    statusFilter: SchoolProposalStatus | 'all' = 'all'
  ): Promise<ServiceResult<SchoolProposalItem[]>> {
    if (!supabase) {
      return {
        ok: false,
        unconfigured: true,
        errorMessage: supabaseConfigStatus.message,
      };
    }

    try {
      let query = supabase
        .from('school_proposals')
        .select(
          'id, proposed_by, school_name, region, city, school_type, status, moderator_notes, reviewed_by, reviewed_at, created_at'
        )
        .order('created_at', { ascending: false })
        .limit(80);

      if (statusFilter !== 'all') {
        query = query.eq('status', statusFilter);
      }

      const { data, error } = await query;
      if (error) return { ok: false, errorMessage: error.message };

      const items: SchoolProposalItem[] = ((data ?? []) as SchoolProposalDbRow[]).map((row) => ({
        id: row.id,
        proposedBy: row.proposed_by,
        schoolName: row.school_name,
        regionId: row.region as SenegalRegionId,
        regionName: getRegionName(row.region),
        city: row.city,
        schoolType: row.school_type,
        status: row.status,
        moderatorNotes: row.moderator_notes ?? undefined,
        reviewedBy: row.reviewed_by ?? undefined,
        reviewedAt: row.reviewed_at ?? undefined,
        createdAt: row.created_at,
      }));

      return { ok: true, data: items };
    } catch {
      return {
        ok: false,
        errorMessage: 'Impossible de charger les propositions d’établissements.',
      };
    }
  },

  async reviewSchoolProposal(
    proposalId: string,
    status: 'approved' | 'rejected',
    moderatorNotes?: string
  ): Promise<ServiceResult<void>> {
    if (!supabase) {
      return {
        ok: false,
        unconfigured: true,
        errorMessage: supabaseConfigStatus.message,
      };
    }

    try {
      const { data: userData } = await supabase.auth.getUser();
      const moderatorId = userData.user?.id;
      if (!moderatorId) {
        return { ok: false, errorMessage: 'Session modérateur requise.' };
      }

      const { error } = await supabase
        .from('school_proposals')
        .update({
          status,
          moderator_notes: moderatorNotes?.trim() ?? '',
          reviewed_by: moderatorId,
          reviewed_at: new Date().toISOString(),
        })
        .eq('id', proposalId);

      if (error) return { ok: false, errorMessage: error.message };
      return { ok: true };
    } catch {
      return {
        ok: false,
        errorMessage: 'Impossible de mettre à jour cette proposition.',
      };
    }
  },

  async listSafetyReports(
    statusFilter: SafetyReportStatus | 'all' = 'all'
  ): Promise<ServiceResult<ModerationReportItem[]>> {
    if (!supabase) {
      return {
        ok: false,
        unconfigured: true,
        errorMessage: supabaseConfigStatus.message,
      };
    }

    try {
      let query = supabase
        .from('safety_reports')
        .select(
          'id, reporter_id, reported_user_id, reported_target_label, action_type, reason, details, status, moderator_notes, reviewed_by, reviewed_at, created_at'
        )
        .eq('action_type', 'report')
        .order('created_at', { ascending: false })
        .limit(80);

      if (statusFilter !== 'all') {
        query = query.eq('status', statusFilter);
      }

      const { data, error } = await query;
      if (error) return { ok: false, errorMessage: error.message };

      const items: ModerationReportItem[] = ((data ?? []) as SafetyReportDbRow[]).map((row) => ({
        id: row.id,
        reporterId: row.reporter_id,
        reportedUserId: row.reported_user_id,
        reportedTargetLabel: row.reported_target_label ?? undefined,
        actionType: row.action_type,
        reason: row.reason,
        details: row.details ?? undefined,
        status: row.status ?? 'open',
        moderatorNotes: row.moderator_notes ?? undefined,
        reviewedBy: row.reviewed_by ?? undefined,
        reviewedAt: row.reviewed_at ?? undefined,
        createdAt: row.created_at,
      }));

      return { ok: true, data: items };
    } catch {
      return {
        ok: false,
        errorMessage: 'Impossible de charger les signalements.',
      };
    }
  },

  async reviewSafetyReport(
    reportId: string,
    status: 'reviewed' | 'resolved',
    moderatorNotes?: string
  ): Promise<ServiceResult<void>> {
    if (!supabase) {
      return {
        ok: false,
        unconfigured: true,
        errorMessage: supabaseConfigStatus.message,
      };
    }

    try {
      const { data: userData } = await supabase.auth.getUser();
      const moderatorId = userData.user?.id;
      if (!moderatorId) {
        return { ok: false, errorMessage: 'Session modérateur requise.' };
      }

      const { error } = await supabase
        .from('safety_reports')
        .update({
          status,
          moderator_notes: moderatorNotes?.trim() ?? '',
          reviewed_by: moderatorId,
          reviewed_at: new Date().toISOString(),
        })
        .eq('id', reportId);

      if (error) return { ok: false, errorMessage: error.message };
      return { ok: true };
    } catch {
      return {
        ok: false,
        errorMessage: 'Impossible de traiter ce signalement.',
      };
    }
  },

  async listStudentsForVerification(): Promise<ServiceResult<StudentVerificationItem[]>> {
    if (!supabase) {
      return {
        ok: false,
        unconfigured: true,
        errorMessage: supabaseConfigStatus.message,
      };
    }

    try {
      const { data, error } = await supabase
        .from('public_student_profiles')
        .select(
          'id, first_name, last_name, declared_school_name, region, city, class_name, school_verification_status'
        )
        .limit(60);

      if (error) return { ok: false, errorMessage: error.message };

      const items: StudentVerificationItem[] = ((data ?? []) as PublicStudentRow[]).map((row) => ({
        id: row.id,
        fullName: `${row.first_name} ${row.last_name}`.trim(),
        declaredSchoolName: row.declared_school_name || 'Établissement déclaré',
        regionName: getRegionName(row.region),
        city: row.city || '',
        className: row.class_name || '',
        verificationStatus: row.school_verification_status,
      }));

      return { ok: true, data: items };
    } catch {
      return {
        ok: false,
        errorMessage: 'Impossible de charger les statuts scolaires.',
      };
    }
  },

  async updateStudentVerificationStatus(
    studentId: string,
    status: SchoolVerificationStatus
  ): Promise<ServiceResult<void>> {
    if (!supabase) {
      return {
        ok: false,
        unconfigured: true,
        errorMessage: supabaseConfigStatus.message,
      };
    }

    try {
      const { error } = await supabase.rpc('moderate_school_verification', {
        target_user_id: studentId,
        new_status: status,
      });

      if (error) return { ok: false, errorMessage: error.message };
      return { ok: true };
    } catch {
      return {
        ok: false,
        errorMessage: 'Impossible de mettre à jour la vérification scolaire.',
      };
    }
  },
};
