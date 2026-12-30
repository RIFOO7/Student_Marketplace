import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { doc, getDoc, serverTimestamp, updateDoc } from 'firebase/firestore';
import { Ban, Camera, ExternalLink, EyeOff, Lock, LogOut, Plus, ShieldCheck, Trash2 } from 'lucide-react';
import { db } from '../lib/firebase';
import {
  SEU_DEPARTMENTS,
  SEU_SEMESTERS,
  formatShortDate,
  isValidUsernameHandle,
  normalizeUsername,
} from '../lib/constants';
import {
  blockUser,
  fetchBlockedUserIds,
  fetchNotifications,
  fetchReviewsForUser,
  markAllNotificationsRead,
  markNotificationRead,
  saveUserProfileWithIdentity,
  submitStudentVerification,
  unblockUser,
} from '../lib/firestore-api';
import { compressAvatarFile } from '../lib/profile-media';
import { getPresenceInfo } from '../lib/presence';
import { useAuth } from '../lib/auth';
import { usePreferences } from '../lib/preferences';
import type { AppNotification, PortfolioItem, ReviewItem, UserProfile } from '../types/domain';
import { NotificationList } from '../components/NotificationCenter';
import {
  Avatar,
  Button,
  Field,
  Input,
  Modal,
  RatingInline,
  Select,
  Textarea,
  Toast,
  VerifiedLabel,
} from '../components/ui';

export function ProfilePage() {
  const { userId } = useParams();
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const {
    firebaseUser,
    isGuest,
    profile: myProfile,
    privateInfo,
    isAdmin,
    openSignInModal,
    signInGoogle,
    logOutUser,
    refreshProfile,
  } = useAuth();
  const { theme, setTheme, language, setLanguage, t } = usePreferences();

  const isOwn = !userId || userId === firebaseUser?.uid;
  const [viewedProfile, setViewedProfile] = useState<UserProfile | null>(null);
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [loading, setLoading] = useState(true);

  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [hideRealName, setHideRealName] = useState(false);
  const [photoURL, setPhotoURL] = useState('');
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [department, setDepartment] = useState('');
  const [semester, setSemester] = useState('');
  const [bio, setBio] = useState('');
  const [skillsText, setSkillsText] = useState('');
  const [experience, setExperience] = useState('');
  const [phone, setPhone] = useState('');
  const [portfolioItems, setPortfolioItems] = useState<PortfolioItem[]>([]);
  const [newPortTitle, setNewPortTitle] = useState('');
  const [newPortUrl, setNewPortUrl] = useState('');
  const [newPortDesc, setNewPortDesc] = useState('');
  const [isBlocked, setIsBlocked] = useState(false);
  const [blockBusy, setBlockBusy] = useState(false);
  const [saving, setSaving] = useState(false);

  const [verifOpen, setVerifOpen] = useState(false);
  const [studentIdNo, setStudentIdNo] = useState('');
  const [verifNote, setVerifNote] = useState('');
  const [verifUrl, setVerifUrl] = useState('');
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' }>({ message: '', type: 'success' });

  useEffect(() => {
    let active = true;
    const load = async () => {
      const targetId = isOwn ? firebaseUser?.uid : userId;
      if (!targetId) {
        setLoading(false);
        return;
      }
      setLoading(true);
      try {
        const snap = await getDoc(doc(db, 'users', targetId));
        if (active && snap.exists()) {
          const data = snap.data() as UserProfile;
          setViewedProfile(data);
          if (isOwn) {
            const initialRealName =
              privateInfo?.fullName ||
              (data.hideRealName ? firebaseUser?.displayName || '' : data.displayName);
            setFullName(initialRealName);
            setUsername(data.username || '');
            setHideRealName(Boolean(data.hideRealName));
            setPhotoURL(data.photoURL || '');
            setDepartment(data.department);
            setSemester(data.semester);
            setBio(data.bio || '');
            setSkillsText((data.skills || []).join(', '));
            setExperience(data.experience || '');
            setPortfolioItems(data.portfolio || []);
            setPhone(privateInfo?.phone || '');
          }
        }
        const revList = await fetchReviewsForUser(targetId);
        if (active) setReviews(revList);
        if (isOwn && firebaseUser?.uid) {
          const notifs = await fetchNotifications(firebaseUser.uid);
          const nonMessage = notifs.filter((n) => n.type !== 'message');
          if (active) setNotifications(nonMessage);
          if (nonMessage.some((n) => !n.read)) {
            void markAllNotificationsRead(firebaseUser.uid);
          }
        } else if (!isOwn && firebaseUser?.uid && userId) {
          const blockedIds = await fetchBlockedUserIds(firebaseUser.uid);
          if (active) setIsBlocked(blockedIds.includes(userId));
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [isOwn, userId, firebaseUser?.uid, firebaseUser?.displayName, privateInfo?.fullName, privateInfo?.phone]);

  if (isOwn && !firebaseUser && !isGuest) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16 text-center space-y-4">
        <h1 className="text-2xl font-bold text-[#2F3E32] dark:text-white">Your Profile</h1>
        <p className="text-sm text-[#5E6B5F] dark:text-[#C0BDA8]">
          Sign in to manage your profile, department, skills, and notifications.
        </p>
        <Button onClick={() => void signInGoogle()}>Sign in with Google</Button>
      </div>
    );
  }

  if (isOwn && !firebaseUser && isGuest) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 md:py-10 space-y-6">
        <div className="bg-[#FCFBF4] dark:bg-[#273028] border border-[#D4C4A8] dark:border-[#4A564A] rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Avatar name="Guest Visitor" size="lg" />
            <div>
              <h1 className="text-xl font-bold text-[#2F3E32] dark:text-white">Guest Visitor</h1>
              <p className="text-sm text-[#5E6B5F] dark:text-[#C0BDA8]">
                Read-only preview · Sign in to build your profile, showcase skills, and earn reviews.
              </p>
            </div>
          </div>
          <Button size="sm" onClick={() => openSignInModal('/profile')}>
            Sign in
          </Button>
        </div>

        <div className="bg-[#FCFBF4] dark:bg-[#273028] border border-[#D4C4A8] dark:border-[#4A564A] rounded-xl p-6 space-y-4">
          <h2 className="text-base font-semibold text-[#2F3E32] dark:text-white">Appearance &amp; language</h2>
          <div className="flex flex-wrap items-center gap-4">
            <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#E6E2CE] dark:bg-[#273028]">
              {(['en', 'bn'] as const).map((lang) => (
                <button
                  key={lang}
                  type="button"
                  onClick={() => setLanguage(lang)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                    language === lang
                      ? 'bg-[#FCFBF4] dark:bg-[#5E7361] text-[#2F3E32] dark:text-white shadow-xs'
                      : 'text-[#5E6B5F] dark:text-[#C0BDA8]'
                  }`}
                >
                  {lang === 'en' ? 'English' : 'বাংলা'}
                </button>
              ))}
            </div>
            <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#E6E2CE] dark:bg-[#273028]">
              {(['light', 'dark', 'system'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setTheme(mode)}
                  className={`px-3 py-1.5 text-xs font-medium capitalize rounded-md cursor-pointer ${
                    theme === mode
                      ? 'bg-[#FCFBF4] dark:bg-[#5E7361] text-[#2F3E32] dark:text-white shadow-xs'
                      : 'text-[#5E6B5F] dark:text-[#C0BDA8]'
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  const shown = isOwn ? myProfile || viewedProfile : viewedProfile;

  const handlePhotoChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !firebaseUser) return;
    setUploadingPhoto(true);
    try {
      const compressed = await compressAvatarFile(file);
      await updateDoc(doc(db, 'users', firebaseUser.uid), {
        photoURL: compressed,
        updatedAt: serverTimestamp(),
      });
      setPhotoURL(compressed);
      setViewedProfile((prev) => (prev ? { ...prev, photoURL: compressed } : prev));
      await refreshProfile();
      setToast({ message: 'Profile photo updated.', type: 'success' });
    } catch (err) {
      let msg = err instanceof Error ? err.message : 'Failed to upload photo.';
      if (msg.startsWith('{')) {
        try {
          const parsed = JSON.parse(msg) as { error?: string };
          if (parsed.error) msg = parsed.error;
        } catch {
          // keep original message
        }
      }
      setToast({ message: msg, type: 'error' });
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleRemovePhoto = async () => {
    if (!firebaseUser) return;
    setUploadingPhoto(true);
    try {
      await updateDoc(doc(db, 'users', firebaseUser.uid), {
        photoURL: '',
        updatedAt: serverTimestamp(),
      });
      setPhotoURL('');
      setViewedProfile((prev) => (prev ? { ...prev, photoURL: '' } : prev));
      await refreshProfile();
      setToast({ message: 'Profile photo removed.', type: 'success' });
    } catch {
      setToast({ message: 'Could not remove photo.', type: 'error' });
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) return;
    setSaving(true);
    try {
      const skills = skillsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 20);
      const result = await saveUserProfileWithIdentity({
        uid: firebaseUser.uid,
        previousUsername: shown?.username || '',
        fullName,
        username,
        hideRealName,
        photoURL,
        department,
        semester,
        bio,
        skills,
        experience,
        phone,
      });
      setUsername(result.username);
      setHideRealName(result.hideRealName);
      setViewedProfile((prev) =>
        prev
          ? {
              ...prev,
              displayName: result.publicDisplayName,
              username: result.username,
              hideRealName: result.hideRealName,
              photoURL,
              department,
              semester,
              bio: bio.trim(),
              skills,
              experience: experience.trim(),
            }
          : prev,
      );
      await refreshProfile();
      setToast({ message: 'Profile updated successfully.', type: 'success' });
    } catch (err) {
      let msg = err instanceof Error ? err.message : 'Failed to update profile.';
      if (msg.startsWith('{')) {
        try {
          const parsed = JSON.parse(msg) as { error?: string };
          if (parsed.error) msg = parsed.error;
        } catch {
          // keep original message
        }
      }
      setToast({ message: msg, type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const handleLogOut = async () => {
    await logOutUser();
    navigate('/');
  };

  const isSafeHttpsUrl = (raw: string) => /^https?:\/\//i.test(raw.trim());

  const handleAddPortfolioItem = async () => {
    if (!firebaseUser) return;
    const title = newPortTitle.trim();
    const url = newPortUrl.trim();
    const description = newPortDesc.trim();
    if (!title || !isSafeHttpsUrl(url)) {
      setToast({ message: 'Enter a title and a valid http(s):// link.', type: 'error' });
      return;
    }
    if (portfolioItems.length >= 10) {
      setToast({ message: 'Maximum 10 portfolio items allowed.', type: 'error' });
      return;
    }
    const nextItem: PortfolioItem = {
      id: `p_${Date.now()}`,
      title: title.slice(0, 80),
      url: url.slice(0, 300),
      description: description.slice(0, 200),
    };
    const nextList = [...portfolioItems, nextItem];
    try {
      await updateDoc(doc(db, 'users', firebaseUser.uid), {
        portfolio: nextList,
        updatedAt: serverTimestamp(),
      });
      setPortfolioItems(nextList);
      setViewedProfile((prev) => (prev ? { ...prev, portfolio: nextList } : prev));
      setNewPortTitle('');
      setNewPortUrl('');
      setNewPortDesc('');
      await refreshProfile();
      setToast({ message: 'Portfolio item added.', type: 'success' });
    } catch {
      setToast({ message: 'Could not save portfolio item.', type: 'error' });
    }
  };

  const handleRemovePortfolioItem = async (itemId: string) => {
    if (!firebaseUser) return;
    const nextList = portfolioItems.filter((item) => item.id !== itemId);
    try {
      await updateDoc(doc(db, 'users', firebaseUser.uid), {
        portfolio: nextList,
        updatedAt: serverTimestamp(),
      });
      setPortfolioItems(nextList);
      setViewedProfile((prev) => (prev ? { ...prev, portfolio: nextList } : prev));
      await refreshProfile();
      setToast({ message: 'Portfolio item removed.', type: 'success' });
    } catch {
      setToast({ message: 'Could not remove portfolio item.', type: 'error' });
    }
  };

  const handleToggleBlock = async () => {
    if (!firebaseUser || !userId || !shown || isOwn) return;
    setBlockBusy(true);
    try {
      if (isBlocked) {
        await unblockUser(firebaseUser.uid, userId);
        setIsBlocked(false);
        setToast({ message: `${shown.displayName} unblocked.`, type: 'success' });
      } else {
        await blockUser(firebaseUser.uid, userId, shown.displayName);
        setIsBlocked(true);
        setToast({ message: `${shown.displayName} blocked.`, type: 'success' });
      }
    } catch {
      setToast({ message: 'Could not update block status.', type: 'error' });
    } finally {
      setBlockBusy(false);
    }
  };

  const handleSubmitVerification = async (e: FormEvent) => {
    e.preventDefault();
    if (!firebaseUser || !shown || !studentIdNo.trim()) return;
    setSaving(true);
    try {
      await submitStudentVerification({
        userId: firebaseUser.uid,
        userName: shown.displayName,
        department: shown.department,
        semester: shown.semester,
        studentIdNumber: studentIdNo.trim(),
        note: verifNote.trim(),
        documentUrl: verifUrl.trim(),
      });
      setVerifOpen(false);
      setStudentIdNo('');
      setVerifNote('');
      setVerifUrl('');
      setToast({ message: 'Student ID verification submitted for admin review.', type: 'success' });
    } catch {
      setToast({ message: 'Submission failed.', type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const handleMarkRead = (id: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
    void markNotificationRead(id);
  };

  const handleMarkAllRead = async () => {
    if (!firebaseUser) return;
    await markAllNotificationsRead(firebaseUser.uid);
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  if (loading || !shown) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-12 text-sm text-[#5E6B5F] dark:text-[#C0BDA8]">
        {loading ? 'Loading profile...' : 'Profile not found.'}
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 md:py-10 space-y-8">
      {/* Header Summary */}
      <div className="bg-[#FCFBF4] dark:bg-[#273028] border border-[#D4C4A8] dark:border-[#4A564A] rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <div className="relative shrink-0">
            <Avatar src={isOwn ? photoURL : shown.photoURL} name={shown.displayName} size="lg" />
            {(() => {
              const pInfo = getPresenceInfo(shown);
              if (!pInfo.label || isOwn) return null;
              return (
                <span
                  title={pInfo.label}
                  aria-label={pInfo.label}
                  className={`absolute bottom-0.5 right-0.5 w-3.5 h-3.5 rounded-full border-2 border-white dark:border-[#273028] ${
                    pInfo.isActive ? 'bg-[#D4C4A8]' : 'bg-[#D4C4A8]'
                  }`}
                />
              );
            })()}
            {isOwn && (
              <>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => void handlePhotoChange(e)}
                  className="hidden"
                  aria-label="Upload profile photo"
                />
                <button
                  type="button"
                  disabled={uploadingPhoto}
                  onClick={() => fileInputRef.current?.click()}
                  title="Upload profile photo"
                  aria-label="Upload profile photo"
                  className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-[#5E7361] hover:bg-[#2F3E32] dark:bg-[#778D7A] dark:text-[#1D261F] text-white border-2 border-white dark:border-[#273028] flex items-center justify-center cursor-pointer disabled:opacity-60"
                >
                  <Camera className="w-3.5 h-3.5" />
                </button>
              </>
            )}
          </div>
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-bold text-[#2F3E32] dark:text-white">{shown.displayName}</h1>
              {(shown.isUniversityVerified || shown.isIdVerified) && <VerifiedLabel />}
              {isOwn && shown.hideRealName && (
                <span className="inline-flex items-center gap-1 text-xs font-medium text-[#5E6B5F] dark:text-[#C0BDA8]">
                  <EyeOff className="w-3.5 h-3.5" />
                  <span>Real name hidden</span>
                </span>
              )}
            </div>
            {shown.username && !shown.displayName.startsWith('@') && (
              <div className="text-xs font-medium text-[#5E7361] dark:text-[#D4C4A8]">@{shown.username}</div>
            )}
            <div className="text-sm text-[#5E6B5F] dark:text-[#C0BDA8]">
              {shown.department} · {shown.semester}
            </div>
            {(() => {
              const pInfo = getPresenceInfo(shown);
              if (!pInfo.label) return null;
              return (
                <div className="inline-flex items-center gap-1.5 text-xs font-medium">
                  <span
                    className={`w-2 h-2 rounded-full shrink-0 ${
                      pInfo.isActive ? 'bg-[#D4C4A8]' : 'bg-[#D4C4A8]'
                    }`}
                  />
                  <span
                    className={
                      pInfo.isActive
                        ? 'text-[#5E7361] dark:text-[#D4C4A8]'
                        : 'text-[#5E6B5F] dark:text-[#C0BDA8]'
                    }
                  >
                    {pInfo.label}
                  </span>
                </div>
              );
            })()}
            <div className="flex flex-wrap items-center gap-3 text-xs text-[#5E6B5F] dark:text-[#C0BDA8] tabular-nums">
              <RatingInline avg={shown.ratingAvg} count={shown.ratingCount} />
              <span>·</span>
              <span>{shown.completedTasksCount} completed tasks</span>
              <span>·</span>
              <span>{shown.postedTasksCount} posted</span>
            </div>
          </div>
        </div>
        {isOwn ? (
          <div className="flex flex-wrap items-center gap-2">
            {!shown.isIdVerified && (
              <Button variant="secondary" size="sm" onClick={() => setVerifOpen(true)}>
                <ShieldCheck className="w-4 h-4" />
                <span>Verify Student ID</span>
              </Button>
            )}
            {isAdmin && (
              <Link to="/admin">
                <Button variant="secondary" size="sm">Open Admin Panel</Button>
              </Link>
            )}
            <Button variant="secondary" size="sm" onClick={() => void handleLogOut()}>
              <LogOut className="w-4 h-4" />
              <span>{t.signOut}</span>
            </Button>
          </div>
        ) : firebaseUser ? (
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant={isBlocked ? 'secondary' : 'danger'}
              size="sm"
              disabled={blockBusy}
              onClick={() => void handleToggleBlock()}
            >
              <Ban className="w-4 h-4" />
              <span>{isBlocked ? 'Unblock user' : 'Block user'}</span>
            </Button>
          </div>
        ) : null}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 space-y-6">
          {isOwn ? (
            <form
              onSubmit={handleSaveProfile}
              className="bg-[#FCFBF4] dark:bg-[#273028] border border-[#D4C4A8] dark:border-[#4A564A] rounded-xl p-6 space-y-4"
            >
              <h2 className="text-lg font-semibold text-[#2F3E32] dark:text-white">Edit profile</h2>

              {/* Profile Photo Upload */}
              <div className="flex flex-wrap items-center gap-4 pb-4 border-b border-[#D4C4A8] dark:border-[#4A564A]">
                <Avatar src={photoURL} name={fullName || shown.displayName} size="lg" />
                <div className="space-y-1.5">
                  <div className="text-sm font-medium text-[#2F3E32] dark:text-white">Profile photo</div>
                  <p className="text-xs text-[#5E6B5F] dark:text-[#C0BDA8]">JPG, PNG, or WebP. Automatically cropped &amp; resized.</p>
                  <div className="flex flex-wrap items-center gap-2 pt-0.5">
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      disabled={uploadingPhoto}
                      onClick={() => fileInputRef.current?.click()}
                    >
                      <Camera className="w-3.5 h-3.5" />
                      <span>{uploadingPhoto ? 'Uploading...' : 'Upload photo'}</span>
                    </Button>
                    {photoURL && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        disabled={uploadingPhoto}
                        onClick={() => void handleRemovePhoto()}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Remove</span>
                      </Button>
                    )}
                  </div>
                </div>
              </div>

              <Field
                label="Real name"
                hint={hideRealName ? 'Saved privately. Hidden from other users and guests.' : 'Shown publicly unless you hide it with a username below.'}
              >
                <Input
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  maxLength={100}
                  required
                />
              </Field>

              {(() => {
                const hasFixedUsername = Boolean(shown?.username && shown.username.trim());
                return (
                  <Field
                    label={hasFixedUsername ? 'Username (fixed)' : 'Username (optional)'}
                    hint={
                      hasFixedUsername
                        ? 'Your username is permanent and cannot be changed.'
                        : '3–30 characters (lowercase letters, numbers, underscores). Permanent once saved — cannot be changed later.'
                    }
                    error={
                      !hasFixedUsername && username.trim() && !isValidUsernameHandle(normalizeUsername(username))
                        ? 'Use at least 3 lowercase letters, numbers, or underscores.'
                        : undefined
                    }
                  >
                    <div className="relative">
                      <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-[#5E6B5F] dark:text-[#C0BDA8] select-none">@</span>
                      <Input
                        value={hasFixedUsername ? shown.username || '' : username}
                        onChange={(e) => {
                          if (!hasFixedUsername) {
                            setUsername(normalizeUsername(e.target.value));
                          }
                        }}
                        disabled={hasFixedUsername}
                        readOnly={hasFixedUsername}
                        placeholder="e.g., rahim_cse"
                        maxLength={30}
                        className={`pl-8 ${hasFixedUsername ? 'pr-9 bg-[#F4F1DE] dark:bg-[#273028] text-[#5E6B5F] dark:text-[#C0BDA8] cursor-not-allowed opacity-85' : ''}`}
                      />
                      {hasFixedUsername && (
                        <Lock
                          className="w-4 h-4 text-[#5E6B5F] dark:text-[#C0BDA8] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
                          aria-label="Username locked"
                        />
                      )}
                    </div>
                  </Field>
                );
              })()}

              <label className="flex items-start gap-3 rounded-lg border border-[#D4C4A8] dark:border-[#4A564A] bg-[#F4F1DE] dark:bg-[#273028] p-3.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={hideRealName}
                  onChange={(e) => setHideRealName(e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-[#5E7361] rounded"
                />
                <span className="space-y-0.5 text-sm">
                  <span className="block font-medium text-[#2F3E32] dark:text-white">
                    Hide my real name publicly
                  </span>
                  <span className="block text-xs text-[#5E6B5F] dark:text-[#C0BDA8]">
                    {hideRealName && username
                      ? `Publicly shown as @${username}. Your real name stays private.`
                      : 'Choose a username above to display @username instead of your real name across tasks, comments, and chats.'}
                  </span>
                </span>
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Field label="Primary focus">
                  <Select value={department} onChange={(e) => setDepartment(e.target.value)}>
                    {SEU_DEPARTMENTS.map((d) => (
                      <option key={d} value={d}>{d}</option>
                    ))}
                  </Select>
                </Field>
                <Field label="Background">
                  <Select value={semester} onChange={(e) => setSemester(e.target.value)}>
                    {SEU_SEMESTERS.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </Select>
                </Field>
              </div>
              <Field label="Private phone number" hint="Never displayed publicly. Only shared when you click Share Phone in chat.">
                <Input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="01XXXXXXXXX" maxLength={32} />
              </Field>
              <Field label="Skills (comma separated)">
                <Input value={skillsText} onChange={(e) => setSkillsText(e.target.value)} placeholder="Python, LaTeX, Figma, Circuit Analysis" />
              </Field>
              <Field label="Bio">
                <Textarea rows={3} value={bio} onChange={(e) => setBio(e.target.value)} maxLength={600} />
              </Field>
              <Field label="Experience">
                <Textarea rows={3} value={experience} onChange={(e) => setExperience(e.target.value)} maxLength={1000} />
              </Field>
              <div className="flex justify-end">
                <Button type="submit" disabled={saving}>
                  {saving ? 'Saving...' : 'Save profile'}
                </Button>
              </div>
            </form>
          ) : (
            <div className="bg-[#FCFBF4] dark:bg-[#273028] border border-[#D4C4A8] dark:border-[#4A564A] rounded-xl p-6 space-y-4">
              <h2 className="text-lg font-semibold text-[#2F3E32] dark:text-white">About</h2>
              <p className="text-sm text-[#5E6B5F] dark:text-[#C0BDA8] whitespace-pre-line">
                {shown.bio || 'No bio added yet.'}
              </p>
              {shown.skills && shown.skills.length > 0 && (
                <div className="pt-2 border-t border-[#D4C4A8] dark:border-[#4A564A]">
                  <div className="text-xs font-medium text-[#5E6B5F] dark:text-[#C0BDA8] mb-1">Skills</div>
                  <p className="text-sm text-[#2F3E32] dark:text-white">{shown.skills.join(' · ')}</p>
                </div>
              )}
              {shown.experience && (
                <div className="pt-2 border-t border-[#D4C4A8] dark:border-[#4A564A]">
                  <div className="text-xs font-medium text-[#5E6B5F] dark:text-[#C0BDA8] mb-1">Experience</div>
                  <p className="text-sm text-[#2F3E32] dark:text-white whitespace-pre-line">{shown.experience}</p>
                </div>
              )}
            </div>
          )}

          {/* Portfolio Cards */}
          <div className="bg-[#FCFBF4] dark:bg-[#273028] border border-[#D4C4A8] dark:border-[#4A564A] rounded-xl p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-lg font-semibold text-[#2F3E32] dark:text-white">
                Portfolio ({(isOwn ? portfolioItems : shown.portfolio || []).length}/10)
              </h2>
            </div>

            {(isOwn ? portfolioItems : shown.portfolio || []).length === 0 ? (
              <p className="text-sm text-[#5E6B5F] dark:text-[#C0BDA8]">
                {isOwn
                  ? 'Add links to your GitHub projects, Figma designs, photos, or completed work samples so seekers can see what you do.'
                  : 'No portfolio items added yet.'}
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {(isOwn ? portfolioItems : shown.portfolio || []).map((item) => (
                  <div
                    key={item.id}
                    className="rounded-lg border border-[#D4C4A8] dark:border-[#4A564A] bg-[#F4F1DE] dark:bg-[#273028] p-3.5 flex flex-col justify-between gap-2"
                  >
                    <div className="space-y-1">
                      <div className="flex items-start justify-between gap-2">
                        <a
                          href={isSafeHttpsUrl(item.url) ? item.url : '#'}
                          target="_blank"
                          rel="noreferrer"
                          className="text-sm font-semibold text-[#5E7361] dark:text-[#D4C4A8] hover:underline inline-flex items-center gap-1 min-w-0"
                        >
                          <span className="truncate">{item.title}</span>
                          <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                        </a>
                        {isOwn && (
                          <button
                            type="button"
                            onClick={() => void handleRemovePortfolioItem(item.id)}
                            aria-label={`Remove ${item.title}`}
                            className="text-[#5E7361] hover:text-red-600 dark:text-[#C0BDA8] dark:hover:text-red-400 cursor-pointer shrink-0"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                      {item.description && (
                        <p className="text-xs text-[#5E6B5F] dark:text-[#C0BDA8] line-clamp-2">
                          {item.description}
                        </p>
                      )}
                    </div>
                    <span className="text-[11px] text-[#5E6B5F] dark:text-[#C0BDA8] truncate">
                      {item.url}
                    </span>
                  </div>
                ))}
              </div>
            )}

            {isOwn && portfolioItems.length < 10 && (
              <div className="pt-4 border-t border-[#D4C4A8] dark:border-[#4A564A] space-y-3">
                <div className="text-xs font-semibold text-[#2F3E32] dark:text-white">
                  Add portfolio item
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <Input
                    value={newPortTitle}
                    onChange={(e) => setNewPortTitle(e.target.value)}
                    placeholder="Project title (e.g., Campus UI Kit)"
                    maxLength={80}
                  />
                  <Input
                    value={newPortUrl}
                    onChange={(e) => setNewPortUrl(e.target.value)}
                    placeholder="https://github.com/..."
                    maxLength={300}
                  />
                </div>
                <Input
                  value={newPortDesc}
                  onChange={(e) => setNewPortDesc(e.target.value)}
                  placeholder="Short description (optional)"
                  maxLength={200}
                />
                <div className="flex justify-end">
                  <Button type="button" variant="secondary" size="sm" onClick={() => void handleAddPortfolioItem()}>
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add item</span>
                  </Button>
                </div>
              </div>
            )}
          </div>

          {/* Reviews */}
          <div className="bg-[#FCFBF4] dark:bg-[#273028] border border-[#D4C4A8] dark:border-[#4A564A] rounded-xl p-6 space-y-4">
            <h2 className="text-lg font-semibold text-[#2F3E32] dark:text-white">
              Reviews ({reviews.length})
            </h2>
            {reviews.length === 0 ? (
              <p className="text-sm text-[#5E6B5F] dark:text-[#C0BDA8]">No reviews yet.</p>
            ) : (
              <div className="divide-y divide-[#D4C4A8] dark:divide-[#4A564A]">
                {reviews.map((rev) => (
                  <div key={rev.id} className="py-3.5 first:pt-0 last:pb-0 space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium text-[#2F3E32] dark:text-white">
                        {rev.reviewerName}
                      </span>
                      <RatingInline avg={rev.rating} />
                    </div>
                    <div className="text-xs text-[#5E6B5F] dark:text-[#C0BDA8]">
                      {rev.taskTitle} · {formatShortDate(rev.createdAt)}
                    </div>
                    {rev.comment && (
                      <p className="text-sm text-[#2F3E32]/90 dark:text-[#C0BDA8]/90 pt-1">{rev.comment}</p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right sidebar: Notifications & Preferences */}
        {isOwn && (
          <div className="lg:col-span-5 space-y-6">
            <div className="bg-[#FCFBF4] dark:bg-[#273028] border border-[#D4C4A8] dark:border-[#4A564A] rounded-xl overflow-hidden">
              <NotificationList
                notifications={notifications}
                onMarkRead={handleMarkRead}
                onMarkAllRead={() => void handleMarkAllRead()}
              />
            </div>

            <div className="bg-[#FCFBF4] dark:bg-[#273028] border border-[#D4C4A8] dark:border-[#4A564A] rounded-xl p-6 space-y-4">
              <h2 className="text-base font-semibold text-[#2F3E32] dark:text-white">Appearance & language</h2>
              <div className="flex items-center justify-between">
                <span className="text-sm text-[#5E6B5F] dark:text-[#C0BDA8]">Theme</span>
                <div className="inline-flex p-1 rounded-lg bg-[#E6E2CE] dark:bg-[#273028]">
                  {(['light', 'dark', 'system'] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setTheme(m)}
                      className={`px-2.5 py-1 text-xs font-medium capitalize rounded-md cursor-pointer ${
                        theme === m
                          ? 'bg-[#FCFBF4] dark:bg-[#5E7361] text-[#2F3E32] dark:text-white'
                          : 'text-[#5E6B5F] dark:text-[#C0BDA8]'
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-[#5E6B5F] dark:text-[#C0BDA8]">Language</span>
                <div className="inline-flex p-1 rounded-lg bg-[#E6E2CE] dark:bg-[#273028]">
                  <button
                    type="button"
                    onClick={() => setLanguage('en')}
                    className={`px-3 py-1 text-xs font-medium rounded-md cursor-pointer ${
                      language === 'en' ? 'bg-[#FCFBF4] dark:bg-[#5E7361] text-[#2F3E32] dark:text-white' : 'text-[#5E7361]'
                    }`}
                  >
                    English
                  </button>
                  <button
                    type="button"
                    onClick={() => setLanguage('bn')}
                    className={`px-3 py-1 text-xs font-medium rounded-md cursor-pointer ${
                      language === 'bn' ? 'bg-[#FCFBF4] dark:bg-[#5E7361] text-[#2F3E32] dark:text-white' : 'text-[#5E7361]'
                    }`}
                  >
                    বাংলা
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      <Modal open={verifOpen} title="Optional Identity Verification" onClose={() => setVerifOpen(false)}>
        <form onSubmit={handleSubmitVerification} className="space-y-4">
          <p className="text-xs text-[#5E6B5F] dark:text-[#C0BDA8]">
            Optional verification records are reviewed privately by authorized administrators.
          </p>
          <Field label="ID or student ID number">
            <Input value={studentIdNo} onChange={(e) => setStudentIdNo(e.target.value)} placeholder="e.g., ID number" required />
          </Field>
          <Field label="ID card link (optional)">
            <Input value={verifUrl} onChange={(e) => setVerifUrl(e.target.value)} placeholder="https://..." />
          </Field>
          <Field label="Note for reviewer (optional)">
            <Textarea rows={2} value={verifNote} onChange={(e) => setVerifNote(e.target.value)} />
          </Field>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setVerifOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={saving}>Submit verification</Button>
          </div>
        </form>
      </Modal>

      <Toast message={toast.message} type={toast.type} onClose={() => setToast({ message: '', type: 'success' })} />
    </div>
  );
}
