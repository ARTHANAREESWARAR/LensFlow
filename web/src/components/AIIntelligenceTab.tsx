"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Copy,
  Eye,
  EyeOff,
  Flag,
  Search,
  Sparkles,
  Users,
  XCircle,
} from "lucide-react";
import { Button, Card, Input } from "@/components/ui/primitives";
import { useAuth } from "@/lib/auth/AuthContext";
import { getRepositories } from "@/lib/repositories";
import { analyzeMediaAsset, assignDuplicateGroups } from "@/lib/ai/analyzer";
import type {
  AIResult,
  AIReviewStatus,
  ConsentRecord,
  EventQR,
  EventRecord,
  MatchReport,
  MediaAsset,
  QualityFlag,
  SceneCategory,
} from "@/lib/domain/types";
import { nowIso } from "@/lib/utils";

const SCENES: SceneCategory[] = [
  "Ceremony",
  "Reception",
  "Portraits",
  "Family",
  "Group",
  "Venue",
  "Candid",
];

const FLAG_LABELS: Record<QualityFlag, string> = {
  blur: "Blur risk",
  low_light: "Low light",
  overexposed: "Overexposed",
  low_resolution: "Low res",
  duplicate_candidate: "Similar burst",
  possible_closed_eyes: "Closed eyes?",
};

type FilterMode =
  | "all"
  | "top"
  | "flagged"
  | "duplicates"
  | "published"
  | "excluded";

export function AIIntelligenceTab({
  event,
  media,
  activeQr,
  onMediaStatusUpdated,
}: {
  event: EventRecord;
  media: MediaAsset[];
  activeQr: EventQR | null;
  onMediaStatusUpdated: (assetId: string) => void;
}) {
  const { activeStudio, profile, can } = useAuth();
  const [results, setResults] = useState<AIResult[]>([]);
  const [consents, setConsents] = useState<ConsentRecord[]>([]);
  const [reports, setReports] = useState<MatchReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [scanning, setScanning] = useState(false);
  const [scanProgress, setScanProgress] = useState<{ done: number; total: number } | null>(null);
  const [publishingBatch, setPublishingBatch] = useState(false);
  const [filter, setFilter] = useState<FilterMode>("all");
  const [search, setSearch] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const mediaById = useMemo(() => {
    const map = new Map<string, MediaAsset>();
    for (const m of media) map.set(m.id, m);
    return map;
  }, [media]);

  const collectionNameById = useMemo(() => {
    const map = new Map<string, string>();
    for (const c of event.collections) map.set(c.id, c.name);
    return map;
  }, [event.collections]);

  const loadData = useCallback(async () => {
    if (!activeStudio) return;
    setLoading(true);
    try {
      const repos = getRepositories();
      const [aiList, consentList, reportList] = await Promise.all([
        repos.aiResults.listByEvent(activeStudio.id, event.id),
        can("ai:review") || can("audit:view") || can("studio:manage")
          ? repos.consents.listByEvent(activeStudio.id, event.id).catch(() => [])
          : Promise.resolve([]),
        can("ai:review") || can("audit:view") || can("studio:manage")
          ? repos.matchReports.listByEvent(activeStudio.id, event.id).catch(() => [])
          : Promise.resolve([]),
      ]);
      if (aiList.length > 0 && activeQr) {
        // Auto-sync any already-published items into the active QR subcollection
        // so guests immediately see them without requiring manual republish.
        const publishedMediaIds = new Set(
          aiList.filter((r) => r.published_to_gallery).map((r) => r.media_asset_id)
        );
        if (publishedMediaIds.size > 0) {
          const existingPublic = await repos.gallery
            .listPublishedByQrToken(activeStudio.id, event.id, activeQr.token)
            .catch(() => []);
          const existingPublicIds = new Set(existingPublic.map((p) => p.media_asset_id));
          for (const item of aiList) {
            if (!publishedMediaIds.has(item.media_asset_id)) continue;
            if (existingPublicIds.has(item.media_asset_id)) continue;
            const asset = mediaById.get(item.media_asset_id);
            const thumbUrl = asset?.thumbnail_url || asset?.download_url;
            if (!asset || !thumbUrl) continue;
            const isInline = thumbUrl.startsWith("data:");
            await repos.gallery
              .publishItem({
                id: `${event.id}_${asset.id}`,
                studio_id: activeStudio.id,
                event_id: event.id,
                qr_token: activeQr.token,
                media_asset_id: asset.id,
                collection_id: asset.collection_id,
                collection_name:
                  collectionNameById.get(asset.collection_id) ?? "Highlights",
                file_name: asset.file_name,
                thumbnail_url: thumbUrl,
                download_url:
                  activeQr.access_policy.allow_downloads && !isInline
                    ? asset.download_url || thumbUrl
                    : undefined,
                suggested_scene: item.suggested_scene,
                tags: item.tags,
                quality_score: item.quality_score,
                estimated_faces: item.estimated_faces,
                published_at: nowIso(),
              })
              .catch(() => {});
          }
        }
      }
      setResults(
        aiList.filter((item) => mediaById.has(item.media_asset_id))
      );
      setConsents(consentList);
      setReports(reportList);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load AI scan results.");
    } finally {
      setLoading(false);
    }
  }, [activeStudio, event.id, can, activeQr, mediaById, collectionNameById]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleRunScan = async () => {
    if (!activeStudio || !profile || media.length === 0) return;
    setError(null);
    setNotice(null);
    setScanning(true);
    setScanProgress({ done: 0, total: media.length });

    try {
      const repos = getRepositories();
      const rawResults: AIResult[] = [];

      for (let i = 0; i < media.length; i++) {
        const asset = media[i];
        const colName = collectionNameById.get(asset.collection_id);
        const existing = results.find((r) => r.media_asset_id === asset.id);
        const analyzed = await analyzeMediaAsset({ asset, collectionName: colName });

        // Preserve photographer overrides if re-scanning
        if (existing) {
          analyzed.review_status = existing.review_status;
          analyzed.published_to_gallery = existing.published_to_gallery;
          analyzed.rank_override = existing.rank_override;
          analyzed.notes = existing.notes;
        }

        rawResults.push(analyzed);
        setScanProgress({ done: i + 1, total: media.length });
      }

      const grouped = assignDuplicateGroups(rawResults);
      for (const item of grouped) {
        await repos.aiResults.upsert(item);
        const asset = mediaById.get(item.media_asset_id);
        if (asset && asset.status !== "ready") {
          await repos.media.updateStatus(asset.id, "ready").catch(() => {});
          onMediaStatusUpdated(asset.id);
        }
      }

      await repos.auditLogs.log({
        studio_id: activeStudio.id,
        event_id: event.id,
        actor_user_id: profile.id,
        actor_name: profile.display_name,
        action: "ai.scan_completed",
        target_type: "event",
        target_id: event.id,
        metadata: { scanned_count: grouped.length },
      });

      setResults(grouped.sort((a, b) => b.quality_score - a.quality_score));
      setNotice(
        `AI scan complete across ${grouped.length} photo(s). Review flags & publish approved images to the guest gallery.`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "AI scan failed.");
    } finally {
      setScanning(false);
      setScanProgress(null);
    }
  };

  const handleUpdateReview = async (
    item: AIResult,
    patch: { review_status?: AIReviewStatus; suggested_scene?: SceneCategory }
  ) => {
    if (!activeStudio || !profile) return;
    setError(null);
    try {
      const repos = getRepositories();
      await repos.aiResults.updateReview(item.id, patch);
      await repos.auditLogs.log({
        studio_id: activeStudio.id,
        event_id: event.id,
        actor_user_id: profile.id,
        actor_name: profile.display_name,
        action: "ai.review_updated",
        target_type: "ai_result",
        target_id: item.id,
        metadata: {
          status: patch.review_status ?? item.review_status,
          scene: patch.suggested_scene ?? item.suggested_scene,
        },
      });
      setResults((prev) =>
        prev.map((r) => (r.id === item.id ? { ...r, ...patch, updated_at: nowIso() } : r))
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update review.");
    }
  };

  const handleTogglePublish = async (item: AIResult) => {
    if (!activeStudio || !profile) return;
    setError(null);
    setNotice(null);
    const asset = mediaById.get(item.media_asset_id);
    if (!asset) return;

    const willPublish = !item.published_to_gallery;
    if (willPublish && !activeQr) {
      setError("Generate an active Guest QR code in the 'Guest QR Access' tab before publishing.");
      return;
    }

    try {
      const repos = getRepositories();
      if (willPublish && activeQr) {
        const thumbUrl = asset.thumbnail_url || asset.download_url;
        if (!thumbUrl) {
          setError("This media item does not have a valid image URL yet.");
          return;
        }
        const isInline = thumbUrl.startsWith("data:");
        await repos.gallery.publishItem({
          id: `${event.id}_${asset.id}`,
          studio_id: activeStudio.id,
          event_id: event.id,
          qr_token: activeQr.token,
          media_asset_id: asset.id,
          collection_id: asset.collection_id,
          collection_name:
            collectionNameById.get(asset.collection_id) ?? "Highlights",
          file_name: asset.file_name,
          thumbnail_url: thumbUrl,
          download_url:
            activeQr.access_policy.allow_downloads && !isInline
              ? asset.download_url || thumbUrl
              : undefined,
          suggested_scene: item.suggested_scene,
          tags: item.tags,
          quality_score: item.quality_score,
          estimated_faces: item.estimated_faces,
          published_at: nowIso(),
        });
        await repos.aiResults.updateReview(item.id, {
          review_status: "approved",
          published_to_gallery: true,
        });
        await repos.auditLogs.log({
          studio_id: activeStudio.id,
          event_id: event.id,
          actor_user_id: profile.id,
          actor_name: profile.display_name,
          action: "gallery.published",
          target_type: "gallery_item",
          target_id: asset.id,
        });
        setResults((prev) =>
          prev.map((r) =>
            r.id === item.id
              ? { ...r, review_status: "approved", published_to_gallery: true }
              : r
          )
        );
      } else {
        await repos.gallery.unpublishItem(event.id, asset.id, activeQr?.token);
        await repos.aiResults.updateReview(item.id, {
          published_to_gallery: false,
        });
        await repos.auditLogs.log({
          studio_id: activeStudio.id,
          event_id: event.id,
          actor_user_id: profile.id,
          actor_name: profile.display_name,
          action: "gallery.unpublished",
          target_type: "gallery_item",
          target_id: asset.id,
        });
        setResults((prev) =>
          prev.map((r) =>
            r.id === item.id ? { ...r, published_to_gallery: false } : r
          )
        );
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update gallery publishing.");
    }
  };

  const handlePublishAll = async () => {
    if (!activeQr) {
      setError("Generate an active Guest QR code first before publishing.");
      return;
    }
    const candidates = results.filter(
      (r) => r.review_status !== "excluded" && !r.published_to_gallery
    );
    if (candidates.length === 0) {
      setNotice("All non-excluded photos are already published live!");
      return;
    }
    setPublishingBatch(true);
    try {
      for (const item of candidates) {
        await handleTogglePublish(item);
      }
      setNotice(`Published ${candidates.length} photo(s) live to the guest gallery.`);
    } finally {
      setPublishingBatch(false);
    }
  };

  const handleReportStatus = async (
    report: MatchReport,
    status: MatchReport["status"]
  ) => {
    try {
      await getRepositories().matchReports.updateStatus(report.id, status);
      setReports((prev) =>
        prev.map((r) => (r.id === report.id ? { ...r, status } : r))
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update report.");
    }
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return results.filter((r) => {
      const asset = mediaById.get(r.media_asset_id);
      if (filter === "top" && r.quality_score < 75) return false;
      if (filter === "flagged" && r.quality_flags.length === 0 && r.review_status !== "flagged")
        return false;
      if (filter === "duplicates" && !r.duplicate_group_id) return false;
      if (filter === "published" && !r.published_to_gallery) return false;
      if (filter === "excluded" && r.review_status !== "excluded") return false;
      if (q) {
        const hay = `${asset?.file_name ?? ""} ${r.suggested_scene} ${r.tags.join(" ")}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [results, filter, search, mediaById]);

  const avgScore = results.length
    ? Math.round(
        results.reduce((sum, r) => sum + r.quality_score, 0) / results.length
      )
    : 0;
  const flaggedCount = results.filter(
    (r) => r.quality_flags.length > 0 || r.review_status === "flagged"
  ).length;
  const dupGroups = new Set(
    results.map((r) => r.duplicate_group_id).filter(Boolean)
  ).size;
  const unpublishedCount = results.filter(
    (r) => r.review_status !== "excluded" && !r.published_to_gallery
  ).length;
  const publishedCount = results.filter((r) => r.published_to_gallery).length;

  return (
    <div className="mt-6 space-y-6">
      {/* Control Banner */}
      <Card className="flex flex-wrap items-center justify-between gap-4 border-indigo-100 bg-indigo-50/40 p-5">
        <div>
          <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <Sparkles className="h-4 w-4 text-indigo-600" /> AI Photo Intelligence
          </h2>
          <p className="mt-1 text-xs text-slate-600">
            Scans sharpness/blur, exposure, resolution, duplicate bursts, scene tags &amp; ranking. Originals remain untouched — you approve what goes live.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {can("galleries:publish") && results.length > 0 && (
            <Button
              variant="secondary"
              size="sm"
              disabled={publishingBatch || scanning || unpublishedCount === 0}
              onClick={handlePublishAll}
            >
              <Eye className="h-3.5 w-3.5" />
              {publishingBatch
                ? "Publishing..."
                : unpublishedCount > 0
                ? `Publish All (${unpublishedCount})`
                : "All Live"}
            </Button>
          )}
          <Button
            size="sm"
            disabled={scanning || media.length === 0}
            onClick={handleRunScan}
          >
            <Sparkles className="h-3.5 w-3.5" />
            {scanning && scanProgress
              ? `Scanning ${scanProgress.done}/${scanProgress.total}...`
              : results.length > 0
              ? "Re-run AI Scan"
              : "Run AI Scan"}
          </Button>
        </div>
      </Card>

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

      {/* KPI Strip */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {[
          { label: "Scanned", value: `${results.length}/${media.length}` },
          { label: "Avg Quality", value: results.length ? `${avgScore}/100` : "—" },
          { label: "Needs Review", value: String(flaggedCount) },
          { label: "Duplicate Groups", value: String(dupGroups) },
          { label: "Published Live", value: String(publishedCount) },
        ].map((kpi) => (
          <Card key={kpi.label} className="p-4">
            <p className="text-[11px] font-medium text-slate-500">{kpi.label}</p>
            <p className="mt-1 text-xl font-bold text-slate-900">{kpi.value}</p>
          </Card>
        ))}
      </div>

      {/* Filters & Search */}
      {results.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: "all", label: "All" },
                { id: "top", label: "Top Ranked" },
                { id: "flagged", label: "Needs Review" },
                { id: "duplicates", label: "Duplicates" },
                { id: "published", label: "Published" },
                { id: "excluded", label: "Excluded" },
              ] as { id: FilterMode; label: string }[]
            ).map((chip) => (
              <button
                key={chip.id}
                onClick={() => setFilter(chip.id)}
                className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                  filter === chip.id
                    ? "bg-indigo-600 text-white"
                    : "bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50"
                }`}
              >
                {chip.label}
              </button>
            ))}
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search tags, scene, file..."
              className="pl-8 py-1.5 text-xs"
            />
          </div>
        </div>
      )}

      {/* Results Grid */}
      {loading ? (
        <Card className="p-8 text-center text-sm text-slate-500">
          Loading AI analysis...
        </Card>
      ) : media.length === 0 ? (
        <Card className="p-10 text-center text-sm text-slate-500">
          Upload event photos in the <strong>Media Library</strong> tab first, then run an AI scan.
        </Card>
      ) : results.length === 0 ? (
        <Card className="p-10 text-center">
          <Sparkles className="mx-auto h-8 w-8 text-indigo-300" />
          <p className="mt-3 text-sm font-semibold text-slate-900">
            Ready to scan {media.length} photo(s)
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Click <strong>Run AI Scan</strong> above to analyze quality, duplicates, scenes, and smart tags.
          </p>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((item) => {
            const asset = mediaById.get(item.media_asset_id);
            return (
              <Card key={item.id} className="overflow-hidden">
                <div className="relative aspect-[4/3] bg-slate-100">
                  {asset?.thumbnail_url ? (
                    <img
                      src={asset.thumbnail_url}
                      alt={asset.file_name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-xs text-slate-400">
                      Preview unavailable
                    </div>
                  )}
                  <span
                    className={`absolute left-2.5 top-2.5 rounded-full px-2.5 py-0.5 text-[11px] font-bold shadow-sm ${
                      item.quality_score >= 75
                        ? "bg-emerald-600 text-white"
                        : item.quality_score >= 50
                        ? "bg-amber-500 text-white"
                        : "bg-rose-600 text-white"
                    }`}
                  >
                    Score {item.quality_score}
                  </span>
                  {item.published_to_gallery && (
                    <span className="absolute right-2.5 top-2.5 rounded-full bg-indigo-600 px-2 py-0.5 text-[10px] font-semibold text-white shadow-sm">
                      LIVE
                    </span>
                  )}
                </div>

                <div className="space-y-2.5 p-3.5">
                  <div className="flex items-start justify-between gap-2">
                    <p className="truncate text-xs font-semibold text-slate-900">
                      {asset?.file_name ?? item.media_asset_id.slice(0, 8)}
                    </p>
                    <span className="text-[10px] text-slate-400 shrink-0">
                      {item.resolution_width}×{item.resolution_height}
                    </span>
                  </div>

                  {/* Metrics */}
                  <div className="flex gap-3 text-[11px] text-slate-600">
                    <span>Sharp: <strong>{item.sharpness_score}</strong></span>
                    <span>Light: <strong>{item.exposure_score}</strong></span>
                    <span className="inline-flex items-center gap-0.5">
                      <Users className="h-3 w-3" /> ~{item.estimated_faces}
                    </span>
                  </div>

                  {/* Flags */}
                  {item.quality_flags.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {item.quality_flags.map((flag) => (
                        <span
                          key={flag}
                          className="inline-flex items-center gap-1 rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-medium text-amber-800 ring-1 ring-amber-200"
                        >
                          <AlertTriangle className="h-2.5 w-2.5" />
                          {FLAG_LABELS[flag]}
                        </span>
                      ))}
                      {item.duplicate_group_id && (
                        <span className="inline-flex items-center gap-1 rounded bg-violet-50 px-1.5 py-0.5 text-[10px] font-medium text-violet-700 ring-1 ring-violet-200">
                          <Copy className="h-2.5 w-2.5" />
                          {item.duplicate_group_id}
                        </span>
                      )}
                    </div>
                  )}

                  {/* Scene selector */}
                  <div className="flex items-center gap-2">
                    <select
                      value={item.suggested_scene}
                      onChange={(e) =>
                        handleUpdateReview(item, {
                          suggested_scene: e.target.value as SceneCategory,
                        })
                      }
                      className="flex-1 rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-medium text-slate-700"
                    >
                      {SCENES.map((s) => (
                        <option key={s} value={s}>
                          Scene: {s}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Tags */}
                  <div className="flex flex-wrap gap-1">
                    {item.tags.slice(0, 5).map((tag) => (
                      <span
                        key={tag}
                        className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] text-slate-600"
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>

                  {/* Review Actions */}
                  <div className="flex flex-wrap items-center gap-1.5 border-t border-slate-100 pt-2.5">
                    <button
                      onClick={() =>
                        handleUpdateReview(item, { review_status: "approved" })
                      }
                      className={`inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] font-medium ${
                        item.review_status === "approved"
                          ? "bg-emerald-600 text-white"
                          : "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                      }`}
                    >
                      <CheckCircle2 className="h-3 w-3" /> Approve
                    </button>
                    <button
                      onClick={() =>
                        handleUpdateReview(item, { review_status: "flagged" })
                      }
                      className={`inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] font-medium ${
                        item.review_status === "flagged"
                          ? "bg-amber-500 text-white"
                          : "bg-amber-50 text-amber-700 hover:bg-amber-100"
                      }`}
                    >
                      <Flag className="h-3 w-3" /> Flag
                    </button>
                    <button
                      onClick={() =>
                        handleUpdateReview(item, { review_status: "excluded" })
                      }
                      className={`inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] font-medium ${
                        item.review_status === "excluded"
                          ? "bg-rose-600 text-white"
                          : "bg-rose-50 text-rose-700 hover:bg-rose-100"
                      }`}
                    >
                      <XCircle className="h-3 w-3" /> Exclude
                    </button>
                    <button
                      onClick={() => handleTogglePublish(item)}
                      className={`ml-auto inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] font-semibold ${
                        item.published_to_gallery
                          ? "bg-slate-200 text-slate-700 hover:bg-slate-300"
                          : "bg-indigo-600 text-white hover:bg-indigo-700"
                      }`}
                    >
                      {item.published_to_gallery ? (
                        <>
                          <EyeOff className="h-3 w-3" /> Unpublish
                        </>
                      ) : (
                        <>
                          <Eye className="h-3 w-3" /> Publish
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Privacy Consent & Guest Match Reports */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card className="p-5">
          <h3 className="text-sm font-semibold text-slate-900">
            Biometric Consent Records ({consents.length})
          </h3>
          <p className="mt-1 text-xs text-slate-500">
            Event-scoped consents logged when guests opt into selfie matching.
          </p>
          {consents.length === 0 ? (
            <p className="mt-3 text-xs text-slate-400">No consents recorded yet.</p>
          ) : (
            <ul className="mt-3 space-y-1.5 text-xs text-slate-600">
              {consents.slice(0, 6).map((c) => (
                <li
                  key={c.id}
                  className="flex items-center justify-between rounded bg-slate-50 px-2.5 py-1.5"
                >
                  <span>Session {c.guest_session_id.slice(0, 8)}…</span>
                  <span className="font-medium text-emerald-700">
                    {c.consent_given ? `Opted in (${c.retention_days}d)` : "Withdrawn"}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="p-5">
          <h3 className="text-sm font-semibold text-slate-900">
            Guest Match &amp; Removal Reports ({reports.length})
          </h3>
          <p className="mt-1 text-xs text-slate-500">
            Review incorrect matches or photo removal requests from guests.
          </p>
          {reports.length === 0 ? (
            <p className="mt-3 text-xs text-slate-400">No reports submitted.</p>
          ) : (
            <ul className="mt-3 space-y-2 text-xs">
              {reports.slice(0, 6).map((rep) => (
                <li
                  key={rep.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded bg-slate-50 px-3 py-2"
                >
                  <div>
                    <span className="font-semibold capitalize text-slate-800">
                      {rep.reason.replace("_", " ")}
                    </span>
                    <span className="ml-2 text-slate-500">
                      Asset {rep.media_asset_id.slice(0, 6)}…
                    </span>
                  </div>
                  <select
                    value={rep.status}
                    onChange={(e) =>
                      handleReportStatus(rep, e.target.value as MatchReport["status"])
                    }
                    className="rounded border border-slate-200 bg-white px-2 py-0.5 text-[11px]"
                  >
                    <option value="open">Open</option>
                    <option value="reviewed">Reviewed</option>
                    <option value="resolved">Resolved</option>
                  </select>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}
