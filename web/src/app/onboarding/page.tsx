"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Camera, Sparkles } from "lucide-react";
import { BRAND } from "@/config/brand";
import { useAuth } from "@/lib/auth/AuthContext";
import { getRepositories } from "@/lib/repositories";
import { slugify } from "@/lib/utils";
import type { GuestAccessMode } from "@/lib/domain/types";
import { PageLoader } from "@/components/ui/primitives";

const COLOR_PRESETS = [
  "#4F46E5",
  "#0EA5E9",
  "#10B981",
  "#E11D48",
  "#D97706",
  "#8B5CF6",
];

export default function OnboardingPage() {
  const { firebaseUser, profile, loading, refreshWorkspaces, switchStudio } =
    useAuth();
  const router = useRouter();
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [brandColor, setBrandColor] = useState<string>(BRAND.defaultBrandColor);
  const [contactEmail, setContactEmail] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [timezone, setTimezone] = useState<string>(BRAND.defaultTimezone);
  const [defaultAccessMode, setDefaultAccessMode] =
    useState<GuestAccessMode>("open");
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
          default_download_allowed: true,
          default_watermark_enabled: false,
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
          : "Could not create studio workspace."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#05070e] px-4 py-12 text-slate-100">
      {/* Ambient aurora */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div
          className="lf-aurora-a absolute -left-24 -top-24 h-[420px] w-[420px] rounded-full opacity-35 blur-[120px] transition-colors duration-700"
          style={{ backgroundColor: brandColor }}
        />
        <div className="lf-aurora-b absolute -bottom-24 -right-24 h-[420px] w-[420px] rounded-full bg-fuchsia-600/20 blur-[120px]" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 24, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.55 }}
        className="relative z-10 w-full max-w-xl"
      >
        <div className="mb-6 flex flex-col items-center text-center">
          <motion.div
            whileHover={{ rotate: -8, scale: 1.08 }}
            className="flex h-14 w-14 items-center justify-center rounded-2xl text-white shadow-2xl transition-colors duration-300"
            style={{
              backgroundColor: brandColor,
              boxShadow: `0 12px 32px -6px ${brandColor}90`,
            }}
          >
            <Camera className="h-6 w-6" />
          </motion.div>
          <span className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-[11px] font-semibold text-amber-200">
            <Sparkles className="h-3 w-3" /> Final Step · Studio Setup
          </span>
          <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-white">
            Create your studio workspace
          </h1>
          <p className="mt-1.5 text-sm text-slate-400">
            Your isolated {BRAND.name} workspace gets its own brand color, events, AI gallery &amp; team roles.
          </p>
        </div>

        <div className="rounded-3xl border border-white/15 bg-slate-900/80 p-6 shadow-2xl backdrop-blur-xl sm:p-8">
          {error && (
            <div className="mb-5 rounded-lg bg-rose-500/10 p-3 text-xs text-rose-300 ring-1 ring-rose-500/30">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label
                htmlFor="studio-name"
                className="mb-1.5 block text-xs font-semibold text-slate-300"
              >
                Studio name
              </label>
              <input
                id="studio-name"
                required
                value={name}
                onChange={(e) => handleNameChange(e.target.value)}
                placeholder="e.g. PixelCraft Weddings"
                className="w-full rounded-xl border border-white/15 bg-slate-950/70 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-400/20"
              />
            </div>

            <div>
              <label
                htmlFor="studio-slug"
                className="mb-1.5 block text-xs font-semibold text-slate-300"
              >
                Unique studio slug
              </label>
              <div className="flex items-center rounded-xl border border-white/15 bg-slate-950/70 pl-3.5 focus-within:border-indigo-400 focus-within:ring-2 focus-within:ring-indigo-400/20">
                <span className="text-xs text-slate-500">lensflow.app/</span>
                <input
                  id="studio-slug"
                  required
                  value={slug}
                  onChange={(e) => {
                    setSlugTouched(true);
                    setSlug(slugify(e.target.value));
                  }}
                  placeholder="pixelcraft-weddings"
                  className="w-full bg-transparent px-1 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="contact-email"
                  className="mb-1.5 block text-xs font-semibold text-slate-300"
                >
                  Contact email
                </label>
                <input
                  id="contact-email"
                  type="email"
                  value={contactEmail}
                  onChange={(e) => setContactEmail(e.target.value)}
                  placeholder={profile.email}
                  className="w-full rounded-xl border border-white/15 bg-slate-950/70 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-indigo-400 focus:outline-none"
                />
              </div>
              <div>
                <label
                  htmlFor="contact-phone"
                  className="mb-1.5 block text-xs font-semibold text-slate-300"
                >
                  Phone (optional)
                </label>
                <input
                  id="contact-phone"
                  value={contactPhone}
                  onChange={(e) => setContactPhone(e.target.value)}
                  placeholder="+91 98765 43210"
                  className="w-full rounded-xl border border-white/15 bg-slate-950/70 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-indigo-400 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="timezone"
                  className="mb-1.5 block text-xs font-semibold text-slate-300"
                >
                  Timezone (INR default)
                </label>
                <select
                  id="timezone"
                  value={timezone}
                  onChange={(e) => setTimezone(e.target.value)}
                  className="w-full rounded-xl border border-white/15 bg-slate-950/70 px-3 py-2.5 text-sm text-white focus:border-indigo-400 focus:outline-none"
                >
                  <option value="Asia/Kolkata">Asia/Kolkata (IST)</option>
                  <option value="UTC">UTC</option>
                  <option value="Asia/Dubai">Asia/Dubai (GST)</option>
                  <option value="Asia/Singapore">Asia/Singapore (SGT)</option>
                </select>
              </div>
              <div>
                <label
                  htmlFor="qr-mode"
                  className="mb-1.5 block text-xs font-semibold text-slate-300"
                >
                  Default guest QR access
                </label>
                <select
                  id="qr-mode"
                  value={defaultAccessMode}
                  onChange={(e) =>
                    setDefaultAccessMode(e.target.value as GuestAccessMode)
                  }
                  className="w-full rounded-xl border border-white/15 bg-slate-950/70 px-3 py-2.5 text-sm text-white focus:border-indigo-400 focus:outline-none"
                >
                  <option value="open">Open QR with safeguards</option>
                  <option value="password">Password-protected QR</option>
                  <option value="otp">OTP verification</option>
                </select>
              </div>
            </div>

            <div>
              <label className="mb-2 block text-xs font-semibold text-slate-300">
                Brand colour (live preview)
              </label>
              <div className="flex flex-wrap items-center gap-3">
                {COLOR_PRESETS.map((color) => (
                  <motion.button
                    key={color}
                    whileHover={{ scale: 1.15 }}
                    whileTap={{ scale: 0.95 }}
                    type="button"
                    onClick={() => setBrandColor(color)}
                    className={`h-8 w-8 rounded-full border-2 transition-all ${
                      brandColor === color
                        ? "scale-110 border-white ring-2 ring-white/40"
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
                  className="h-8 w-10 cursor-pointer rounded border border-white/20 bg-slate-900 p-0.5"
                />
              </div>
            </div>

            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              type="submit"
              disabled={submitting}
              className="w-full rounded-xl py-3 text-sm font-semibold text-white shadow-xl transition-all disabled:opacity-60"
              style={{
                background: `linear-gradient(135deg, ${brandColor}, #6366f1)`,
              }}
            >
              {submitting ? "Launching workspace..." : "Launch studio workspace →"}
            </motion.button>
          </form>
        </div>
      </motion.div>
    </div>
  );
}
