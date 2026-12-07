import { BRAND_ASSETS } from '../config/brand';
import { SENEGAL_REGIONS } from '../config/senegal';
import { supabase, supabaseConfigStatus } from '../configuration/supabase';
import {
  FeedPost,
  FriendRequestItem,
  FutureSchoolItem,
  GroupMemberItem,
  NotificationItem,
  SchoolLevel,
  SenegalRegionId,
  StudentCardItem,
  StudyGroupItem,
} from '../types';
import { IGroupService, ISocialGraphService, ServiceResult } from './contracts';
import {
  PREVIEW_FEED_POSTS,
  PREVIEW_FRIEND_REQUESTS,
  PREVIEW_FUTURE_SCHOOLS,
  PREVIEW_GROUPS,
  PREVIEW_NOTIFICATIONS,
  PREVIEW_STUDENTS,
} from './previewData';

interface PublicProfileRow {
  id: string;
  first_name: string;
  last_name: string;
  handle: string | null;
  region: string;
  city: string;
  declared_school_name: string;
  school_verification_status: 'declared' | 'pending_review' | 'verified';
  education_level: string;
  class_name: string;
  bio: string;
  interests: string[] | null;
  avatar_url: string | null;
}

interface FriendshipRow {
  id: string;
  requester_id: string;
  addressee_id: string;
  status: 'pending' | 'accepted' | 'declined';
  created_at: string;
}

interface PostRow {
  id: string;
  author_id: string;
  content: string;
  image_url: string | null;
  region: string | null;
  created_at: string;
}

interface StudyGroupRow {
  id: string;
  name: string;
  description: string;
  region: string;
  category: 'Classe' | 'Sport' | 'Révision' | 'Orientation';
  future_school_name: string | null;
  created_by: string;
  created_at: string;
}

function getRegionName(regionId: string): string {
  return SENEGAL_REGIONS.find((r) => r.id === regionId)?.name ?? regionId;
}

function formatRelativeTime(isoDate: string): string {
  const diffMs = Date.now() - new Date(isoDate).getTime();
  const diffMin = Math.max(1, Math.floor(diffMs / 60000));
  if (diffMin < 60) return `Il y a ${diffMin} min`;
  const diffH = Math.floor(diffMin / 60);
  if (diffH < 24) return `Il y a ${diffH} h`;
  const diffD = Math.floor(diffH / 24);
  return `Il y a ${diffD} j`;
}

function mapPublicProfileToStudentCard(
  row: PublicProfileRow,
  friendship?: { id: string; status: StudentCardItem['friendshipStatus'] }
): StudentCardItem {
  return {
    id: row.id,
    fullName: `${row.first_name} ${row.last_name}`.trim(),
    handle: row.handle || `${row.first_name}${row.last_name.slice(0, 1)}`,
    avatarUrl: row.avatar_url ?? undefined,
    regionId: (row.region as SenegalRegionId) || 'dakar',
    regionName: getRegionName(row.region),
    city: row.city || 'Dakar',
    declaredSchoolName: row.declared_school_name || 'Établissement non renseigné',
    verificationStatus: row.school_verification_status || 'declared',
    level: (row.education_level as SchoolLevel) || 'Terminale',
    className: row.class_name || '',
    interests: Array.isArray(row.interests) ? row.interests : [],
    mutualFriendsCount: 0,
    friendshipId: friendship?.id,
    friendshipStatus: friendship?.status ?? 'none',
    requestSent: friendship?.status === 'pending_outgoing',
  };
}

async function getBlockedUserIds(currentUserId: string): Promise<Set<string>> {
  if (!supabase) return new Set();
  const { data } = await supabase
    .from('safety_reports')
    .select('reported_user_id')
    .eq('reporter_id', currentUserId)
    .eq('action_type', 'block');

  const blocked = new Set<string>();
  for (const row of data ?? []) {
    if (row.reported_user_id) blocked.add(String(row.reported_user_id));
  }
  return blocked;
}

export const supabaseSocialService: ISocialGraphService & IGroupService & {
  listRealNotifications: () => Promise<ServiceResult<NotificationItem[]>>;
} = {
  async discoverStudents(filters): Promise<ServiceResult<StudentCardItem[]>> {
    if (!supabase) {
      const q = (filters.query ?? '').trim().toLowerCase();
      const filtered = PREVIEW_STUDENTS.filter((s) => {
        const matchesQ =
          !q ||
          s.fullName.toLowerCase().includes(q) ||
          s.declaredSchoolName.toLowerCase().includes(q) ||
          s.city.toLowerCase().includes(q);
        const matchesRegion = !filters.regionId || s.regionId === filters.regionId;
        const matchesLevel = !filters.level || s.level === filters.level;
        const matchesInterest = !filters.interest || s.interests.includes(filters.interest);
        return matchesQ && matchesRegion && matchesLevel && matchesInterest;
      });
      return { ok: true, unconfigured: true, data: filtered };
    }

    try {
      const { data: userData } = await supabase.auth.getUser();
      const currentUserId = userData.user?.id;
      if (!currentUserId) {
        return {
          ok: false,
          errorMessage: 'Connecte-toi pour découvrir les élèves inscrits sur SCHOOLFRIENDS.',
        };
      }

      const [blockedIds, friendshipsRes] = await Promise.all([
        getBlockedUserIds(currentUserId),
        supabase
          .from('friendships')
          .select('id, requester_id, addressee_id, status')
          .or(`requester_id.eq.${currentUserId},addressee_id.eq.${currentUserId}`),
      ]);

      const friendshipByOtherId = new Map<
        string,
        { id: string; status: StudentCardItem['friendshipStatus'] }
      >();

      for (const f of (friendshipsRes.data ?? []) as FriendshipRow[]) {
        const otherId = f.requester_id === currentUserId ? f.addressee_id : f.requester_id;
        let status: StudentCardItem['friendshipStatus'] = 'none';
        if (f.status === 'accepted') status = 'accepted';
        else if (f.status === 'pending') {
          status = f.requester_id === currentUserId ? 'pending_outgoing' : 'pending_incoming';
        }
        friendshipByOtherId.set(otherId, { id: f.id, status });
      }

      let query = supabase
        .from('public_student_profiles')
        .select(
          'id, first_name, last_name, handle, region, city, declared_school_name, school_verification_status, education_level, class_name, bio, interests, avatar_url'
        )
        .neq('id', currentUserId);

      if (filters.regionId) {
        query = query.eq('region', filters.regionId);
      }
      if (filters.level) {
        query = query.eq('education_level', filters.level);
      }
      if (filters.interest) {
        query = query.contains('interests', [filters.interest]);
      }

      const { data, error } = await query.limit(60);
      if (error) {
        return { ok: false, errorMessage: error.message };
      }

      const q = (filters.query ?? '').trim().toLowerCase();
      const cards = ((data ?? []) as PublicProfileRow[])
        .filter((row) => !blockedIds.has(row.id))
        .map((row) => mapPublicProfileToStudentCard(row, friendshipByOtherId.get(row.id)))
        .filter((card) => {
          if (!q) return true;
          return (
            card.fullName.toLowerCase().includes(q) ||
            card.declaredSchoolName.toLowerCase().includes(q) ||
            card.city.toLowerCase().includes(q)
          );
        });

      return { ok: true, data: cards };
    } catch {
      return {
        ok: false,
        errorMessage: 'Erreur réseau lors de la recherche d’élèves.',
      };
    }
  },

  async sendFriendRequest(
    targetUserId: string
  ): Promise<ServiceResult<{ friendshipId: string }>> {
    if (!supabase) {
      return { ok: false, unconfigured: true, errorMessage: supabaseConfigStatus.message };
    }

    try {
      const { data: userData } = await supabase.auth.getUser();
      const currentUserId = userData.user?.id;
      if (!currentUserId) {
        return { ok: false, errorMessage: 'Connecte-toi pour envoyer une demande d’amitié.' };
      }

      const { data, error } = await supabase
        .from('friendships')
        .insert({
          requester_id: currentUserId,
          addressee_id: targetUserId,
          status: 'pending',
        })
        .select('id')
        .single();

      if (error) {
        return { ok: false, errorMessage: error.message };
      }

      return { ok: true, data: { friendshipId: (data as { id: string }).id } };
    } catch {
      return { ok: false, errorMessage: 'Impossible d’envoyer la demande d’amitié.' };
    }
  },

  async respondToFriendRequest(
    friendshipId: string,
    accept: boolean
  ): Promise<ServiceResult<void>> {
    if (!supabase) {
      return { ok: false, unconfigured: true, errorMessage: supabaseConfigStatus.message };
    }

    try {
      const { error } = await supabase
        .from('friendships')
        .update({ status: accept ? 'accepted' : 'declined' })
        .eq('id', friendshipId);

      if (error) return { ok: false, errorMessage: error.message };
      return { ok: true };
    } catch {
      return { ok: false, errorMessage: 'Impossible de traiter cette demande d’amitié.' };
    }
  },

  async cancelOrRemoveFriendship(friendshipId: string): Promise<ServiceResult<void>> {
    if (!supabase) {
      return { ok: false, unconfigured: true, errorMessage: supabaseConfigStatus.message };
    }

    try {
      const { error } = await supabase
        .from('friendships')
        .delete()
        .eq('id', friendshipId);

      if (error) return { ok: false, errorMessage: error.message };
      return { ok: true };
    } catch {
      return { ok: false, errorMessage: 'Impossible de mettre à jour la relation.' };
    }
  },

  async listFriendRequests(): Promise<ServiceResult<FriendRequestItem[]>> {
    if (!supabase) {
      return { ok: true, unconfigured: true, data: PREVIEW_FRIEND_REQUESTS };
    }

    try {
      const { data: userData } = await supabase.auth.getUser();
      const currentUserId = userData.user?.id;
      if (!currentUserId) {
        return { ok: true, data: [] };
      }

      const { data: rows, error } = await supabase
        .from('friendships')
        .select('id, requester_id, addressee_id, status, created_at')
        .eq('status', 'pending')
        .or(`requester_id.eq.${currentUserId},addressee_id.eq.${currentUserId}`)
        .order('created_at', { ascending: false });

      if (error) return { ok: false, errorMessage: error.message };
      const pendingRows = (rows ?? []) as FriendshipRow[];
      if (pendingRows.length === 0) return { ok: true, data: [] };

      const otherIds = Array.from(
        new Set(
          pendingRows.map((r) =>
            r.requester_id === currentUserId ? r.addressee_id : r.requester_id
          )
        )
      );

      const { data: profilesData } = await supabase
        .from('public_student_profiles')
        .select(
          'id, first_name, last_name, handle, region, city, declared_school_name, school_verification_status, education_level, class_name, bio, interests, avatar_url'
        )
        .in('id', otherIds);

      const profileMap = new Map<string, PublicProfileRow>(
        ((profilesData ?? []) as PublicProfileRow[]).map((p) => [p.id, p])
      );

      const items: FriendRequestItem[] = pendingRows.map((row) => {
        const direction = row.addressee_id === currentUserId ? 'incoming' : 'outgoing';
        const otherId = direction === 'incoming' ? row.requester_id : row.addressee_id;
        const p = profileMap.get(otherId);
        const student: StudentCardItem = p
          ? mapPublicProfileToStudentCard(p, {
              id: row.id,
              status: direction === 'incoming' ? 'pending_incoming' : 'pending_outgoing',
            })
          : {
              id: otherId,
              fullName: 'Élève SCHOOLFRIENDS',
              handle: 'eleve',
              regionId: 'dakar',
              regionName: 'Sénégal',
              city: '',
              declaredSchoolName: 'Établissement déclaré',
              verificationStatus: 'declared',
              level: 'Terminale',
              className: '',
              interests: [],
              mutualFriendsCount: 0,
              friendshipId: row.id,
              friendshipStatus: direction === 'incoming' ? 'pending_incoming' : 'pending_outgoing',
            };

        return {
          id: row.id,
          student,
          receivedAtLabel: formatRelativeTime(row.created_at),
          direction,
        };
      });

      return { ok: true, data: items };
    } catch {
      return { ok: false, errorMessage: 'Impossible de charger les demandes d’amitié.' };
    }
  },

  async listFriends(): Promise<ServiceResult<StudentCardItem[]>> {
    if (!supabase) {
      return { ok: true, unconfigured: true, data: PREVIEW_STUDENTS.slice(0, 4) };
    }

    try {
      const { data: userData } = await supabase.auth.getUser();
      const currentUserId = userData.user?.id;
      if (!currentUserId) return { ok: true, data: [] };

      const { data: rows, error } = await supabase
        .from('friendships')
        .select('id, requester_id, addressee_id, status, created_at')
        .eq('status', 'accepted')
        .or(`requester_id.eq.${currentUserId},addressee_id.eq.${currentUserId}`);

      if (error) return { ok: false, errorMessage: error.message };
      const accepted = (rows ?? []) as FriendshipRow[];
      if (accepted.length === 0) return { ok: true, data: [] };

      const friendIds = accepted.map((r) =>
        r.requester_id === currentUserId ? r.addressee_id : r.requester_id
      );

      const { data: profilesData } = await supabase
        .from('public_student_profiles')
        .select(
          'id, first_name, last_name, handle, region, city, declared_school_name, school_verification_status, education_level, class_name, bio, interests, avatar_url'
        )
        .in('id', friendIds);

      const friendshipByFriendId = new Map<string, string>();
      for (const r of accepted) {
        const fid = r.requester_id === currentUserId ? r.addressee_id : r.requester_id;
        friendshipByFriendId.set(fid, r.id);
      }

      const friends = ((profilesData ?? []) as PublicProfileRow[]).map((row) =>
        mapPublicProfileToStudentCard(row, {
          id: friendshipByFriendId.get(row.id) ?? row.id,
          status: 'accepted',
        })
      );

      return { ok: true, data: friends };
    } catch {
      return { ok: false, errorMessage: 'Impossible de charger la liste d’amis.' };
    }
  },

  async listFeedPosts(): Promise<ServiceResult<FeedPost[]>> {
    if (!supabase) {
      return { ok: true, unconfigured: true, data: PREVIEW_FEED_POSTS };
    }

    try {
      const { data: userData } = await supabase.auth.getUser();
      const currentUserId = userData.user?.id;
      if (!currentUserId) return { ok: true, data: PREVIEW_FEED_POSTS };

      const { data: postRows, error } = await supabase
        .from('posts')
        .select('id, author_id, content, image_url, region, created_at')
        .order('created_at', { ascending: false })
        .limit(40);

      if (error) return { ok: false, errorMessage: error.message };
      const rows = (postRows ?? []) as PostRow[];
      if (rows.length === 0) return { ok: true, data: [] };

      const authorIds = Array.from(new Set(rows.map((p) => p.author_id)));
      const postIds = rows.map((p) => p.id);

      const [profilesRes, likesRes] = await Promise.all([
        supabase
          .from('public_student_profiles')
          .select(
            'id, first_name, last_name, handle, region, city, declared_school_name, school_verification_status, education_level, class_name, bio, interests, avatar_url'
          )
          .in('id', authorIds),
        supabase.from('post_likes').select('post_id, user_id').in('post_id', postIds),
      ]);

      const authorMap = new Map<string, PublicProfileRow>(
        ((profilesRes.data ?? []) as PublicProfileRow[]).map((p) => [p.id, p])
      );

      const likeCountMap = new Map<string, number>();
      const likedByMeSet = new Set<string>();
      for (const like of likesRes.data ?? []) {
        const pid = String(like.post_id);
        likeCountMap.set(pid, (likeCountMap.get(pid) ?? 0) + 1);
        if (like.user_id === currentUserId) likedByMeSet.add(pid);
      }

      const feedPosts: FeedPost[] = rows.map((row) => {
        const author = authorMap.get(row.author_id);
        return {
          id: row.id,
          authorId: row.author_id,
          authorName: author
            ? `${author.first_name} ${author.last_name}`.trim()
            : 'Élève SCHOOLFRIENDS',
          authorAvatar: author?.avatar_url ?? undefined,
          authorSchool: author?.declared_school_name || 'Établissement déclaré',
          authorVerification: author?.school_verification_status || 'declared',
          authorClass: author?.class_name || '',
          region: row.region ?? undefined,
          createdAtLabel: formatRelativeTime(row.created_at),
          content: row.content,
          imageUrl: row.image_url ?? undefined,
          likesCount: likeCountMap.get(row.id) ?? 0,
          commentsCount: 0,
          isLiked: likedByMeSet.has(row.id),
          isOwnPost: row.author_id === currentUserId,
        };
      });

      return { ok: true, data: feedPosts };
    } catch {
      return { ok: false, errorMessage: 'Impossible de charger le fil d’actualité.' };
    }
  },

  async uploadPostImage(file: File): Promise<ServiceResult<{ publicUrl: string }>> {
    if (!supabase) {
      return { ok: false, unconfigured: true, errorMessage: supabaseConfigStatus.message };
    }

    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
    const maxBytes = 5 * 1024 * 1024;

    if (!allowedTypes.includes(file.type)) {
      return {
        ok: false,
        errorMessage: 'Format d’image non pris en charge (JPG, PNG ou WebP uniquement).',
      };
    }

    if (file.size > maxBytes) {
      return {
        ok: false,
        errorMessage: 'La photo ne doit pas dépasser 5 Mo.',
      };
    }

    try {
      const { data: userData } = await supabase.auth.getUser();
      const userId = userData.user?.id;
      if (!userId) {
        return { ok: false, errorMessage: 'Connecte-toi pour envoyer une image.' };
      }

      const ext = file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : 'jpg';
      const randomPart = Math.random().toString(36).slice(2, 10);
      const path = `${userId}/${Date.now()}-${randomPart}.${ext}`;

      const { error } = await supabase.storage.from('post-images').upload(path, file, {
        upsert: false,
        contentType: file.type,
      });

      if (error) {
        return { ok: false, errorMessage: error.message };
      }

      const { data } = supabase.storage.from('post-images').getPublicUrl(path);
      return { ok: true, data: { publicUrl: data.publicUrl } };
    } catch {
      return {
        ok: false,
        errorMessage: 'Impossible de téléverser l’image vers Supabase Storage.',
      };
    }
  },

  async createPost(payload): Promise<ServiceResult<FeedPost>> {
    if (!supabase) {
      return { ok: false, unconfigured: true, errorMessage: supabaseConfigStatus.message };
    }

    const trimmed = payload.content.trim();
    if (!trimmed) {
      return { ok: false, errorMessage: 'Écris un message avant de publier.' };
    }

    if (payload.imageUrl && payload.imageUrl.startsWith('data:')) {
      return {
        ok: false,
        errorMessage: 'L’image doit être téléversée vers Supabase Storage avant publication.',
      };
    }

    try {
      const { data: userData } = await supabase.auth.getUser();
      const userId = userData.user?.id;
      if (!userId) {
        return { ok: false, errorMessage: 'Connecte-toi pour publier sur le fil.' };
      }

      const { data, error } = await supabase
        .from('posts')
        .insert({
          author_id: userId,
          content: trimmed,
          image_url: payload.imageUrl || null,
          region: payload.region || null,
        })
        .select('id, author_id, content, image_url, region, created_at')
        .single();

      if (error) return { ok: false, errorMessage: error.message };
      const row = data as PostRow;

      return {
        ok: true,
        data: {
          id: row.id,
          authorId: row.author_id,
          authorName: 'Moi',
          authorSchool: 'Établissement déclaré',
          authorVerification: 'declared',
          authorClass: '',
          region: row.region ?? undefined,
          createdAtLabel: 'À l’instant',
          content: row.content,
          imageUrl: row.image_url ?? undefined,
          likesCount: 0,
          commentsCount: 0,
          isLiked: false,
          isOwnPost: true,
        },
      };
    } catch {
      return { ok: false, errorMessage: 'Impossible de publier ce message.' };
    }
  },

  async togglePostLike(postId: string, currentlyLiked: boolean): Promise<ServiceResult<void>> {
    if (!supabase) {
      return { ok: false, unconfigured: true, errorMessage: supabaseConfigStatus.message };
    }

    try {
      const { data: userData } = await supabase.auth.getUser();
      const userId = userData.user?.id;
      if (!userId) return { ok: false, errorMessage: 'Connexion requise.' };

      const { error } = currentlyLiked
        ? await supabase
            .from('post_likes')
            .delete()
            .eq('post_id', postId)
            .eq('user_id', userId)
        : await supabase.from('post_likes').insert({ post_id: postId, user_id: userId });

      if (error) return { ok: false, errorMessage: error.message };
      return { ok: true };
    } catch {
      return { ok: false, errorMessage: 'Impossible de mettre à jour la réaction.' };
    }
  },

  async deletePost(postId: string): Promise<ServiceResult<void>> {
    if (!supabase) {
      return { ok: false, unconfigured: true, errorMessage: supabaseConfigStatus.message };
    }

    try {
      const { error } = await supabase.from('posts').delete().eq('id', postId);
      if (error) return { ok: false, errorMessage: error.message };
      return { ok: true };
    } catch {
      return { ok: false, errorMessage: 'Impossible de supprimer cette publication.' };
    }
  },

  async listGroups(): Promise<ServiceResult<StudyGroupItem[]>> {
    if (!supabase) {
      return { ok: true, unconfigured: true, data: PREVIEW_GROUPS };
    }

    try {
      const { data: userData } = await supabase.auth.getUser();
      const currentUserId = userData.user?.id;
      if (!currentUserId) return { ok: true, data: PREVIEW_GROUPS };

      const [groupsRes, membersRes] = await Promise.all([
        supabase
          .from('study_groups')
          .select('id, name, description, region, category, future_school_name, created_by, created_at')
          .order('created_at', { ascending: false }),
        supabase.from('group_members').select('group_id, user_id'),
      ]);

      if (groupsRes.error) return { ok: false, errorMessage: groupsRes.error.message };
      const rows = (groupsRes.data ?? []) as StudyGroupRow[];

      const countMap = new Map<string, number>();
      const myGroups = new Set<string>();
      for (const m of membersRes.data ?? []) {
        const gid = String(m.group_id);
        countMap.set(gid, (countMap.get(gid) ?? 0) + 1);
        if (m.user_id === currentUserId) myGroups.add(gid);
      }

      const items: StudyGroupItem[] = rows.map((row) => ({
        id: row.id,
        name: row.name,
        category: row.category,
        region: row.region,
        futureSchoolName: row.future_school_name ?? undefined,
        createdBy: row.created_by,
        membersCount: countMap.get(row.id) ?? 0,
        imageUrl: BRAND_ASSETS.groupStudy,
        description: row.description,
        isMember: myGroups.has(row.id),
      }));

      return { ok: true, data: items };
    } catch {
      return { ok: false, errorMessage: 'Impossible de charger les groupes.' };
    }
  },

  async createGroup(payload): Promise<ServiceResult<StudyGroupItem>> {
    if (!supabase) {
      return { ok: false, unconfigured: true, errorMessage: supabaseConfigStatus.message };
    }

    try {
      const { data: userData } = await supabase.auth.getUser();
      const userId = userData.user?.id;
      if (!userId) {
        return { ok: false, errorMessage: 'Connecte-toi pour créer un groupe.' };
      }

      const { data, error } = await supabase
        .from('study_groups')
        .insert({
          name: payload.name.trim(),
          description: payload.description.trim(),
          region: payload.region,
          category: payload.category,
          future_school_name: payload.futureSchoolName?.trim() || null,
          created_by: userId,
        })
        .select('id, name, description, region, category, future_school_name, created_by, created_at')
        .single();

      if (error) return { ok: false, errorMessage: error.message };
      const row = data as StudyGroupRow;

      await supabase.from('group_members').insert({
        group_id: row.id,
        user_id: userId,
        role: 'admin',
      });

      return {
        ok: true,
        data: {
          id: row.id,
          name: row.name,
          category: row.category,
          region: row.region,
          futureSchoolName: row.future_school_name ?? undefined,
          createdBy: row.created_by,
          membersCount: 1,
          imageUrl: BRAND_ASSETS.groupStudy,
          description: row.description,
          isMember: true,
        },
      };
    } catch {
      return { ok: false, errorMessage: 'Impossible de créer ce groupe.' };
    }
  },

  async toggleJoinGroup(groupId: string, currentlyMember: boolean): Promise<ServiceResult<void>> {
    if (!supabase) {
      return { ok: false, unconfigured: true, errorMessage: supabaseConfigStatus.message };
    }

    try {
      const { data: userData } = await supabase.auth.getUser();
      const userId = userData.user?.id;
      if (!userId) return { ok: false, errorMessage: 'Connexion requise.' };

      const { error } = currentlyMember
        ? await supabase
            .from('group_members')
            .delete()
            .eq('group_id', groupId)
            .eq('user_id', userId)
        : await supabase.from('group_members').insert({
            group_id: groupId,
            user_id: userId,
            role: 'member',
          });

      if (error) return { ok: false, errorMessage: error.message };
      return { ok: true };
    } catch {
      return { ok: false, errorMessage: 'Impossible de mettre à jour ton adhésion.' };
    }
  },

  async listGroupMembers(groupId: string): Promise<ServiceResult<GroupMemberItem[]>> {
    if (!supabase) {
      return { ok: true, unconfigured: true, data: [] };
    }

    try {
      const { data: memberRows, error } = await supabase
        .from('group_members')
        .select('user_id, role')
        .eq('group_id', groupId);

      if (error) return { ok: false, errorMessage: error.message };
      const rows = memberRows ?? [];
      if (rows.length === 0) return { ok: true, data: [] };

      const userIds = rows.map((r) => String(r.user_id));
      const { data: profilesData } = await supabase
        .from('public_student_profiles')
        .select('id, first_name, last_name, declared_school_name, avatar_url')
        .in('id', userIds);

      const profileMap = new Map(
        (profilesData ?? []).map((p) => [String(p.id), p])
      );

      const members: GroupMemberItem[] = rows.map((r) => {
        const p = profileMap.get(String(r.user_id));
        return {
          userId: String(r.user_id),
          fullName: p ? `${p.first_name} ${p.last_name}`.trim() : 'Élève SCHOOLFRIENDS',
          avatarUrl: (p?.avatar_url as string | null) ?? undefined,
          declaredSchoolName: (p?.declared_school_name as string) || 'Établissement déclaré',
          role: r.role === 'admin' ? 'admin' : 'member',
        };
      });

      return { ok: true, data: members };
    } catch {
      return { ok: false, errorMessage: 'Impossible de charger les membres du groupe.' };
    }
  },

  async listFutureSchools(): Promise<ServiceResult<FutureSchoolItem[]>> {
    if (!supabase) {
      return { ok: true, unconfigured: true, data: PREVIEW_FUTURE_SCHOOLS };
    }

    try {
      const groupsRes = await this.listGroups();
      if (!groupsRes.ok || !groupsRes.data) {
        return { ok: false, errorMessage: groupsRes.errorMessage };
      }

      const orientationGroups = groupsRes.data.filter(
        (g) => g.category === 'Orientation' || Boolean(g.futureSchoolName)
      );

      if (orientationGroups.length === 0) {
        return { ok: true, data: [] };
      }

      const items: FutureSchoolItem[] = orientationGroups.map((g) => ({
        id: g.id,
        name: g.futureSchoolName || g.name,
        regionName: getRegionName(g.region ?? 'dakar'),
        city: getRegionName(g.region ?? 'dakar'),
        interestedCount: g.membersCount,
        description: g.description,
        joined: g.isMember,
      }));

      return { ok: true, data: items };
    } catch {
      return { ok: false, errorMessage: 'Impossible de charger les futurs établissements.' };
    }
  },

  async listRealNotifications(): Promise<ServiceResult<NotificationItem[]>> {
    if (!supabase) {
      return { ok: true, unconfigured: true, data: PREVIEW_NOTIFICATIONS };
    }

    try {
      const { data: userData } = await supabase.auth.getUser();
      const currentUserId = userData.user?.id;
      if (!currentUserId) return { ok: true, data: [] };

      const [freqRes, msgRes] = await Promise.all([
        this.listFriendRequests(),
        supabase
          .from('messages')
          .select('id, sender_id, is_message_request, created_at, read_at')
          .eq('recipient_id', currentUserId)
          .is('read_at', null)
          .order('created_at', { ascending: false })
          .limit(15),
      ]);

      const notifications: NotificationItem[] = [];

      if (freqRes.ok && freqRes.data) {
        for (const req of freqRes.data.filter((r) => r.direction === 'incoming')) {
          notifications.push({
            id: `notif-fr-${req.id}`,
            type: 'friend_request',
            title: 'Nouvelle demande d’amitié',
            description: `${req.student.fullName} (${req.student.declaredSchoolName}) souhaite devenir ton ami(e).`,
            timeLabel: req.receivedAtLabel,
            unread: true,
          });
        }
      }

      for (const m of msgRes.data ?? []) {
        notifications.push({
          id: `notif-msg-${m.id}`,
          type: 'message_request',
          title: m.is_message_request
            ? 'Nouvelle demande de message filtrée'
            : 'Nouveau message non lu',
          description: m.is_message_request
            ? 'Un élève qui n’est pas encore dans tes amis t’a envoyé une demande.'
            : 'Tu as reçu un nouveau message privé.',
          timeLabel: formatRelativeTime(String(m.created_at)),
          unread: true,
        });
      }

      return { ok: true, data: notifications };
    } catch {
      return { ok: false, errorMessage: 'Impossible de charger tes notifications.' };
    }
  },
};
