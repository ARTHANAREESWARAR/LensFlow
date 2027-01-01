"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  HardDrive,
  Image as ImageIcon,
  Plus,
  QrCode,
  ScanFace,
  Settings,
  ShieldCheck,
  Sparkles,
  UploadCloud,
  Users,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { Card, EventStatusBadge } from "@/components/ui/primitives";
import { useAuth } from "@/lib/auth/AuthContext";
import { getRepositories } from "@/lib/repositories";
import type { EventRecord } from "@/lib/domain/types";
import { formatBytes, formatDate } from "@/lib/utils";

export default function DashboardPage() {
  const { activeStudio, activeMembership, profile, can } = useAuth();
  const [events, setEvents] = useState<EventRecord[]>([]);
  const [teamCount, setTeamCount] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!activeStudio) return;
    let cancelled = false;
    (async () => {
      try {
        const repos = getRepositories();
        const [ev, mems] = await Promise.all([
          repos.events.listByStudio(activeStudio.id),
          repos.memberships.listByStudio(activeStudio.id),
        ]);
        if (!cancelled) {
          setEvents(ev);
          setTeamCount(mems.filter((m) => m.status === "active").length);
        }
      } catch (err) {
        console.error("Dashboard load failed:", err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [activeStudio]);

  const totalMedia = events.reduce((acc, e) => acc + (e.media_count ?? 0), 0);
  const totalBytes = events.reduce(
    (acc, e) => acc + (e.storage_bytes_used ?? 0),
    0
  );
  const brandColor = activeStudio?.brand_color || "#4F46E5";
  const firstName =
    profile?.display_name?.split(" ")[0] || activeStudio?.name || "Creator";

  const launchSteps = [
    {
      done: events.length > 0,
      title: "Create your first event",
      desc: "Add event date, venue & photo collections.",
      href: "/events/new",
      icon: CalendarDays,
    },
    {
      done: totalMedia > 0,
      title: "Upload photos & run AI scan",
      desc: "Auto-score quality, detect duplicates & publish.",
      href: events[0] ? `/events/${events[0].id}` : "/events/new",
      icon: UploadCloud,
    },
    {
      done: events.some((e) => e.status === "gallery_published" || e.media_count > 0),
      title: "Share Guest QR for face matching",
      desc: "Let guests discover & bulk-download their photos.",
      href: events[0] ? `/events/${events[0].id}` : "/events",
      icon: ScanFace,
    },
  ];

  const kpis = [
    {
      label: "Total Events",
      value: String(events.length),
      icon: CalendarDays,
      accent: "from-indigo-500 to-violet-500",
    },
    {
      label: "Photos Uploaded",
      value: String(totalMedia),
      icon: ImageIcon,
      accent: "from-emerald-500 to-teal-500",
    },
    {
      label: "Storage Used",
      value: formatBytes(totalBytes),
      icon: HardDrive,
      accent: "from-amber-400 to-orange-500",
    },
    {
      label: "Active Team",
      value: String(teamCount),
      icon: Users,
      accent: "from-fuchsia-500 to-rose-500",
    },
  ];

  return (
    <AppShell>
      {/* Animated Hero Welcome Banner */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="relative overflow-hidden rounded-3xl bg-[#0b1020] p-6 text-white shadow-xl sm:p-8"
      >
        {/* Drifting brand aurora inside banner */}
        <div
          className="lf-aurora-a pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full opacity-40 blur-[80px]"
          style={{ backgroundColor: brandColor }}
        />
        <div className="lf-aurora-b pointer-events-none absolute -bottom-20 left-1/3 h-56 w-56 rounded-full bg-indigo-500/30 blur-[80px]" />

        <div className="relative z-10 flex flex-wrap items-center justify-between gap-6">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-semibold text-amber-200 backdrop-blur-md">
              <Sparkles className="h-3 w-3" />
              Welcome back, {firstName}
            </span>
            <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
              {activeStudio?.name}
            </h1>
            <p className="mt-1.5 text-xs text-slate-300 sm:text-sm">
              <code className="rounded bg-white/10 px-1.5 py-0.5 text-[11px] text-slate-200">
                /{activeStudio?.slug}
              </code>{" "}
              · {activeStudio?.currency} · {activeStudio?.timezone} · Role:{" "}
              <strong className="capitalize text-white">
                {activeMembership?.role.replace("_", " ")}
              </strong>
            </p>
          </div>

          {can("events:create") && (
            <Link href="/events/new">
              <motion.button
                whileHover={{ scale: 1.04 }}
                whileTap={{ scale: 0.97 }}
                className="group inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold text-white shadow-lg transition-shadow hover:shadow-xl"
                style={{
                  background: `linear-gradient(135deg, ${brandColor}, #6366f1)`,
                }}
              >
                <Plus className="h-4 w-4 transition-transform group-hover:rotate-90" />
                New Event
              </motion.button>
            </Link>
          )}
        </div>
      </motion.div>

      {/* Staggered Animated KPI Cards */}
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {kpis.map(({ label, value, icon: Icon, accent }, idx) => (
          <motion.div
            key={label}
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.08 * idx }}
            whileHover={{ y: -5 }}
          >
            <Card className="relative overflow-hidden border-slate-200/80 bg-white/90 p-5 backdrop-blur-sm transition-shadow hover:shadow-lg">
              <div
                className={`absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${accent}`}
              />
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500">
                  {label}
                </span>
                <div
                  className={`flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br ${accent} text-white shadow-sm`}
                >
                  <Icon className="h-4 w-4" />
                </div>
              </div>
              <p className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900">
                {value}
              </p>
            </Card>
          </motion.div>
        ))}
      </div>

      {/* Interactive Launch Checklist (shown for new studios) */}
      {(events.length === 0 || totalMedia === 0) && (
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.25 }}
          className="mt-6"
        >
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900">
              Quick Launch Checklist
            </h2>
            <span className="text-xs font-medium text-indigo-600">
              {launchSteps.filter((s) => s.done).length}/3 complete
            </span>
          </div>
          <div className="grid gap-3 md:grid-cols-3">
            {launchSteps.map((step, idx) => (
              <Link key={step.title} href={step.href}>
                <motion.div
                  whileHover={{ y: -4 }}
                  className={`group flex h-full items-start gap-3 rounded-2xl border p-4 transition-all ${
                    step.done
                      ? "border-emerald-200 bg-emerald-50/70"
                      : "border-slate-200 bg-white hover:border-indigo-300 hover:shadow-md"
                  }`}
                >
                  <div
                    className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                      step.done
                        ? "bg-emerald-500 text-white"
                        : "bg-indigo-50 text-indigo-600 group-hover:bg-indigo-600 group-hover:text-white transition-colors"
                    }`}
                  >
                    {step.done ? (
                      <CheckCircle2 className="h-4.5 w-4.5" />
                    ) : (
                      <step.icon className="h-4.5 w-4.5" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Step {idx + 1}
                    </p>
                    <p className="text-sm font-semibold text-slate-900">
                      {step.title}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500">{step.desc}</p>
                  </div>
                </motion.div>
              </Link>
            ))}
          </div>
        </motion.div>
      )}

      {/* Recent Events / Animated Empty State */}
      <div className="mt-8">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900">Recent Events</h2>
          <Link
            href="/events"
            className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
          >
            View all events <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <Card className="overflow-hidden border-slate-200/80 bg-white/90 backdrop-blur-sm">
          {loading ? (
            <div className="p-8 text-center text-sm text-slate-500">
              Loading events...
            </div>
          ) : events.length === 0 ? (
            <div className="relative overflow-hidden px-6 py-14 text-center">
              <div className="lf-float relative mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-xl shadow-indigo-500/30">
                <span className="lf-pulse-ring absolute inset-0 rounded-2xl border-2 border-indigo-400" />
                <QrCode className="h-8 w-8" />
              </div>
              <h3 className="mt-5 text-lg font-bold text-slate-900">
                Ready for your first event
              </h3>
              <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-500">
                Create an event, upload photos, run AI face scanning, and hand guests a private QR link in minutes.
              </p>
              {can("events:create") && (
                <Link href="/events/new" className="mt-6 inline-block">
                  <motion.button
                    whileHover={{ scale: 1.04 }}
                    whileTap={{ scale: 0.97 }}
                    className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-500/25 hover:from-indigo-500 hover:to-violet-500"
                  >
                    <Plus className="h-4 w-4" /> Create first event
                  </motion.button>
                </Link>
              )}
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {events.slice(0, 6).map((event, idx) => (
                <motion.div
                  key={event.id}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.35, delay: idx * 0.05 }}
                >
                  <Link
                    href={`/events/${event.id}`}
                    className="group flex flex-wrap items-center justify-between gap-4 px-5 py-4 transition-colors hover:bg-indigo-50/40"
                  >
                    <div>
                      <p className="text-sm font-semibold text-slate-900 group-hover:text-indigo-700">
                        {event.name}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {event.event_type} · {formatDate(event.event_date)} ·{" "}
                        {event.venue}
                      </p>
                    </div>
                    <div className="flex items-center gap-4">
                      <span className="text-xs font-medium text-slate-500">
                        {event.media_count} photos
                      </span>
                      <EventStatusBadge status={event.status} />
                      <ArrowRight className="h-4 w-4 text-slate-300 transition-transform group-hover:translate-x-1 group-hover:text-indigo-600" />
                    </div>
                  </Link>
                </motion.div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* Quick Shortcuts Strip */}
      <div className="mt-6 grid gap-3 sm:grid-cols-3">
        {[
          {
            href: "/team",
            icon: Users,
            title: "Invite Team Members",
            desc: "Assign photographers, editors & designers.",
          },
          {
            href: "/audit",
            icon: ShieldCheck,
            title: "Security & Audit Logs",
            desc: "Review every upload, invite & QR event.",
          },
          {
            href: "/settings",
            icon: Settings,
            title: "Studio Branding & Config",
            desc: "Update brand colour, defaults & region.",
          },
        ].map((item, idx) => (
          <motion.div
            key={item.href}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.3 + idx * 0.06 }}
            whileHover={{ y: -3 }}
          >
            <Link
              href={item.href}
              className="group flex items-center justify-between rounded-2xl border border-slate-200/80 bg-white/90 p-4 shadow-sm transition-all hover:border-indigo-300 hover:shadow-md"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-slate-600 transition-colors group-hover:bg-indigo-600 group-hover:text-white">
                  <item.icon className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-xs font-bold text-slate-900">
                    {item.title}
                  </p>
                  <p className="text-[11px] text-slate-500">{item.desc}</p>
                </div>
              </div>
              <ArrowRight className="h-4 w-4 text-slate-300 transition-transform group-hover:translate-x-1 group-hover:text-indigo-600" />
            </Link>
          </motion.div>
        ))}
      </div>
    </AppShell>
  );
}
