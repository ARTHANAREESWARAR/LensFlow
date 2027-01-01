"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Download,
  History,
  LayoutGrid,
  Plus,
  Save,
  Sparkles,
  Trash2,
  Wand2,
} from "lucide-react";
import { Button, Card, Input } from "@/components/ui/primitives";
import { useAuth } from "@/lib/auth/AuthContext";
import { getRepositories } from "@/lib/repositories";
import {
  ALBUM_SIZE_SPECS,
  ALBUM_TEMPLATES,
  applyNaturalLanguageCommand,
  exportAlbumToPdf,
  extractMonogram,
  generateAlbumDraft,
  recommendTemplates,
  validateAlbumQuality,
} from "@/lib/album/engine";
import type {
  AIResult,
  AlbumProject,
  AlbumSize,
  AlbumStatus,
  AlbumTemplateId,
  EventRecord,
  MediaAsset,
  SpreadLayoutType,
} from "@/lib/domain/types";
import { formatDateTime, generateId, nowIso } from "@/lib/utils";

const LAYOUT_OPTIONS: { id: SpreadLayoutType; label: string }[] = [
  { id: "editorial_arch", label: "Arch Window" },
  { id: "magazine_overlap", label: "Magazine Overlap" },
  { id: "triptych_story", label: "Triptych (3)" },
  { id: "split_monogram", label: "Monogram Crest" },
  { id: "film_strip", label: "Film Strip" },
  { id: "full_bleed", label: "Full Bleed" },
  { id: "split_2", label: "2-Up Split" },
  { id: "feature_3", label: "3-Up Feature" },
  { id: "grid_4", label: "4-Up Grid" },
];

const QUICK_PROMPTS = [
  "use arch layout",
  "magazine overlap",
  "monogram spread",
  "triptych",
  "film strip",
  "switch to dark theme",
  "use fewer photos on this spread",
];

const SERIF_FONT = 'Georgia, "Times New Roman", serif';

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
    useState<AlbumTemplateId>("royal_heritage");
  const [selectedSize, setSelectedSize] = useState<AlbumSize>("12x18");
  const [activeSpreadIdx, setActiveSpreadIdx] = useState(0);
  const [showBleedGuides, setShowBleedGuides] = useState(true);
  const [nlPrompt, setNlPrompt] = useState("");
  const [saving, setSaving] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const mediaById = useMemo(() => {
    const map = new Map<string, MediaAsset>();
    for (const m of media) map.set(m.id, m);
    return map;
  }, [media]);

  const recommendations = useMemo(
    () => recommendTemplates(event.event_type, media.length, aiResults),
    [event.event_type, media.length, aiResults]
  );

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
      if (albums[0]) {
        setAlbum(albums[0]);
        setSelectedTemplate(albums[0].template_id);
        setSelectedSize(albums[0].album_size);
      } else {
        const recs = recommendTemplates(event.event_type, media.length, aiList);
        if (recs[0]) setSelectedTemplate(recs[0].template.id);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load album designer.");
    } finally {
      setLoading(false);
    }
  }, [activeStudio, event.id, event.event_type, media.length]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const issues = useMemo(
    () => (album ? validateAlbumQuality(album, media, aiResults) : []),
    [album, media, aiResults]
  );

  const handleGenerateDraft = async () => {
    if (!activeStudio || !profile || media.length === 0) return;
    setError(null);
    setNotice(null);
    setSaving(true);
    try {
      const draft = generateAlbumDraft({
        studioId: activeStudio.id,
        event,
        media,
        aiResults,
        templateId: selectedTemplate,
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
      setAlbum(draft);
      setActiveSpreadIdx(0);
      setNotice(
        `AI created "${draft.title}" with ${draft.spreads.length} balanced spreads using ${ALBUM_TEMPLATES[draft.template_id].name}!`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not generate album draft.");
    } finally {
      setSaving(false);
    }
  };

  const handleSaveVersion = async (bumpVersion = true) => {
    if (!album || !activeStudio || !profile) return;
    setError(null);
    setNotice(null);
    setSaving(true);
    try {
      const now = nowIso();
      const nextVersion = bumpVersion ? album.version + 1 : album.version;
      const updated: AlbumProject = {
        ...album,
        version: nextVersion,
        version_history: bumpVersion
          ? [
              {
                version: nextVersion,
                label: `Saved draft (${ALBUM_TEMPLATES[album.template_id].name})`,
                template_id: album.template_id,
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
          ? `Saved album version v${updated.version} to cloud.`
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
    setExporting(true);
    try {
      await exportAlbumToPdf(album, media, activeStudio.name, showBleedGuides);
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
        `Exported print-ready PDF (${ALBUM_SIZE_SPECS[album.album_size].label}, v${album.version})!`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "PDF export failed.");
    } finally {
      setExporting(false);
    }
  };

  const updateSpread = (idx: number, patch: Partial<AlbumProject["spreads"][number]>) => {
    if (!album) return;
    const spreads = album.spreads.map((s, i) => (i === idx ? { ...s, ...patch } : s));
    setAlbum({ ...album, spreads });
  };

  const moveSpread = (from: number, to: number) => {
    if (!album || to < 0 || to >= album.spreads.length) return;
    const next = [...album.spreads];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    next.forEach((s, i) => (s.order = i));
    setAlbum({ ...album, spreads: next });
    setActiveSpreadIdx(to);
  };

  const addEmptySpread = () => {
    if (!album) return;
    const usedIds = new Set(album.spreads.flatMap((s) => s.media_asset_ids));
    const firstUnused = media.find((m) => !usedIds.has(m.id));
    const nextSpread = {
      id: generateId(),
      order: album.spreads.length,
      title: `Spread ${album.spreads.length + 1}`,
      layout: firstUnused ? ("full_bleed" as SpreadLayoutType) : ("split_2" as SpreadLayoutType),
      media_asset_ids: firstUnused ? [firstUnused.id] : [],
    };
    const next = [...album.spreads, nextSpread];
    setAlbum({ ...album, spreads: next });
    setActiveSpreadIdx(next.length - 1);
    setNotice(
      firstUnused
        ? `Added Spread ${next.length} with unused photo "${firstUnused.file_name}".`
        : `Added empty Spread ${next.length} — all event photos are already placed.`
    );
  };

  const handleAutoFixDuplicates = () => {
    if (!album) return;
    const seen = new Set<string>();
    const cleaned = album.spreads
      .map((sp) => {
        const unique = sp.media_asset_ids.filter((id) => {
          if (seen.has(id)) return false;
          seen.add(id);
          return true;
        });
        return { ...sp, media_asset_ids: unique };
      })
      .filter((sp) => sp.media_asset_ids.length > 0);
    cleaned.forEach((s, i) => (s.order = i));
    setAlbum({ ...album, spreads: cleaned });
    setActiveSpreadIdx(Math.max(0, Math.min(activeSpreadIdx, cleaned.length - 1)));
    setNotice("Removed duplicate photo placements and empty spreads cleanly!");
  };

  const removeSpread = (idx: number) => {
    if (!album || album.spreads.length <= 1) return;
    const next = album.spreads.filter((_, i) => i !== idx);
    next.forEach((s, i) => (s.order = i));
    setAlbum({ ...album, spreads: next });
    setActiveSpreadIdx(Math.max(0, Math.min(idx, next.length - 1)));
  };

  if (loading) {
    return (
      <Card className="mt-6 p-10 text-center text-sm text-slate-500">
        Loading AI Album Designer...
      </Card>
    );
  }

  const activeTemplate = album
    ? ALBUM_TEMPLATES[album.template_id]
    : ALBUM_TEMPLATES[selectedTemplate];
  const activeSpread = album?.spreads[activeSpreadIdx];
  const coverAsset = album?.cover_media_asset_id
    ? mediaById.get(album.cover_media_asset_id)
    : undefined;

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

      {/* AI Template Recommendation & Draft Generator */}
      <Card className="border-indigo-100 bg-gradient-to-br from-slate-950 via-indigo-950 to-slate-900 p-6 text-white">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/20 px-2.5 py-0.5 text-[11px] font-semibold text-amber-300">
              <Sparkles className="h-3 w-3" /> Stage 4 · AI Album Design Engine
            </span>
            <h2 className="mt-2 text-lg font-bold">
              {album ? album.title : "Generate an AI Album Draft"}
            </h2>
            <p className="mt-1 text-xs text-slate-300">
              Curated studio-approved templates with story sequencing, smart layouts, print validation &amp; real PDF export.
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
              onClick={handleGenerateDraft}
              className="bg-gradient-to-r from-indigo-500 to-amber-500 text-white hover:opacity-95"
            >
              <Wand2 className="h-3.5 w-3.5" />
              {saving
                ? "Generating..."
                : album
                ? "Regenerate AI Draft"
                : "Generate AI Album"}
            </Button>
          </div>
        </div>

        {/* Recommended Templates */}
        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {recommendations.map((rec, idx) => {
            const isSelected =
              (album?.template_id ?? selectedTemplate) === rec.template.id;
            return (
              <button
                key={rec.template.id}
                type="button"
                onClick={() => {
                  setSelectedTemplate(rec.template.id);
                  if (album) setAlbum({ ...album, template_id: rec.template.id });
                }}
                className={`rounded-xl border p-3 text-left transition-all ${
                  isSelected
                    ? "border-amber-400 bg-white/15 ring-1 ring-amber-400/50"
                    : "border-white/10 bg-white/5 hover:bg-white/10"
                }`}
              >
                <div
                  className={`h-10 w-full rounded-lg bg-gradient-to-r ${rec.template.previewSwatch} border border-white/20`}
                />
                <div className="mt-2.5 flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-white">
                    {rec.template.name}
                  </span>
                  <span className="rounded-full bg-emerald-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-300">
                    {idx === 0 ? `Top ${rec.score}%` : `${rec.score}%`}
                  </span>
                </div>
                <p className="mt-1 line-clamp-2 text-[10px] text-slate-300">
                  {rec.reason}
                </p>
              </button>
            );
          })}
        </div>
      </Card>

      {media.length === 0 ? (
        <Card className="p-10 text-center text-sm text-slate-500">
          Upload event photos in <strong>Media Library</strong> first to generate an AI album draft.
        </Card>
      ) : !album ? (
        <Card className="p-10 text-center">
          <BookOpen className="mx-auto h-10 w-10 text-indigo-400" />
          <p className="mt-3 text-sm font-semibold text-slate-900">
            Ready to design your album from {media.length} photo(s)
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Pick a template above and click <strong>Generate AI Album</strong> to auto-sequence spreads, pick the best cover, and unlock editing &amp; PDF export.
          </p>
        </Card>
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Left: Interactive Spread Canvas */}
          <div className="space-y-4 lg:col-span-8">
            {/* Designer Toolbar */}
            <Card className="flex flex-wrap items-center justify-between gap-3 p-3.5">
              <div className="flex flex-wrap items-center gap-2">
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
                  v{album.version}
                </span>
                <label className="ml-1 inline-flex items-center gap-1.5 text-xs text-slate-600">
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
                  disabled={exporting}
                  onClick={handleExportPdf}
                >
                  <Download className="h-3.5 w-3.5" />
                  {exporting ? "Building PDF..." : "Export PDF"}
                </Button>
              </div>
            </Card>

            {/* Spread Canvas */}
            {activeSpread && (
              <div
                className="relative overflow-hidden rounded-2xl border shadow-xl transition-colors duration-500"
                style={{
                  backgroundColor: activeTemplate.bgHex,
                  borderColor: activeTemplate.borderHex,
                  color: activeTemplate.textHex,
                }}
              >
                {/* Safe-area / bleed indicator */}
                {showBleedGuides && (
                  <div
                    className="pointer-events-none absolute inset-3 rounded-lg border border-dashed"
                    style={{ borderColor: `${activeTemplate.accentHex}75` }}
                  />
                )}

                {/* Real open-book center spine crease shadow */}
                <div
                  className="pointer-events-none absolute inset-y-0 left-1/2 z-20 w-8 -translate-x-1/2"
                  style={{
                    background:
                      "linear-gradient(to right, transparent, rgba(0,0,0,0.09) 48%, rgba(0,0,0,0.16) 50%, rgba(0,0,0,0.06) 53%, transparent)",
                  }}
                />

                <AnimatePresence mode="wait">
                  <motion.div
                    key={`${activeSpread.id}-${activeSpread.layout}-${album.template_id}`}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.28 }}
                    className="relative z-10 p-6 sm:p-9"
                  >
                    {/* Editorial issue header bar */}
                    <div
                      className="mb-5 flex flex-wrap items-center justify-between gap-2 border-b pb-2.5"
                      style={{ borderColor: `${activeTemplate.borderHex}` }}
                    >
                      <input
                        value={activeSpread.title}
                        onChange={(e) =>
                          updateSpread(activeSpreadIdx, { title: e.target.value })
                        }
                        className="bg-transparent text-lg font-medium tracking-wide focus:outline-none focus:underline"
                        style={{
                          color: activeTemplate.textHex,
                          fontFamily: SERIF_FONT,
                        }}
                      />
                      <span
                        className="text-[10px] font-semibold uppercase tracking-[0.22em]"
                        style={{ color: activeTemplate.mutedTextHex }}
                      >
                        VOL. 01 · SPREAD {String(activeSpreadIdx + 1).padStart(2, "0")}/
                        {String(album.spreads.length).padStart(2, "0")}
                      </span>
                    </div>

                    {/* Behance Editorial Spread Layouts */}
                    {activeSpread.media_asset_ids.length === 0 ? (
                      <div className="flex h-64 items-center justify-center rounded-xl border border-dashed border-slate-400/50 text-xs opacity-70">
                        Empty spread — assign photos or regenerate.
                      </div>
                    ) : activeSpread.layout === "editorial_arch" ? (
                      /* BEHANCE ARCH WINDOW SPREAD */
                      <div className="grid aspect-[16/10] grid-cols-12 items-center gap-6 px-2">
                        <div className="col-span-5 flex h-full flex-col justify-between py-4 pr-2">
                          <span
                            className="text-[10px] font-semibold uppercase tracking-[0.26em]"
                            style={{ color: activeTemplate.accentHex }}
                          >
                            Chapter {String(activeSpreadIdx + 1).padStart(2, "0")}
                          </span>
                          <div>
                            <p
                              className="text-2xl italic leading-tight sm:text-3xl"
                              style={{ fontFamily: SERIF_FONT, color: activeTemplate.textHex }}
                            >
                              {activeSpread.title}
                            </p>
                            <div
                              className="my-3 h-px w-12"
                              style={{ backgroundColor: activeTemplate.accentHex }}
                            />
                            <p
                              className="text-xs leading-relaxed"
                              style={{ color: activeTemplate.mutedTextHex }}
                            >
                              {activeSpread.caption ||
                                `${event.event_type} · ${event.venue}`}
                            </p>
                          </div>
                          {activeSpread.media_asset_ids[1] && (
                            <div
                              className="h-20 w-28 overflow-hidden border p-1 shadow-sm"
                              style={{
                                borderColor: activeTemplate.borderHex,
                                backgroundColor: activeTemplate.cardBgHex,
                              }}
                            >
                              <img
                                src={
                                  mediaById.get(activeSpread.media_asset_ids[1])
                                    ?.thumbnail_url ?? ""
                                }
                                alt="Inset memory"
                                className="h-full w-full object-cover"
                              />
                            </div>
                          )}
                        </div>
                        <div className="col-span-7 flex h-full items-end justify-center">
                          <div
                            className="relative h-full w-4/5 overflow-hidden rounded-t-full border p-1.5 shadow-lg"
                            style={{
                              borderColor: activeTemplate.accentHex,
                              backgroundColor: activeTemplate.cardBgHex,
                            }}
                          >
                            <img
                              src={
                                mediaById.get(activeSpread.media_asset_ids[0])
                                  ?.thumbnail_url ?? ""
                              }
                              alt="Arch portrait"
                              className="h-full w-full rounded-t-full object-cover"
                            />
                          </div>
                        </div>
                      </div>
                    ) : activeSpread.layout === "magazine_overlap" ? (
                      /* VOGUE / KINFOLK ASYMMETRIC OVERLAP */
                      <div className="relative aspect-[16/10] w-full">
                        <div className="h-full w-[58%] overflow-hidden rounded-sm shadow-md">
                          <img
                            src={
                              mediaById.get(activeSpread.media_asset_ids[0])
                                ?.thumbnail_url ?? ""
                            }
                            alt="Hero left"
                            className="h-full w-full object-cover"
                          />
                        </div>
                        <div className="absolute right-2 top-3 text-right">
                          <p
                            className="text-[10px] font-semibold uppercase tracking-[0.26em]"
                            style={{ color: activeTemplate.accentHex }}
                          >
                            {event.event_type} Edition
                          </p>
                          <p
                            className="mt-1 text-xl italic sm:text-2xl"
                            style={{ fontFamily: SERIF_FONT, color: activeTemplate.textHex }}
                          >
                            {extractMonogram(event.name)}
                          </p>
                        </div>
                        {activeSpread.media_asset_ids[1] && (
                          <div
                            className="absolute bottom-5 right-3 h-[60%] w-[48%] border-[6px] shadow-2xl"
                            style={{
                              borderColor: activeTemplate.cardBgHex,
                              backgroundColor: activeTemplate.cardBgHex,
                            }}
                          >
                            <img
                              src={
                                mediaById.get(activeSpread.media_asset_ids[1])
                                  ?.thumbnail_url ?? ""
                              }
                              alt="Overlapping frame"
                              className="h-full w-full object-cover"
                            />
                          </div>
                        )}
                      </div>
                    ) : activeSpread.layout === "triptych_story" ? (
                      /* 3-COLUMN EDITORIAL TRIPTYCH */
                      <div className="grid aspect-[16/10] grid-cols-3 gap-3.5 px-1">
                        {[0, 1, 2].map((slotIdx) => {
                          const id = activeSpread.media_asset_ids[slotIdx];
                          const src = id ? mediaById.get(id)?.thumbnail_url : "";
                          return (
                            <div
                              key={slotIdx}
                              className={`overflow-hidden border p-1 shadow-sm ${
                                slotIdx === 1 ? "-translate-y-2" : "translate-y-2"
                              }`}
                              style={{
                                borderColor: activeTemplate.borderHex,
                                backgroundColor: activeTemplate.cardBgHex,
                              }}
                            >
                              {src ? (
                                <img
                                  src={src}
                                  alt={`Column ${slotIdx + 1}`}
                                  className="h-full w-full object-cover"
                                />
                              ) : (
                                <div className="flex h-full items-center justify-center text-[10px] opacity-40">
                                  Empty
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    ) : activeSpread.layout === "split_monogram" ? (
                      /* SYMMETRICAL MONOGRAM CENTER-FOLD */
                      <div className="relative grid aspect-[16/10] grid-cols-2 gap-8 px-1">
                        <div className="overflow-hidden border p-1.5 shadow-md" style={{ borderColor: activeTemplate.borderHex, backgroundColor: activeTemplate.cardBgHex }}>
                          <img
                            src={
                              mediaById.get(activeSpread.media_asset_ids[0])
                                ?.thumbnail_url ?? ""
                            }
                            alt="Left page"
                            className="h-full w-full object-cover"
                          />
                        </div>
                        <div className="overflow-hidden border p-1.5 shadow-md" style={{ borderColor: activeTemplate.borderHex, backgroundColor: activeTemplate.cardBgHex }}>
                          <img
                            src={
                              mediaById.get(
                                activeSpread.media_asset_ids[1] ??
                                  activeSpread.media_asset_ids[0]
                              )?.thumbnail_url ?? ""
                            }
                            alt="Right page"
                            className="h-full w-full object-cover"
                          />
                        </div>
                        {/* Center Monogram Crest */}
                        <div
                          className="absolute left-1/2 top-1/2 z-30 flex h-20 w-20 -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center rounded-full border-2 shadow-xl"
                          style={{
                            backgroundColor: activeTemplate.bgHex,
                            borderColor: activeTemplate.accentHex,
                            color: activeTemplate.textHex,
                          }}
                        >
                          <span
                            className="text-sm font-bold tracking-widest"
                            style={{ fontFamily: SERIF_FONT }}
                          >
                            {extractMonogram(event.name)}
                          </span>
                          <span
                            className="mt-0.5 text-[8px] uppercase tracking-[0.2em]"
                            style={{ color: activeTemplate.accentHex }}
                          >
                            {event.event_date?.slice(0, 4) || "2027"}
                          </span>
                        </div>
                      </div>
                    ) : activeSpread.layout === "film_strip" ? (
                      /* ANALOG CONTACT-SHEET / FILM STRIP */
                      <div className="flex aspect-[16/10] flex-col justify-center gap-4">
                        <div
                          className="border-y py-5"
                          style={{ borderColor: activeTemplate.accentHex }}
                        >
                          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                            {activeSpread.media_asset_ids
                              .slice(0, 4)
                              .map((id, i) => (
                                <div key={`${id}-${i}`} className="space-y-1.5">
                                  <div className="aspect-[3/4] overflow-hidden shadow-md">
                                    <img
                                      src={mediaById.get(id)?.thumbnail_url ?? ""}
                                      alt={`Frame ${i + 1}`}
                                      className="h-full w-full object-cover"
                                    />
                                  </div>
                                  <p
                                    className="font-mono text-[9px] tracking-widest"
                                    style={{ color: activeTemplate.mutedTextHex }}
                                  >
                                    FRAME {String(i + 1).padStart(2, "0")}A
                                  </p>
                                </div>
                              ))}
                          </div>
                        </div>
                      </div>
                    ) : activeSpread.layout === "full_bleed" ? (
                      <div className="aspect-[16/10] overflow-hidden shadow-md">
                        <img
                          src={
                            mediaById.get(activeSpread.media_asset_ids[0])
                              ?.thumbnail_url ?? ""
                          }
                          alt="Spread photo"
                          className="h-full w-full object-cover"
                        />
                      </div>
                    ) : activeSpread.layout === "split_2" ? (
                      <div className="grid aspect-[16/10] grid-cols-2 gap-4">
                        {activeSpread.media_asset_ids.slice(0, 2).map((id) => (
                          <div
                            key={id}
                            className="overflow-hidden border p-1 shadow-md"
                            style={{ borderColor: activeTemplate.borderHex, backgroundColor: activeTemplate.cardBgHex }}
                          >
                            <img
                              src={mediaById.get(id)?.thumbnail_url ?? ""}
                              alt="Spread photo"
                              className="h-full w-full object-cover"
                            />
                          </div>
                        ))}
                      </div>
                    ) : activeSpread.layout === "feature_3" ? (
                      <div className="grid aspect-[16/10] grid-cols-12 gap-3">
                        <div className="col-span-7 overflow-hidden shadow-md">
                          <img
                            src={
                              mediaById.get(activeSpread.media_asset_ids[0])
                                ?.thumbnail_url ?? ""
                            }
                            alt="Feature photo"
                            className="h-full w-full object-cover"
                          />
                        </div>
                        <div className="col-span-5 grid grid-rows-2 gap-3">
                          {activeSpread.media_asset_ids.slice(1, 3).map((id) => (
                            <div
                              key={id}
                              className="overflow-hidden shadow-md"
                            >
                              <img
                                src={mediaById.get(id)?.thumbnail_url ?? ""}
                                alt="Secondary photo"
                                className="h-full w-full object-cover"
                              />
                            </div>
                          ))}
                        </div>
                      </div>
                    ) : (
                      <div className="grid aspect-[16/10] grid-cols-2 grid-rows-2 gap-3">
                        {activeSpread.media_asset_ids.slice(0, 4).map((id) => (
                          <div
                            key={id}
                            className="overflow-hidden border p-1 shadow-md"
                            style={{ borderColor: activeTemplate.borderHex, backgroundColor: activeTemplate.cardBgHex }}
                          >
                            <img
                              src={mediaById.get(id)?.thumbnail_url ?? ""}
                              alt="Grid photo"
                              className="h-full w-full object-cover"
                            />
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Editorial Caption Footer */}
                    <input
                      value={activeSpread.caption ?? ""}
                      onChange={(e) =>
                        updateSpread(activeSpreadIdx, { caption: e.target.value })
                      }
                      placeholder="Add editorial caption or wedding vow line..."
                      className="mt-5 w-full bg-transparent text-center text-xs italic tracking-wide focus:outline-none focus:underline"
                      style={{
                        color: activeTemplate.mutedTextHex,
                        fontFamily: SERIF_FONT,
                      }}
                    />
                  </motion.div>
                </AnimatePresence>
              </div>
            )}

            {/* Spread Controls */}
            {activeSpread && (
              <Card className="flex flex-wrap items-center justify-between gap-3 p-3.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  <LayoutGrid className="mr-1 h-4 w-4 text-slate-400" />
                  {LAYOUT_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() =>
                        updateSpread(activeSpreadIdx, { layout: opt.id })
                      }
                      className={`rounded-lg px-2.5 py-1 text-[11px] font-medium transition-colors ${
                        activeSpread.layout === opt.id
                          ? "bg-indigo-600 text-white"
                          : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => moveSpread(activeSpreadIdx, activeSpreadIdx - 1)}
                    disabled={activeSpreadIdx === 0}
                    className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100 disabled:opacity-30"
                    title="Move spread left"
                  >
                    <ArrowLeft className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => moveSpread(activeSpreadIdx, activeSpreadIdx + 1)}
                    disabled={activeSpreadIdx === album.spreads.length - 1}
                    className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100 disabled:opacity-30"
                    title="Move spread right"
                  >
                    <ArrowRight className="h-4 w-4" />
                  </button>
                  <button
                    onClick={addEmptySpread}
                    className="rounded-lg p-1.5 text-indigo-600 hover:bg-indigo-50"
                    title="Add spread"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => removeSpread(activeSpreadIdx)}
                    disabled={album.spreads.length <= 1}
                    className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50 disabled:opacity-30"
                    title="Delete spread"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </Card>
            )}

            {/* Natural-Language Editing Bar */}
            <Card className="p-4">
              <div className="flex gap-2">
                <Input
                  value={nlPrompt}
                  onChange={(e) => setNlPrompt(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") handleRunPrompt();
                  }}
                  placeholder='Instruct AI: "use fewer photos on this spread" or "switch to dark theme"...'
                  className="text-xs"
                />
                <Button size="sm" onClick={() => handleRunPrompt()}>
                  <Sparkles className="h-3.5 w-3.5" /> Apply
                </Button>
              </div>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {QUICK_PROMPTS.map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => handleRunPrompt(chip)}
                    className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-medium text-slate-600 hover:bg-indigo-50 hover:text-indigo-700"
                  >
                    {chip}
                  </button>
                ))}
              </div>
            </Card>

            {/* Spread Filmstrip */}
            <div className="flex gap-2.5 overflow-x-auto pb-2">
              {album.spreads.map((sp, idx) => (
                <button
                  key={sp.id}
                  type="button"
                  onClick={() => setActiveSpreadIdx(idx)}
                  className={`shrink-0 rounded-xl border p-2 text-left transition-all ${
                    idx === activeSpreadIdx
                      ? "border-indigo-600 bg-indigo-50 ring-1 ring-indigo-300"
                      : "border-slate-200 bg-white hover:border-slate-300"
                  }`}
                >
                  <div className="h-14 w-24 overflow-hidden rounded-lg bg-slate-100">
                    {sp.media_asset_ids[0] &&
                      mediaById.get(sp.media_asset_ids[0])?.thumbnail_url && (
                        <img
                          src={
                            mediaById.get(sp.media_asset_ids[0])
                              ?.thumbnail_url ?? ""
                          }
                          alt={sp.title}
                          className="h-full w-full object-cover"
                        />
                      )}
                  </div>
                  <p className="mt-1 text-[10px] font-semibold text-slate-700">
                    Spread {idx + 1} · {sp.media_asset_ids.length}p
                  </p>
                </button>
              ))}
            </div>
          </div>

          {/* Right: Cover Pick, Print Validation & Versions */}
          <div className="space-y-4 lg:col-span-4">
            {/* Cover Selection */}
            <Card className="p-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                AI Cover Selection
              </h3>
              {coverAsset?.thumbnail_url && (
                <div className="mt-3 aspect-[4/3] overflow-hidden rounded-xl border border-slate-200">
                  <img
                    src={coverAsset.thumbnail_url}
                    alt="Album Cover"
                    className="h-full w-full object-cover"
                  />
                </div>
              )}
              <p className="mt-2.5 text-[11px] leading-relaxed text-slate-600">
                {album.cover_reason ?? "Pick your favourite hero shot."}
              </p>
              <select
                value={album.cover_media_asset_id ?? ""}
                onChange={(e) =>
                  setAlbum({
                    ...album,
                    cover_media_asset_id: e.target.value,
                    cover_reason: "Manually selected by photographer.",
                  })
                }
                className="mt-2 w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-700"
              >
                {media.map((m) => (
                  <option key={m.id} value={m.id}>
                    Cover: {m.file_name}
                  </option>
                ))}
              </select>
            </Card>

            {/* Quality & Print Validation */}
            <Card className="p-4">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  AI Print Validation
                </h3>
                {issues.length === 0 ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                    <CheckCircle2 className="h-3 w-3" /> Print Ready
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-700">
                    <AlertTriangle className="h-3 w-3" /> {issues.length} flag(s)
                  </span>
                )}
              </div>
              <div className="mt-3 space-y-2 text-xs">
                {issues.length === 0 ? (
                  <p className="text-emerald-700">
                    No duplicates, empty spreads, or severe blur detected. Bleed margin ({ALBUM_SIZE_SPECS[album.album_size].bleedIn} in) verified.
                  </p>
                ) : (
                  issues.map((iss, i) => (
                    <div
                      key={i}
                      className={`rounded-lg p-2.5 text-[11px] ${
                        iss.severity === "error"
                          ? "bg-rose-50 text-rose-700 ring-1 ring-rose-200"
                          : "bg-amber-50 text-amber-800 ring-1 ring-amber-200"
                      }`}
                    >
                      {iss.message}
                    </div>
                  ))
                )}
                {issues.some((i) => i.code === "duplicate_photo" || i.code === "empty_spread") && (
                  <Button
                    size="sm"
                    variant="secondary"
                    className="mt-2 w-full"
                    onClick={handleAutoFixDuplicates}
                  >
                    <Sparkles className="h-3.5 w-3.5" /> Auto-remove duplicates
                  </Button>
                )}
              </div>
            </Card>

            {/* Version History */}
            <Card className="p-4">
              <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
                <History className="h-3.5 w-3.5" /> Version History
              </h3>
              <ul className="mt-3 space-y-2 text-xs">
                {album.version_history.slice(0, 6).map((v) => (
                  <li
                    key={v.version}
                    className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2"
                  >
                    <div>
                      <p className="font-semibold text-slate-800">
                        v{v.version} · {v.label}
                      </p>
                      <p className="text-[10px] text-slate-500">
                        {v.spread_count} spreads · {formatDateTime(v.saved_at)}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
