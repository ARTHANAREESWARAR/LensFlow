"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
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
  LayoutGrid,
  Plus,
  Save,
  Search,
  Sparkles,
  Trash2,
  Wand2,
} from "lucide-react";
import { Button, Card, Input } from "@/components/ui/primitives";
import { useAuth } from "@/lib/auth/AuthContext";
import { getRepositories } from "@/lib/repositories";
import {
  ALBUM_SIZE_SPECS,
  MOSAIC_BLUEPRINTS,
  applyNaturalLanguageCommand,
  classifyEventCategory,
  exportAlbumToPdf,
  generateAlbumDraft,
  getMosaicBlueprint,
  resolveTemplateSpec,
  switchAlbumTemplate,
  validateAlbumQuality,
  type AlbumTemplateSpec,
} from "@/lib/album/engine";
import {
  FlipBookAlbumViewer,
  SpreadSurface,
} from "@/components/FlipBookAlbumViewer";
import type {
  AIResult,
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

  // Viewer mode: 3D physical folding album OR flat slide editor
  const [viewMode, setViewMode] = useState<"flipbook" | "editor">("flipbook");
  /** 0 = Front Cover, 1..N = Slides, N+1 = Back Cover */
  const [bookViewIndex, setBookViewIndex] = useState(0);
  const activeSpreadIdx = useMemo(() => {
    if (!album) return 0;
    return Math.max(0, Math.min(album.spreads.length - 1, bookViewIndex - 1));
  }, [album, bookViewIndex]);

  const [showBleedGuides, setShowBleedGuides] = useState(false);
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

  const sampleThumbUrls = useMemo(
    () =>
      media
        .slice(0, 8)
        .map((m) => m.thumbnail_url || m.download_url)
        .filter((u): u is string => Boolean(u)),
    [media]
  );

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
    if (!activeStudio || !profile || media.length === 0) return;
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
        media,
        aiResults,
        templateId: tplId,
        albumSize: selectedSize,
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
      setViewMode("flipbook");
      setNotice(
        `Created "${tplSpec.name}" (${tplSpec.category}) with ${draft.spreads.length} Karizma panoramic slides! Click "Open Cover" to experience the 3D folding book.`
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

            <Button
              size="sm"
              disabled={saving || media.length === 0}
              onClick={() => handleGenerateDraft()}
              className="bg-gradient-to-r from-amber-500 to-indigo-500 text-white hover:opacity-95"
            >
              <Wand2 className="h-3.5 w-3.5" />
              {saving
                ? "Building 30 slides..."
                : album
                ? `Rebuild 30-Slide ${aiMatch.category} Album`
                : `Generate 30-Slide Album`}
            </Button>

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

        {/* Helpful notice when an older saved album used a template from a different occasion */}
        {savedAlbumMismatchesCategory && album && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-400/40 bg-amber-500/15 px-4 py-2.5 text-xs text-amber-100">
            <span>
              Your previous draft used <strong>{activeTemplate.name} ({activeTemplate.category})</strong>, which doesn&apos;t match{" "}
              <strong>{aiMatch.detectedLabel}</strong>. Click any suitable template below to switch immediately, or click <strong>Rebuild 30-Slide {aiMatch.category} Album</strong>.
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
                  Showing ONLY {aiMatch.detectedLabel} templates ({filteredTemplates.length}) — each includes 30 panoramic inner slides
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
            Pick any AI-matched {aiMatch.detectedLabel} template above and click{" "}
            <strong>Generate 30-Slide Album</strong> to open it inside our 3D folding book viewer.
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
                      <div className="flex items-center gap-2">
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
                          Title ribbon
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
