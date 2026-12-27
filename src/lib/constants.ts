import type { PlatformSettings } from '../types/domain';
import heroCampusImg from '../assets/images/hero_campus_students_1798109855675.jpg';

export const MEDIA_ASSETS = {
  heroCampus: heroCampusImg,
} as const;

export const BOOTSTRAPPED_ADMIN_EMAIL = '2025100000266@seu.edu.bd';
export const SEU_EMAIL_DOMAIN = '@seu.edu.bd';

export function isUniversityEmail(email?: string | null): boolean {
  if (!email) return false;
  return /@([a-z0-9-]+\.)*(edu|ac)(\.[a-z]{2,})?$/i.test(email.trim());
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

export const SERVICE_LOCATIONS = [
  'Remote / Online',
  'Dhaka — Gulshan / Banani',
  'Dhaka — Dhanmondi / Lalmatia',
  'Dhaka — Uttara',
  'Dhaka — Mirpur',
  'Dhaka — Tejgaon / Mohakhali',
  'Dhaka — Farmgate / Panthapath',
  'Dhaka — Badda / Rampura',
  'Dhaka — Motijheel / Old Dhaka',
  'Outside Dhaka / Nationwide',
  'Flexible / To be discussed',
] as const;

export const CAMPUS_LOCATIONS = SERVICE_LOCATIONS;

export const HERO_SEARCH_SUGGESTIONS = [
  'Graphic Design',
  'Home Repair',
  'Tutoring',
  'Delivery',
  'Video Editing',
] as const;

export const DEFAULT_CATEGORIES = [
  {
    id: 'digital-creative',
    slug: 'digital-creative',
    nameEn: 'Digital & Creative',
    nameBn: 'ডিজিটাল ও ক্রিয়েটিভ',
    description: 'Design, video, web & content',
    icon: 'PenTool',
    active: true,
    sortOrder: 1,
  },
  {
    id: 'education-learning',
    slug: 'education-learning',
    nameEn: 'Education & Learning',
    nameBn: 'শিক্ষা ও টিউটরিং',
    description: 'Tutoring, coaching & study help',
    icon: 'GraduationCap',
    active: true,
    sortOrder: 2,
  },
  {
    id: 'delivery-errands',
    slug: 'delivery-errands',
    nameEn: 'Delivery & Errands',
    nameBn: 'ডেলিভারি ও কেনাকাটা',
    description: 'Pickups, parcels & everyday runs',
    icon: 'Package',
    active: true,
    sortOrder: 3,
  },
  {
    id: 'home-repair',
    slug: 'home-repair',
    nameEn: 'Home & Repair',
    nameBn: 'বাসা ও মেরামত',
    description: 'Assembly, maintenance & fixes',
    icon: 'Wrench',
    active: true,
    sortOrder: 4,
  },
  {
    id: 'events-photography',
    slug: 'events-photography',
    nameEn: 'Events & Photography',
    nameBn: 'ইভেন্ট ও ফটোগ্রাফি',
    description: 'Shoots, coverage & event setup',
    icon: 'Camera',
    active: true,
    sortOrder: 5,
  },
  {
    id: 'business-support',
    slug: 'business-support',
    nameEn: 'Business Support',
    nameBn: 'ব্যবসায়িক সহায়তা',
    description: 'Data entry, spreadsheets & admin',
    icon: 'Briefcase',
    active: true,
    sortOrder: 6,
  },
  {
    id: 'personal-assistance',
    slug: 'personal-assistance',
    nameEn: 'Personal Assistance',
    nameBn: 'ব্যক্তিগত সহায়তা',
    description: 'Scheduling, research & daily tasks',
    icon: 'HandHelping',
    active: true,
    sortOrder: 7,
  },
  {
    id: 'other-services',
    slug: 'other-services',
    nameEn: 'Other Services',
    nameBn: 'অন্যান্য সেবা',
    description: 'Custom needs & flexible work',
    icon: 'Layers',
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
