"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Download,
  History,
  Layers,
  LayoutGrid,
  Plus,
  Save,
  Search,
  Sparkles,
  Trash2,
  Wand2,
  X,
} from "lucide-react";
import { Button, Card, Input } from "@/components/ui/primitives";
import { useAuth } from "@/lib/auth/AuthContext";
import { getRepositories } from "@/lib/repositories";
import {
  ALBUM_SIZE_SPECS,
  MOSAIC_BLUEPRINTS,
  PRO_ART_STYLES,
  applyArtStyleToAlbum,
  applyEventQuotesToAlbum,
  applyNaturalLanguageCommand,
  classifyEventCategory,
  exportAlbumToPdf,
  generateAlbumDraft,
  getDefaultArtStyleForCategory,
  getMosaicBlueprint,
  previewAlbumPlan,
  resolveTemplateSpec,
  switchAlbumTemplate,
  validateAlbumQuality,
  type AlbumPacingMode,
  type AlbumTemplateSpec,
} from "@/lib/album/engine";
import {
  analyzeSelectedPhotosMood,
  matchBestStylesForPhotos,
  type PhotoMoodAnalysis,
} from "@/lib/album/photo-ai";
import {
  FlipBookAlbumViewer,
  SpreadSurface,
} from "@/components/FlipBookAlbumViewer";
import type {
  AIResult,
  AlbumArtStyle,
  AlbumProject,
  AlbumSize,
  AlbumStatus,
  AlbumTemplateId,
  EventRecord,
  MediaAsset,
} from "@/lib/domain/types";
import { formatDateTime, generateId, nowIso } from "@/lib/utils";

const BASE_LAYOUT_PROMPTS = [
  "8 photo panorama",
  "arch layout",
  "cameo portrait",
  "full bleed",
  "shuffle layout",
  "toggle ribbon",
];

const THEME_PROMPTS_BY_CATEGORY: Record<string, string[]> = {
  "Sports & Action": ["stadium floodlight", "trophy gold", "match blaze"],
  Wedding: ["royal maroon", "south silk", "haldi marigold", "sangeet dark"],
  Engagement: ["paris minimal", "royal maroon", "sunset"],
  "Baby Shower": ["baby blue", "baby pink"],
  Birthday: ["confetti pop", "dark night"],
  Anniversary: ["silver 25", "golden 50"],
  Graduation: ["scholar navy"],
  "Special Events": ["royal maroon", "minimal white"],
};

/** Renders a crisp miniature Karizma 12×6 panoramic mosaic grid (for template cards & blueprint pickers). */
function MiniMosaicPreview({
  slots,
  bgHex,
  gutterHex,
  accentHex,
  borderHex,
  sampleUrls,
  className = "",
}: {
  slots: { col: number; colSpan: number; row: number; rowSpan: number; archTop?: boolean; circle?: boolean }[];
  bgHex: string;
  gutterHex: string;
  accentHex: string;
  borderHex: string;
  sampleUrls?: string[];
  className?: string;
}) {
  return (
    <div
      className={`relative overflow-hidden rounded-md p-[3px] ${className}`}
      style={{
        backgroundColor: bgHex,
        border: `1px solid ${borderHex}`,
      }}
    >
      <div
        className="grid h-full w-full"
        style={{
          backgroundColor: gutterHex,
          gridTemplateColumns: "repeat(12, minmax(0, 1fr))",
          gridTemplateRows: "repeat(6, minmax(0, 1fr))",
          gap: "1.5px",
          padding: "1.5px",
        }}
      >
        {slots.map((slot, i) => {
          const url = sampleUrls?.[i % Math.max(1, sampleUrls.length)];
          return (
            <div
              key={i}
              className={`overflow-hidden ${
                slot.circle ? "rounded-full" : slot.archTop ? "rounded-t-full" : ""
              }`}
              style={{
                gridColumn: `${slot.col} / span ${slot.colSpan}`,
                gridRow: `${slot.row} / span ${slot.rowSpan}`,
                backgroundColor: `${accentHex}${i % 2 === 0 ? "55" : "30"}`,
              }}
            >
              {url && (
                <img
                  src={url}
                  alt=""
                  draggable={false}
                  className="h-full w-full object-cover object-top"
                />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function AlbumDesignerTab({
  event,
  media,
}: {
  event: EventRecord;
  media: MediaAsset[];
}) {
  const { activeStudio, profile } = useAuth();
  const [aiResults, setAiResults] = useState<AIResult[]>([]);
  const [album, setAlbum] = useState<AlbumProject | null>(null);
  const [loading, setLoading] = useState(true);

  const [selectedTemplate, setSelectedTemplate] =
    useState<AlbumTemplateId>("wed_royal_maroon");
  const [selectedSize, setSelectedSize] = useState<AlbumSize>("12x36");

  // AI-matched template browser (strictly shows ONLY templates matching this event)
  const [templateSearch, setTemplateSearch] = useState("");
  const [showTemplateBrowser, setShowTemplateBrowser] = useState(true);

  // User-selected photos & AI pacing mode (decides optimal slides 1..30)
  const [selectedPhotoIds, setSelectedPhotoIds] = useState<Set<string>>(() => new Set());
  const [photoSelectionInitialized, setPhotoSelectionInitialized] = useState(false);
  const [showPhotoPicker, setShowPhotoPicker] = useState(true);
  const [pacingMode, setPacingMode] = useState<AlbumPacingMode>("auto");

  // Viewer mode: 3D physical folding album OR flat slide editor
  const [viewMode, setViewMode] = useState<"flipbook" | "editor">("flipbook");
  /** 0 = Front Cover, 1..N = Slides, N+1 = Back Cover */
  const [bookViewIndex, setBookViewIndex] = useState(0);
  const activeSpreadIdx = useMemo(() => {
    if (!album) return 0;
    return Math.max(0, Math.min(album.spreads.length - 1, bookViewIndex - 1));
  }, [album, bookViewIndex]);

  const [showBleedGuides, setShowBleedGuides] = useState(false);
  const [showStyleCompare, setShowStyleCompare] = useState(false);
  const [styleApplyScope, setStyleApplyScope] = useState<"all" | "active">("all");
  const [quoteCycleOffset, setQuoteCycleOffset] = useState(0);
  const [photoMood, setPhotoMood] = useState<PhotoMoodAnalysis | null>(null);
  const [nlPrompt, setNlPrompt] = useState("");
  const [saving, setSaving] = useState(false);
  const [exportProgress, setExportProgress] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const mediaById = useMemo(() => {
    const map = new Map<string, MediaAsset>();
    for (const m of media) map.set(m.id, m);
    return map;
  }, [media]);

  const aiById = useMemo(
    () => new Map(aiResults.map((r) => [r.media_asset_id, r])),
    [aiResults]
  );

  // Pre-select all non-excluded event photos once loaded
  useEffect(() => {
    if (photoSelectionInitialized || media.length === 0) return;
    const defaults = media
      .filter((m) => aiById.get(m.id)?.review_status !== "excluded")
      .map((m) => m.id);
    setSelectedPhotoIds(new Set(defaults.length > 0 ? defaults : media.map((m) => m.id)));
    setPhotoSelectionInitialized(true);
  }, [media, aiById, photoSelectionInitialized]);

  const selectedMedia = useMemo(
    () => media.filter((m) => selectedPhotoIds.has(m.id)),
    [media, selectedPhotoIds]
  );

  const planPreview = useMemo(
    () => previewAlbumPlan(selectedMedia.length, pacingMode),
    [selectedMedia.length, pacingMode]
  );

  // Real pixel-level AI analysis whenever user changes selected photos!
  useEffect(() => {
    let active = true;
    const targetPhotos = selectedMedia.length > 0 ? selectedMedia : media;
    if (targetPhotos.length === 0) return;
    analyzeSelectedPhotosMood(targetPhotos).then((analysis) => {
      if (active) setPhotoMood(analysis);
    });
    return () => {
      active = false;
    };
  }, [selectedMedia, media]);

  const sampleThumbUrls = useMemo(
    () =>
      (selectedMedia.length > 0 ? selectedMedia : media)
        .slice(0, 8)
        .map((m) => m.thumbnail_url || m.download_url)
        .filter((u): u is string => Boolean(u)),
    [selectedMedia, media]
  );

  const togglePhotoSelection = (id: string) => {
    setSelectedPhotoIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const selectAllPhotos = () => {
    setSelectedPhotoIds(new Set(media.map((m) => m.id)));
  };

  const selectBestAiPicks = () => {
    const best = media.filter((m) => {
      const ai = aiById.get(m.id);
      if (!ai) return true;
      return ai.review_status !== "excluded" && !ai.quality_flags.includes("blur") && ai.quality_score >= 55;
    });
    setSelectedPhotoIds(new Set((best.length > 0 ? best : media).map((m) => m.id)));
    setNotice(
      `AI picked ${best.length > 0 ? best.length : media.length} sharpest, non-excluded photo(s) for this album.`
    );
  };

  const clearPhotoSelection = () => {
    setSelectedPhotoIds(new Set());
  };

  const aiMatch = useMemo(
    () => classifyEventCategory(event, media.length, aiResults),
    [event, media.length, aiResults]
  );

  const filteredTemplates = useMemo(() => {
    const q = templateSearch.trim().toLowerCase();
    return aiMatch.templates.filter(({ template: t }) => {
      if (
        q &&
        !t.name.toLowerCase().includes(q) &&
        !t.tagline.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [aiMatch, templateSearch]);

  const savedAlbumMismatchesCategory = useMemo(() => {
    if (!album) return false;
    const savedTpl = resolveTemplateSpec(album.template_id);
    return savedTpl.category !== aiMatch.category;
  }, [album, aiMatch.category]);

  const loadData = useCallback(async () => {
    if (!activeStudio) return;
    setLoading(true);
    try {
      const repos = getRepositories();
      const [aiList, albums] = await Promise.all([
        repos.aiResults.listByEvent(activeStudio.id, event.id).catch(() => []),
        repos.albums.listByEvent(activeStudio.id, event.id).catch(() => []),
      ]);
      setAiResults(aiList);
      const match = classifyEventCategory(event, media.length, aiList);
      const bestTplId = match.templates[0]?.template.id ?? "wed_royal_maroon";

      if (albums[0]) {
        const savedTpl = resolveTemplateSpec(albums[0].template_id);
        setAlbum(albums[0]);
        setSelectedSize(albums[0].album_size);
        if (savedTpl.category !== match.category) {
          setSelectedTemplate(bestTplId);
          setShowTemplateBrowser(true);
        } else {
          setSelectedTemplate(albums[0].template_id);
          setShowTemplateBrowser(false);
        }
        setBookViewIndex(0);
      } else {
        setSelectedTemplate(bestTplId);
        setShowTemplateBrowser(true);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load album designer.");
    } finally {
      setLoading(false);
    }
  }, [activeStudio, event, media.length]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const issues = useMemo(
    () => (album ? validateAlbumQuality(album, media, aiResults) : []),
    [album, media, aiResults]
  );

  const handleGenerateDraft = async (overrideTemplateId?: string) => {
    if (!activeStudio || !profile || selectedMedia.length === 0) {
      setError("Please select at least 1 photo to build your album.");
      return;
    }
    const candidateTpl = overrideTemplateId ?? selectedTemplate;
    const candidateSpec = resolveTemplateSpec(candidateTpl);
    // Ensure generated album strictly uses an AI-matched template for this event
    const tplId =
      candidateSpec.category === aiMatch.category
        ? candidateTpl
        : aiMatch.templates[0]?.template.id ?? candidateTpl;
    setError(null);
    setNotice(null);
    setSaving(true);
    try {
      const draft = generateAlbumDraft({
        studioId: activeStudio.id,
        event,
        media: selectedMedia,
        aiResults,
        templateId: tplId,
        albumSize: selectedSize,
        pacingMode,
        createdByUserId: profile.id,
      });
      const repos = getRepositories();
      await repos.albums.save(draft);
      await repos.auditLogs
        .log({
          studio_id: activeStudio.id,
          event_id: event.id,
          actor_user_id: profile.id,
          actor_name: profile.display_name,
          action: "album.created",
          target_type: "album",
          target_id: draft.id,
          metadata: {
            template: draft.template_id,
            size: draft.album_size,
            spreads: draft.spreads.length,
          },
        })
        .catch(() => {});
      const tplSpec = resolveTemplateSpec(draft.template_id);
      setAlbum(draft);
      setSelectedTemplate(tplSpec.id);
      setBookViewIndex(0); // Start on closed hardcover front cover so user can open it!
      setShowTemplateBrowser(false);
      setShowPhotoPicker(false);
      setViewMode("flipbook");
      setNotice(
        `AI created "${tplSpec.name}" (${tplSpec.category}) with ${draft.spreads.length} optimal slide${draft.spreads.length === 1 ? "" : "s"} from your ${selectedMedia.length} selected photo${selectedMedia.length === 1 ? "" : "s"}! Click "Open Cover" to fold it open.`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not generate album draft.");
    } finally {
      setSaving(false);
    }
  };

  const handlePickTemplate = (tpl: AlbumTemplateSpec) => {
    setSelectedTemplate(tpl.id);
    if (album) {
      const updated = switchAlbumTemplate(album, tpl.id, media);
      setAlbum(updated);
      setNotice(
        `Applied "${tpl.name}" (${tpl.category}) across all ${updated.spreads.length} panoramic slides. Click Save Version to persist.`
      );
    }
  };

  const handleSaveVersion = async (bumpVersion = true) => {
    if (!album || !activeStudio || !profile) return;
    setError(null);
    setNotice(null);
    setSaving(true);
    try {
      const now = nowIso();
      const tpl = resolveTemplateSpec(album.template_id);
      const nextVersion = bumpVersion ? album.version + 1 : album.version;
      const updated: AlbumProject = {
        ...album,
        version: nextVersion,
        version_history: bumpVersion
          ? [
              {
                version: nextVersion,
                label: `${tpl.name} · ${album.spreads.length} slides`,
                template_id: tpl.id,
                spread_count: album.spreads.length,
                saved_at: now,
              },
              ...album.version_history,
            ].slice(0, 30)
          : album.version_history,
        updated_at: now,
      };
      const repos = getRepositories();
      await repos.albums.save(updated);
      await repos.auditLogs
        .log({
          studio_id: activeStudio.id,
          event_id: event.id,
          actor_user_id: profile.id,
          actor_name: profile.display_name,
          action: "album.updated",
          target_type: "album",
          target_id: updated.id,
          metadata: { version: updated.version, status: updated.status },
        })
        .catch(() => {});
      setAlbum(updated);
      setNotice(
        bumpVersion
          ? `Saved album version v${updated.version} (${updated.spreads.length} slides) to cloud.`
          : "Album changes saved."
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save album.");
    } finally {
      setSaving(false);
    }
  };

  const handleRunPrompt = (promptText?: string) => {
    if (!album) return;
    const text = (promptText ?? nlPrompt).trim();
    if (!text) return;
    const { album: next, summary } = applyNaturalLanguageCommand(
      album,
      activeSpreadIdx,
      text
    );
    setAlbum(next);
    setSelectedTemplate(next.template_id);
    setNotice(summary);
    setNlPrompt("");
  };

  const handleExportPdf = async () => {
    if (!album || !activeStudio || !profile) return;
    setError(null);
    setExportProgress("Preparing images...");
    try {
      await exportAlbumToPdf(
        album,
        media,
        activeStudio.name,
        showBleedGuides,
        (cur, total) => setExportProgress(`Rendering slide ${cur}/${total}...`)
      );
      await getRepositories()
        .auditLogs.log({
          studio_id: activeStudio.id,
          event_id: event.id,
          actor_user_id: profile.id,
          actor_name: profile.display_name,
          action: "album.exported",
          target_type: "album",
          target_id: album.id,
          metadata: { version: album.version, size: album.album_size },
        })
        .catch(() => {});
      setNotice(
        `Exported print-ready PDF (${album.spreads.length} panoramic spreads + covers, ${ALBUM_SIZE_SPECS[album.album_size]?.label ?? album.album_size})!`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "PDF export failed.");
    } finally {
      setExportProgress(null);
    }
  };

  const updateSpread = (
    idx: number,
    patch: Partial<AlbumProject["spreads"][number]>
  ) => {
    if (!album) return;
    const spreads = album.spreads.map((s, i) => (i === idx ? { ...s, ...patch } : s));
    setAlbum({ ...album, spreads });
  };

  const handleSwapSlot = (
    spreadIndex: number,
    slotIndex: number,
    newAssetId: string
  ) => {
    if (!album) return;
    const sp = album.spreads[spreadIndex];
    if (!sp) return;
    const nextIds = [...sp.media_asset_ids];
    while (nextIds.length <= slotIndex) {
      nextIds.push(newAssetId);
    }
    nextIds[slotIndex] = newAssetId;
    updateSpread(spreadIndex, { media_asset_ids: nextIds });
    setNotice(`Updated photo in Slide ${spreadIndex + 1}, Slot ${slotIndex + 1}.`);
  };

  const moveSpread = (from: number, to: number) => {
    if (!album || to < 0 || to >= album.spreads.length) return;
    const next = [...album.spreads];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    next.forEach((s, i) => (s.order = i));
    setAlbum({ ...album, spreads: next });
    setBookViewIndex(to + 1);
  };

  const addSpread = () => {
    if (!album || album.spreads.length >= 60) return;
    const bp = MOSAIC_BLUEPRINTS[album.spreads.length % MOSAIC_BLUEPRINTS.length];
    const ids = bp.slots.map(
      (_, i) => media[(album.spreads.length + i) % Math.max(1, media.length)]?.id
    ).filter((x): x is string => Boolean(x));
    const next = [
      ...album.spreads,
      {
        id: generateId(),
        order: album.spreads.length,
        title: `Extra Slide ${album.spreads.length + 1}`,
        layout: "mosaic" as const,
        mosaic_id: bp.id,
        media_asset_ids: ids,
      },
    ];
    setAlbum({ ...album, spreads: next });
    setBookViewIndex(next.length);
    setNotice(`Added Slide ${next.length} (${bp.name}).`);
  };

  const removeSpread = (idx: number) => {
    if (!album || album.spreads.length <= 1) return;
    const next = album.spreads.filter((_, i) => i !== idx);
    next.forEach((s, i) => (s.order = i));
    setAlbum({ ...album, spreads: next });
    setBookViewIndex(Math.max(1, Math.min(idx + 1, next.length)));
  };

  // AI ranks all 28 Pro backgrounds against the ACTUAL pixels of user's selected photos
  // and returns ONLY the TOP 6 best-matching styles (hiding the other 22!).
  // Kept strictly above early returns to satisfy React Rules of Hooks.
  const aiMatchedStyles = useMemo(() => {
    const mood: PhotoMoodAnalysis = photoMood ?? {
      sampledCount: 0,
      avgBrightness: 50,
      brightnessBucket: "balanced",
      brightnessLabel: "Analyzing...",
      warmthScore: 0,
      warmthBucket: "neutral",
      warmthLabel: "Neutral",
      saturationScore: 40,
      vibrancyBucket: "classic",
      vibrancyLabel: "Classic",
      bokehGlintRatio: 0,
      hasNightLights: false,
      dominantPalette: ["#2C221E", "#D4AF6A", "#F6F2EB", "#0E4C4A"],
      summary: "Analyzing your selected photos...",
    };
    return matchBestStylesForPhotos(mood, aiMatch.category, 6);
  }, [photoMood, aiMatch.category]);

  if (loading) {
    return (
      <Card className="mt-6 p-10 text-center text-sm text-slate-500">
        Asking AI for templates suitable for &ldquo;{event.name}&rdquo;...
      </Card>
    );
  }

  const activeTemplate = resolveTemplateSpec(
    album?.template_id ?? selectedTemplate
  );
  const activeSpread = album?.spreads[activeSpreadIdx];
  const coverAsset = album?.cover_media_asset_id
    ? mediaById.get(album.cover_media_asset_id)
    : media[0];

  return (
    <div className="mt-6 space-y-6">
      {error && (
        <div className="rounded-lg bg-rose-50 p-3 text-xs text-rose-700 ring-1 ring-rose-200 break-words [overflow-wrap:anywhere]">
          {error}
        </div>
      )}
      {notice && (
        <div className="rounded-lg bg-emerald-50 p-3 text-xs text-emerald-700 ring-1 ring-emerald-200">
          {notice}
        </div>
      )}

      {/* AI Event-Specific Template Browser (strictly matched templates only) */}
      <Card className="overflow-hidden border-slate-800 bg-gradient-to-br from-slate-950 via-[#151324] to-slate-900 p-6 text-white shadow-xl">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300 ring-1 ring-emerald-400/30">
              <Sparkles className="h-3 w-3" /> AI Matched: {aiMatch.detectedLabel} · {aiMatch.confidence}% · {aiMatch.templates.length} Templates
            </span>
            <h2 className="mt-2 text-lg font-bold">
              {album ? album.title : `${aiMatch.detectedLabel} Album Templates`}
            </h2>
            <p className="mt-1 text-xs text-slate-300">
              {aiMatch.reason} Other occasion templates are automatically hidden.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={selectedSize}
              onChange={(e) => {
                const sz = e.target.value as AlbumSize;
                setSelectedSize(sz);
                if (album) setAlbum({ ...album, album_size: sz });
              }}
              className="rounded-lg border border-white/20 bg-white/10 px-3 py-2 text-xs font-medium text-white focus:outline-none"
            >
              {Object.entries(ALBUM_SIZE_SPECS).map(([id, spec]) => (
                <option key={id} value={id} className="bg-slate-900 text-white">
                  {spec.label}
                </option>
              ))}
            </select>

            <select
              value={pacingMode}
              onChange={(e) => setPacingMode(e.target.value as AlbumPacingMode)}
              aria-label="Album slide pacing mode"
              className="rounded-lg border border-white/20 bg-white/10 px-3 py-2 text-xs font-medium text-white focus:outline-none"
            >
              <option value="auto" className="bg-slate-900 text-white">
                AI Auto ({planPreview.slideCount} {planPreview.slideCount === 1 ? "slide" : "slides"} · 0 repeats)
              </option>
              <option value="compact" className="bg-slate-900 text-white">
                Compact (denser spreads)
              </option>
              <option value="full_30" className="bg-slate-900 text-white">
                Full 30 Slides (repeats if needed)
              </option>
            </select>

            <Button
              size="sm"
              disabled={saving || selectedMedia.length === 0}
              onClick={() => handleGenerateDraft()}
              className="bg-gradient-to-r from-amber-500 to-indigo-500 text-white hover:opacity-95"
            >
              <Wand2 className="h-3.5 w-3.5" />
              {saving
                ? `Building ${planPreview.slideCount} slides...`
                : album
                ? `Rebuild ${planPreview.slideCount}-Slide Album`
                : `Build ${planPreview.slideCount}-Slide Album`}
            </Button>

            <button
              type="button"
              onClick={() => setShowPhotoPicker((v) => !v)}
              className="inline-flex items-center gap-1 rounded-lg border border-white/20 bg-white/10 px-3 py-2 text-xs font-semibold text-white hover:bg-white/20"
            >
              Photos ({selectedMedia.length}/{media.length})
              {showPhotoPicker ? (
                <ChevronUp className="h-3.5 w-3.5" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" />
              )}
            </button>

            {album && (
              <button
                type="button"
                onClick={() => setShowTemplateBrowser((v) => !v)}
                className="inline-flex items-center gap-1 rounded-lg border border-white/20 bg-white/10 px-3 py-2 text-xs font-semibold text-white hover:bg-white/20"
              >
                {showTemplateBrowser ? (
                  <>
                    Hide Templates <ChevronUp className="h-3.5 w-3.5" />
                  </>
                ) : (
                  <>
                    {aiMatch.templates.length} Matched Templates <ChevronDown className="h-3.5 w-3.5" />
                  </>
                )}
              </button>
            )}
          </div>
        </div>

        {/* Live AI Photo-to-Slide Plan Bar */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-indigo-400/25 bg-indigo-500/10 px-4 py-2 text-xs text-indigo-100">
          <div className="flex items-center gap-2">
            <Sparkles className="h-3.5 w-3.5 shrink-0 text-amber-300" />
            <span>{planPreview.summary}</span>
          </div>
          <span className="text-[11px] font-semibold text-emerald-300">
            {selectedMedia.length} of {media.length} selected
          </span>
        </div>

        {/* Interactive Album Photo Selector (user chooses photos -> AI plans slides!) */}
        {showPhotoPicker && media.length > 0 && (
          <div className="mt-4 space-y-3 border-t border-white/10 pt-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-semibold text-slate-200">
                1. Select photos to include in this album (AI matches slot shapes &amp; optimal slide count up to 30):
              </p>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={selectBestAiPicks}
                  className="rounded-full bg-emerald-500/20 px-2.5 py-1 text-[10px] font-semibold text-emerald-300 ring-1 ring-emerald-400/30 hover:bg-emerald-500/30"
                >
                  Best AI Picks
                </button>
                <button
                  type="button"
                  onClick={selectAllPhotos}
                  className="rounded-full bg-white/10 px-2.5 py-1 text-[10px] font-semibold text-slate-200 hover:bg-white/20"
                >
                  Select All ({media.length})
                </button>
                <button
                  type="button"
                  onClick={clearPhotoSelection}
                  className="rounded-full bg-white/10 px-2.5 py-1 text-[10px] font-semibold text-slate-300 hover:bg-white/20"
                >
                  Clear
                </button>
              </div>
            </div>

            <div className="grid max-h-[210px] grid-cols-4 gap-2 overflow-y-auto pr-1 sm:grid-cols-6 md:grid-cols-8">
              {media.map((asset) => {
                const checked = selectedPhotoIds.has(asset.id);
                const ai = aiById.get(asset.id);
                const src = asset.thumbnail_url || asset.download_url;
                const isPortrait =
                  ai && ai.resolution_height > ai.resolution_width;
                const isWide =
                  ai && ai.resolution_width > ai.resolution_height;

                return (
                  <button
                    key={asset.id}
                    type="button"
                    onClick={() => togglePhotoSelection(asset.id)}
                    title={asset.file_name}
                    className={`group relative aspect-square overflow-hidden rounded-lg border-2 transition ${
                      checked
                        ? "border-amber-400 ring-2 ring-amber-400/40"
                        : "border-white/10 opacity-45 hover:opacity-85"
                    }`}
                  >
                    {src && (
                      <img
                        src={src}
                        alt={asset.file_name}
                        draggable={false}
                        className="h-full w-full object-cover object-top"
                      />
                    )}
                    <span
                      className={`absolute right-1 top-1 flex h-4 w-4 items-center justify-center rounded-full text-[10px] font-bold shadow ${
                        checked
                          ? "bg-amber-400 text-slate-950"
                          : "bg-black/60 text-white/70"
                      }`}
                    >
                      {checked ? "✓" : ""}
                    </span>
                    <span className="absolute bottom-1 left-1 rounded bg-black/70 px-1 py-0.5 text-[8px] font-semibold text-white/90">
                      {ai ? `${Math.round(ai.quality_score)}pt` : ""}
                      {isPortrait ? " · P" : isWide ? " · L" : ""}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Helpful notice when an older saved album used a template from a different occasion */}
        {savedAlbumMismatchesCategory && album && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-400/40 bg-amber-500/15 px-4 py-2.5 text-xs text-amber-100">
            <span>
              Your previous draft used <strong>{activeTemplate.name} ({activeTemplate.category})</strong>, which doesn&apos;t match{" "}
              <strong>{aiMatch.detectedLabel}</strong>. Click any suitable template below to switch immediately, or click <strong>Rebuild {planPreview.slideCount}-Slide Album</strong>.
            </span>
          </div>
        )}

        {/* Strictly Matched Template Grid (ONLY this event's occasion) */}
        {showTemplateBrowser && (
          <div className="mt-5 space-y-4 border-t border-white/10 pt-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-amber-300">
                <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                <span>
                  2. Showing ONLY {aiMatch.detectedLabel} templates ({filteredTemplates.length}) — each scales cleanly from 1 to 30 slides based on your selected photos
                </span>
              </div>

              {aiMatch.templates.length > 4 && (
                <div className="relative w-full sm:w-56">
                  <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-400" />
                  <input
                    value={templateSearch}
                    onChange={(e) => setTemplateSearch(e.target.value)}
                    placeholder={`Search ${aiMatch.category}...`}
                    className="w-full rounded-lg border border-white/15 bg-white/10 py-1.5 pl-8 pr-3 text-xs text-white placeholder-slate-400 focus:border-amber-400 focus:outline-none"
                  />
                </div>
              )}
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {filteredTemplates.map(({ template: tpl, score, reason }, idx) => {
                const isSelected =
                  (album?.template_id ?? selectedTemplate) === tpl.id;
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => handlePickTemplate(tpl)}
                    className={`group rounded-xl border p-2.5 text-left transition-all ${
                      isSelected
                        ? "border-amber-400 bg-white/15 ring-1 ring-amber-400/60"
                        : "border-white/10 bg-white/[0.04] hover:border-white/30 hover:bg-white/10"
                    }`}
                  >
                    <MiniMosaicPreview
                      slots={tpl.slides[0].slots}
                      bgHex={tpl.bgHex}
                      gutterHex={tpl.gutterHex}
                      accentHex={tpl.accentHex}
                      borderHex={tpl.borderHex}
                      sampleUrls={sampleThumbUrls}
                      className="aspect-[2/1] w-full"
                    />
                    <div className="mt-2 flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-xs font-bold text-white">
                          {tpl.name}
                        </p>
                        <p className="text-[10px] text-amber-300/90">
                          {tpl.category} · 30 Slides
                        </p>
                      </div>
                      <span className="shrink-0 rounded-full bg-emerald-500/20 px-1.5 py-0.5 text-[9px] font-semibold text-emerald-300">
                        {idx === 0 ? `Best ${score}%` : `${score}%`}
                      </span>
                    </div>
                    <p className="mt-1 line-clamp-1 text-[10px] text-slate-400">
                      {reason} · {tpl.tagline}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </Card>

      {media.length === 0 ? (
        <Card className="p-10 text-center text-sm text-slate-500">
          Upload event photos in <strong>Media Library</strong> first to build a 30-slide panoramic photo album.
        </Card>
      ) : !album ? (
        <Card className="p-10 text-center">
          <BookOpen className="mx-auto h-10 w-10 text-indigo-400" />
          <p className="mt-3 text-sm font-semibold text-slate-900">
            Ready to build a 30-slide album from {media.length} photo(s)
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Select your photos above, pick an AI-matched {aiMatch.detectedLabel} template, and click{" "}
            <strong>Build {planPreview.slideCount}-Slide Album</strong> to open it inside our 3D folding book viewer.
          </p>
        </Card>
      ) : (
        <div className="space-y-5">
          {/* Primary Studio Toolbar */}
          <Card className="flex flex-wrap items-center justify-between gap-3 p-3.5">
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5">
                <button
                  type="button"
                  onClick={() => setViewMode("flipbook")}
                  className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                    viewMode === "flipbook"
                      ? "bg-slate-900 text-white shadow-sm"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <BookOpen className="h-3.5 w-3.5" /> 3D Folding Album
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (bookViewIndex === 0 || bookViewIndex > album.spreads.length) {
                      setBookViewIndex(1);
                    }
                    setViewMode("editor");
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                    viewMode === "editor"
                      ? "bg-slate-900 text-white shadow-sm"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <LayoutGrid className="h-3.5 w-3.5" /> Spread Editor
                </button>
              </div>

              <select
                value={album.status}
                onChange={(e) =>
                  setAlbum({ ...album, status: e.target.value as AlbumStatus })
                }
                className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700"
              >
                <option value="draft">Draft</option>
                <option value="review">In Client Review</option>
                <option value="approved">Approved</option>
                <option value="print_ready">Print Ready</option>
              </select>

              <span className="rounded-full bg-indigo-50 px-2.5 py-1 text-[11px] font-semibold text-indigo-700">
                {activeTemplate.name} · v{album.version}
              </span>

              <label className="inline-flex items-center gap-1.5 text-xs text-slate-600">
                <input
                  type="checkbox"
                  checked={showBleedGuides}
                  onChange={(e) => setShowBleedGuides(e.target.checked)}
                  className="h-3.5 w-3.5 rounded border-slate-300 text-indigo-600"
                />
                Bleed guides
              </label>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                size="sm"
                variant="secondary"
                onClick={() => {
                  const nextOffset = quoteCycleOffset + 3;
                  setQuoteCycleOffset(nextOffset);
                  setAlbum(
                    applyEventQuotesToAlbum(
                      album,
                      event.name,
                      aiMatch.category,
                      nextOffset
                    )
                  );
                  setNotice(
                    `Refreshed simple 2–3 word "${aiMatch.category}" quotes across all ${album.spreads.length} slides!`
                  );
                }}
              >
                <Sparkles className="h-3.5 w-3.5" /> AI Quotes
              </Button>
              <Button
                size="sm"
                variant="secondary"
                disabled={saving}
                onClick={() => handleSaveVersion(true)}
              >
                <Save className="h-3.5 w-3.5" /> Save Version
              </Button>
              <Button
                size="sm"
                disabled={Boolean(exportProgress)}
                onClick={handleExportPdf}
              >
                <Download className="h-3.5 w-3.5" />
                {exportProgress ?? `Export PDF (${album.spreads.length} Slides)`}
              </Button>
            </div>
          </Card>

          {/* AI Photo-Matched Background Style Bar (ONLY Top 6 matching user's photos!) */}
          <Card className="border-slate-200 bg-gradient-to-r from-slate-950 via-[#1a1525] to-slate-900 p-4 text-white shadow-md">
            {/* Live extracted color palette & lighting badge from user's selected photos */}
            {photoMood && (
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2.5 text-[11px]">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2.5 py-0.5 font-semibold text-emerald-300 ring-1 ring-emerald-400/30">
                    <Sparkles className="h-3 w-3" /> AI Photo Palette &amp; Mood
                  </span>
                  <span className="text-slate-300">{photoMood.summary}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="text-[10px] text-slate-400">Extracted colors:</span>
                  {photoMood.dominantPalette.map((hex) => (
                    <span
                      key={hex}
                      title={hex}
                      className="h-4 w-4 rounded-full border border-white/40 shadow-sm"
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="mr-1 inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-amber-300">
                  <Layers className="h-3.5 w-3.5" /> Best For Your Photos ({aiMatchedStyles.length}/{PRO_ART_STYLES.length}):
                </span>
                {aiMatchedStyles.map(({ style: st, score }) => {
                  const currentStyleId =
                    activeSpread?.art_style ??
                    getDefaultArtStyleForCategory(activeTemplate.category);
                  const active = currentStyleId === st.id;
                  return (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => {
                        setAlbum(
                          applyArtStyleToAlbum(
                            album,
                            st.id,
                            styleApplyScope,
                            activeSpreadIdx
                          )
                        );
                        setNotice(
                          `Applied "${st.name}" (${score}% AI photo match) to ${
                            styleApplyScope === "all"
                              ? `all ${album.spreads.length} slides`
                              : `Slide ${activeSpreadIdx + 1}`
                          }.`
                        );
                      }}
                      className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
                        active
                          ? "bg-amber-400 text-slate-950 shadow"
                          : "bg-white/10 text-slate-200 hover:bg-white/20"
                      }`}
                    >
                      {st.shortName} <span className="opacity-75">{score}%</span>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-2">
                <select
                  value={styleApplyScope}
                  onChange={(e) =>
                    setStyleApplyScope(e.target.value as "all" | "active")
                  }
                  aria-label="Style apply scope"
                  className="rounded-lg border border-white/20 bg-white/10 px-2 py-1 text-[11px] font-medium text-white focus:outline-none"
                >
                  <option value="all" className="bg-slate-900">Apply to all slides</option>
                  <option value="active" className="bg-slate-900">Active slide only</option>
                </select>
                <button
                  type="button"
                  onClick={() => setShowStyleCompare(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-amber-500 to-rose-500 px-3 py-1.5 text-xs font-bold text-white shadow hover:opacity-95"
                >
                  <Sparkles className="h-3.5 w-3.5" /> Compare Top {aiMatchedStyles.length} Matches
                </button>
              </div>
            </div>
          </Card>

          {/* Side-by-Side AI-Matched Style Comparison Modal (hides lower-match backgrounds!) */}
          {showStyleCompare &&
            typeof document !== "undefined" &&
            (activeSpread ?? album.spreads[0]) &&
            createPortal(
              <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm sm:p-6">
                <div className="flex max-h-[92vh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-white/15 bg-[#0e0c14] text-white shadow-2xl">
                  <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-white/10 px-6 py-4">
                    <div>
                      <h3 className="text-base font-bold">
                        AI-Recommended Backgrounds for Your Selected Photos
                      </h3>
                      <p className="mt-0.5 text-xs text-slate-300">
                        {photoMood
                          ? `${photoMood.summary}. Showing ONLY the top ${aiMatchedStyles.length} matching backgrounds out of ${PRO_ART_STYLES.length} studio designs — clashing styles are hidden.`
                          : `Showing the top ${aiMatchedStyles.length} matching studio backgrounds for your selected photos.`}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowStyleCompare(false)}
                      aria-label="Close style comparison"
                      className="rounded-lg bg-white/10 p-2 text-slate-300 hover:bg-white/20 hover:text-white"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="min-h-0 flex-1 overflow-y-auto p-5 sm:p-6">
                    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                      {aiMatchedStyles.map(({ style: st, score, reason }, idx) => {
                        const previewSpread = activeSpread ?? album.spreads[0];
                        const isCurrent =
                          (previewSpread.art_style ??
                            getDefaultArtStyleForCategory(activeTemplate.category)) ===
                          st.id;
                        return (
                          <button
                            key={st.id}
                            type="button"
                            onClick={() => {
                              setAlbum(
                                applyArtStyleToAlbum(
                                  album,
                                  st.id as AlbumArtStyle,
                                  styleApplyScope,
                                  activeSpreadIdx
                                )
                              );
                              setShowStyleCompare(false);
                              setNotice(
                                `Switched to "${st.name}" (${score}% AI photo match) across ${
                                  styleApplyScope === "all"
                                    ? `all ${album.spreads.length} slides`
                                    : `Slide ${activeSpreadIdx + 1}`
                                }!`
                              );
                            }}
                            className={`group flex shrink-0 flex-col overflow-hidden rounded-xl border p-2.5 text-left transition ${
                              isCurrent
                                ? "border-amber-400 bg-white/10 ring-2 ring-amber-400/40"
                                : "border-white/10 bg-white/[0.04] hover:border-amber-300/70 hover:bg-white/10"
                            }`}
                          >
                            <div className="relative aspect-[2/1] w-full shrink-0 overflow-hidden rounded-lg shadow-lg">
                              <SpreadSurface
                                spread={previewSpread}
                                spreadIndex={activeSpreadIdx}
                                totalSpreads={album.spreads.length}
                                template={activeTemplate}
                                mediaById={mediaById}
                                eventName={event.name}
                                overrideArtStyle={st.id}
                                compact
                              />
                            </div>
                            <div className="mt-2.5 flex items-center justify-between gap-2 px-1 pb-0.5">
                              <div className="min-w-0">
                                <p className="text-xs font-bold text-white">
                                  {idx === 0 ? `★ ${st.name}` : st.name}
                                </p>
                                <p className="mt-0.5 text-[10px] font-medium text-emerald-300">
                                  {reason}
                                </p>
                                <p className="mt-0.5 line-clamp-1 text-[10px] text-slate-400">
                                  {st.description}
                                </p>
                              </div>
                              <span className="shrink-0 rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-bold text-emerald-300 ring-1 ring-emerald-400/30">
                                {isCurrent ? "Active" : `${score}% Match`}
                              </span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>,
              document.body
            )}

          {/* Main Workspace */}
          {viewMode === "flipbook" ? (
            <FlipBookAlbumViewer
              album={album}
              event={event}
              studioName={activeStudio?.name ?? "LensFlow Studio"}
              media={media}
              mediaById={mediaById}
              viewIndex={bookViewIndex}
              onViewIndexChange={setBookViewIndex}
              showBleedGuides={showBleedGuides}
              onSwapSlot={handleSwapSlot}
            />
          ) : (
            /* Flat Spread Editor */
            activeSpread && (
              <div className="grid gap-6 lg:grid-cols-12">
                <div className="space-y-4 lg:col-span-8">
                  <Card className="overflow-hidden border-slate-200 p-3 shadow-lg">
                    <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 px-1">
                      <input
                        value={activeSpread.title}
                        onChange={(e) =>
                          updateSpread(activeSpreadIdx, { title: e.target.value })
                        }
                        className="rounded border border-transparent bg-transparent px-1 py-0.5 text-sm font-bold text-slate-900 hover:border-slate-200 focus:border-indigo-400 focus:outline-none"
                      />
                      <div className="flex flex-wrap items-center gap-2">
                        <input
                          value={activeSpread.caption ?? ""}
                          onChange={(e) =>
                            updateSpread(activeSpreadIdx, { caption: e.target.value })
                          }
                          placeholder="2–3 word quote..."
                          aria-label="Slide short quote"
                          className="w-40 rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs italic text-slate-700 focus:border-indigo-400 focus:outline-none"
                        />
                        <label className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-600">
                          <input
                            type="checkbox"
                            checked={Boolean(activeSpread.show_caption_ribbon)}
                            onChange={(e) =>
                              updateSpread(activeSpreadIdx, {
                                show_caption_ribbon: e.target.checked,
                              })
                            }
                            className="h-3.5 w-3.5 rounded border-slate-300 text-indigo-600"
                          />
                          Quote ribbon
                        </label>
                        <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                          Slide {activeSpreadIdx + 1} / {album.spreads.length}
                        </span>
                      </div>
                    </div>

                    <div className="aspect-[2/1] w-full overflow-hidden rounded-lg shadow-inner">
                      <SpreadSurface
                        spread={activeSpread}
                        spreadIndex={activeSpreadIdx}
                        totalSpreads={album.spreads.length}
                        template={activeTemplate}
                        mediaById={mediaById}
                        showBleedGuides={showBleedGuides}
                        interactive
                        onSlotClick={(spIdx, slotIdx) => {
                          const nextAsset =
                            media[(slotIdx + spIdx + 1) % media.length];
                          if (nextAsset) handleSwapSlot(spIdx, slotIdx, nextAsset.id);
                        }}
                      />
                    </div>
                    <p className="mt-2 text-center text-[11px] text-slate-500">
                      Tip: Click any photo slot to cycle photos, or switch to{" "}
                      <strong>3D Folding Album</strong> to open a visual photo picker on any cell.
                    </p>
                  </Card>

                  {/* Slide Reorder / Delete Controls */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <Button
                        size="sm"
                        variant="secondary"
                        disabled={activeSpreadIdx === 0}
                        onClick={() => moveSpread(activeSpreadIdx, activeSpreadIdx - 1)}
                      >
                        <ArrowLeft className="h-3.5 w-3.5" /> Move Earlier
                      </Button>
                      <Button
                        size="sm"
                        variant="secondary"
                        disabled={activeSpreadIdx >= album.spreads.length - 1}
                        onClick={() => moveSpread(activeSpreadIdx, activeSpreadIdx + 1)}
                      >
                        Move Later <ArrowRight className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button size="sm" variant="secondary" onClick={addSpread}>
                        <Plus className="h-3.5 w-3.5" /> Add Slide
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        disabled={album.spreads.length <= 1}
                        onClick={() => removeSpread(activeSpreadIdx)}
                        className="text-rose-600 hover:bg-rose-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" /> Remove
                      </Button>
                    </div>
                  </div>
                </div>

                {/* 30 Mosaic Blueprint Picker for Active Slide */}
                <Card className="p-4 lg:col-span-4">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Mosaic Blueprints (30 Layouts)
                  </h3>
                  <p className="mt-1 text-[11px] text-slate-500">
                    Click any grid to restyle Slide {activeSpreadIdx + 1} immediately:
                  </p>
                  <div className="mt-3 grid max-h-[380px] grid-cols-2 gap-2 overflow-y-auto pr-1">
                    {MOSAIC_BLUEPRINTS.map((bp) => {
                      const active = activeSpread.mosaic_id === bp.id;
                      return (
                        <button
                          key={bp.id}
                          type="button"
                          onClick={() =>
                            updateSpread(activeSpreadIdx, {
                              layout: "mosaic",
                              mosaic_id: bp.id,
                            })
                          }
                          className={`rounded-lg border p-1.5 text-left transition ${
                            active
                              ? "border-indigo-500 bg-indigo-50 ring-1 ring-indigo-300"
                              : "border-slate-200 hover:border-slate-400"
                          }`}
                        >
                          <MiniMosaicPreview
                            slots={bp.slots}
                            bgHex={activeTemplate.bgHex}
                            gutterHex={activeTemplate.gutterHex}
                            accentHex={activeTemplate.accentHex}
                            borderHex={activeTemplate.borderHex}
                            className="aspect-[2/1] w-full"
                          />
                          <p className="mt-1 truncate text-[10px] font-semibold text-slate-700">
                            {bp.name}
                          </p>
                          <p className="text-[9px] text-slate-400">
                            {bp.slots.length} photo slot{bp.slots.length === 1 ? "" : "s"}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </Card>
              </div>
            )
          )}

          {/* 30-Slide Filmstrip Navigator */}
          <Card className="p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                All {album.spreads.length} Inner Slides (Click to jump)
              </h3>
              <span className="text-[11px] text-slate-500">
                {activeTemplate.category} · {activeTemplate.name}
              </span>
            </div>
            <div className="flex gap-2.5 overflow-x-auto pb-2">
              {/* Front Cover Thumbnail */}
              <button
                type="button"
                onClick={() => {
                  setViewMode("flipbook");
                  setBookViewIndex(0);
                }}
                className={`flex w-28 shrink-0 flex-col items-center justify-center rounded-lg border-2 p-2 text-white transition ${
                  bookViewIndex === 0
                    ? "border-amber-500 ring-2 ring-amber-200"
                    : "border-transparent hover:border-slate-400"
                }`}
                style={{ backgroundColor: activeTemplate.coverHex }}
              >
                <span className="text-[9px] font-bold uppercase tracking-widest opacity-80">
                  Cover
                </span>
                {coverAsset?.thumbnail_url && (
                  <img
                    src={coverAsset.thumbnail_url}
                    alt="Cover"
                    className="mt-1 h-10 w-10 rounded object-cover ring-1 ring-white/40"
                  />
                )}
              </button>

              {album.spreads.map((sp, idx) => {
                const bp = getMosaicBlueprint(sp.mosaic_id);
                const selected = bookViewIndex === idx + 1;
                const urls = sp.media_asset_ids
                  .map((id) => mediaById.get(id)?.thumbnail_url || mediaById.get(id)?.download_url)
                  .filter((u): u is string => Boolean(u));

                return (
                  <button
                    key={sp.id}
                    type="button"
                    onClick={() => setBookViewIndex(idx + 1)}
                    className={`w-36 shrink-0 rounded-lg border p-1.5 text-left transition ${
                      selected
                        ? "border-indigo-500 bg-indigo-50 ring-2 ring-indigo-200"
                        : "border-slate-200 bg-white hover:border-slate-400"
                    }`}
                  >
                    <MiniMosaicPreview
                      slots={bp.slots}
                      bgHex={activeTemplate.bgHex}
                      gutterHex={activeTemplate.gutterHex}
                      accentHex={activeTemplate.accentHex}
                      borderHex={activeTemplate.borderHex}
                      sampleUrls={urls}
                      className="aspect-[2/1] w-full"
                    />
                    <div className="mt-1 flex items-center justify-between gap-1 text-[10px]">
                      <span className="font-bold text-slate-800">
                        Slide {idx + 1}
                      </span>
                      <span className="text-slate-400">{bp.slots.length}p</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </Card>

          {/* Bottom Row: AI Command Bar, Print Validation, Version History */}
          <div className="grid gap-5 lg:grid-cols-12">
            <Card className="p-4 lg:col-span-5">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500">
                <Sparkles className="h-3.5 w-3.5 text-indigo-500" /> AI Design Prompt
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleRunPrompt();
                }}
                className="mt-2.5 flex gap-2"
              >
                <Input
                  value={nlPrompt}
                  onChange={(e) => setNlPrompt(e.target.value)}
                  placeholder='e.g. "8 photo panorama", "arch layout", "baby blue"...'
                  className="text-xs"
                />
                <Button type="submit" size="sm">
                  Apply
                </Button>
              </form>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {[
                  ...BASE_LAYOUT_PROMPTS,
                  ...(THEME_PROMPTS_BY_CATEGORY[aiMatch.category] ?? []),
                ].map((qp) => (
                  <button
                    key={qp}
                    type="button"
                    onClick={() => handleRunPrompt(qp)}
                    className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-medium text-slate-600 hover:bg-indigo-100 hover:text-indigo-700"
                  >
                    {qp}
                  </button>
                ))}
              </div>
            </Card>

            <Card className="p-4 lg:col-span-4">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  AI Print Validation
                </h3>
                {issues.length === 0 ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                    <CheckCircle2 className="h-3 w-3" /> All clear
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-700">
                    <AlertTriangle className="h-3 w-3" /> {issues.length} note(s)
                  </span>
                )}
              </div>
              <div className="mt-2.5 max-h-36 space-y-1.5 overflow-y-auto pr-1">
                {issues.length === 0 ? (
                  <p className="text-xs text-slate-500">
                    No missing covers, empty slides, or print-quality risks detected.
                  </p>
                ) : (
                  issues.map((issue, idx) => (
                    <div
                      key={idx}
                      className={`rounded-lg p-2 text-[11px] ${
                        issue.severity === "error"
                          ? "bg-rose-50 text-rose-700 ring-1 ring-rose-200"
                          : "bg-amber-50 text-amber-800 ring-1 ring-amber-200"
                      }`}
                    >
                      {issue.message}
                    </div>
                  ))
                )}
              </div>
            </Card>

            <Card className="p-4 lg:col-span-3">
              <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
                <History className="h-3.5 w-3.5" /> Version History
              </div>
              <div className="mt-2.5 max-h-36 space-y-1.5 overflow-y-auto pr-1">
                {album.version_history.map((snap) => (
                  <div
                    key={`${snap.version}-${snap.saved_at}`}
                    className="rounded-lg bg-slate-50 px-2.5 py-1.5 text-[11px]"
                  >
                    <div className="font-semibold text-slate-800 truncate">
                      v{snap.version} · {snap.label}
                    </div>
                    <div className="text-[10px] text-slate-500">
                      {snap.spread_count} slides · {formatDateTime(snap.saved_at)}
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
