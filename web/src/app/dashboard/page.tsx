"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  CalendarDays,
  HardDrive,
  Image as ImageIcon,
  Plus,
  QrCode,
  Users,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { Button, Card, EventStatusBadge } from "@/components/ui/primitives";
import { useAuth } from "@/lib/auth/AuthContext";
import { getRepositories } from "@/lib/repositories";
import type { EventRecord } from "@/lib/domain/types";
import { formatBytes, formatDate } from "@/lib/utils";

export default function DashboardPage() {
  const { activeStudio, activeMembership, can } = useAuth();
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

  return (
    <AppShell>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            {activeStudio?.name}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Slug: <code className="text-xs text-slate-700">{activeStudio?.slug}</code> ·{" "}
            Currency: {activeStudio?.currency} · Timezone: {activeStudio?.timezone}
          </p>
        </div>
        {can("events:create") && (
          <Link href="/events/new">
            <Button>
              <Plus className="h-4 w-4" /> New Event
            </Button>
          </Link>
        )}
      </div>

      {/* KPIs */}
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: "Total Events", value: String(events.length), icon: CalendarDays },
          { label: "Photos Uploaded", value: String(totalMedia), icon: ImageIcon },
          { label: "Storage Used", value: formatBytes(totalBytes), icon: HardDrive },
          { label: "Active Team", value: String(teamCount), icon: Users },
        ].map(({ label, value, icon: Icon }) => (
          <Card key={label} className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">{label}</span>
              <Icon className="h-4 w-4 text-slate-400" />
            </div>
            <p className="mt-2 text-2xl font-bold text-slate-900">{value}</p>
          </Card>
        ))}
      </div>

      {/* Recent Events */}
      <div className="mt-8">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-base font-semibold text-slate-900">Recent Events</h2>
          <Link
            href="/events"
            className="text-xs font-semibold text-indigo-600 hover:text-indigo-700"
          >
            View all events
          </Link>
        </div>

        <Card className="overflow-hidden">
          {loading ? (
            <div className="p-8 text-center text-sm text-slate-500">
              Loading events...
            </div>
          ) : events.length === 0 ? (
            <div className="p-10 text-center">
              <QrCode className="mx-auto h-8 w-8 text-slate-300" />
              <h3 className="mt-3 text-sm font-semibold text-slate-900">
                No events yet
              </h3>
              <p className="mt-1 text-sm text-slate-500">
                Create your first event to upload photos and issue a guest QR code.
              </p>
              {can("events:create") && (
                <Link href="/events/new" className="mt-4 inline-block">
                  <Button size="sm">
                    <Plus className="h-4 w-4" /> Create first event
                  </Button>
                </Link>
              )}
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {events.slice(0, 6).map((event) => (
                <Link
                  key={event.id}
                  href={`/events/${event.id}`}
                  className="flex flex-wrap items-center justify-between gap-4 px-5 py-4 transition-colors hover:bg-slate-50"
                >
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      {event.name}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {event.event_type} · {formatDate(event.event_date)} · {event.venue}
                    </p>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="text-xs text-slate-500">
                      {event.media_count} photos
                    </span>
                    <EventStatusBadge status={event.status} />
                  </div>
                </Link>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* Stage roadmap & DB readiness */}
      <Card className="mt-6 flex flex-wrap items-center justify-between gap-4 border-indigo-100 bg-indigo-50/50 p-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-indigo-700">
            Active Backend: Firebase (Standard · asia-south1)
          </p>
          <p className="mt-1 text-sm text-slate-700">
            Role: <strong className="capitalize">{activeMembership?.role.replace("_", " ")}</strong> · All reads/writes pass through the migration-ready repository layer so PostgreSQL/Cloud SQL can be swapped in later.
          </p>
        </div>
        <Link href="/settings">
          <Button variant="secondary" size="sm">
            View data config
          </Button>
        </Link>
      </Card>
    </AppShell>
  );
}
