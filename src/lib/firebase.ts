import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  getDocFromServer,
  initializeFirestore,
  serverTimestamp,
  setDoc,
  writeBatch,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import type { EventItem, ProviderStatusInfo, SyncRunLog } from '../types';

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
    userId?: string;
    email?: string | null;
    emailVerified?: boolean;
    isAnonymous?: boolean;
    tenantId?: string | null;
  };
}

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = initializeFirestore(
  app,
  { experimentalForceLongPolling: true },
  firebaseConfig.firestoreDatabaseId
);

const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null): never {
  const user = auth.currentUser;
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    operationType,
    path,
    authInfo: {
      userId: user?.uid,
      email: user?.email,
      emailVerified: user?.emailVerified,
      isAnonymous: user?.isAnonymous,
      tenantId: user?.tenantId,
    },
  };
  console.error('Firestore Error:', JSON.stringify(errInfo));
  throw new Error(errInfo.error);
}

export async function signInAdminWithGoogle(): Promise<User> {
  const cred = await signInWithPopup(auth, googleProvider);
  return cred.user;
}

export async function signOutAdmin(): Promise<void> {
  await signOut(auth);
}

export { onAuthStateChanged, type User };

export async function getAdminIdToken(): Promise<string | null> {
  const user = auth.currentUser;
  if (!user) return null;
  return user.getIdToken();
}

export async function testFirestoreConnection(): Promise<boolean> {
  try {
    await getDocFromServer(doc(db, 'events', 'healthcheck-nonexistent'));
    return true;
  } catch (err) {
    const msg = err instanceof Error ? err.message : '';
    if (msg.toLowerCase().includes('offline') || msg.toLowerCase().includes('unavailable')) {
      return false;
    }
    // Permission denied means Firestore is reachable and rules are enforced!
    return true;
  }
}

function sanitizeDocId(raw: string): string {
  return String(raw || 'item')
    .replace(/[^a-zA-Z0-9_-]/g, '-')
    .slice(0, 120) || 'item';
}

function sanitizeSlug(raw: string): string {
  return String(raw || 'event')
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 175) || 'event';
}

/**
 * Syncs an authorized snapshot of events, provider statuses, and recent sync logs
 * from the backend server store into Firestore using the signed-in admin's client SDK.
 * Required for Starter Tier Firebase projects where server-side Admin SDK lacks IAM.
 */
export async function syncSnapshotToFirestore(payload: {
  events: EventItem[];
  providers: ProviderStatusInfo[];
  syncLogs: SyncRunLog[];
}): Promise<{ eventsSynced: number; providersSynced: number; logsSynced: number }> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) {
    throw new Error('Verified administrator sign-in is required to sync to Firestore.');
  }

  // Create admin allowlist doc only if absent (rules enforce allow update: if false)
  try {
    const adminRef = doc(db, 'admins', user.uid);
    const existing = await getDoc(adminRef);
    if (!existing.exists()) {
      await setDoc(adminRef, {
        uid: user.uid,
        email: user.email || '',
        role: 'admin',
        createdAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `admins/${user.uid}`);
  }

  const batch = writeBatch(db);
  let eventsSynced = 0;
  let providersSynced = 0;
  let logsSynced = 0;

  for (const ev of payload.events.slice(0, 150)) {
    if (!ev.officialUrl || !/^https?:\/\//.test(ev.officialUrl)) continue;
    const id = sanitizeDocId(ev.id);
    batch.set(doc(db, 'events', id), {
      id,
      providerEventId: (ev.providerEventId || ev.id).slice(0, 200),
      sourceName: (ev.sourceName || 'sidequest-verified').slice(0, 64),
      title: (ev.title || 'Untitled Event').slice(0, 240),
      slug: sanitizeSlug(ev.slug || ev.title),
      category: (ev.category || 'Events').slice(0, 80),
      organizerName: (ev.organizerName || '').slice(0, 200),
      venueName: (ev.venueName || '').slice(0, 240),
      address: (ev.address || '').slice(0, 400),
      city: (ev.city || 'Unknown').slice(0, 100),
      state: (ev.state || '').slice(0, 100),
      country: (ev.country || 'Unknown').slice(0, 100),
      startDate: (ev.startDate || '').slice(0, 20),
      endDate: (ev.endDate || '').slice(0, 20),
      timezone: (ev.timezone || 'UTC').slice(0, 64),
      officialUrl: ev.officialUrl.slice(0, 500),
      priceInfo: (ev.priceInfo || '').slice(0, 160),
      currency: (ev.currency || 'INR').slice(0, 10),
      eventStatus: ev.eventStatus || 'scheduled',
      verificationStatus: ev.verificationStatus || 'Verified',
      isHidden: Boolean(ev.isHidden),
      updatedAt: serverTimestamp(),
    });
    eventsSynced += 1;
  }

  for (const p of payload.providers) {
    const id = sanitizeDocId(p.id);
    batch.set(doc(db, 'providers', id), {
      id,
      name: p.name.slice(0, 120),
      enabled: Boolean(p.enabled),
      syncIntervalHours: Math.max(1, Math.min(24, Number(p.syncIntervalHours) || 6)),
      connectionStatus: p.connectionStatus,
      updatedAt: serverTimestamp(),
    });
    providersSynced += 1;
  }

  for (const l of payload.syncLogs.slice(0, 25)) {
    const id = sanitizeDocId(l.id);
    batch.set(doc(db, 'sync_logs', id), {
      id,
      providerId: (l.providerId || 'unknown').slice(0, 64),
      trigger: l.trigger,
      status: l.status,
      retrieved: Math.max(0, Number(l.retrieved) || 0),
      added: Math.max(0, Number(l.added) || 0),
      updated: Math.max(0, Number(l.updated) || 0),
      duplicatesMerged: Math.max(0, Number(l.duplicatesMerged) || 0),
      message: (l.message || '').slice(0, 500),
      createdAt: serverTimestamp(),
    });
    logsSynced += 1;
  }

  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'batch_sync_snapshot');
  }

  return { eventsSynced, providersSynced, logsSynced };
}
