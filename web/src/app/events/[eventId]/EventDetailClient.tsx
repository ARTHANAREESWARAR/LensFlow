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
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
      >
        <ArrowLeft className="h-4 w-4" /> Back to events
      </Link>

      <div className="mt-4 flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              {event.name}
            </h1>
            <EventStatusBadge status={event.status} />
          </div>
          <p className="mt-1 text-sm text-slate-500">
            {event.event_type} · {formatDate(event.event_date)} · {event.venue} ·{" "}
            {event.media_count} photos ({formatBytes(event.storage_bytes_used)})
          </p>
        </div>

        {can("events:update") && (
          <select
            value={event.status}
            onChange={(e) => handleStatusChange(e.target.value as EventStatus)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 focus:border-indigo-500 focus:outline-none"
          >
            {EVENT_STATUS_FLOW.map((s) => (
              <option key={s} value={s}>
                {EVENT_STATUS_LABELS[s]}
              </option>
            ))}
          </select>
        )}
      </div>

      {error && (
        <div className="mt-4 rounded-lg bg-rose-50 p-3 text-xs text-rose-700 ring-1 ring-rose-200">
          {error}
        </div>
      )}

      {/* Animated Tabs with Smooth Shared Underline */}
      <div className="mt-6 flex gap-1 overflow-x-auto border-b border-slate-200">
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
              className={`relative shrink-0 px-4 py-2.5 text-sm font-medium transition-colors ${
                active
                  ? "text-indigo-700"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              {t.label}
              {active && (
                <motion.span
                  layoutId="event-tab-underline"
                  transition={{ type: "spring", stiffness: 420, damping: 32 }}
                  className="absolute inset-x-0 bottom-0 h-0.5 rounded-full bg-indigo-600"
                />
              )}
            </button>
          );
        })}
      </div>

      {/* MEDIA TAB */}
      {tab === "media" && (
        <div className="mt-6 space-y-6">
          {can("media:upload") && (
            <Card className="p-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="text-sm font-semibold text-slate-900">
                    Upload original photos (
                    {getActiveStorageProvider() === "firestore_inline"
                      ? "free cloud storage · auto-compressed"
                      : getActiveStorageProvider() === "local"
                      ? "local MVP storage"
                      : "resumable, private Firebase Storage"}
                    )
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500">
                    JPG, PNG, WebP, HEIC, or TIFF · up to 50 MB each · stored under{" "}
                    <code>studios/{activeStudio?.id}/events/{event.id}/</code>
                  </p>
                </div>
                <select
                  value={selectedCollectionId}
                  onChange={(e) => setSelectedCollectionId(e.target.value)}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700"
                >
                  {event.collections.map((c) => (
                    <option key={c.id} value={c.id}>
                      Collection: {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <label className="mt-3 flex items-center gap-2 text-xs text-slate-600">
                <input
                  type="checkbox"
                  checked={autoPublishToQr}
                  onChange={(e) => setAutoPublishToQr(e.target.checked)}
                  className="h-3.5 w-3.5 rounded border-slate-300 text-indigo-600"
                />
                <span>
                  Auto-publish uploaded photos immediately to the active Guest QR gallery
                </span>
              </label>

              <label className="mt-4 flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 px-6 py-8 text-center transition-colors hover:border-indigo-400 hover:bg-indigo-50/40">
                <UploadCloud className="h-8 w-8 text-indigo-500" />
                <span className="mt-2 text-sm font-semibold text-slate-900">
                  Click to choose photos to upload
                </span>
                <span className="mt-1 text-xs text-slate-500">
                  {getActiveStorageProvider() === "firestore_inline"
                    ? "Select multiple photos — auto-compressed & stored live in Cloud Firestore (switch to Firebase Storage/R2 anytime)"
                    : getActiveStorageProvider() === "local"
                    ? "Select multiple files — saved locally in web/.local-storage (switch to Firebase/Cloud Storage anytime)"
                    : "Select multiple files — uploads run directly to private Firebase Storage"}
                </span>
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
                        transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                        className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs shadow-sm"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate font-medium text-slate-800">
                            {u.fileName} ({formatBytes(u.size)})
                          </span>
                          <span
                            className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                              u.status === "error"
                                ? "bg-rose-50 text-rose-700"
                                : u.status === "done"
                                ? "bg-emerald-50 text-emerald-700"
                                : u.status === "enhancing"
                                ? "bg-amber-50 text-amber-700"
                                : "bg-indigo-50 text-indigo-700"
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
                          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                            <motion.div
                              initial={false}
                              animate={{
                                width: u.status === "enhancing" ? "100%" : `${u.progress}%`,
                              }}
                              transition={{ duration: 0.35, ease: "easeOut" }}
                              className={`h-full ${
                                u.status === "enhancing"
                                  ? "bg-gradient-to-r from-indigo-500 via-amber-400 to-emerald-500 animate-pulse"
                                  : "bg-indigo-600"
                              }`}
                            />
                          </div>
                        )}
                        {u.status === "done" && u.adjustments && u.adjustments.length > 0 && (
                          <p className="mt-1.5 flex items-center gap-1 text-[10px] font-medium text-emerald-700">
                            <Sparkles className="h-3 w-3 shrink-0" />
                            Auto AI: {u.adjustments.join(" · ")}
                          </p>
                        )}
                        {u.error && <p className="mt-1 text-rose-600">{u.error}</p>}
                      </motion.div>
                    ))}
                  </AnimatePresence>
                </div>
              )}
            </Card>
          )}

          {media.length === 0 ? (
            <Card className="p-10 text-center text-sm text-slate-500">
              No photos uploaded to this event yet.
            </Card>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
              {media.map((item) => (
                <Card key={item.id} className="overflow-hidden">
                  <div className="aspect-[4/3] bg-slate-100">
                    {item.thumbnail_url ? (
                      <img
                        src={item.thumbnail_url}
                        alt={item.file_name}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center text-xs text-slate-400">
                        Private Asset
                      </div>
                    )}
                  </div>
                  <div className="p-3">
                    <p className="truncate text-xs font-semibold text-slate-900">
                      {item.file_name}
                    </p>
                    <div className="mt-2 flex items-center justify-between gap-2">
                      <MediaStatusBadge status={item.status} />
                      <span className="text-[11px] text-slate-400">
                        {formatBytes(item.size_bytes)}
                      </span>
                    </div>
                    {can("media:delete") && (
                      <button
                        onClick={() => handleDeleteMedia(item)}
                        className="mt-2 inline-flex items-center gap-1 text-[11px] text-rose-600 hover:underline"
                      >
                        <Trash2 className="h-3 w-3" /> Delete
                      </button>
                    )}
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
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

      {/* QR TAB */}
      {tab === "qr" && (
        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          <Card className="p-6">
            <h2 className="text-base font-semibold text-slate-900">
              Active Event QR Code
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Event-scoped, unguessable URL. Revoking invalidates guest access immediately.
            </p>

            {activeQr && qrDataUrl ? (
              <div className="mt-5 flex flex-col items-center text-center">
                <div className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
                  <img src={qrDataUrl} alt="Event QR Code" className="h-56 w-56" />
                </div>
                <p className="mt-3 max-w-full truncate rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-mono text-slate-700">
                  {guestUrl}
                </p>
                <div className="mt-4 flex flex-wrap justify-center gap-2">
                  <Button size="sm" variant="secondary" onClick={copyGuestLink}>
                    {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                    {copied ? "Copied!" : "Copy link"}
                  </Button>
                  <a href={qrDataUrl} download={`${event.name}-qr.png`}>
                    <Button size="sm" variant="secondary">
                      <Download className="h-3.5 w-3.5" /> Download PNG
                    </Button>
                  </a>
                  <Link href={`/g/${activeQr.token}`} target="_blank">
                    <Button size="sm" variant="secondary">
                      <ExternalLink className="h-3.5 w-3.5" /> Open guest page
                    </Button>
                  </Link>
                </div>

                {can("qr:manage") && (
                  <div className="mt-5 flex flex-wrap justify-center gap-2 border-t border-slate-100 pt-4 w-full">
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => handleGenerateQr(true)}
                      disabled={creatingQr}
                    >
                      <RefreshCw className="h-3.5 w-3.5" /> Regenerate
                    </Button>
                    <Button
                      size="sm"
                      variant="danger"
                      onClick={handleRevokeQr}
                    >
                      <Ban className="h-3.5 w-3.5" /> Revoke QR
                    </Button>
                  </div>
                )}
              </div>
            ) : (
              <div className="mt-6 rounded-xl border border-dashed border-slate-200 bg-slate-50 p-8 text-center">
                <QrCode className="mx-auto h-10 w-10 text-slate-300" />
                <p className="mt-2 text-sm font-semibold text-slate-900">
                  No active QR code
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Configure access policy on the right and generate your event QR.
                </p>
              </div>
            )}
          </Card>

          <Card className="p-6">
            <h2 className="text-base font-semibold text-slate-900">
              QR Access Policy
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Control privacy, expiry, consent options, and download rules before issuing a QR.
            </p>

            <div className="mt-5 space-y-4">
              <div>
                <Label htmlFor="qr-mode">Access mode</Label>
                <select
                  id="qr-mode"
                  value={qrMode}
                  onChange={(e) => setQrMode(e.target.value as GuestAccessMode)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900"
                >
                  <option value="open">Open QR with safeguards</option>
                  <option value="password">Password-protected QR</option>
                  <option value="otp">OTP Verification (coming in Stage 3)</option>
                </select>
              </div>

              {qrMode === "password" && (
                <div>
                  <Label htmlFor="qr-pass">Guest access password</Label>
                  <Input
                    id="qr-pass"
                    type="password"
                    value={qrPassword}
                    onChange={(e) => setQrPassword(e.target.value)}
                    placeholder="Stored as salted SHA-256 hash"
                  />
                </div>
              )}

              <div>
                <Label htmlFor="qr-exp">Expiry (days, 0 = never)</Label>
                <Input
                  id="qr-exp"
                  type="number"
                  min={0}
                  max={365}
                  value={qrExpiryDays}
                  onChange={(e) => setQrExpiryDays(Number(e.target.value))}
                />
              </div>

              <div className="space-y-2.5 text-sm text-slate-700">
                <label className="flex items-center gap-2.5">
                  <input
                    type="checkbox"
                    checked={allowSelfie}
                    onChange={(e) => setAllowSelfie(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-indigo-600"
                  />
                  Offer consent-gated selfie matching
                </label>
                <label className="flex items-center gap-2.5">
                  <input
                    type="checkbox"
                    checked={allowManual}
                    onChange={(e) => setAllowManual(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-indigo-600"
                  />
                  Allow non-biometric manual collection browsing
                </label>
                <label className="flex items-center gap-2.5">
                  <input
                    type="checkbox"
                    checked={allowDownloads}
                    onChange={(e) => setAllowDownloads(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-indigo-600"
                  />
                  Allow guest photo downloads
                </label>
              </div>

              {qrNotice && (
                <div className="rounded-lg bg-emerald-50 p-3 text-xs text-emerald-700 ring-1 ring-emerald-200">
                  {qrNotice}
                </div>
              )}

              {can("qr:manage") && (
                <div className="space-y-2">
                  {activeQr && (
                    <Button
                      className="w-full"
                      onClick={handleSavePolicy}
                      disabled={savingPolicy || creatingQr}
                    >
                      <Check className="h-4 w-4" />
                      {savingPolicy ? "Saving settings..." : "Save Policy (keeps same QR link)"}
                    </Button>
                  )}
                  <Button
                    variant={activeQr ? "secondary" : "primary"}
                    className="w-full"
                    onClick={() => handleGenerateQr(Boolean(activeQr))}
                    disabled={creatingQr || savingPolicy}
                  >
                    <QrCode className="h-4 w-4" />
                    {creatingQr
                      ? "Generating & syncing photos..."
                      : activeQr
                      ? "Generate New QR URL (revokes current)"
                      : "Generate Event QR"}
                  </Button>
                  {activeQr && (
                    <p className="text-center text-[11px] text-slate-500">
                      Use <strong>Save Policy</strong> to enable/disable downloads without changing the QR link.
                    </p>
                  )}
                </div>
              )}
            </div>
          </Card>
        </div>
      )}

      {/* DETAILS TAB */}
      {tab === "details" && (
        <div className="mt-6 grid gap-6 md:grid-cols-2">
          <Card className="p-6">
            <h2 className="text-sm font-semibold text-slate-900">
              Photo Collections
            </h2>
            <div className="mt-4 space-y-2">
              {event.collections.map((c) => (
                <div
                  key={c.id}
                  className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50 px-3.5 py-2.5 text-sm"
                >
                  <span className="font-medium text-slate-800">{c.name}</span>
                  <span className="text-xs text-slate-500">
                    {media.filter((m) => m.collection_id === c.id).length} photos
                  </span>
                </div>
              ))}
            </div>
          </Card>

          <Card className="p-6">
            <h2 className="text-sm font-semibold text-slate-900">
              Assigned Team &amp; Client
            </h2>
            <div className="mt-4 space-y-2">
              {event.assigned_members.map((m) => (
                <div
                  key={m.user_id}
                  className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50 px-3.5 py-2.5 text-sm"
                >
                  <div>
                    <p className="font-medium text-slate-900">{m.user_name}</p>
                    <p className="text-xs text-slate-500">{m.user_email}</p>
                  </div>
                  <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-medium text-indigo-700">
                    {ROLE_LABELS[m.role]}
                  </span>
                </div>
              ))}
            </div>
            <div className="mt-5 border-t border-slate-100 pt-4 text-xs text-slate-600 space-y-1">
              <p><strong>Client:</strong> {event.client_name}</p>
              {event.client_email && <p><strong>Email:</strong> {event.client_email}</p>}
              {event.client_phone && <p><strong>Phone:</strong> {event.client_phone}</p>}
            </div>
          </Card>
        </div>
      )}
    </AppShell>
  );
}
