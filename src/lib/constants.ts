import type { PlatformSettings } from '../types/domain';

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

export const USERNAME_AUTH_DOMAIN = 'users.nirvor.app';

export function usernameToAuthEmail(handle: string): string {
  return `${normalizeUsername(handle)}@${USERNAME_AUTH_DOMAIN}`;
}

export function isUsernameAuthEmail(email?: string | null): boolean {
  if (!email) return false;
  return email.trim().toLowerCase().endsWith(`@${USERNAME_AUTH_DOMAIN}`);
}

export const MEDIA_ASSETS = {
  hero: '/src/assets/images/hero_campus_students_1798109855675.jpg',
} as const;

export const SEU_DEPARTMENTS = [
  'Computer Science & Engineering (CSE)',
  'Electrical & Electronic Engineering (EEE)',
  'Civil Engineering (CE)',
  'Textile Engineering',
  'Architecture',
  'Pharmacy',
  'Business Administration (BBA)',
  'Economics',
  'Law (LLB)',
  'English',
  'Bangla',
  'Islamic Studies',
] as const;

export const SEU_SEMESTERS = [
  '1st Semester',
  '2nd Semester',
  '3rd Semester',
  '4th Semester',
  '5th Semester',
  '6th Semester',
  '7th Semester',
  '8th Semester',
  '9th Semester',
  '10th Semester',
  '11th Semester',
  '12th Semester',
  'Masters / Graduate',
] as const;

export const CAMPUS_LOCATIONS = [
  'SEU Permanent Campus (Tejgaon)',
  'Library Building',
  'Main Academic Building',
  'Cafeteria & Lounge',
  'Tejgaon Link Road',
  'Banani / Gulshan',
  'Mohakhali',
  'Farmgate / Panthapath',
  'Remote / Online',
] as const;

export const DEFAULT_CATEGORIES = [
  {
    id: 'academic',
    slug: 'academic',
    nameEn: 'Academic',
    nameBn: 'একাডেমিক',
    description: 'Assignments & lab reports',
    icon: 'BookOpen',
    active: true,
    sortOrder: 1,
  },
  {
    id: 'presentation',
    slug: 'presentation',
    nameEn: 'Presentation',
    nameBn: 'প্রেজেন্টেশন',
    description: 'Slides, decks & PowerPoint',
    icon: 'Presentation',
    active: true,
    sortOrder: 2,
  },
  {
    id: 'programming',
    slug: 'programming',
    nameEn: 'Programming',
    nameBn: 'প্রোগ্রামিং',
    description: 'Code, web & debugging',
    icon: 'Code2',
    active: true,
    sortOrder: 3,
  },
  {
    id: 'design',
    slug: 'design',
    nameEn: 'Design',
    nameBn: 'ডিজাইন',
    description: 'Posters, logos & UI',
    icon: 'PenTool',
    active: true,
    sortOrder: 4,
  },
  {
    id: 'writing',
    slug: 'writing',
    nameEn: 'Writing & Typing',
    nameBn: 'লেখা ও টাইপিং',
    description: 'Reports, notes & Word',
    icon: 'FileText',
    active: true,
    sortOrder: 5,
  },
  {
    id: 'video',
    slug: 'video',
    nameEn: 'Video & Photo',
    nameBn: 'ভিডিও ও ফটো',
    description: 'Editing, reels & shoots',
    icon: 'Video',
    active: true,
    sortOrder: 6,
  },
  {
    id: 'data',
    slug: 'data',
    nameEn: 'Data & Excel',
    nameBn: 'ডেটা ও এক্সেল',
    description: 'Sheets, charts & analysis',
    icon: 'BarChart3',
    active: true,
    sortOrder: 7,
  },
  {
    id: 'tutoring',
    slug: 'tutoring',
    nameEn: 'Tutoring',
    nameBn: 'টিউটরিং',
    description: 'Exam prep & mentoring',
    icon: 'GraduationCap',
    active: true,
    sortOrder: 8,
  },
  {
    id: 'delivery',
    slug: 'delivery',
    nameEn: 'Delivery',
    nameBn: 'ডেলিভারি',
    description: 'Parcels & campus pickup',
    icon: 'Package',
    active: true,
    sortOrder: 9,
  },
  {
    id: 'shopping',
    slug: 'shopping',
    nameEn: 'Shopping',
    nameBn: 'শপিং ও বাজার',
    description: 'Books & daily errands',
    icon: 'ShoppingBag',
    active: true,
    sortOrder: 10,
  },
  {
    id: 'other',
    slug: 'other',
    nameEn: 'Other',
    nameBn: 'অন্যান্য',
    description: 'Events, setup & more',
    icon: 'Layers',
    active: true,
    sortOrder: 11,
  },
] as const;

export const DEFAULT_SETTINGS: PlatformSettings = {
  minBudget: 30,
  postingFeePercent: 10,
  applicationFeePercent: 0,
  welcomeTokens: 5,
  completionRewardPercent: 15,
  tokenExpiryDays: 365,
  autoRefundUnselected: false,
  maintenanceMode: false,
  announcementText: '',
  announcementActive: false,
};

export function calculateFee(budget: number, percent = 10): number {
  if (!Number.isFinite(budget) || budget <= 0 || !Number.isFinite(percent) || percent <= 0) return 0;
  return Math.max(1, Math.round((budget * percent) / 100));
}

export function calculateCompletionReward(budget: number, percent = 15): number {
  if (!Number.isFinite(budget) || budget <= 0) return 0;
  return Math.max(2, Math.round((budget * percent) / 100));
}

export function formatBDT(amount: number): string {
  return `৳${Number(amount || 0).toLocaleString('en-BD')}`;
}

export const STATUS_LABELS: Record<string, { en: string; bn: string }> = {
  draft: { en: 'Draft', bn: 'খসড়া' },
  open: { en: 'Open', bn: 'উন্মুক্ত' },
  in_review: { en: 'In Review', bn: 'পর্যালোচনায়' },
  assigned: { en: 'Assigned', bn: 'নির্ধারিত' },
  in_progress: { en: 'In Progress', bn: 'চলমান' },
  submitted: { en: 'Submitted', bn: 'জমা দেওয়া হয়েছে' },
  completed: { en: 'Completed', bn: 'সম্পন্ন' },
  expired: { en: 'Expired', bn: 'মেয়াদোত্তীর্ণ' },
  cancelled: { en: 'Cancelled', bn: 'বাতিল' },
  disputed: { en: 'Disputed', bn: 'বিরোধপূর্ণ' },
  pending: { en: 'Pending', bn: 'অপেক্ষমাণ' },
  accepted: { en: 'Accepted', bn: 'গৃহীত' },
  rejected: { en: 'Rejected', bn: 'প্রত্যাখ্যাত' },
  withdrawn: { en: 'Withdrawn', bn: 'প্রত্যাহারকৃত' },
  refunded: { en: 'Refunded', bn: 'ফেরতকৃত' },
  verified: { en: 'Verified', bn: 'যাচাইকৃত' },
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
