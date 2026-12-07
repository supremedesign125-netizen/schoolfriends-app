import {
  AuthLoginPayload,
  AuthRegistrationPayload,
  AuthSessionUser,
  ChatMessageItem,
  ConversationPreview,
  FeedPost,
  FriendRequestItem,
  FutureSchoolItem,
  GroupMemberItem,
  ModerationQueueItem,
  ModerationReportItem,
  ModerationStats,
  NotificationItem,
  ProposedSchool,
  SafetyRecordItem,
  SafetyReportStatus,
  School,
  SchoolLevel,
  SchoolProposalItem,
  SchoolProposalStatus,
  SchoolVerificationStatus,
  SenegalRegionId,
  StudentCardItem,
  StudentVerificationItem,
  StudyGroupItem,
  UserProfile,
  UserRole,
} from '../types';

/**
 * Contrats de services partagés pour le backend Supabase (PostgreSQL, Auth, Realtime, Storage)
 * compatibles avec la future application mobile React Native / Expo.
 */
export interface ServiceResult<T> {
  ok: boolean;
  data?: T;
  errorMessage?: string;
  unconfigured?: boolean;
}

export interface IAuthService {
  register(
    payload: AuthRegistrationPayload
  ): Promise<ServiceResult<{ requiresVerification: boolean; user?: AuthSessionUser }>>;
  login(
    payload: AuthLoginPayload
  ): Promise<ServiceResult<{ sessionReady: boolean; user?: AuthSessionUser }>>;
  loginWithGoogle(): Promise<ServiceResult<{ redirected: boolean }>>;
  requestPasswordReset(identifier: string): Promise<ServiceResult<{ sent: boolean }>>;
  getCurrentSessionUser(): Promise<AuthSessionUser | null>;
  onAuthStateChange(callback: (user: AuthSessionUser | null) => void): () => void;
  logout(): Promise<ServiceResult<void>>;
}

export interface IProfileService {
  getCurrentProfile(userId: string): Promise<ServiceResult<UserProfile>>;
  updateProfile(userId: string, profile: Partial<UserProfile>): Promise<ServiceResult<UserProfile>>;
  uploadOptionalAvatar(userId: string, file: File): Promise<ServiceResult<{ publicUrl: string }>>;
}

export interface ISchoolDirectoryService {
  listSchoolsByRegion(regionId?: SenegalRegionId): Promise<School[]>;
  proposeMissingSchool(proposal: ProposedSchool): Promise<ServiceResult<School>>;
}

export interface ISocialGraphService {
  discoverStudents(filters: {
    query?: string;
    regionId?: SenegalRegionId;
    level?: SchoolLevel;
    interest?: string;
  }): Promise<ServiceResult<StudentCardItem[]>>;
  sendFriendRequest(targetUserId: string): Promise<ServiceResult<{ friendshipId: string }>>;
  respondToFriendRequest(friendshipId: string, accept: boolean): Promise<ServiceResult<void>>;
  cancelOrRemoveFriendship(friendshipId: string): Promise<ServiceResult<void>>;
  listFriendRequests(): Promise<ServiceResult<FriendRequestItem[]>>;
  listFriends(): Promise<ServiceResult<StudentCardItem[]>>;
  listFeedPosts(): Promise<ServiceResult<FeedPost[]>>;
  uploadPostImage(file: File): Promise<ServiceResult<{ publicUrl: string }>>;
  createPost(payload: {
    content: string;
    imageUrl?: string;
    region?: string;
  }): Promise<ServiceResult<FeedPost>>;
  togglePostLike(postId: string, currentlyLiked: boolean): Promise<ServiceResult<void>>;
  deletePost(postId: string): Promise<ServiceResult<void>>;
}

export interface IMessagingService {
  listConversations(includeRequests: boolean): Promise<ServiceResult<ConversationPreview[]>>;
  listThreadMessages(partnerId: string): Promise<ServiceResult<ChatMessageItem[]>>;
  sendMessage(recipientId: string, body: string): Promise<ServiceResult<ChatMessageItem>>;
  markThreadAsRead(partnerId: string): Promise<ServiceResult<void>>;
  subscribeToIncomingMessages(
    currentUserId: string,
    onMessage: (message: ChatMessageItem) => void
  ): () => void;
}

export interface IGroupService {
  listGroups(): Promise<ServiceResult<StudyGroupItem[]>>;
  createGroup(payload: {
    name: string;
    description: string;
    region: SenegalRegionId;
    category: StudyGroupItem['category'];
    futureSchoolName?: string;
  }): Promise<ServiceResult<StudyGroupItem>>;
  toggleJoinGroup(groupId: string, currentlyMember: boolean): Promise<ServiceResult<void>>;
  listGroupMembers(groupId: string): Promise<ServiceResult<GroupMemberItem[]>>;
  listFutureSchools(): Promise<ServiceResult<FutureSchoolItem[]>>;
}

export interface ISafetyModerationService {
  blockUser(targetUserId: string, targetLabel?: string): Promise<ServiceResult<void>>;
  unblockRecord(recordId: string): Promise<ServiceResult<void>>;
  submitReport(payload: {
    targetId: string;
    targetLabel?: string;
    targetType: 'user' | 'post' | 'message' | 'group';
    reason: string;
    details?: string;
  }): Promise<ServiceResult<void>>;
  listMySafetyRecords(): Promise<ServiceResult<SafetyRecordItem[]>>;
  listNotifications(): Promise<NotificationItem[]>;
  listModerationQueue(): Promise<ModerationQueueItem[]>;
}

export interface IModerationService {
  getCurrentUserRole(userId?: string): Promise<ServiceResult<UserRole>>;
  getModerationStats(): Promise<ServiceResult<ModerationStats>>;
  listSchoolProposals(
    statusFilter?: SchoolProposalStatus | 'all'
  ): Promise<ServiceResult<SchoolProposalItem[]>>;
  reviewSchoolProposal(
    proposalId: string,
    status: 'approved' | 'rejected',
    moderatorNotes?: string
  ): Promise<ServiceResult<void>>;
  listSafetyReports(
    statusFilter?: SafetyReportStatus | 'all'
  ): Promise<ServiceResult<ModerationReportItem[]>>;
  reviewSafetyReport(
    reportId: string,
    status: 'reviewed' | 'resolved',
    moderatorNotes?: string
  ): Promise<ServiceResult<void>>;
  listStudentsForVerification(): Promise<ServiceResult<StudentVerificationItem[]>>;
  updateStudentVerificationStatus(
    studentId: string,
    status: SchoolVerificationStatus
  ): Promise<ServiceResult<void>>;
}


