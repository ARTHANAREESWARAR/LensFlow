"use client";

import React, { useEffect, useState } from "react";
import { Database } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { Button, Card, Input, Label } from "@/components/ui/primitives";
import { useAuth } from "@/lib/auth/AuthContext";
import { getRepositories } from "@/lib/repositories";
import type { GuestAccessMode } from "@/lib/domain/types";

export default function SettingsPage() {
  const { activeStudio, profile, can, refreshWorkspaces } = useAuth();
  const [name, setName] = useState("");
  const [brandColor, setBrandColor] = useState("#4F46E5");
  const [contactEmail, setContactEmail] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [timezone, setTimezone] = useState("Asia/Kolkata");
  const [guestMode, setGuestMode] = useState<GuestAccessMode>("open");
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!activeStudio) return;
    setName(activeStudio.name);
    setBrandColor(activeStudio.brand_color);
    setContactEmail(activeStudio.contact_email);
    setContactPhone(activeStudio.contact_phone ?? "");
    setTimezone(activeStudio.timezone);
    setGuestMode(activeStudio.default_guest_access_mode);
  }, [activeStudio]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeStudio || !profile) return;
    setError(null);
    setNotice(null);
    setSaving(true);
    try {
      const repos = getRepositories();
      await repos.studios.update(activeStudio.id, {
        name: name.trim(),
        brand_color: brandColor,
        contact_email: contactEmail.trim(),
        contact_phone: contactPhone.trim() || undefined,
        timezone,
        default_guest_access_mode: guestMode,
      });
      await repos.auditLogs.log({
        studio_id: activeStudio.id,
        actor_user_id: profile.id,
        actor_name: profile.display_name,
        action: "studio.updated",
        target_type: "studio",
        target_id: activeStudio.id,
      });
      await refreshWorkspaces();
      setNotice("Studio settings saved.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save settings.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppShell>
      <h1 className="text-2xl font-bold tracking-tight text-slate-900">
        Studio Settings
      </h1>
      <p className="mt-1 text-sm text-slate-500">
        Configure workspace branding, defaults, and database backend info.
      </p>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Card className="p-6 lg:col-span-2">
          {error && (
            <div className="mb-4 rounded-lg bg-rose-50 p-3 text-xs text-rose-700 ring-1 ring-rose-200">
              {error}
            </div>
          )}
          {notice && (
            <div className="mb-4 rounded-lg bg-emerald-50 p-3 text-xs text-emerald-700 ring-1 ring-emerald-200">
              {notice}
            </div>
          )}

          <form onSubmit={handleSave} className="space-y-4">
            <div>
              <Label htmlFor="studio-name">Studio name</Label>
              <Input
                id="studio-name"
                value={name}
                disabled={!can("studio:manage")}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="email">Contact email</Label>
                <Input
                  id="email"
                  type="email"
                  value={contactEmail}
                  disabled={!can("studio:manage")}
                  onChange={(e) => setContactEmail(e.target.value)}
                />
              </div>
              <div>
                <Label htmlFor="phone">Phone</Label>
                <Input
                  id="phone"
                  value={contactPhone}
                  disabled={!can("studio:manage")}
                  onChange={(e) => setContactPhone(e.target.value)}
                />
              </div>
              <div>
                <Label htmlFor="tz">Timezone</Label>
                <select
                  id="tz"
                  value={timezone}
                  disabled={!can("studio:manage")}
                  onChange={(e) => setTimezone(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900"
                >
                  <option value="Asia/Kolkata">Asia/Kolkata (IST)</option>
                  <option value="UTC">UTC</option>
                  <option value="Asia/Dubai">Asia/Dubai (GST)</option>
                  <option value="Asia/Singapore">Asia/Singapore (SGT)</option>
                </select>
              </div>
              <div>
                <Label htmlFor="qr-default">Default Guest QR mode</Label>
                <select
                  id="qr-default"
                  value={guestMode}
                  disabled={!can("studio:manage")}
                  onChange={(e) =>
                    setGuestMode(e.target.value as GuestAccessMode)
                  }
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900"
                >
                  <option value="open">Open QR with safeguards</option>
                  <option value="password">Password-protected</option>
                  <option value="otp">OTP verification</option>
                </select>
              </div>
            </div>
            <div>
              <Label htmlFor="color">Brand colour</Label>
              <div className="flex items-center gap-3">
                <input
                  id="color"
                  type="color"
                  disabled={!can("studio:manage")}
                  value={brandColor}
                  onChange={(e) => setBrandColor(e.target.value)}
                  className="h-9 w-12 rounded border border-slate-200 bg-white p-0.5"
                />
                <code className="text-xs text-slate-600">{brandColor}</code>
              </div>
            </div>
            {can("studio:manage") && (
              <Button type="submit" disabled={saving}>
                {saving ? "Saving..." : "Save changes"}
              </Button>
            )}
          </form>
        </Card>

        <Card className="p-6 h-fit">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <Database className="h-4 w-4 text-indigo-600" /> Data Backend Status
          </div>
          <dl className="mt-4 space-y-2.5 text-xs">
            <div className="flex justify-between">
              <dt className="text-slate-500">Active provider</dt>
              <dd className="font-semibold text-emerald-700">Firebase Firestore</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500">Project ID</dt>
              <dd className="font-mono text-slate-700">lensflow-in-2027</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500">Edition / Region</dt>
              <dd className="text-slate-700">Standard · asia-south1</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500">Cloud DB migration</dt>
              <dd className="text-indigo-700 font-medium">Adapter-ready</dd>
            </div>
          </dl>
          <p className="mt-4 rounded-lg bg-slate-50 p-3 text-[11px] leading-relaxed text-slate-600">
            Every record uses normalized UUID IDs, ISO-8601 UTC timestamps, and
            explicit <code>studio_id</code> / <code>event_id</code> keys so you
            can switch <code>NEXT_PUBLIC_DATA_PROVIDER=postgres</code> later
            after adding the SQL adapter.
          </p>
        </Card>
      </div>
    </AppShell>
  );
}
