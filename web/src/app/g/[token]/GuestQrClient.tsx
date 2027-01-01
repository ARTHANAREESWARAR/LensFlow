"use client";

import React, { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import {
  Camera,
  CheckCircle2,
  FolderOpen,
  Lock,
  ScanFace,
  ShieldAlert,
} from "lucide-react";
import { BRAND } from "@/config/brand";
import { getRepositories } from "@/lib/repositories";
import type { EventPublicPreview } from "@/lib/domain/types";
import { formatDate, generateId } from "@/lib/utils";
import { Button, Card, PageLoader } from "@/components/ui/primitives";

type GuestStep = "consent" | "selfie_ready" | "manual_browse";

export function GuestQrClient() {
  const params = useParams<{ token: string }>();
  const [token, setToken] = useState<string>("");

  useEffect(() => {
    const raw = params?.token;
    if (raw && raw !== "_") {
      setToken(raw);
    } else if (typeof window !== "undefined") {
      const parts = window.location.pathname.split("/").filter(Boolean);
      if (parts[0] === "g" && parts[1] && parts[1] !== "_") {
        setToken(parts[1]);
      }
    }
  }, [params]);
  const [preview, setPreview] = useState<EventPublicPreview | null>(null);
  const [loading, setLoading] = useState(true);
  const [step, setStep] = useState<GuestStep>("consent");
  const [consentChecked, setConsentChecked] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    (async () => {
      try {
        const data = await getRepositories().eventQrs.getPublicPreviewByToken(
          token
        );
        if (!cancelled) setPreview(data);
      } catch (err) {
        console.error("Failed to load QR preview:", err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [token]);

  const handleAcceptConsent = async () => {
    if (!preview || !consentChecked) return;
    setError(null);
    setSubmitting(true);
    try {
      await getRepositories().consents.record({
        studio_id: preview.studio_id,
        event_id: preview.event_id,
        qr_token: preview.qr_token,
        guest_session_id: generateId(),
        purpose: "face_matching",
        consent_given: true,
        retention_days: preview.access_policy.consent_retention_days || 30,
        policy_version: "v1.0",
      });
      setStep("selfie_ready");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not record consent. Please try manual browsing."
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50">
        <PageLoader label="Opening event gallery..." />
      </div>
    );
  }

  if (!preview || !preview.is_active || preview.is_expired) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 p-4">
        <Card className="w-full max-w-md p-8 text-center">
          <ShieldAlert className="mx-auto h-10 w-10 text-rose-500" />
          <h1 className="mt-4 text-lg font-bold text-slate-900">
            This QR link is unavailable
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            The event QR code may have been revoked, expired, or mistyped. Please contact the event photographer for a fresh link.
          </p>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-8">
      <div className="mx-auto max-w-md">
        {/* Studio Header */}
        <div className="mb-6 flex flex-col items-center text-center">
          <div
            className="flex h-12 w-12 items-center justify-center rounded-2xl text-white shadow-sm"
            style={{ backgroundColor: preview.studio_brand_color || BRAND.defaultBrandColor }}
          >
            <Camera className="h-6 w-6" />
          </div>
          <p className="mt-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
            {preview.studio_name}
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
            {preview.event_name}
          </h1>
          <p className="mt-1 text-xs text-slate-500">
            {preview.event_type} · {formatDate(preview.event_date)} · {preview.venue}
          </p>
        </div>

        {preview.access_policy.requires_password && (
          <Card className="mb-4 flex items-center gap-3 border-amber-200 bg-amber-50 p-4 text-xs text-amber-800">
            <Lock className="h-4 w-4 shrink-0" />
            <span>
              This event is password-protected. Full server-side password verification connects with the Stage 3 gallery service.
            </span>
          </Card>
        )}

        {error && (
          <div className="mb-4 rounded-lg bg-rose-50 p-3 text-xs text-rose-700 ring-1 ring-rose-200">
            {error}
          </div>
        )}

        {step === "consent" && (
          <Card className="p-6">
            <h2 className="text-base font-semibold text-slate-900">
              Find your photos securely
            </h2>
            <p className="mt-1.5 text-sm text-slate-600">
              Choose whether to use optional face matching or browse event collections manually.
            </p>

            {preview.access_policy.allow_selfie_matching && (
              <div className="mt-5 rounded-xl border border-indigo-100 bg-indigo-50/60 p-4">
                <div className="flex items-start gap-3">
                  <ScanFace className="mt-0.5 h-5 w-5 shrink-0 text-indigo-600" />
                  <div className="text-xs leading-relaxed text-slate-700">
                    <p className="font-semibold text-slate-900">
                      Privacy &amp; Biometric Consent Notice
                    </p>
                    <ul className="mt-1.5 list-disc space-y-1 pl-4">
                      <li>
                        <strong>Purpose:</strong> Find likely matches of you strictly within{" "}
                        <em>{preview.event_name}</em>.
                      </li>
                      <li>
                        <strong>Retention:</strong> Selfie/embeddings are retained for{" "}
                        {preview.access_policy.consent_retention_days} days and never used for unrelated training or cross-event search.
                      </li>
                      <li>
                        <strong>Control:</strong> You may withdraw consent and request deletion anytime.
                      </li>
                    </ul>
                  </div>
                </div>

                <label className="mt-4 flex items-start gap-2.5 text-xs text-slate-800">
                  <input
                    type="checkbox"
                    checked={consentChecked}
                    onChange={(e) => setConsentChecked(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-slate-300 text-indigo-600"
                  />
                  <span>
                    I explicitly consent to event-scoped face matching for this event.
                  </span>
                </label>

                <Button
                  className="mt-4 w-full"
                  disabled={!consentChecked || submitting}
                  onClick={handleAcceptConsent}
                >
                  <ScanFace className="h-4 w-4" />
                  {submitting ? "Recording consent..." : "Continue with Selfie Matching"}
                </Button>
              </div>
            )}

            {preview.access_policy.allow_manual_browsing && (
              <Button
                variant="secondary"
                className="mt-3 w-full"
                onClick={() => setStep("manual_browse")}
              >
                <FolderOpen className="h-4 w-4" />
                Browse collections manually (no selfie)
              </Button>
            )}
          </Card>
        )}

        {step === "selfie_ready" && (
          <Card className="p-6 text-center">
            <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-500" />
            <h2 className="mt-3 text-base font-semibold text-slate-900">
              Consent recorded
            </h2>
            <p className="mt-1.5 text-sm text-slate-600">
              Your event-scoped consent is saved. Selfie capture &amp; AI face matching connect automatically when Stage 3 AI Photo Intelligence is activated.
            </p>
            <Button
              variant="secondary"
              className="mt-5 w-full"
              onClick={() => setStep("manual_browse")}
            >
              View event collections
            </Button>
          </Card>
        )}

        {step === "manual_browse" && (
          <Card className="p-6">
            <h2 className="text-base font-semibold text-slate-900">
              Event Collections
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Non-biometric browsing enabled. Published gallery thumbnails appear here once the photographer publishes this event.
            </p>
            <div className="mt-4 space-y-2">
              {preview.collections.map((c) => (
                <div
                  key={c.id}
                  className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-medium text-slate-800"
                >
                  <span>{c.name}</span>
                  <span className="text-xs text-slate-400">Ready for Stage 3</span>
                </div>
              ))}
            </div>
            <button
              onClick={() => setStep("consent")}
              className="mt-5 w-full text-center text-xs font-medium text-indigo-600 hover:underline"
            >
              Back to access options
            </button>
          </Card>
        )}

        <p className="mt-6 text-center text-[11px] text-slate-400">
          Powered by {BRAND.name} · Event-scoped private access
        </p>
      </div>
    </div>
  );
}
