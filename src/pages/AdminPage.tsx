import { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  CloudUpload,
  Eye,
  EyeOff,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { useEvents } from '../context/EventsContext';
import {
  auth,
  getAdminIdToken,
  onAuthStateChanged,
  signInAdminWithGoogle,
  signOutAdmin,
  syncSnapshotToFirestore,
  testFirestoreConnection,
  type User,
} from '../lib/firebase';
import type {
  EventItem,
  EventsFreshnessSummary,
  FxRatesData,
  ProviderStatusInfo,
  SyncRunLog,
} from '../types';

const ADMIN_EMAIL = 'naitripatel39@gmail.com';

interface AdminOverviewResponse {
  freshness: EventsFreshnessSummary;
  providers: ProviderStatusInfo[];
  syncLogs: SyncRunLog[];
  fxRates: FxRatesData;
  eventCountsBySource: Record<string, number>;
}

export function AdminPage() {
  const { refresh: refreshPublicEvents } = useEvents();
  const [user, setUser] = useState<User | null>(auth.currentUser);
  const [authReady, setAuthReady] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [overview, setOverview] = useState<AdminOverviewResponse | null>(null);
  const [adminEvents, setAdminEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [actionMsg, setActionMsg] = useState<string | null>(null);
  const [actionErr, setActionErr] = useState<string | null>(null);
  const [dryRunResult, setDryRunResult] = useState<{
    passed: boolean;
    checks: Array<{ name: string; passed: boolean; detail: string }>;
  } | null>(null);
  const [firestoreReachable, setFirestoreReachable] = useState<boolean | null>(null);
  const [eventFilter, setEventFilter] = useState<'all' | 'unverified' | 'cancelled' | 'hidden'>('all');
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  useEffect(() => {
    void testFirestoreConnection().then(setFirestoreReachable);
  }, []);

  const isAuthorizedAdmin = Boolean(
    user && user.emailVerified && user.email?.toLowerCase() === ADMIN_EMAIL
  );

  const adminFetch = useCallback(async (url: string, init?: RequestInit) => {
    const token = await getAdminIdToken();
    if (!token) throw new Error('Not signed in.');
    const res = await fetch(url, {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
        ...(init?.headers || {}),
      },
    });
    const json = (await res.json()) as Record<string, unknown>;
    if (!res.ok) {
      throw new Error(typeof json.error === 'string' ? json.error : `HTTP ${res.status}`);
    }
    return json;
  }, []);

  const loadDashboard = useCallback(async () => {
    if (!isAuthorizedAdmin) return;
    setLoading(true);
    setActionErr(null);
    try {
      const [ov, ev] = await Promise.all([
        adminFetch('/api/admin/overview'),
        adminFetch('/api/admin/events'),
      ]);
      setOverview(ov as unknown as AdminOverviewResponse);
      setAdminEvents(((ev as { events?: EventItem[] }).events || []));
    } catch (err) {
      setActionErr(err instanceof Error ? err.message : 'Could not load admin telemetry.');
    } finally {
      setLoading(false);
    }
  }, [adminFetch, isAuthorizedAdmin]);

  useEffect(() => {
    if (isAuthorizedAdmin) {
      void loadDashboard();
    }
  }, [isAuthorizedAdmin, loadDashboard]);

  const handleSignIn = async () => {
    setAuthError(null);
    try {
      await signInAdminWithGoogle();
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Sign-in cancelled or failed.');
    }
  };

  const handleRunSync = async (providerId?: string, urgentOnly = false) => {
    setLoading(true);
    setActionErr(null);
    setActionMsg(null);
    try {
      await adminFetch('/api/admin/sync', {
        method: 'POST',
        body: JSON.stringify({ providerId, urgentOnly }),
      });
      await loadDashboard();
      await refreshPublicEvents();
      setActionMsg(
        providerId
          ? `Retry sync finished for ${providerId}.`
          : urgentOnly
            ? 'Urgent 72-hour window sync completed.'
            : 'Full sync across enabled providers completed.'
      );
    } catch (err) {
      setActionErr(err instanceof Error ? err.message : 'Sync failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleToggleProvider = async (provider: ProviderStatusInfo) => {
    setActionErr(null);
    try {
      await adminFetch(`/api/admin/providers/${provider.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ enabled: !provider.enabled }),
      });
      await loadDashboard();
      setActionMsg(`${provider.name} ${provider.enabled ? 'disabled' : 'enabled'}.`);
    } catch (err) {
      setActionErr(err instanceof Error ? err.message : 'Could not update provider.');
    }
  };

  const handleIntervalChange = async (provider: ProviderStatusInfo, hours: number) => {
    setActionErr(null);
    try {
      await adminFetch(`/api/admin/providers/${provider.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ syncIntervalHours: hours }),
      });
      await loadDashboard();
      setActionMsg(`${provider.name} interval updated to ${hours}h.`);
    } catch (err) {
      setActionErr(err instanceof Error ? err.message : 'Could not update interval.');
    }
  };

  const handleUpdateEvent = async (
    id: string,
    patch: { isHidden?: boolean; verificationStatus?: string; eventStatus?: string }
  ) => {
    setActionErr(null);
    try {
      await adminFetch(`/api/admin/events/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(patch),
      });
      await loadDashboard();
      await refreshPublicEvents();
      setActionMsg('Event record updated.');
    } catch (err) {
      setActionErr(err instanceof Error ? err.message : 'Failed updating event.');
    }
  };

  const handleDeleteEvent = async (id: string) => {
    setActionErr(null);
    try {
      await adminFetch(`/api/admin/events/${id}`, { method: 'DELETE' });
      await loadDashboard();
      await refreshPublicEvents();
      setActionMsg('Event record removed.');
    } catch (err) {
      setActionErr(err instanceof Error ? err.message : 'Failed deleting event.');
    }
  };

  const handleDryRunTest = async () => {
    setActionErr(null);
    try {
      const res = (await adminFetch('/api/admin/events/verify-pipeline', {
        method: 'POST',
      })) as {
        passed: boolean;
        checks: Array<{ name: string; passed: boolean; detail: string }>;
      };
      setDryRunResult(res);
    } catch (err) {
      setActionErr(err instanceof Error ? err.message : 'Dry-run check failed.');
    }
  };

  const handleSyncToFirestore = async () => {
    if (!overview) return;
    setLoading(true);
    setActionErr(null);
    setActionMsg(null);
    try {
      const res = await syncSnapshotToFirestore({
        events: adminEvents,
        providers: overview.providers,
        syncLogs: overview.syncLogs,
      });
      setActionMsg(
        `Synced to Firestore: ${res.eventsSynced} events, ${res.providersSynced} providers, ${res.logsSynced} logs.`
      );
    } catch (err) {
      setActionErr(err instanceof Error ? err.message : 'Firestore sync failed.');
    } finally {
      setLoading(false);
    }
  };

  if (!authReady) {
    return (
      <section className="bg-light-surface py-section-lg text-center">
        <p className="font-label text-label-sm uppercase text-olive-ink">Checking authentication…</p>
      </section>
    );
  }

  if (!user) {
    return (
      <section className="bg-light-surface py-section-lg">
        <div className="max-w-lg mx-auto px-gutter-md">
          <div className="border border-near-black bg-ivory-elevated p-gutter-xl">
            <div className="flex items-center gap-2 text-deep-burgundy mb-gutter-sm">
              <ShieldCheck className="w-5 h-5" aria-hidden="true" />
              <span className="font-label text-label-sm uppercase">Admin Access Only</span>
            </div>
            <h1 className="font-headline text-headline-lg text-near-black mb-gutter-sm">
              Sync &amp; Data Monitoring
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant mb-gutter-lg">
              Sign in with the verified SIDEQUEST administrator Google account to manage live event
              providers, review sync logs, moderate unverified records, and sync Firestore snapshots.
            </p>
            {authError && (
              <p className="font-body text-body-sm text-deep-burgundy border border-deep-burgundy/40 bg-light-surface p-3 mb-gutter-md">
                {authError}
              </p>
            )}
            <button
              type="button"
              onClick={() => void handleSignIn()}
              className="w-full px-gutter-lg py-3 bg-deep-burgundy text-warm-ivory font-label text-label-lg uppercase tracking-widest hover:bg-near-black transition-colors cursor-pointer"
            >
              Sign in with Google
            </button>
          </div>
        </div>
      </section>
    );
  }

  if (!isAuthorizedAdmin) {
    return (
      <section className="bg-light-surface py-section-lg">
        <div className="max-w-lg mx-auto px-gutter-md">
          <div className="border border-deep-burgundy bg-ivory-elevated p-gutter-xl">
            <div className="flex items-center gap-2 text-deep-burgundy mb-gutter-sm">
              <ShieldAlert className="w-5 h-5" aria-hidden="true" />
              <span className="font-label text-label-sm uppercase">Access Denied</span>
            </div>
            <h1 className="font-headline text-headline-lg text-near-black mb-gutter-sm">
              Administrator account required
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant mb-gutter-lg">
              Signed in as <strong>{user.email}</strong>. This area is restricted to verified
              SIDEQUEST administrators only.
            </p>
            <button
              type="button"
              onClick={() => void signOutAdmin()}
              className="px-gutter-lg py-2.5 border border-near-black text-near-black font-label text-label-lg uppercase cursor-pointer"
            >
              Sign out
            </button>
          </div>
        </div>
      </section>
    );
  }

  const filteredEvents = adminEvents.filter((e) => {
    if (eventFilter === 'unverified') return e.verificationStatus === 'Unverified';
    if (eventFilter === 'cancelled') return e.eventStatus === 'cancelled';
    if (eventFilter === 'hidden') return Boolean(e.isHidden);
    return true;
  });

  const selectedEvent = selectedEventId
    ? adminEvents.find((e) => e.id === selectedEventId)
    : null;

  return (
    <div className="bg-light-surface pb-section-md">
      <section className="bg-dark-surface text-warm-ivory border-b border-charcoal-elevated">
        <div className="max-w-[1360px] mx-auto px-gutter-md lg:px-page-margin py-section-sm">
          <div className="flex flex-wrap items-start justify-between gap-gutter-md">
            <div>
              <span className="font-label text-label-sm uppercase text-soft-warm-grey">
                Restricted Console · {user.email}
              </span>
              <h1 className="font-headline text-display-lg-mobile lg:text-headline-lg text-warm-ivory mt-1">
                Live Events Sync Monitor
              </h1>
              <p className="font-body text-body-sm text-dark-on-surface-variant mt-1">
                Firestore connectivity:{' '}
                {firestoreReachable === null
                  ? 'Checking…'
                  : firestoreReachable
                    ? 'Connected (Rules Enforced)'
                    : 'Offline / Unreachable'}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-gutter-sm">
              <button
                type="button"
                disabled={loading}
                onClick={() => void handleRunSync(undefined, false)}
                className="inline-flex items-center gap-2 px-gutter-md py-2.5 bg-deep-burgundy text-warm-ivory font-label text-label-sm uppercase cursor-pointer disabled:opacity-60"
              >
                <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
                <span>Run Full Sync</span>
              </button>
              <button
                type="button"
                disabled={loading}
                onClick={() => void handleRunSync(undefined, true)}
                className="px-gutter-md py-2.5 border border-soft-warm-grey/40 text-warm-ivory font-label text-label-sm uppercase cursor-pointer"
              >
                Urgent 72h Sync
              </button>
              <button
                type="button"
                disabled={loading || !overview}
                onClick={() => void handleSyncToFirestore()}
                className="inline-flex items-center gap-2 px-gutter-md py-2.5 border border-soft-warm-grey/40 text-warm-ivory font-label text-label-sm uppercase cursor-pointer"
              >
                <CloudUpload className="w-4 h-4" aria-hidden="true" />
                <span>Sync to Firestore</span>
              </button>
              <button
                type="button"
                onClick={() => void signOutAdmin()}
                className="px-gutter-md py-2.5 border border-soft-warm-grey/40 text-soft-warm-grey hover:text-warm-ivory font-label text-label-sm uppercase cursor-pointer"
              >
                Sign out
              </button>
            </div>
          </div>
        </div>
      </section>

      <div className="max-w-[1360px] mx-auto px-gutter-md lg:px-page-margin pt-gutter-lg space-y-gutter-xl">
        {actionMsg && (
          <div className="border border-near-black bg-ivory-elevated px-gutter-md py-3 font-body text-body-sm text-near-black flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-deep-burgundy shrink-0" aria-hidden="true" />
            <span>{actionMsg}</span>
          </div>
        )}
        {actionErr && (
          <div className="border border-deep-burgundy bg-ivory-elevated px-gutter-md py-3 font-body text-body-sm text-deep-burgundy">
            {actionErr}
          </div>
        )}

        {/* Summary KPI Strip */}
        {overview && (
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-gutter-md">
            {[
              { label: 'Total Stored', value: overview.freshness.totalEvents },
              { label: 'Upcoming / Live', value: overview.freshness.upcomingEvents },
              { label: 'Live API Events', value: overview.freshness.liveApiEvents },
              { label: 'Verified Baseline', value: overview.freshness.verifiedBaselineEvents },
              { label: 'Unverified', value: overview.freshness.unverifiedEvents },
              { label: 'Past / Cancelled', value: `${overview.freshness.pastEvents} / ${overview.freshness.cancelledEvents}` },
            ].map((stat) => (
              <div key={stat.label} className="border border-soft-warm-grey bg-ivory-elevated p-gutter-md">
                <span className="block font-label text-label-sm uppercase text-olive-ink">
                  {stat.label}
                </span>
                <span className="font-headline text-headline-md text-near-black tabular-nums">
                  {stat.value}
                </span>
              </div>
            ))}
          </div>
        )}

        {/* Sync Meta & FX Status */}
        {overview && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
            <div className="border border-soft-warm-grey bg-ivory-elevated p-gutter-lg space-y-1">
              <h2 className="font-label text-label-sm uppercase text-deep-burgundy">
                Scheduler &amp; Sync Timing
              </h2>
              <p className="font-body text-body-sm text-near-black">
                Last successful sync:{' '}
                <strong>{overview.freshness.lastSuccessfulSync ? new Date(overview.freshness.lastSuccessfulSync).toLocaleString() : 'Pending initial run'}</strong>
              </p>
              <p className="font-body text-body-sm text-olive-ink">
                Next scheduled sync:{' '}
                {overview.freshness.nextScheduledSync ? new Date(overview.freshness.nextScheduledSync).toLocaleString() : 'Scheduled via server interval'}
              </p>
              <p className="font-body text-body-sm text-olive-ink">
                General interval: every {overview.freshness.syncIntervalHours}h · Urgent 72h window: every {overview.freshness.urgentWindowMinutes}m
              </p>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => void handleDryRunTest()}
                  className="font-label text-label-sm uppercase text-deep-burgundy underline underline-offset-4 cursor-pointer"
                >
                  Run isolated lifecycle dry-run test
                </button>
              </div>
            </div>

            <div className="border border-soft-warm-grey bg-ivory-elevated p-gutter-lg space-y-1">
              <h2 className="font-label text-label-sm uppercase text-deep-burgundy">
                Currency Conversion Feed
              </h2>
              <p className="font-body text-body-sm text-near-black">
                Source: <strong>{overview.fxRates.source}</strong>
              </p>
              <p className="font-body text-body-sm text-olive-ink">
                Status:{' '}
                {overview.fxRates.available
                  ? `Live (${Object.keys(overview.fxRates.rates).length - 1} currencies, reference date ${overview.fxRates.date || 'latest'})`
                  : overview.fxRates.error || 'Unavailable — displaying original currencies only'}
              </p>
              <p className="font-body text-body-sm text-olive-ink">
                Original published currency is always shown first; approximate conversions are never fabricated.
              </p>
            </div>
          </div>
        )}

        {dryRunResult && (
          <div className="border border-near-black bg-ivory-elevated p-gutter-lg">
            <h2 className="font-label text-label-sm uppercase text-deep-burgundy mb-2">
              Pipeline Dry-Run Result: {dryRunResult.passed ? 'All Checks Passed' : 'Attention Needed'}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-gutter-sm">
              {dryRunResult.checks.map((c) => (
                <div key={c.name} className="border border-soft-warm-grey p-3 bg-light-surface">
                  <p className="font-label text-label-sm uppercase text-near-black">
                    {c.passed ? 'PASS' : 'FAIL'} · {c.name}
                  </p>
                  <p className="font-body text-body-sm text-olive-ink mt-1">{c.detail}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Providers Table */}
        {overview && (
          <section className="space-y-gutter-sm">
            <h2 className="font-headline text-headline-md text-near-black">
              Connected &amp; Configured Providers
            </h2>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-md">
              {overview.providers.map((p) => (
                <div
                  key={p.id}
                  className="border border-soft-warm-grey bg-ivory-elevated p-gutter-lg flex flex-col justify-between gap-gutter-md"
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                      <h3 className="font-headline text-headline-sm text-near-black">{p.name}</h3>
                      <span
                        className={`font-label text-label-sm uppercase px-2 py-0.5 border ${
                          p.connectionStatus === 'connected'
                            ? 'border-deep-burgundy text-deep-burgundy'
                            : p.connectionStatus === 'needs_credentials'
                              ? 'border-olive-ink/50 text-olive-ink'
                              : 'border-near-black text-near-black'
                        }`}
                      >
                        {p.connectionStatus.replace(/_/g, ' ')}
                      </span>
                    </div>
                    <p className="font-body text-body-sm text-light-on-surface-variant mb-2">
                      {p.coverageSummary}
                    </p>
                    <p className="font-label text-label-sm text-olive-ink">
                      Tier: {p.pricingTier} · Rate limit: {p.rateLimitNote}
                    </p>
                    <p className="font-label text-label-sm text-olive-ink mt-1">
                      Last run retrieved: {p.eventsRetrievedLastRun} · Errors: {p.totalErrors} · 429s: {p.rateLimitErrors}
                    </p>
                    {p.lastError && (
                      <p className="font-body text-body-sm text-deep-burgundy mt-1">
                        Last error: {p.lastError}
                      </p>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-soft-warm-grey">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => void handleToggleProvider(p)}
                        className="px-3 py-1.5 border border-near-black font-label text-label-sm uppercase cursor-pointer"
                      >
                        {p.enabled ? 'Disable' : 'Enable'}
                      </button>
                      <button
                        type="button"
                        disabled={loading}
                        onClick={() => void handleRunSync(p.id, false)}
                        className="px-3 py-1.5 bg-near-black text-warm-ivory font-label text-label-sm uppercase cursor-pointer"
                      >
                        Retry Sync
                      </button>
                    </div>
                    <label className="flex items-center gap-1.5 font-label text-label-sm uppercase text-olive-ink">
                      Every
                      <select
                        value={p.syncIntervalHours}
                        onChange={(e) => void handleIntervalChange(p, Number(e.target.value))}
                        className="border border-soft-warm-grey bg-light-surface px-2 py-1 text-near-black"
                      >
                        {[1, 2, 3, 6, 12, 24].map((h) => (
                          <option key={h} value={h}>
                            {h}h
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Recent Sync Logs */}
        {overview && (
          <section className="space-y-gutter-sm">
            <h2 className="font-headline text-headline-md text-near-black">
              Recent Sync Runs
            </h2>
            <div className="border border-soft-warm-grey bg-ivory-elevated overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[780px]">
                <thead>
                  <tr className="border-b border-soft-warm-grey bg-light-surface-container font-label text-label-sm uppercase text-olive-ink">
                    <th className="p-3">Time</th>
                    <th className="p-3">Provider</th>
                    <th className="p-3">Trigger</th>
                    <th className="p-3">Status</th>
                    <th className="p-3">Ret / Add / Upd / Dup / Exp</th>
                    <th className="p-3">Message</th>
                  </tr>
                </thead>
                <tbody className="font-body text-body-sm divide-y divide-soft-warm-grey">
                  {overview.syncLogs.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="p-4 text-olive-ink">
                        No sync runs recorded yet. Trigger &ldquo;Run Full Sync&rdquo; above.
                      </td>
                    </tr>
                  ) : (
                    overview.syncLogs.slice(0, 20).map((log) => (
                      <tr key={log.id}>
                        <td className="p-3 whitespace-nowrap tabular-nums">
                          {new Date(log.startedAt).toLocaleString()}
                        </td>
                        <td className="p-3 whitespace-nowrap font-label text-label-sm uppercase">
                          {log.providerId}
                        </td>
                        <td className="p-3 whitespace-nowrap">{log.trigger}</td>
                        <td className="p-3 whitespace-nowrap font-label text-label-sm uppercase text-deep-burgundy">
                          {log.status}
                        </td>
                        <td className="p-3 whitespace-nowrap tabular-nums">
                          {log.retrieved} / {log.added} / {log.updated} / {log.duplicatesMerged} / {log.expired}
                        </td>
                        <td className="p-3 text-light-on-surface-variant">{log.message}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* Event Records & Moderation */}
        <section className="space-y-gutter-sm">
          <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
            <h2 className="font-headline text-headline-md text-near-black">
              Event Moderation &amp; Source Audit ({filteredEvents.length})
            </h2>
            <div className="flex flex-wrap gap-1.5">
              {(['all', 'unverified', 'cancelled', 'hidden'] as const).map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setEventFilter(key)}
                  className={`px-3 py-1.5 border font-label text-label-sm uppercase cursor-pointer ${
                    eventFilter === key
                      ? 'border-deep-burgundy bg-deep-burgundy text-warm-ivory'
                      : 'border-soft-warm-grey bg-ivory-elevated text-near-black'
                  }`}
                >
                  {key}
                </button>
              ))}
            </div>
          </div>

          <div className="border border-soft-warm-grey bg-ivory-elevated overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[820px]">
              <thead>
                <tr className="border-b border-soft-warm-grey bg-light-surface-container font-label text-label-sm uppercase text-olive-ink">
                  <th className="p-3">Event</th>
                  <th className="p-3">Source</th>
                  <th className="p-3">Dates</th>
                  <th className="p-3">Status</th>
                  <th className="p-3">Actions</th>
                </tr>
              </thead>
              <tbody className="font-body text-body-sm divide-y divide-soft-warm-grey">
                {filteredEvents.map((ev) => (
                  <tr key={ev.id} className={ev.isHidden ? 'opacity-60' : ''}>
                    <td className="p-3">
                      <button
                        type="button"
                        onClick={() => setSelectedEventId(selectedEventId === ev.id ? null : ev.id)}
                        className="text-left font-bold text-near-black hover:text-deep-burgundy cursor-pointer"
                      >
                        {ev.title}
                      </button>
                      <div className="font-label text-label-sm text-olive-ink">
                        {ev.city}, {ev.country}
                      </div>
                    </td>
                    <td className="p-3 font-label text-label-sm uppercase">
                      {ev.sourceName || 'sidequest-verified'}
                    </td>
                    <td className="p-3 whitespace-nowrap">{ev.dateDisplay}</td>
                    <td className="p-3 whitespace-nowrap">
                      <span className="font-label text-label-sm uppercase px-1.5 py-0.5 border border-soft-warm-grey">
                        {ev.verificationStatus} · {ev.eventStatus || 'scheduled'}
                      </span>
                    </td>
                    <td className="p-3 whitespace-nowrap">
                      <div className="flex items-center gap-1.5">
                        {ev.verificationStatus === 'Unverified' && (
                          <button
                            type="button"
                            onClick={() =>
                              void handleUpdateEvent(ev.id, { verificationStatus: 'Verified' })
                            }
                            className="px-2 py-1 border border-deep-burgundy text-deep-burgundy font-label text-label-sm uppercase cursor-pointer"
                          >
                            Verify
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            void handleUpdateEvent(ev.id, { isHidden: !ev.isHidden })
                          }
                          aria-label={ev.isHidden ? 'Unhide event' : 'Hide event'}
                          className="p-1.5 border border-soft-warm-grey cursor-pointer"
                        >
                          {ev.isHidden ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDeleteEvent(ev.id)}
                          aria-label="Delete event"
                          className="p-1.5 border border-soft-warm-grey text-deep-burgundy cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {selectedEvent && (
            <div className="border border-near-black bg-ivory-elevated p-gutter-lg space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="font-headline text-headline-sm text-near-black">
                  Source Audit: {selectedEvent.title}
                </h3>
                <button
                  type="button"
                  onClick={() => setSelectedEventId(null)}
                  className="font-label text-label-sm uppercase text-olive-ink cursor-pointer"
                >
                  Close
                </button>
              </div>
              <p className="font-body text-body-sm text-olive-ink">
                Official URL:{' '}
                <a
                  href={selectedEvent.officialUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-deep-burgundy underline"
                >
                  {selectedEvent.officialUrl}
                </a>
              </p>
              <p className="font-label text-label-sm uppercase text-olive-ink">
                Source References ({selectedEvent.sourceReferences?.length || 0})
              </p>
              <ul className="font-body text-body-sm list-disc pl-5 space-y-0.5">
                {(selectedEvent.sourceReferences || []).map((r, idx) => (
                  <li key={`${r.provider}-${r.providerEventId}-${idx}`}>
                    <strong>{r.provider}</strong> ({r.role}) — ID: {r.providerEventId} — checked{' '}
                    {new Date(r.fetchedAt).toLocaleString()}
                  </li>
                ))}
              </ul>
              <p className="font-label text-label-sm uppercase text-olive-ink pt-2">
                Change History ({selectedEvent.changeHistory?.length || 0})
              </p>
              {(selectedEvent.changeHistory || []).length === 0 ? (
                <p className="font-body text-body-sm text-olive-ink">No field changes recorded yet.</p>
              ) : (
                <ul className="font-body text-body-sm list-disc pl-5 space-y-0.5">
                  {selectedEvent.changeHistory?.map((c, idx) => (
                    <li key={`${c.at}-${idx}`}>
                      {new Date(c.at).toLocaleString()} · <strong>{c.field}</strong>: &ldquo;{c.from}&rdquo; → &ldquo;{c.to}&rdquo; ({c.source})
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
