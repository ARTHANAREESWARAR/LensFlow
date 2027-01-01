"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Camera } from "lucide-react";
import { BRAND } from "@/config/brand";
import { useAuth } from "@/lib/auth/AuthContext";
import { getRepositories } from "@/lib/repositories";
import { slugify } from "@/lib/utils";
import type { GuestAccessMode } from "@/lib/domain/types";
import { Button, Card, Input, Label, PageLoader } from "@/components/ui/primitives";

const COLOR_PRESETS = ["#4F46E5", "#0EA5E9", "#10B981", "#E11D48", "#D97706", "#0F172A"];

export default function OnboardingPage() {
  const { firebaseUser, profile, loading, refreshWorkspaces, switchStudio } = useAuth();
  const router = useRouter();
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [brandColor, setBrandColor] = useState<string>(BRAND.defaultBrandColor);
  const [contactEmail, setContactEmail] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [timezone, setTimezone] = useState<string>(BRAND.defaultTimezone);
  const [defaultAccessMode, setDefaultAccessMode] = useState<GuestAccessMode>("open");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (loading) return <PageLoader label="Checking account..." />;
  if (!firebaseUser || !profile) {
    router.replace("/login");
    return <PageLoader label="Redirecting to sign in..." />;
  }

  const handleNameChange = (value: string) => {
    setName(value);
    if (!slugTouched) setSlug(slugify(value));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const cleanSlug = slugify(slug);
    if (!name.trim()) {
      setError("Studio name is required.");
      return;
    }
    if (cleanSlug.length < 3) {
      setError("Studio URL slug must be at least 3 characters.");
      return;
    }

    setSubmitting(true);
    try {
      const repos = getRepositories();
      const existing = await repos.studios.getBySlug(cleanSlug);
      if (existing) {
        setError(`The slug "${cleanSlug}" is already taken. Try another one.`);
        setSubmitting(false);
        return;
      }

      const { studio } = await repos.studios.createWithOwner(
        {
          name: name.trim(),
          slug: cleanSlug,
          brand_color: brandColor,
          contact_email: (contactEmail || profile.email).trim(),
          contact_phone: contactPhone.trim() || undefined,
          country: BRAND.defaultCountry,
          currency: BRAND.defaultCurrency,
          timezone,
          owner_user_id: profile.id,
          default_guest_access_mode: defaultAccessMode,
          default_download_allowed: false,
          default_watermark_enabled: true,
          notification_email_enabled: true,
        },
        profile
      );

      await repos.auditLogs.log({
        studio_id: studio.id,
        actor_user_id: profile.id,
        actor_name: profile.display_name,
        action: "studio.created",
        target_type: "studio",
        target_id: studio.id,
        metadata: { slug: studio.slug, currency: studio.currency },
      });

      await refreshWorkspaces();
      switchStudio(studio.id);
      router.push("/dashboard");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not create studio workspace. Ensure Firestore is enabled and rules are deployed."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12">
      <div className="w-full max-w-xl">
        <div className="mb-6 flex flex-col items-center text-center">
          <div
            className="flex h-12 w-12 items-center justify-center rounded-xl text-white shadow-sm"
            style={{ backgroundColor: brandColor }}
          >
            <Camera className="h-5 w-5" />
          </div>
          <h1 className="mt-4 text-2xl font-bold tracking-tight text-slate-900">
            Set up your studio workspace
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Every studio on {BRAND.name} gets isolated events, media, team roles, and QR access.
          </p>
        </div>

        <Card className="p-6 sm:p-8">
          {error && (
            <div className="mb-5 rounded-lg bg-rose-50 p-3 text-xs text-rose-700 ring-1 ring-rose-200">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <Label htmlFor="studio-name">Studio name</Label>
              <Input
                id="studio-name"
                required
                value={name}
                onChange={(e) => handleNameChange(e.target.value)}
                placeholder="e.g. PixelCraft Weddings"
              />
            </div>

            <div>
              <Label htmlFor="studio-slug">Unique studio slug</Label>
              <div className="flex items-center rounded-lg border border-slate-200 bg-slate-50 pl-3 focus-within:border-indigo-500 focus-within:ring-2 focus-within:ring-indigo-500/20">
                <span className="text-xs text-slate-400">lensflow.app/</span>
                <input
                  id="studio-slug"
                  required
                  value={slug}
                  onChange={(e) => {
                    setSlugTouched(true);
                    setSlug(slugify(e.target.value));
                  }}
                  placeholder="pixelcraft-weddings"
                  className="w-full bg-transparent px-1 py-2 text-sm text-slate-900 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="contact-email">Contact email</Label>
                <Input
                  id="contact-email"
                  type="email"
                  value={contactEmail}
                  onChange={(e) => setContactEmail(e.target.value)}
                  placeholder={profile.email}
                />
              </div>
              <div>
                <Label htmlFor="contact-phone">Phone (optional)</Label>
                <Input
                  id="contact-phone"
                  value={contactPhone}
                  onChange={(e) => setContactPhone(e.target.value)}
                  placeholder="+91 98765 43210"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="timezone">Timezone (INR default)</Label>
                <select
                  id="timezone"
                  value={timezone}
                  onChange={(e) => setTimezone(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                >
                  <option value="Asia/Kolkata">Asia/Kolkata (IST)</option>
                  <option value="UTC">UTC</option>
                  <option value="Asia/Dubai">Asia/Dubai (GST)</option>
                  <option value="Asia/Singapore">Asia/Singapore (SGT)</option>
                </select>
              </div>
              <div>
                <Label htmlFor="qr-mode">Default guest QR access</Label>
                <select
                  id="qr-mode"
                  value={defaultAccessMode}
                  onChange={(e) =>
                    setDefaultAccessMode(e.target.value as GuestAccessMode)
                  }
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                >
                  <option value="open">Open QR with safeguards</option>
                  <option value="password">Password-protected QR</option>
                  <option value="otp">OTP verification (Stage 3)</option>
                </select>
              </div>
            </div>

            <div>
              <Label>Brand colour</Label>
              <div className="flex flex-wrap items-center gap-2.5">
                {COLOR_PRESETS.map((color) => (
                  <button
                    key={color}
                    type="button"
                    onClick={() => setBrandColor(color)}
                    className={`h-8 w-8 rounded-full border-2 transition-transform ${
                      brandColor === color
                        ? "scale-110 border-slate-900"
                        : "border-transparent"
                    }`}
                    style={{ backgroundColor: color }}
                    aria-label={`Select color ${color}`}
                  />
                ))}
                <input
                  type="color"
                  value={brandColor}
                  onChange={(e) => setBrandColor(e.target.value)}
                  className="h-8 w-10 cursor-pointer rounded border border-slate-200 bg-white p-0.5"
                />
              </div>
            </div>

            <Button type="submit" size="lg" className="w-full" disabled={submitting}>
              {submitting ? "Creating workspace..." : "Create studio workspace"}
            </Button>
          </form>
        </Card>
      </div>
    </div>
  );
}
