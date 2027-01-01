"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Activity,
  Building2,
  CalendarDays,
  CheckCircle2,
  Crown,
  Download,
  Flag,
  HardDrive,
  Image as ImageIcon,
  LogOut,
  Mail,
  Phone,
  QrCode,
  RefreshCw,
  ScanFace,
  Search,
  ShieldAlert,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import { AdminShell, type AdminSection } from "@/components/AdminShell";
import { BRAND, isPlatformAdminEmail } from "@/config/brand";
import { useAuth } from "@/lib/auth/AuthContext";
import {
  fetchPlatformSnapshot,
  type PlatformSnapshot,
} from "@/lib/repositories/firebase/admin-queries";
import type { EventStatus, Studio } from "@/lib/domain/types";
import {
  EVENT_STATUS_FLOW,
  EVENT_STATUS_LABELS,
  ROLE_LABELS,
} from "@/lib/domain/permissions";
import { formatBytes, formatDate, formatDateTime } from "@/lib/utils";

function daysAgo(iso: string | undefined): number {
  if (!iso) return 9999;
  const ms = Date.now() - new Date(iso).getTime();
  return Math.max(0, ms / (1000 * 60 * 60 * 24));
}

function downloadCsv(
  filename: string,
  headers: string[],
  rows: (string | number)[][]
) {
  const escape = (v: string | number) =>
    `"${String(v ?? "").replace(/"/g, '""')}"`;
  const csv = [
    headers.map(escape).join(","),
    ...rows.map((r) => r.map(escape).join(",")),
  ].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export default function AdminPage() {
  const {
    firebaseUser,
    loading: authLoading,
    signIn,
    signInWithGoogle,
    signOut,
  } = useAuth();
  const isAdmin = isPlatformAdminEmail(firebaseUser?.email);

  // Inline Owner Login state (keeps /admin 100% standalone from studio /login)
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loginBusy, setLoginBusy] = useState(false);

  const [section, setSection] = useState<AdminSection>("overview");
  const [data, setData] = useState<PlatformSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [selectedStudio, setSelectedStudio] = useState<Studio | null>(null);

  const loadSnapshot = useCallback(
    async (isRefresh = false) => {
      if (!isAdmin) {
        setLoading(false);
        return;
      }
      setError(null);
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      try {
        const snap = await fetchPlatformSnapshot();
        setData(snap);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Could not load platform analytics. Ensure your owner email is verified."
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [isAdmin]
  );

  useEffect(() => {
    if (!authLoading) loadSnapshot(false);
  }, [authLoading, loadSnapshot]);

  const handleOwnerSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    setLoginBusy(true);
    try {
      await signIn(loginEmail, loginPassword);
    } catch (err) {
      setLoginError(err instanceof Error ? err.message : "Sign-in failed.");
    } finally {
      setLoginBusy(false);
    }
  };

  const handleOwnerGoogle = async () => {
    setLoginError(null);
    setLoginBusy(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      setLoginError(
        err instanceof Error ? err.message : "Google sign-in failed."
      );
    } finally {
      setLoginBusy(false);
    }
  };

  const stats = useMemo(() => {
    if (!data) return null;

    const lastActivityByUser = new Map<string, string>();
    const lastActivityByStudio = new Map<string, string>();
    const actions7dByStudio = new Map<string, number>();

    const touch = (map: Map<string, string>, key: string, ts?: string) => {
      if (!key || !ts) return;
      const cur = map.get(key);
      if (!cur || ts > cur) map.set(key, ts);
    };

    for (const u of data.users)
      touch(lastActivityByUser, u.id, u.updated_at || u.created_at);
    for (const s of data.studios)
      touch(lastActivityByStudio, s.id, s.updated_at || s.created_at);
    for (const e of data.events)
      touch(lastActivityByStudio, e.studio_id, e.updated_at || e.created_at);
    for (const l of data.auditLogs) {
      touch(lastActivityByUser, l.actor_user_id, l.created_at);
      touch(lastActivityByStudio, l.studio_id, l.created_at);
      if (daysAgo(l.created_at) <= 7) {
        actions7dByStudio.set(
          l.studio_id,
          (actions7dByStudio.get(l.studio_id) ?? 0) + 1
        );
      }
    }

    const dauUsers = data.users.filter(
      (u) => daysAgo(lastActivityByUser.get(u.id)) <= 1
    ).length;
    const wauUsers = data.users.filter(
      (u) => daysAgo(lastActivityByUser.get(u.id)) <= 7
    ).length;
    const mauUsers = data.users.filter(
      (u) => daysAgo(lastActivityByUser.get(u.id)) <= 30
    ).length;

    const dauStudios = data.studios.filter(
      (s) => daysAgo(lastActivityByStudio.get(s.id)) <= 1
    ).length;
    const wauStudios = data.studios.filter(
      (s) => daysAgo(lastActivityByStudio.get(s.id)) <= 7
    ).length;
    const mauStudios = data.studios.filter(
      (s) => daysAgo(lastActivityByStudio.get(s.id)) <= 30
    ).length;

    const totalStorageBytes = data.mediaAssets.reduce(
      (sum, m) => sum + (m.size_bytes || 0),
      0
    );
    const activeQrCount = data.eventQrs.filter((q) => q.is_active).length;
    const publishedCount = data.aiResults.filter(
      (a) => a.published_to_gallery
    ).length;
    const openReportsCount = data.matchReports.filter(
      (r) => r.status === "open"
    ).length;
    const optedInConsents = data.consents.filter((c) => c.consent_given).length;

    // Adoption / Conversion Funnel across studios
    const studiosWithEvents = new Set(data.events.map((e) => e.studio_id)).size;
    const studiosWithUploads = new Set(data.mediaAssets.map((m) => m.studio_id))
      .size;
    const studiosWithQr = new Set(data.eventQrs.map((q) => q.studio_id)).size;
    const studiosWithAi = new Set(data.aiResults.map((a) => a.studio_id)).size;
    const studiosWithConsents = new Set(data.consents.map((c) => c.studio_id))
      .size;

    const totalStudios = Math.max(1, data.studios.length);
    const funnel = [
      { label: "Signed Up (Studios)", count: data.studios.length, pct: 100 },
      {
        label: "Created Event",
        count: studiosWithEvents,
        pct: Math.round((studiosWithEvents / totalStudios) * 100),
      },
      {
        label: "Uploaded Photos",
        count: studiosWithUploads,
        pct: Math.round((studiosWithUploads / totalStudios) * 100),
      },
      {
        label: "Generated Guest QR",
        count: studiosWithQr,
        pct: Math.round((studiosWithQr / totalStudios) * 100),
      },
      {
        label: "Ran AI Photo Scan",
        count: studiosWithAi,
        pct: Math.round((studiosWithAi / totalStudios) * 100),
      },
      {
        label: "Received Guest Face Consent",
        count: studiosWithConsents,
        pct: Math.round((studiosWithConsents / totalStudios) * 100),
      },
    ];

    const avgEventsPerStudio = data.studios.length
      ? (data.events.length / data.studios.length).toFixed(1)
      : "0";
    const avgPhotosPerEvent = data.events.length
      ? (data.mediaAssets.length / data.events.length).toFixed(1)
      : "0";
    const avgTeamPerStudio = data.studios.length
      ? (
          data.memberships.filter((m) => m.status === "active").length /
          data.studios.length
        ).toFixed(1)
      : "0";

    // Daily activity buckets (last 14 days)
    const dailyBuckets: {
      label: string;
      dateKey: string;
      actions: number;
      uploads: number;
      consents: number;
    }[] = [];
    for (let i = 13; i >= 0; i--) {
      const d = new Date(Date.now() - i * 86400 * 1000);
      const dateKey = d.toISOString().slice(0, 10);
      const label = d.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
      });
      dailyBuckets.push({
        label,
        dateKey,
        actions: data.auditLogs.filter(
          (l) => (l.created_at || "").slice(0, 10) === dateKey
        ).length,
        uploads: data.mediaAssets.filter(
          (m) => (m.created_at || "").slice(0, 10) === dateKey
        ).length,
        consents: data.consents.filter(
          (c) => (c.created_at || "").slice(0, 10) === dateKey
        ).length,
      });
    }

    const eventsByStatus = EVENT_STATUS_FLOW.map((status: EventStatus) => ({
      status,
      label: EVENT_STATUS_LABELS[status],
      count: data.events.filter((e) => e.status === status).length,
    }));

    // Enriched Studio CRM rows with usage frequency & feature adoption
    const studioRows = data.studios
      .map((s) => {
        const sEvents = data.events.filter((e) => e.studio_id === s.id);
        const sMedia = data.mediaAssets.filter((m) => m.studio_id === s.id);
        const sQrs = data.eventQrs.filter((q) => q.studio_id === s.id);
        const sAi = data.aiResults.filter((a) => a.studio_id === s.id);
        const sConsents = data.consents.filter((c) => c.studio_id === s.id);
        const sMembers = data.memberships.filter(
          (m) => m.studio_id === s.id && m.status === "active"
        );
        const storageUsed = sMedia.reduce(
          (acc, m) => acc + (m.size_bytes || 0),
          0
        );
        const lastActive = lastActivityByStudio.get(s.id) ?? s.updated_at;
        const dAgo = daysAgo(lastActive);
        const actions7d = actions7dByStudio.get(s.id) ?? 0;
        const frequency: "Daily" | "Weekly" | "Occasional" | "Dormant" =
          dAgo <= 1 && actions7d >= 3
            ? "Daily"
            : dAgo <= 7
            ? "Weekly"
            : dAgo <= 30
            ? "Occasional"
            : "Dormant";
        const owner = data.users.find((u) => u.id === s.owner_user_id);

        return {
          studio: s,
          ownerName: owner?.display_name ?? "Owner",
          ownerEmail: owner?.email ?? s.contact_email,
          eventsCount: sEvents.length,
          photosCount: sMedia.length,
          activeQrCount: sQrs.filter((q) => q.is_active).length,
          aiScannedCount: sAi.length,
          consentsCount: sConsents.length,
          storageUsed,
          teamCount: sMembers.length,
          actions7d,
          lastActive,
          frequency,
          features: {
            events: sEvents.length > 0,
            uploads: sMedia.length > 0,
            qr: sQrs.length > 0,
            ai: sAi.length > 0,
            consent: sConsents.length > 0,
          },
        };
      })
      .sort((a, b) => (b.lastActive || "").localeCompare(a.lastActive || ""));

    const userRows = data.users
      .map((u) => {
        const mems = data.memberships.filter(
          (m) => m.user_id === u.id && m.status === "active"
        );
        const lastActive = lastActivityByUser.get(u.id) ?? u.updated_at;
        return {
          user: u,
          studiosCount: mems.length,
          roles:
            Array.from(new Set(mems.map((m) => ROLE_LABELS[m.role]))).join(
              ", "
            ) || "No studio yet",
          lastActive,
          isActive7d: daysAgo(lastActive) <= 7,
        };
      })
      .sort((a, b) => (b.lastActive || "").localeCompare(a.lastActive || ""));

    return {
      dauUsers,
      wauUsers,
      mauUsers,
      dauStudios,
      wauStudios,
      mauStudios,
      totalStorageBytes,
      activeQrCount,
      publishedCount,
      openReportsCount,
      optedInConsents,
      funnel,
      avgEventsPerStudio,
      avgPhotosPerEvent,
      avgTeamPerStudio,
      dailyBuckets,
      eventsByStatus,
      studioRows,
      userRows,
    };
  }, [data]);

  // 1. Auth Loading
  if (authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-950 text-slate-300">
        <div className="flex flex-col items-center gap-3">
          <div className="h-7 w-7 animate-spin rounded-full border-2 border-slate-700 border-t-amber-400" />
          <p className="text-xs">Opening Owner Console...</p>
        </div>
      </div>
    );
  }

  // 2. Standalone Owner Sign-In Gate (completely separate from Studio UI)
  if (!firebaseUser) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-950 px-4 py-12 text-slate-100">
        <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-8 shadow-2xl">
          <div className="flex flex-col items-center text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-amber-500 text-slate-950 shadow-lg">
              <Crown className="h-6 w-6" />
            </div>
            <h1 className="mt-4 text-2xl font-bold tracking-tight text-white">
              {BRAND.name} Owner Portal
            </h1>
            <p className="mt-1 text-xs text-slate-400">
              Private SaaS analytics &amp; studio usage CRM — authorized owner only
            </p>
          </div>

          {loginError && (
            <div className="mt-5 rounded-lg bg-rose-500/10 p-3 text-xs text-rose-300 ring-1 ring-rose-500/30">
              {loginError}
            </div>
          )}

          <form onSubmit={handleOwnerSignIn} className="mt-6 space-y-4">
            <div>
              <label
                htmlFor="admin-email"
                className="mb-1 block text-xs font-medium text-slate-300"
              >
                Owner email
              </label>
              <input
                id="admin-email"
                type="email"
                autoComplete="email"
                required
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                placeholder="owner@lensflow.app"
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-500/20"
              />
            </div>
            <div>
              <label
                htmlFor="admin-pass"
                className="mb-1 block text-xs font-medium text-slate-300"
              >
                Password
              </label>
              <input
                id="admin-pass"
                type="password"
                autoComplete="current-password"
                required
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-500/20"
              />
            </div>
            <button
              type="submit"
              disabled={loginBusy}
              className="w-full rounded-lg bg-amber-500 px-4 py-2.5 text-sm font-semibold text-slate-950 transition-colors hover:bg-amber-400 disabled:bg-amber-500/50"
            >
              {loginBusy ? "Signing in..." : "Sign in to Owner Console"}
            </button>
          </form>

          <div className="my-5 flex items-center gap-3 text-[11px] text-slate-500">
            <div className="h-px flex-1 bg-slate-800" /> OR{" "}
            <div className="h-px flex-1 bg-slate-800" />
          </div>

          <button
            onClick={handleOwnerGoogle}
            disabled={loginBusy}
            className="w-full rounded-lg border border-slate-700 bg-slate-800 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-slate-700"
          >
            Continue with Google
          </button>

          <div className="mt-6 text-center">
            <Link
              href="/"
              className="text-xs text-slate-500 hover:text-slate-300"
            >
              ← Back to {BRAND.name} home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // 3. Non-Owner Blocked Gate
  if (!isAdmin) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-950 px-4 text-slate-100">
        <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-8 text-center">
          <ShieldAlert className="mx-auto h-10 w-10 text-rose-400" />
          <h1 className="mt-4 text-lg font-bold text-white">
            Owner-Only Access
          </h1>
          <p className="mt-2 text-sm text-slate-400">
            Signed in as <code>{firebaseUser.email}</code>. This console is
            strictly reserved for the {BRAND.name} platform owner.
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Link
              href="/dashboard"
              className="rounded-lg bg-slate-800 px-4 py-2 text-xs font-medium text-white hover:bg-slate-700"
            >
              Go to Studio App
            </Link>
            <button
              onClick={() => signOut()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-4 py-2 text-xs font-medium text-white hover:bg-rose-500"
            >
              <LogOut className="h-3.5 w-3.5" /> Sign out
            </button>
          </div>
        </div>
      </div>
    );
  }

  const q = search.trim().toLowerCase();
  const filteredStudios = (stats?.studioRows ?? []).filter(
    (r) =>
      !q ||
      r.studio.name.toLowerCase().includes(q) ||
      r.studio.slug.toLowerCase().includes(q) ||
      r.ownerEmail.toLowerCase().includes(q)
  );
  const filteredUsers = (stats?.userRows ?? []).filter(
    (r) =>
      !q ||
      r.user.display_name.toLowerCase().includes(q) ||
      r.user.email.toLowerCase().includes(q)
  );
  const maxDaily = Math.max(
    1,
    ...(stats?.dailyBuckets.map((b) =>
      Math.max(b.actions, b.uploads, b.consents)
    ) ?? [1])
  );
  const maxStatus = Math.max(
    1,
    ...(stats?.eventsByStatus.map((s) => s.count) ?? [1])
  );

  const exportStudiosCsv = () => {
    if (!stats) return;
    downloadCsv(
      `lensflow-studios-crm-${new Date().toISOString().slice(0, 10)}.csv`,
      [
        "Studio Name",
        "Slug",
        "Owner",
        "Owner Email",
        "Phone",
        "Usage Frequency",
        "Actions (7d)",
        "Events",
        "Photos",
        "Active QRs",
        "AI Scanned",
        "Guest Consents",
        "Storage (Bytes)",
        "Team",
        "Last Active",
      ],
      stats.studioRows.map((r) => [
        r.studio.name,
        r.studio.slug,
        r.ownerName,
        r.ownerEmail,
        r.studio.contact_phone ?? "",
        r.frequency,
        r.actions7d,
        r.eventsCount,
        r.photosCount,
        r.activeQrCount,
        r.aiScannedCount,
        r.consentsCount,
        r.storageUsed,
        r.teamCount,
        r.lastActive,
      ])
    );
  };

  const exportUsersCsv = () => {
    if (!stats) return;
    downloadCsv(
      `lensflow-users-crm-${new Date().toISOString().slice(0, 10)}.csv`,
      [
        "Name",
        "Email",
        "Verified",
        "Studios",
        "Roles",
        "Active (7d)",
        "Last Active",
        "Joined",
      ],
      stats.userRows.map((r) => [
        r.user.display_name,
        r.user.email,
        r.user.email_verified ? "Yes" : "No",
        r.studiosCount,
        r.roles,
        r.isActive7d ? "Yes" : "No",
        r.lastActive,
        r.user.created_at,
      ])
    );
  };

  return (
    <AdminShell activeSection={section} onSelectSection={setSection}>
      {/* Top Bar */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">
            {section === "overview" && "Studio Usage Analytics"}
            {section === "engagement" && "Feature Adoption & Usage Funnel"}
            {section === "studios" && "Studios CRM Directory"}
            {section === "users" && "Users CRM Directory"}
            {section === "activity" && "Live Platform Activity"}
            {section === "privacy" && "Guest Consents & Reports"}
          </h1>
          <p className="mt-1 text-xs text-slate-400">
            Track how photography studios regularly use {BRAND.name} across events, uploads, QR galleries &amp; AI matching.
            {data && ` · Updated ${formatDateTime(data.fetchedAt)}`}
          </p>
        </div>

        <button
          onClick={() => loadSnapshot(true)}
          disabled={refreshing}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-medium text-slate-200 hover:bg-slate-800 disabled:opacity-60"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`} />
          {refreshing ? "Refreshing..." : "Refresh Data"}
        </button>
      </div>

      {error && (
        <div className="mt-4 rounded-lg bg-rose-500/10 p-3 text-xs text-rose-300 ring-1 ring-rose-500/30 break-words [overflow-wrap:anywhere]">
          {error}
        </div>
      )}

      {loading ? (
        <div className="flex min-h-[40vh] flex-col items-center justify-center gap-3 text-slate-400">
          <div className="h-7 w-7 animate-spin rounded-full border-2 border-slate-700 border-t-amber-400" />
          <p className="text-xs">Loading live SaaS usage metrics...</p>
        </div>
      ) : !data || !stats ? null : (
        <div className="mt-6 space-y-6">
          {/* USAGE OVERVIEW */}
          {section === "overview" && (
            <>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {[
                  {
                    label: "Active Studios (DAU / WAU / MAU)",
                    value: `${stats.dauStudios} / ${stats.wauStudios} / ${stats.mauStudios}`,
                    sub: `${data.studios.length} total studio tenant(s)`,
                    icon: Building2,
                    color: "text-amber-400",
                  },
                  {
                    label: "Active Users (DAU / WAU / MAU)",
                    value: `${stats.dauUsers} / ${stats.wauUsers} / ${stats.mauUsers}`,
                    sub: `${data.users.length} signed-up user(s)`,
                    icon: Users,
                    color: "text-indigo-400",
                  },
                  {
                    label: "Events & Active QRs",
                    value: String(data.events.length),
                    sub: `${stats.activeQrCount} live QR · avg ${stats.avgEventsPerStudio}/studio`,
                    icon: CalendarDays,
                    color: "text-sky-400",
                  },
                  {
                    label: "Cloud Photos & Storage",
                    value: String(data.mediaAssets.length),
                    sub: `${formatBytes(stats.totalStorageBytes)} · avg ${stats.avgPhotosPerEvent}/event`,
                    icon: ImageIcon,
                    color: "text-emerald-400",
                  },
                ].map(({ label, value, sub, icon: Icon, color }) => (
                  <div
                    key={label}
                    className="rounded-2xl border border-slate-800 bg-slate-900 p-5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-slate-400">
                        {label}
                      </span>
                      <Icon className={`h-4 w-4 ${color}`} />
                    </div>
                    <p className="mt-2.5 text-2xl font-bold text-white">
                      {value}
                    </p>
                    <p className="mt-1 text-[11px] text-slate-500">{sub}</p>
                  </div>
                ))}
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span>Guest Face Consents</span>
                    <ScanFace className="h-4 w-4 text-indigo-400" />
                  </div>
                  <p className="mt-2 text-2xl font-bold text-indigo-300">
                    {stats.optedInConsents}
                  </p>
                  <p className="mt-1 text-[11px] text-slate-500">
                    Real guest face-matching sessions logged
                  </p>
                </div>
                <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span>AI-Published Photos</span>
                    <Sparkles className="h-4 w-4 text-amber-400" />
                  </div>
                  <p className="mt-2 text-2xl font-bold text-amber-300">
                    {stats.publishedCount}
                  </p>
                  <p className="mt-1 text-[11px] text-slate-500">
                    Avg team size: {stats.avgTeamPerStudio} per studio
                  </p>
                </div>
                <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span>Open Guest Reports</span>
                    <Flag className="h-4 w-4 text-rose-400" />
                  </div>
                  <p className="mt-2 text-2xl font-bold text-white">
                    {stats.openReportsCount}
                  </p>
                  <p className="mt-1 text-[11px] text-slate-500">
                    {formatBytes(stats.totalStorageBytes)} total cloud storage used
                  </p>
                </div>
              </div>

              <div className="grid gap-6 lg:grid-cols-2">
                <div className="rounded-2xl border border-slate-800 bg-slate-900 p-6">
                  <h2 className="text-sm font-semibold text-white">
                    14-Day Regular Usage Trend
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-400">
                    Studio actions, photo uploads &amp; guest face consents per day.
                  </p>
                  <div className="mt-5 flex h-44 items-end gap-1.5">
                    {stats.dailyBuckets.map((b) => (
                      <div
                        key={b.dateKey}
                        className="flex flex-1 flex-col items-center justify-end h-full"
                        title={`${b.label}: ${b.actions} actions, ${b.uploads} uploads, ${b.consents} consents`}
                      >
                        <div className="flex w-full items-end justify-center gap-0.5 h-full">
                          <div
                            className="w-2 rounded-t bg-amber-400"
                            style={{
                              height: `${Math.max(4, Math.round((b.actions / maxDaily) * 100))}%`,
                            }}
                          />
                          {b.uploads > 0 && (
                            <div
                              className="w-2 rounded-t bg-emerald-400"
                              style={{
                                height: `${Math.max(4, Math.round((b.uploads / maxDaily) * 100))}%`,
                              }}
                            />
                          )}
                          {b.consents > 0 && (
                            <div
                              className="w-2 rounded-t bg-indigo-400"
                              style={{
                                height: `${Math.max(4, Math.round((b.consents / maxDaily) * 100))}%`,
                              }}
                            />
                          )}
                        </div>
                        <span className="mt-1 text-[9px] text-slate-500">
                          {b.label.slice(0, 2)}
                        </span>
                      </div>
                    ))}
                  </div>
                  <div className="mt-3 flex flex-wrap gap-4 text-[11px] text-slate-400">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-sm bg-amber-400" /> Studio Actions
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-sm bg-emerald-400" /> Uploads
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-sm bg-indigo-400" /> Guest Consents
                    </span>
                  </div>
                </div>

                <div className="rounded-2xl border border-slate-800 bg-slate-900 p-6">
                  <h2 className="text-sm font-semibold text-white">
                    Events by Lifecycle Stage
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-400">
                    Where active studios spend their time in the workflow.
                  </p>
                  <div className="mt-5 space-y-3">
                    {stats.eventsByStatus.map((s) => (
                      <div key={s.status} className="space-y-1">
                        <div className="flex justify-between text-xs">
                          <span className="text-slate-300">{s.label}</span>
                          <span className="font-semibold text-white">{s.count}</span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
                          <div
                            className="h-full rounded-full bg-amber-400"
                            style={{ width: `${(s.count / maxStatus) * 100}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </>
          )}

          {/* ADOPTION & FUNNEL */}
          {section === "engagement" && (
            <div className="grid gap-6 lg:grid-cols-2">
              <div className="rounded-2xl border border-slate-800 bg-slate-900 p-6">
                <h2 className="text-base font-semibold text-white">
                  Studio Adoption Funnel
                </h2>
                <p className="mt-1 text-xs text-slate-400">
                  Percentage of signed-up studios regularly adopting each LensFlow stage.
                </p>
                <div className="mt-6 space-y-4">
                  {stats.funnel.map((step) => (
                    <div key={step.label} className="space-y-1.5">
                      <div className="flex justify-between text-xs">
                        <span className="font-medium text-slate-200">{step.label}</span>
                        <span className="font-semibold text-amber-300">
                          {step.count} ({step.pct}%)
                        </span>
                      </div>
                      <div className="h-3 w-full overflow-hidden rounded-full bg-slate-800">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-amber-400"
                          style={{ width: `${step.pct}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl border border-slate-800 bg-slate-900 p-6">
                <h2 className="text-base font-semibold text-white">
                  Usage Frequency per Studio
                </h2>
                <p className="mt-1 text-xs text-slate-400">
                  Based on rolling 7-day &amp; 30-day studio activity logs.
                </p>
                <div className="mt-5 space-y-3">
                  {stats.studioRows.map((r) => (
                    <div
                      key={r.studio.id}
                      className="rounded-xl border border-slate-800 bg-slate-950 p-4"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <p className="text-sm font-semibold text-white">
                            {r.studio.name}
                          </p>
                          <p className="text-[11px] text-slate-400">
                            {r.actions7d} action(s) in 7d · Last active {formatDate(r.lastActive)}
                          </p>
                        </div>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                            r.frequency === "Daily"
                              ? "bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-500/30"
                              : r.frequency === "Weekly"
                              ? "bg-amber-500/15 text-amber-300 ring-1 ring-amber-500/30"
                              : "bg-slate-800 text-slate-400"
                          }`}
                        >
                          {r.frequency}
                        </span>
                      </div>
                      <div className="mt-3 flex flex-wrap gap-1.5 text-[10px]">
                        {(
                          [
                            ["Events", r.features.events],
                            ["Uploads", r.features.uploads],
                            ["QR Active", r.features.qr],
                            ["AI Scan", r.features.ai],
                            ["Face Consent", r.features.consent],
                          ] as [string, boolean][]
                        ).map(([label, used]) => (
                          <span
                            key={label}
                            className={`inline-flex items-center gap-1 rounded px-2 py-0.5 font-medium ${
                              used
                                ? "bg-indigo-500/15 text-indigo-300"
                                : "bg-slate-800/70 text-slate-500"
                            }`}
                          >
                            {used && <CheckCircle2 className="h-2.5 w-2.5" />}
                            {label}
                          </span>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* STUDIOS CRM */}
          {section === "studios" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="relative w-full sm:w-72">
                  <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
                  <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search studio name, slug, email..."
                    className="w-full rounded-lg border border-slate-700 bg-slate-900 py-2 pl-9 pr-3 text-sm text-white placeholder:text-slate-500 focus:border-amber-500 focus:outline-none"
                  />
                </div>
                <button
                  onClick={exportStudiosCsv}
                  className="inline-flex items-center gap-2 rounded-lg bg-amber-500 px-3.5 py-2 text-xs font-semibold text-slate-950 hover:bg-amber-400"
                >
                  <Download className="h-3.5 w-3.5" /> Export Studios CSV
                </button>
              </div>

              <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-slate-800 bg-slate-950/60 text-[11px] font-semibold uppercase text-slate-400">
                      <tr>
                        <th className="px-4 py-3">Studio</th>
                        <th className="px-4 py-3">Owner</th>
                        <th className="px-4 py-3">Usage</th>
                        <th className="px-4 py-3">Frequency</th>
                        <th className="px-4 py-3">Last Active</th>
                        <th className="px-4 py-3">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800">
                      {filteredStudios.map((r) => (
                        <tr key={r.studio.id} className="hover:bg-slate-800/40">
                          <td className="px-4 py-3">
                            <p className="font-semibold text-white">{r.studio.name}</p>
                            <p className="text-[11px] text-slate-400">
                              /{r.studio.slug} · {r.studio.currency} · {r.teamCount} member(s)
                            </p>
                          </td>
                          <td className="px-4 py-3">
                            <p className="text-xs font-medium text-slate-200">{r.ownerName}</p>
                            <p className="text-[11px] text-slate-400">{r.ownerEmail}</p>
                          </td>
                          <td className="px-4 py-3 text-xs text-slate-300">
                            {r.eventsCount} events · {r.photosCount} photos
                            <div className="text-[11px] text-slate-500">
                              {formatBytes(r.storageUsed)} · {r.consentsCount} consents
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                                r.frequency === "Daily"
                                  ? "bg-emerald-500/15 text-emerald-300"
                                  : r.frequency === "Weekly"
                                  ? "bg-amber-500/15 text-amber-300"
                                  : "bg-slate-800 text-slate-400"
                              }`}
                            >
                              {r.frequency}
                            </span>
                          </td>
                          <td className="whitespace-nowrap px-4 py-3 text-xs text-slate-400">
                            {formatDate(r.lastActive)}
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2">
                              <a
                                href={`mailto:${r.ownerEmail}`}
                                className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-amber-400"
                                title="Email owner"
                              >
                                <Mail className="h-3.5 w-3.5" />
                              </a>
                              {r.studio.contact_phone && (
                                <a
                                  href={`tel:${r.studio.contact_phone}`}
                                  className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-emerald-400"
                                  title="Call studio"
                                >
                                  <Phone className="h-3.5 w-3.5" />
                                </a>
                              )}
                              <button
                                onClick={() => setSelectedStudio(r.studio)}
                                className="text-xs font-medium text-amber-400 hover:underline"
                              >
                                Details
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {selectedStudio && (
                <div className="rounded-2xl border border-amber-500/30 bg-slate-900 p-5">
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="text-base font-bold text-white">
                        {selectedStudio.name}
                      </h3>
                      <p className="text-xs text-slate-400">
                        Joined {formatDate(selectedStudio.created_at)} ·{" "}
                        {selectedStudio.contact_email}
                      </p>
                    </div>
                    <button
                      onClick={() => setSelectedStudio(null)}
                      className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                  <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {data.events
                      .filter((e) => e.studio_id === selectedStudio.id)
                      .map((ev) => (
                        <div
                          key={ev.id}
                          className="rounded-xl border border-slate-800 bg-slate-950 p-3 text-xs"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="truncate font-semibold text-white">
                              {ev.name}
                            </span>
                            <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-amber-300">
                              {EVENT_STATUS_LABELS[ev.status]}
                            </span>
                          </div>
                          <p className="mt-1 text-slate-400">
                            {ev.event_type} · {formatDate(ev.event_date)} · {ev.media_count} photos
                          </p>
                        </div>
                      ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* USERS CRM */}
          {section === "users" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="relative w-full sm:w-72">
                  <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
                  <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search user name or email..."
                    className="w-full rounded-lg border border-slate-700 bg-slate-900 py-2 pl-9 pr-3 text-sm text-white placeholder:text-slate-500 focus:border-amber-500 focus:outline-none"
                  />
                </div>
                <button
                  onClick={exportUsersCsv}
                  className="inline-flex items-center gap-2 rounded-lg bg-amber-500 px-3.5 py-2 text-xs font-semibold text-slate-950 hover:bg-amber-400"
                >
                  <Download className="h-3.5 w-3.5" /> Export Users CSV
                </button>
              </div>

              <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-slate-800 bg-slate-950/60 text-[11px] font-semibold uppercase text-slate-400">
                      <tr>
                        <th className="px-4 py-3">User</th>
                        <th className="px-4 py-3">Verified</th>
                        <th className="px-4 py-3">Studios / Role</th>
                        <th className="px-4 py-3">Activity</th>
                        <th className="px-4 py-3">Joined</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800">
                      {filteredUsers.map((r) => (
                        <tr key={r.user.id} className="hover:bg-slate-800/40">
                          <td className="px-4 py-3">
                            <p className="font-semibold text-white">{r.user.display_name}</p>
                            <p className="text-[11px] text-slate-400">{r.user.email}</p>
                          </td>
                          <td className="px-4 py-3 text-xs">
                            <span
                              className={`rounded-full px-2 py-0.5 font-medium ${
                                r.user.email_verified
                                  ? "bg-emerald-500/15 text-emerald-300"
                                  : "bg-amber-500/15 text-amber-300"
                              }`}
                            >
                              {r.user.email_verified ? "Verified" : "Pending"}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-xs text-slate-300">
                            {r.studiosCount} studio(s) · {r.roles}
                          </td>
                          <td className="px-4 py-3 text-xs">
                            <span
                              className={`rounded-full px-2 py-0.5 font-medium ${
                                r.isActive7d
                                  ? "bg-emerald-500/15 text-emerald-300"
                                  : "bg-slate-800 text-slate-400"
                              }`}
                            >
                              {r.isActive7d ? "Active (7d)" : formatDate(r.lastActive)}
                            </span>
                          </td>
                          <td className="whitespace-nowrap px-4 py-3 text-xs text-slate-400">
                            {formatDate(r.user.created_at)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* LIVE ACTIVITY */}
          {section === "activity" && (
            <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-800 bg-slate-950/60 text-[11px] font-semibold uppercase text-slate-400">
                    <tr>
                      <th className="px-4 py-3">Time</th>
                      <th className="px-4 py-3">Action</th>
                      <th className="px-4 py-3">Actor</th>
                      <th className="px-4 py-3">Studio</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800">
                    {data.auditLogs.slice(0, 100).map((log) => {
                      const studioName =
                        data.studios.find((s) => s.id === log.studio_id)?.name ??
                        log.studio_id.slice(0, 8);
                      return (
                        <tr key={log.id} className="hover:bg-slate-800/40">
                          <td className="whitespace-nowrap px-4 py-3 text-xs text-slate-400">
                            {formatDateTime(log.created_at)}
                          </td>
                          <td className="px-4 py-3">
                            <code className="rounded bg-slate-800 px-2 py-0.5 text-xs text-amber-300">
                              {log.action}
                            </code>
                          </td>
                          <td className="px-4 py-3 text-xs text-slate-200">
                            {log.actor_name}
                          </td>
                          <td className="px-4 py-3 text-xs text-slate-400">
                            {studioName}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* PRIVACY & REPORTS */}
          {section === "privacy" && (
            <div className="grid gap-6 md:grid-cols-2">
              <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
                <h2 className="flex items-center gap-2 text-sm font-semibold text-white">
                  <ScanFace className="h-4 w-4 text-indigo-400" /> Guest Face Consents ({data.consents.length})
                </h2>
                <ul className="mt-4 space-y-2 text-xs">
                  {data.consents.slice(0, 25).map((c) => {
                    const evName =
                      data.events.find((e) => e.id === c.event_id)?.name ??
                      c.event_id.slice(0, 8);
                    return (
                      <li
                        key={c.id}
                        className="flex items-center justify-between rounded-lg bg-slate-950 px-3 py-2"
                      >
                        <div>
                          <p className="font-medium text-slate-200">{evName}</p>
                          <p className="text-[11px] text-slate-500">
                            {formatDateTime(c.created_at)} · {c.retention_days}d retention
                          </p>
                        </div>
                        <span
                          className={`rounded-full px-2 py-0.5 font-semibold ${
                            c.consent_given
                              ? "bg-emerald-500/15 text-emerald-300"
                              : "bg-slate-800 text-slate-400"
                          }`}
                        >
                          {c.consent_given ? "Opted in" : "Withdrawn"}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </div>

              <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
                <h2 className="flex items-center gap-2 text-sm font-semibold text-white">
                  <Flag className="h-4 w-4 text-amber-400" /> Guest Reports ({data.matchReports.length})
                </h2>
                <ul className="mt-4 space-y-2 text-xs">
                  {data.matchReports.slice(0, 25).map((rep) => {
                    const evName =
                      data.events.find((e) => e.id === rep.event_id)?.name ??
                      rep.event_id.slice(0, 8);
                    return (
                      <li
                        key={rep.id}
                        className="flex items-center justify-between rounded-lg bg-slate-950 px-3 py-2"
                      >
                        <div>
                          <p className="font-medium capitalize text-slate-200">
                            {rep.reason.replace("_", " ")} · {evName}
                          </p>
                          <p className="text-[11px] text-slate-500">
                            {formatDateTime(rep.created_at)}
                          </p>
                        </div>
                        <span className="rounded-full bg-amber-500/15 px-2 py-0.5 font-semibold capitalize text-amber-300">
                          {rep.status}
                        </span>
                      </li>
                    );
                  })}
                  {data.matchReports.length === 0 && (
                    <p className="text-slate-500">No guest reports submitted yet.</p>
                  )}
                </ul>
              </div>

              <div className="md:col-span-2 flex items-center justify-between rounded-2xl border border-slate-800 bg-slate-900 p-5 text-xs text-slate-400">
                <div className="flex items-center gap-3">
                  <QrCode className="h-4 w-4 text-amber-400" />
                  <span>
                    <strong className="text-white">{stats.activeQrCount}</strong> active QR links ·{" "}
                    <strong className="text-white">{data.eventQrs.length - stats.activeQrCount}</strong> revoked/expired ·{" "}
                    <strong className="text-white">{formatBytes(stats.totalStorageBytes)}</strong> stored across{" "}
                    <strong className="text-white">{data.studios.length}</strong> studio(s).
                  </span>
                </div>
                <HardDrive className="h-4 w-4 text-slate-600" />
              </div>
            </div>
          )}
        </div>
      )}
    </AdminShell>
  );
}
