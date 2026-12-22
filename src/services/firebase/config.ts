import { initializeApp, getApps, getApp } from 'firebase/app';
import { connectAuthEmulator, getAuth } from 'firebase/auth';
import {
  connectFirestoreEmulator,
  doc,
  getDocFromServer,
  getFirestore,
} from 'firebase/firestore';
import firebaseConfig from '../../../firebase-applet-config.json';

export type AppEnvironmentMode = 'development' | 'emulator' | 'production';

export function resolveAppEnvironment(): AppEnvironmentMode {
  const rawEnv = (import.meta.env.VITE_APP_ENV as string | undefined)?.trim().toLowerCase();
  const useEmulator = import.meta.env.VITE_USE_FIREBASE_EMULATOR === 'true';

  if (useEmulator || rawEnv === 'emulator') {
    return 'emulator';
  }
  if (rawEnv === 'production') {
    return 'production';
  }
  return 'development';
}

export const APP_ENV: AppEnvironmentMode = resolveAppEnvironment();
export const IS_EMULATOR_ENABLED = APP_ENV === 'emulator';

const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);

let emulatorsConnected = false;
if (IS_EMULATOR_ENABLED && !emulatorsConnected) {
  const firestoreHost =
    (import.meta.env.VITE_FIRESTORE_EMULATOR_HOST as string | undefined)?.trim() || '127.0.0.1';
  const firestorePort = Number(
    (import.meta.env.VITE_FIRESTORE_EMULATOR_PORT as string | undefined)?.trim() || '8080'
  );
  const authUrl =
    (import.meta.env.VITE_AUTH_EMULATOR_URL as string | undefined)?.trim() ||
    'http://127.0.0.1:9099';

  connectFirestoreEmulator(db, firestoreHost, firestorePort);
  connectAuthEmulator(auth, authUrl, { disableWarnings: true });
  emulatorsConnected = true;
}

export interface ConnectionProbeResult {
  status: 'online' | 'offline' | 'permission_denied' | 'error';
  checkedAtIso: string;
  detail: string;
}

/**
 * Startup connectivity validation using getDocFromServer against test/connection.
 * Never logs secrets and handles offline/permission errors explicitly.
 */
export async function testConnection(): Promise<ConnectionProbeResult> {
  const checkedAtIso = new Date().toISOString();
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return {
      status: 'online',
      checkedAtIso,
      detail: IS_EMULATOR_ENABLED
        ? 'متصل بـ Firebase Emulator المحلي.'
        : 'متصل بـ Cloud Firestore (قاعدة البيانات السحابية).',
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (message.includes('the client is offline') || message.includes('unavailable')) {
      return {
        status: 'offline',
        checkedAtIso,
        detail: 'تعذر الوصول إلى Firestore حاليًا (العميل غير متصل بالإنترنت أو الشبكة محجوبة).',
      };
    }
    if (message.includes('permission') || message.includes('insufficient')) {
      return {
        status: 'permission_denied',
        checkedAtIso,
        detail: 'وصل الطلب إلى Firestore لكن قواعد الأمان رفضته.',
      };
    }
    return {
      status: 'error',
      checkedAtIso,
      detail: message.slice(0, 180),
    };
  }
}

export const FIREBASE_META = {
  projectId: firebaseConfig.projectId,
  databaseId: firebaseConfig.firestoreDatabaseId,
  authDomain: firebaseConfig.authDomain,
  appEnv: APP_ENV,
  emulatorEnabled: IS_EMULATOR_ENABLED,
} as const;
