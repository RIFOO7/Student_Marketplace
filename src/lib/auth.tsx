import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  onSnapshot,
  serverTimestamp,
  writeBatch,
  collection,
  query,
  where,
  limit,
} from 'firebase/firestore';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from './firebase';
import {
  BOOTSTRAPPED_ADMIN_EMAIL,
  DEFAULT_SETTINGS,
  extractSeuStudentIdFromEmail,
  isSeuEmail,
  isUniversityEmail,
  isValidSeuStudentId,
  isValidUsernameHandle,
  normalizeStudentId,
  normalizeUsername,
} from './constants';
import { markConversationDelivered, updateUserPresence } from './firestore-api';
import type {
  AdminRecord,
  PlatformSettings,
  UserPrivateInfo,
  UserProfile,
  Wallet,
} from '../types/domain';

interface AuthContextValue {
  firebaseUser: User | null;
  profile: UserProfile | null;
  privateInfo: UserPrivateInfo | null;
  wallet: Wallet | null;
  adminRecord: AdminRecord | null;
  settings: PlatformSettings;
  isAdmin: boolean;
  authReady: boolean;
  profileLoaded: boolean;
  privateInfoLoaded: boolean;
  unreadNotifications: number;
  unreadMessages: number;
  unreadMessageConvIds: string[];
  isGuest: boolean;
  signInModalOpen: boolean;
  signInModalRedirect: string | null;
  openSignInModal: (redirectPath?: string) => void;
  closeSignInModal: () => void;
  enterGuestMode: () => void;
  exitGuestMode: () => void;
  signInGoogle: () => Promise<void>;
  signInWithProfile: (payload: {
    displayName: string;
    studentIdNumber: string;
    username: string;
    phone: string;
    department?: string;
    semester?: string;
  }) => Promise<{ status: 'completed' | 'existing' }>;
  completingSignup: boolean;
  logOutUser: () => Promise<void>;
  checkStudentIdAvailability: (rawId: string) => Promise<{
    available: boolean;
    ownedByMe: boolean;
    message?: string;
  }>;
  completeOnboarding: (payload: {
    displayName: string;
    studentIdNumber: string;
    username?: string;
    hideRealName?: boolean;
    department: string;
    semester: string;
    phone?: string;
    bio?: string;
  }) => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [privateInfo, setPrivateInfo] = useState<UserPrivateInfo | null>(null);
  const [wallet, setWallet] = useState<Wallet | null>(null);
  const [adminRecord, setAdminRecord] = useState<AdminRecord | null>(null);
  const [settings, setSettings] = useState<PlatformSettings>(DEFAULT_SETTINGS);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [unreadMessages, setUnreadMessages] = useState(0);
  const [unreadMessageConvIds, setUnreadMessageConvIds] = useState<string[]>([]);
  const [authReady, setAuthReady] = useState(false);
  const [profileLoaded, setProfileLoaded] = useState(false);
  const [privateInfoLoaded, setPrivateInfoLoaded] = useState(false);
  const [isGuest, setIsGuest] = useState<boolean>(() => {
    try {
      return window.sessionStorage.getItem('nirvor-guest') === '1';
    } catch {
      return false;
    }
  });
  const [signInModalOpen, setSignInModalOpen] = useState(false);
  const [signInModalRedirect, setSignInModalRedirect] = useState<string | null>(null);
  const [completingSignup, setCompletingSignup] = useState(false);
  const deliveredNotifKeysRef = useRef<Set<string>>(new Set());

  // Load platform settings once (public read)
  useEffect(() => {
    let active = true;
    const loadSettings = async () => {
      try {
        const snap = await getDoc(doc(db, 'platform_settings', 'global'));
        if (active && snap.exists()) {
          setSettings({ ...DEFAULT_SETTINGS, ...(snap.data() as Partial<PlatformSettings>) });
        }
      } catch {
        // Fallback silently to DEFAULT_SETTINGS if not yet initialized
      }
    };
    void loadSettings();
    return () => {
      active = false;
    };
  }, []);

  const loadUserRecords = useCallback(async (user: User) => {
    try {
      const [profSnap, privSnap, admSnap] = await Promise.all([
        getDoc(doc(db, 'users', user.uid)),
        getDoc(doc(db, 'users_private', user.uid))
          .then((s) => ({ ok: true as const, snap: s }))
          .catch(() => ({ ok: false as const, snap: null })),
        getDoc(doc(db, 'admins', user.uid)).catch(() => null),
      ]);

      setProfile(profSnap.exists() ? (profSnap.data() as UserProfile) : null);
      if (privSnap.ok) {
        setPrivateInfo(privSnap.snap.exists() ? (privSnap.snap.data() as UserPrivateInfo) : null);
        setPrivateInfoLoaded(true);
      } else {
        setPrivateInfo(null);
        setPrivateInfoLoaded(false);
      }
      if (admSnap && admSnap.exists() && admSnap.data().active) {
        setAdminRecord(admSnap.data() as AdminRecord);
      } else if (
        user.emailVerified &&
        (user.email || '').toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase()
      ) {
        setAdminRecord({
          uid: user.uid,
          email: user.email || BOOTSTRAPPED_ADMIN_EMAIL,
          displayName: user.displayName || 'Super Admin',
          adminRole: 'super_admin',
          permissions: ['*'],
          active: true,
          createdAt: new Date().toISOString(),
        });
      } else {
        setAdminRecord(null);
      }
      setProfileLoaded(true);
    } catch (error) {
      console.error('Failed to load user records:', error);
    }
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      if (user) {
        setProfileLoaded(false);
        setPrivateInfoLoaded(false);
        setFirebaseUser(user);
        await loadUserRecords(user);
      } else {
        setFirebaseUser(null);
        setProfile(null);
        setProfileLoaded(false);
        setPrivateInfoLoaded(false);
        setPrivateInfo(null);
        setWallet(null);
        setAdminRecord(null);
        setUnreadNotifications(0);
        setUnreadMessages(0);
        setUnreadMessageConvIds([]);
      }
      setAuthReady(true);
    });
    return unsub;
  }, [loadUserRecords]);

  // Live private wallet subscription
  useEffect(() => {
    if (!authReady || !firebaseUser?.uid) return;
    const uid = firebaseUser.uid;
    const unsub = onSnapshot(
      doc(db, 'wallets', uid),
      (snap) => {
        if (snap.exists()) {
          setWallet(snap.data() as Wallet);
        } else {
          setWallet(null);
        }
      },
      (err) => {
        console.warn('Wallet listener notice:', err.message);
      },
    );
    return unsub;
  }, [authReady, firebaseUser?.uid]);

  // Live unread notification count
  useEffect(() => {
    if (!authReady || !firebaseUser?.uid) return;
    const q = query(
      collection(db, 'notifications'),
      where('userId', '==', firebaseUser.uid),
      where('read', '==', false),
      limit(50),
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        let generalCount = 0;
        let msgCount = 0;
        const convIdSet = new Set<string>();
        for (const docSnap of snap.docs) {
          const data = docSnap.data() as { type?: string; link?: string };
          if (data.type === 'message') {
            msgCount += 1;
            const match = typeof data.link === 'string' ? data.link.match(/[?&]conv=([^&]+)/) : null;
            if (match?.[1]) {
              convIdSet.add(decodeURIComponent(match[1]));
            }
          } else {
            generalCount += 1;
          }
        }
        setUnreadNotifications(generalCount);
        setUnreadMessages(msgCount);
        const convIds = Array.from(convIdSet);
        setUnreadMessageConvIds(convIds);
        for (const docSnap of snap.docs) {
          const data = docSnap.data() as { type?: string; link?: string };
          if (data.type !== 'message') continue;
          const match = typeof data.link === 'string' ? data.link.match(/[?&]conv=([^&]+)/) : null;
          if (!match?.[1]) continue;
          const cid = decodeURIComponent(match[1]);
          const key = `${docSnap.id}:${cid}`;
          if (!deliveredNotifKeysRef.current.has(key)) {
            deliveredNotifKeysRef.current.add(key);
            void markConversationDelivered(cid, firebaseUser.uid);
          }
        }
      },
      (err) => console.warn('Notifications listener notice:', err.message),
    );
    return unsub;
  }, [authReady, firebaseUser?.uid]);

  // Lightweight user presence heartbeat (active now / last active)
  const hasProfile = Boolean(profile);
  useEffect(() => {
    if (!authReady || !profileLoaded || !firebaseUser?.uid || !hasProfile) return;
    const uid = firebaseUser.uid;
    let lastPingMs = 0;

    const pingOnline = (force = false) => {
      if (document.visibilityState !== 'visible' && !force) return;
      const now = Date.now();
      if (!force && now - lastPingMs < 60_000) return;
      lastPingMs = now;
      void updateUserPresence(uid, true);
    };

    pingOnline(true);
    const intervalId = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        pingOnline(false);
      }
    }, 120_000);

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        pingOnline(false);
      }
    };
    const handlePageHide = () => {
      void updateUserPresence(uid, false);
    };

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('pagehide', handlePageHide);
    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('pagehide', handlePageHide);
    };
  }, [authReady, profileLoaded, firebaseUser?.uid, hasProfile]);

  const openSignInModal = useCallback((redirectPath?: string) => {
    setSignInModalRedirect(redirectPath ?? null);
    setSignInModalOpen(true);
  }, []);

  const closeSignInModal = useCallback(() => {
    setSignInModalOpen(false);
  }, []);

  const enterGuestMode = useCallback(() => {
    setIsGuest(true);
    try {
      window.sessionStorage.setItem('nirvor-guest', '1');
    } catch {
      // ignore storage errors
    }
  }, []);

  const exitGuestMode = useCallback(() => {
    setIsGuest(false);
    try {
      window.sessionStorage.removeItem('nirvor-guest');
    } catch {
      // ignore storage errors
    }
  }, []);

  const signInGoogle = useCallback(async () => {
    await signInWithPopup(auth, googleProvider);
    setIsGuest(false);
    try {
      window.sessionStorage.removeItem('nirvor-guest');
    } catch {
      // ignore storage errors
    }
  }, []);

  const logOutUser = useCallback(async () => {
    setIsGuest(false);
    try {
      window.sessionStorage.removeItem('nirvor-guest');
    } catch {
      // ignore storage errors
    }
    if (firebaseUser?.uid && profile) {
      await updateUserPresence(firebaseUser.uid, false);
    }
    await signOut(auth);
  }, [firebaseUser?.uid, profile]);

  const refreshProfile = useCallback(async () => {
    if (firebaseUser) {
      await loadUserRecords(firebaseUser);
    }
  }, [firebaseUser, loadUserRecords]);

  const checkStudentIdAvailability = useCallback(
    async (rawId: string) => {
      if (!firebaseUser) {
        return { available: false, ownedByMe: false, message: 'Please sign in first.' };
      }
      const cleanId = normalizeStudentId(rawId);
      if (!isValidSeuStudentId(cleanId)) {
        return {
          available: false,
          ownedByMe: false,
          message: 'Student ID must start with 202 and be exactly 13 digits.',
        };
      }
      const emailDerivedId = extractSeuStudentIdFromEmail(firebaseUser.email);
      if (emailDerivedId && cleanId !== emailDerivedId) {
        return {
          available: false,
          ownedByMe: false,
          message: `Use the Student ID linked to your SEU email (${emailDerivedId}).`,
        };
      }
      const emailMatchesStudentId = Boolean(emailDerivedId && cleanId === emailDerivedId);
      try {
        const snap = await getDoc(doc(db, 'student_ids', cleanId));
        if (!snap.exists()) {
          return { available: true, ownedByMe: false };
        }
        const ownerUid = String(snap.data()?.uid || '');
        if (ownerUid === firebaseUser.uid) {
          return { available: true, ownedByMe: true };
        }
        return {
          available: false,
          ownedByMe: false,
          message: 'This Student ID is already registered to another account. One Student ID can only sign up once.',
        };
      } catch (err) {
        if (emailMatchesStudentId) {
          return { available: true, ownedByMe: false };
        }
        const code = (err as { code?: string })?.code || '';
        const msg = err instanceof Error ? err.message.toLowerCase() : '';
        if (code === 'permission-denied' || msg.includes('permission')) {
          return {
            available: false,
            ownedByMe: false,
            message: 'Student ID check was blocked by Firestore rules. Please publish the latest firestore.rules in your Firebase Console.',
          };
        }
        return {
          available: false,
          ownedByMe: false,
          message: 'Could not verify Student ID right now. Please try again.',
        };
      }
    },
    [firebaseUser],
  );

  const runOnboardingForUser = useCallback(
    async (
      targetUser: User,
      payload: {
        displayName: string;
        studentIdNumber: string;
        username?: string;
        hideRealName?: boolean;
        department: string;
        semester: string;
        phone?: string;
        bio?: string;
      },
    ) => {
      if (!targetUser.emailVerified) {
        throw new Error('Please verify your email address before activating your account.');
      }
      const uid = targetUser.uid;
      const email = (targetUser.email || '').trim().slice(0, 160);
      if (email.length < 3) {
        throw new Error('A valid email address is required to complete signup.');
      }

      const emailDerivedId = extractSeuStudentIdFromEmail(email);
      const cleanStudentId = normalizeStudentId(payload.studentIdNumber || emailDerivedId);
      if (!isValidSeuStudentId(cleanStudentId)) {
        throw new Error('Enter your valid 13-digit Southeast University Student ID (starts with 202).');
      }
      if (emailDerivedId && cleanStudentId !== emailDerivedId) {
        throw new Error(`Please use the Student ID matching your SEU email (${emailDerivedId}).`);
      }

      const safeFullName = payload.displayName.trim().slice(0, 100);
      const rawHandle = (payload.username || '').trim();
      const nextHandle = rawHandle ? normalizeUsername(rawHandle) : '';
      if (nextHandle && !isValidUsernameHandle(nextHandle)) {
        throw new Error('Username must be 3–30 characters using lowercase letters, numbers, or underscores.');
      }
      const hideRealName = Boolean(payload.hideRealName && nextHandle);
      if (payload.hideRealName && !nextHandle) {
        throw new Error('Choose a username if you want to hide your real name.');
      }
      const publicDisplayName = (hideRealName ? `@${nextHandle}` : safeFullName || `@${nextHandle}`).slice(0, 100);

      const emailMatchesStudentId = Boolean(emailDerivedId && cleanStudentId === emailDerivedId);
      const isUniEmail = targetUser.emailVerified && (emailMatchesStudentId || isSeuEmail(email) || isUniversityEmail(email));
      // Free Initial Launch: no welcome tokens granted or required
      const welcomeAmount = 0;
      const now = serverTimestamp();

      const safePhotoURL = (targetUser.photoURL || '').trim().slice(0, 500);
      const safeDepartment = (payload.department || 'General / Everyday Services').trim().slice(0, 120);
      const safeSemester = (payload.semester || 'New to Nirvor').trim().slice(0, 40);
      const safeBio = (payload.bio || '').trim().slice(0, 600);
      const safePhone = (payload.phone || '').trim().slice(0, 32);

      // Verify Student ID uniqueness before writing (if email matches the Student ID code,
      // the user is already verified as a Southeast University student even if student_ids rules aren't live yet)
      let studentIdExists = false;
      let skipStudentIdWrite = false;
      try {
        const studentIdSnap = await getDoc(doc(db, 'student_ids', cleanStudentId));
        studentIdExists = studentIdSnap.exists();
        const existingIdOwner = studentIdExists ? String(studentIdSnap.data()?.uid || '') : '';
        if (studentIdExists && existingIdOwner !== uid) {
          throw new Error('This Student ID is already registered to another account. One Student ID can only sign up once.');
        }
      } catch (err) {
        if (err instanceof Error && err.message.includes('already registered')) {
          throw err;
        }
        if (emailMatchesStudentId) {
          skipStudentIdWrite = true;
        } else {
          throw new Error('Could not verify Student ID. Please publish the latest firestore.rules in your Firebase Console.');
        }
      }

      if (nextHandle) {
        const resSnap = await getDoc(doc(db, 'usernames', nextHandle));
        if (resSnap.exists() && resSnap.data()?.uid !== uid) {
          throw new Error(`Username @${nextHandle} is already taken. Try another one.`);
        }
      }

      try {
        const [existingProfile, existingPrivate, existingWallet] = await Promise.all([
          getDoc(doc(db, 'users', uid)),
          getDoc(doc(db, 'users_private', uid)),
          getDoc(doc(db, 'wallets', uid)),
        ]);
        const prevHandle = existingProfile.exists()
          ? normalizeUsername(String(existingProfile.data()?.username || ''))
          : '';
        if (prevHandle && nextHandle && prevHandle !== nextHandle) {
          throw new Error('Your username is permanent and cannot be changed.');
        }
        const prevStudentIdRaw = existingPrivate.exists()
          ? normalizeStudentId(String(existingPrivate.data()?.studentIdNumber || ''))
          : '';
        const prevValidStudentId = isValidSeuStudentId(prevStudentIdRaw) ? prevStudentIdRaw : '';
        if (prevValidStudentId && cleanStudentId !== prevValidStudentId) {
          throw new Error('Your Student ID is permanently linked to this account and cannot be changed.');
        }
        const fixedStudentId = prevValidStudentId || cleanStudentId;

        const fixedHandle = prevHandle || nextHandle;
        const resolvedHideRealName = Boolean(payload.hideRealName && fixedHandle);
        const resolvedPublicName = (resolvedHideRealName ? `@${fixedHandle}` : safeFullName || (fixedHandle ? `@${fixedHandle}` : publicDisplayName)).slice(0, 100);

        const batch = writeBatch(db);

        if (!skipStudentIdWrite && !studentIdExists) {
          batch.set(doc(db, 'student_ids', fixedStudentId), {
            uid,
            updatedAt: now,
          });
        }

        if (fixedHandle && !prevHandle) {
          batch.set(doc(db, 'usernames', fixedHandle), {
            uid,
            updatedAt: now,
          });
        }

        if (existingProfile.exists()) {
          batch.update(doc(db, 'users', uid), {
            displayName: resolvedPublicName,
            username: fixedHandle,
            hideRealName: resolvedHideRealName,
            photoURL: safePhotoURL,
            department: safeDepartment,
            semester: safeSemester,
            bio: safeBio,
            onboardingCompleted: true,
            updatedAt: now,
          });
        } else {
          const newProfile: UserProfile = {
            uid,
            displayName: resolvedPublicName,
            username: fixedHandle,
            hideRealName: resolvedHideRealName,
            photoURL: safePhotoURL,
            department: safeDepartment,
            semester: safeSemester,
            bio: safeBio,
            skills: [],
            experience: '',
            portfolio: [],
            completedTasksCount: 0,
            postedTasksCount: 0,
            ratingAvg: 0,
            ratingCount: 0,
            isUniversityVerified: Boolean(targetUser.emailVerified && isUniEmail),
            isIdVerified: false,
            isSuspended: false,
            onboardingCompleted: true,
            createdAt: now,
            updatedAt: now,
          };
          batch.set(doc(db, 'users', uid), newProfile);
        }

        if (existingPrivate.exists()) {
          batch.update(doc(db, 'users_private', uid), {
            email,
            fullName: safeFullName,
            phone: safePhone,
            studentIdNumber: fixedStudentId,
            updatedAt: now,
          });
        } else {
          batch.set(doc(db, 'users_private', uid), {
            uid,
            email,
            fullName: safeFullName,
            phone: safePhone,
            studentIdNumber: fixedStudentId,
            updatedAt: now,
          });
        }

        // Preserve empty wallet doc for backwards compatibility with existing Firestore rules & future monetization
        if (!existingWallet.exists()) {
          batch.set(doc(db, 'wallets', uid), {
            userId: uid,
            balance: welcomeAmount,
            totalEarned: 0,
            totalSpent: 0,
            welcomeGranted: false,
            updatedAt: now,
          });
          const notifRef = doc(collection(db, 'notifications'));
          batch.set(notifRef, {
            userId: uid,
            type: 'admin_notice',
            title: 'Welcome to Nirvor',
            body: 'Your account is ready. Post a task as a Seeker, or browse and apply to open tasks as a Solver — completely free.',
            link: '/explore',
            read: false,
            createdAt: now,
          });
        }

        await batch.commit();
        await loadUserRecords(targetUser);
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `users/${uid}`);
      }
    },
    [settings, loadUserRecords],
  );

  const completeOnboarding = useCallback(
    async (payload: {
      displayName: string;
      studentIdNumber: string;
      username?: string;
      hideRealName?: boolean;
      department: string;
      semester: string;
      phone?: string;
      bio?: string;
    }) => {
      if (!firebaseUser) throw new Error('Must be signed in');
      await runOnboardingForUser(firebaseUser, payload);
    },
    [firebaseUser, runOnboardingForUser],
  );

  const signInWithProfile = useCallback(
    async (payload: {
      displayName: string;
      studentIdNumber: string;
      username: string;
      phone: string;
      department?: string;
      semester?: string;
    }): Promise<{ status: 'completed' | 'existing' }> => {
      setCompletingSignup(true);
      try {
        const signedInUser = auth.currentUser ?? (await signInWithPopup(auth, googleProvider)).user;
        setIsGuest(false);
        try {
          window.sessionStorage.removeItem('nirvor-guest');
        } catch {
          // ignore storage errors
        }

        // If this Google account already finished onboarding with a valid SEU Student ID,
        // keep their existing profile untouched and never ask again.
        const [profSnap, privSnap] = await Promise.all([
          getDoc(doc(db, 'users', signedInUser.uid)).catch(() => null),
          getDoc(doc(db, 'users_private', signedInUser.uid)).catch(() => null),
        ]);
        const existingDone = Boolean(profSnap && profSnap.exists() && profSnap.data()?.onboardingCompleted);
        const existingStudentId =
          privSnap && privSnap.exists() ? String(privSnap.data()?.studentIdNumber || '') : '';
        if (existingDone && isValidSeuStudentId(existingStudentId)) {
          await loadUserRecords(signedInUser);
          return { status: 'existing' };
        }

        await runOnboardingForUser(signedInUser, {
          displayName: payload.displayName,
          studentIdNumber: payload.studentIdNumber,
          username: payload.username,
          hideRealName: false,
          department: payload.department || 'General / Everyday Services',
          semester: payload.semester || 'New to Nirvor',
          phone: payload.phone,
          bio: '',
        });
        return { status: 'completed' };
      } finally {
        setCompletingSignup(false);
      }
    },
    [loadUserRecords, runOnboardingForUser],
  );


  const isAdmin = Boolean(
    adminRecord?.active ||
      (firebaseUser?.emailVerified &&
        (firebaseUser.email || '').toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase()),
  );

  return (
    <AuthContext.Provider
      value={{
        firebaseUser,
        profile,
        privateInfo,
        wallet,
        adminRecord,
        settings,
        isAdmin,
        authReady,
        profileLoaded,
        privateInfoLoaded,
        unreadNotifications,
        unreadMessages,
        unreadMessageConvIds,
        isGuest: isGuest && !firebaseUser,
        signInModalOpen,
        signInModalRedirect,
        openSignInModal,
        closeSignInModal,
        enterGuestMode,
        exitGuestMode,
        signInGoogle,
        signInWithProfile,
        completingSignup,
        logOutUser,
        checkStudentIdAvailability,
        completeOnboarding,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
