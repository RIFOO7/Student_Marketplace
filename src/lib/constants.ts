import type { PlatformSettings } from '../types/domain';
import heroCampusImg from '../assets/images/hero_campus_students_1798109855675.jpg';

export const MEDIA_ASSETS = {
  heroCampus: heroCampusImg,
} as const;

export const BOOTSTRAPPED_ADMIN_EMAIL = '2025100000266@seu.edu.bd';
export const SEU_EMAIL_DOMAIN = '@seu.edu.bd';
export const SEU_STUDENT_ID_REGEX = /^202\d{10}$/;

export function isUniversityEmail(email?: string | null): boolean {
  if (!email) return false;
  return /@([a-z0-9-]+\.)*(edu|ac)(\.[a-z]{2,})?$/i.test(email.trim());
}

export function isSeuEmail(email?: string | null): boolean {
  if (!email) return false;
  return /@seu\.edu\.bd$/i.test(email.trim());
}

export function normalizeStudentId(raw: string): string {
  return raw.replace(/\D/g, '').slice(0, 13);
}

export function isValidSeuStudentId(raw?: string | null): boolean {
  if (!raw) return false;
  return SEU_STUDENT_ID_REGEX.test(raw.trim());
}

export function extractSeuStudentIdFromEmail(email?: string | null): string {
  if (!email) return '';
  const trimmed = email.trim().toLowerCase();
  if (!trimmed.endsWith(SEU_EMAIL_DOMAIN)) return '';
  const localPart = trimmed.slice(0, -SEU_EMAIL_DOMAIN.length);
  return SEU_STUDENT_ID_REGEX.test(localPart) ? localPart : '';
}

export const USERNAME_REGEX = /^[a-z0-9_]{3,30}$/;
export const PHOTO_DATA_URL_MAX_LENGTH = 24000;

export function normalizeUsername(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/^@+/, '')
    .replace(/[^a-z0-9_]/g, '')
    .slice(0, 30);
}

export function isValidUsernameHandle(raw: string): boolean {
  return USERNAME_REGEX.test(raw);
}

/**
 * Primary areas of work / background shown on profiles & used for Firestore compatibility
 * (stored in the existing `department` field so no existing records or rules break).
 */
export const USER_FIELDS = [
  'General / Everyday Services',
  'Design & Creative',
  'Software & Technology',
  'Education & Tutoring',
  'Home Services & Repair',
  'Delivery & Logistics',
  'Photography & Events',
  'Business & Admin Support',
  'Writing & Translation',
  'Student / Academic',
  'Health & Personal Assistance',
  'Other',
] as const;

// Backwards-compatible alias for any existing references
export const SEU_DEPARTMENTS = USER_FIELDS;

export const EXPERIENCE_LEVELS = [
  'New to Nirvor',
  'Student / Part-time',
  'Skilled Worker',
  'Freelancer',
  'Experienced Professional',
  'Small Business / Team',
] as const;

// Backwards-compatible alias for any existing references
export const SEU_SEMESTERS = EXPERIENCE_LEVELS;

// Southeast University Permanent Campus (251/A & 252, Tejgaon Industrial Area, Dhaka-1208)
export const SEU_CAMPUS_CENTER = { lat: 23.7692, lng: 90.405 } as const;
export const SEU_CAMPUS_RADIUS_METERS = 350;

export function isInsideSeuCampus(lat: number, lng: number): boolean {
  const R = 6371000;
  const dLat = ((lat - SEU_CAMPUS_CENTER.lat) * Math.PI) / 180;
  const dLng = ((lng - SEU_CAMPUS_CENTER.lng) * Math.PI) / 180;
  const lat1 = (SEU_CAMPUS_CENTER.lat * Math.PI) / 180;
  const lat2 = (lat * Math.PI) / 180;
  const h =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return 2 * R * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h)) <= SEU_CAMPUS_RADIUS_METERS;
}

export function isDeliveryCategoryId(categoryId?: string | null): boolean {
  if (!categoryId) return false;
  return ['parcel-delivery', 'grocery-errands', 'delivery-errands'].includes(categoryId);
}

export const DELIVERY_CAMPUS_LOCATIONS = [
  'SEU Campus — Main Gate',
  'SEU Campus — Academic Building',
  'SEU Campus — Library',
  'SEU Campus — Canteen / Cafeteria',
  'SEU Campus — Computer / Science Lab',
  'SEU Campus — Multipurpose Hall / Auditorium',
  'SEU Campus — Admin / Registrar Office',
  'SEU Campus — Courtyard / Ground',
  'SEU Campus — Parking / Exit Gate',
] as const;

export const SERVICE_LOCATIONS = [
  ...DELIVERY_CAMPUS_LOCATIONS,
  'Remote / Online',
] as const;

export const CAMPUS_LOCATIONS = DELIVERY_CAMPUS_LOCATIONS;

export const HERO_SEARCH_SUGGESTIONS = [
  'Slide Making',
  'Lab Report',
  'Topic Tutoring',
  'Parcel Delivery',
  'Tech Help',
  'Grocery Errands',
] as const;

export const LEGACY_DEFAULT_CATEGORY_IDS = new Set([
  'digital-creative',
  'education-learning',
  'delivery-errands',
  'home-repair',
  'events-photography',
  'personal-assistance',
  'other-services',
]);

export const DEFAULT_CATEGORIES = [
  {
    id: 'presentation-slides',
    slug: 'presentation-slides',
    nameEn: 'Professional Presentation Slide Making',
    nameBn: 'প্রফেশনাল প্রেজেন্টেশন স্লাইড',
    description: 'Clean slides for pitches, seminars & classes',
    icon: 'Presentation',
    active: true,
    sortOrder: 1,
  },
  {
    id: 'assignment-lab-report',
    slug: 'assignment-lab-report',
    nameEn: 'Assignment & Lab Report Help',
    nameBn: 'অ্যাসাইনমেন্ট ও ল্যাব রিপোর্ট',
    description: 'Formatting, diagrams, calculations & report help',
    icon: 'FileText',
    active: true,
    sortOrder: 2,
  },
  {
    id: 'topic-tutoring',
    slug: 'topic-tutoring',
    nameEn: 'Tutoring for Specific Topic',
    nameBn: 'নির্দিষ্ট টপিক টিউটরিং',
    description: '1-on-1 help for a chapter, problem or exam topic',
    icon: 'GraduationCap',
    active: true,
    sortOrder: 3,
  },
  {
    id: 'parcel-delivery',
    slug: 'parcel-delivery',
    nameEn: 'Parcel Delivery',
    nameBn: 'পার্সেল ডেলিভারি',
    description: 'Fast pickups, documents & package drop-offs',
    icon: 'Package',
    active: true,
    sortOrder: 4,
  },
  {
    id: 'tech-help',
    slug: 'tech-help',
    nameEn: 'Tech Help',
    nameBn: 'টেক সহায়তা',
    description: 'Laptop setup, software fixes, coding & device support',
    icon: 'Laptop',
    active: true,
    sortOrder: 5,
  },
  {
    id: 'event-help',
    slug: 'event-help',
    nameEn: 'Event Help',
    nameBn: 'ইভেন্ট সহায়তা',
    description: 'Setup, photography, coordination & on-site support',
    icon: 'CalendarDays',
    active: true,
    sortOrder: 6,
  },
  {
    id: 'grocery-errands',
    slug: 'grocery-errands',
    nameEn: 'Grocery & Errands',
    nameBn: 'বাজার ও দৈনন্দিন কেনাকাটা',
    description: 'Daily shopping, pharmacy runs & quick errands',
    icon: 'ShoppingBag',
    active: true,
    sortOrder: 7,
  },
  {
    id: 'business-support',
    slug: 'business-support',
    nameEn: 'Business Support',
    nameBn: 'ব্যবসায়িক সহায়তা',
    description: 'Data entry, spreadsheets, emails & admin help',
    icon: 'Briefcase',
    active: true,
    sortOrder: 8,
  },
] as const;

/** Free Initial Launch: all platform fees and token grants are set to 0 */
export const DEFAULT_SETTINGS: PlatformSettings = {
  minBudget: 30,
  postingFeePercent: 0,
  applicationFeePercent: 0,
  welcomeTokens: 0,
  completionRewardPercent: 0,
  tokenExpiryDays: 365,
  autoRefundUnselected: false,
  maintenanceMode: false,
  announcementText: '',
  announcementActive: false,
};

export function calculateFee(_budget: number, percent = 0): number {
  if (!Number.isFinite(_budget) || _budget <= 0 || !Number.isFinite(percent) || percent <= 0) return 0;
  return Math.max(1, Math.round((_budget * percent) / 100));
}

export function calculateCompletionReward(_budget: number, percent = 0): number {
  if (!Number.isFinite(_budget) || _budget <= 0 || !Number.isFinite(percent) || percent <= 0) return 0;
  return Math.max(1, Math.round((_budget * percent) / 100));
}

export function formatBDT(amount: number): string {
  return `৳${Number(amount || 0).toLocaleString('en-BD')}`;
}

export const STATUS_LABELS: Record<string, { en: string; bn: string }> = {
  draft: { en: 'Draft', bn: 'খসড়া' },
  open: { en: 'Open', bn: 'উন্মুক্ত' },
  in_review: { en: 'In Review', bn: 'পর্যালোচনায়' },
  assigned: { en: 'Assigned', bn: 'নির্ধারিত' },
  in_progress: { en: 'In Progress', bn: 'চলমান' },
  submitted: { en: 'Submitted', bn: 'জমা দেওয়া হয়েছে' },
  completed: { en: 'Completed', bn: 'সম্পন্ন' },
  expired: { en: 'Expired', bn: 'মেয়াদোত্তীর্ণ' },
  cancelled: { en: 'Cancelled', bn: 'বাতিল' },
  disputed: { en: 'Disputed', bn: 'বিরোধপূর্ণ' },
  pending: { en: 'Pending', bn: 'অপেক্ষমাণ' },
  accepted: { en: 'Accepted', bn: 'গৃহীত' },
  rejected: { en: 'Rejected', bn: 'প্রত্যাখ্যাত' },
  withdrawn: { en: 'Withdrawn', bn: 'প্রত্যাহারকৃত' },
  refunded: { en: 'Closed', bn: 'বন্ধ' },
  verified: { en: 'Active', bn: 'সক্রিয়' },
  investigating: { en: 'Investigating', bn: 'তদন্তাধীন' },
  resolved: { en: 'Resolved', bn: 'সমাধানকৃত' },
  approved: { en: 'Approved', bn: 'অনুমোদিত' },
};

export function formatShortDate(value: unknown): string {
  if (!value) return 'Just now';
  try {
    if (typeof value === 'string') {
      const d = new Date(value);
      if (isNaN(d.getTime())) return value;
      return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
    }
    if (typeof value === 'object' && value !== null && 'toDate' in value && typeof (value as { toDate: () => Date }).toDate === 'function') {
      const d = (value as { toDate: () => Date }).toDate();
      return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
    }
    if (typeof value === 'object' && value !== null && 'seconds' in value && typeof (value as { seconds: number }).seconds === 'number') {
      const d = new Date((value as { seconds: number }).seconds * 1000);
      return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
    }
  } catch {
    return '—';
  }
  return '—';
}
