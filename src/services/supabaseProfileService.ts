import { supabase, supabaseConfigStatus } from '../configuration/supabase';
import { SchoolLevel, SenegalRegionId, UserProfile } from '../types';
import { IProfileService, ServiceResult } from './contracts';

interface ProfileRow {
  id: string;
  first_name: string;
  last_name: string;
  handle: string | null;
  birth_date: string | null;
  is_minor: boolean;
  consent_acknowledged: boolean;
  region: string;
  city: string;
  declared_school_name: string;
  school_verification_status: 'declared' | 'pending_review' | 'verified';
  education_level: string;
  class_name: string;
  bio: string;
  interests: string[] | null;
  avatar_url: string | null;
  is_private_profile: boolean;
  show_contact_info: boolean;
  allow_message_requests_from_non_friends: boolean;
}

function mapRowToProfile(row: ProfileRow, friendsCount = 0): UserProfile {
  return {
    id: row.id,
    firstName: row.first_name,
    lastName: row.last_name,
    handle: row.handle || `${row.first_name}${row.last_name.slice(0, 1)}`,
    birthDate: row.birth_date ?? undefined,
    consentAcknowledged: row.consent_acknowledged,
    avatarUrl: row.avatar_url ?? undefined,
    regionId: (row.region as SenegalRegionId) || 'dakar',
    city: row.city || 'Dakar',
    declaredSchoolName: row.declared_school_name || 'Lycée Lamine Guèye',
    schoolVerificationStatus: row.school_verification_status || 'declared',
    level: (row.education_level as SchoolLevel) || 'Terminale',
    className: row.class_name || 'Tle S1',
    bio: row.bio || '',
    interests: Array.isArray(row.interests) ? row.interests : [],
    friendsCount,
    isMinor: row.is_minor ?? true,
    privacyDefaults: {
      profileVisibility: row.is_private_profile ? 'school_and_friends' : 'all_students',
      isPrivateProfile: row.is_private_profile ?? true,
      showContactInfo: row.show_contact_info ?? false,
      allowMessageRequestsFromNonFriends: row.allow_message_requests_from_non_friends ?? true,
      hidePhoneAndEmail: !(row.show_contact_info ?? false),
    },
  };
}

const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_AVATAR_BYTES = 3 * 1024 * 1024;

async function fetchAcceptedFriendsCount(userId: string): Promise<number> {
  if (!supabase) return 0;
  try {
    const { count, error } = await supabase
      .from('friendships')
      .select('id', { count: 'exact', head: true })
      .eq('status', 'accepted')
      .or(`requester_id.eq.${userId},addressee_id.eq.${userId}`);
    if (error || typeof count !== 'number') return 0;
    return count;
  } catch {
    return 0;
  }
}

export const supabaseProfileService: IProfileService = {
  async getCurrentProfile(userId: string): Promise<ServiceResult<UserProfile>> {
    if (!supabase) {
      return {
        ok: false,
        unconfigured: true,
        errorMessage: supabaseConfigStatus.message,
      };
    }

    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .maybeSingle();

      if (error) {
        return { ok: false, errorMessage: error.message };
      }

      if (!data) {
        return {
          ok: false,
          errorMessage: 'Profil non encore configuré.',
        };
      }

      const friendsCount = await fetchAcceptedFriendsCount(userId);
      return { ok: true, data: mapRowToProfile(data as ProfileRow, friendsCount) };
    } catch {
      return {
        ok: false,
        errorMessage: 'Impossible de charger ton profil depuis Supabase.',
      };
    }
  },

  async updateProfile(
    userId: string,
    profile: Partial<UserProfile>
  ): Promise<ServiceResult<UserProfile>> {
    if (!supabase) {
      return {
        ok: false,
        unconfigured: true,
        errorMessage: supabaseConfigStatus.message,
      };
    }

    try {
      // Note : school_verification_status n'est jamais élevé à 'verified' côté client
      const payload: Record<string, unknown> = {
        id: userId,
        updated_at: new Date().toISOString(),
      };

      if (profile.firstName !== undefined) payload.first_name = profile.firstName.trim();
      if (profile.lastName !== undefined) payload.last_name = profile.lastName.trim();
      if (profile.handle !== undefined) payload.handle = profile.handle.trim();
      if (profile.birthDate !== undefined) payload.birth_date = profile.birthDate || null;
      if (profile.isMinor !== undefined) payload.is_minor = profile.isMinor;
      if (profile.consentAcknowledged !== undefined) {
        payload.consent_acknowledged = profile.consentAcknowledged;
      }
      if (profile.regionId !== undefined) payload.region = profile.regionId;
      if (profile.city !== undefined) payload.city = profile.city;
      if (profile.declaredSchoolName !== undefined) {
        payload.declared_school_name = profile.declaredSchoolName.trim();
      }
      if (profile.level !== undefined) payload.education_level = profile.level;
      if (profile.className !== undefined) payload.class_name = profile.className;
      if (profile.bio !== undefined) payload.bio = profile.bio.trim();
      if (profile.interests !== undefined) payload.interests = profile.interests;
      if (profile.avatarUrl !== undefined && !profile.avatarUrl.startsWith('data:')) {
        payload.avatar_url = profile.avatarUrl || null;
      }
      if (profile.privacyDefaults) {
        payload.is_private_profile = profile.privacyDefaults.isPrivateProfile;
        payload.show_contact_info = profile.privacyDefaults.showContactInfo;
        payload.allow_message_requests_from_non_friends =
          profile.privacyDefaults.allowMessageRequestsFromNonFriends;
      }

      const { data, error } = await supabase
        .from('profiles')
        .upsert(payload, { onConflict: 'id' })
        .select('*')
        .single();

      if (error) {
        return { ok: false, errorMessage: error.message };
      }

      const friendsCount = await fetchAcceptedFriendsCount(userId);
      return { ok: true, data: mapRowToProfile(data as ProfileRow, friendsCount) };
    } catch {
      return {
        ok: false,
        errorMessage: 'Erreur réseau lors de la sauvegarde du profil.',
      };
    }
  },

  async uploadOptionalAvatar(
    userId: string,
    file: File
  ): Promise<ServiceResult<{ publicUrl: string }>> {
    if (!supabase) {
      return {
        ok: false,
        unconfigured: true,
        errorMessage: supabaseConfigStatus.message,
      };
    }

    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      return {
        ok: false,
        errorMessage: 'Format d’image non pris en charge (JPG, PNG ou WebP uniquement).',
      };
    }

    if (file.size > MAX_AVATAR_BYTES) {
      return {
        ok: false,
        errorMessage: 'L’image ne doit pas dépasser 3 Mo.',
      };
    }

    try {
      const ext = file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : 'jpg';
      const path = `${userId}/avatar.${ext}`;
      const { error } = await supabase.storage.from('avatars').upload(path, file, {
        upsert: true,
        contentType: file.type,
      });

      if (error) {
        return { ok: false, errorMessage: error.message };
      }

      const { data } = supabase.storage.from('avatars').getPublicUrl(path);
      return { ok: true, data: { publicUrl: `${data.publicUrl}?v=${Date.now()}` } };
    } catch {
      return {
        ok: false,
        errorMessage: 'Impossible d’envoyer la photo vers Supabase Storage.',
      };
    }
  },
};
