import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import { getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import fs from 'node:fs';
import path from 'node:path';

function loadFirebaseProjectId(): string {
  const envId = process.env.FIREBASE_PROJECT_ID;
  if (envId && envId.trim()) return envId.trim();
  try {
    const cfgPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
    if (fs.existsSync(cfgPath)) {
      const cfg = JSON.parse(fs.readFileSync(cfgPath, 'utf8')) as { projectId?: string };
      if (cfg.projectId && cfg.projectId !== 'remixed-project-id') {
        return cfg.projectId;
      }
    }
  } catch {
    // ignore
  }
  return '';
}

function getFirebaseAdminAuth() {
  const projectId = loadFirebaseProjectId();
  if (!projectId) {
    throw new Error('Firebase projectId is not configured on the server.');
  }
  const app = getApps().length ? getApps()[0] : initializeApp({ projectId });
  return getAuth(app);
}

export function getAllowedAdminEmails(): string[] {
  const raw = process.env.ADMIN_EMAIL || 'naitripatel39@gmail.com';
  const emails = raw
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  if (!emails.includes('naitripatel39@gmail.com')) {
    emails.push('naitripatel39@gmail.com');
  }
  return emails;
}

export interface AuthenticatedAdminRequest extends Request {
  adminUser?: {
    uid: string;
    email: string;
  };
}

/**
 * Verifies Firebase ID token (NO IAM required per Firebase Admin SDK guidance)
 * and confirms email_verified === true and membership in ADMIN_EMAIL allowlist.
 */
export async function requireAdmin(
  req: AuthenticatedAdminRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required. Please sign in as an administrator.' });
    return;
  }
  const idToken = authHeader.slice('Bearer '.length).trim();
  if (!idToken) {
    res.status(401).json({ error: 'Missing bearer token.' });
    return;
  }

  try {
    const decoded = await getFirebaseAdminAuth().verifyIdToken(idToken);
    const email = (decoded.email || '').toLowerCase();
    const verified = decoded.email_verified === true;
    const allowed = getAllowedAdminEmails();

    if (!verified || !email || !allowed.includes(email)) {
      res.status(403).json({
        error: 'Access denied. Only verified SIDEQUEST administrator accounts can access this endpoint.',
      });
      return;
    }

    req.adminUser = { uid: decoded.uid, email };
    next();
  } catch (err) {
    res.status(401).json({
      error: err instanceof Error ? `Invalid session token: ${err.message}` : 'Invalid session token',
    });
  }
}

/**
 * Constant-time bearer check for scheduled external cron triggers (/api/cron/sync).
 */
export function requireCronSecret(req: Request, res: Response, next: NextFunction): void {
  const configured = (process.env.SYNC_CRON_SECRET || '').trim();
  if (!configured) {
    res.status(503).json({
      error: 'SYNC_CRON_SECRET is not configured. Set it in environment variables to enable external cron triggers.',
    });
    return;
  }
  const header = req.headers.authorization || '';
  const provided = header.startsWith('Bearer ') ? header.slice('Bearer '.length).trim() : '';
  const a = Buffer.from(configured);
  const b = Buffer.from(provided);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    res.status(401).json({ error: 'Unauthorized cron request.' });
    return;
  }
  next();
}
