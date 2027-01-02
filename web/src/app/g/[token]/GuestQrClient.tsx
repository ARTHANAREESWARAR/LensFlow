"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { createPortal } from "react-dom";
import { useParams } from "next/navigation";
import {
  BookOpen,
  Camera,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  Film,
  Flag,
  FolderOpen,
  Frame,
  Heart,
  LayoutGrid,
  Loader2,
  Lock,
  MessageSquare,
  Plus,
  ScanFace,
  Search,
  Send,
  Share2,
  ShieldAlert,
  Sparkles,
  Star,
  Upload,
  Users,
  Wand2,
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
import { autoEnhanceImageDataUrl, type EnhancementReport } from "@/lib/ai/enhance";
import {
  BACKGROUND_ENHANCE_MODES,
  COLLAGE_LAYOUTS,
  COLLAGE_THEMES,
  applyBackgroundEnhanceMode,
  generateRichCollageQuote,
  renderCollageDataUrl,
  renderCollageFromTemplate,
  type BackgroundEnhanceMode,
  type CollageLayoutId,
  type CollageThemeId,
} from "@/lib/ai/collage";
import {
  ALL_COLLAGE_TEMPLATES,
  COLLAGE_CATEGORIES,
  getMatchedCollageTemplates,
  type CollageCategory,
  type CollageTemplateDef,
} from "@/lib/ai/collage-templates";
import {
  ALL_FRAME_DESIGNS,
  FRAME_CATEGORIES,
  matchBestFramesForEventAndPhotos,
  type FrameCategory,
} from "@/lib/ai/frame-templates";
import {
  ART_TRANSFORM_STYLES,
  VIDEO_REEL_THEMES,
  applyArtStyleTransform,
  getRecommendedVideoTheme,
  recordMemoryVideoWebm,
  renderFramedPhotoDataUrl,
  type ArtTransformStyleId,
  type VideoReelThemeId,
} from "@/lib/ai/p3-studio";
import { PRO_ART_STYLES } from "@/lib/album/styles";
import {
  classifyEventCategory,
  exportAlbumToPdf,
  generateAlbumDraft,
  generateSlideQuote,
} from "@/lib/album/engine";
import {
  analyzeSelectedPhotosMood,
  matchBestStylesForPhotos,
} from "@/lib/album/photo-ai";
import { FlipBookAlbumViewer } from "@/components/FlipBookAlbumViewer";
import {
  CinematicReveal,
  FloatingBokehField,
  ScrollProgressBar,
  ShimmerText,
  SpotlightCard,
} from "@/components/ui/MotionPrimitives";
import type {
  AlbumArtStyle,
  AlbumProject,
  EventPublicPreview,
  EventRecord,
  MediaAsset,
  PublishedGalleryItem,
} from "@/lib/domain/types";
import { formatDate, generateId } from "@/lib/utils";
import { Button, Input } from "@/components/ui/primitives";

type GuestView = "entry" | "gallery";
type SmartFilter = "all" | "family" | "best" | "special" | "favourites";
type DisplayLayout = "grid" | "timeline";

const NL_SEARCH_SUGGESTIONS = [
  "family group",
  "best shots",
  "portraits",
  "night lights",
  "favourites",
];

interface SavedSelfie {
  id: string;
  name: string;
  descriptor: Float32Array;
}

const EASE_LUXURY = [0.22, 1, 0.36, 1] as const;

const JOURNEY_STEPS = [
  { id: 1, label: "QR Entry" },
  { id: 2, label: "Selfie Match" },
  { id: 3, label: "Discover" },
  { id: 4, label: "Enhance" },
  { id: 5, label: "Create" },
  { id: 6, label: "Save" },
];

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

  // Consent & Multi-Selfie matching state (Module 01 P1)
  const [consentChecked, setConsentChecked] = useState(false);
  const [consentGiven, setConsentGiven] = useState(false);
  const [guestSessionId, setGuestSessionId] = useState<string>("");
  const [matchingMode, setMatchingMode] = useState<"all" | "selfie">("all");
  const [confidenceThreshold, setConfidenceThreshold] = useState(50);
  const [selfies, setSelfies] = useState<SavedSelfie[]>([]);
  const [matchingBusy, setMatchingBusy] = useState(false);
  const [matchingStatus, setMatchingStatus] = useState<string | null>(null);
  const [faceMatches, setFaceMatches] = useState<Record<string, PhotoFaceMatch>>({});
  const [matchedSelfieCounts, setMatchedSelfieCounts] = useState<Record<string, number>>({});
  const descriptorsCacheRef = useRef<Map<string, Float32Array[]>>(new Map());
  const [submitting, setSubmitting] = useState(false);

  // Discover & smart filter state (Modules 01 & 04 P1/P2)
  const [smartFilter, setSmartFilter] = useState<SmartFilter>("all");
  const [displayLayout, setDisplayLayout] = useState<DisplayLayout>("grid");
  const [activeCollection, setActiveCollection] = useState<string>("all");
  const [search, setSearch] = useState("");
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

  // Module 02 P1/P2: One-Tap Enhancement + Background Enhancement Before/After Modal
  const [enhanceTarget, setEnhanceTarget] = useState<PublishedGalleryItem | null>(null);
  const [enhancingBusy, setEnhancingBusy] = useState(false);
  const [enhanceMode, setEnhanceMode] = useState<BackgroundEnhanceMode>("natural");
  const [enhanceReport, setEnhanceReport] = useState<EnhancementReport | null>(null);
  const [enhancedPreviewUrl, setEnhancedPreviewUrl] = useState<string | null>(null);
  const [compareSlider, setCompareSlider] = useState(50);

  // Module 03 P2: 106-Template Editorial Scrapbook Photo Collage Library
  const [collageOpen, setCollageOpen] = useState(false);
  const [collageLayout, setCollageLayout] = useState<CollageLayoutId>("scrapbook_kraft");
  const [collageTheme, setCollageTheme] = useState<CollageThemeId>("kraft");
  const [selectedCollageTplId, setSelectedCollageTplId] = useState<string>("");
  const [collageCatFilter, setCollageCatFilter] = useState<"ai_matched" | "all" | CollageCategory>("ai_matched");
  const [collagePreviewUrl, setCollagePreviewUrl] = useState<string | null>(null);
  const [collageBusy, setCollageBusy] = useState(false);

  // Module 02 P3: AI Style Transformation (#8)
  const [artTransform, setArtTransform] = useState<ArtTransformStyleId>("none");

  // Module 03 P3: Cinematic Memory Video (#11)
  const [videoOpen, setVideoOpen] = useState(false);
  const [videoSlideIdx, setVideoSlideIdx] = useState(0);
  const [videoThemeId, setVideoThemeId] = useState<VideoReelThemeId>("golden_doc");
  const [videoRecording, setVideoRecording] = useState(false);
  const [videoProgress, setVideoProgress] = useState(0);
  const [videoBlobUrl, setVideoBlobUrl] = useState<string | null>(null);

  // Module 03 P3: 84-Design AI-Matched Photo Frame Designer (#12)
  const [frameTarget, setFrameTarget] = useState<PublishedGalleryItem | null>(null);
  const [frameStyle, setFrameStyle] = useState<string>("classic_f01");
  const [frameCatFilter, setFrameCatFilter] = useState<"ai_matched" | "all" | FrameCategory>("ai_matched");
  const [frameMatWidth, setFrameMatWidth] = useState(84);
  const [framePreviewUrl, setFramePreviewUrl] = useState<string | null>(null);
  const [frameBusy, setFrameBusy] = useState(false);

  // Module 04 P3: AI Photo Assistant (#18)
  const [assistantOpen, setAssistantOpen] = useState(false);
  const [assistantInput, setAssistantInput] = useState("");
  const [hasSavedAny, setHasSavedAny] = useState(false);

  // Automatic zero-click Memory Showcase previews (built automatically after selfie match!)
  const [autoBuildingSuite, setAutoBuildingSuite] = useState(false);
  const [autoSuiteReady, setAutoSuiteReady] = useState(false);
  const [autoCollageUrl, setAutoCollageUrl] = useState<string | null>(null);
  const [autoFrameUrl, setAutoFrameUrl] = useState<string | null>(null);
  const [autoAlbum, setAutoAlbum] = useState<AlbumProject | null>(null);
  const [autoAlbumViewIdx, setAutoAlbumViewIdx] = useState(0);
  const [autoReelIdx, setAutoReelIdx] = useState(0);
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);
  const [memoryHubTab, setMemoryHubTab] = useState<
    "photos" | "album" | "collage" | "frame" | "video" | "enhance"
  >("photos");
  const autoBuildKeyRef = useRef<string>("");

  const [assistantMessages, setAssistantMessages] = useState<
    { role: "ai" | "user"; text: string }[]
  >([
    {
      role: "ai",
      text: "Hi! Ask me to show family photos, best shots, open timeline, make a collage, design a frame, or create a memory video.",
    },
  ]);

  // Module 03 P1: Personalised 3D Folding Album Modal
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
      setNotice("Consent recorded. Take or upload 1 or more selfies to find your photos.");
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

  // Multi-Selfie Matching Engine: scans against ALL uploaded selfies (keeps best match & counts family matches!)
  const runMultiSelfieScan = async (activeSelfies: SavedSelfie[]) => {
    const nextMatches: Record<string, PhotoFaceMatch> = {};
    const nextCounts: Record<string, number> = {};
    let skippedNoFace = 0;

    for (let i = 0; i < galleryItems.length; i++) {
      const item = galleryItems[i];
      setMatchingStatus(`AI scanning photo ${i + 1}/${galleryItems.length}...`);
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

      if (photoDescriptors.length === 0) {
        skippedNoFace++;
        nextMatches[item.media_asset_id] = matchSelfieAgainstPhotoDescriptors(
          activeSelfies[0].descriptor,
          [],
          item.media_asset_id
        );
        nextCounts[item.media_asset_id] = 0;
        continue;
      }

      let best: PhotoFaceMatch | null = null;
      let hitCount = 0;
      for (const s of activeSelfies) {
        const res = matchSelfieAgainstPhotoDescriptors(
          s.descriptor,
          photoDescriptors,
          item.media_asset_id
        );
        if (res.confidencePercent >= confidenceThreshold) hitCount++;
        if (!best || res.confidencePercent > best.confidencePercent) best = res;
      }

      if (best) nextMatches[item.media_asset_id] = best;
      nextCounts[item.media_asset_id] = hitCount;
    }

    setFaceMatches(nextMatches);
    setMatchedSelfieCounts(nextCounts);

    const matchedCount = Object.values(nextMatches).filter(
      (m) => m.faceCount > 0 && m.confidencePercent >= confidenceThreshold
    ).length;

    setNotice(
      `Found ${matchedCount} matching photo(s) across ${activeSelfies.length} selfie${
        activeSelfies.length === 1 ? "" : "s"
      }${
        skippedNoFace > 0 ? ` (${skippedNoFace} non-face image skipped)` : ""
      }. Downloads & 3D album are now unlocked!`
    );
  };

  const handleSelfieUpload = async (file: File | null, append = false) => {
    if (!file || matchingBusy) return;
    setError(null);
    setNotice(null);
    setMatchingBusy(true);
    setMatchingMode("selfie");

    try {
      setMatchingStatus("Loading neural face models...");
      await loadFaceModels();

      setMatchingStatus("Detecting face in your selfie...");
      const { descriptors, debugInfo } = await extractFaceDescriptorsFromFileWithDebug(file);
      if (descriptors.length === 0) {
        setError(
          `No clear face detected in "${file.name}". Try a well-lit, front-facing selfie (${debugInfo}).`
        );
        return;
      }

      const newEntry: SavedSelfie = {
        id: generateId(),
        name: file.name,
        descriptor: descriptors[0],
      };
      const nextSelfies = append ? [...selfies, newEntry] : [newEntry];
      setSelfies(nextSelfies);
      await runMultiSelfieScan(nextSelfies);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Face recognition failed. Please try another selfie."
      );
    } finally {
      setMatchingBusy(false);
      setMatchingStatus(null);
    }
  };

  const handleRemoveSelfie = async (id: string) => {
    const remaining = selfies.filter((s) => s.id !== id);
    setSelfies(remaining);
    if (remaining.length === 0) {
      setFaceMatches({});
      setMatchedSelfieCounts({});
      setMatchingMode("all");
      return;
    }
    setMatchingBusy(true);
    try {
      await runMultiSelfieScan(remaining);
    } finally {
      setMatchingBusy(false);
      setMatchingStatus(null);
    }
  };

  const handleWithdrawConsent = () => {
    setConsentGiven(false);
    setSelfies([]);
    setFaceMatches({});
    setMatchedSelfieCounts({});
    setMatchingMode("all");
    setNotice("Selfie matching cleared. Switched back to preview browsing.");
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
      setNotice("Report submitted for photographer review. Thank you!");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not submit report.");
    }
  };

  const handleShare = async () => {
    const url = typeof window !== "undefined" ? window.location.href : "";
    try {
      if (navigator.share && preview) {
        await navigator.share({ title: preview.event_name, url });
      } else {
        await navigator.clipboard.writeText(url);
        setCopiedShare(true);
        setTimeout(() => setCopiedShare(false), 1800);
      }
    } catch {
      // user cancelled share
    }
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
        const res = await fetch(src);
        if (!res.ok) continue;
        const blob = await res.blob();

        const rawName = (item.file_name || `photo-${i + 1}.jpg`).replace(
          /[^a-zA-Z0-9._-]/g,
          "_"
        );
        const count = (usedNames.get(rawName) ?? 0) + 1;
        usedNames.set(rawName, count);
        const fileName =
          count === 1 ? rawName : rawName.replace(/(\.[^.]+)?$/, `-${count}$1`);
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
      setNotice(`Downloaded ${items.length} photo(s) as ${safeEvent || "event"}-${label}.zip!`);
      setHasSavedAny(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not build ZIP download.");
    } finally {
      setDownloadingAll(false);
      setDownloadProgress(null);
    }
  };

  // Module 02 (P1/P2): Open live Before/After AI Enhancement + Background Enhancement preview
  const openEnhancePreview = async (item: PublishedGalleryItem) => {
    setEnhanceTarget(item);
    setEnhanceReport(null);
    setEnhancedPreviewUrl(null);
    setEnhanceMode("natural");
    setArtTransform("none");
    setCompareSlider(50);
    setEnhancingBusy(true);
    try {
      const report = await autoEnhanceImageDataUrl(item.thumbnail_url || item.download_url || "");
      setEnhanceReport(report);
      setEnhancedPreviewUrl(report.dataUrl);
    } finally {
      setEnhancingBusy(false);
    }
  };

  const handleSelectArtTransform = async (styleId: ArtTransformStyleId) => {
    if (!enhanceTarget) return;
    setArtTransform(styleId);
    setEnhancingBusy(true);
    try {
      const base =
        enhanceMode === "natural"
          ? enhanceReport?.dataUrl || enhanceTarget.thumbnail_url
          : await applyBackgroundEnhanceMode(
              enhanceTarget.thumbnail_url || enhanceTarget.download_url || "",
              enhanceMode
            );
      if (!base) return;
      const transformed = await applyArtStyleTransform(base, styleId);
      setEnhancedPreviewUrl(transformed);
    } finally {
      setEnhancingBusy(false);
    }
  };

  // Feature #11: Auto-advance live preview slideshow inside Memory Video modal
  useEffect(() => {
    if (!videoOpen || videoBlobUrl) return;
    if (galleryItems.length <= 1) return;
    const timer = window.setInterval(() => {
      setVideoSlideIdx((prev) => (prev + 1) % Math.min(8, galleryItems.length));
    }, 2400);
    return () => window.clearInterval(timer);
  }, [videoOpen, videoBlobUrl, galleryItems.length]);

  const handleGenerateMemoryVideo = async () => {
    if (!preview || videoRecording) return;
    const source = beautyRankedItems.length > 0 ? beautyRankedItems : galleryItems;
    const urls = source
      .slice(0, 8)
      .map((it) => it.thumbnail_url || it.download_url)
      .filter((u): u is string => Boolean(u));
    if (urls.length === 0) return;

    setVideoRecording(true);
    setVideoProgress(0);
    try {
      const richQuote = generateRichCollageQuote(preview.event_name, preview.event_type, 1);
      const blob = await recordMemoryVideoWebm({
        imageUrls: urls,
        title: preview.event_name,
        quote: richQuote,
        studioName: preview.studio_name,
        themeId: videoThemeId,
        dateLabel: formatDate(preview.event_date),
        onProgress: setVideoProgress,
      });
      if (blob) {
        const url = URL.createObjectURL(blob);
        setVideoBlobUrl(url);
      }
    } finally {
      setVideoRecording(false);
    }
  };

  // Feature #12: 84-Design AI-Matched Museum Wall-Art Photo Frame Designer renderer
  const rebuildFramePreview = async (
    item: PublishedGalleryItem,
    style: string,
    matPx: number
  ) => {
    if (!preview) return;
    const src = item.thumbnail_url || item.download_url;
    if (!src) return;
    setFrameBusy(true);
    try {
      const richQuote = generateRichCollageQuote(preview.event_name, preview.event_type, 2);
      const out = await renderFramedPhotoDataUrl({
        imageUrl: src,
        frameId: style,
        matWidthPx: matPx,
        title: preview.event_name,
        quote: richQuote,
        dateLabel: formatDate(preview.event_date),
      });
      setFramePreviewUrl(out);
      if (out) setAutoFrameUrl(out);
    } finally {
      setFrameBusy(false);
    }
  };

  const openFrameDesigner = (item?: PublishedGalleryItem) => {
    const target = item ?? beautyRankedItems[0] ?? galleryItems[0];
    if (!target) return;
    const recommended = preview
      ? matchBestFramesForEventAndPhotos({
          eventName: preview.event_name,
          eventType: preview.event_type,
          limit: 1,
        }).frames[0]?.id ?? ALL_FRAME_DESIGNS[0].id
      : ALL_FRAME_DESIGNS[0].id;
    setFrameTarget(target);
    setFrameStyle(recommended);
    setFrameMatWidth(84);
    rebuildFramePreview(target, recommended, 84);
  };

  // Feature #18: AI Photo Assistant command handler
  const handleAssistantCommand = (rawText?: string) => {
    const text = (rawText ?? assistantInput).trim();
    if (!text) return;
    const q = text.toLowerCase();
    setAssistantMessages((prev) => [...prev, { role: "user", text }]);
    setAssistantInput("");

    let reply = "Try asking: \"family photos\", \"best shots\", \"open timeline\", \"make collage\", \"memory video\", \"frame designer\", or \"3D album\".";

    if (q.includes("family") || q.includes("group")) {
      setSmartFilter("family");
      setDisplayLayout("grid");
      reply = "Switched to Family & Group photos.";
    } else if (q.includes("best") || q.includes("smile")) {
      setSmartFilter("best");
      setDisplayLayout("grid");
      reply = "Showing your Best Shots highlights.";
    } else if (q.includes("special") || q.includes("moment")) {
      setSmartFilter("special");
      reply = "Surfacing Special Moments from this event.";
    } else if (q.includes("fav") || q.includes("heart")) {
      setSmartFilter("favourites");
      reply = "Showing your Favourites.";
    } else if (q.includes("timeline")) {
      setDisplayLayout("timeline");
      reply = "Opened your chronological AI Memory Timeline.";
    } else if (q.includes("grid") || q.includes("all")) {
      setSmartFilter("all");
      setDisplayLayout("grid");
      setSearch("");
      reply = "Showing all available photos in Grid view.";
    } else if (q.includes("collage")) {
      openCollageMaker();
      reply = "Opened the Instant Photo Collage maker!";
    } else if (q.includes("video") || q.includes("reel") || q.includes("movie")) {
      setVideoBlobUrl(null);
      setVideoSlideIdx(0);
      setVideoOpen(true);
      reply = "Opened your Cinematic Memory Video studio!";
    } else if (q.includes("frame")) {
      openFrameDesigner();
      reply = "Opened the Photo Frame Designer!";
    } else if (q.includes("album") || q.includes("book") || q.includes("3d")) {
      handleCreateGuestAlbum(hasActiveFaceResults ? "matched" : "all");
      reply = "Building your personalised 3D folding album!";
    } else if (q.includes("night") || q.includes("light") || q.includes("portrait")) {
      setSearch(q.includes("night") ? "night lights" : "portraits");
      reply = `Filtered gallery using AI search for "${q.includes("night") ? "night lights" : "portraits"}".`;
    }

    setAssistantMessages((prev) => [...prev, { role: "ai", text: reply }]);
  };

  const handleSelectEnhanceMode = async (mode: BackgroundEnhanceMode) => {
    if (!enhanceTarget) return;
    setEnhanceMode(mode);
    setEnhancingBusy(true);
    try {
      const baseSrc =
        mode === "natural"
          ? enhanceReport?.dataUrl || enhanceTarget.thumbnail_url
          : enhanceTarget.thumbnail_url || enhanceTarget.download_url;
      if (!baseSrc) return;
      if (mode === "natural" && enhanceReport?.dataUrl) {
        setEnhancedPreviewUrl(enhanceReport.dataUrl);
      } else {
        const styled = await applyBackgroundEnhanceMode(baseSrc, mode);
        setEnhancedPreviewUrl(styled);
      }
    } finally {
      setEnhancingBusy(false);
    }
  };

  // Build a collage preview using any of the 106 original event templates
  const rebuildCollageFromTemplate = async (tpl: CollageTemplateDef) => {
    if (!preview) return;
    const source = beautyRankedItems.length > 0 ? beautyRankedItems : galleryItems;
    const urls = source
      .slice(0, 6)
      .map((it) => it.thumbnail_url || it.download_url)
      .filter((u): u is string => Boolean(u));
    if (urls.length === 0) return;

    setSelectedCollageTplId(tpl.id);
    setCollageBusy(true);
    try {
      const dataUrl = await renderCollageFromTemplate({
        template: tpl,
        imageUrls: urls,
        title: preview.event_name,
        eventType: preview.event_type,
        eventDateLabel: formatDate(preview.event_date),
      });
      setCollagePreviewUrl(dataUrl);
      // Sync inline Collage tab preview too when guest picks a favorite template!
      if (dataUrl) setAutoCollageUrl(dataUrl);
    } finally {
      setCollageBusy(false);
    }
  };

  // Module 03 (P2): Build Instant Photo Collage PNG using beauty-ranked photos
  const rebuildCollagePreview = async (
    layout: CollageLayoutId,
    theme: CollageThemeId
  ) => {
    if (!preview) return;
    const source = beautyRankedItems.length > 0 ? beautyRankedItems : galleryItems;
    const urls = source
      .slice(0, 6)
      .map((it) => it.thumbnail_url || it.download_url)
      .filter((u): u is string => Boolean(u));
    if (urls.length === 0) return;

    setCollageBusy(true);
    try {
      const richQuote = generateRichCollageQuote(
        preview.event_name,
        preview.event_type,
        layout.length + theme.length
      );
      const dataUrl = await renderCollageDataUrl({
        imageUrls: urls,
        layout,
        theme,
        title: preview.event_name,
        quote: richQuote,
        eventType: preview.event_type,
        eventDateLabel: formatDate(preview.event_date),
      });
      setCollagePreviewUrl(dataUrl);
    } finally {
      setCollageBusy(false);
    }
  };

  const openCollageMaker = () => {
    setCollageOpen(true);
    if (!preview) return;
    const matched = getMatchedCollageTemplates(preview.event_name, preview.event_type).templates;
    const current =
      ALL_COLLAGE_TEMPLATES.find((t) => t.id === selectedCollageTplId) ??
      matched[0] ??
      ALL_COLLAGE_TEMPLATES[0];
    if (current) {
      rebuildCollageFromTemplate(current);
    } else {
      rebuildCollagePreview(collageLayout, collageTheme);
    }
  };

  const hasActiveFaceResults =
    matchingMode === "selfie" &&
    selfies.length > 0 &&
    !matchingBusy &&
    Object.keys(faceMatches).length > 0;

  const matchedGalleryItems = useMemo(() => {
    if (!hasActiveFaceResults) return [];
    return galleryItems
      .filter((item) => {
        const match = faceMatches[item.media_asset_id];
        return Boolean(
          match && match.faceCount > 0 && match.confidencePercent >= confidenceThreshold
        );
      })
      .sort(
        (a, b) =>
          (faceMatches[b.media_asset_id]?.confidencePercent ?? 0) -
          (faceMatches[a.media_asset_id]?.confidencePercent ?? 0)
      );
  }, [hasActiveFaceResults, galleryItems, faceMatches, confidenceThreshold]);

  const downloadsUnlocked =
    Boolean(preview?.access_policy.allow_downloads) && hasActiveFaceResults;

  // Sort matched photos by overall visual quality & framing appeal — NEVER blindly forcing the
  // uploaded 100% selfie photo to #0 in Albums, Videos, Frames, or Collages!
  const beautyRankedItems = useMemo(() => {
    const base = hasActiveFaceResults ? matchedGalleryItems : galleryItems;
    return [...base].sort((a, b) => {
      const qa = a.quality_score ?? 75;
      const qb = b.quality_score ?? 75;
      const groupBonusA = (faceMatches[a.media_asset_id]?.faceCount ?? a.estimated_faces ?? 0) >= 2 ? 4 : 0;
      const groupBonusB = (faceMatches[b.media_asset_id]?.faceCount ?? b.estimated_faces ?? 0) >= 2 ? 4 : 0;
      // Avoid blindly putting an exact ~99-100% uploaded selfie copy ahead of better-framed event shots
      const exactSelfiePenaltyA = (faceMatches[a.media_asset_id]?.confidencePercent ?? 0) >= 98 ? -6 : 0;
      const exactSelfiePenaltyB = (faceMatches[b.media_asset_id]?.confidencePercent ?? 0) >= 98 ? -6 : 0;
      return qb + groupBonusB + exactSelfiePenaltyB - (qa + groupBonusA + exactSelfiePenaltyA);
    });
  }, [hasActiveFaceResults, matchedGalleryItems, galleryItems, faceMatches]);

  // AUTOMATIC ZERO-CLICK MEMORY SUITE:
  // Right after selfie matching finishes, AI automatically creates:
  //  1) Face-safe Collage PNG   2) Classic Gold Framed Print   3) 3D Folding Album   4) Live Reel
  useEffect(() => {
    if (!preview || !hasActiveFaceResults || beautyRankedItems.length === 0) return;
    const key = beautyRankedItems.map((i) => i.media_asset_id).join("|");
    if (autoBuildKeyRef.current === key) return;
    autoBuildKeyRef.current = key;

    let cancelled = false;
    (async () => {
      setAutoBuildingSuite(true);
      setAutoSuiteReady(false);
      try {
        const urls = beautyRankedItems
          .slice(0, 6)
          .map((it) => it.thumbnail_url || it.download_url)
          .filter((u): u is string => Boolean(u));
        const quote = generateSlideQuote(preview.event_name, "Special Events", 0, 1);

        // 1. Auto-create Collage using #1 AI-matched template from 106-template library
        const matchedCollages = getMatchedCollageTemplates(preview.event_name, preview.event_type);
        const topCollageTpl = matchedCollages.templates[0] ?? ALL_COLLAGE_TEMPLATES[0];
        if (topCollageTpl) setSelectedCollageTplId(topCollageTpl.id);
        const collagePromise =
          urls.length > 0 && topCollageTpl
            ? renderCollageFromTemplate({
                template: topCollageTpl,
                imageUrls: urls,
                title: preview.event_name,
                eventType: preview.event_type,
                eventDateLabel: formatDate(preview.event_date),
              })
            : Promise.resolve("");

        // 2. Auto-create AI-Matched Museum Print Frame from 84-design library
        const heroUrl = urls[0];
        const recommendedFrame =
          matchBestFramesForEventAndPhotos({
            eventName: preview.event_name,
            eventType: preview.event_type,
            limit: 1,
          }).frames[0]?.id ?? ALL_FRAME_DESIGNS[0].id;
        const recommendedVidTheme = getRecommendedVideoTheme(
          preview.event_name,
          preview.event_type
        );
        setFrameStyle(recommendedFrame);
        setVideoThemeId(recommendedVidTheme);
        const framePromise = heroUrl
          ? renderFramedPhotoDataUrl({
              imageUrl: heroUrl,
              frameId: recommendedFrame,
              matWidthPx: 76,
              title: preview.event_name,
              quote: generateRichCollageQuote(preview.event_name, preview.event_type, 2),
              dateLabel: formatDate(preview.event_date),
            })
          : Promise.resolve("");

        // 3. Auto-create Personalised 3D Folding Album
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
          media_count: beautyRankedItems.length,
          storage_bytes_used: 0,
          created_by_user_id: "guest",
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        };
        const pseudoMedia: MediaAsset[] = beautyRankedItems.map((it) => ({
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
        const match = classifyEventCategory(pseudoEvent, pseudoMedia.length, []);
        const bestTplId = match.templates[0]?.template.id ?? "wed_royal_maroon";
        const mood = await analyzeSelectedPhotosMood(pseudoMedia);
        const topStyle =
          matchBestStylesForPhotos(mood, match.category, 1)[0]?.style.id ?? "ps_bokeh_blend";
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

        const [collageUrl, frameUrl] = await Promise.all([collagePromise, framePromise]);
        if (!cancelled) {
          if (collageUrl) setAutoCollageUrl(collageUrl);
          if (frameUrl) setAutoFrameUrl(frameUrl);
          setAutoAlbum({
            ...draft,
            spreads: draft.spreads.map((sp) => ({ ...sp, art_style: topStyle })),
          });
          setAutoAlbumViewIdx(0);
          setAutoSuiteReady(true);
        }
      } finally {
        if (!cancelled) setAutoBuildingSuite(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [preview, hasActiveFaceResults, beautyRankedItems]);

  // Smooth auto-play for inline Cinematic Memory Reel preview
  useEffect(() => {
    if (!autoSuiteReady || beautyRankedItems.length <= 1) return;
    const t = window.setInterval(() => {
      setAutoReelIdx((prev) => (prev + 1) % Math.min(8, beautyRankedItems.length));
    }, 2800);
    return () => window.clearInterval(t);
  }, [autoSuiteReady, beautyRankedItems.length]);

  // Dynamic 6-Step Progress Indicator (advances smoothly through Enhance -> Create -> Save!)
  const activeStep = hasSavedAny
    ? 6
    : autoSuiteReady || guestAlbum || collageOpen || videoOpen || frameTarget
    ? 5
    : autoBuildingSuite || enhanceTarget
    ? 4
    : hasActiveFaceResults
    ? 3
    : view === "gallery"
    ? 2
    : 1;

  // Build Personalised 3D Folding Album automatically using beauty-ranked order (NOT selfie-first!)
  const handleCreateGuestAlbum = async (scope: "matched" | "all") => {
    if (!preview) return;
    const sourceItems =
      scope === "matched"
        ? beautyRankedItems
        : [...galleryItems].sort((a, b) => (b.quality_score ?? 75) - (a.quality_score ?? 75));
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

      const match = classifyEventCategory(pseudoEvent, pseudoMedia.length, []);
      const bestTplId = match.templates[0]?.template.id ?? "wed_royal_maroon";
      const mood = await analyzeSelectedPhotosMood(pseudoMedia);
      const topStyle =
        matchBestStylesForPhotos(mood, match.category, 1)[0]?.style.id ?? "ps_bokeh_blend";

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

      setGuestAlbum({
        ...draft,
        spreads: draft.spreads.map((sp) => ({ ...sp, art_style: topStyle })),
      });
      setGuestAlbumScope(scope);
      setGuestAlbumViewIdx(0);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create instant album.");
    } finally {
      setBuildingGuestAlbum(false);
    }
  };

  // Feature #16: AI Photo Recommendations (top 4 hero shots ranked by match + quality + group)
  const recommendedItems = useMemo(() => {
    const base = hasActiveFaceResults ? matchedGalleryItems : galleryItems;
    if (base.length < 3) return [];
    return [...base]
      .sort((a, b) => {
        const scoreA =
          (faceMatches[a.media_asset_id]?.confidencePercent ?? 60) * 0.5 +
          (a.quality_score ?? 75) * 0.4 +
          ((faceMatches[a.media_asset_id]?.faceCount ?? a.estimated_faces ?? 0) >= 2 ? 8 : 0);
        const scoreB =
          (faceMatches[b.media_asset_id]?.confidencePercent ?? 60) * 0.5 +
          (b.quality_score ?? 75) * 0.4 +
          ((faceMatches[b.media_asset_id]?.faceCount ?? b.estimated_faces ?? 0) >= 2 ? 8 : 0);
        return scoreB - scoreA;
      })
      .slice(0, 4);
  }, [hasActiveFaceResults, matchedGalleryItems, galleryItems, faceMatches]);

  // Feature #3: Natural Language Search parser
  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    const base = hasActiveFaceResults ? matchedGalleryItems : galleryItems;
    return base.filter((item) => {
      if (activeCollection !== "all" && item.collection_id !== activeCollection) {
        return false;
      }
      if (smartFilter === "favourites" && !favourites.has(item.media_asset_id)) {
        return false;
      }
      const faces = faceMatches[item.media_asset_id]?.faceCount ?? item.estimated_faces ?? 0;
      const multiHit = (matchedSelfieCounts[item.media_asset_id] ?? 0) >= 2;
      const matchScore = faceMatches[item.media_asset_id]?.confidencePercent ?? 0;

      if (smartFilter === "family" && faces < 2 && !multiHit) return false;
      if (smartFilter === "best" && (item.quality_score ?? 0) < 78) return false;
      if (
        smartFilter === "special" &&
        !((item.quality_score ?? 0) >= 80 || matchScore >= 65 || (faces >= 2 && (item.quality_score ?? 0) >= 75))
      ) {
        return false;
      }

      if (q) {
        const tagText = `${item.file_name} ${item.collection_name} ${item.suggested_scene} ${item.tags.join(" ")}`.toLowerCase();
        // Intent-aware Natural Language matching
        if ((q.includes("family") || q.includes("group")) && (faces >= 2 || multiHit || tagText.includes("family") || tagText.includes("group"))) {
          return true;
        }
        if ((q.includes("best") || q.includes("smile") || q.includes("sharp")) && (item.quality_score ?? 0) >= 78) {
          return true;
        }
        if ((q.includes("fav") || q.includes("heart") || q.includes("liked")) && favourites.has(item.media_asset_id)) {
          return true;
        }
        if ((q.includes("night") || q.includes("light") || q.includes("moody") || q.includes("dark")) && (tagText.includes("moody") || tagText.includes("reception") || tagText.includes("night"))) {
          return true;
        }
        if (q.includes("portrait") && (tagText.includes("portrait") || faces === 1)) {
          return true;
        }
        if (!tagText.includes(q)) return false;
      }
      return true;
    });
  }, [
    hasActiveFaceResults,
    matchedGalleryItems,
    galleryItems,
    activeCollection,
    smartFilter,
    favourites,
    faceMatches,
    matchedSelfieCounts,
    search,
  ]);

  // Feature #4: AI Memory Timeline groups (ordered chronologically by collection / timestamp)
  const timelineGroups = useMemo(() => {
    const groups = new Map<string, PublishedGalleryItem[]>();
    for (const item of filteredItems) {
      const key = item.collection_name || item.suggested_scene || "Highlights";
      const list = groups.get(key) ?? [];
      list.push(item);
      groups.set(key, list);
    }
    return Array.from(groups.entries()).map(([label, items]) => ({ label, items }));
  }, [filteredItems]);

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#07090F] text-white">
        <motion.div
          animate={{ scale: [1, 1.08, 1], opacity: [0.7, 1, 0.7] }}
          transition={{ duration: 1.8, repeat: Infinity }}
          className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 to-amber-500 shadow-lg shadow-indigo-500/30"
        >
          <Camera className="h-7 w-7" />
        </motion.div>
        <p className="mt-4 text-sm font-medium text-slate-300">
          Opening private event gallery...
        </p>
      </div>
    );
  }

  if (!preview || !preview.is_active || preview.is_expired) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#07090F] p-4 text-white">
        <div className="w-full max-w-md rounded-2xl border border-white/10 bg-white/[0.04] p-8 text-center backdrop-blur-xl">
          <ShieldAlert className="mx-auto h-10 w-10 text-rose-400" />
          <h1 className="mt-4 text-lg font-bold">This QR link is unavailable</h1>
          <p className="mt-2 text-sm text-slate-400">
            The event QR code may have been revoked or expired. Please ask the photographer for a fresh link.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="relative min-h-screen overflow-x-clip bg-[#07090F] text-white">
      {/* Cinema Scroll Progress Rail & Ambient Drifting Bokeh Particles */}
      <ScrollProgressBar />
      <FloatingBokehField />

      {/* Cinema Event Cover Photo Backdrop (soft blurred immersion behind hero) */}
      {(beautyRankedItems[0]?.thumbnail_url || galleryItems[0]?.thumbnail_url) && (
        <div className="pointer-events-none fixed inset-x-0 top-0 z-0 h-[460px] overflow-hidden">
          <img
            src={beautyRankedItems[0]?.thumbnail_url || galleryItems[0]?.thumbnail_url}
            alt=""
            aria-hidden="true"
            className="h-full w-full scale-110 object-cover opacity-[0.16] blur-3xl"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#07090F]/45 via-[#07090F]/75 to-[#07090F]" />
        </div>
      )}

      {/* Ambient Grand Aurora Background Orbs */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <motion.div
          animate={{ x: [0, 30, 0], y: [0, -24, 0] }}
          transition={{ duration: 16, repeat: Infinity, ease: "easeInOut" }}
          className="absolute -left-24 -top-24 h-96 w-96 rounded-full bg-indigo-600/20 blur-[120px]"
        />
        <motion.div
          animate={{ x: [0, -28, 0], y: [0, 30, 0] }}
          transition={{ duration: 19, repeat: Infinity, ease: "easeInOut" }}
          className="absolute -right-24 top-1/4 h-[28rem] w-[28rem] rounded-full bg-amber-500/15 blur-[130px]"
        />
        <motion.div
          animate={{ scale: [1, 1.12, 1] }}
          transition={{ duration: 14, repeat: Infinity, ease: "easeInOut" }}
          className="absolute bottom-0 left-1/3 h-80 w-80 rounded-full bg-emerald-500/10 blur-[120px]"
        />
      </div>

      <div
        className={`relative z-10 mx-auto px-4 pb-24 pt-7 sm:px-6 sm:pt-10 ${
          view === "gallery" ? "max-w-6xl" : "max-w-3xl"
        }`}
      >
        {/* Grand Studio Hero Header */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: EASE_LUXURY }}
          className="flex flex-col items-center text-center"
        >
          <div className="relative">
            <span className="lf-pulse-ring pointer-events-none absolute -inset-1.5 rounded-2xl border border-amber-400/45" />
            <div
              className="relative flex h-14 w-14 items-center justify-center rounded-2xl text-white shadow-xl ring-1 ring-white/25"
              style={{
                backgroundColor: preview.studio_brand_color || BRAND.defaultBrandColor,
              }}
            >
              <Camera className="h-7 w-7" />
            </div>
          </div>
          <p className="mt-3 text-[11px] font-bold uppercase tracking-[0.28em] text-amber-300/90">
            {preview.studio_name}
          </p>
          <h1 className="mt-1.5 text-3xl font-bold tracking-tight sm:text-5xl">
            <ShimmerText>{preview.event_name}</ShimmerText>
          </h1>
          <p className="mt-1.5 text-xs text-slate-400">
            {preview.event_type} · {formatDate(preview.event_date)} · {preview.venue}
          </p>
        </motion.div>

        {/* Animated & Clickable 6-Step Customer Experience Flow Bar */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.08, ease: EASE_LUXURY }}
          className="no-scrollbar mx-auto mt-6 flex max-w-3xl items-center justify-between gap-1 overflow-x-auto rounded-full border border-white/10 bg-white/[0.04] px-3 py-2 backdrop-blur-xl"
        >
          {JOURNEY_STEPS.map((st, idx) => {
            const done = activeStep > st.id;
            const current = activeStep === st.id;
            const handleStepClick = () => {
              if (st.id === 1) {
                setView("entry");
              } else if (st.id === 2 || st.id === 3) {
                setView("gallery");
                setSmartFilter("all");
              } else if (st.id === 4) {
                setView("gallery");
                if (hasActiveFaceResults) {
                  setMemoryHubTab("enhance");
                } else if (galleryItems[0]) {
                  openEnhancePreview(galleryItems[0]);
                }
              } else if (st.id === 5) {
                setView("gallery");
                if (hasActiveFaceResults) {
                  setMemoryHubTab("album");
                }
                document
                  .getElementById("personalised-memories-hub")
                  ?.scrollIntoView({ behavior: "smooth", block: "start" });
              } else if (st.id === 6 && downloadsUnlocked && matchedGalleryItems.length > 0) {
                handleDownloadAllZip(matchedGalleryItems, "matched-photos");
              }
            };
            return (
              <React.Fragment key={st.id}>
                <button
                  type="button"
                  onClick={handleStepClick}
                  className="flex shrink-0 items-center gap-1.5 rounded-full px-1.5 py-0.5 transition hover:bg-white/10"
                >
                  <span
                    className={`flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold transition-all ${
                      done
                        ? "bg-emerald-500 text-slate-950"
                        : current
                        ? "bg-amber-400 text-slate-950 shadow-md shadow-amber-400/40"
                        : "bg-white/10 text-slate-400"
                    }`}
                  >
                    {done ? "✓" : st.id}
                  </span>
                  <span
                    className={`hidden text-[11px] font-semibold sm:inline ${
                      current
                        ? "text-white"
                        : done
                        ? "text-emerald-300"
                        : "text-slate-400"
                    }`}
                  >
                    {st.label}
                  </span>
                </button>
                {idx < JOURNEY_STEPS.length - 1 && (
                  <div
                    className={`h-px min-w-[10px] flex-1 transition-colors ${
                      done ? "bg-emerald-500/60" : "bg-white/10"
                    }`}
                  />
                )}
              </React.Fragment>
            );
          })}
        </motion.div>

        {preview.access_policy.requires_password && (
          <div className="mx-auto mt-4 flex max-w-lg items-center gap-3 rounded-xl border border-amber-400/30 bg-amber-500/10 p-3.5 text-xs text-amber-200 backdrop-blur">
            <Lock className="h-4 w-4 shrink-0" />
            <span>Password protection is enabled by the studio for this event.</span>
          </div>
        )}

        <AnimatePresence>
          {error && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="mx-auto mt-4 max-w-3xl rounded-xl border border-rose-400/30 bg-rose-500/15 px-4 py-3 text-xs text-rose-200 backdrop-blur"
            >
              {error}
            </motion.div>
          )}
          {notice && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="mx-auto mt-4 max-w-3xl rounded-xl border border-emerald-400/30 bg-emerald-500/15 px-4 py-3 text-xs text-emerald-200 backdrop-blur"
            >
              {notice}
            </motion.div>
          )}
        </AnimatePresence>

        {/* STEP 1: GRAND ENTRY & CONSENT */}
        <AnimatePresence mode="wait">
          {view === "entry" && (
            <motion.div
              key="entry"
              initial={{ opacity: 0, y: 20, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -16 }}
              transition={{ duration: 0.45, ease: EASE_LUXURY }}
              className="mx-auto mt-7 max-w-lg rounded-3xl border border-white/15 bg-white/[0.05] p-6 shadow-2xl backdrop-blur-2xl sm:p-7"
            >
              <div className="text-center">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-500/20 px-3 py-1 text-[11px] font-semibold text-indigo-300 ring-1 ring-indigo-400/30">
                  <Sparkles className="h-3 w-3" /> Private AI Memory Platform
                </span>
                <h2 className="mt-3 text-xl font-bold text-white">
                  Discover Your Personal Memories
                </h2>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                  One seamless journey: find yourself &amp; family via selfie, enhance photos with one tap, and flip through your personalised 3D album.
                </p>
              </div>

              {preview.access_policy.allow_selfie_matching && (
                <div className="mt-6 rounded-2xl border border-indigo-400/30 bg-indigo-500/10 p-4">
                  <div className="flex items-start gap-3">
                    <ScanFace className="mt-0.5 h-5 w-5 shrink-0 text-amber-300" />
                    <div className="text-xs leading-relaxed text-slate-200">
                      <p className="font-bold text-white">Privacy-First Face Consent</p>
                      <p className="mt-1 text-slate-300">
                        Your selfie runs <strong>locally on your device</strong> strictly inside{" "}
                        <em>{preview.event_name}</em> for {preview.access_policy.consent_retention_days} days. Never shared or used for training.
                      </p>
                    </div>
                  </div>

                  <label className="mt-4 flex cursor-pointer items-center gap-2.5 text-xs text-slate-200">
                    <input
                      type="checkbox"
                      checked={consentChecked}
                      onChange={(e) => setConsentChecked(e.target.checked)}
                      className="h-4 w-4 shrink-0 cursor-pointer rounded border border-white/30 bg-slate-900/90 accent-amber-400 focus:ring-2 focus:ring-amber-400/50"
                      style={{ colorScheme: "dark" }}
                    />
                    <span>I consent to private event-scoped face matching.</span>
                  </label>

                  <button
                    type="button"
                    disabled={!consentChecked || submitting}
                    onClick={handleAcceptConsent}
                    className={`mt-4 flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold transition-all ${
                      consentChecked && !submitting
                        ? "bg-gradient-to-r from-indigo-500 via-violet-500 to-fuchsia-500 text-white shadow-lg shadow-indigo-500/35 hover:scale-[1.01] hover:opacity-95"
                        : "cursor-not-allowed border border-white/15 bg-slate-800/80 text-slate-400"
                    }`}
                  >
                    <ScanFace className="h-4 w-4" />
                    {submitting ? "Opening AI Scanner..." : "Continue with AI Selfie Match"}
                  </button>
                </div>
              )}

              {preview.access_policy.allow_manual_browsing && (
                <button
                  type="button"
                  onClick={() => {
                    setMatchingMode("all");
                    setView("gallery");
                  }}
                  className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/[0.04] px-4 py-2.5 text-xs font-semibold text-slate-200 transition hover:bg-white/10"
                >
                  <FolderOpen className="h-4 w-4" />
                  Preview Gallery Only ({galleryItems.length} photos)
                </button>
              )}
            </motion.div>
          )}

          {/* STEPS 2–6: UNIFIED 4-PILLAR GALLERY EXPERIENCE */}
          {view === "gallery" && (
            <motion.div
              key="gallery"
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.45, ease: EASE_LUXURY }}
              className="mt-7 space-y-6"
            >
              {/* MODULE 01 · MULTI-SELFIE DISCOVERY HUB */}
              <div className="rounded-3xl border border-white/15 bg-white/[0.05] p-5 shadow-2xl backdrop-blur-2xl">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-amber-500 shadow-lg">
                      <ScanFace className="h-5 w-5 text-white" />
                    </div>
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-amber-300">
                        Module 01 · AI Photo Discovery
                      </p>
                      <h3 className="text-sm font-bold text-white sm:text-base">
                        {selfies.length > 0
                          ? `Matched using ${selfies.length} selfie${selfies.length === 1 ? "" : "s"} (Multi-Selfie & Family)`
                          : "Take a selfie to unlock your photos, enhancement & 3D album"}
                      </h3>
                      <p className="text-xs text-slate-400">
                        {hasActiveFaceResults
                          ? "Add another family member's selfie to discover group & family photos together."
                          : "Preview mode only — downloads stay locked until your face is matched."}
                      </p>
                    </div>
                  </div>

                  <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:flex-wrap sm:items-center sm:justify-end">
                    <label
                      className={`inline-flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-3.5 py-2.5 text-xs font-bold shadow-lg transition sm:flex-none sm:px-4 ${
                        matchingBusy
                          ? "cursor-wait bg-indigo-500/50 text-white"
                          : "cursor-pointer bg-gradient-to-r from-indigo-500 via-violet-500 to-fuchsia-500 text-white hover:scale-[1.02]"
                      }`}
                    >
                      {matchingBusy ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : selfies.length > 0 ? (
                        <Plus className="h-3.5 w-3.5" />
                      ) : (
                        <Upload className="h-3.5 w-3.5" />
                      )}
                      {matchingBusy
                        ? "Scanning..."
                        : selfies.length > 0
                        ? "Add Family Selfie"
                        : "Selfie / Upload Photo"}
                      <input
                        type="file"
                        accept="image/*"
                        capture="user"
                        disabled={matchingBusy}
                        className="hidden"
                        onChange={(e) => {
                          if (!consentGiven) setConsentGiven(true);
                          handleSelfieUpload(e.target.files?.[0] ?? null, selfies.length > 0);
                          e.target.value = "";
                        }}
                      />
                    </label>

                    <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-[11px] text-slate-300">
                      <span className="whitespace-nowrap">Match {confidenceThreshold}%</span>
                      <input
                        type="range"
                        min={40}
                        max={85}
                        step={5}
                        value={confidenceThreshold}
                        onChange={(e) => setConfidenceThreshold(Number(e.target.value))}
                        className="w-16 accent-amber-400"
                      />
                    </div>

                    {selfies.length > 0 && (
                      <button
                        type="button"
                        onClick={handleWithdrawConsent}
                        className="text-[11px] font-semibold text-rose-300 hover:text-rose-200 hover:underline"
                      >
                        Clear
                      </button>
                    )}
                  </div>
                </div>

                {/* Active Multi-Selfie Chips */}
                {selfies.length > 0 && (
                  <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-white/10 pt-3">
                    {selfies.map((s, idx) => (
                      <span
                        key={s.id}
                        className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-500/15 px-3 py-1 text-[11px] font-medium text-emerald-200"
                      >
                        <Check className="h-3 w-3" />
                        Selfie {idx + 1}: {s.name.slice(0, 18)}
                        <button
                          type="button"
                          onClick={() => handleRemoveSelfie(s.id)}
                          aria-label="Remove selfie"
                          className="ml-0.5 opacity-70 hover:opacity-100"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Animated Neural Face-Scanning Banner */}
              <AnimatePresence>
                {matchingBusy && (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    className="rounded-2xl border border-indigo-400/30 bg-gradient-to-r from-indigo-950/90 via-slate-900/90 to-indigo-950/90 p-5 shadow-xl backdrop-blur-xl"
                  >
                    <div className="flex items-center gap-4">
                      <div className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-indigo-500/20">
                        <span className="absolute inset-0 animate-ping rounded-full bg-amber-400/30" />
                        <ScanFace className="relative h-6 w-6 text-amber-300" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-bold text-white">
                          AI is scanning {galleryItems.length} event photos...
                        </p>
                        <p className="text-xs text-indigo-200">
                          {matchingStatus || "Private 128-D neural recognition running on your device."}
                        </p>
                        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                          <motion.div
                            animate={{ x: ["-100%", "100%"] }}
                            transition={{ duration: 1.4, repeat: Infinity, ease: "easeInOut" }}
                            className="h-full w-1/2 rounded-full bg-gradient-to-r from-indigo-400 via-amber-400 to-emerald-400"
                          />
                        </div>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* AUTOMATED MEMORY HUB — Clean Animated Tab Navigation (No endless single-page scroll!) */}
              <AnimatePresence>
                {hasActiveFaceResults && matchedGalleryItems.length > 0 && (
                  <motion.section
                    id="personalised-memories-hub"
                    initial={{ opacity: 0, y: 18 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.45, ease: EASE_LUXURY }}
                    className="space-y-4"
                  >
                    {/* Slim Auto-Ready Status Header */}
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-400/30 bg-gradient-to-r from-emerald-500/15 via-slate-950/90 to-indigo-950/80 px-4 py-3 shadow-xl backdrop-blur-2xl sm:px-5">
                      <div className="flex items-center gap-3">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-400/20 text-emerald-300">
                          {autoBuildingSuite ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Sparkles className="h-4 w-4" />
                          )}
                        </span>
                        <div>
                          <p className="text-sm font-bold text-white">
                            {autoBuildingSuite
                              ? "AI is building your album, collage, frame & reel..."
                              : "All your memories are ready"}
                          </p>
                          <p className="text-[11px] text-slate-300">
                            Switch tabs below to explore each experience smoothly.
                          </p>
                        </div>
                      </div>
                      {downloadsUnlocked && (
                        <Button
                          size="sm"
                          disabled={downloadingAll}
                          onClick={() =>
                            handleDownloadAllZip(matchedGalleryItems, "matched-photos")
                          }
                          className="bg-emerald-500 text-slate-950 hover:bg-emerald-400"
                        >
                          {downloadingAll ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Download className="h-3.5 w-3.5" />
                          )}
                          {downloadingAll && downloadProgress
                            ? `Zipping ${downloadProgress.done}/${downloadProgress.total}...`
                            : `Download All (${matchedGalleryItems.length})`}
                        </Button>
                      )}
                    </div>

                    {/* Sticky Glowing Memory Hub Tab Navigation */}
                    <div className="no-scrollbar sticky top-3 z-30 flex flex-nowrap items-center gap-1.5 overflow-x-auto rounded-2xl border border-white/15 bg-[#0a0e19]/90 p-1.5 shadow-2xl backdrop-blur-2xl lg:justify-center">
                      {(
                        [
                          {
                            id: "photos" as const,
                            label: `Photos (${matchedGalleryItems.length})`,
                            icon: LayoutGrid,
                            ready: true,
                            dot: "bg-emerald-400",
                          },
                          {
                            id: "album" as const,
                            label: "3D Album",
                            icon: BookOpen,
                            ready: Boolean(autoAlbum),
                            dot: "bg-amber-400",
                          },
                          {
                            id: "collage" as const,
                            label: "Collage",
                            icon: Sparkles,
                            ready: Boolean(autoCollageUrl),
                            dot: "bg-emerald-400",
                          },
                          {
                            id: "frame" as const,
                            label: "Frame",
                            icon: Frame,
                            ready: Boolean(autoFrameUrl),
                            dot: "bg-amber-400",
                          },
                          {
                            id: "video" as const,
                            label: "Video Reel",
                            icon: Film,
                            ready: beautyRankedItems.length > 0,
                            dot: "bg-indigo-400",
                          },
                          {
                            id: "enhance" as const,
                            label: "AI Enhance",
                            icon: Wand2,
                            ready: true,
                            dot: "bg-fuchsia-400",
                          },
                        ] as const
                      ).map((t) => {
                        const active = memoryHubTab === t.id;
                        const Icon = t.icon;
                        return (
                          <button
                            key={t.id}
                            type="button"
                            onClick={() => setMemoryHubTab(t.id)}
                            className={`relative inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-xl px-3.5 py-2 text-xs font-bold transition-colors sm:px-4 ${
                              active
                                ? "text-slate-950"
                                : "text-slate-300 hover:bg-white/[0.06] hover:text-white"
                            }`}
                          >
                            {active && (
                              <motion.span
                                layoutId="memory-hub-active-pill"
                                transition={{ type: "spring", stiffness: 420, damping: 32 }}
                                className="absolute inset-0 rounded-xl bg-gradient-to-r from-amber-300 via-amber-400 to-orange-400 shadow-lg shadow-amber-500/30"
                              />
                            )}
                            <Icon className="relative z-10 h-3.5 w-3.5" />
                            <span className="relative z-10">{t.label}</span>
                            {!active && t.ready && t.id !== "photos" && (
                              <span
                                className={`relative z-10 h-1.5 w-1.5 rounded-full ${t.dot}`}
                              />
                            )}
                            {!active && autoBuildingSuite && !t.ready && (
                              <Loader2 className="relative z-10 h-3 w-3 animate-spin text-slate-400" />
                            )}
                          </button>
                        );
                      })}
                    </div>

                    {/* Focused Animated Tab View (only the selected creation shows!) */}
                    <AnimatePresence mode="wait">
                      {memoryHubTab === "collage" && (
                        <motion.div
                          key="hub-collage"
                          initial={{ opacity: 0, y: 18, scale: 0.985, filter: "blur(6px)" }}
                          animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
                          exit={{ opacity: 0, y: -12, scale: 0.985, filter: "blur(4px)" }}
                          transition={{ duration: 0.35, ease: EASE_LUXURY }}
                        >
                          <SpotlightCard
                            spotlightColor="rgba(16, 185, 129, 0.16)"
                            className="rounded-3xl border border-white/10 bg-white/[0.04] p-4 shadow-2xl backdrop-blur-xl sm:p-6"
                          >
                            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                              <div>
                                <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-emerald-300">
                                  Auto-Created Collage
                                </p>
                                <h4 className="text-base font-bold text-white sm:text-lg">
                                  Face-Safe Highlight Grid
                                </h4>
                              </div>
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={openCollageMaker}
                                  className="rounded-xl bg-white/10 px-3.5 py-2 text-xs font-semibold text-slate-100 transition hover:bg-white/20"
                                >
                                  Customize Layout
                                </button>
                                {autoCollageUrl && downloadsUnlocked && (
                                  <a
                                    href={autoCollageUrl}
                                    download={`${preview.event_name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-collage.png`}
                                    onClick={() => setHasSavedAny(true)}
                                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-3.5 py-2 text-xs font-bold text-slate-950 transition hover:bg-emerald-400"
                                  >
                                    <Download className="h-3.5 w-3.5" /> Save PNG
                                  </a>
                                )}
                              </div>
                            </div>
                            {autoCollageUrl ? (
                              <img
                                src={autoCollageUrl}
                                alt="Auto-created Scrapbook Collage"
                                className="mx-auto max-h-[680px] w-auto rounded-2xl shadow-2xl"
                              />
                            ) : (
                              <div className="flex h-64 flex-col items-center justify-center gap-3 rounded-2xl bg-black/30 text-slate-300">
                                <Loader2 className="h-7 w-7 animate-spin text-emerald-400" />
                                <p className="text-xs font-medium">Generating your face-safe collage...</p>
                              </div>
                            )}
                          </SpotlightCard>
                        </motion.div>
                      )}

                      {memoryHubTab === "frame" && (
                        <motion.div
                          key="hub-frame"
                          initial={{ opacity: 0, y: 18, scale: 0.985, filter: "blur(6px)" }}
                          animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
                          exit={{ opacity: 0, y: -12, scale: 0.985, filter: "blur(4px)" }}
                          transition={{ duration: 0.35, ease: EASE_LUXURY }}
                        >
                          <SpotlightCard
                            spotlightColor="rgba(251, 191, 36, 0.18)"
                            className="rounded-3xl border border-white/10 bg-white/[0.04] p-4 shadow-2xl backdrop-blur-xl sm:p-6"
                          >
                            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                              <div>
                                <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-amber-300">
                                  Auto-Created Print Frame
                                </p>
                                <h4 className="text-base font-bold text-white sm:text-lg">
                                  Classic Gold Wall Art
                                </h4>
                              </div>
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => openFrameDesigner()}
                                  className="rounded-xl bg-white/10 px-3.5 py-2 text-xs font-semibold text-slate-100 transition hover:bg-white/20"
                                >
                                  Change Photo &amp; Style
                                </button>
                                {autoFrameUrl && downloadsUnlocked && (
                                  <a
                                    href={autoFrameUrl}
                                    download={`${preview.event_name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-frame.png`}
                                    onClick={() => setHasSavedAny(true)}
                                    className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-3.5 py-2 text-xs font-bold text-slate-950 transition hover:bg-amber-300"
                                  >
                                    <Download className="h-3.5 w-3.5" /> Save Frame
                                  </a>
                                )}
                              </div>
                            </div>
                            {autoFrameUrl ? (
                              <div className="flex min-h-[320px] w-full items-center justify-center overflow-hidden rounded-2xl bg-black/35 p-4 sm:p-6">
                                <img
                                  src={autoFrameUrl}
                                  alt="Auto-created Framed Print"
                                  className="max-h-[540px] w-auto rounded object-contain shadow-2xl"
                                />
                              </div>
                            ) : (
                              <div className="flex h-64 flex-col items-center justify-center gap-3 rounded-2xl bg-black/30 text-slate-300">
                                <Loader2 className="h-7 w-7 animate-spin text-amber-400" />
                                <p className="text-xs font-medium">Crafting your Classic Gold print frame...</p>
                              </div>
                            )}
                          </SpotlightCard>
                        </motion.div>
                      )}

                      {memoryHubTab === "album" && (
                        <motion.div
                          key="hub-album"
                          initial={{ opacity: 0, y: 18, scale: 0.985, filter: "blur(6px)" }}
                          animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
                          exit={{ opacity: 0, y: -12, scale: 0.985, filter: "blur(4px)" }}
                          transition={{ duration: 0.35, ease: EASE_LUXURY }}
                          className="overflow-hidden rounded-3xl border border-amber-400/30 bg-white/[0.04] p-4 shadow-2xl backdrop-blur-xl sm:p-6"
                        >
                          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                            <div>
                              <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-amber-300">
                                Auto-Created 3D Hardcover Album
                              </p>
                              <h4 className="text-base font-bold text-white sm:text-lg">
                                {autoAlbum?.title || `${preview.event_name} Album`}
                              </h4>
                            </div>
                            {autoAlbum && downloadsUnlocked && (
                              <Button
                                size="sm"
                                disabled={exportingGuestPdf}
                                onClick={async () => {
                                  setExportingGuestPdf(true);
                                  try {
                                    const pdfMedia: MediaAsset[] = beautyRankedItems.map((it) => ({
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
                                    await exportAlbumToPdf(autoAlbum, pdfMedia, preview.studio_name, false);
                                    setHasSavedAny(true);
                                  } finally {
                                    setExportingGuestPdf(false);
                                  }
                                }}
                                className="bg-amber-400 text-slate-950 hover:bg-amber-300"
                              >
                                {exportingGuestPdf ? (
                                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                ) : (
                                  <Download className="h-3.5 w-3.5" />
                                )}
                                {exportingGuestPdf ? "Building PDF..." : "Download PDF"}
                              </Button>
                            )}
                          </div>

                          {autoAlbum ? (
                            <>
                              {/* Quick Inline AI Album Style Switcher (restyles the 3D book instantly!) */}
                              <div className="no-scrollbar mb-4 flex flex-nowrap items-center gap-1.5 overflow-x-auto pb-1">
                                <span className="shrink-0 pr-1 text-[10px] font-bold uppercase tracking-wider text-amber-300">
                                  Style:
                                </span>
                                {PRO_ART_STYLES.slice(0, 10).map((st) => {
                                  const activeStyle =
                                    autoAlbum.spreads[0]?.art_style === st.id;
                                  return (
                                    <button
                                      key={st.id}
                                      type="button"
                                      onClick={() =>
                                        setAutoAlbum((prev) =>
                                          prev
                                            ? {
                                                ...prev,
                                                spreads: prev.spreads.map((sp) => ({
                                                  ...sp,
                                                  art_style: st.id as AlbumArtStyle,
                                                })),
                                              }
                                            : prev
                                        )
                                      }
                                      className={`shrink-0 whitespace-nowrap rounded-full px-3 py-1 text-[10px] font-semibold transition ${
                                        activeStyle
                                          ? "bg-amber-400 text-slate-950 shadow"
                                          : "bg-white/10 text-slate-300 hover:bg-white/20 hover:text-white"
                                      }`}
                                    >
                                      {st.shortName || st.name}
                                    </button>
                                  );
                                })}
                              </div>
                              <FlipBookAlbumViewer
                              album={autoAlbum}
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
                                media_count: beautyRankedItems.length,
                                storage_bytes_used: 0,
                                created_by_user_id: "guest",
                                created_at: new Date().toISOString(),
                                updated_at: new Date().toISOString(),
                              }}
                              studioName={preview.studio_name}
                              media={beautyRankedItems.map((it) => ({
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
                                  beautyRankedItems.map((it) => [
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
                              viewIndex={autoAlbumViewIdx}
                              onViewIndexChange={setAutoAlbumViewIdx}
                              showBleedGuides={false}
                            />
                            </>
                          ) : (
                            <div className="flex h-64 flex-col items-center justify-center gap-3 rounded-2xl bg-black/30 text-slate-300">
                              <Loader2 className="h-7 w-7 animate-spin text-amber-400" />
                              <p className="text-xs font-medium">Designing your 3D hardcover folding album...</p>
                            </div>
                          )}
                        </motion.div>
                      )}

                      {memoryHubTab === "video" && (
                        <motion.div
                          key="hub-video"
                          initial={{ opacity: 0, y: 18, scale: 0.985, filter: "blur(6px)" }}
                          animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
                          exit={{ opacity: 0, y: -12, scale: 0.985, filter: "blur(4px)" }}
                          transition={{ duration: 0.35, ease: EASE_LUXURY }}
                        >
                          <SpotlightCard
                            spotlightColor="rgba(99, 102, 241, 0.18)"
                            tilt={false}
                            className="rounded-3xl border border-indigo-400/25 bg-white/[0.04] p-4 shadow-2xl backdrop-blur-xl sm:p-6"
                          >
                            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                              <div>
                                <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-indigo-300">
                                  Auto-Playing Cinematic Reel
                                </p>
                                <h4 className="text-base font-bold text-white sm:text-lg">
                                  {preview.event_name} Highlights
                                </h4>
                              </div>
                              {downloadsUnlocked && (
                                <Button
                                  size="sm"
                                  onClick={() => {
                                    setVideoBlobUrl(null);
                                    setVideoSlideIdx(0);
                                    setVideoOpen(true);
                                  }}
                                  className="bg-indigo-500 text-white hover:bg-indigo-400"
                                >
                                  <Film className="h-3.5 w-3.5" /> Export Video (.webm)
                                </Button>
                              )}
                            </div>
                            {/* Inline Cinema Reel Theme Selector Strip */}
                            <div className="no-scrollbar mb-3 flex flex-nowrap items-center gap-1.5 overflow-x-auto pb-1">
                              <span className="shrink-0 pr-1 text-[10px] font-bold uppercase tracking-wider text-indigo-300">
                                Theme:
                              </span>
                              {VIDEO_REEL_THEMES.map((th) => (
                                <button
                                  key={th.id}
                                  type="button"
                                  onClick={() => setVideoThemeId(th.id)}
                                  className={`shrink-0 whitespace-nowrap rounded-full px-3 py-1 text-[10px] font-semibold transition ${
                                    videoThemeId === th.id
                                      ? "bg-indigo-500 text-white shadow"
                                      : "bg-white/10 text-slate-300 hover:bg-white/20"
                                  }`}
                                >
                                  {th.label}
                                </button>
                              ))}
                            </div>
                            <div
                              className="relative aspect-[16/9] w-full overflow-hidden rounded-2xl sm:aspect-[21/9]"
                              style={{
                                backgroundColor:
                                  VIDEO_REEL_THEMES.find((t) => t.id === videoThemeId)?.bg ??
                                  "#080A10",
                              }}
                            >
                              {(() => {
                                const slide = beautyRankedItems[autoReelIdx % beautyRankedItems.length];
                                const activeReelTheme =
                                  VIDEO_REEL_THEMES.find((t) => t.id === videoThemeId) ??
                                  VIDEO_REEL_THEMES[0];
                                return (
                                  <>
                                    <img
                                      src={slide.thumbnail_url}
                                      alt=""
                                      className="absolute inset-0 h-full w-full scale-110 object-cover opacity-35 blur-xl"
                                      style={{ filter: `blur(20px) ${activeReelTheme.filter}` }}
                                    />
                                    <motion.img
                                      key={slide.id}
                                      src={slide.thumbnail_url}
                                      alt={slide.file_name}
                                      initial={{ opacity: 0, scale: 0.96 }}
                                      animate={{ opacity: 1, scale: 1.03 }}
                                      transition={{ duration: 2.4, ease: "easeOut" }}
                                      className="relative h-full w-full object-contain p-3"
                                      style={{ filter: activeReelTheme.filter }}
                                    />
                                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/55 to-transparent p-3.5 text-center">
                                      <p
                                        className="mx-auto max-w-2xl text-xs italic sm:text-sm"
                                        style={{ color: activeReelTheme.subText }}
                                      >
                                        &ldquo;{generateRichCollageQuote(preview.event_name, preview.event_type, autoReelIdx)}&rdquo;
                                      </p>
                                    </div>
                                  </>
                                );
                              })()}
                            </div>
                            <div className="mt-3 flex items-center justify-center gap-1.5">
                              {beautyRankedItems.slice(0, 8).map((_, idx) => (
                                <button
                                  key={`dot-${idx}`}
                                  type="button"
                                  onClick={() => setAutoReelIdx(idx)}
                                  aria-label={`Slide ${idx + 1}`}
                                  className={`h-1.5 rounded-full transition-all ${
                                    autoReelIdx % Math.min(8, beautyRankedItems.length) === idx
                                      ? "w-6 bg-indigo-400"
                                      : "w-1.5 bg-white/25 hover:bg-white/50"
                                  }`}
                                />
                              ))}
                            </div>
                          </SpotlightCard>
                        </motion.div>
                      )}

                      {memoryHubTab === "enhance" && (
                        <motion.div
                          key="hub-enhance"
                          initial={{ opacity: 0, y: 18, scale: 0.985, filter: "blur(6px)" }}
                          animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
                          exit={{ opacity: 0, y: -12, scale: 0.985, filter: "blur(4px)" }}
                          transition={{ duration: 0.35, ease: EASE_LUXURY }}
                          className="rounded-3xl border border-fuchsia-400/25 bg-white/[0.04] p-4 shadow-2xl backdrop-blur-xl sm:p-6"
                        >
                          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                            <div>
                              <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-fuchsia-300">
                                Module 02 · AI Photo Enhancement &amp; Art Styles
                              </p>
                              <h4 className="text-base font-bold text-white sm:text-lg">
                                Tap any photo for Before / After &amp; 6 Art Styles
                              </h4>
                            </div>
                            <span className="rounded-full bg-fuchsia-500/15 px-3 py-1 text-[10px] font-semibold text-fuchsia-200 ring-1 ring-fuchsia-400/25">
                              Auto-Enhanced on Upload
                            </span>
                          </div>
                          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                            {beautyRankedItems.map((it) => (
                              <button
                                key={`enh-${it.id}`}
                                type="button"
                                onClick={() => openEnhancePreview(it)}
                                className="group relative aspect-[4/3] overflow-hidden rounded-2xl border border-white/10 bg-[#0a0e19] text-left transition hover:border-fuchsia-400/60"
                              >
                                <img
                                  src={it.thumbnail_url}
                                  alt=""
                                  aria-hidden="true"
                                  className="pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover opacity-30 blur-lg"
                                />
                                <img
                                  src={it.thumbnail_url}
                                  alt={it.file_name}
                                  className="relative h-full w-full object-contain transition duration-500 group-hover:scale-105"
                                />
                                <div className="absolute inset-x-0 bottom-0 flex items-center justify-between bg-gradient-to-t from-black/90 via-black/45 to-transparent px-2.5 pb-2 pt-5">
                                  <span className="truncate text-[10px] font-semibold text-white">
                                    {it.quality_score ?? 80}pt
                                  </span>
                                  <span className="inline-flex items-center gap-1 rounded-full bg-fuchsia-500/85 px-2 py-0.5 text-[9px] font-bold text-white">
                                    <Wand2 className="h-2.5 w-2.5" /> Edit
                                  </span>
                                </div>
                              </button>
                            ))}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </motion.section>
                )}
              </AnimatePresence>

              {/* PHOTOS SECTION — Shown in Preview mode OR when "Photos" tab is active */}
              <AnimatePresence mode="wait">
                {(!hasActiveFaceResults || memoryHubTab === "photos") && (
                  <motion.div
                    key="hub-photos"
                    initial={{ opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.3, ease: EASE_LUXURY }}
                    className="space-y-6"
                  >

              {/* Feature #16: Clean Curated AI Picks Showcase (no duplicate Collage/Video/Frame buttons) */}
              {recommendedItems.length >= 3 && (
                <SpotlightCard
                  spotlightColor="rgba(251, 191, 36, 0.14)"
                  tilt={false}
                  className="rounded-3xl border border-amber-400/20 bg-gradient-to-br from-white/[0.05] via-white/[0.03] to-indigo-950/20 p-4 shadow-2xl backdrop-blur-xl sm:p-5"
                >
                  <div className="mb-4 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-400/20 text-amber-300 ring-1 ring-amber-400/30">
                        <Star className="h-3.5 w-3.5 fill-current" />
                      </span>
                      <div>
                        <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-amber-300">
                          AI Picks For You
                        </p>
                        <p className="text-[10px] text-slate-400">
                          Highest quality &amp; best expression moments
                        </p>
                      </div>
                    </div>
                    <span className="hidden shrink-0 rounded-full border border-white/10 bg-white/[0.06] px-2.5 py-1 text-[10px] font-semibold text-slate-300 sm:inline-flex">
                      Top {recommendedItems.length} Highlight{recommendedItems.length === 1 ? "" : "s"}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-3.5">
                    {recommendedItems.map((it, idx) => (
                      <motion.button
                        key={`rec-${it.id}`}
                        type="button"
                        whileHover={{ y: -3, scale: 1.01 }}
                        transition={{ type: "spring", stiffness: 360, damping: 24 }}
                        onClick={() => openEnhancePreview(it)}
                        className="group relative aspect-[4/3] overflow-hidden rounded-2xl border border-white/15 bg-[#0a0e19] text-left shadow-lg transition hover:border-amber-400/60 hover:shadow-amber-500/15"
                      >
                        <img
                          src={it.thumbnail_url}
                          alt=""
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover opacity-35 blur-xl"
                        />
                        <img
                          src={it.thumbnail_url}
                          alt={it.file_name}
                          className="relative h-full w-full object-contain transition duration-500 group-hover:scale-105"
                        />
                        <span className="absolute left-2 top-2 rounded-full bg-black/60 px-2 py-0.5 text-[9px] font-bold text-amber-300 ring-1 ring-amber-400/30 backdrop-blur-md">
                          #{idx + 1}
                        </span>
                        <span className="absolute right-2 top-2 rounded-full bg-black/60 px-2 py-0.5 text-[9px] font-bold text-white backdrop-blur-md">
                          {it.quality_score ?? 80}pt
                        </span>
                        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/45 to-transparent px-2.5 pb-2 pt-5">
                          <p className="truncate text-[11px] font-semibold text-white">
                            {it.collection_name}
                          </p>
                        </div>
                      </motion.button>
                    ))}
                  </div>
                </SpotlightCard>
              )}

              {/* Smart Discovery Filter Bar (Clean responsive rows on Desktop, Tablet & Mobile) */}
              <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                <div className="no-scrollbar flex flex-nowrap items-center gap-1 overflow-x-auto rounded-2xl border border-white/10 bg-white/[0.04] p-1 backdrop-blur-xl sm:flex-wrap sm:rounded-full">
                  {(
                    [
                      {
                        id: "all",
                        label: hasActiveFaceResults
                          ? `Matched (${matchedGalleryItems.length})`
                          : `Preview (${galleryItems.length})`,
                        icon: Sparkles,
                      },
                      { id: "family", label: "Family", icon: Users },
                      { id: "best", label: "Best Shots", icon: Star },
                      { id: "special", label: "Special Moments", icon: Wand2 },
                      { id: "favourites", label: `Favourites (${favourites.size})`, icon: Heart },
                    ] as const
                  ).map((tab) => {
                    const active = smartFilter === tab.id;
                    const Icon = tab.icon;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setSmartFilter(tab.id)}
                        className={`relative inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl px-3 py-1.5 text-xs font-semibold transition sm:rounded-full ${
                          active ? "text-slate-950" : "text-slate-300 hover:text-white"
                        }`}
                      >
                        {active && (
                          <motion.span
                            layoutId="guest-pillar-pill"
                            transition={{ type: "spring", stiffness: 420, damping: 32 }}
                            className="absolute inset-0 rounded-xl bg-amber-400 shadow sm:rounded-full"
                          />
                        )}
                        <Icon className="relative h-3.5 w-3.5" />
                        <span className="relative">{tab.label}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center">
                  <div className="flex items-center justify-between gap-2 sm:justify-start">
                    {/* Feature #4: Grid / Memory Timeline Toggle */}
                    <div className="inline-flex rounded-lg border border-white/15 bg-white/[0.05] p-0.5">
                      <button
                        type="button"
                        onClick={() => setDisplayLayout("grid")}
                        className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-[11px] font-semibold transition ${
                          displayLayout === "grid"
                            ? "bg-amber-400 text-slate-950"
                            : "text-slate-300 hover:text-white"
                        }`}
                      >
                        <LayoutGrid className="h-3 w-3" /> Grid
                      </button>
                      <button
                        type="button"
                        onClick={() => setDisplayLayout("timeline")}
                        className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-[11px] font-semibold transition ${
                          displayLayout === "timeline"
                            ? "bg-amber-400 text-slate-950"
                            : "text-slate-300 hover:text-white"
                        }`}
                      >
                        <Clock className="h-3 w-3" /> Timeline
                      </button>
                    </div>

                    {preview.access_policy.allow_sharing && (
                      <button
                        type="button"
                        onClick={handleShare}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/[0.06] px-3 py-2 text-xs font-semibold text-white hover:bg-white/15 sm:order-last"
                      >
                        {copiedShare ? <Check className="h-3.5 w-3.5 text-emerald-300" /> : <Share2 className="h-3.5 w-3.5" />}
                        {copiedShare ? "Copied" : "Share"}
                      </button>
                    )}
                  </div>

                  <div className="relative w-full sm:w-56">
                    <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
                    <Input
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder='Try "family", "night"...'
                      className="w-full border-white/15 bg-white/[0.06] py-2 pl-8 text-xs text-white placeholder-slate-400 focus:border-amber-400"
                    />
                  </div>
                </div>
              </div>

              {/* Feature #3: Natural Language Quick-Search Chips */}
              <div className="no-scrollbar flex flex-nowrap items-center gap-1.5 overflow-x-auto pb-0.5 sm:flex-wrap">
                <span className="shrink-0 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                  AI Search:
                </span>
                {NL_SEARCH_SUGGESTIONS.map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => setSearch(search === chip ? "" : chip)}
                    className={`shrink-0 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[10px] font-medium transition ${
                      search === chip
                        ? "bg-indigo-500 text-white"
                        : "bg-white/[0.05] text-slate-400 hover:bg-white/10 hover:text-white"
                    }`}
                  >
                    &ldquo;{chip}&rdquo;
                  </button>
                ))}
              </div>

              {/* Collection Sub-Chips */}
              {preview.collections.length > 1 && (
                <div className="no-scrollbar flex flex-nowrap gap-1.5 overflow-x-auto pb-0.5 sm:flex-wrap">
                  <button
                    onClick={() => setActiveCollection("all")}
                    className={`shrink-0 whitespace-nowrap rounded-full px-3 py-1 text-[11px] font-medium transition ${
                      activeCollection === "all"
                        ? "bg-white/20 text-white"
                        : "bg-white/[0.04] text-slate-400 hover:text-white"
                    }`}
                  >
                    All Collections
                  </button>
                  {preview.collections.map((c) => (
                    <button
                      key={c.id}
                      onClick={() => setActiveCollection(c.id)}
                      className={`shrink-0 whitespace-nowrap rounded-full px-3 py-1 text-[11px] font-medium transition ${
                        activeCollection === c.id
                          ? "bg-white/20 text-white"
                          : "bg-white/[0.04] text-slate-400 hover:text-white"
                      }`}
                    >
                      {c.name}
                    </button>
                  ))}
                </div>
              )}

              {/* Gallery Grid */}
              {galleryLoading ? (
                <div className="rounded-3xl border border-white/10 bg-white/[0.04] p-12 text-center backdrop-blur-xl">
                  <div className="mx-auto h-7 w-7 animate-spin rounded-full border-2 border-white/15 border-t-amber-400" />
                  <p className="mt-3 text-xs text-slate-400">Loading published photos...</p>
                </div>
              ) : filteredItems.length === 0 ? (
                <div className="rounded-3xl border border-white/10 bg-white/[0.04] p-12 text-center backdrop-blur-xl">
                  <FolderOpen className="mx-auto h-9 w-9 text-slate-500" />
                  <p className="mt-3 text-sm font-bold text-white">
                    {galleryItems.length === 0
                      ? "No photos published yet"
                      : "No photos match this filter"}
                  </p>
                  <p className="mt-1 text-xs text-slate-400">
                    {galleryItems.length === 0
                      ? "The studio photographer will publish enhanced photos here soon."
                      : "Try clearing your search or switching filter tabs."}
                  </p>
                </div>
              ) : displayLayout === "timeline" ? (
                /* Feature #4: AI Memory Timeline View */
                <div className="relative space-y-8 pl-6 before:absolute before:inset-y-2 before:left-2 before:w-px before:bg-gradient-to-b before:from-amber-400 before:via-indigo-500/60 before:to-transparent">
                  {timelineGroups.map((group) => (
                    <motion.div
                      key={group.label}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.35, ease: EASE_LUXURY }}
                      className="relative"
                    >
                      <span className="absolute -left-[22px] top-1 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-amber-400 ring-4 ring-[#07090F]" />
                      <div className="mb-3 flex items-center gap-2">
                        <h4 className="text-sm font-bold text-white">{group.label}</h4>
                        <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-semibold text-slate-300">
                          {group.items.length} photo{group.items.length === 1 ? "" : "s"}
                        </span>
                      </div>
                      <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-4">
                        {group.items.map((item) => (
                          <button
                            key={`tl-${item.id}`}
                            type="button"
                            onClick={() => openEnhancePreview(item)}
                            className="group relative aspect-[4/3] overflow-hidden rounded-xl border border-white/10 bg-white/[0.04] transition hover:border-amber-400/50"
                          >
                            <img
                              src={item.thumbnail_url}
                              alt={item.file_name}
                              className="h-full w-full object-cover object-top transition duration-500 group-hover:scale-105"
                            />
                            <span className="absolute bottom-1.5 left-1.5 rounded bg-black/70 px-1.5 py-0.5 text-[9px] font-semibold text-white">
                              {item.suggested_scene}
                            </span>
                          </button>
                        ))}
                      </div>
                    </motion.div>
                  ))}
                </div>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {filteredItems.map((item, idx) => {
                    const isFav = favourites.has(item.media_asset_id);
                    const isReported = reportedIds.has(item.media_asset_id);
                    const match = faceMatches[item.media_asset_id];
                    const isBest = (item.quality_score ?? 0) >= 82;
                    const faceCount = match?.faceCount ?? item.estimated_faces ?? 0;

                    return (
                      <motion.div
                        key={item.id}
                        initial={{ opacity: 0, y: 18, scale: 0.97 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        transition={{
                          duration: 0.38,
                          delay: Math.min(idx * 0.04, 0.36),
                          ease: EASE_LUXURY,
                        }}
                        className="group overflow-hidden rounded-2xl border border-white/10 bg-white/[0.04] shadow-xl backdrop-blur-xl transition-all hover:border-amber-400/40 hover:shadow-2xl"
                      >
                        <div
                          onClick={() => setLightboxIdx(idx)}
                          role="button"
                          tabIndex={0}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") setLightboxIdx(idx);
                          }}
                          className="relative aspect-[4/3] cursor-pointer overflow-hidden bg-[#0a0e19]"
                        >
                          <img
                            src={item.thumbnail_url}
                            alt=""
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover opacity-30 blur-xl"
                          />
                          <img
                            src={item.thumbnail_url}
                            alt={item.file_name}
                            className="relative h-full w-full object-contain transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                          />
                          <div className="absolute left-2.5 top-2.5 flex flex-wrap gap-1.5">
                            {hasActiveFaceResults && match && (
                              <span className="rounded-full bg-emerald-500/95 px-2.5 py-0.5 text-[10px] font-bold text-slate-950 shadow">
                                {match.confidencePercent}% Match
                              </span>
                            )}
                            {isBest && (
                              <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-400/95 px-2 py-0.5 text-[10px] font-bold text-slate-950 shadow">
                                <Star className="h-2.5 w-2.5 fill-current" /> Best Shot
                              </span>
                            )}
                            {faceCount >= 2 && (
                              <span className="inline-flex items-center gap-0.5 rounded-full bg-indigo-500/90 px-2 py-0.5 text-[10px] font-semibold text-white shadow">
                                <Users className="h-2.5 w-2.5" /> Group
                              </span>
                            )}
                          </div>
                          <motion.button
                            type="button"
                            whileTap={{ scale: 1.38 }}
                            transition={{ type: "spring", stiffness: 520, damping: 18 }}
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleFavourite(item.media_asset_id);
                            }}
                            aria-label="Toggle favourite"
                            className={`absolute right-2.5 top-2.5 flex h-8 w-8 items-center justify-center rounded-full bg-black/55 backdrop-blur transition ${
                              isFav
                                ? "text-rose-400 ring-1 ring-rose-400/40"
                                : "text-white/80 hover:text-rose-300"
                            }`}
                          >
                            <Heart className={`h-4 w-4 ${isFav ? "fill-current" : ""}`} />
                          </motion.button>
                        </div>

                        <div className="flex items-center justify-between gap-2 p-3">
                          <div className="min-w-0">
                            <p className="truncate text-xs font-bold text-white">
                              {item.suggested_scene &&
                              item.suggested_scene.toLowerCase() !== item.collection_name.toLowerCase()
                                ? `${item.collection_name} · ${item.suggested_scene}`
                                : `${item.collection_name} · ${item.quality_score ?? 80}pt`}
                            </p>
                            <p className="truncate text-[10px] text-slate-400">
                              {item.tags.slice(0, 3).map((t) => `#${t}`).join(" ")}
                            </p>
                          </div>

                          <div className="flex shrink-0 items-center gap-1.5">
                            {/* Module 02: One-Tap AI Enhance Preview */}
                            <button
                              type="button"
                              onClick={() => openEnhancePreview(item)}
                              title="One-tap AI enhancement Before/After"
                              className="inline-flex items-center gap-1 rounded-lg bg-amber-400/15 px-2 py-1 text-[10px] font-semibold text-amber-300 ring-1 ring-amber-400/30 hover:bg-amber-400/25"
                            >
                              <Wand2 className="h-3 w-3" /> Enhance
                            </button>

                            {/* STRICT RULE: Save ONLY unlocked after selfie match */}
                            {downloadsUnlocked && (item.download_url || item.thumbnail_url) && (
                              <button
                                type="button"
                                onClick={() => {
                                  const a = document.createElement("a");
                                  a.href = item.download_url || item.thumbnail_url;
                                  a.download = item.file_name || "photo.jpg";
                                  document.body.appendChild(a);
                                  a.click();
                                  a.remove();
                                }}
                                className="inline-flex items-center gap-1 rounded-lg bg-emerald-500/20 px-2 py-1 text-[10px] font-semibold text-emerald-300 ring-1 ring-emerald-400/30 hover:bg-emerald-500/30"
                              >
                                <Download className="h-3 w-3" /> Save
                              </button>
                            )}

                            <button
                              onClick={() => handleReportMatch(item)}
                              disabled={isReported}
                              title="Report wrong match or request removal"
                              className={`rounded-lg p-1 ${
                                isReported
                                  ? "text-amber-400"
                                  : "text-slate-500 hover:bg-white/10 hover:text-amber-300"
                              }`}
                            >
                              <Flag className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
              )}

              <button
                onClick={() => setView("entry")}
                className="mx-auto block text-xs font-medium text-slate-400 hover:text-white hover:underline"
              >
                Back to entry &amp; privacy options
              </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          )}
        </AnimatePresence>

        <p className="mt-10 text-center text-[11px] text-slate-500">
          Powered by {BRAND.name} · Event-scoped private AI memory platform
        </p>
      </div>

      {/* Full-Screen Cinema Photo Lightbox */}
      {lightboxIdx !== null &&
        filteredItems[lightboxIdx] &&
        typeof document !== "undefined" &&
        createPortal(
          <AnimatePresence>
            <motion.div
              key="cinema-lightbox"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={() => setLightboxIdx(null)}
              onKeyDown={(e) => {
                if (e.key === "Escape") setLightboxIdx(null);
                if (e.key === "ArrowLeft")
                  setLightboxIdx((p) =>
                    p === null ? 0 : (p - 1 + filteredItems.length) % filteredItems.length
                  );
                if (e.key === "ArrowRight")
                  setLightboxIdx((p) => (p === null ? 0 : (p + 1) % filteredItems.length));
              }}
              tabIndex={-1}
              className="fixed inset-0 z-[260] flex flex-col bg-[#05070e]/95 p-4 backdrop-blur-2xl outline-none sm:p-6"
            >
              {(() => {
                const current = filteredItems[lightboxIdx];
                const isFav = favourites.has(current.media_asset_id);
                return (
                  <>
                    <div
                      onClick={(e) => e.stopPropagation()}
                      className="mx-auto flex w-full max-w-6xl items-center justify-between gap-3 pb-3 text-white"
                    >
                      <div className="min-w-0">
                        <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-amber-300">
                          {lightboxIdx + 1} / {filteredItems.length} · {current.collection_name}
                        </p>
                        <p className="truncate text-sm font-semibold text-white">
                          {current.quality_score ?? 80}pt Quality
                          {faceMatches[current.media_asset_id] && hasActiveFaceResults
                            ? ` · ${faceMatches[current.media_asset_id].confidencePercent}% Face Match`
                            : ""}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <motion.button
                          type="button"
                          whileTap={{ scale: 1.3 }}
                          onClick={() => toggleFavourite(current.media_asset_id)}
                          className={`flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 bg-white/10 transition hover:bg-white/20 ${
                            isFav ? "text-rose-400" : "text-white"
                          }`}
                          aria-label="Toggle favourite"
                        >
                          <Heart className={`h-4 w-4 ${isFav ? "fill-current" : ""}`} />
                        </motion.button>
                        <button
                          type="button"
                          onClick={() => {
                            setLightboxIdx(null);
                            openEnhancePreview(current);
                          }}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400/20 px-3 py-2 text-xs font-semibold text-amber-300 ring-1 ring-amber-400/35 hover:bg-amber-400/30"
                        >
                          <Wand2 className="h-3.5 w-3.5" /> Enhance
                        </button>
                        {downloadsUnlocked && (current.download_url || current.thumbnail_url) && (
                          <a
                            href={current.download_url || current.thumbnail_url}
                            download={current.file_name || "photo.jpg"}
                            onClick={() => setHasSavedAny(true)}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-3 py-2 text-xs font-bold text-slate-950 hover:bg-emerald-400"
                          >
                            <Download className="h-3.5 w-3.5" /> Save
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => setLightboxIdx(null)}
                          className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-white hover:bg-white/20"
                          aria-label="Close lightbox"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    </div>

                    <div
                      onClick={(e) => e.stopPropagation()}
                      className="relative mx-auto flex min-h-0 w-full max-w-6xl flex-1 items-center justify-center overflow-hidden rounded-3xl border border-white/10 bg-black/50"
                    >
                      <button
                        type="button"
                        onClick={() =>
                          setLightboxIdx(
                            (lightboxIdx - 1 + filteredItems.length) % filteredItems.length
                          )
                        }
                        aria-label="Previous photo"
                        className="absolute left-3 z-20 flex h-11 w-11 items-center justify-center rounded-full bg-black/60 text-white ring-1 ring-white/20 backdrop-blur-md transition hover:scale-105 hover:bg-black/80"
                      >
                        <ChevronLeft className="h-5 w-5" />
                      </button>

                      <AnimatePresence mode="wait">
                        <motion.img
                          key={current.id}
                          src={current.download_url || current.thumbnail_url}
                          alt={current.file_name}
                          initial={{ opacity: 0, scale: 0.96 }}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={{ opacity: 0, scale: 1.02 }}
                          transition={{ duration: 0.25, ease: EASE_LUXURY }}
                          className="max-h-full max-w-full object-contain p-3 sm:p-6"
                        />
                      </AnimatePresence>

                      <button
                        type="button"
                        onClick={() =>
                          setLightboxIdx((lightboxIdx + 1) % filteredItems.length)
                        }
                        aria-label="Next photo"
                        className="absolute right-3 z-20 flex h-11 w-11 items-center justify-center rounded-full bg-black/60 text-white ring-1 ring-white/20 backdrop-blur-md transition hover:scale-105 hover:bg-black/80"
                      >
                        <ChevronRight className="h-5 w-5" />
                      </button>
                    </div>
                  </>
                );
              })()}
            </motion.div>
          </AnimatePresence>,
          document.body
        )}

      {/* MODULE 02: Interactive Before / After One-Tap AI Enhancement Modal */}
      {enhanceTarget &&
        typeof document !== "undefined" &&
        createPortal(
          <div className="fixed inset-0 z-[210] flex items-center justify-center bg-black/85 p-4 backdrop-blur-md">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.25, ease: EASE_LUXURY }}
              className="w-full max-w-3xl overflow-hidden rounded-3xl border border-white/15 bg-[#0C0F18] text-white shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-amber-300">
                    Module 02 · One-Tap AI Enhancement
                  </p>
                  <h3 className="text-base font-bold">
                    Before &amp; After Natural Enhancement
                  </h3>
                </div>
                <button
                  onClick={() => setEnhanceTarget(null)}
                  className="rounded-lg bg-white/10 p-2 text-slate-300 hover:bg-white/20"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="p-5 sm:p-6">
                {enhancingBusy ? (
                  <div className="flex h-64 flex-col items-center justify-center gap-3 rounded-2xl bg-black/40">
                    <Sparkles className="h-8 w-8 animate-pulse text-amber-300" />
                    <p className="text-xs text-slate-300">
                      Balancing exposure, clarity &amp; natural skin tones...
                    </p>
                  </div>
                ) : (
                  <>
                    <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl bg-black shadow-xl">
                      {/* Enhanced underneath */}
                      <img
                        src={enhancedPreviewUrl || enhanceReport?.dataUrl || enhanceTarget.thumbnail_url}
                        alt="AI Enhanced"
                        className="h-full w-full object-contain"
                      />
                      {/* Original clipped by slider */}
                      <div
                        className="absolute inset-0 overflow-hidden"
                        style={{ clipPath: `inset(0 ${100 - compareSlider}% 0 0)` }}
                      >
                        <img
                          src={enhanceTarget.thumbnail_url}
                          alt="Original"
                          className="h-full w-full object-contain"
                        />
                      </div>
                      {/* Divider line */}
                      <div
                        className="pointer-events-none absolute inset-y-0 w-0.5 bg-amber-400 shadow"
                        style={{ left: `${compareSlider}%` }}
                      />
                      <span className="absolute left-3 top-3 rounded-full bg-black/70 px-2.5 py-0.5 text-[10px] font-semibold text-white">
                        Original
                      </span>
                      <span className="absolute right-3 top-3 rounded-full bg-amber-400 px-2.5 py-0.5 text-[10px] font-bold text-slate-950">
                        {BACKGROUND_ENHANCE_MODES.find((m) => m.id === enhanceMode)?.label ?? "AI Enhanced"}
                      </span>
                    </div>

                    {/* Feature #6: Background Enhancement Style Modes */}
                    <div className="mt-4 flex flex-wrap items-center gap-1.5">
                      <span className="mr-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        Background Mood:
                      </span>
                      {BACKGROUND_ENHANCE_MODES.map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => handleSelectEnhanceMode(m.id)}
                          className={`rounded-full px-3 py-1 text-[11px] font-semibold transition ${
                            enhanceMode === m.id
                              ? "bg-amber-400 text-slate-950"
                              : "bg-white/10 text-slate-300 hover:bg-white/20"
                          }`}
                        >
                          {m.label}
                        </button>
                      ))}
                    </div>

                    {/* Feature #8: AI Style Transformation Pills */}
                    <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                      <span className="mr-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        Art Style:
                      </span>
                      {ART_TRANSFORM_STYLES.map((st) => (
                        <button
                          key={st.id}
                          type="button"
                          onClick={() => handleSelectArtTransform(st.id)}
                          className={`rounded-full px-2.5 py-1 text-[10px] font-semibold transition ${
                            artTransform === st.id
                              ? "bg-indigo-500 text-white"
                              : "bg-white/[0.07] text-slate-300 hover:bg-white/15"
                          }`}
                        >
                          {st.label}
                        </button>
                      ))}
                    </div>

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                      <div className="flex min-w-[200px] flex-1 items-center gap-3">
                        <span className="text-[11px] text-slate-400">Drag compare:</span>
                        <input
                          type="range"
                          min={0}
                          max={100}
                          value={compareSlider}
                          onChange={(e) => setCompareSlider(Number(e.target.value))}
                          className="flex-1 accent-amber-400"
                        />
                      </div>

                      {downloadsUnlocked && (enhancedPreviewUrl || enhanceReport?.dataUrl) && (
                        <button
                          type="button"
                          onClick={() => {
                            const a = document.createElement("a");
                            a.href = enhancedPreviewUrl || enhanceReport?.dataUrl || "";
                            a.download = `${enhanceMode}-${enhanceTarget.file_name || "photo.jpg"}`;
                            document.body.appendChild(a);
                            a.click();
                            a.remove();
                          }}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-emerald-400"
                        >
                          <Download className="h-3.5 w-3.5" /> Save Enhanced
                        </button>
                      )}
                    </div>

                    {enhanceReport?.appliedAdjustments?.length ? (
                      <p className="mt-2.5 text-[11px] text-emerald-300">
                        Applied: {enhanceReport.appliedAdjustments.join(" · ")}
                      </p>
                    ) : null}
                  </>
                )}
              </div>
            </motion.div>
          </div>,
          document.body
        )}

      {/* MODULE 03 (P2): 106-Template Editorial Scrapbook Collage Studio */}
      {collageOpen &&
        typeof document !== "undefined" &&
        createPortal(
          <div className="fixed inset-0 z-[215] flex items-center justify-center bg-black/88 p-3 backdrop-blur-md sm:p-5">
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.25, ease: EASE_LUXURY }}
              className="flex max-h-[92vh] w-full max-w-6xl flex-col overflow-hidden rounded-3xl border border-white/15 bg-[#0C0F18] text-white shadow-2xl"
            >
              <div className="flex shrink-0 items-center justify-between gap-3 border-b border-white/10 px-5 py-3.5 sm:px-6">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-emerald-300">
                    106 Event Collage Templates · AI Matched
                  </p>
                  <h3 className="text-base font-bold sm:text-lg">
                    Editorial Scrapbook Collage Studio
                  </h3>
                </div>
                <button
                  onClick={() => setCollageOpen(false)}
                  className="rounded-xl bg-white/10 p-2 text-slate-300 hover:bg-white/20"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="grid min-h-0 flex-1 gap-4 overflow-y-auto p-4 sm:p-6 lg:grid-cols-12">
                {/* Left: Live Poster Preview */}
                <div className="flex flex-col gap-3 lg:col-span-5">
                  <div className="flex aspect-[1080/1480] max-h-[540px] w-full items-center justify-center overflow-hidden rounded-2xl border border-white/10 bg-black/50 p-2">
                    {collageBusy ? (
                      <div className="flex flex-col items-center gap-2 text-slate-300">
                        <Loader2 className="h-7 w-7 animate-spin text-amber-300" />
                        <span className="text-xs">Rendering scrapbook poster...</span>
                      </div>
                    ) : collagePreviewUrl ? (
                      <img
                        src={collagePreviewUrl}
                        alt="Collage Preview"
                        className="h-full w-full rounded-xl object-contain"
                      />
                    ) : (
                      <p className="text-xs text-slate-400">No photos available.</p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] text-slate-400">
                      {downloadsUnlocked
                        ? "High-res 1080×1480 PNG ready."
                        : "Match your selfie to unlock PNG download."}
                    </span>
                    {downloadsUnlocked && collagePreviewUrl && (
                      <button
                        type="button"
                        onClick={() => {
                          const a = document.createElement("a");
                          a.href = collagePreviewUrl;
                          a.download = `${preview.event_name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${selectedCollageTplId || "collage"}.png`;
                          document.body.appendChild(a);
                          a.click();
                          a.remove();
                          setHasSavedAny(true);
                        }}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-emerald-400"
                      >
                        <Download className="h-3.5 w-3.5" /> Download PNG
                      </button>
                    )}
                  </div>
                </div>

                {/* Right: 106-Template AI Library Picker */}
                <div className="flex min-h-0 flex-col gap-3 lg:col-span-7">
                  {/* Category Filter Pills */}
                  <div className="no-scrollbar flex flex-nowrap gap-1.5 overflow-x-auto pb-1 sm:flex-wrap">
                    <button
                      type="button"
                      onClick={() => setCollageCatFilter("ai_matched")}
                      className={`shrink-0 whitespace-nowrap rounded-full px-3 py-1 text-[11px] font-bold transition ${
                        collageCatFilter === "ai_matched"
                          ? "bg-amber-400 text-slate-950"
                          : "bg-white/10 text-slate-300 hover:bg-white/20"
                      }`}
                    >
                      AI Matched
                    </button>
                    <button
                      type="button"
                      onClick={() => setCollageCatFilter("all")}
                      className={`shrink-0 whitespace-nowrap rounded-full px-3 py-1 text-[11px] font-bold transition ${
                        collageCatFilter === "all"
                          ? "bg-indigo-500 text-white"
                          : "bg-white/10 text-slate-300 hover:bg-white/20"
                      }`}
                    >
                      All {ALL_COLLAGE_TEMPLATES.length}
                    </button>
                    {COLLAGE_CATEGORIES.map((cat) => (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setCollageCatFilter(cat.id)}
                        className={`shrink-0 whitespace-nowrap rounded-full px-3 py-1 text-[11px] font-semibold transition ${
                          collageCatFilter === cat.id
                            ? "bg-emerald-500 text-slate-950"
                            : "bg-white/[0.07] text-slate-300 hover:bg-white/15"
                        }`}
                      >
                        {cat.label} ({cat.count})
                      </button>
                    ))}
                  </div>

                  {/* Scrollable Template Grid */}
                  <div className="grid max-h-[470px] grid-cols-2 gap-2.5 overflow-y-auto pr-1 sm:grid-cols-3">
                    {(() => {
                      const list =
                        collageCatFilter === "ai_matched"
                          ? getMatchedCollageTemplates(preview.event_name, preview.event_type)
                              .templates
                          : collageCatFilter === "all"
                          ? ALL_COLLAGE_TEMPLATES
                          : ALL_COLLAGE_TEMPLATES.filter((t) => t.category === collageCatFilter);
                      return list.map((tpl) => {
                        const active = selectedCollageTplId === tpl.id;
                        return (
                          <button
                            key={tpl.id}
                            type="button"
                            onClick={() => rebuildCollageFromTemplate(tpl)}
                            className={`group rounded-2xl border p-2.5 text-left transition ${
                              active
                                ? "border-amber-400 bg-amber-400/15 shadow-lg shadow-amber-500/15"
                                : "border-white/10 bg-white/[0.04] hover:border-white/25 hover:bg-white/[0.08]"
                            }`}
                          >
                            {/* Palette & Style Preview Bar */}
                            <div
                              className="relative flex h-16 items-center justify-center overflow-hidden rounded-xl border border-black/15 p-2"
                              style={{ backgroundColor: tpl.palette.bg }}
                            >
                              <div
                                className="h-9 w-7 -rotate-6 rounded-[2px] shadow"
                                style={{ backgroundColor: tpl.palette.frame }}
                              />
                              <div
                                className="mx-[-6px] z-10 h-10 w-8 rounded-[2px] shadow-md"
                                style={{
                                  backgroundColor: tpl.palette.paper,
                                  border: `1.5px solid ${tpl.palette.accent}`,
                                }}
                              />
                              <div
                                className="h-9 w-7 rotate-6 rounded-[2px] shadow"
                                style={{ backgroundColor: tpl.palette.frame }}
                              />
                              <span
                                className="absolute right-1.5 top-1 rounded-full px-1.5 py-0.5 text-[8px] font-bold uppercase"
                                style={{
                                  backgroundColor: tpl.palette.accent,
                                  color: tpl.palette.isDark ? "#0A0C12" : "#FFFFFF",
                                }}
                              >
                                {tpl.slots}P
                              </span>
                            </div>
                            <p className="mt-2 truncate text-[11px] font-bold text-white">
                              {tpl.name}
                            </p>
                            <p className="truncate text-[10px] text-slate-400">
                              {tpl.categoryLabel} · {tpl.engine.replace(/_/g, " ")}
                            </p>
                          </button>
                        );
                      });
                    })()}
                  </div>
                </div>
              </div>
            </motion.div>
          </div>,
          document.body
        )}

      {/* MODULE 03 (P3 #11): Cinematic Memory Video Studio Modal */}
      {videoOpen &&
        typeof document !== "undefined" &&
        createPortal(
          <div className="fixed inset-0 z-[220] flex items-center justify-center bg-black/85 p-4 backdrop-blur-md">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="w-full max-w-3xl overflow-hidden rounded-3xl border border-white/15 bg-[#0C0F18] text-white shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-indigo-300">
                    Module 03 · Cinematic Memory Video
                  </p>
                  <h3 className="text-base font-bold">{preview.event_name} — Highlight Reel</h3>
                </div>
                <button
                  onClick={() => {
                    if (videoBlobUrl) URL.revokeObjectURL(videoBlobUrl);
                    setVideoOpen(false);
                  }}
                  className="rounded-lg bg-white/10 p-2 text-slate-300 hover:bg-white/20"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="p-5 sm:p-6">
                <div className="relative aspect-[16/9] w-full overflow-hidden rounded-2xl border border-white/10 bg-black">
                  {videoBlobUrl ? (
                    <video src={videoBlobUrl} controls autoPlay className="h-full w-full object-contain" />
                  ) : (
                    (() => {
                      const srcList = beautyRankedItems.length > 0 ? beautyRankedItems : galleryItems;
                      const current = srcList[videoSlideIdx % Math.max(1, srcList.length)];
                      return current ? (
                        <>
                          <img
                            src={current.thumbnail_url}
                            alt=""
                            className="absolute inset-0 h-full w-full scale-110 object-cover opacity-35 blur-xl"
                          />
                          <motion.img
                            key={current.id}
                            src={current.thumbnail_url}
                            alt={current.file_name}
                            initial={{ opacity: 0, scale: 0.96 }}
                            animate={{ opacity: 1, scale: 1.03 }}
                            transition={{ duration: 2.2, ease: "easeOut" }}
                            className="relative h-full w-full object-contain p-5"
                          />
                          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 to-transparent p-4 text-center">
                            <p className="text-sm font-bold text-white">{preview.event_name}</p>
                            <p className="text-[11px] italic text-amber-300">
                              &ldquo;{generateSlideQuote(preview.event_name, "Special Events", videoSlideIdx, 2)}&rdquo;
                            </p>
                          </div>
                        </>
                      ) : null;
                    })()
                  )}
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                  <p className="text-[11px] text-slate-400">
                    {videoRecording
                      ? `Rendering cinematic WebM video... ${videoProgress}%`
                      : downloadsUnlocked
                      ? "Generate & download a smooth Ken Burns WebM memory reel."
                      : "Live preview — match your selfie to unlock video export."}
                  </p>
                  {downloadsUnlocked && (
                    <div className="flex items-center gap-2">
                      {!videoBlobUrl ? (
                        <Button
                          size="sm"
                          disabled={videoRecording}
                          onClick={handleGenerateMemoryVideo}
                          className="bg-indigo-500 text-white hover:bg-indigo-400"
                        >
                          {videoRecording ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Film className="h-3.5 w-3.5" />
                          )}
                          {videoRecording ? `Creating ${videoProgress}%` : "Generate Video"}
                        </Button>
                      ) : (
                        <a
                          href={videoBlobUrl}
                          download={`${preview.event_name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-memory-reel.webm`}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-emerald-400"
                        >
                          <Download className="h-3.5 w-3.5" /> Download Video (.webm)
                        </a>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          </div>,
          document.body
        )}

      {/* MODULE 03 (P3 #12): 84-Design AI-Matched Photo Frame Designer Modal */}
      {frameTarget &&
        typeof document !== "undefined" &&
        createPortal(
          <div className="fixed inset-0 z-[220] flex items-center justify-center bg-black/88 p-3 backdrop-blur-md sm:p-5">
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              className="flex max-h-[92vh] w-full max-w-6xl flex-col overflow-hidden rounded-3xl border border-white/15 bg-[#0C0F18] text-white shadow-2xl"
            >
              <div className="flex shrink-0 items-center justify-between border-b border-white/10 px-5 py-3.5 sm:px-6">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-amber-300">
                    84 Museum Frame Designs · AI Matched
                  </p>
                  <h3 className="text-base font-bold sm:text-lg">Wall-Art Print Frame Studio</h3>
                </div>
                <button
                  onClick={() => setFrameTarget(null)}
                  className="rounded-xl bg-white/10 p-2 text-slate-300 hover:bg-white/20"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="grid min-h-0 flex-1 gap-4 overflow-y-auto p-4 sm:p-6 lg:grid-cols-12">
                {/* Left: Live Framed Print Preview */}
                <div className="flex flex-col gap-3 lg:col-span-6">
                  <div className="flex max-h-[54vh] min-h-[280px] w-full items-center justify-center overflow-hidden rounded-2xl border border-white/10 bg-black/50 p-4">
                    {frameBusy ? (
                      <Loader2 className="h-7 w-7 animate-spin text-amber-300" />
                    ) : framePreviewUrl ? (
                      <img src={framePreviewUrl} alt="Framed print preview" className="max-h-[48vh] w-auto object-contain shadow-2xl" />
                    ) : null}
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="flex items-center gap-2 text-[11px] text-slate-300">
                      Mat Width: {frameMatWidth}px
                      <input
                        type="range"
                        min={36}
                        max={130}
                        step={8}
                        value={frameMatWidth}
                        onChange={(e) => {
                          const v = Number(e.target.value);
                          setFrameMatWidth(v);
                          rebuildFramePreview(frameTarget, frameStyle, v);
                        }}
                        className="w-24 accent-amber-400"
                      />
                    </label>
                  </div>
                </div>

                {/* Right: 84-Design AI Library Picker */}
                <div className="flex min-h-0 flex-col gap-3 lg:col-span-6">
                  <div className="no-scrollbar flex flex-nowrap gap-1.5 overflow-x-auto pb-1 sm:flex-wrap">
                    <button
                      type="button"
                      onClick={() => setFrameCatFilter("ai_matched")}
                      className={`shrink-0 whitespace-nowrap rounded-full px-3 py-1 text-[11px] font-bold transition ${
                        frameCatFilter === "ai_matched"
                          ? "bg-amber-400 text-slate-950"
                          : "bg-white/10 text-slate-300 hover:bg-white/20"
                      }`}
                    >
                      AI Matched
                    </button>
                    <button
                      type="button"
                      onClick={() => setFrameCatFilter("all")}
                      className={`shrink-0 whitespace-nowrap rounded-full px-3 py-1 text-[11px] font-bold transition ${
                        frameCatFilter === "all"
                          ? "bg-indigo-500 text-white"
                          : "bg-white/10 text-slate-300 hover:bg-white/20"
                      }`}
                    >
                      All {ALL_FRAME_DESIGNS.length}
                    </button>
                    {FRAME_CATEGORIES.map((cat) => (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setFrameCatFilter(cat.id)}
                        className={`shrink-0 whitespace-nowrap rounded-full px-3 py-1 text-[11px] font-semibold transition ${
                          frameCatFilter === cat.id
                            ? "bg-emerald-500 text-slate-950"
                            : "bg-white/[0.07] text-slate-300 hover:bg-white/15"
                        }`}
                      >
                        {cat.label} ({cat.count})
                      </button>
                    ))}
                  </div>

                  <div className="grid max-h-[380px] grid-cols-2 gap-2 overflow-y-auto pr-1 sm:grid-cols-3">
                    {(() => {
                      const list =
                        frameCatFilter === "ai_matched"
                          ? matchBestFramesForEventAndPhotos({
                              eventName: preview.event_name,
                              eventType: preview.event_type,
                              limit: 12,
                            }).frames
                          : frameCatFilter === "all"
                          ? ALL_FRAME_DESIGNS
                          : ALL_FRAME_DESIGNS.filter((f) => f.category === frameCatFilter);
                      return list.map((f) => {
                        const active = frameStyle === f.id;
                        return (
                          <button
                            key={f.id}
                            type="button"
                            onClick={() => {
                              setFrameStyle(f.id);
                              rebuildFramePreview(frameTarget, f.id, frameMatWidth);
                            }}
                            className={`rounded-2xl border p-2 text-left transition ${
                              active
                                ? "border-amber-400 bg-amber-400/15 shadow-lg shadow-amber-500/15"
                                : "border-white/10 bg-white/[0.04] hover:border-white/25 hover:bg-white/[0.08]"
                            }`}
                          >
                            <div
                              className="flex h-12 items-center justify-center rounded-xl p-1.5"
                              style={{
                                backgroundColor: f.outerColor,
                                border: `2px solid ${f.innerBorder}`,
                              }}
                            >
                              <div
                                className="h-full w-full rounded-[4px]"
                                style={{
                                  backgroundColor: f.matColor,
                                  border: `1.5px solid ${f.accent}`,
                                }}
                              />
                            </div>
                            <p className="mt-1.5 truncate text-[10px] font-bold text-white">
                              {f.label}
                            </p>
                            <p className="truncate text-[9px] text-slate-400">
                              {f.categoryLabel}{f.filigree ? " · Filigree" : ""}
                            </p>
                          </button>
                        );
                      });
                    })()}
                  </div>
                </div>
              </div>

              <div className="px-5 pb-4 sm:px-6">
                {/* Select ANY photo to frame */}
                {galleryItems.length > 1 && (
                  <div className="mt-1">
                    <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                      Choose photo to frame ({galleryItems.length} available):
                    </p>
                    <div className="flex gap-2 overflow-x-auto pb-1">
                      {(beautyRankedItems.length > 0 ? beautyRankedItems : galleryItems).map((it) => {
                        const selected = frameTarget.media_asset_id === it.media_asset_id;
                        return (
                          <button
                            key={`fr-pick-${it.id}`}
                            type="button"
                            onClick={() => {
                              setFrameTarget(it);
                              rebuildFramePreview(it, frameStyle, frameMatWidth);
                            }}
                            className={`h-14 w-14 shrink-0 overflow-hidden rounded-lg border-2 transition ${
                              selected
                                ? "border-amber-400 ring-2 ring-amber-400/40"
                                : "border-white/15 opacity-65 hover:opacity-100"
                            }`}
                          >
                            <img
                              src={it.thumbnail_url}
                              alt={it.file_name}
                              className="h-full w-full object-cover object-top"
                            />
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                  <p className="text-[11px] text-slate-400">
                    {downloadsUnlocked
                      ? "Ready to download as print-ready PNG frame."
                      : "Preview only — match your selfie to unlock framed PNG download."}
                  </p>
                  {downloadsUnlocked && framePreviewUrl && (
                    <button
                      type="button"
                      onClick={() => {
                        const a = document.createElement("a");
                        a.href = framePreviewUrl;
                        a.download = `framed-${frameTarget.file_name || "photo"}.png`;
                        document.body.appendChild(a);
                        a.click();
                        a.remove();
                      }}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-emerald-400"
                    >
                      <Download className="h-3.5 w-3.5" /> Download Framed PNG
                    </button>
                  )}
                </div>
              </div>
            </motion.div>
          </div>,
          document.body
        )}

      {/* MODULE 04 (P3 #18): Floating AI Photo Assistant */}
      {view === "gallery" &&
        typeof document !== "undefined" &&
        createPortal(
          <div className="fixed bottom-5 right-5 z-[180] flex flex-col items-end gap-2">
            <AnimatePresence>
              {assistantOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 12, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 10, scale: 0.96 }}
                  className="w-80 overflow-hidden rounded-2xl border border-white/15 bg-[#0C0F18]/95 text-white shadow-2xl backdrop-blur-2xl"
                >
                  <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
                    <div className="flex items-center gap-2">
                      <Sparkles className="h-4 w-4 text-amber-300" />
                      <span className="text-xs font-bold">AI Photo Assistant</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setAssistantOpen(false)}
                      className="text-slate-400 hover:text-white"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                  <div className="max-h-56 space-y-2 overflow-y-auto p-3 text-[11px]">
                    {assistantMessages.map((msg, idx) => (
                      <div
                        key={idx}
                        className={`rounded-xl px-3 py-2 ${
                          msg.role === "ai"
                            ? "bg-white/[0.08] text-slate-100"
                            : "ml-6 bg-amber-400/90 font-semibold text-slate-950"
                        }`}
                      >
                        {msg.text}
                      </div>
                    ))}
                  </div>
                  <div className="flex flex-wrap gap-1 border-t border-white/10 px-3 py-2">
                    {["family photos", "timeline", "collage", "memory video", "frame"].map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => handleAssistantCommand(c)}
                        className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] text-slate-200 hover:bg-amber-400 hover:text-slate-950"
                      >
                        {c}
                      </button>
                    ))}
                  </div>
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      handleAssistantCommand();
                    }}
                    className="flex gap-1.5 border-t border-white/10 p-2.5"
                  >
                    <input
                      value={assistantInput}
                      onChange={(e) => setAssistantInput(e.target.value)}
                      placeholder="Ask AI..."
                      className="flex-1 rounded-lg border border-white/15 bg-white/[0.06] px-2.5 py-1.5 text-xs text-white placeholder-slate-400 focus:border-amber-400 focus:outline-none"
                    />
                    <button
                      type="submit"
                      className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-400 text-slate-950 hover:bg-amber-300"
                    >
                      <Send className="h-3.5 w-3.5" />
                    </button>
                  </form>
                </motion.div>
              )}
            </AnimatePresence>

            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.96 }}
              type="button"
              onClick={() => setAssistantOpen((o) => !o)}
              className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-amber-400 to-indigo-500 px-3 py-2 text-[11px] font-bold text-slate-950 shadow-xl shadow-indigo-500/35 ring-1 ring-white/20 sm:gap-2 sm:px-4 sm:py-2.5 sm:text-xs"
            >
              <MessageSquare className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              <span className="sm:inline">Ask AI</span>
            </motion.button>
          </div>,
          document.body
        )}

      {/* MODULE 03: Live Instant 3D Folding Album Modal for Guest */}
      {guestAlbum &&
        typeof document !== "undefined" &&
        createPortal(
          <div className="fixed inset-0 z-[200] flex flex-col bg-[#07090F]/96 p-4 backdrop-blur-xl sm:p-6">
            <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-3 pb-4 text-white">
              <div>
                <h3 className="text-base font-bold sm:text-lg">{guestAlbum.title}</h3>
                <p className="text-xs text-slate-300">
                  {guestAlbumScope === "matched"
                    ? "Personalised from your matched photos"
                    : "Built from all event photos"}{" "}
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
                          guestAlbumScope === "matched" ? matchedGalleryItems : galleryItems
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
                        await exportAlbumToPdf(guestAlbum, pdfMedia, preview.studio_name, false);
                      } finally {
                        setExportingGuestPdf(false);
                      }
                    }}
                    className="bg-amber-400 text-slate-950 hover:bg-amber-300"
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
