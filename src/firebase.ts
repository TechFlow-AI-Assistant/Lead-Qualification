import { initializeApp, getApps, getApp, FirebaseApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  Auth,
  User,
} from 'firebase/auth';
import {
  doc,
  getDocFromServer,
  initializeFirestore,
  memoryLocalCache,
  Firestore,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export type CloudSyncStatus =
  | 'local_only'
  | 'auth_loading'
  | 'synced'
  | 'saving'
  | 'offline_pending'
  | 'error';

export function isFirebaseConfigured(): boolean {
  const cfg = firebaseConfig as Record<string, string | undefined>;
  if (!cfg || !cfg.projectId || !cfg.apiKey || !cfg.appId) return false;
  if (cfg.projectId === 'remixed-project-id') return false;
  if (cfg.firestoreDatabaseId === 'remixed-firestore-database-id') return false;
  return true;
}

export const firebasePublicSummary = {
  projectId: firebaseConfig.projectId,
  authDomain: firebaseConfig.authDomain,
  firestoreDatabaseId: firebaseConfig.firestoreDatabaseId || '(default)',
  configured: isFirebaseConfigured(),
};

let firebaseApp: FirebaseApp | null = null;
let firebaseAuth: Auth | null = null;
let firestoreDb: Firestore | null = null;

if (isFirebaseConfigured()) {
  firebaseApp = getApps().length ? getApp() : initializeApp(firebaseConfig);
  firebaseAuth = getAuth(firebaseApp);
  const dbId =
    firebaseConfig.firestoreDatabaseId && firebaseConfig.firestoreDatabaseId !== '(default)'
      ? firebaseConfig.firestoreDatabaseId
      : undefined;
  firestoreDb = dbId
    ? initializeFirestore(firebaseApp, { localCache: memoryLocalCache() }, dbId)
    : initializeFirestore(firebaseApp, { localCache: memoryLocalCache() });
}

export const app = firebaseApp;
export const auth = firebaseAuth;
export const db = firestoreDb;

const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const currentUser = auth?.currentUser || null;
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: currentUser?.uid ?? null,
      email: currentUser?.email ?? null,
      emailVerified: currentUser?.emailVerified ?? null,
      isAnonymous: currentUser?.isAnonymous ?? null,
      tenantId: currentUser?.tenantId ?? null,
      providerInfo:
        currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export function classifyFirebaseError(error: unknown): {
  code: 'permission' | 'quota' | 'offline' | 'unauthenticated' | 'validation' | 'unknown';
  message: string;
} {
  let rawMessage = error instanceof Error ? error.message : String(error);
  let errorPath: string | null = null;
  let errorOp: string | null = null;
  try {
    const parsed = JSON.parse(rawMessage);
    if (parsed?.error) rawMessage = String(parsed.error);
    if (parsed?.path) errorPath = String(parsed.path);
    if (parsed?.operationType) errorOp = String(parsed.operationType);
  } catch {
    // plain string message
  }
  const lower = rawMessage.toLowerCase();
  const detailSuffix = [
    errorOp && errorPath ? `(${errorOp}: ${errorPath})` : errorPath ? `(${errorPath})` : '',
    rawMessage ? `[${rawMessage.slice(0, 140)}]` : '',
  ]
    .filter(Boolean)
    .join(' ');

  if (lower.includes('permission-denied') || lower.includes('missing or insufficient permissions')) {
    return {
      code: 'permission',
      message:
        `Permissão negada no Firestore. Verifique se está autenticado com conta Google verificada e se o documento pertence ao seu usuário. ${detailSuffix}`.trim(),
    };
  }
  if (lower.includes('resource-exhausted') || lower.includes('quota')) {
    return {
      code: 'quota',
      message:
        `Limite de cota/taxa do Firestore atingido temporariamente. Aguarde antes de tentar novamente. ${detailSuffix}`.trim(),
    };
  }
  if (lower.includes('unauthenticated') || lower.includes('auth/')) {
    return {
      code: 'unauthenticated',
      message: `Sessão expirada ou usuário não autenticado. Faça login com Google novamente. ${detailSuffix}`.trim(),
    };
  }
  if (
    lower.includes('the client is offline') ||
    lower.includes('unavailable') ||
    lower.includes('network') ||
    lower.includes('failed to fetch')
  ) {
    return {
      code: 'offline',
      message: `Sem conexão com o servidor Firestore no momento. Alterações mantidas na sessão local. ${detailSuffix}`.trim(),
    };
  }
  if (lower.includes('invalid-argument') || lower.includes('exceeds the maximum')) {
    return {
      code: 'validation',
      message: `Documento rejeitado por limite ou formato inválido: ${detailSuffix || rawMessage.slice(0, 180)}`,
    };
  }
  return {
    code: 'unknown',
    message: detailSuffix || rawMessage.slice(0, 220) || 'Erro inesperado ao sincronizar com a nuvem.',
  };
}

export async function testConnection(): Promise<{ reachable: boolean; error?: string }> {
  if (!db) {
    return { reachable: false, error: 'Firebase não configurado neste ambiente.' };
  }
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return { reachable: true };
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
      return { reachable: false, error: 'Cliente offline ou configuração Firebase inacessível.' };
    }
    // Permission-denied on /test/connection confirms server responded cleanly
    return { reachable: true };
  }
}

// Run startup connectivity check when running in browser
if (typeof window !== 'undefined' && db) {
  testConnection().catch(() => {});
}

export async function signInWithGoogle(): Promise<User> {
  if (!auth) {
    throw new Error('Firebase Auth não está configurado neste ambiente.');
  }
  const credential = await signInWithPopup(auth, googleProvider);
  if (credential.user.isAnonymous || !credential.user.emailVerified) {
    await signOut(auth);
    throw new Error('Somente contas Google com e-mail verificado são permitidas.');
  }
  return credential.user;
}

export async function signOutFirebase(): Promise<void> {
  if (!auth) return;
  await signOut(auth);
}

export async function getAuthHeaders(): Promise<Record<string, string>> {
  const user = auth?.currentUser;
  if (!user) return {};
  try {
    const token = await user.getIdToken();
    return token ? { Authorization: `Bearer ${token}` } : {};
  } catch {
    return {};
  }
}
