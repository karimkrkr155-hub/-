import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import {
  APP_ENV,
  auth,
  db,
  FIREBASE_META,
  testConnection,
  type AppEnvironmentMode,
  type ConnectionProbeResult,
} from './config';
import {
  formatReadableFirebaseErrorAr,
  handleFirestoreError,
  OperationType,
} from './errors';
import { BOOTSTRAPPED_ADMIN_EMAIL } from './validation';

export type WorkspaceDataMode = 'local_preview' | 'firebase';
export type UserRole = 'admin' | 'member';

interface FirebaseContextValue {
  authReady: boolean;
  user: User | null;
  role: UserRole | null;
  isAdmin: boolean;
  dataMode: WorkspaceDataMode;
  setDataMode: (mode: WorkspaceDataMode) => void;
  appEnv: AppEnvironmentMode;
  connection: ConnectionProbeResult;
  authBusy: boolean;
  authError: string | null;
  clearAuthError: () => void;
  signInWithGoogle: () => Promise<void>;
  signOutUser: () => Promise<void>;
  recheckConnection: () => Promise<void>;
  firebaseProjectId: string;
  firestoreDatabaseId: string;
}

const FirebaseContext = createContext<FirebaseContextValue | null>(null);

const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export function FirebaseProvider({ children }: { children: ReactNode }) {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [role, setRole] = useState<UserRole | null>(null);
  const [dataMode, setDataMode] = useState<WorkspaceDataMode>('local_preview');
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [connection, setConnection] = useState<ConnectionProbeResult>({
    status: 'offline',
    checkedAtIso: new Date().toISOString(),
    detail: 'جاري فحص الاتصال بـ Cloud Firestore…',
  });

  const recheckConnection = useCallback(async () => {
    const result = await testConnection();
    setConnection(result);
  }, []);

  useEffect(() => {
    void recheckConnection();
  }, [recheckConnection]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthError(null);

      if (!nextUser) {
        setRole(null);
        setAuthReady(true);
        return;
      }

      try {
        const isVerifiedBootAdmin =
          nextUser.emailVerified === true &&
          (nextUser.email || '').toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase();

        const adminDocRef = doc(db, 'admins', nextUser.uid);
        let hasAdminGrant = isVerifiedBootAdmin;
        if (!hasAdminGrant) {
          try {
            const adminSnap = await getDoc(adminDocRef);
            hasAdminGrant = adminSnap.exists();
          } catch {
            hasAdminGrant = false;
          }
        }

        const resolvedRole: UserRole = hasAdminGrant ? 'admin' : 'member';
        setRole(resolvedRole);

        // Sync user profile without ever trusting client-elevated roles
        if (nextUser.emailVerified) {
          const userRef = doc(db, 'users', nextUser.uid);
          try {
            const existingSnap = await getDoc(userRef);
            if (!existingSnap.exists()) {
              await setDoc(userRef, {
                uid: nextUser.uid,
                email: (nextUser.email || '').slice(0, 254),
                displayName: (nextUser.displayName || nextUser.email || 'مستخدم').slice(0, 120),
                role: resolvedRole,
                personId: '',
                fcmTokens: [],
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
              });
            } else {
              await updateDoc(userRef, {
                displayName: (nextUser.displayName || nextUser.email || 'مستخدم').slice(0, 120),
                updatedAt: serverTimestamp(),
              });
            }
          } catch (profileErr) {
            handleFirestoreError(profileErr, OperationType.WRITE, `users/${nextUser.uid}`);
          }
        }

        setDataMode('firebase');
      } catch (err) {
        setAuthError(formatReadableFirebaseErrorAr(err));
      } finally {
        setAuthReady(true);
      }
    });

    return () => unsubscribe();
  }, []);

  const signInWithGoogle = useCallback(async () => {
    setAuthBusy(true);
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
      await recheckConnection();
    } catch (err) {
      setAuthError(formatReadableFirebaseErrorAr(err));
    } finally {
      setAuthBusy(false);
    }
  }, [recheckConnection]);

  const signOutUser = useCallback(async () => {
    setAuthBusy(true);
    setAuthError(null);
    try {
      await signOut(auth);
      setDataMode('local_preview');
    } catch (err) {
      setAuthError(formatReadableFirebaseErrorAr(err));
    } finally {
      setAuthBusy(false);
    }
  }, []);

  const value = useMemo<FirebaseContextValue>(
    () => ({
      authReady,
      user,
      role,
      isAdmin: role === 'admin',
      dataMode,
      setDataMode,
      appEnv: APP_ENV,
      connection,
      authBusy,
      authError,
      clearAuthError: () => setAuthError(null),
      signInWithGoogle,
      signOutUser,
      recheckConnection,
      firebaseProjectId: FIREBASE_META.projectId,
      firestoreDatabaseId: FIREBASE_META.databaseId,
    }),
    [
      authReady,
      user,
      role,
      dataMode,
      connection,
      authBusy,
      authError,
      signInWithGoogle,
      signOutUser,
      recheckConnection,
    ]
  );

  return <FirebaseContext.Provider value={value}>{children}</FirebaseContext.Provider>;
}

export function useFirebase(): FirebaseContextValue {
  const ctx = useContext(FirebaseContext);
  if (!ctx) {
    throw new Error('useFirebase must be used inside FirebaseProvider.');
  }
  return ctx;
}
