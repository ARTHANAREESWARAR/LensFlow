"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity,
  Building2,
  CalendarDays,
  Crown,
  Download,
  Flag,
  HardDrive,
  Image as ImageIcon,
  Mail,
  Phone,
  QrCode,
  RefreshCw,
  ScanFace,
  Search,
  ShieldAlert,
  Users,
  X,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import {
  Button,
  Card,
  EventStatusBadge,
  Input,
  PageLoader,
} from "@/components/ui/primitives";
import { useAuth } from "@/lib/auth/AuthContext";
import { isPlatformAdminEmail } from "@/config/brand";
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

type AdminTab = "overview" | "studios" | "users" | "activity" | "privacy";

function daysAgo(iso: string | undefined): number {
  if (!iso) return 9999;
  const ms = Date.now() - new Date(iso).getTime();
  return Math.max(0, ms / (1000 * 60 * 60 * 24));
}

function downloadCsv(filename: string, headers: string[], rows: (string | number)[][]) {
  const escape = (v: string | number) => {
    const s = String(v ?? "");
    return `"${s.replace(/"/g, '""')}"`;
  };
  const csv = [headers.map(escape).join(","), ...rows.map((r) => r.map(escape).join(","))].join("\n");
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
  const { firebaseUser, loading: authLoading } = useAuth();
  const isAdmin = isPlatformAdminEmail(firebaseUser?.email);

  const [tab, setTab] = useState<AdminTab>("overview");
  const [data, setData] = useState<PlatformSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [selectedStudio, setSelectedStudio] = useState<Studio | null>(null);

  const loadSnapshot = useCallback(async (isRefresh = false) => {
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
          : "Could not load platform analytics. Verify admin Firestore rules are deployed and your email is verified."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [isAdmin]);

  useEffect(() => {
    if (!authLoading) loadSnapshot(false);
  }, [authLoading, loadSnapshot]);

  // Derived CRM & Analytics Metrics
  const stats = useMemo(() => {
    if (!data) return null;

    const lastActivityByUser = new Map<string, string>();
    const lastActivityByStudio = new Map<string, string>();

    const touch = (map: Map<string, string>, key: string, ts?: string) => {
      if (!key || !ts) return;
      const cur = map.get(key);
      if (!cur || ts > cur) map.set(key, ts);
    };

    for (const u of data.users) touch(lastActivityByUser, u.id, u.updated_at || u.created_at);
    for (const s of data.studios) touch(lastActivityByStudio, s.id, s.updated_at || s.created_at);
    for (const e of data.events) touch(lastActivityByStudio, e.studio_id, e.updated_at || e.created_at);
    for (const l of data.auditLogs) {
      touch(lastActivityByUser, l.actor_user_id, l.created_at);
      touch(lastActivityByStudio, l.studio_id, l.created_at);
    }

    const activeUsers24h = data.users.filter((u) => daysAgo(lastActivityByUser.get(u.id)) <= 1).length;
    const activeUsers7d = data.users.filter((u) => daysAgo(lastActivityByUser.get(u.id)) <= 7).length;
    const activeUsers30d = data.users.filter((u) => daysAgo(lastActivityByUser.get(u.id)) <= 30).length;
    const activeStudios7d = data.studios.filter((s) => daysAgo(lastActivityByStudio.get(s.id)) <= 7).length;

    const totalStorageBytes = data.mediaAssets.reduce((sum, m) => sum + (m.size_bytes || 0), 0);
    const activeQrCount = data.eventQrs.filter((q) => q.is_active).length;
    const publishedCount = data.aiResults.filter((a) => a.published_to_gallery).length;
    const openReportsCount = data.matchReports.filter((r) => r.status === "open").length;
    const optedInConsents = data.consents.filter((c) => c.consent_given).length;

    // Daily activity buckets (last 14 days)
    const dailyBuckets: { label: string; dateKey: string; events: number; uploads: number; signups: number }[] = [];
    for (let i = 13; i >= 0; i--) {
      const d = new Date(Date.now() - i * 86400 * 1000);
      const dateKey = d.toISOString().slice(0, 10);
      const label = d.toLocaleDateString("en-IN", { day: "2-digit", month: "short" });
      dailyBuckets.push({
        label,
        dateKey,
        signups: data.users.filter((u) => (u.created_at || "").slice(0, 10) === dateKey).length,
        uploads: data.mediaAssets.filter((m) => (m.created_at || "").slice(0, 10) === dateKey).length,
        events: data.auditLogs.filter((l) => (l.created_at || "").slice(0, 10) === dateKey).length,
      });
    }

    // Events by lifecycle stage
    const eventsByStatus = EVENT_STATUS_FLOW.map((status: EventStatus) => ({
      status,
      label: EVENT_STATUS_LABELS[status],
      count: data.events.filter((e) => e.status === status).length,
    }));

    // Enriched Studio CRM rows
    const studioRows = data.studios.map((s) => {
      const studioEvents = data.events.filter((e) => e.studio_id === s.id);
      const studioMedia = data.mediaAssets.filter((m) => m.studio_id === s.id);
      const studioMembers = data.memberships.filter((m) => m.studio_id === s.id && m.status === "active");
      const storageUsed = studioMedia.reduce((acc, m) => acc + (m.size_bytes || 0), 0);
      const lastActive = lastActivityByStudio.get(s.id) ?? s.updated_at;
      const dAgo = daysAgo(lastActive);
      const health: "Active" | "New" | "Idle" =
        daysAgo(s.created_at) <= 3 && dAgo <= 3
          ? "New"
          : dAgo <= 7
          ? "Active"
          : "Idle";
      const owner = data.users.find((u) => u.id === s.owner_user_id);

      return {
        studio: s,
        ownerName: owner?.display_name ?? "Owner",
        ownerEmail: owner?.email ?? s.contact_email,
        eventsCount: studioEvents.length,
        photosCount: studioMedia.length,
        storageUsed,
        teamCount: studioMembers.length,
        lastActive,
        health,
      };
    }).sort((a, b) => (b.lastActive || "").localeCompare(a.lastActive || ""));

    // Enriched User CRM rows
    const userRows = data.users.map((u) => {
      const mems = data.memberships.filter((m) => m.user_id === u.id && m.status === "active");
      const lastActive = lastActivityByUser.get(u.id) ?? u.updated_at;
      return {
        user: u,
        studiosCount: mems.length,
        roles: Array.from(new Set(mems.map((m) => ROLE_LABELS[m.role]))).join(", ") || "No studio yet",
        lastActive,
        isActive7d: daysAgo(lastActive) <= 7,
      };
    }).sort((a, b) => (b.lastActive || "").localeCompare(a.lastActive || ""));

    return {
      activeUsers24h,
      activeUsers7d,
      activeUsers30d,
      activeStudios7d,
      totalStorageBytes,
      activeQrCount,
      publishedCount,
      openReportsCount,
      optedInConsents,
      dailyBuckets,
      eventsByStatus,
      studioRows,
      userRows,
    };
  }, [data]);

  if (authLoading) return <AppShell><PageLoader label="Checking owner access..." /></AppShell>;

  if (!isAdmin) {
    return (
      <AppShell>
        <Card className="mx-auto mt-12 max-w-md p-8 text-center">
          <ShieldAlert className="mx-auto h-10 w-10 text-rose-500" />
          <h1 className="mt-4 text-lg font-bold text-slate-900">
            Owner-Only Access
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            The Platform Admin &amp; CRM console is strictly restricted to the LensFlow owner account.
          </p>
        </Card>
      </AppShell>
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

  const maxDailyActivity = Math.max(
    1,
    ...(stats?.dailyBuckets.map((b) => Math.max(b.events, b.uploads, b.signups)) ?? [1])
  );
  const maxStatusCount = Math.max(
    1,
    ...(stats?.eventsByStatus.map((s) => s.count) ?? [1])
  );

  const exportStudiosCsv = () => {
    if (!stats) return;
    downloadCsv(
      `lensflow-studios-crm-${new Date().toISOString().slice(0, 10)}.csv`,
      ["Studio Name", "Slug", "Owner", "Owner Email", "Phone", "Events", "Photos", "Storage (Bytes)", "Team", "Health", "Last Active", "Joined"],
      stats.studioRows.map((r) => [
        r.studio.name,
        r.studio.slug,
        r.ownerName,
        r.ownerEmail,
        r.studio.contact_phone ?? "",
        r.eventsCount,
        r.photosCount,
        r.storageUsed,
        r.teamCount,
        r.health,
        r.lastActive,
        r.studio.created_at,
      ])
    );
  };

  const exportUsersCsv = () => {
    if (!stats) return;
    downloadCsv(
      `lensflow-users-crm-${new Date().toISOString().slice(0, 10)}.csv`,
      ["Name", "Email", "Verified", "Studios", "Roles", "Active (7d)", "Last Active", "Joined"],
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
    <AppShell>
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800 ring-1 ring-amber-200">
            <Crown className="h-3 w-3" /> Private Owner Console
          </span>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
            Platform Admin &amp; CRM Analytics
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Live multi-tenant usage, active users, studio accounts, and privacy reports across LensFlow.
            {data && (
              <span className="ml-2 text-xs text-slate-400">
                Updated {formatDateTime(data.fetchedAt)}
              </span>
            )}
          </p>
        </div>

        <Button
          variant="secondary"
          size="sm"
          disabled={refreshing}
          onClick={() => loadSnapshot(true)}
        >
          <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`} />
          {refreshing ? "Refreshing..." : "Refresh Data"}
        </Button>
      </div>

      {error && (
        <div className="mt-4 rounded-lg bg-rose-50 p-3 text-xs text-rose-700 ring-1 ring-rose-200 break-words [overflow-wrap:anywhere]">
          {error}
        </div>
      )}

      {/* Tabs */}
      <div className="mt-6 flex flex-wrap gap-1 border-b border-slate-200">
        {(
          [
            { id: "overview", label: "Analytics Overview" },
            { id: "studios", label: `Studios CRM (${data?.studios.length ?? 0})` },
            { id: "users", label: `Users CRM (${data?.users.length ?? 0})` },
            { id: "activity", label: "Activity Feed" },
            { id: "privacy", label: `Consents & Reports (${stats?.openReportsCount ?? 0})` },
          ] as { id: AdminTab; label: string }[]
        ).map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`border-b-2 px-4 py-2.5 text-sm font-medium transition-colors ${
              tab === t.id
                ? "border-amber-600 text-amber-800"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {loading ? (
        <PageLoader label="Loading global SaaS metrics..." />
      ) : !data || !stats ? (
        <Card className="mt-6 p-8 text-center text-sm text-slate-500">
          No analytics snapshot loaded.
        </Card>
      ) : (
        <div className="mt-6 space-y-6">
          {/* OVERVIEW */}
          {tab === "overview" && (
            <>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {[
                  {
                    label: "Total Users",
                    value: String(data.users.length),
                    sub: `${stats.activeUsers7d} active (7d) · ${stats.activeUsers24h} today`,
                    icon: Users,
                  },
                  {
                    label: "Total Studios",
                    value: String(data.studios.length),
                    sub: `${stats.activeStudios7d} active in last 7 days`,
                    icon: Building2,
                  },
                  {
                    label: "Total Events",
                    value: String(data.events.length),
                    sub: `${stats.activeQrCount} active QR link(s)`,
                    icon: CalendarDays,
                  },
                  {
                    label: "Cloud Photos",
                    value: String(data.mediaAssets.length),
                    sub: `${formatBytes(stats.totalStorageBytes)} · ${stats.publishedCount} live`,
                    icon: ImageIcon,
                  },
                ].map(({ label, value, sub, icon: Icon }) => (
                  <Card key={label} className="p-5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium text-slate-500">{label}</span>
                      <Icon className="h-4 w-4 text-slate-400" />
                    </div>
                    <p className="mt-2 text-2xl font-bold text-slate-900">{value}</p>
                    <p className="mt-1 text-[11px] text-slate-500">{sub}</p>
                  </Card>
                ))}
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <Card className="p-5">
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <span>Active Users (30d)</span>
                    <Activity className="h-4 w-4 text-emerald-500" />
                  </div>
                  <p className="mt-2 text-2xl font-bold text-emerald-700">
                    {stats.activeUsers30d}
                  </p>
                  <p className="mt-1 text-[11px] text-slate-500">
                    {data.users.length
                      ? `${Math.round((stats.activeUsers30d / data.users.length) * 100)}% monthly retention`
                      : "—"}
                  </p>
                </Card>
                <Card className="p-5">
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <span>Guest Face Consents</span>
                    <ScanFace className="h-4 w-4 text-indigo-500" />
                  </div>
                  <p className="mt-2 text-2xl font-bold text-indigo-700">
                    {stats.optedInConsents}
                  </p>
                  <p className="mt-1 text-[11px] text-slate-500">
                    {data.consents.length} total records logged
                  </p>
                </Card>
                <Card className="p-5">
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <span>Total Storage &amp; QRs</span>
                    <HardDrive className="h-4 w-4 text-amber-500" />
                  </div>
                  <p className="mt-2 text-2xl font-bold text-slate-900">
                    {formatBytes(stats.totalStorageBytes)}
                  </p>
                  <p className="mt-1 text-[11px] text-slate-500">
                    {stats.openReportsCount} open guest report(s)
                  </p>
                </Card>
              </div>

              {/* Charts */}
              <div className="grid gap-6 lg:grid-cols-2">
                <Card className="p-6">
                  <h2 className="text-sm font-semibold text-slate-900">
                    14-Day Platform Activity (Audit Actions &amp; Uploads)
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Daily activity pulses across all studios.
                  </p>
                  <div className="mt-5 flex h-44 items-end gap-1.5">
                    {stats.dailyBuckets.map((b) => {
                      const actHeight = Math.max(4, Math.round((b.events / maxDailyActivity) * 100));
                      const upHeight = Math.round((b.uploads / maxDailyActivity) * 100);
                      return (
                        <div
                          key={b.dateKey}
                          className="group relative flex flex-1 flex-col items-center justify-end gap-0.5 h-full"
                          title={`${b.label}: ${b.events} actions, ${b.uploads} uploads, ${b.signups} signups`}
                        >
                          <div className="flex w-full items-end justify-center gap-0.5 h-full">
                            <div
                              className="w-2 rounded-t bg-indigo-500 transition-all"
                              style={{ height: `${actHeight}%` }}
                            />
                            {upHeight > 0 && (
                              <div
                                className="w-2 rounded-t bg-emerald-500 transition-all"
                                style={{ height: `${Math.max(4, upHeight)}%` }}
                              />
                            )}
                          </div>
                          <span className="mt-1 text-[9px] text-slate-400 truncate max-w-full">
                            {b.label.slice(0, 2)}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                  <div className="mt-3 flex gap-4 text-[11px] text-slate-500">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-sm bg-indigo-500" /> Activity
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-sm bg-emerald-500" /> Photo Uploads
                    </span>
                  </div>
                </Card>

                <Card className="p-6">
                  <h2 className="text-sm font-semibold text-slate-900">
                    Events by Lifecycle Stage
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Pipeline distribution across all tenant studios.
                  </p>
                  <div className="mt-5 space-y-3">
                    {stats.eventsByStatus.map((s) => (
                      <div key={s.status} className="space-y-1">
                        <div className="flex justify-between text-xs">
                          <span className="font-medium text-slate-700">{s.label}</span>
                          <span className="font-semibold text-slate-900">{s.count}</span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                          <div
                            className="h-full rounded-full bg-indigo-600 transition-all"
                            style={{ width: `${(s.count / maxStatusCount) * 100}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </Card>
              </div>
            </>
          )}

          {/* STUDIOS CRM */}
          {tab === "studios" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="relative w-full sm:w-72">
                  <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                  <Input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search studio name, slug, email..."
                    className="pl-9"
                  />
                </div>
                <Button variant="secondary" size="sm" onClick={exportStudiosCsv}>
                  <Download className="h-3.5 w-3.5" /> Export Studios CSV
                </Button>
              </div>

              <Card className="overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-slate-100 bg-slate-50 text-[11px] font-semibold uppercase text-slate-500">
                      <tr>
                        <th className="px-4 py-3">Studio</th>
                        <th className="px-4 py-3">Owner</th>
                        <th className="px-4 py-3">Usage</th>
                        <th className="px-4 py-3">Team</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="px-4 py-3">Last Active</th>
                        <th className="px-4 py-3">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredStudios.map((r) => (
                        <tr key={r.studio.id} className="hover:bg-slate-50">
                          <td className="px-4 py-3">
                            <p className="font-semibold text-slate-900">{r.studio.name}</p>
                            <p className="text-[11px] text-slate-500">/{r.studio.slug} · {r.studio.currency}</p>
                          </td>
                          <td className="px-4 py-3">
                            <p className="text-xs font-medium text-slate-800">{r.ownerName}</p>
                            <p className="text-[11px] text-slate-500">{r.ownerEmail}</p>
                          </td>
                          <td className="px-4 py-3 text-xs text-slate-600">
                            {r.eventsCount} events · {r.photosCount} photos
                            <div className="text-[11px] text-slate-400">{formatBytes(r.storageUsed)}</div>
                          </td>
                          <td className="px-4 py-3 text-xs text-slate-700">{r.teamCount}</td>
                          <td className="px-4 py-3">
                            <span
                              className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                                r.health === "Active"
                                  ? "bg-emerald-50 text-emerald-700"
                                  : r.health === "New"
                                  ? "bg-indigo-50 text-indigo-700"
                                  : "bg-slate-100 text-slate-600"
                              }`}
                            >
                              {r.health}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-xs text-slate-500 whitespace-nowrap">
                            {formatDate(r.lastActive)}
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2">
                              <a
                                href={`mailto:${r.ownerEmail}`}
                                title="Email owner"
                                className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-indigo-600"
                              >
                                <Mail className="h-3.5 w-3.5" />
                              </a>
                              {r.studio.contact_phone && (
                                <a
                                  href={`tel:${r.studio.contact_phone}`}
                                  title="Call studio"
                                  className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-emerald-600"
                                >
                                  <Phone className="h-3.5 w-3.5" />
                                </a>
                              )}
                              <button
                                onClick={() => setSelectedStudio(r.studio)}
                                className="text-xs font-medium text-indigo-600 hover:underline"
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
              </Card>

              {/* Studio Detail Drawer */}
              {selectedStudio && (
                <Card className="border-indigo-200 bg-indigo-50/30 p-5">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <h3 className="text-base font-bold text-slate-900">
                        {selectedStudio.name}
                      </h3>
                      <p className="text-xs text-slate-500">
                        Joined {formatDate(selectedStudio.created_at)} · {selectedStudio.contact_email}
                        {selectedStudio.contact_phone ? ` · ${selectedStudio.contact_phone}` : ""}
                      </p>
                    </div>
                    <button
                      onClick={() => setSelectedStudio(null)}
                      className="rounded-lg p-1 text-slate-400 hover:bg-white hover:text-slate-700"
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
                          className="rounded-xl border border-slate-200 bg-white p-3 text-xs"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-slate-900 truncate">
                              {ev.name}
                            </span>
                            <EventStatusBadge status={ev.status} />
                          </div>
                          <p className="mt-1 text-slate-500">
                            {ev.event_type} · {formatDate(ev.event_date)} · {ev.media_count} photos
                          </p>
                        </div>
                      ))}
                  </div>
                </Card>
              )}
            </div>
          )}

          {/* USERS CRM */}
          {tab === "users" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="relative w-full sm:w-72">
                  <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                  <Input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search user name or email..."
                    className="pl-9"
                  />
                </div>
                <Button variant="secondary" size="sm" onClick={exportUsersCsv}>
                  <Download className="h-3.5 w-3.5" /> Export Users CSV
                </Button>
              </div>

              <Card className="overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-slate-100 bg-slate-50 text-[11px] font-semibold uppercase text-slate-500">
                      <tr>
                        <th className="px-4 py-3">User</th>
                        <th className="px-4 py-3">Verified</th>
                        <th className="px-4 py-3">Studios / Role</th>
                        <th className="px-4 py-3">Activity</th>
                        <th className="px-4 py-3">Joined</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredUsers.map((r) => (
                        <tr key={r.user.id} className="hover:bg-slate-50">
                          <td className="px-4 py-3">
                            <p className="font-semibold text-slate-900">{r.user.display_name}</p>
                            <p className="text-[11px] text-slate-500">{r.user.email}</p>
                          </td>
                          <td className="px-4 py-3 text-xs">
                            {r.user.email_verified ? (
                              <span className="rounded-full bg-emerald-50 px-2 py-0.5 font-medium text-emerald-700">
                                Verified
                              </span>
                            ) : (
                              <span className="rounded-full bg-amber-50 px-2 py-0.5 font-medium text-amber-700">
                                Unverified
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-3 text-xs text-slate-700">
                            {r.studiosCount} studio(s) · {r.roles}
                          </td>
                          <td className="px-4 py-3 text-xs">
                            <span
                              className={`inline-flex rounded-full px-2 py-0.5 font-medium ${
                                r.isActive7d
                                  ? "bg-emerald-50 text-emerald-700"
                                  : "bg-slate-100 text-slate-600"
                              }`}
                            >
                              {r.isActive7d ? "Active (7d)" : formatDate(r.lastActive)}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-xs text-slate-500 whitespace-nowrap">
                            {formatDate(r.user.created_at)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Card>
            </div>
          )}

          {/* GLOBAL ACTIVITY FEED */}
          {tab === "activity" && (
            <Card className="overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-100 bg-slate-50 text-[11px] font-semibold uppercase text-slate-500">
                    <tr>
                      <th className="px-4 py-3">Time</th>
                      <th className="px-4 py-3">Action</th>
                      <th className="px-4 py-3">Actor</th>
                      <th className="px-4 py-3">Studio</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {data.auditLogs.slice(0, 80).map((log) => {
                      const studioName =
                        data.studios.find((s) => s.id === log.studio_id)?.name ??
                        log.studio_id.slice(0, 8);
                      return (
                        <tr key={log.id} className="hover:bg-slate-50">
                          <td className="whitespace-nowrap px-4 py-3 text-xs text-slate-500">
                            {formatDateTime(log.created_at)}
                          </td>
                          <td className="px-4 py-3">
                            <code className="rounded bg-slate-100 px-2 py-0.5 text-xs text-slate-800">
                              {log.action}
                            </code>
                          </td>
                          <td className="px-4 py-3 text-xs text-slate-700">
                            {log.actor_name}
                          </td>
                          <td className="px-4 py-3 text-xs text-slate-600">
                            {studioName}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </Card>
          )}

          {/* PRIVACY & REPORTS */}
          {tab === "privacy" && (
            <div className="grid gap-6 md:grid-cols-2">
              <Card className="p-5">
                <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                  <ScanFace className="h-4 w-4 text-indigo-600" /> Guest Face Consents ({data.consents.length})
                </h2>
                <ul className="mt-4 space-y-2 text-xs">
                  {data.consents.slice(0, 20).map((c) => {
                    const evName =
                      data.events.find((e) => e.id === c.event_id)?.name ??
                      c.event_id.slice(0, 8);
                    return (
                      <li
                        key={c.id}
                        className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2"
                      >
                        <div>
                          <p className="font-medium text-slate-800">{evName}</p>
                          <p className="text-[11px] text-slate-500">
                            {formatDateTime(c.created_at)} · {c.retention_days}d retention
                          </p>
                        </div>
                        <span
                          className={`rounded-full px-2 py-0.5 font-semibold ${
                            c.consent_given
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-slate-200 text-slate-600"
                          }`}
                        >
                          {c.consent_given ? "Opted in" : "Withdrawn"}
                        </span>
                      </li>
                    );
                  })}
                  {data.consents.length === 0 && (
                    <p className="text-slate-400">No guest consents logged yet.</p>
                  )}
                </ul>
              </Card>

              <Card className="p-5">
                <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                  <Flag className="h-4 w-4 text-amber-600" /> Guest Reports ({data.matchReports.length})
                </h2>
                <ul className="mt-4 space-y-2 text-xs">
                  {data.matchReports.slice(0, 20).map((rep) => {
                    const evName =
                      data.events.find((e) => e.id === rep.event_id)?.name ??
                      rep.event_id.slice(0, 8);
                    return (
                      <li
                        key={rep.id}
                        className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2"
                      >
                        <div>
                          <p className="font-medium capitalize text-slate-800">
                            {rep.reason.replace("_", " ")} · {evName}
                          </p>
                          <p className="text-[11px] text-slate-500">
                            {formatDateTime(rep.created_at)}
                          </p>
                        </div>
                        <span className="rounded-full bg-amber-50 px-2 py-0.5 font-semibold capitalize text-amber-800">
                          {rep.status}
                        </span>
                      </li>
                    );
                  })}
                  {data.matchReports.length === 0 && (
                    <p className="text-slate-400">No guest reports submitted yet.</p>
                  )}
                </ul>
              </Card>

              <Card className="p-5 md:col-span-2 flex items-center justify-between bg-slate-50">
                <div className="flex items-center gap-3 text-xs text-slate-600">
                  <QrCode className="h-4 w-4 text-indigo-600" />
                  <span>
                    <strong>{stats.activeQrCount}</strong> active QR links across{" "}
                    <strong>{data.events.length}</strong> events ·{" "}
                    <strong>{data.eventQrs.length - stats.activeQrCount}</strong> revoked/expired.
                  </span>
                </div>
              </Card>
            </div>
          )}
        </div>
      )}
    </AppShell>
  );
}
