export type ThemeMode = 'light' | 'dark' | 'system';
export type Language = 'en' | 'bn';
export type AdminRole = 'super_admin' | 'moderator' | 'support_admin' | 'finance_admin';

export type TaskStatus =
  | 'draft'
  | 'open'
  | 'in_review'
  | 'assigned'
  | 'in_progress'
  | 'submitted'
  | 'completed'
  | 'expired'
  | 'cancelled'
  | 'disputed';

export type ApplicationStatus = 'pending' | 'accepted' | 'rejected' | 'withdrawn' | 'refunded';

export type TransactionType =
  | 'welcome'
  | 'post_fee'
  | 'apply_fee'
  | 'refund'
  | 'reward'
  | 'purchase'
  | 'admin_adjustment';

export type PaymentMethod = 'bkash' | 'nagad';
export type PaymentStatus = 'pending' | 'verified' | 'rejected';

export type ReportTargetType = 'task' | 'user' | 'message' | 'payment';
export type ReportStatus = 'pending' | 'investigating' | 'resolved' | 'rejected';

export type DisputeStatus =
  | 'open'
  | 'investigating'
  | 'resolved_worker'
  | 'resolved_customer'
  | 'dismissed';

export type VerificationStatus = 'pending' | 'approved' | 'rejected';

export interface PortfolioItem {
  id: string;
  title: string;
  url: string;
  description: string;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  username?: string;
  hideRealName?: boolean;
  photoURL: string;
  department: string;
  semester: string;
  bio: string;
  skills: string[];
  experience: string;
  portfolio: PortfolioItem[];
  completedTasksCount: number;
  postedTasksCount: number;
  ratingAvg: number;
  ratingCount: number;
  isUniversityVerified: boolean;
  isIdVerified: boolean;
  isSuspended: boolean;
  suspensionReason?: string;
  isOnline?: boolean;
  lastActiveAt?: unknown;
  onboardingCompleted: boolean;
  createdAt: unknown;
  updatedAt: unknown;
}

export interface UserPrivateInfo {
  uid: string;
  email: string;
  fullName?: string;
  phone: string;
  studentIdNumber: string;
  updatedAt: unknown;
}

export interface AdminRecord {
  uid: string;
  email: string;
  displayName: string;
  adminRole: AdminRole;
  permissions: string[];
  active: boolean;
  createdAt: unknown;
}

export interface Category {
  id: string;
  slug: string;
  nameEn: string;
  nameBn: string;
  description: string;
  icon: string;
  active: boolean;
  sortOrder: number;
  createdAt: unknown;
}

export interface CategorySuggestion {
  id: string;
  name: string;
  reason: string;
  suggestedBy: string;
  suggestedByName: string;
  status: 'pending' | 'approved' | 'rejected';
  adminNote: string;
  createdAt: unknown;
}

export interface TaskAttachment {
  name: string;
  type: 'image' | 'document';
  sizeLabel: string;
  url: string;
}

export interface TaskItem {
  id: string;
  title: string;
  description: string;
  categoryId: string;
  categoryName: string;
  department: string;
  budget: number;
  deadline: string; // YYYY-MM-DD
  location: string;
  attachments: TaskAttachment[];
  customerId: string;
  customerName: string;
  customerAvatar: string;
  customerRating: number;
  customerVerified: boolean;
  status: TaskStatus;
  assignedWorkerId: string;
  assignedWorkerName: string;
  applicantCount: number;
  postingFee: number;
  applicationFee: number;
  submissionNote: string;
  submissionUrl: string;
  submissionImage?: string;
  submittedAt?: unknown;
  completedAt?: unknown;
  createdAt: unknown;
  updatedAt: unknown;
}

export interface TaskComment {
  id: string;
  taskId: string;
  authorId: string;
  authorName: string;
  authorAvatar: string;
  content: string;
  createdAt: unknown;
}

export interface ApplicationItem {
  id: string;
  taskId: string;
  taskTitle: string;
  taskBudget: number;
  customerId: string;
  workerId: string;
  workerName: string;
  workerAvatar: string;
  workerDepartment: string;
  workerSemester: string;
  workerRating: number;
  workerCompletedTasks: number;
  workerVerified: boolean;
  message: string;
  applicationFee: number;
  status: ApplicationStatus;
  createdAt: unknown;
  updatedAt: unknown;
}

export interface SavedTask {
  id: string;
  userId: string;
  taskId: string;
  createdAt: unknown;
}

export interface Conversation {
  id: string;
  taskId: string;
  taskTitle: string;
  participantIds: string[];
  participantNames: Record<string, string>;
  customerId: string;
  workerId: string;
  lastMessage: string;
  lastMessageAt: unknown;
  lastSenderId?: string;
  lastReadAt?: Record<string, unknown>;
  lastDeliveredAt?: Record<string, unknown>;
  typingAt?: Record<string, unknown>;
  createdAt: unknown;
}

export interface MessageReplyRef {
  id: string;
  senderName: string;
  text: string;
}

export interface ChatAttachment {
  name: string;
  type: 'image' | 'file';
  mimeType: string;
  sizeLabel: string;
  url: string;
  fileId?: string;
  sizeBytes?: number;
  chunkCount?: number;
}

export interface VoiceNote {
  mimeType: string;
  durationSec: number;
  url: string;
}

export interface ChatMessage {
  id: string;
  conversationId: string;
  senderId: string;
  senderName: string;
  text: string;
  sharedPhone?: string;
  attachment?: ChatAttachment;
  voiceNote?: VoiceNote;
  replyTo?: MessageReplyRef;
  reactions?: Record<string, string>;
  createdAt: unknown;
}

export interface AppNotification {
  id: string;
  userId: string;
  type:
    | 'application'
    | 'accepted'
    | 'assigned'
    | 'deadline'
    | 'submitted'
    | 'approved'
    | 'message'
    | 'token_purchase'
    | 'token_refund'
    | 'admin_notice';
  title: string;
  body: string;
  link: string;
  read: boolean;
  createdAt: unknown;
}

export interface Wallet {
  userId: string;
  balance: number;
  totalEarned: number;
  totalSpent: number;
  welcomeGranted: boolean;
  updatedAt: unknown;
}

export interface TokenTransaction {
  id: string;
  userId: string;
  type: TransactionType;
  amount: number;
  balanceAfter: number;
  description: string;
  relatedTaskId: string;
  actorId: string;
  expiresAt?: string;
  createdAt: unknown;
}

export interface PaymentRecord {
  id: string;
  userId: string;
  userName: string;
  method: PaymentMethod;
  amountBdt: number;
  tokensRequested: number;
  trxId: string;
  senderPhone: string;
  status: PaymentStatus;
  adminNote: string;
  verifiedBy: string;
  createdAt: unknown;
  updatedAt: unknown;
}

export interface ReviewItem {
  id: string;
  taskId: string;
  taskTitle: string;
  reviewerId: string;
  reviewerName: string;
  revieweeId: string;
  role: 'customer' | 'worker';
  rating: number;
  comment: string;
  createdAt: unknown;
}

export interface ReportItem {
  id: string;
  reporterId: string;
  reporterName: string;
  targetType: ReportTargetType;
  targetId: string;
  targetLabel: string;
  reason: string;
  details: string;
  status: ReportStatus;
  resolutionNote: string;
  assignedAdminId: string;
  createdAt: unknown;
  updatedAt: unknown;
}

export interface DisputeItem {
  id: string;
  taskId: string;
  taskTitle: string;
  openedBy: string;
  openedByName: string;
  customerId: string;
  workerId: string;
  reason: string;
  evidenceNote: string;
  status: DisputeStatus;
  decisionNote: string;
  resolvedBy: string;
  createdAt: unknown;
  updatedAt: unknown;
}

export interface StudentVerification {
  id: string;
  userId: string;
  userName: string;
  department: string;
  semester: string;
  studentIdNumber: string;
  note: string;
  documentUrl: string;
  status: VerificationStatus;
  adminNote: string;
  reviewedBy: string;
  createdAt: unknown;
  updatedAt: unknown;
}

export interface AdminAuditLog {
  id: string;
  adminUid: string;
  adminEmail: string;
  action: string;
  targetType: string;
  targetId: string;
  reason: string;
  createdAt: unknown;
}

export interface PlatformSettings {
  minBudget: number;
  postingFeePercent: number;
  applicationFeePercent: number;
  welcomeTokens: number;
  completionRewardPercent: number;
  tokenExpiryDays: number;
  autoRefundUnselected: boolean;
  maintenanceMode: boolean;
  announcementText?: string;
  announcementActive?: boolean;
  updatedAt?: unknown;
}

export interface BlockedUser {
  blockedUid: string;
  blockedName: string;
  createdAt?: unknown;
}

export type DeliveryStatus =
  | 'preparing'
  | 'picked_up'
  | 'on_the_way'
  | 'arrived'
  | 'delivered';

export interface DeliveryTracking {
  taskId: string;
  taskTitle: string;
  customerId: string;
  customerName: string;
  workerId: string;
  workerName: string;
  status: DeliveryStatus;
  isSharing: boolean;
  lat: number;
  lng: number;
  accuracy?: number;
  dropoffLat?: number;
  dropoffLng?: number;
  dropoffLabel?: string;
  note?: string;
  updatedAt?: unknown;
}
