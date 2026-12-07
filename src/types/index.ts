export type AppRoute =
  | 'public-home'
  | 'register'
  | 'login'
  | 'forgot-password'
  | 'profile-setup'
  | 'feed'
  | 'discover'
  | 'profile'
  | 'friends'
  | 'friend-requests'
  | 'messages'
  | 'message-requests'
  | 'groups'
  | 'future-school'
  | 'notifications'
  | 'settings'
  | 'admin';

export type SenegalRegionId =
  | 'dakar'
  | 'thies'
  | 'diourbel'
  | 'saint-louis'
  | 'louga'
  | 'matam'
  | 'tambacounda'
  | 'kedougou'
  | 'kolda'
  | 'sedhiou'
  | 'ziguinchor'
  | 'kaolack'
  | 'fatick'
  | 'kaffrine';

export interface SenegalRegion {
  id: SenegalRegionId;
  name: string;
  cities: string[];
}

export type SchoolLevel =
  | '6ème'
  | '5ème'
  | '4ème'
  | '3ème'
  | 'Seconde'
  | 'Première'
  | 'Terminale';

export type SchoolVerificationStatus = 'declared' | 'pending_review' | 'verified';

export interface School {
  id: string;
  name: string;
  type: 'Collège' | 'Lycée' | 'Collège & Lycée';
  regionId: SenegalRegionId;
  city: string;
  isOfficialCatalog: boolean;
}

export interface ProposedSchool {
  name: string;
  type: 'Collège' | 'Lycée' | 'Collège & Lycée';
  regionId: SenegalRegionId;
  city: string;
}

export interface UserProfile {
  id: string;
  firstName: string;
  lastName: string;
  handle: string;
  birthDate?: string;
  consentAcknowledged?: boolean;
  avatarUrl?: string;
  regionId: SenegalRegionId;
  city: string;
  declaredSchoolName: string;
  schoolVerificationStatus: SchoolVerificationStatus;
  level: SchoolLevel;
  className: string;
  bio: string;
  interests: string[];
  friendsCount: number;
  isMinor: boolean;
  privacyDefaults: {
    profileVisibility: 'school_and_friends' | 'friends_only' | 'all_students';
    isPrivateProfile: boolean;
    showContactInfo: boolean;
    allowMessageRequestsFromNonFriends: boolean;
    hidePhoneAndEmail: boolean;
  };
}

export interface AuthSessionUser {
  id: string;
  email?: string;
  phone?: string;
  firstName?: string;
  lastName?: string;
  avatarUrl?: string;
  birthDate?: string;
  consentAcknowledged?: boolean;
}

export interface SafetyRecordItem {
  id: string;
  reportedUserId: string;
  reportedTargetLabel?: string;
  actionType: 'block' | 'report';
  reason: string;
  details?: string;
  createdAt: string;
}


export interface AuthRegistrationPayload {
  firstName: string;
  lastName: string;
  birthDate: string;
  contactMethod: 'phone' | 'email';
  phone?: string;
  email?: string;
  password: string;
  acceptedTerms: boolean;
  minorConsentConfirmed: boolean;
}

export interface AuthLoginPayload {
  identifier: string;
  password: string;
  rememberMe: boolean;
}

export interface FeedPost {
  id: string;
  authorId: string;
  authorName: string;
  authorAvatar?: string;
  authorSchool: string;
  authorVerification: SchoolVerificationStatus;
  authorClass: string;
  region?: string;
  createdAtLabel: string;
  content: string;
  imageUrl?: string;
  likesCount: number;
  commentsCount: number;
  isLiked?: boolean;
  isOwnPost?: boolean;
}

export interface StudentCardItem {
  id: string;
  fullName: string;
  handle: string;
  avatarUrl?: string;
  regionId: SenegalRegionId;
  regionName: string;
  city: string;
  declaredSchoolName: string;
  verificationStatus: SchoolVerificationStatus;
  level: SchoolLevel;
  className: string;
  interests: string[];
  mutualFriendsCount: number;
  requestSent?: boolean;
  friendshipId?: string;
  friendshipStatus?: 'none' | 'pending_outgoing' | 'pending_incoming' | 'accepted';
}

export interface FriendRequestItem {
  id: string;
  student: StudentCardItem;
  receivedAtLabel: string;
  direction: 'incoming' | 'outgoing';
}

export interface ConversationPreview {
  id: string;
  participantId: string;
  participantName: string;
  participantAvatar?: string;
  participantSchool: string;
  lastMessage: string;
  timeLabel: string;
  unreadCount: number;
  isRequest: boolean;
}

export interface ChatMessageItem {
  id: string;
  senderId: string;
  recipientId: string;
  body: string;
  isMessageRequest: boolean;
  createdAt: string;
  readAt?: string;
}

export interface StudyGroupItem {
  id: string;
  name: string;
  category: 'Classe' | 'Sport' | 'Révision' | 'Orientation';
  region?: string;
  futureSchoolName?: string;
  createdBy?: string;
  membersCount: number;
  imageUrl?: string;
  description: string;
  isMember: boolean;
}

export interface GroupMemberItem {
  userId: string;
  fullName: string;
  avatarUrl?: string;
  declaredSchoolName: string;
  role: 'member' | 'admin';
}

export interface FutureSchoolItem {
  id: string;
  name: string;
  regionName: string;
  city: string;
  interestedCount: number;
  description: string;
  joined: boolean;
}

export interface NotificationItem {
  id: string;
  type: 'friend_request' | 'message_request' | 'group' | 'safety';
  title: string;
  description: string;
  timeLabel: string;
  unread: boolean;
}

export interface ModerationQueueItem {
  id: string;
  kind: 'proposed_school' | 'user_report';
  subject: string;
  regionName: string;
  submittedAtLabel: string;
  status: 'En attente' | 'Vérifié';
}

export type UserRole = 'student' | 'moderator' | 'admin';

export type SchoolProposalStatus = 'pending' | 'approved' | 'rejected';

export type SafetyReportStatus = 'open' | 'reviewed' | 'resolved';

export interface SchoolProposalItem {
  id: string;
  proposedBy: string;
  schoolName: string;
  regionId: SenegalRegionId;
  regionName: string;
  city: string;
  schoolType: 'Collège' | 'Lycée' | 'Collège & Lycée';
  status: SchoolProposalStatus;
  moderatorNotes?: string;
  reviewedBy?: string;
  reviewedAt?: string;
  createdAt: string;
}

export interface ModerationReportItem {
  id: string;
  reporterId: string;
  reportedUserId: string;
  reportedTargetLabel?: string;
  actionType: 'block' | 'report';
  reason: string;
  details?: string;
  status: SafetyReportStatus;
  moderatorNotes?: string;
  reviewedBy?: string;
  reviewedAt?: string;
  createdAt: string;
}

export interface StudentVerificationItem {
  id: string;
  fullName: string;
  declaredSchoolName: string;
  regionName: string;
  city: string;
  className: string;
  verificationStatus: SchoolVerificationStatus;
}

export interface ModerationStats {
  pendingProposals: number;
  approvedProposals: number;
  openReports: number;
  resolvedReports: number;
  verifiedStudentsCount: number;
  declaredStudentsCount: number;
}

