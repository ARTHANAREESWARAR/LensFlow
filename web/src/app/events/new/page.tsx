"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { Button, Card, Input, Label } from "@/components/ui/primitives";
import { useAuth } from "@/lib/auth/AuthContext";
import { getRepositories } from "@/lib/repositories";
import type { EventCollection } from "@/lib/domain/types";
import { generateId, nowIso, slugify } from "@/lib/utils";

const DEFAULT_COLLECTIONS = ["Ceremony", "Reception", "Portraits", "Family"];

const SUGGESTED_COLLECTIONS_BY_TYPE: Record<string, string[]> = {
  Wedding: ["Ceremony", "Reception", "Portraits", "Family"],
  Engagement: ["Ring Ceremony", "Couple Portraits", "Family", "Candid"],
  Reception: ["Stage", "Couple Portraits", "Dinner & Candid", "Family"],
  "Baby Shower": ["Decor", "Blessings", "Games & Candid", "Family Portraits"],
  Birthday: ["Cake Cutting", "Portraits", "Friends & Family", "Candid"],
  Anniversary: ["Portraits", "Celebration", "Family", "Candid"],
  Graduation: ["Stage & Degree", "Friends", "Campus", "Family Portraits"],
  "Sports & Tournament": ["Warmup & Toss", "Action Shots", "Team Huddle", "Trophy Ceremony"],
  Corporate: ["Keynotes", "Networking", "Team Photos", "Awards"],
  Portrait: ["Solo", "Close-ups", "Outdoor", "Highlights"],
  Housewarming: ["Entrance & Decor", "Rituals", "Family", "Celebration"],
  Other: ["Highlights", "Portraits", "Group", "Candid"],
};

export default function NewEventPage() {
  const { activeStudio, activeMembership, profile } = useAuth();
  const router = useRouter();

  const [name, setName] = useState("");
  const [eventType, setEventType] = useState("Wedding");
  const [eventDate, setEventDate] = useState("");
  const [venue, setVenue] = useState("");
  const [clientName, setClientName] = useState("");
  const [clientEmail, setClientEmail] = useState("");
  const [clientPhone, setClientPhone] = useState("");
  const [description, setDescription] = useState("");
  const [collectionsText, setCollectionsText] = useState(
    DEFAULT_COLLECTIONS.join(", ")
  );
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeStudio || !profile || !activeMembership) return;
    setError(null);
    setSubmitting(true);

    try {
      const collectionNames = collectionsText
        .split(",")
        .map((c) => c.trim())
        .filter(Boolean);
      const collections: EventCollection[] = (
        collectionNames.length ? collectionNames : ["Highlights"]
      ).map((colName, idx) => ({
        id: generateId(),
        name: colName,
        slug: slugify(colName) || `collection-${idx + 1}`,
        sort_order: idx,
      }));

      const repos = getRepositories();
      const created = await repos.events.create({
        studio_id: activeStudio.id,
        name: name.trim(),
        event_type: eventType,
        event_date: eventDate,
        venue: venue.trim(),
        client_name: clientName.trim(),
        client_email: clientEmail.trim() || undefined,
        client_phone: clientPhone.trim() || undefined,
        description: description.trim() || undefined,
        status: "planning",
        collections,
        assigned_members: [
          {
            user_id: profile.id,
            user_name: profile.display_name,
            user_email: profile.email,
            role: activeMembership.role,
            assigned_at: nowIso(),
          },
        ],
        assigned_user_ids: [profile.id],
        created_by_user_id: profile.id,
      });

      await repos.auditLogs.log({
        studio_id: activeStudio.id,
        event_id: created.id,
        actor_user_id: profile.id,
        actor_name: profile.display_name,
        action: "event.created",
        target_type: "event",
        target_id: created.id,
        metadata: { name: created.name, type: created.event_type },
      });

      router.push(`/events/${created.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create event.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppShell>
      <Link
        href="/events"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
      >
        <ArrowLeft className="h-4 w-4" /> Back to events
      </Link>

      <h1 className="mt-4 text-2xl font-bold tracking-tight text-slate-900">
        Create new event
      </h1>
      <p className="mt-1 text-sm text-slate-500">
        Set up shoot metadata, photo collections, and client details.
      </p>

      <Card className="mt-6 max-w-2xl p-6">
        {error && (
          <div className="mb-4 rounded-lg bg-rose-50 p-3 text-xs text-rose-700 ring-1 ring-rose-200">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <Label htmlFor="name">Event name</Label>
              <Input
                id="name"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Karthik & Priya Wedding"
              />
            </div>

            <div>
              <Label htmlFor="type">Event type</Label>
              <select
                id="type"
                value={eventType}
                onChange={(e) => {
                  const nextType = e.target.value;
                  setEventType(nextType);
                  const suggested = SUGGESTED_COLLECTIONS_BY_TYPE[nextType];
                  if (suggested) setCollectionsText(suggested.join(", "));
                }}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
              >
                <option value="Wedding">Wedding</option>
                <option value="Engagement">Engagement</option>
                <option value="Reception">Reception</option>
                <option value="Baby Shower">Baby Shower / Maternity</option>
                <option value="Birthday">Birthday Party</option>
                <option value="Anniversary">Anniversary</option>
                <option value="Graduation">Graduation / Convocation</option>
                <option value="Sports & Tournament">Sports &amp; Tournament (Cricket, etc.)</option>
                <option value="Corporate">Corporate Event / Summit</option>
                <option value="Housewarming">Housewarming / Naming Ceremony</option>
                <option value="Portrait">Portrait Shoot</option>
                <option value="Other">Other</option>
              </select>
            </div>

            <div>
              <Label htmlFor="date">Event date</Label>
              <Input
                id="date"
                type="date"
                required
                value={eventDate}
                onChange={(e) => setEventDate(e.target.value)}
              />
            </div>

            <div className="sm:col-span-2">
              <Label htmlFor="venue">Venue</Label>
              <Input
                id="venue"
                required
                value={venue}
                onChange={(e) => setVenue(e.target.value)}
                placeholder="e.g. ITC Grand Chola, Chennai"
              />
            </div>

            <div>
              <Label htmlFor="client-name">Client name</Label>
              <Input
                id="client-name"
                required
                value={clientName}
                onChange={(e) => setClientName(e.target.value)}
                placeholder="Karthik Raman"
              />
            </div>

            <div>
              <Label htmlFor="client-phone">Client phone (optional)</Label>
              <Input
                id="client-phone"
                value={clientPhone}
                onChange={(e) => setClientPhone(e.target.value)}
                placeholder="+91 98765 43210"
              />
            </div>

            <div className="sm:col-span-2">
              <Label htmlFor="client-email">Client email (optional)</Label>
              <Input
                id="client-email"
                type="email"
                value={clientEmail}
                onChange={(e) => setClientEmail(e.target.value)}
                placeholder="client@email.com"
              />
            </div>

            <div className="sm:col-span-2">
              <Label htmlFor="collections">Photo collections (comma-separated)</Label>
              <Input
                id="collections"
                value={collectionsText}
                onChange={(e) => setCollectionsText(e.target.value)}
              />
            </div>

            <div className="sm:col-span-2">
              <Label htmlFor="description">Notes / description (optional)</Label>
              <textarea
                id="description"
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Shoot schedule, special requests, or delivery notes..."
                className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <Link href="/events">
              <Button type="button" variant="secondary">
                Cancel
              </Button>
            </Link>
            <Button type="submit" disabled={submitting}>
              {submitting ? "Creating event..." : "Create event"}
            </Button>
          </div>
        </form>
      </Card>
    </AppShell>
  );
}
