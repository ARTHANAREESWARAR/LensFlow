"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import QRCode from "qrcode";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  Ban,
  Check,
  Copy,
  Download,
  ExternalLink,
  QrCode,
  RefreshCw,
  Sparkles,
  Trash2,
  UploadCloud,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { AIIntelligenceTab } from "@/components/AIIntelligenceTab";
import { AlbumDesignerTab } from "@/components/AlbumDesignerTab";
import { autoEnhanceImageDataUrl } from "@/lib/ai/enhance";
import { analyzeMediaAsset } from "@/lib/ai/analyzer";
import {
  Button,
  Card,
  EventStatusBadge,
  Input,
  Label,
  MediaStatusBadge,
  PageLoader,
} from "@/components/ui/primitives";
import { CINEMA_EASE, ShimmerText, SpotlightCard } from "@/components/ui/MotionPrimitives";
import { useAuth } from "@/lib/auth/AuthContext";
import { getRepositories } from "@/lib/repositories";
import {
  deleteStoredMedia,
  getActiveStorageProvider,
  startResumableMediaUpload,
  validateImageFile,
} from "@/lib/storage/media-storage";
import type {
  EventQR,
  EventRecord,
  EventStatus,
  GuestAccessMode,
  MediaAsset,
} from "@/lib/domain/types";
import {
  EVENT_STATUS_FLOW,
  EVENT_STATUS_LABELS,
  ROLE_LABELS,
} from "@/lib/domain/permissions";
import { formatBytes, formatDate, sha256Hex } from "@/lib/utils";

interface UploadItem {
  id: string;
  fileName: string;
  size: number;
  progress: number;
  status: "uploading" | "enhancing" | "done" | "error";
  adjustments?: string[];
  error?: string;
}

export function EventDetailClient() {
  const params = useParams<{ eventId: string }>();
  const [eventId, setEventId] = useState<string>("");

  useEffect(() => {
    const raw = params?.eventId;
    if (raw && raw !== "_") {
      setEventId(raw);
    } else if (typeof window !== "undefined") {
      const parts = window.location.pathname.split("/").filter(Boolean);
      if (parts[0] === "events" && parts[1] && parts[1] !== "new" && parts[1] !== "_") {
        setEventId(parts[1]);
      }
    }
  }, [params]);
  const { activeStudio, profile, can } = useAuth();
  const [tab, setTab] = useState<"media" | "ai" | "album" | "qr" | "details">("media");
  const [event, setEvent] = useState<EventRecord | null>(null);
  const [media, setMedia] = useState<MediaAsset[]>([]);
  const [qrs, setQrs] = useState<EventQR[]>([]);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);

  // Upload state
  const [selectedCollectionId, setSelectedCollectionId] = useState<string>("");
  const [autoPublishToQr, setAutoPublishToQr] = useState(true);
  const [uploads, setUploads] = useState<UploadItem[]>([]);
  const [error, setError] = useState<string | null>(null);

  // QR creation state
  const [qrMode, setQrMode] = useState<GuestAccessMode>("open");
  const [qrPassword, setQrPassword] = useState("");
  const [qrExpiryDays, setQrExpiryDays] = useState(30);
  const [allowSelfie, setAllowSelfie] = useState(true);
  const [allowManual, setAllowManual] = useState(true);
  const [allowDownloads, setAllowDownloads] = useState(true);
  const [creatingQr, setCreatingQr] = useState(false);
  const [savingPolicy, setSavingPolicy] = useState(false);
  const [qrNotice, setQrNotice] = useState<string | null>(null);

  const activeQr = qrs.find((q) => q.is_active) ?? null;

  const loadData = useCallback(async () => {
    if (!activeStudio || !eventId) return;
    setLoading(true);
    try {
      const repos = getRepositories();
      const ev = await repos.events.getById(eventId);
      setEvent(ev);
      if (ev && ev.studio_id === activeStudio.id) {
        if (!selectedCollectionId && ev.collections[0]) {
          setSelectedCollectionId(ev.collections[0].id);
        }
        const [assets, qrList] = await Promise.all([
          repos.media.listByEvent(activeStudio.id, ev.id),
          repos.eventQrs.listByEvent(activeStudio.id, ev.id),
        ]);
        setMedia(assets);
        setQrs(qrList);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load event.");
    } finally {
      setLoading(false);
    }
  }, [activeStudio, eventId, selectedCollectionId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    if (!activeQr) return;
    setQrMode(activeQr.access_policy.mode);
    setAllowSelfie(activeQr.access_policy.allow_selfie_matching);
    setAllowManual(activeQr.access_policy.allow_manual_browsing);
    setAllowDownloads(activeQr.access_policy.allow_downloads);
  }, [activeQr]);

  const handleSavePolicy = async () => {
    if (!activeQr || !activeStudio || !event || !profile) return;
    setError(null);
    setQrNotice(null);
    setSavingPolicy(true);
    try {
      const repos = getRepositories();
      const nextPasswordHash =
        qrMode === "password"
          ? qrPassword.trim()
            ? await sha256Hex(`${event.id}:${qrPassword.trim()}`)
            : activeQr.access_policy.password_hash
          : undefined;
      const nextPolicy: EventQR["access_policy"] = {
        ...activeQr.access_policy,
        mode: qrMode,
        password_hash: nextPasswordHash,
        allow_selfie_matching: allowSelfie,
        allow_manual_browsing: allowManual,
        allow_downloads: allowDownloads,
      };
      await repos.eventQrs.updatePolicy(activeQr.token, nextPolicy);
      setQrs((prev) =>
        prev.map((q) =>
          q.id === activeQr.id ? { ...q, access_policy: nextPolicy } : q
        )
      );
      setQrPassword("");
      setQrNotice(
        `QR settings saved on the same link! Guest downloads are now ${
          allowDownloads ? "ENABLED" : "disabled"
        }.`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save QR policy.");
    } finally {
      setSavingPolicy(false);
    }
  };

  useEffect(() => {
    if (!activeQr || typeof window === "undefined") {
      setQrDataUrl(null);
      return;
    }
    const url = `${window.location.origin}/g/${activeQr.token}`;
    QRCode.toDataURL(url, { width: 320, margin: 2 }).then(setQrDataUrl).catch(console.error);
  }, [activeQr]);

  const handleFilesSelected = async (files: FileList | null) => {
    if (!files || !event || !activeStudio || !profile) return;
    const colId = selectedCollectionId || event.collections[0]?.id;
    if (!colId) return;

    const repos = getRepositories();
    setError(null);

    for (const file of Array.from(files)) {
      const tempId = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      const validationError = validateImageFile(file);
      if (validationError) {
        setUploads((prev) => [
          {
            id: tempId,
            fileName: file.name,
            size: file.size,
            progress: 0,
            status: "error",
            error: validationError,
          },
          ...prev,
        ]);
        continue;
      }

      setUploads((prev) => [
        { id: tempId, fileName: file.name, size: file.size, progress: 0, status: "uploading" },
        ...prev,
      ]);

      try {
        const handle = startResumableMediaUpload({
          studioId: activeStudio.id,
          eventId: event.id,
          collectionId: colId,
          file,
          onProgress: (percent) => {
            setUploads((prev) =>
              prev.map((u) => (u.id === tempId ? { ...u, progress: percent } : u))
            );
          },
        });
        const { storagePath, downloadUrl } = await handle.promise;
        const isInline = downloadUrl.startsWith("data:");

        // Step 2: AUTOMATIC AI Photo Enhancement (zero extra clicks!)
        setUploads((prev) =>
          prev.map((u) =>
            u.id === tempId
              ? { ...u, progress: 100, status: "enhancing" }
              : u
          )
        );

        let finalImageUrl = downloadUrl;
        let appliedAdjustments: string[] = [];
        if (isInline) {
          const enhanced = await autoEnhanceImageDataUrl(downloadUrl);
          if (enhanced.wasEnhanced) {
            finalImageUrl = enhanced.dataUrl;
            appliedAdjustments = enhanced.appliedAdjustments;
          }
        }

        const finalIsInline = finalImageUrl.startsWith("data:");
        const asset = await repos.media.create({
          studio_id: activeStudio.id,
          event_id: event.id,
          collection_id: colId,
          file_name: file.name,
          content_type: file.type,
          size_bytes: file.size,
          storage_path: storagePath,
          download_url: finalIsInline ? undefined : finalImageUrl,
          thumbnail_url: finalImageUrl,
          status: "ready",
          uploaded_by_user_id: profile.id,
          uploaded_by_name: profile.display_name,
        });

        // Step 3: AUTOMATIC AI Quality & Scene Analysis
        const colName =
          event.collections.find((c) => c.id === colId)?.name ?? "Highlights";
        const aiResult = await analyzeMediaAsset({
          asset,
          collectionName: colName,
        }).catch(() => null);

        if (aiResult) {
          await repos.aiResults
            .upsert({
              ...aiResult,
              review_status: "approved",
              published_to_gallery: Boolean(autoPublishToQr && activeQr),
              notes: appliedAdjustments.length
                ? `Auto-enhanced: ${appliedAdjustments.join(", ")}`
                : undefined,
            })
            .catch(() => {});
        }

        // Step 4: Auto-publish enhanced photo directly to the active Guest QR gallery
        if (autoPublishToQr && activeQr && can("galleries:publish")) {
          await repos.gallery
            .publishItem({
              id: `${event.id}_${asset.id}`,
              studio_id: activeStudio.id,
              event_id: event.id,
              qr_token: activeQr.token,
              media_asset_id: asset.id,
              collection_id: asset.collection_id,
              collection_name: colName,
              file_name: asset.file_name,
              thumbnail_url: finalImageUrl,
              download_url:
                activeQr.access_policy.allow_downloads && !finalIsInline
                  ? finalImageUrl
                  : undefined,
              suggested_scene: aiResult?.suggested_scene ?? "Candid",
              tags: aiResult?.tags ?? [colName.toLowerCase(), "event"],
              quality_score: aiResult?.quality_score ?? 82,
              estimated_faces: aiResult?.estimated_faces ?? 1,
              published_at: new Date().toISOString(),
            })
            .catch((err) => console.warn("Auto-publish skipped:", err));
        }

        await repos.auditLogs.log({
          studio_id: activeStudio.id,
          event_id: event.id,
          actor_user_id: profile.id,
          actor_name: profile.display_name,
          action: "media.uploaded",
          target_type: "media_asset",
          target_id: asset.id,
          metadata: {
            file_name: asset.file_name,
            size_bytes: asset.size_bytes,
            ai_enhanced: appliedAdjustments.length > 0,
          },
        });

        setMedia((prev) => [asset, ...prev]);
        setEvent((prev) =>
          prev
            ? {
                ...prev,
                media_count: prev.media_count + 1,
                storage_bytes_used: prev.storage_bytes_used + file.size,
              }
            : prev
        );
        setUploads((prev) =>
          prev.map((u) =>
            u.id === tempId
              ? {
                  ...u,
                  progress: 100,
                  status: "done",
                  adjustments: appliedAdjustments,
                }
              : u
          )
        );
      } catch (err) {
        setUploads((prev) =>
          prev.map((u) =>
            u.id === tempId
              ? {
                  ...u,
                  status: "error",
                  error: err instanceof Error ? err.message : "Upload failed.",
                }
              : u
          )
        );
      }
    }
  };

  const handleDeleteMedia = async (asset: MediaAsset) => {
    if (!activeStudio || !profile || !event) return;
    if (!confirm(`Delete "${asset.file_name}"?`)) return;
    try {
      await deleteStoredMedia(asset.storage_path).catch(() => {});
      await getRepositories().gallery
        .unpublishItem(event.id, asset.id, activeQr?.token)
        .catch(() => {});
      await getRepositories().media.delete(
        asset.id,
        activeStudio.id,
        event.id,
        asset.size_bytes
      );
      await getRepositories().auditLogs.log({
        studio_id: activeStudio.id,
        event_id: event.id,
        actor_user_id: profile.id,
        actor_name: profile.display_name,
        action: "media.deleted",
        target_type: "media_asset",
        target_id: asset.id,
        metadata: { file_name: asset.file_name },
      });
      setMedia((prev) => prev.filter((m) => m.id !== asset.id));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Delete failed.");
    }
  };

  const handleGenerateQr = async (regenerate = false) => {
    if (!activeStudio || !event || !profile) return;
    setError(null);
    setCreatingQr(true);
    try {
      const repos = getRepositories();
      if (regenerate && activeQr) {
        await repos.eventQrs.revoke(activeQr.id, profile.id);
      }
      const expiresAt =
        qrExpiryDays > 0
          ? new Date(Date.now() + qrExpiryDays * 86400 * 1000).toISOString()
          : undefined;
      const passwordHash =
        qrMode === "password" && qrPassword.trim()
          ? await sha256Hex(`${event.id}:${qrPassword.trim()}`)
          : undefined;

      const created = await repos.eventQrs.create({
        studio_id: activeStudio.id,
        event_id: event.id,
        is_active: true,
        expires_at: expiresAt,
        access_policy: {
          mode: qrMode,
          password_hash: passwordHash,
          allow_selfie_matching: allowSelfie,
          allow_manual_browsing: allowManual,
          allow_downloads: allowDownloads,
          allow_sharing: true,
          allow_favourites: true,
          consent_retention_days: 30,
        },
        created_by_user_id: profile.id,
      });

      // Immediately copy any already-published gallery items into the new QR
      // subcollection so guests scanning the regenerated QR see all photos right away.
      try {
        const [published, aiList] = await Promise.all([
          repos.gallery.listPublishedByEvent(activeStudio.id, event.id).catch(() => []),
          repos.aiResults.listByEvent(activeStudio.id, event.id).catch(() => []),
        ]);
        const copiedIds = new Set<string>();
        const mediaMap = new Map(media.map((m) => [m.id, m]));
        const colMap = new Map(event.collections.map((c) => [c.id, c.name]));

        for (const item of published) {
          const isInline = (item.thumbnail_url || "").startsWith("data:");
          await repos.gallery.publishItem({
            ...item,
            qr_token: created.token,
            download_url:
              created.access_policy.allow_downloads && !isInline
                ? item.download_url || item.thumbnail_url
                : undefined,
          });
          copiedIds.add(item.media_asset_id);
        }

        // Fallback: also sync any AIResult flagged published_to_gallery
        for (const res of aiList) {
          if (!res.published_to_gallery || copiedIds.has(res.media_asset_id)) continue;
          const asset = mediaMap.get(res.media_asset_id);
          const thumbUrl = asset?.thumbnail_url || asset?.download_url;
          if (!asset || !thumbUrl) continue;
          const isInline = thumbUrl.startsWith("data:");
          await repos.gallery.publishItem({
            id: `${event.id}_${asset.id}`,
            studio_id: activeStudio.id,
            event_id: event.id,
            qr_token: created.token,
            media_asset_id: asset.id,
            collection_id: asset.collection_id,
            collection_name: colMap.get(asset.collection_id) ?? "Highlights",
            file_name: asset.file_name,
            thumbnail_url: thumbUrl,
            download_url:
              created.access_policy.allow_downloads && !isInline
                ? asset.download_url || thumbUrl
                : undefined,
            suggested_scene: res.suggested_scene,
            tags: res.tags,
            quality_score: res.quality_score,
            estimated_faces: res.estimated_faces,
            published_at: new Date().toISOString(),
          });
        }
      } catch (syncErr) {
        console.warn("Could not auto-copy published items to new QR:", syncErr);
      }

      await repos.auditLogs.log({
        studio_id: activeStudio.id,
        event_id: event.id,
        actor_user_id: profile.id,
        actor_name: profile.display_name,
        action: regenerate ? "qr.regenerated" : "qr.created",
        target_type: "event_qr",
        target_id: created.id,
        metadata: { mode: qrMode },
      });

      setQrs((prev) => [
        created,
        ...prev.map((q) => (q.is_active ? { ...q, is_active: false } : q)),
      ]);
      setQrPassword("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not generate QR.");
    } finally {
      setCreatingQr(false);
    }
  };

  const handleRevokeQr = async () => {
    if (!activeQr || !activeStudio || !event || !profile) return;
    if (!confirm("Revoke this event QR? Guests scanning it will immediately lose access.")) {
      return;
    }
    try {
      const repos = getRepositories();
      await repos.eventQrs.revoke(activeQr.id, profile.id);
      await repos.auditLogs.log({
        studio_id: activeStudio.id,
        event_id: event.id,
        actor_user_id: profile.id,
        actor_name: profile.display_name,
        action: "qr.revoked",
        target_type: "event_qr",
        target_id: activeQr.id,
      });
      setQrs((prev) =>
        prev.map((q) => (q.id === activeQr.id ? { ...q, is_active: false } : q))
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not revoke QR.");
    }
  };

  const handleStatusChange = async (newStatus: EventStatus) => {
    if (!event || !activeStudio || !profile) return;
    try {
      const repos = getRepositories();
      await repos.events.updateStatus(event.id, newStatus);
      await repos.auditLogs.log({
        studio_id: activeStudio.id,
        event_id: event.id,
        actor_user_id: profile.id,
        actor_name: profile.display_name,
        action: "event.status_changed",
        target_type: "event",
        target_id: event.id,
        metadata: { from: event.status, to: newStatus },
      });
      setEvent({ ...event, status: newStatus });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update status.");
    }
  };

  const guestUrl =
    activeQr && typeof window !== "undefined"
      ? `${window.location.origin}/g/${activeQr.token}`
      : "";

  const copyGuestLink = async () => {
    if (!guestUrl) return;
    await navigator.clipboard.writeText(guestUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (loading) return <AppShell><PageLoader label="Loading event..." /></AppShell>;
  if (!event) {
    return (
      <AppShell>
        <Card className="p-8 text-center">
          <p className="text-sm font-semibold text-slate-900">Event not found</p>
          <Link href="/events" className="mt-4 inline-block">
            <Button variant="secondary" size="sm">Back to events</Button>
          </Link>
        </Card>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <Link
        href="/events"
        className="inline-flex items-center gap-1.5 rounded-full bg-slate-900/5 px-3 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-900/10 hover:text-slate-900"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> Back to events
      </Link>

      {/* Cinema Dark-Obsidian Event Hero Banner */}
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: CINEMA_EASE }}
        className="relative mt-4 overflow-hidden rounded-3xl border border-slate-800/80 bg-gradient-to-br from-[#070b14] via-[#0f1629] to-[#13112b] p-6 text-white shadow-2xl shadow-slate-900/20 sm:p-7"
      >
        <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-indigo-500/25 blur-[80px]" />
        <div className="pointer-events-none absolute -bottom-20 left-1/4 h-48 w-48 rounded-full bg-amber-400/15 blur-[80px]" />

        <div className="relative z-10 flex flex-wrap items-start justify-between gap-5">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.06] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-widest text-amber-300">
                <Sparkles className="h-3 w-3" /> Studio Event Workspace
              </span>
              {activeQr ? (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                  <span className="relative flex h-1.5 w-1.5">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                    <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-400" />
                  </span>
                  QR Live
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 text-[10px] font-semibold text-slate-400">
                  No Active QR
                </span>
              )}
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-3">
              <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
                <ShimmerText>{event.name}</ShimmerText>
              </h1>
              <EventStatusBadge status={event.status} />
            </div>

            <p className="mt-2 text-xs text-slate-300 sm:text-sm">
              {event.event_type} · {formatDate(event.event_date)} · {event.venue}
            </p>

            {/* Quick Glowing Telemetry Pills */}
            <div className="mt-4 flex flex-wrap gap-2">
              <span className="rounded-xl border border-white/10 bg-white/[0.06] px-3 py-1.5 text-[11px] font-semibold text-slate-200 backdrop-blur-md">
                {event.media_count} photos
              </span>
              <span className="rounded-xl border border-white/10 bg-white/[0.06] px-3 py-1.5 text-[11px] font-semibold text-slate-200 backdrop-blur-md">
                {formatBytes(event.storage_bytes_used)} used
              </span>
              <span className="rounded-xl border border-white/10 bg-white/[0.06] px-3 py-1.5 text-[11px] font-semibold text-indigo-200 backdrop-blur-md">
                {event.collections.length} collections
              </span>
              <span className="rounded-xl border border-emerald-400/20 bg-emerald-500/10 px-3 py-1.5 text-[11px] font-semibold text-emerald-300 backdrop-blur-md">
                Auto AI Enhance ON
              </span>
            </div>
          </div>

          {can("events:update") && (
            <div className="shrink-0">
              <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Event Stage
              </label>
              <select
                value={event.status}
                onChange={(e) => handleStatusChange(e.target.value as EventStatus)}
                className="rounded-xl border border-white/15 bg-slate-900/90 px-3.5 py-2.5 text-sm font-medium text-white shadow-inner backdrop-blur-md transition-colors hover:border-amber-400/50 focus:border-amber-400 focus:outline-none"
              >
                {EVENT_STATUS_FLOW.map((s) => (
                  <option key={s} value={s} className="bg-slate-900 text-white">
                    {EVENT_STATUS_LABELS[s]}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      </motion.div>

      {error && (
        <motion.div
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs font-medium text-rose-700"
        >
          {error}
        </motion.div>
      )}

      {/* Sleek Floating Pill Tab Navigation */}
      <div className="mt-5 flex gap-1.5 overflow-x-auto rounded-2xl border border-slate-800/80 bg-[#0b101d] p-1.5 shadow-lg">
        {[
          { id: "media", label: `Media Library (${media.length})` },
          { id: "ai", label: "AI Intelligence" },
          { id: "album", label: "AI Album Designer" },
          { id: "qr", label: "Guest QR Access" },
          { id: "details", label: "Collections & Team" },
        ].map((t) => {
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id as typeof tab)}
              className={`relative shrink-0 rounded-xl px-4 py-2 text-xs font-semibold transition-colors sm:text-sm ${
                active
                  ? "text-white"
                  : "text-slate-400 hover:bg-white/[0.06] hover:text-slate-100"
              }`}
            >
              {active && (
                <motion.span
                  layoutId="event-tab-pill"
                  transition={{ type: "spring", stiffness: 420, damping: 32 }}
                  className="absolute inset-0 rounded-xl bg-gradient-to-r from-indigo-500 to-violet-600 shadow-lg shadow-indigo-500/35"
                />
              )}
              <span className="relative z-10">{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* MEDIA TAB */}
      {tab === "media" && (
        <motion.div
          key="tab-media"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: CINEMA_EASE }}
          className="mt-6 space-y-6"
        >
          {can("media:upload") && (
            <SpotlightCard
              spotlightColor="rgba(99, 102, 241, 0.16)"
              tilt={false}
              className="rounded-3xl border border-slate-800 bg-gradient-to-br from-[#0b101d] via-[#101628] to-[#0f1324] p-6 text-white shadow-xl"
            >
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-500/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-indigo-300">
                    <Sparkles className="h-3 w-3" /> Auto-Enhanced Upload Pipeline
                  </span>
                  <h2 className="mt-2 text-base font-bold text-white">
                    Upload original photos (
                    {getActiveStorageProvider() === "firestore_inline"
                      ? "free cloud storage · auto-compressed"
                      : getActiveStorageProvider() === "local"
                      ? "local MVP storage"
                      : "resumable, private Firebase Storage"}
                    )
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-400">
                    JPG, PNG, WebP, HEIC, or TIFF · up to 50 MB each · automatically enhanced &amp; indexed
                  </p>
                </div>
                <select
                  value={selectedCollectionId}
                  onChange={(e) => setSelectedCollectionId(e.target.value)}
                  className="rounded-xl border border-white/15 bg-slate-900/90 px-3.5 py-2 text-xs font-medium text-white focus:border-indigo-400 focus:outline-none sm:text-sm"
                >
                  {event.collections.map((c) => (
                    <option key={c.id} value={c.id} className="bg-slate-900 text-white">
                      Collection: {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <label className="mt-4 inline-flex cursor-pointer items-center gap-2.5 text-xs text-slate-300">
                <input
                  type="checkbox"
                  checked={autoPublishToQr}
                  onChange={(e) => setAutoPublishToQr(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-600 bg-slate-800 text-indigo-500"
                />
                <span>
                  Auto-publish uploaded photos immediately to the active Guest QR gallery
                </span>
              </label>

              <label className="group mt-4 flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-indigo-400/35 bg-white/[0.03] px-6 py-10 text-center transition-all hover:border-amber-400/60 hover:bg-white/[0.06]">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-lg shadow-indigo-500/30 transition-transform duration-300 group-hover:scale-110">
                  <UploadCloud className="h-7 w-7" />
                </div>
                <span className="mt-3 text-sm font-bold text-white">
                  Click or drop photos to upload &amp; auto-enhance
                </span>
                <span className="mt-1 max-w-md text-xs text-slate-400">
                  {getActiveStorageProvider() === "firestore_inline"
                    ? "Select multiple photos — auto-enhanced, compressed & stored live in Cloud Firestore"
                    : getActiveStorageProvider() === "local"
                    ? "Select multiple files — saved locally in web/.local-storage"
                    : "Select multiple files — uploads run directly to private Firebase Storage"}
                </span>
                <div className="mt-4 flex flex-wrap justify-center gap-2 text-[10px] font-semibold">
                  <span className="rounded-full bg-white/10 px-2.5 py-1 text-slate-200">1. Upload</span>
                  <span className="rounded-full bg-amber-500/20 px-2.5 py-1 text-amber-300">2. Auto AI Enhance</span>
                  <span className="rounded-full bg-indigo-500/20 px-2.5 py-1 text-indigo-300">3. Face Index</span>
                  <span className="rounded-full bg-emerald-500/20 px-2.5 py-1 text-emerald-300">4. Live on QR</span>
                </div>
                <input
                  type="file"
                  multiple
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    handleFilesSelected(e.target.files);
                    e.target.value = "";
                  }}
                />
              </label>

              {uploads.length > 0 && (
                <div className="mt-4 space-y-2">
                  <AnimatePresence initial={false}>
                    {uploads.slice(0, 8).map((u) => (
                      <motion.div
                        key={u.id}
                        initial={{ opacity: 0, y: -8, scale: 0.99 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 6 }}
                        transition={{ duration: 0.25, ease: CINEMA_EASE }}
                        className="rounded-xl border border-white/10 bg-black/35 px-3.5 py-2.5 text-xs backdrop-blur-md"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate font-medium text-slate-100">
                            {u.fileName} ({formatBytes(u.size)})
                          </span>
                          <span
                            className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                              u.status === "error"
                                ? "bg-rose-500/20 text-rose-300"
                                : u.status === "done"
                                ? "bg-emerald-500/20 text-emerald-300"
                                : u.status === "enhancing"
                                ? "bg-amber-500/20 text-amber-300"
                                : "bg-indigo-500/20 text-indigo-300"
                            }`}
                          >
                            {u.status === "enhancing" && (
                              <Sparkles className="h-3 w-3 animate-pulse" />
                            )}
                            {u.status === "error"
                              ? "Failed"
                              : u.status === "done"
                              ? "Enhanced & Published"
                              : u.status === "enhancing"
                              ? "AI Enhancing..."
                              : `Uploading ${u.progress}%`}
                          </span>
                        </div>
                        {(u.status === "uploading" || u.status === "enhancing") && (
                          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                            <motion.div
                              initial={false}
                              animate={{
                                width: u.status === "enhancing" ? "100%" : `${u.progress}%`,
                              }}
                              transition={{ duration: 0.35, ease: "easeOut" }}
                              className={`h-full ${
                                u.status === "enhancing"
                                  ? "animate-pulse bg-gradient-to-r from-indigo-500 via-amber-400 to-emerald-400"
                                  : "bg-indigo-500"
                              }`}
                            />
                          </div>
                        )}
                        {u.status === "done" && u.adjustments && u.adjustments.length > 0 && (
                          <p className="mt-1.5 flex items-center gap-1 text-[10px] font-medium text-emerald-300">
                            <Sparkles className="h-3 w-3 shrink-0" />
                            Auto AI: {u.adjustments.join(" · ")}
                          </p>
                        )}
                        {u.error && <p className="mt-1 text-rose-300">{u.error}</p>}
                      </motion.div>
                    ))}
                  </AnimatePresence>
                </div>
              )}
            </SpotlightCard>
          )}

          {media.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white/70 p-12 text-center text-sm text-slate-500">
              No photos uploaded to this event yet.
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
              {media.map((item, idx) => (
                <motion.div
                  key={item.id}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3, delay: Math.min(idx * 0.03, 0.25), ease: CINEMA_EASE }}
                  whileHover={{ y: -4 }}
                  className="group overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm transition-shadow hover:shadow-xl"
                >
                  <div className="relative aspect-[4/3] overflow-hidden bg-slate-900">
                    {item.thumbnail_url ? (
                      <img
                        src={item.thumbnail_url}
                        alt={item.file_name}
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center text-xs text-slate-400">
                        Private Asset
                      </div>
                    )}
                    <span className="absolute right-2 top-2 rounded-full bg-black/55 px-2 py-0.5 text-[10px] font-semibold text-white backdrop-blur-md">
                      {formatBytes(item.size_bytes)}
                    </span>
                  </div>
                  <div className="p-3">
                    <p className="truncate text-xs font-semibold text-slate-900">
                      {item.file_name}
                    </p>
                    <div className="mt-2 flex items-center justify-between gap-2">
                      <MediaStatusBadge status={item.status} />
                      {can("media:delete") && (
                        <button
                          onClick={() => handleDeleteMedia(item)}
                          className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium text-rose-600 transition-colors hover:bg-rose-50"
                        >
                          <Trash2 className="h-3 w-3" /> Delete
                        </button>
                      )}
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </motion.div>
      )}

      {/* AI INTELLIGENCE TAB (Stage 3) */}
      {tab === "ai" && (
        <AIIntelligenceTab
          event={event}
          media={media}
          activeQr={activeQr}
          onMediaStatusUpdated={(assetId) =>
            setMedia((prev) =>
              prev.map((m) => (m.id === assetId ? { ...m, status: "ready" } : m))
            )
          }
        />
      )}

      {/* AI ALBUM DESIGNER TAB (Stage 4) */}
      {tab === "album" && <AlbumDesignerTab event={event} media={media} />}

      {/* QR TAB — Peak Dark-Obsidian Cinema Experience */}
      {tab === "qr" && (
        <motion.div
          key="tab-qr"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: CINEMA_EASE }}
          className="mt-6 grid gap-6 lg:grid-cols-2"
        >
          <SpotlightCard
            spotlightColor="rgba(99, 102, 241, 0.18)"
            className="rounded-3xl border border-slate-800 bg-gradient-to-br from-[#070b14] via-[#0e1526] to-[#13112b] p-6 text-white shadow-2xl sm:p-7"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-white">
                  Active Event QR Code
                </h2>
                <p className="mt-1 text-xs text-slate-400">
                  Event-scoped, unguessable URL. Revoking invalidates guest access immediately.
                </p>
              </div>
              {activeQr && (
                <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-500/15 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                  <span className="relative flex h-2 w-2">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                    <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
                  </span>
                  LIVE
                </span>
              )}
            </div>

            {activeQr && qrDataUrl ? (
              <div className="mt-6 flex flex-col items-center text-center">
                {/* Animated glowing scanner frame around crisp white QR */}
                <div className="relative rounded-3xl bg-white p-4 shadow-[0_0_50px_rgba(99,102,241,0.3)]">
                  <span className="pointer-events-none absolute -left-1.5 -top-1.5 h-6 w-6 rounded-tl-xl border-l-4 border-t-4 border-amber-400" />
                  <span className="pointer-events-none absolute -right-1.5 -top-1.5 h-6 w-6 rounded-tr-xl border-r-4 border-t-4 border-amber-400" />
                  <span className="pointer-events-none absolute -bottom-1.5 -left-1.5 h-6 w-6 rounded-bl-xl border-b-4 border-l-4 border-amber-400" />
                  <span className="pointer-events-none absolute -bottom-1.5 -right-1.5 h-6 w-6 rounded-br-xl border-b-4 border-r-4 border-amber-400" />
                  <img src={qrDataUrl} alt="Event QR Code" className="h-56 w-56 rounded-xl" />
                </div>

                <p className="mt-5 max-w-full truncate rounded-xl border border-white/10 bg-black/40 px-3.5 py-2 font-mono text-xs text-indigo-200">
                  {guestUrl}
                </p>

                <div className="mt-4 flex flex-wrap justify-center gap-2">
                  <button
                    onClick={copyGuestLink}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white transition-all hover:bg-white/20"
                  >
                    {copied ? <Check className="h-3.5 w-3.5 text-emerald-300" /> : <Copy className="h-3.5 w-3.5" />}
                    {copied ? "Copied!" : "Copy link"}
                  </button>
                  <a
                    href={qrDataUrl}
                    download={`${event.name}-qr.png`}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white transition-all hover:bg-white/20"
                  >
                    <Download className="h-3.5 w-3.5" /> Download PNG
                  </a>
                  <Link
                    href={`/g/${activeQr.token}`}
                    target="_blank"
                    className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-500 to-violet-500 px-3.5 py-2 text-xs font-semibold text-white shadow-lg shadow-indigo-500/30 transition-all hover:from-indigo-400 hover:to-violet-400"
                  >
                    <ExternalLink className="h-3.5 w-3.5" /> Open guest page
                  </Link>
                </div>

                {can("qr:manage") && (
                  <div className="mt-5 flex w-full flex-wrap justify-center gap-2.5 border-t border-white/10 pt-5">
                    <button
                      onClick={() => handleGenerateQr(true)}
                      disabled={creatingQr}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.06] px-4 py-2 text-xs font-semibold text-slate-200 transition-all hover:bg-white/15 disabled:opacity-50"
                    >
                      <RefreshCw className="h-3.5 w-3.5" /> Regenerate
                    </button>
                    <button
                      onClick={handleRevokeQr}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600/90 px-4 py-2 text-xs font-semibold text-white shadow-lg shadow-rose-900/40 transition-all hover:bg-rose-500"
                    >
                      <Ban className="h-3.5 w-3.5" /> Revoke QR
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="mt-6 rounded-2xl border border-dashed border-white/15 bg-white/[0.03] p-10 text-center">
                <QrCode className="mx-auto h-12 w-12 text-slate-600" />
                <p className="mt-3 text-sm font-bold text-white">
                  No active QR code
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  Configure access policy on the right and generate your event QR.
                </p>
              </div>
            )}
          </SpotlightCard>

          <SpotlightCard
            spotlightColor="rgba(251, 191, 36, 0.14)"
            className="rounded-3xl border border-slate-800 bg-gradient-to-br from-[#070b14] via-[#0e1526] to-[#111827] p-6 text-white shadow-2xl sm:p-7"
          >
            <h2 className="text-lg font-bold text-white">
              QR Access Policy
            </h2>
            <p className="mt-1 text-xs text-slate-400">
              Control privacy, expiry, consent options, and download rules before issuing a QR.
            </p>

            <div className="mt-6 space-y-4">
              <div>
                <label htmlFor="qr-mode" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-300">
                  Access mode
                </label>
                <select
                  id="qr-mode"
                  value={qrMode}
                  onChange={(e) => setQrMode(e.target.value as GuestAccessMode)}
                  className="w-full rounded-xl border border-white/15 bg-slate-900/90 px-3.5 py-2.5 text-sm text-white focus:border-amber-400 focus:outline-none"
                >
                  <option value="open" className="bg-slate-900">Open QR with safeguards</option>
                  <option value="password" className="bg-slate-900">Password-protected QR</option>
                  <option value="otp" className="bg-slate-900">OTP Verification (coming soon)</option>
                </select>
              </div>

              {qrMode === "password" && (
                <div>
                  <label htmlFor="qr-pass" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-300">
                    Guest access password
                  </label>
                  <input
                    id="qr-pass"
                    type="password"
                    value={qrPassword}
                    onChange={(e) => setQrPassword(e.target.value)}
                    placeholder="Stored as salted SHA-256 hash"
                    className="w-full rounded-xl border border-white/15 bg-slate-900/90 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-amber-400 focus:outline-none"
                  />
                </div>
              )}

              <div>
                <label htmlFor="qr-exp" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-300">
                  Expiry (days, 0 = never)
                </label>
                <input
                  id="qr-exp"
                  type="number"
                  min={0}
                  max={365}
                  value={qrExpiryDays}
                  onChange={(e) => setQrExpiryDays(Number(e.target.value))}
                  className="w-full rounded-xl border border-white/15 bg-slate-900/90 px-3.5 py-2.5 text-sm text-white focus:border-amber-400 focus:outline-none"
                />
              </div>

              <div className="space-y-2.5 pt-1 text-sm text-slate-200">
                <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5 transition-colors hover:bg-white/[0.08]">
                  <input
                    type="checkbox"
                    checked={allowSelfie}
                    onChange={(e) => setAllowSelfie(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-500 bg-slate-800 text-indigo-500"
                  />
                  <span>Offer consent-gated selfie matching</span>
                </label>
                <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5 transition-colors hover:bg-white/[0.08]">
                  <input
                    type="checkbox"
                    checked={allowManual}
                    onChange={(e) => setAllowManual(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-500 bg-slate-800 text-indigo-500"
                  />
                  <span>Allow non-biometric manual collection browsing</span>
                </label>
                <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5 transition-colors hover:bg-white/[0.08]">
                  <input
                    type="checkbox"
                    checked={allowDownloads}
                    onChange={(e) => setAllowDownloads(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-500 bg-slate-800 text-indigo-500"
                  />
                  <span>Allow guest photo downloads (after selfie match)</span>
                </label>
              </div>

              {qrNotice && (
                <div className="rounded-xl border border-emerald-400/30 bg-emerald-500/15 p-3 text-xs font-medium text-emerald-300">
                  {qrNotice}
                </div>
              )}

              {can("qr:manage") && (
                <div className="space-y-2.5 pt-2">
                  {activeQr && (
                    <button
                      className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-500 via-violet-500 to-fuchsia-500 px-4 py-3 text-sm font-bold text-white shadow-lg shadow-indigo-500/30 transition-all hover:scale-[1.01] hover:shadow-indigo-500/50 disabled:opacity-50"
                      onClick={handleSavePolicy}
                      disabled={savingPolicy || creatingQr}
                    >
                      <Check className="h-4 w-4" />
                      {savingPolicy ? "Saving settings..." : "Save Policy (keeps same QR link)"}
                    </button>
                  )}
                  <button
                    className={`flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold transition-all disabled:opacity-50 ${
                      activeQr
                        ? "border border-white/15 bg-white/[0.06] text-slate-100 hover:bg-white/15"
                        : "bg-gradient-to-r from-indigo-500 via-violet-500 to-amber-400 text-white shadow-lg shadow-indigo-500/30"
                    }`}
                    onClick={() => handleGenerateQr(Boolean(activeQr))}
                    disabled={creatingQr || savingPolicy}
                  >
                    <QrCode className="h-4 w-4" />
                    {creatingQr
                      ? "Generating & syncing photos..."
                      : activeQr
                      ? "Generate New QR URL (revokes current)"
                      : "Generate Event QR"}
                  </button>
                  {activeQr && (
                    <p className="text-center text-[11px] text-slate-400">
                      Use <strong className="text-slate-200">Save Policy</strong> to enable/disable downloads without changing the QR link.
                    </p>
                  )}
                </div>
              )}
            </div>
          </SpotlightCard>
        </motion.div>
      )}

      {/* DETAILS TAB */}
      {tab === "details" && (
        <motion.div
          key="tab-details"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: CINEMA_EASE }}
          className="mt-6 grid gap-6 md:grid-cols-2"
        >
          <SpotlightCard
            spotlightColor="rgba(99, 102, 241, 0.14)"
            className="rounded-3xl border border-slate-800 bg-gradient-to-br from-[#070b14] via-[#0e1526] to-[#111827] p-6 text-white shadow-xl"
          >
            <h2 className="text-base font-bold text-white">
              Photo Collections
            </h2>
            <div className="mt-4 space-y-2.5">
              {event.collections.map((c) => (
                <div
                  key={c.id}
                  className="flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm transition-colors hover:bg-white/[0.08]"
                >
                  <span className="font-semibold text-white">{c.name}</span>
                  <span className="rounded-full bg-indigo-500/20 px-2.5 py-0.5 text-xs font-semibold text-indigo-300">
                    {media.filter((m) => m.collection_id === c.id).length} photos
                  </span>
                </div>
              ))}
            </div>
          </SpotlightCard>

          <SpotlightCard
            spotlightColor="rgba(251, 191, 36, 0.14)"
            className="rounded-3xl border border-slate-800 bg-gradient-to-br from-[#070b14] via-[#0e1526] to-[#111827] p-6 text-white shadow-xl"
          >
            <h2 className="text-base font-bold text-white">
              Assigned Team &amp; Client
            </h2>
            <div className="mt-4 space-y-2.5">
              {event.assigned_members.map((m) => (
                <div
                  key={m.user_id}
                  className="flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm"
                >
                  <div>
                    <p className="font-semibold text-white">{m.user_name}</p>
                    <p className="text-xs text-slate-400">{m.user_email}</p>
                  </div>
                  <span className="rounded-full border border-indigo-400/25 bg-indigo-500/15 px-2.5 py-0.5 text-xs font-semibold text-indigo-300">
                    {ROLE_LABELS[m.role]}
                  </span>
                </div>
              ))}
            </div>
            <div className="mt-5 space-y-1.5 border-t border-white/10 pt-4 text-xs text-slate-300">
              <p><strong className="text-white">Client:</strong> {event.client_name}</p>
              {event.client_email && <p><strong className="text-white">Email:</strong> {event.client_email}</p>}
              {event.client_phone && <p><strong className="text-white">Phone:</strong> {event.client_phone}</p>}
            </div>
          </SpotlightCard>
        </motion.div>
      )}
    </AppShell>
  );
}
