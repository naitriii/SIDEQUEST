import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { requireAdmin, requireCronSecret } from './server/auth';
import { deriveFreshnessLabel, deriveLifecycleStatus } from './server/dedupe';
import { refreshFxRatesIfStale } from './server/fx';
import { loadStore, saveStore } from './server/store';
import {
  getFreshnessSummary,
  getProviderStatusList,
  initializeStoreState,
  runSync,
  updateProviderConfig,
  verifyPipelineDryRun,
} from './server/syncEngine';
import type { EventItem } from './src/types';

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use(express.json({ limit: '1mb' }));

// Security headers compatible with embedded preview iframes
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

const SITE_URL = 'https://sidequest-kappa-topaz.vercel.app';

function xmlEscape(val: string): string {
  return String(val || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function getDateWindowBounds(windowKey: string, now = new Date()): { start: string; end: string } | null {
  const iso = (d: Date) => d.toISOString().slice(0, 10);
  const startOfDay = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const day = startOfDay.getUTCDay(); // 0=Sun..6=Sat

  if (windowKey === 'today') {
    const d = iso(startOfDay);
    return { start: d, end: d };
  }
  if (windowKey === 'tomorrow') {
    const t = new Date(startOfDay.getTime() + 86400000);
    const d = iso(t);
    return { start: d, end: d };
  }
  if (windowKey === 'this-week') {
    const end = new Date(startOfDay.getTime() + 7 * 86400000);
    return { start: iso(startOfDay), end: iso(end) };
  }
  if (windowKey === 'this-weekend') {
    const daysUntilSat = day === 0 ? 0 : (6 - day + 7) % 7;
    const sat = new Date(startOfDay.getTime() + daysUntilSat * 86400000);
    const sun = new Date(sat.getTime() + (day === 0 ? 0 : 86400000));
    return { start: iso(sat), end: iso(sun) };
  }
  if (windowKey === 'next-weekend') {
    const daysUntilNextSat = ((6 - day + 7) % 7) + 7;
    const sat = new Date(startOfDay.getTime() + daysUntilNextSat * 86400000);
    const sun = new Date(sat.getTime() + 86400000);
    return { start: iso(sat), end: iso(sun) };
  }
  if (windowKey === 'jan-2027') return { start: '2027-01-01', end: '2027-01-31' };
  if (windowKey === 'feb-2027') return { start: '2027-02-01', end: '2027-02-28' };
  return null;
}

function matchesPublicFilters(ev: EventItem, q: Record<string, string | undefined>): boolean {
  if (ev.isHidden) return false;
  const status = q.status || 'all';
  if (status === 'upcoming' && (ev.eventStatus === 'expired' || ev.eventStatus === 'cancelled' || ev.verificationStatus === 'Past Event')) return false;
  if (status === 'past' && ev.eventStatus !== 'expired' && ev.verificationStatus !== 'Past Event') return false;
  if (status === 'cancelled' && ev.eventStatus !== 'cancelled') return false;

  if (q.country && q.country !== 'all' && ev.country.toLowerCase() !== q.country.toLowerCase()) return false;
  if (q.state && q.state !== 'all' && ev.state.toLowerCase() !== q.state.toLowerCase()) return false;
  if (q.city && q.city !== 'all' && ev.city.toLowerCase() !== q.city.toLowerCase()) return false;
  if (q.category && q.category !== 'all' && ev.category.toLowerCase() !== q.category.toLowerCase()) return false;
  if (q.budget && q.budget !== 'all' && ev.budgetTier !== q.budget) return false;
  if (q.currency && q.currency !== 'all' && ev.currency.toUpperCase() !== q.currency.toUpperCase()) return false;
  if (q.freeOnly === 'true' && ev.priceType !== 'free' && ev.budgetTier !== 'free') return false;
  if (q.indoorOutdoor && q.indoorOutdoor !== 'all' && !ev.indoorOutdoor.toLowerCase().includes(q.indoorOutdoor.toLowerCase())) return false;
  if (q.duration && q.duration !== 'all' && ev.durationBucket !== q.duration) return false;
  if (q.source && q.source !== 'all' && ev.sourceName !== q.source) return false;

  if (q.search && q.search.trim()) {
    const term = q.search.trim().toLowerCase();
    const hay = `${ev.title} ${ev.city} ${ev.state} ${ev.country} ${ev.venueName} ${ev.organizerName} ${ev.category} ${(ev.tags || []).join(' ')}`.toLowerCase();
    if (!hay.includes(term)) return false;
  }

  if (q.dateWindow && q.dateWindow !== 'all') {
    if (q.dateWindow === 'ongoing') {
      if (ev.eventStatus !== 'live') return false;
    } else if (q.dateWindow === 'custom') {
      const startBound = q.startDate || '';
      const endBound = q.endDate || '';
      if (startBound && (!ev.endDate || ev.endDate < startBound)) return false;
      if (endBound && (!ev.startDate || ev.startDate > endBound)) return false;
    } else {
      const bounds = getDateWindowBounds(q.dateWindow);
      if (bounds) {
        if (!ev.startDate) return false;
        const evEnd = ev.endDate || ev.startDate;
        if (evEnd < bounds.start || ev.startDate > bounds.end) return false;
      }
    }
  }

  return true;
}

// ---------------------------------------------------------------------------
// Public API Routes
// ---------------------------------------------------------------------------

app.get('/api/status', (_req, res) => {
  const db = initializeStoreState();
  res.json({
    ok: true,
    freshness: getFreshnessSummary(),
    fxRates: {
      available: db.fxRates.available,
      base: db.fxRates.base,
      date: db.fxRates.date,
      source: db.fxRates.source,
      fetchedAt: db.fxRates.fetchedAt,
    },
    providers: getProviderStatusList().map((p) => ({
      id: p.id,
      name: p.name,
      type: p.type,
      enabled: p.enabled,
      connectionStatus: p.connectionStatus,
      coverageSummary: p.coverageSummary,
      attributionRequired: p.attributionRequired,
      lastSuccessAt: p.lastSuccessAt,
    })),
  });
});

app.get('/api/fx-rates', async (_req, res) => {
  const db = initializeStoreState();
  if (!db.fxRates.available) {
    db.fxRates = await refreshFxRatesIfStale(db.fxRates, false);
    saveStore(db);
  }
  res.json(db.fxRates);
});

app.get('/api/events', (req, res) => {
  const db = initializeStoreState();
  const q: Record<string, string | undefined> = {};
  for (const [k, v] of Object.entries(req.query)) {
    if (typeof v === 'string') q[k] = v;
  }

  const events = db.events
    .filter((ev) => matchesPublicFilters(ev, q))
    .sort((a, b) => (a.startDate || '9999-99-99').localeCompare(b.startDate || '9999-99-99'));

  res.json({
    events,
    freshness: getFreshnessSummary(),
    fxRates: db.fxRates,
  });
});

app.get('/api/events/:slug', (req, res) => {
  const slug = String(req.params.slug || '').trim().toLowerCase();
  const db = initializeStoreState();
  const ev = db.events.find(
    (e) => !e.isHidden && (e.slug.toLowerCase() === slug || e.id.toLowerCase() === slug)
  );
  if (!ev) {
    res.status(404).json({ error: 'Event not found.' });
    return;
  }
  res.json({ event: ev, freshness: getFreshnessSummary(), fxRates: db.fxRates });
});

app.get('/api/sitemap-events.xml', (_req, res) => {
  const db = initializeStoreState();
  const eligible = db.events.filter(
    (e) =>
      !e.isHidden &&
      e.eventStatus !== 'cancelled' &&
      e.verificationStatus !== 'Unverified'
  );
  const body = eligible
    .map((e) => {
      const lastmod = (e.lastSourceUpdateAt || e.lastCheckedAt || new Date().toISOString()).slice(0, 10);
      return `  <url>\n    <loc>${xmlEscape(`${SITE_URL}/events/${e.slug}`)}</loc>\n    <lastmod>${xmlEscape(lastmod)}</lastmod>\n    <changefreq>daily</changefreq>\n    <priority>${e.eventStatus === 'expired' ? '0.4' : '0.8'}</priority>\n  </url>`;
    })
    .join('\n');
  res.setHeader('Content-Type', 'application/xml; charset=utf-8');
  res.send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</urlset>`);
});

// ---------------------------------------------------------------------------
// External Cron Trigger (Bearer SYNC_CRON_SECRET)
// ---------------------------------------------------------------------------

app.post('/api/cron/sync', requireCronSecret, async (req, res) => {
  const urgentOnly = req.query.mode === 'urgent' || req.body?.mode === 'urgent';
  const logs = await runSync({
    trigger: 'cron-endpoint',
    urgentOnly,
    forceFx: !urgentOnly,
  });
  res.json({ ok: true, mode: urgentOnly ? 'urgent-72h' : 'full', logs, freshness: getFreshnessSummary() });
});

// ---------------------------------------------------------------------------
// Admin Monitoring & Control Routes (Firebase ID token + ADMIN_EMAIL)
// ---------------------------------------------------------------------------

app.get('/api/admin/overview', requireAdmin, (_req, res) => {
  const db = initializeStoreState();
  res.json({
    freshness: getFreshnessSummary(),
    providers: getProviderStatusList(),
    syncLogs: db.syncLogs.slice(0, 60),
    fxRates: db.fxRates,
    eventCountsBySource: db.events.reduce<Record<string, number>>((acc, ev) => {
      const key = ev.sourceName || 'sidequest-verified';
      acc[key] = (acc[key] || 0) + 1;
      return acc;
    }, {}),
  });
});

app.get('/api/admin/events', requireAdmin, (_req, res) => {
  const db = initializeStoreState();
  res.json({
    events: db.events,
    freshness: getFreshnessSummary(),
  });
});

app.post('/api/admin/sync', requireAdmin, async (req, res) => {
  const providerId = typeof req.body?.providerId === 'string' ? req.body.providerId.trim() : undefined;
  const urgentOnly = req.body?.urgentOnly === true;
  const trigger = providerId ? 'provider-retry' : urgentOnly ? 'urgent-72h' : 'manual';
  const logs = await runSync({ trigger, providerId, urgentOnly, forceFx: true });
  res.json({
    ok: true,
    logs,
    providers: getProviderStatusList(),
    freshness: getFreshnessSummary(),
  });
});

app.patch('/api/admin/providers/:id', requireAdmin, (req, res) => {
  const providerId = String(req.params.id || '').trim();
  const enabled = typeof req.body?.enabled === 'boolean' ? req.body.enabled : undefined;
  const syncIntervalHours =
    typeof req.body?.syncIntervalHours === 'number' ? req.body.syncIntervalHours : undefined;
  const updated = updateProviderConfig(providerId, { enabled, syncIntervalHours });
  if (!updated) {
    res.status(404).json({ error: 'Unknown provider ID.' });
    return;
  }
  res.json({ ok: true, provider: updated });
});

app.patch('/api/admin/events/:id', requireAdmin, (req, res) => {
  const id = String(req.params.id || '').trim();
  const db = loadStore();
  const idx = db.events.findIndex((e) => e.id === id);
  if (idx < 0) {
    res.status(404).json({ error: 'Event not found.' });
    return;
  }

  const nowIso = new Date().toISOString();
  const ev = { ...db.events[idx] };
  const history = [...(ev.changeHistory || [])];

  if (typeof req.body?.isHidden === 'boolean' && req.body.isHidden !== ev.isHidden) {
    history.push({ at: nowIso, field: 'isHidden', from: String(Boolean(ev.isHidden)), to: String(req.body.isHidden), source: 'admin' });
    ev.isHidden = req.body.isHidden;
  }
  if (
    typeof req.body?.verificationStatus === 'string' &&
    ['Verified', 'Estimated', 'Unverified', 'Past Event'].includes(req.body.verificationStatus) &&
    req.body.verificationStatus !== ev.verificationStatus
  ) {
    history.push({ at: nowIso, field: 'verificationStatus', from: ev.verificationStatus, to: req.body.verificationStatus, source: 'admin' });
    ev.verificationStatus = req.body.verificationStatus as EventItem['verificationStatus'];
  }
  if (
    typeof req.body?.eventStatus === 'string' &&
    ['scheduled', 'live', 'postponed', 'rescheduled', 'cancelled', 'expired', 'date-unconfirmed'].includes(req.body.eventStatus) &&
    req.body.eventStatus !== ev.eventStatus
  ) {
    history.push({ at: nowIso, field: 'eventStatus', from: ev.eventStatus || 'scheduled', to: req.body.eventStatus, source: 'admin' });
    ev.eventStatus = req.body.eventStatus as EventItem['eventStatus'];
    if (req.body.eventStatus === 'cancelled') ev.ticketAvailability = 'cancelled';
    if (req.body.eventStatus === 'postponed') ev.ticketAvailability = 'postponed';
  }

  ev.lastCheckedAt = nowIso;
  ev.lastSourceUpdateAt = nowIso;
  ev.changeHistory = history.slice(-30);
  ev.eventStatus = ev.eventStatus || deriveLifecycleStatus(ev, nowIso);
  ev.freshnessLabel = deriveFreshnessLabel(ev, nowIso);

  db.events[idx] = ev;
  saveStore(db);
  res.json({ ok: true, event: ev });
});

app.delete('/api/admin/events/:id', requireAdmin, (req, res) => {
  const id = String(req.params.id || '').trim();
  const db = loadStore();
  const before = db.events.length;
  db.events = db.events.filter((e) => e.id !== id);
  if (db.events.length === before) {
    res.status(404).json({ error: 'Event not found.' });
    return;
  }
  saveStore(db);
  res.json({ ok: true, deletedId: id });
});

app.post('/api/admin/events/verify-pipeline', requireAdmin, (_req, res) => {
  res.json(verifyPipelineDryRun());
});

// Never serve HTML for unknown /api/* routes
app.all('/api/*', (_req, res) => {
  res.status(404).json({ error: 'API endpoint not found.' });
});

// ---------------------------------------------------------------------------
// Background Scheduler (In-process for persistent Node server)
// ---------------------------------------------------------------------------

function startScheduler() {
  const db = initializeStoreState();
  const fullIntervalMs = Math.max(1, db.syncIntervalHours) * 3600 * 1000;
  const urgentIntervalMs = Math.max(15, db.urgentWindowMinutes) * 60 * 1000;

  // Non-blocking initial FX & lifecycle refresh on startup
  setTimeout(() => {
    void runSync({ trigger: 'scheduled', urgentOnly: false, forceFx: false }).catch((err) => {
      console.warn('[scheduler] Initial sync error:', err);
    });
  }, 1500);

  const fullTimer = setInterval(() => {
    void runSync({ trigger: 'scheduled', urgentOnly: false, forceFx: false }).catch((err) => {
      console.warn('[scheduler] Scheduled sync error:', err);
    });
  }, fullIntervalMs);
  fullTimer.unref();

  const urgentTimer = setInterval(() => {
    void runSync({ trigger: 'urgent-72h', urgentOnly: true, forceFx: false }).catch((err) => {
      console.warn('[scheduler] Urgent 72h sync error:', err);
    });
  }, urgentIntervalMs);
  urgentTimer.unref();
}

// ---------------------------------------------------------------------------
// Vite Dev Middleware / Production Static Server
// ---------------------------------------------------------------------------

async function startServer() {
  const port = Number(process.env.PORT) || 3000;
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir, { extensions: ['html'] }));
    app.get('*', (req, res) => {
      // Check pre-rendered route index.html first if present
      const cleanPath = req.path.replace(/^\/+|\/+$/g, '');
      if (cleanPath && !cleanPath.includes('..')) {
        const candidate = path.join(distDir, cleanPath, 'index.html');
        if (fs.existsSync(candidate)) {
          res.sendFile(candidate);
          return;
        }
      }
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`[SIDEQUEST] Server running on http://0.0.0.0:${port}`);
    startScheduler();
  });
}

void startServer();
