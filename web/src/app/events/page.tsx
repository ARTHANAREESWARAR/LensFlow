"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { CalendarDays, Plus, Search } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import {
  Button,
  Card,
  EventStatusBadge,
  Input,
} from "@/components/ui/primitives";
import { useAuth } from "@/lib/auth/AuthContext";
import { getRepositories } from "@/lib/repositories";
import type { EventRecord, EventStatus } from "@/lib/domain/types";
import { EVENT_STATUS_FLOW, EVENT_STATUS_LABELS } from "@/lib/domain/permissions";
import { formatBytes, formatDate } from "@/lib/utils";

export default function EventsPage() {
  const { activeStudio, can } = useAuth();
  const [events, setEvents] = useState<EventRecord[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<EventStatus | "all">("all");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!activeStudio) return;
    let cancelled = false;
    (async () => {
      try {
        const list = await getRepositories().events.listByStudio(activeStudio.id);
        if (!cancelled) setEvents(list);
      } catch (err) {
        console.error("Failed to fetch events:", err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [activeStudio]);

  const filtered = events.filter((e) => {
    const matchStatus = statusFilter === "all" || e.status === statusFilter;
    const q = search.trim().toLowerCase();
    const matchText =
      !q ||
      e.name.toLowerCase().includes(q) ||
      e.client_name.toLowerCase().includes(q) ||
      e.venue.toLowerCase().includes(q);
    return matchStatus && matchText;
  });

  return (
    <AppShell>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Events &amp; QR Access
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Manage shoots, photo collections, guest QR codes, and upload pipelines.
          </p>
        </div>
        {can("events:create") && (
          <Link href="/events/new">
            <Button>
              <Plus className="h-4 w-4" /> Create Event
            </Button>
          </Link>
        )}
      </div>

      <div className="mt-6 flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by event, client, or venue..."
            className="pl-9"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as EventStatus | "all")}
          className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-indigo-500 focus:outline-none"
        >
          <option value="all">All statuses</option>
          {EVENT_STATUS_FLOW.map((s) => (
            <option key={s} value={s}>
              {EVENT_STATUS_LABELS[s]}
            </option>
          ))}
        </select>
      </div>

      <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {loading ? (
          <Card className="col-span-full p-8 text-center text-sm text-slate-500">
            Loading events...
          </Card>
        ) : filtered.length === 0 ? (
          <Card className="col-span-full p-10 text-center">
            <CalendarDays className="mx-auto h-8 w-8 text-slate-300" />
            <p className="mt-3 text-sm font-semibold text-slate-900">
              No matching events
            </p>
            <p className="mt-1 text-sm text-slate-500">
              Try adjusting filters or create a new event.
            </p>
          </Card>
        ) : (
          filtered.map((event) => (
            <Link key={event.id} href={`/events/${event.id}`}>
              <Card className="h-full p-5 transition-shadow hover:shadow-md">
                <div className="flex items-start justify-between gap-2">
                  <span className="text-xs font-medium text-indigo-600">
                    {event.event_type}
                  </span>
                  <EventStatusBadge status={event.status} />
                </div>
                <h2 className="mt-2 text-base font-semibold text-slate-900">
                  {event.name}
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  {formatDate(event.event_date)} · {event.venue}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Client: {event.client_name}
                </p>
                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500">
                  <span>{event.media_count} photos</span>
                  <span>{formatBytes(event.storage_bytes_used)}</span>
                </div>
              </Card>
            </Link>
          ))
        )}
      </div>
    </AppShell>
  );
}
