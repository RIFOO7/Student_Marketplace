import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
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
  isUniversityEmail,
  isUsernameAuthEmail,
  isValidUsernameHandle,
  normalizeUsername,
  usernameToAuthEmail,
} from './constants';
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
  unreadNotifications: number;
  isGuest: boolean;
  signInModalOpen: boolean;
  signInModalRedirect: string | null;
  openSignInModal: (redirectPath?: string) => void;
  closeSignInModal: () => void;
  enterGuestMode: () => void;
  exitGuestMode: () => void;
  signInGoogle: () => Promise<void>;
  signInWithUsername: (username: string, password: string) => Promise<void>;
  signUpWithUsername: (payload: {
    username: string;
    password: string;
    fullName: string;
    hideRealName?: boolean;
    department: string;
    semester: string;
    phone?: string;
    bio?: string;
  }) => Promise<void>;
  logOutUser: () => Promise<void>;
  completeOnboarding: (payload: {
    displayName: string;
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
  const [authReady, setAuthReady] = useState(false);
  const [isGuest, setIsGuest] = useState<boolean>(() => {
    try {
      return window.sessionStorage.getItem('nirvor-guest') === '1';
    } catch {
      return false;
    }
  });
  const [signInModalOpen, setSignInModalOpen] = useState(false);
  const [signInModalRedirect, setSignInModalRedirect] = useState<string | null>(null);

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
        getDoc(doc(db, 'users_private', user.uid)),
        getDoc(doc(db, 'admins', user.uid)).catch(() => null),
      ]);

      setProfile(profSnap.exists() ? (profSnap.data() as UserProfile) : null);
      setPrivateInfo(privSnap.exists() ? (privSnap.data() as UserPrivateInfo) : null);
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
    } catch (error) {
      console.error('Failed to load user records:', error);
    }
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (user) {
        await loadUserRecords(user);
      } else {
        setProfile(null);
        setPrivateInfo(null);
        setWallet(null);
        setAdminRecord(null);
        setUnreadNotifications(0);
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
      (snap) => setUnreadNotifications(snap.size),
      (err) => console.warn('Notifications listener notice:', err.message),
    );
    return unsub;
  }, [authReady, firebaseUser?.uid]);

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
    await signOut(auth);
  }, []);

  const refreshProfile = useCallback(async () => {
    if (firebaseUser) {
      await loadUserRecords(firebaseUser);
    }
  }, [firebaseUser, loadUserRecords]);

  const runOnboardingForUser = useCallback(
    async (
      targetUser: User,
      payload: {
        displayName: string;
        username?: string;
        hideRealName?: boolean;
        department: string;
        semester: string;
        phone?: string;
        bio?: string;
      },
    ) => {
      const isPasswordAccount =
        isUsernameAuthEmail(targetUser.email) ||
        targetUser.providerData.some((p) => p.providerId === 'password');
      if (!isPasswordAccount && !targetUser.emailVerified) {
        throw new Error('Please verify your email address before activating your account.');
      }
      const uid = targetUser.uid;
      const email = (targetUser.email || '').trim().slice(0, 160);
      if (email.length < 3) {
        throw new Error('A valid email address is required to complete signup.');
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

      const isUniEmail = !isPasswordAccount && targetUser.emailVerified && isUniversityEmail(email);
      // Cap welcome tokens at 5 to match Firestore security rules even if platform_settings is higher.
      const maxUniWelcome = Math.min(5, Math.max(0, Number(settings.welcomeTokens ?? 5)));
      const welcomeAmount = isUniEmail ? maxUniWelcome : 0;
      const now = serverTimestamp();
      const expiryDate = new Date();
      expiryDate.setDate(expiryDate.getDate() + (settings.tokenExpiryDays || 365));

      const safePhotoURL = (targetUser.photoURL || '').trim().slice(0, 500);
      const safeDepartment = payload.department.trim().slice(0, 120);
      const safeSemester = payload.semester.trim().slice(0, 40);
      const safeBio = (payload.bio || '').trim().slice(0, 600);
      const safePhone = (payload.phone || '').trim().slice(0, 32);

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
        const batch = writeBatch(db);

        if (nextHandle) {
          const prevHandle = existingProfile.exists()
            ? normalizeUsername(String(existingProfile.data()?.username || ''))
            : '';
          if (prevHandle && prevHandle !== nextHandle) {
            batch.delete(doc(db, 'usernames', prevHandle));
          }
          if (prevHandle !== nextHandle) {
            batch.set(doc(db, 'usernames', nextHandle), {
              uid,
              updatedAt: now,
            });
          }
        }

        if (existingProfile.exists()) {
          batch.update(doc(db, 'users', uid), {
            displayName: publicDisplayName,
            username: nextHandle,
            hideRealName,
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
            displayName: publicDisplayName,
            username: nextHandle,
            hideRealName,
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
            updatedAt: now,
          });
        } else {
          batch.set(doc(db, 'users_private', uid), {
            uid,
            email,
            fullName: safeFullName,
            phone: safePhone,
            studentIdNumber: '',
            updatedAt: now,
          });
        }

        if (!existingWallet.exists()) {
          batch.set(doc(db, 'wallets', uid), {
            userId: uid,
            balance: welcomeAmount,
            totalEarned: welcomeAmount,
            totalSpent: 0,
            welcomeGranted: welcomeAmount > 0,
            updatedAt: now,
          });
          if (welcomeAmount > 0) {
            const txRef = doc(collection(db, 'token_transactions'));
            batch.set(txRef, {
              userId: uid,
              type: 'welcome',
              amount: welcomeAmount,
              balanceAfter: welcomeAmount,
              description: `Welcome reward (${welcomeAmount} free tokens for university email)`,
              relatedTaskId: '',
              actorId: uid,
              expiresAt: expiryDate.toISOString(),
              createdAt: now,
            });
          }
          const notifRef = doc(collection(db, 'notifications'));
          batch.set(notifRef, {
            userId: uid,
            type: 'admin_notice',
            title: 'Welcome to NIRVOR',
            body:
              welcomeAmount > 0
                ? `You received ${welcomeAmount} free welcome tokens (1 token = ৳1) for your university email.`
                : 'Your account is active. Complete tasks for free or top up tokens via bKash/Nagad to post tasks.',
            link: '/wallet',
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

  const signInWithUsername = useCallback(async (username: string, password: string) => {
    const handle = normalizeUsername(username);
    if (!isValidUsernameHandle(handle)) {
      throw new Error('Username must be 3–30 characters using lowercase letters, numbers, or underscores.');
    }
    if (!password) {
      throw new Error('Please enter your password.');
    }
    await signInWithEmailAndPassword(auth, usernameToAuthEmail(handle), password);
    setIsGuest(false);
    try {
      window.sessionStorage.removeItem('nirvor-guest');
    } catch {
      // ignore storage errors
    }
  }, []);

  const signUpWithUsername = useCallback(
    async (payload: {
      username: string;
      password: string;
      fullName: string;
      hideRealName?: boolean;
      department: string;
      semester: string;
      phone?: string;
      bio?: string;
    }) => {
      const handle = normalizeUsername(payload.username);
      if (!isValidUsernameHandle(handle)) {
        throw new Error('Username must be 3–30 characters using lowercase letters, numbers, or underscores.');
      }
      if (payload.password.length < 6) {
        throw new Error('Password must be at least 6 characters.');
      }
      const hideRealName = Boolean(payload.hideRealName);
      const displayName = payload.fullName.trim() || (hideRealName ? `@${handle}` : handle);
      const resSnap = await getDoc(doc(db, 'usernames', handle));
      if (resSnap.exists()) {
        throw new Error(`Username @${handle} is already taken. Try logging in or pick another one.`);
      }
      const cred = await createUserWithEmailAndPassword(auth, usernameToAuthEmail(handle), payload.password);
      setIsGuest(false);
      try {
        window.sessionStorage.removeItem('nirvor-guest');
      } catch {
        // ignore storage errors
      }
      await runOnboardingForUser(cred.user, {
        displayName,
        username: handle,
        hideRealName,
        department: payload.department,
        semester: payload.semester,
        phone: payload.phone,
        bio: payload.bio,
      });
    },
    [runOnboardingForUser],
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
        unreadNotifications,
        isGuest: isGuest && !firebaseUser,
        signInModalOpen,
        signInModalRedirect,
        openSignInModal,
        closeSignInModal,
        enterGuestMode,
        exitGuestMode,
        signInGoogle,
        signInWithUsername,
        signUpWithUsername,
        logOutUser,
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
