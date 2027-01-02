"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { createPortal } from "react-dom";
import {
  BookOpen,
  Camera,
  Check,
  Download,
  Flag,
  FolderOpen,
  Heart,
  Loader2,
  Lock,
  ScanFace,
  Search,
  Share2,
  ShieldAlert,
  Sparkles,
  Upload,
  X,
} from "lucide-react";
import JSZip from "jszip";
import { BRAND } from "@/config/brand";
import { getRepositories } from "@/lib/repositories";
import {
  extractFaceDescriptorsFromFileWithDebug,
  extractFaceDescriptorsFromSrc,
  loadFaceModels,
  matchSelfieAgainstPhotoDescriptors,
  type PhotoFaceMatch,
} from "@/lib/ai/face-recognition";
import {
  classifyEventCategory,
  exportAlbumToPdf,
  generateAlbumDraft,
} from "@/lib/album/engine";
import {
  analyzeSelectedPhotosMood,
  matchBestStylesForPhotos,
} from "@/lib/album/photo-ai";
import { FlipBookAlbumViewer } from "@/components/FlipBookAlbumViewer";
import type {
  AlbumProject,
  EventPublicPreview,
  EventRecord,
  MediaAsset,
  PublishedGalleryItem,
} from "@/lib/domain/types";
import { formatDate, generateId } from "@/lib/utils";
import { Button, Card, Input, PageLoader } from "@/components/ui/primitives";

type GuestView = "entry" | "gallery";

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
  const [galleryItems, setGalleryItems] = useState<PublishedGalleryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [galleryLoading, setGalleryLoading] = useState(false);
  const [view, setView] = useState<GuestView>("entry");

  // Consent & matching state
  const [consentChecked, setConsentChecked] = useState(false);
  const [consentGiven, setConsentGiven] = useState(false);
  const [guestSessionId, setGuestSessionId] = useState<string>("");
  const [matchingMode, setMatchingMode] = useState<"all" | "selfie">("all");
  const [confidenceThreshold, setConfidenceThreshold] = useState(50);
  const [selfieSelected, setSelfieSelected] = useState<string | null>(null);
  const [matchingBusy, setMatchingBusy] = useState(false);
  const [matchingStatus, setMatchingStatus] = useState<string | null>(null);
  const [faceMatches, setFaceMatches] = useState<Record<string, PhotoFaceMatch>>({});
  const descriptorsCacheRef = useRef<Map<string, Float32Array[]>>(new Map());
  const [submitting, setSubmitting] = useState(false);

  // Gallery browsing state
  const [activeCollection, setActiveCollection] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [favouritesOnly, setFavouritesOnly] = useState(false);
  const [favourites, setFavourites] = useState<Set<string>>(new Set());
  const [reportedIds, setReportedIds] = useState<Set<string>>(new Set());
  const [copiedShare, setCopiedShare] = useState(false);
  const [downloadingAll, setDownloadingAll] = useState(false);
  const [downloadProgress, setDownloadProgress] = useState<{
    done: number;
    total: number;
  } | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Automated Instant Guest Album state (created automatically after selfie match!)
  const [guestAlbum, setGuestAlbum] = useState<AlbumProject | null>(null);
  const [guestAlbumScope, setGuestAlbumScope] = useState<"matched" | "all" | null>(null);
  const [buildingGuestAlbum, setBuildingGuestAlbum] = useState(false);
  const [guestAlbumViewIdx, setGuestAlbumViewIdx] = useState(0);
  const [exportingGuestPdf, setExportingGuestPdf] = useState(false);

  useEffect(() => {
    if (!token) return;
    const storedSession =
      typeof window !== "undefined"
        ? window.localStorage.getItem(`lf_guest_session_${token}`)
        : null;
    const session = storedSession || generateId();
    setGuestSessionId(session);
    if (typeof window !== "undefined" && !storedSession) {
      window.localStorage.setItem(`lf_guest_session_${token}`, session);
    }

    const storedFavs =
      typeof window !== "undefined"
        ? window.localStorage.getItem(`lf_guest_favs_${token}`)
        : null;
    if (storedFavs) {
      try {
        setFavourites(new Set(JSON.parse(storedFavs) as string[]));
      } catch {
        // ignore corrupt cache
      }
    }

    let cancelled = false;
    (async () => {
      try {
        const repos = getRepositories();
        const data = await repos.eventQrs.getPublicPreviewByToken(token);
        if (!cancelled) setPreview(data);
        if (data && data.is_active && !data.is_expired) {
          setGalleryLoading(true);
          try {
            const items = await repos.gallery.listPublishedByQrToken(
              data.studio_id,
              data.event_id,
              token
            );
            if (!cancelled) setGalleryItems(items);
          } catch (galleryErr) {
            console.error("Failed to load published gallery items:", galleryErr);
            if (!cancelled) {
              setError(
                galleryErr instanceof Error
                  ? galleryErr.message
                  : "Could not load published photos."
              );
            }
          } finally {
            if (!cancelled) setGalleryLoading(false);
          }
        }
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

  const toggleFavourite = (assetId: string) => {
    setFavourites((prev) => {
      const next = new Set(prev);
      if (next.has(assetId)) next.delete(assetId);
      else next.add(assetId);
      if (typeof window !== "undefined") {
        window.localStorage.setItem(
          `lf_guest_favs_${token}`,
          JSON.stringify(Array.from(next))
        );
      }
      return next;
    });
  };

  const handleAcceptConsent = async () => {
    if (!preview || !consentChecked) return;
    setError(null);
    setSubmitting(true);
    try {
      await getRepositories().consents.record({
        studio_id: preview.studio_id,
        event_id: preview.event_id,
        qr_token: preview.qr_token,
        guest_session_id: guestSessionId || generateId(),
        purpose: "face_matching",
        consent_given: true,
        retention_days: preview.access_policy.consent_retention_days || 30,
        policy_version: "v1.0",
      });
      setConsentGiven(true);
      setMatchingMode("selfie");
      setView("gallery");
      setNotice("Consent recorded. Upload or take a selfie to filter likely matches.");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not record consent. You can still browse manually."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleSelfieUpload = async (file: File | null) => {
    if (!file || matchingBusy) return;
    setError(null);
    setNotice(null);
    setMatchingBusy(true);
    setSelfieSelected(file.name);
    setMatchingMode("selfie");

    try {
      setMatchingStatus("Loading AI face models (first time only)...");
      await loadFaceModels();

      setMatchingStatus("Detecting your face in selfie...");
      const { descriptors: selfieDescriptors, debugInfo } =
        await extractFaceDescriptorsFromFileWithDebug(file);
      if (selfieDescriptors.length === 0) {
        setFaceMatches({});
        setSelfieSelected(null);
        setMatchingMode("all");
        setError(
          `No clear face detected in your selfie. Please try a well-lit, front-facing selfie (${debugInfo}).`
        );
        return;
      }

      // Pick the primary (first/largest) face from the selfie
      const selfieDescriptor = selfieDescriptors[0];
      const nextMatches: Record<string, PhotoFaceMatch> = {};
      let skippedNoFace = 0;

      for (let i = 0; i < galleryItems.length; i++) {
        const item = galleryItems[i];
        setMatchingStatus(`Scanning photo ${i + 1}/${galleryItems.length}...`);
        const src = item.thumbnail_url || item.download_url;
        if (!src) continue;

        let photoDescriptors = descriptorsCacheRef.current.get(item.media_asset_id);
        if (!photoDescriptors) {
          try {
            photoDescriptors = await extractFaceDescriptorsFromSrc(src);
          } catch {
            photoDescriptors = [];
          }
          descriptorsCacheRef.current.set(item.media_asset_id, photoDescriptors);
        }

        const result = matchSelfieAgainstPhotoDescriptors(
          selfieDescriptor,
          photoDescriptors,
          item.media_asset_id
        );
        if (result.faceCount === 0) skippedNoFace++;
        nextMatches[item.media_asset_id] = result;
      }

      setFaceMatches(nextMatches);
      const matchedCount = Object.values(nextMatches).filter(
        (m) => m.confidencePercent >= confidenceThreshold
      ).length;
      setNotice(
        `Real AI face scan complete! Found ${matchedCount} matching photo(s) out of ${galleryItems.length}${
          skippedNoFace > 0
            ? ` (${skippedNoFace} non-face image/logo skipped)`
            : ""
        }. Selfie stayed 100% on your device.`
      );
    } catch (err) {
      setFaceMatches({});
      setError(
        err instanceof Error
          ? err.message
          : "Face recognition failed. Please try another selfie or browse manually."
      );
    } finally {
      setMatchingBusy(false);
      setMatchingStatus(null);
    }
  };

  const handleWithdrawConsent = () => {
    setConsentGiven(false);
    setSelfieSelected(null);
    setFaceMatches({});
    setMatchingMode("all");
    setNotice("Selfie matching cleared. Switched back to manual collection browsing.");
  };

  const handleReportMatch = async (item: PublishedGalleryItem) => {
    if (!preview) return;
    setError(null);
    try {
      await getRepositories().matchReports.create({
        studio_id: preview.studio_id,
        event_id: preview.event_id,
        qr_token: preview.qr_token,
        media_asset_id: item.media_asset_id,
        guest_session_id: guestSessionId || generateId(),
        reason: matchingMode === "selfie" ? "wrong_match" : "request_removal",
      });
      setReportedIds((prev) => new Set(prev).add(item.media_asset_id));
      setNotice("Report sent to the studio photographer for review.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not submit report.");
    }
  };

  const handleShare = async () => {
    if (typeof window === "undefined") return;
    await navigator.clipboard.writeText(window.location.href);
    setCopiedShare(true);
    setTimeout(() => setCopiedShare(false), 2000);
  };

  const handleDownloadAllZip = async (
    items: PublishedGalleryItem[],
    label: string
  ) => {
    if (!preview || items.length === 0 || downloadingAll) return;
    setError(null);
    setNotice(null);
    setDownloadingAll(true);
    setDownloadProgress({ done: 0, total: items.length });

    try {
      const zip = new JSZip();
      const usedNames = new Map<string, number>();

      for (let i = 0; i < items.length; i++) {
        const item = items[i];
        const src = item.download_url || item.thumbnail_url;
        if (!src) continue;

        let blob: Blob;
        if (src.startsWith("data:")) {
          const res = await fetch(src);
          blob = await res.blob();
        } else {
          const res = await fetch(src);
          if (!res.ok) continue;
          blob = await res.blob();
        }

        const rawName = (item.file_name || `photo-${i + 1}.jpg`).replace(
          /[^a-zA-Z0-9._-]/g,
          "_"
        );
        const count = (usedNames.get(rawName) ?? 0) + 1;
        usedNames.set(rawName, count);
        const fileName =
          count === 1
            ? rawName
            : rawName.replace(/(\.[^.]+)?$/, `-${count}$1`);

        zip.file(fileName, blob);
        setDownloadProgress({ done: i + 1, total: items.length });
      }

      const zipBlob = await zip.generateAsync({ type: "blob" });
      const safeEvent = preview.event_name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "");
      const url = URL.createObjectURL(zipBlob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${safeEvent || "event"}-${label}.zip`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 5000);

      setNotice(
        `Downloaded ${items.length} photo(s) as ${safeEvent || "event"}-${label}.zip!`
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not create ZIP download. Try saving photos individually."
      );
    } finally {
      setDownloadingAll(false);
      setDownloadProgress(null);
    }
  };

  const hasActiveFaceResults =
    matchingMode === "selfie" &&
    Boolean(selfieSelected) &&
    !matchingBusy &&
    Object.keys(faceMatches).length > 0;

  // ALL matched photos (regardless of active search/collection filter)
  const matchedGalleryItems = useMemo(() => {
    if (!hasActiveFaceResults) return [];
    return galleryItems
      .filter((item) => {
        const match = faceMatches[item.media_asset_id];
        return Boolean(match && match.faceCount > 0 && match.confidencePercent >= confidenceThreshold);
      })
      .sort(
        (a, b) =>
          (faceMatches[b.media_asset_id]?.confidencePercent ?? 0) -
          (faceMatches[a.media_asset_id]?.confidencePercent ?? 0)
      );
  }, [hasActiveFaceResults, galleryItems, faceMatches, confidenceThreshold]);

  // Strict privacy & UX rule: NEVER show downloads before selfie face match!
  const downloadsUnlocked =
    Boolean(preview?.access_policy.allow_downloads) && hasActiveFaceResults;

  // Automatically create an instant AI 3D Folding Album for the guest!
  const handleCreateGuestAlbum = async (scope: "matched" | "all") => {
    if (!preview) return;
    const sourceItems = scope === "matched" ? matchedGalleryItems : galleryItems;
    if (sourceItems.length === 0) return;

    setBuildingGuestAlbum(true);
    setError(null);
    try {
      const pseudoEvent: EventRecord = {
        id: preview.event_id,
        studio_id: preview.studio_id,
        name: preview.event_name,
        event_type: preview.event_type,
        event_date: preview.event_date,
        venue: preview.venue,
        client_name: preview.event_name,
        status: "gallery_published",
        collections: preview.collections,
        assigned_members: [],
        assigned_user_ids: [],
        media_count: sourceItems.length,
        storage_bytes_used: 0,
        created_by_user_id: "guest",
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      const pseudoMedia: MediaAsset[] = sourceItems.map((it) => ({
        id: it.media_asset_id,
        studio_id: it.studio_id,
        event_id: it.event_id,
        collection_id: it.collection_id,
        file_name: it.file_name,
        content_type: "image/jpeg",
        size_bytes: 0,
        storage_path: "",
        download_url: it.download_url,
        thumbnail_url: it.thumbnail_url,
        status: "ready",
        uploaded_by_user_id: "guest",
        uploaded_by_name: preview.studio_name,
        created_at: it.published_at,
        updated_at: it.published_at,
      }));

      // Step 1: Match occasion template automatically
      const match = classifyEventCategory(pseudoEvent, pseudoMedia.length, []);
      const bestTplId = match.templates[0]?.template.id ?? "wed_royal_maroon";

      // Step 2: Analyze ACTUAL selected photo pixels to pick the #1 background style!
      const mood = await analyzeSelectedPhotosMood(pseudoMedia);
      const topStyle =
        matchBestStylesForPhotos(mood, match.category, 1)[0]?.style.id ??
        "ps_bokeh_blend";

      // Step 3: Build optimal 1-to-30 slide album (zero repeats + 2-3 word quotes!)
      const draft = generateAlbumDraft({
        studioId: preview.studio_id,
        event: pseudoEvent,
        media: pseudoMedia,
        aiResults: [],
        templateId: bestTplId,
        albumSize: "12x24",
        pacingMode: "auto",
        createdByUserId: "guest",
      });

      const styledDraft: AlbumProject = {
        ...draft,
        spreads: draft.spreads.map((sp) => ({ ...sp, art_style: topStyle })),
      };

      setGuestAlbum(styledDraft);
      setGuestAlbumScope(scope);
      setGuestAlbumViewIdx(0);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create instant album.");
    } finally {
      setBuildingGuestAlbum(false);
    }
  };

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = galleryItems.filter((item) => {
      if (activeCollection !== "all" && item.collection_id !== activeCollection) {
        return false;
      }
      if (favouritesOnly && !favourites.has(item.media_asset_id)) {
        return false;
      }
      if (hasActiveFaceResults) {
        const match = faceMatches[item.media_asset_id];
        // Strictly reject images with 0 detected faces (logos/decor/text) or below threshold
        if (!match || match.faceCount === 0 || match.confidencePercent < confidenceThreshold) {
          return false;
        }
      }
      if (q) {
        const hay = `${item.file_name} ${item.collection_name} ${item.suggested_scene} ${item.tags.join(" ")}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (hasActiveFaceResults) {
      return [...list].sort(
        (a, b) =>
          (faceMatches[b.media_asset_id]?.confidencePercent ?? 0) -
          (faceMatches[a.media_asset_id]?.confidencePercent ?? 0)
      );
    }
    return list;
  }, [
    galleryItems,
    activeCollection,
    favouritesOnly,
    favourites,
    hasActiveFaceResults,
    faceMatches,
    confidenceThreshold,
    search,
  ]);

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
      <div className={`mx-auto ${view === "gallery" ? "max-w-5xl" : "max-w-md"}`}>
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
              This event has password protection enabled by the studio.
            </span>
          </Card>
        )}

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

        {/* ENTRY & BIOMETRIC CONSENT */}
        {view === "entry" && (
          <Card className="p-6">
            <h2 className="text-base font-semibold text-slate-900">
              Find your photos securely
            </h2>
            <p className="mt-1.5 text-sm text-slate-600">
              Choose whether to opt into selfie matching or browse published event collections manually.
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
                        <strong>Purpose:</strong> Find likely matches strictly within{" "}
                        <em>{preview.event_name}</em>.
                      </li>
                      <li>
                        <strong>Retention:</strong> Data stays event-scoped for{" "}
                        {preview.access_policy.consent_retention_days} days and is never used for training or cross-event search.
                      </li>
                      <li>
                        <strong>Control:</strong> Withdraw consent or report wrong matches anytime.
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
                onClick={() => {
                  setMatchingMode("all");
                  setView("gallery");
                }}
              >
                <FolderOpen className="h-4 w-4" />
                Browse published gallery ({galleryItems.length})
              </Button>
            )}
          </Card>
        )}

        {/* GALLERY VIEW */}
        {view === "gallery" && (
          <div className="space-y-5">
            {/* Selfie Matching Controls (only if opted in) */}
            {consentGiven && (
              <Card className="flex flex-wrap items-center justify-between gap-4 border-indigo-100 bg-indigo-50/50 p-4">
                <div className="flex items-start gap-3">
                  <Sparkles className="mt-0.5 h-5 w-5 text-indigo-600 shrink-0" />
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      {selfieSelected
                        ? `Matched using "${selfieSelected}"`
                        : "Take a selfie or upload a reference photo"}
                    </p>
                    <p className="text-xs text-slate-600">
                      {matchingBusy && matchingStatus
                        ? matchingStatus
                        : "Real 128-D AI face recognition runs locally on your device — logos & non-matching faces are excluded."}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <label className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold text-white ${matchingBusy ? "cursor-wait bg-indigo-400" : "cursor-pointer bg-indigo-600 hover:bg-indigo-700"}`}>
                    {matchingBusy ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Upload className="h-3.5 w-3.5" />
                    )}
                    {matchingBusy
                      ? "Scanning..."
                      : selfieSelected
                      ? "Change selfie"
                      : "Selfie / Photo"}
                    <input
                      type="file"
                      accept="image/*"
                      capture="user"
                      disabled={matchingBusy}
                      className="hidden"
                      onChange={(e) => {
                        handleSelfieUpload(e.target.files?.[0] ?? null);
                        e.target.value = "";
                      }}
                    />
                  </label>
                  <div className="flex items-center gap-2 text-xs text-slate-600">
                    <span>Threshold {confidenceThreshold}%</span>
                    <input
                      type="range"
                      min={40}
                      max={85}
                      step={5}
                      value={confidenceThreshold}
                      onChange={(e) => setConfidenceThreshold(Number(e.target.value))}
                      className="w-20 accent-indigo-600"
                    />
                  </div>
                  {hasActiveFaceResults && (
                    <button
                      onClick={() => setMatchingMode("all")}
                      className="text-xs font-medium text-indigo-600 hover:underline"
                    >
                      Show all ({galleryItems.length})
                    </button>
                  )}
                  {matchingMode === "all" && selfieSelected && Object.keys(faceMatches).length > 0 && (
                    <button
                      onClick={() => setMatchingMode("selfie")}
                      className="text-xs font-medium text-indigo-600 hover:underline"
                    >
                      Show matches only
                    </button>
                  )}
                  <button
                    onClick={handleWithdrawConsent}
                    className="text-xs font-medium text-rose-600 hover:underline"
                  >
                    Withdraw consent
                  </button>
                  {downloadsUnlocked &&
                    filteredItems.length > 0 && (
                      <Button
                        size="sm"
                        disabled={downloadingAll}
                        onClick={() =>
                          handleDownloadAllZip(filteredItems, "matched-photos")
                        }
                      >
                        {downloadingAll ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Download className="h-3.5 w-3.5" />
                        )}
                        {downloadingAll && downloadProgress
                          ? `Preparing ${downloadProgress.done}/${downloadProgress.total}...`
                          : `Download All Matched (${filteredItems.length})`}
                      </Button>
                    )}
                </div>
              </Card>
            )}

            {/* Animated Preview Mode Notice (BEFORE selfie matching — no downloads shown!) */}
            {!hasActiveFaceResults && !matchingBusy && galleryItems.length > 0 && (
              <motion.div
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-indigo-200/80 bg-white px-4 py-3 text-xs text-slate-700 shadow-sm"
              >
                <div className="flex items-center gap-2">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-indigo-50 text-indigo-600">
                    <ScanFace className="h-3.5 w-3.5" />
                  </span>
                  <span>
                    <strong>Preview Mode:</strong> Take a selfie or upload your photo above to unlock your matched photos, downloads &amp; instant AI album.
                  </span>
                </div>
              </motion.div>
            )}

            {/* Smooth AI Face-Scanning Animation Overlay */}
            <AnimatePresence>
              {matchingBusy && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.3 }}
                  className="overflow-hidden rounded-2xl border border-indigo-200 bg-gradient-to-r from-indigo-950 via-slate-900 to-indigo-950 p-5 text-white shadow-lg"
                >
                  <div className="flex items-center gap-4">
                    <div className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-indigo-500/20">
                      <span className="absolute inset-0 animate-ping rounded-full bg-indigo-400/30" />
                      <ScanFace className="relative h-6 w-6 text-indigo-300" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-bold">
                        AI is matching your face across {galleryItems.length} event photos...
                      </p>
                      <p className="mt-0.5 text-xs text-indigo-200">
                        {matchingStatus || "Running private 128-D neural recognition on your device."}
                      </p>
                      <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                        <div className="h-full w-2/3 animate-pulse rounded-full bg-gradient-to-r from-indigo-400 via-amber-400 to-emerald-400" />
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* AUTOMATED ALBUM SELECTION PROMPT (appears automatically after face matching!) */}
            <AnimatePresence>
              {hasActiveFaceResults && matchedGalleryItems.length > 0 && !guestAlbum && (
                <motion.div
                  initial={{ opacity: 0, y: 14, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                  className="overflow-hidden rounded-2xl border border-amber-400/40 bg-gradient-to-br from-slate-950 via-[#1a1428] to-slate-900 p-5 text-white shadow-xl"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300 ring-1 ring-emerald-400/30">
                        <Sparkles className="h-3 w-3" /> {matchedGalleryItems.length} Matched Photo{matchedGalleryItems.length === 1 ? "" : "s"} Found!
                      </span>
                      <h3 className="mt-2 text-base font-bold">
                        Create your instant AI 3D photo album?
                      </h3>
                      <p className="mt-1 text-xs text-slate-300">
                        AI automatically chooses the best occasion template, matching bokeh background &amp; poetic 2–3 word quotes — no manual steps needed.
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    <button
                      type="button"
                      disabled={buildingGuestAlbum}
                      onClick={() => handleCreateGuestAlbum("matched")}
                      className="flex items-center justify-between gap-3 rounded-xl border border-amber-400/60 bg-gradient-to-r from-amber-500/20 to-indigo-500/20 px-4 py-3 text-left transition hover:scale-[1.01] hover:border-amber-300 disabled:opacity-60"
                    >
                      <div>
                        <p className="text-sm font-bold text-white">
                          Only My Matched Photos
                        </p>
                        <p className="text-[11px] text-amber-200/90">
                          {matchedGalleryItems.length} photo{matchedGalleryItems.length === 1 ? "" : "s"} featuring you
                        </p>
                      </div>
                      {buildingGuestAlbum ? (
                        <Loader2 className="h-5 w-5 animate-spin text-amber-300" />
                      ) : (
                        <BookOpen className="h-5 w-5 text-amber-300" />
                      )}
                    </button>

                    <button
                      type="button"
                      disabled={buildingGuestAlbum}
                      onClick={() => handleCreateGuestAlbum("all")}
                      className="flex items-center justify-between gap-3 rounded-xl border border-white/15 bg-white/[0.06] px-4 py-3 text-left transition hover:scale-[1.01] hover:border-white/35 hover:bg-white/10 disabled:opacity-60"
                    >
                      <div>
                        <p className="text-sm font-bold text-white">
                          All Event Photos
                        </p>
                        <p className="text-[11px] text-slate-300">
                          Full {galleryItems.length}-photo event story album
                        </p>
                      </div>
                      {buildingGuestAlbum ? (
                        <Loader2 className="h-5 w-5 animate-spin text-slate-300" />
                      ) : (
                        <Sparkles className="h-5 w-5 text-indigo-300" />
                      )}
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  onClick={() => setActiveCollection("all")}
                  className={`rounded-full px-3 py-1 text-xs font-medium ${
                    activeCollection === "all"
                      ? "bg-indigo-600 text-white"
                      : "bg-white text-slate-600 ring-1 ring-slate-200"
                  }`}
                >
                  {hasActiveFaceResults
                    ? `Matched (${filteredItems.length})`
                    : `All (${galleryItems.length})`}
                </button>
                {preview.collections.map((c) => (
                  <button
                    key={c.id}
                    onClick={() => setActiveCollection(c.id)}
                    className={`rounded-full px-3 py-1 text-xs font-medium ${
                      activeCollection === c.id
                        ? "bg-indigo-600 text-white"
                        : "bg-white text-slate-600 ring-1 ring-slate-200"
                    }`}
                  >
                    {c.name}
                  </button>
                ))}
                <button
                  onClick={() => setFavouritesOnly((v) => !v)}
                  className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-medium ${
                    favouritesOnly
                      ? "bg-rose-600 text-white"
                      : "bg-white text-slate-600 ring-1 ring-slate-200"
                  }`}
                >
                  <Heart className="h-3 w-3" /> Favourites ({favourites.size})
                </button>
              </div>

              <div className="flex items-center gap-2 w-full sm:w-auto">
                <div className="relative flex-1 sm:w-52">
                  <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
                  <Input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search scene or tag..."
                    className="pl-8 py-1.5 text-xs"
                  />
                </div>
                {downloadsUnlocked &&
                  filteredItems.length > 0 && (
                    <Button
                      size="sm"
                      disabled={downloadingAll}
                      onClick={() =>
                        handleDownloadAllZip(
                          filteredItems,
                          favouritesOnly ? "favourites" : "matched-photos"
                        )
                      }
                    >
                      {downloadingAll ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Download className="h-3.5 w-3.5" />
                      )}
                      {downloadingAll && downloadProgress
                        ? `Zipping ${downloadProgress.done}/${downloadProgress.total}...`
                        : favouritesOnly
                        ? `Download Favourites (${filteredItems.length})`
                        : `Download All Matched (${filteredItems.length})`}
                    </Button>
                  )}
                {preview.access_policy.allow_sharing && (
                  <Button variant="secondary" size="sm" onClick={handleShare}>
                    {copiedShare ? <Check className="h-3.5 w-3.5" /> : <Share2 className="h-3.5 w-3.5" />}
                    {copiedShare ? "Copied" : "Share"}
                  </Button>
                )}
              </div>
            </div>

            {/* Gallery Grid */}
            {galleryLoading ? (
              <Card className="p-10 text-center">
                <div className="mx-auto h-6 w-6 animate-spin rounded-full border-2 border-slate-200 border-t-indigo-600" />
                <p className="mt-3 text-xs text-slate-500">
                  Loading published photos...
                </p>
              </Card>
            ) : filteredItems.length === 0 ? (
              <Card className="p-10 text-center">
                <FolderOpen className="mx-auto h-8 w-8 text-slate-300" />
                <p className="mt-3 text-sm font-semibold text-slate-900">
                  {galleryItems.length === 0
                    ? "No photos published yet"
                    : "No photos match your filter"}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {galleryItems.length === 0
                    ? "The studio photographer will publish approved photos here soon."
                    : "Try lowering the confidence threshold or clearing your search."}
                </p>
                {galleryItems.length === 0 && (
                  <Button
                    variant="secondary"
                    size="sm"
                    className="mt-4"
                    onClick={() => window.location.reload()}
                  >
                    Refresh gallery
                  </Button>
                )}
              </Card>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {filteredItems.map((item, idx) => {
                  const isFav = favourites.has(item.media_asset_id);
                  const isReported = reportedIds.has(item.media_asset_id);
                  return (
                    <motion.div
                      key={item.id}
                      initial={{ opacity: 0, y: 14, scale: 0.98 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      transition={{
                        duration: 0.32,
                        delay: Math.min(idx * 0.035, 0.35),
                        ease: [0.22, 1, 0.36, 1],
                      }}
                    >
                    <Card className="group overflow-hidden transition-shadow duration-300 hover:shadow-lg">
                      <div className="relative aspect-[4/3] overflow-hidden bg-slate-100">
                        <img
                          src={item.thumbnail_url}
                          alt={item.file_name}
                          className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
                        />
                        {hasActiveFaceResults && faceMatches[item.media_asset_id] && (
                          <span className="absolute left-2.5 top-2.5 rounded-full bg-emerald-600/95 px-2.5 py-0.5 text-[10px] font-semibold text-white shadow-sm">
                            {faceMatches[item.media_asset_id].confidencePercent}% face match
                          </span>
                        )}
                        <button
                          onClick={() => toggleFavourite(item.media_asset_id)}
                          aria-label="Toggle favourite"
                          className={`absolute right-2.5 top-2.5 flex h-8 w-8 items-center justify-center rounded-full bg-white/90 shadow-sm transition-colors ${
                            isFav ? "text-rose-600" : "text-slate-500 hover:text-rose-500"
                          }`}
                        >
                          <Heart className={`h-4 w-4 ${isFav ? "fill-current" : ""}`} />
                        </button>
                      </div>
                      <div className="flex items-center justify-between gap-2 p-3">
                        <div className="min-w-0">
                          <p className="truncate text-xs font-semibold text-slate-900">
                            {item.collection_name} · {item.suggested_scene}
                          </p>
                          <p className="truncate text-[10px] text-slate-500">
                            {item.tags.slice(0, 3).map((t) => `#${t}`).join(" ")}
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          {downloadsUnlocked && (item.download_url || item.thumbnail_url) && (
                            <button
                              type="button"
                              onClick={() => {
                                const href = item.download_url || item.thumbnail_url;
                                const a = document.createElement("a");
                                a.href = href;
                                a.download = item.file_name || "photo.jpg";
                                document.body.appendChild(a);
                                a.click();
                                a.remove();
                              }}
                              className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 px-2 py-1 text-[11px] font-medium text-indigo-700 hover:bg-indigo-100"
                              title="Download photo"
                            >
                              <Download className="h-3.5 w-3.5" /> Save
                            </button>
                          )}
                          <button
                            onClick={() => handleReportMatch(item)}
                            disabled={isReported}
                            title="Report wrong match or request removal"
                            className={`rounded-lg p-1.5 ${
                              isReported
                                ? "text-amber-600"
                                : "text-slate-400 hover:bg-slate-100 hover:text-amber-600"
                            }`}
                          >
                            <Flag className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </Card>
                    </motion.div>
                  );
                })}
              </div>
            )}

            <button
              onClick={() => setView("entry")}
              className="block mx-auto text-xs font-medium text-indigo-600 hover:underline"
            >
              Back to consent &amp; entry options
            </button>
          </div>
        )}

        <p className="mt-8 text-center text-[11px] text-slate-400">
          Powered by {BRAND.name} · Event-scoped private access
        </p>
      </div>

      {/* Live Instant 3D Folding Album Modal for Guest */}
      {guestAlbum &&
        typeof document !== "undefined" &&
        createPortal(
          <div className="fixed inset-0 z-[200] flex flex-col bg-[#09090b]/96 p-4 backdrop-blur-md sm:p-6">
            <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-3 pb-4 text-white">
              <div>
                <h3 className="text-base font-bold sm:text-lg">
                  {guestAlbum.title}
                </h3>
                <p className="text-xs text-slate-300">
                  {guestAlbumScope === "matched"
                    ? "Created automatically from your matched photos"
                    : "Created automatically from all event photos"}{" "}
                  · {guestAlbum.spreads.length} slide{guestAlbum.spreads.length === 1 ? "" : "s"}
                </p>
              </div>
              <div className="flex items-center gap-2">
                {downloadsUnlocked && (
                  <Button
                    size="sm"
                    disabled={exportingGuestPdf}
                    onClick={async () => {
                      setExportingGuestPdf(true);
                      try {
                        const pdfMedia: MediaAsset[] = (
                          guestAlbumScope === "matched"
                            ? matchedGalleryItems
                            : galleryItems
                        ).map((it) => ({
                          id: it.media_asset_id,
                          studio_id: it.studio_id,
                          event_id: it.event_id,
                          collection_id: it.collection_id,
                          file_name: it.file_name,
                          content_type: "image/jpeg",
                          size_bytes: 0,
                          storage_path: "",
                          download_url: it.download_url,
                          thumbnail_url: it.thumbnail_url,
                          status: "ready",
                          uploaded_by_user_id: "guest",
                          uploaded_by_name: preview.studio_name,
                          created_at: it.published_at,
                          updated_at: it.published_at,
                        }));
                        await exportAlbumToPdf(
                          guestAlbum,
                          pdfMedia,
                          preview.studio_name,
                          false
                        );
                      } finally {
                        setExportingGuestPdf(false);
                      }
                    }}
                    className="bg-amber-500 text-slate-950 hover:bg-amber-400"
                  >
                    {exportingGuestPdf ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Download className="h-3.5 w-3.5" />
                    )}
                    {exportingGuestPdf ? "Building PDF..." : "Download PDF"}
                  </Button>
                )}
                <button
                  type="button"
                  onClick={() => setGuestAlbum(null)}
                  className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-3 py-2 text-xs font-semibold text-white hover:bg-white/20"
                >
                  <X className="h-4 w-4" /> Close
                </button>
              </div>
            </div>

            <div className="mx-auto min-h-0 w-full max-w-6xl flex-1 overflow-y-auto">
              <FlipBookAlbumViewer
                album={guestAlbum}
                event={{
                  id: preview.event_id,
                  studio_id: preview.studio_id,
                  name: preview.event_name,
                  event_type: preview.event_type,
                  event_date: preview.event_date,
                  venue: preview.venue,
                  client_name: preview.event_name,
                  status: "gallery_published",
                  collections: preview.collections,
                  assigned_members: [],
                  assigned_user_ids: [],
                  media_count: galleryItems.length,
                  storage_bytes_used: 0,
                  created_by_user_id: "guest",
                  created_at: new Date().toISOString(),
                  updated_at: new Date().toISOString(),
                }}
                studioName={preview.studio_name}
                media={galleryItems.map((it) => ({
                  id: it.media_asset_id,
                  studio_id: it.studio_id,
                  event_id: it.event_id,
                  collection_id: it.collection_id,
                  file_name: it.file_name,
                  content_type: "image/jpeg",
                  size_bytes: 0,
                  storage_path: "",
                  download_url: it.download_url,
                  thumbnail_url: it.thumbnail_url,
                  status: "ready",
                  uploaded_by_user_id: "guest",
                  uploaded_by_name: preview.studio_name,
                  created_at: it.published_at,
                  updated_at: it.published_at,
                }))}
                mediaById={
                  new Map(
                    galleryItems.map((it) => [
                      it.media_asset_id,
                      {
                        id: it.media_asset_id,
                        studio_id: it.studio_id,
                        event_id: it.event_id,
                        collection_id: it.collection_id,
                        file_name: it.file_name,
                        content_type: "image/jpeg",
                        size_bytes: 0,
                        storage_path: "",
                        download_url: it.download_url,
                        thumbnail_url: it.thumbnail_url,
                        status: "ready",
                        uploaded_by_user_id: "guest",
                        uploaded_by_name: preview.studio_name,
                        created_at: it.published_at,
                        updated_at: it.published_at,
                      },
                    ])
                  )
                }
                viewIndex={guestAlbumViewIdx}
                onViewIndexChange={setGuestAlbumViewIdx}
                showBleedGuides={false}
              />
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
