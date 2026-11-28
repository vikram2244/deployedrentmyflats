import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  reload,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut as firebaseSignOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc, Timestamp } from 'firebase/firestore';
import { auth, BOOTSTRAP_ADMIN_EMAIL, db, googleProvider } from '../firebase/config';
import { handleFirestoreError, OperationType } from '../firebase/errors';
import { subscribeSavedListingIds, toggleSavedListing as toggleSavedInDb } from '../firebase/firestore';
import type { UserProfile, UserRole } from '../types';

interface PendingProfileDraft {
  displayName: string;
  phone: string;
  role: 'buyer' | 'user' | 'owner';
}

interface AuthContextValue {
  user: User | null;
  profile: UserProfile | null;
  loading: boolean;
  isAdmin: boolean;
  isStaffOrAdmin: boolean;
  isOwnerOrAdmin: boolean;
  savedIds: Set<string>;
  signInWithGoogle: (preferredRole?: 'buyer' | 'user' | 'owner') => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  registerWithEmail: (input: {
    displayName: string;
    email: string;
    password: string;
    phone: string;
    role: 'buyer' | 'user' | 'owner';
  }) => Promise<void>;
  requestPasswordReset: (email: string) => Promise<void>;
  resendVerificationEmail: () => Promise<void>;
  refreshAuthUser: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  toggleSaveFlat: (listingId: string) => Promise<boolean>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);
const PENDING_PROFILE_KEY = 'vtb-pending-profile';

function mapTimestamp(val: unknown): string {
  if (val instanceof Timestamp) return val.toDate().toISOString();
  if (typeof val === 'string') return val;
  return new Date().toISOString();
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isStaff, setIsStaff] = useState(false);
  const [loading, setLoading] = useState(true);
  const [savedIds, setSavedIds] = useState<Set<string>>(new Set());

  const syncUserProfile = useCallback(
    async (firebaseUser: User, preferredRole?: 'buyer' | 'user' | 'owner'): Promise<void> => {
      const uid = firebaseUser.uid;
      const isBootstrapAdmin =
        Boolean(firebaseUser.emailVerified) &&
        firebaseUser.email?.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL.toLowerCase();

      let hasAdminAllowlistDoc = false;
      let hasStaffAllowlistDoc = false;
      try {
        const [adminSnap, staffSnap] = await Promise.all([
          getDoc(doc(db, 'admins', uid)),
          getDoc(doc(db, 'staff', uid)),
        ]);
        hasAdminAllowlistDoc = adminSnap.exists();
        hasStaffAllowlistDoc = staffSnap.exists();
      } catch {
        hasAdminAllowlistDoc = false;
        hasStaffAllowlistDoc = false;
      }

      const verifiedAdmin =
        Boolean(firebaseUser.emailVerified) && (isBootstrapAdmin || hasAdminAllowlistDoc);
      const verifiedStaff = Boolean(firebaseUser.emailVerified) && hasStaffAllowlistDoc;
      setIsAdmin(verifiedAdmin);
      setIsStaff(verifiedStaff);

      const userPath = `users/${uid}`;
      const userRef = doc(db, 'users', uid);
      let existingSnap;
      try {
        existingSnap = await getDoc(userRef);
      } catch (error) {
        handleFirestoreError(error, OperationType.GET, userPath);
      }

      if (existingSnap.exists()) {
        const data = existingSnap.data();
        const role: UserRole = verifiedAdmin
          ? 'admin'
          : verifiedStaff
            ? 'staff'
            : ((data.role as UserRole) || 'buyer');
        setProfile({
          uid,
          displayName: String(data.displayName || firebaseUser.displayName || 'Member'),
          email: String(data.email || firebaseUser.email || ''),
          phone: String(data.phone || ''),
          photoURL: String(data.photoURL || firebaseUser.photoURL || ''),
          role,
          contactPublic: Boolean(data.contactPublic),
          createdAt: mapTimestamp(data.createdAt),
          updatedAt: mapTimestamp(data.updatedAt),
        });
        return;
      }

      let pendingDraft: PendingProfileDraft | null = null;
      try {
        const raw = window.localStorage.getItem(PENDING_PROFILE_KEY);
        if (raw) pendingDraft = JSON.parse(raw) as PendingProfileDraft;
      } catch {
        pendingDraft = null;
      }

      const resolvedRole: UserRole = verifiedAdmin
        ? 'admin'
        : verifiedStaff
          ? 'staff'
          : preferredRole || pendingDraft?.role || 'buyer';
      const displayName = (
        pendingDraft?.displayName ||
        firebaseUser.displayName ||
        firebaseUser.email?.split('@')[0] ||
        'Member'
      )
        .trim()
        .slice(0, 100);
      const phone = (pendingDraft?.phone || '').trim().slice(0, 30);

      if (firebaseUser.emailVerified) {
        try {
          await setDoc(userRef, {
            uid,
            displayName,
            email: (firebaseUser.email || '').slice(0, 200),
            phone,
            photoURL: (firebaseUser.photoURL || '').slice(0, 500),
            role: resolvedRole,
            contactPublic: false,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          window.localStorage.removeItem(PENDING_PROFILE_KEY);
        } catch (error) {
          handleFirestoreError(error, OperationType.CREATE, userPath);
        }
      }

      setProfile({
        uid,
        displayName,
        email: firebaseUser.email || '',
        phone,
        photoURL: firebaseUser.photoURL || '',
        role: resolvedRole,
        contactPublic: false,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
    },
    []
  );

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (!firebaseUser) {
        setProfile(null);
        setIsAdmin(false);
        setIsStaff(false);
        setSavedIds(new Set());
        setLoading(false);
        return;
      }
      try {
        await syncUserProfile(firebaseUser);
      } catch (err) {
        console.error('Profile sync error:', err);
      } finally {
        setLoading(false);
      }
    });
    return () => unsubscribe();
  }, [syncUserProfile]);

  useEffect(() => {
    if (!user || !user.emailVerified) {
      setSavedIds(new Set());
      return;
    }
    const unsubscribe = subscribeSavedListingIds(user.uid, (ids) => {
      setSavedIds(ids);
    });
    return () => unsubscribe();
  }, [user]);

  const signInWithGoogle = async (preferredRole?: 'buyer' | 'user' | 'owner') => {
    if (preferredRole) {
      window.localStorage.setItem(
        PENDING_PROFILE_KEY,
        JSON.stringify({ displayName: '', phone: '', role: preferredRole })
      );
    }
    const result = await signInWithPopup(auth, googleProvider);
    await syncUserProfile(result.user, preferredRole);
  };

  const signInWithEmail = async (email: string, password: string) => {
    const result = await signInWithEmailAndPassword(auth, email.trim(), password);
    await syncUserProfile(result.user);
  };

  const registerWithEmail = async (input: {
    displayName: string;
    email: string;
    password: string;
    phone: string;
    role: 'buyer' | 'user' | 'owner';
  }) => {
    window.localStorage.setItem(
      PENDING_PROFILE_KEY,
      JSON.stringify({
        displayName: input.displayName.trim(),
        phone: input.phone.trim(),
        role: input.role,
      })
    );
    const cred = await createUserWithEmailAndPassword(auth, input.email.trim(), input.password);
    await updateProfile(cred.user, { displayName: input.displayName.trim() });
    await sendEmailVerification(cred.user);
    await syncUserProfile(cred.user, input.role);
  };

  const requestPasswordReset = async (email: string) => {
    await sendPasswordResetEmail(auth, email.trim());
  };

  const resendVerificationEmail = async () => {
    if (!auth.currentUser) throw new Error('Not signed in.');
    await sendEmailVerification(auth.currentUser);
  };

  const refreshAuthUser = async () => {
    if (!auth.currentUser) return;
    await reload(auth.currentUser);
    setUser({ ...auth.currentUser } as User);
    await syncUserProfile(auth.currentUser);
  };

  const refreshProfile = async () => {
    if (!auth.currentUser) return;
    await syncUserProfile(auth.currentUser);
  };

  const toggleSaveFlat = async (listingId: string): Promise<boolean> => {
    if (!user) throw new Error('Sign in to save flats to your list.');
    if (!user.emailVerified) {
      throw new Error('Verify your email address first to save flats.');
    }
    const currentlySaved = savedIds.has(listingId);
    return toggleSavedInDb(user.uid, listingId, currentlySaved);
  };

  const signOut = async () => {
    await firebaseSignOut(auth);
    setProfile(null);
    setIsAdmin(false);
    setIsStaff(false);
    setSavedIds(new Set());
  };

  const isStaffOrAdmin = isAdmin || isStaff || profile?.role === 'staff' || profile?.role === 'admin';
  const isOwnerOrAdmin = isStaffOrAdmin || profile?.role === 'owner';

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        loading,
        isAdmin,
        isStaffOrAdmin,
        isOwnerOrAdmin,
        savedIds,
        signInWithGoogle,
        signInWithEmail,
        registerWithEmail,
        requestPasswordReset,
        resendVerificationEmail,
        refreshAuthUser,
        refreshProfile,
        toggleSaveFlat,
        signOut,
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
