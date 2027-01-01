"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  ImagePlus,
  Maximize2,
  Minimize2,
  X,
} from "lucide-react";
import type {
  AlbumProject,
  AlbumSpread,
  EventRecord,
  MediaAsset,
} from "@/lib/domain/types";
import {
  extractMonogram,
  getMosaicBlueprint,
  resolveTemplateSpec,
  type AlbumTemplateSpec,
  type DecorationStyle,
} from "@/lib/album/engine";

interface FlipBookAlbumViewerProps {
  album: AlbumProject;
  event: EventRecord;
  studioName: string;
  media: MediaAsset[];
  mediaById: Map<string, MediaAsset>;
  /** 0 = Closed Front Cover, 1..N = Inner Spreads, N+1 = Closed Back Cover */
  viewIndex: number;
  onViewIndexChange: (index: number) => void;
  showBleedGuides?: boolean;
  /** Called when user clicks a photo slot inside the book to swap it */
  onSwapSlot?: (spreadIndex: number, slotIndex: number, newAssetId: string) => void;
}

const SERIF_FONT = 'Georgia, "Times New Roman", serif';
const FLIP_DURATION_MS = 680;

function DecorationOverlay({
  decoration,
  accentHex,
  borderHex,
}: {
  decoration: DecorationStyle;
  accentHex: string;
  borderHex: string;
}) {
  if (decoration === "gold_filigree" || decoration === "linen_double") {
    return (
      <div className="pointer-events-none absolute inset-0 z-20">
        <div
          className="absolute inset-1.5 rounded-[2px] border"
          style={{ borderColor: `${borderHex}AA` }}
        />
        <span
          className="absolute left-2 top-2 h-3.5 w-3.5 border-l-2 border-t-2"
          style={{ borderColor: accentHex }}
        />
        <span
          className="absolute right-2 top-2 h-3.5 w-3.5 border-r-2 border-t-2"
          style={{ borderColor: accentHex }}
        />
        <span
          className="absolute bottom-2 left-2 h-3.5 w-3.5 border-b-2 border-l-2"
          style={{ borderColor: accentHex }}
        />
        <span
          className="absolute bottom-2 right-2 h-3.5 w-3.5 border-b-2 border-r-2"
          style={{ borderColor: accentHex }}
        />
      </div>
    );
  }
  if (decoration === "royal_arch") {
    return (
      <div className="pointer-events-none absolute inset-0 z-20">
        <div
          className="absolute inset-1 border-2"
          style={{ borderColor: `${accentHex}55` }}
        />
        <div
          className="absolute inset-2 border"
          style={{ borderColor: `${borderHex}88` }}
        />
      </div>
    );
  }
  if (decoration === "confetti_dots") {
    return (
      <div className="pointer-events-none absolute inset-0 z-20 overflow-hidden">
        {[
          "left-[4%] top-[6%]",
          "left-[18%] top-[3%]",
          "right-[12%] top-[5%]",
          "right-[4%] top-[14%]",
          "left-[3%] bottom-[8%]",
          "left-[24%] bottom-[3%]",
          "right-[18%] bottom-[4%]",
          "right-[5%] bottom-[12%]",
        ].map((pos, idx) => (
          <span
            key={idx}
            className={`absolute h-2 w-2 rounded-full opacity-75 ${pos}`}
            style={{
              backgroundColor: idx % 2 === 0 ? accentHex : borderHex,
            }}
          />
        ))}
      </div>
    );
  }
  if (decoration === "starlight") {
    return (
      <div className="pointer-events-none absolute inset-0 z-20 overflow-hidden">
        {[
          "left-[5%] top-[8%]",
          "right-[6%] top-[9%]",
          "left-[14%] bottom-[7%]",
          "right-[12%] bottom-[8%]",
        ].map((pos, idx) => (
          <span
            key={idx}
            className={`absolute text-xs opacity-80 ${pos}`}
            style={{ color: accentHex }}
          >
            ✦
          </span>
        ))}
      </div>
    );
  }
  if (decoration === "floral_corner") {
    return (
      <div className="pointer-events-none absolute inset-0 z-20">
        <svg
          className="absolute left-1.5 top-1.5 h-8 w-8 opacity-75"
          viewBox="0 0 36 36"
          fill="none"
        >
          <path
            d="M2 24C2 12 12 2 24 2M8 22C8 14 14 8 22 8"
            stroke={accentHex}
            strokeWidth="1.5"
          />
          <circle cx="6" cy="6" r="2.2" fill={borderHex} />
        </svg>
        <svg
          className="absolute bottom-1.5 right-1.5 h-8 w-8 rotate-180 opacity-75"
          viewBox="0 0 36 36"
          fill="none"
        >
          <path
            d="M2 24C2 12 12 2 24 2M8 22C8 14 14 8 22 8"
            stroke={accentHex}
            strokeWidth="1.5"
          />
          <circle cx="6" cy="6" r="2.2" fill={borderHex} />
        </svg>
      </div>
    );
  }
  if (decoration === "film_border") {
    return (
      <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex h-2.5 items-center justify-around bg-black/55 px-2">
        {Array.from({ length: 18 }).map((_, i) => (
          <span key={i} className="h-1 w-2 rounded-[1px] bg-white/55" />
        ))}
      </div>
    );
  }
  return null;
}

/**
 * Renders an entire Karizma 12×6 panoramic flush-mount spread surface.
 * Used both flat and clipped across Left/Right 3D folding leaves so images that
 * cross the center spine crease align with zero seam gap.
 */
function SpreadSurface({
  spread,
  spreadIndex,
  totalSpreads,
  template,
  mediaById,
  showBleedGuides,
  interactive,
  onSlotClick,
}: {
  spread: AlbumSpread;
  spreadIndex: number;
  totalSpreads: number;
  template: AlbumTemplateSpec;
  mediaById: Map<string, MediaAsset>;
  showBleedGuides?: boolean;
  interactive?: boolean;
  onSlotClick?: (spreadIndex: number, slotIndex: number) => void;
}) {
  const bp = getMosaicBlueprint(spread.mosaic_id);
  const gapPx = Math.max(2, Math.min(8, template.gutterPx));
  const padPx = Math.max(6, Math.min(18, template.paddingPx));

  return (
    <div
      className="relative h-full w-full select-none overflow-hidden"
      style={{
        backgroundColor: template.bgHex,
        padding: `${padPx}px`,
      }}
    >
      {/* Crisp inner flush-mount backing */}
      <div
        className="relative grid h-full w-full"
        style={{
          backgroundColor: template.gutterHex,
          gridTemplateColumns: "repeat(12, minmax(0, 1fr))",
          gridTemplateRows: "repeat(6, minmax(0, 1fr))",
          gap: `${gapPx}px`,
          padding: `${gapPx}px`,
        }}
      >
        {bp.slots.map((slot, slotIdx) => {
          const assetId =
            spread.media_asset_ids[
              slotIdx % Math.max(1, spread.media_asset_ids.length)
            ];
          const asset = assetId ? mediaById.get(assetId) : undefined;
          const src = asset?.thumbnail_url || asset?.download_url;
          const radiusClass = slot.circle
            ? "rounded-full"
            : slot.archTop
            ? "rounded-t-full"
            : "rounded-[1px]";

          return (
            <div
              key={`${spread.id}-${slotIdx}`}
              onClick={
                interactive && onSlotClick
                  ? (e) => {
                      e.stopPropagation();
                      onSlotClick(spreadIndex, slotIdx);
                    }
                  : undefined
              }
              className={`group relative h-full w-full overflow-hidden bg-black/10 ${radiusClass} ${
                interactive ? "cursor-pointer" : ""
              }`}
              style={{
                gridColumn: `${slot.col} / span ${slot.colSpan}`,
                gridRow: `${slot.row} / span ${slot.rowSpan}`,
              }}
            >
              {src ? (
                <img
                  src={src}
                  alt={asset?.file_name ?? `Slot ${slotIdx + 1}`}
                  draggable={false}
                  className="h-full w-full object-cover object-[center_22%] transition-transform duration-300 group-hover:scale-[1.03]"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-[10px] text-slate-400">
                  Empty
                </div>
              )}

              {interactive && (
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/0 opacity-0 transition-all group-hover:bg-black/40 group-hover:opacity-100">
                  <span className="inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 text-[10px] font-semibold text-slate-900 shadow">
                    <ImagePlus className="h-3 w-3" /> Swap
                  </span>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Occasion Decoration */}
      <DecorationOverlay
        decoration={template.decoration}
        accentHex={template.accentHex}
        borderHex={template.borderHex}
      />

      {/* Optional Caption Ribbon */}
      {spread.show_caption_ribbon && spread.title && (
        <div className="pointer-events-none absolute inset-x-0 bottom-4 z-30 flex justify-center">
          <div
            className="rounded-sm border px-5 py-1 text-xs font-medium tracking-wider shadow-lg backdrop-blur-sm sm:text-sm"
            style={{
              backgroundColor: `${template.bgHex}EB`,
              borderColor: template.accentHex,
              color: template.textHex,
              fontFamily: SERIF_FONT,
            }}
          >
            {spread.title}
          </div>
        </div>
      )}

      {/* Subtle Slide Number Stamp */}
      <div
        className="pointer-events-none absolute bottom-1.5 right-3 z-30 text-[9px] font-semibold uppercase tracking-[0.2em] opacity-75"
        style={{ color: template.mutedHex }}
      >
        {String(spreadIndex + 1).padStart(2, "0")} /{" "}
        {String(totalSpreads).padStart(2, "0")}
      </div>

      {/* Bleed Safe-Area Guide */}
      {showBleedGuides && (
        <div
          className="pointer-events-none absolute inset-2 z-30 border border-dashed"
          style={{ borderColor: `${template.accentHex}85` }}
        />
      )}
    </div>
  );
}

/** Clips the left 50% or right 50% of a full panoramic spread cleanly. */
function HalfSpread({
  side,
  spread,
  spreadIndex,
  totalSpreads,
  template,
  mediaById,
  showBleedGuides,
  interactive,
  onSlotClick,
}: {
  side: "left" | "right";
  spread: AlbumSpread;
  spreadIndex: number;
  totalSpreads: number;
  template: AlbumTemplateSpec;
  mediaById: Map<string, MediaAsset>;
  showBleedGuides?: boolean;
  interactive?: boolean;
  onSlotClick?: (spreadIndex: number, slotIndex: number) => void;
}) {
  return (
    <div className="relative h-full w-full overflow-hidden">
      <div
        className="absolute top-0 h-full w-[200%]"
        style={{ left: side === "left" ? "0%" : "-100%" }}
      >
        <SpreadSurface
          spread={spread}
          spreadIndex={spreadIndex}
          totalSpreads={totalSpreads}
          template={template}
          mediaById={mediaById}
          showBleedGuides={showBleedGuides}
          interactive={interactive}
          onSlotClick={onSlotClick}
        />
      </div>
      {/* Curved layflat spine shading toward center crease */}
      <div
        className="pointer-events-none absolute inset-y-0 z-30 w-10"
        style={{
          [side === "left" ? "right" : "left"]: 0,
          background:
            side === "left"
              ? "linear-gradient(to right, transparent, rgba(0,0,0,0.04) 55%, rgba(0,0,0,0.18) 96%, rgba(0,0,0,0.28))"
              : "linear-gradient(to left, transparent, rgba(0,0,0,0.04) 55%, rgba(0,0,0,0.18) 96%, rgba(0,0,0,0.28))",
        }}
      />
    </div>
  );
}

/** Front Cover Face (hardcover linen board with foil trim & inset cover photo). */
function FrontCoverFace({
  album,
  event,
  studioName,
  template,
  coverSrc,
}: {
  album: AlbumProject;
  event: EventRecord;
  studioName: string;
  template: AlbumTemplateSpec;
  coverSrc?: string;
}) {
  const monogram = extractMonogram(event.name);
  return (
    <div
      className="relative flex h-full w-full flex-col items-center justify-between overflow-hidden p-5 text-center sm:p-7"
      style={{
        backgroundColor: template.coverHex,
        backgroundImage:
          "radial-gradient(circle at 30% 20%, rgba(255,255,255,0.12), transparent 55%), repeating-linear-gradient(45deg, rgba(255,255,255,0.018) 0px, rgba(255,255,255,0.018) 2px, transparent 2px, transparent 5px)",
      }}
    >
      {/* Left cloth binding hinge */}
      <div className="pointer-events-none absolute inset-y-0 left-0 w-5 bg-gradient-to-r from-black/45 via-black/15 to-transparent" />
      <div className="pointer-events-none absolute inset-y-0 left-5 w-px bg-white/15" />

      {/* Foil Double Border */}
      <div
        className="pointer-events-none absolute inset-3 rounded-[2px] border"
        style={{ borderColor: `${template.borderHex}B0` }}
      />
      <div
        className="pointer-events-none absolute inset-4 rounded-[1px] border"
        style={{ borderColor: `${template.borderHex}55` }}
      />

      <div className="relative z-10 mt-1">
        <p
          className="text-[9px] font-semibold uppercase tracking-[0.34em]"
          style={{ color: template.borderHex }}
        >
          {template.category} Edition · {album.spreads.length} Spreads
        </p>
        <div
          className="mx-auto mt-1.5 inline-flex h-8 w-8 items-center justify-center rounded-full border text-[10px] font-bold tracking-wider text-white/95"
          style={{ borderColor: `${template.borderHex}BB`, fontFamily: SERIF_FONT }}
        >
          {monogram}
        </div>
      </div>

      {/* Inset Framed Cover Photo */}
      <div className="relative z-10 my-2 h-[54%] w-[78%] overflow-hidden rounded-[2px] bg-white p-1.5 shadow-2xl">
        {coverSrc ? (
          <img
            src={coverSrc}
            alt="Album Cover"
            draggable={false}
            className="h-full w-full object-cover object-[center_20%]"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-slate-900 text-xs text-slate-400">
            Cover Photo
          </div>
        )}
      </div>

      <div className="relative z-10 mb-1">
        <h3
          className="text-lg font-medium tracking-wide text-amber-50 sm:text-xl"
          style={{ fontFamily: SERIF_FONT }}
        >
          {event.name}
        </h3>
        <p
          className="mt-0.5 text-[9px] uppercase tracking-[0.26em]"
          style={{ color: template.borderHex }}
        >
          {studioName} · {template.name}
        </p>
      </div>
    </div>
  );
}

/** Back Cover Face. */
function BackCoverFace({
  studioName,
  template,
}: {
  studioName: string;
  template: AlbumTemplateSpec;
}) {
  return (
    <div
      className="relative flex h-full w-full flex-col items-center justify-center overflow-hidden p-6 text-center"
      style={{
        backgroundColor: template.coverHex,
        backgroundImage:
          "radial-gradient(circle at 70% 80%, rgba(255,255,255,0.08), transparent 55%), repeating-linear-gradient(45deg, rgba(255,255,255,0.018) 0px, rgba(255,255,255,0.018) 2px, transparent 2px, transparent 5px)",
      }}
    >
      <div
        className="pointer-events-none absolute inset-4 rounded-[2px] border"
        style={{ borderColor: `${template.borderHex}80` }}
      />
      <p
        className="text-sm font-medium tracking-[0.18em] text-amber-50"
        style={{ fontFamily: SERIF_FONT }}
      >
        {studioName}
      </p>
      <p
        className="mt-1.5 text-[9px] uppercase tracking-[0.3em]"
        style={{ color: template.borderHex }}
      >
        Handcrafted Flush-Mount Album
      </p>
      <p className="mt-4 text-[10px] text-white/50">
        Designed with LensFlow AI Studio
      </p>
    </div>
  );
}

export function FlipBookAlbumViewer({
  album,
  event,
  studioName,
  media,
  mediaById,
  viewIndex,
  onViewIndexChange,
  showBleedGuides = false,
  onSwapSlot,
}: FlipBookAlbumViewerProps) {
  const template = resolveTemplateSpec(album.template_id);
  const totalSpreads = album.spreads.length;
  const maxView = totalSpreads + 1; // 0=FrontCover, 1..N=Spreads, N+1=BackCover

  const [isFullscreen, setIsFullscreen] = useState(false);
  const [swapTarget, setSwapTarget] = useState<{
    spreadIndex: number;
    slotIndex: number;
  } | null>(null);

  // 3D Turning leaf state: animates smoothly between fromView and toView
  const [turnAnim, setTurnAnim] = useState<{
    from: number;
    to: number;
    dir: "next" | "prev";
    active: boolean;
  } | null>(null);

  const dragStartX = useRef<number | null>(null);
  const coverAsset = album.cover_media_asset_id
    ? mediaById.get(album.cover_media_asset_id)
    : media[0];
  const coverSrc = coverAsset?.thumbnail_url || coverAsset?.download_url;

  const triggerTurn = useCallback(
    (target: number) => {
      const clamped = Math.max(0, Math.min(maxView, target));
      if (clamped === viewIndex || turnAnim) return;

      // Jump directly if jumping > 1 spread via scrubber to keep it snappy
      if (Math.abs(clamped - viewIndex) > 1) {
        onViewIndexChange(clamped);
        return;
      }

      const dir = clamped > viewIndex ? "next" : "prev";
      setTurnAnim({ from: viewIndex, to: clamped, dir, active: false });

      // Two rAF ticks ensure the browser commits the starting angle before CSS transitions
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          setTurnAnim((prev) => (prev ? { ...prev, active: true } : null));
        });
      });

      window.setTimeout(() => {
        onViewIndexChange(clamped);
        setTurnAnim(null);
      }, FLIP_DURATION_MS + 40);
    },
    [maxView, viewIndex, turnAnim, onViewIndexChange]
  );

  // Keyboard arrow navigation
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) {
        return;
      }
      if (e.key === "ArrowRight") triggerTurn(viewIndex + 1);
      if (e.key === "ArrowLeft") triggerTurn(viewIndex - 1);
      if (e.key === "Escape" && isFullscreen) setIsFullscreen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [triggerTurn, viewIndex, isFullscreen]);

  // Compute physical paper stack thickness left vs right
  const openRatio = totalSpreads > 0 ? Math.min(1, Math.max(0, (viewIndex - 0.5) / totalSpreads)) : 0;
  const leftStackPx = viewIndex <= 0 ? 0 : Math.round(3 + openRatio * 14);
  const rightStackPx = viewIndex >= maxView ? 0 : Math.round(3 + (1 - openRatio) * 14);

  const displayView = turnAnim ? turnAnim.from : viewIndex;
  const isClosedFront = displayView === 0 && !turnAnim;
  const isClosedBack = displayView === maxView && !turnAnim;

  const getSpreadAt = (v: number): AlbumSpread | null => {
    if (v >= 1 && v <= totalSpreads) return album.spreads[v - 1];
    return null;
  };

  // Determine static underlying left/right faces & animated leaf faces
  const staticLeftView = turnAnim
    ? turnAnim.dir === "next"
      ? turnAnim.from
      : turnAnim.to
    : viewIndex;
  const staticRightView = turnAnim
    ? turnAnim.dir === "next"
      ? turnAnim.to
      : turnAnim.from
    : viewIndex;

  const staticLeftSpread = getSpreadAt(staticLeftView);
  const staticRightSpread = getSpreadAt(staticRightView);

  const handleSlotClick = (spreadIndex: number, slotIndex: number) => {
    if (onSwapSlot) setSwapTarget({ spreadIndex, slotIndex });
  };

  const renderViewerBody = () => (
    <div className="flex flex-col items-center gap-4">
      {/* Stage: 3D Physical Hardcover Book */}
      <div
        className="relative flex w-full items-center justify-center overflow-hidden rounded-2xl border border-white/10 bg-[radial-gradient(ellipse_at_top,#2a2623_0%,#111012_65%,#09090b_100%)] px-4 py-8 shadow-2xl sm:px-8 sm:py-10"
        style={{ perspective: "2400px" }}
        onPointerDown={(e) => {
          dragStartX.current = e.clientX;
        }}
        onPointerUp={(e) => {
          if (dragStartX.current === null) return;
          const dx = e.clientX - dragStartX.current;
          dragStartX.current = null;
          if (Math.abs(dx) > 55) {
            if (dx < 0) triggerTurn(viewIndex + 1);
            else triggerTurn(viewIndex - 1);
          }
        }}
      >
        {/* Soft studio tabletop spotlight */}
        <div className="pointer-events-none absolute inset-x-1/4 bottom-2 h-10 rounded-full bg-black/75 blur-2xl" />

        {/* Closed Front Cover centered smoothly */}
        {isClosedFront ? (
          <div className="relative flex flex-col items-center">
            <div
              onClick={() => triggerTurn(1)}
              className="group relative aspect-[1/1] w-[280px] cursor-pointer rounded-r-md shadow-[18px_22px_50px_rgba(0,0,0,0.75)] transition-transform duration-500 hover:-translate-y-1 hover:rotate-y-[-4deg] sm:w-[340px]"
              style={{
                borderRight: "10px solid #ede7db",
                boxShadow:
                  "14px 20px 45px rgba(0,0,0,0.75), inset -2px 0 0 rgba(0,0,0,0.2), 2px 0 0 #d5cbb8, 5px 0 0 #ede7db, 7px 0 0 #cfc4b0, 10px 0 0 #f6f2ea",
              }}
            >
              <FrontCoverFace
                album={album}
                event={event}
                studioName={studioName}
                template={template}
                coverSrc={coverSrc}
              />
              <div className="pointer-events-none absolute inset-x-0 bottom-4 z-30 flex justify-center opacity-0 transition-opacity group-hover:opacity-100">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-black/80 px-4 py-1.5 text-xs font-semibold text-amber-200 shadow-lg ring-1 ring-amber-400/50">
                  <BookOpen className="h-3.5 w-3.5" /> Open Hardcover Album
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => triggerTurn(1)}
              className="mt-5 inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-amber-500 to-indigo-500 px-5 py-2 text-xs font-bold text-white shadow-lg transition hover:opacity-95"
            >
              <BookOpen className="h-4 w-4" /> Open Album ({totalSpreads} Panoramic Slides)
            </button>
          </div>
        ) : isClosedBack ? (
          <div className="relative flex flex-col items-center">
            <div
              onClick={() => triggerTurn(totalSpreads)}
              className="relative aspect-[1/1] w-[280px] cursor-pointer rounded-l-md shadow-[-18px_22px_50px_rgba(0,0,0,0.75)] transition-transform duration-500 hover:-translate-y-1 sm:w-[340px]"
              style={{
                borderLeft: "10px solid #ede7db",
                boxShadow:
                  "-14px 20px 45px rgba(0,0,0,0.75), -2px 0 0 #d5cbb8, -5px 0 0 #ede7db, -7px 0 0 #cfc4b0, -10px 0 0 #f6f2ea",
              }}
            >
              <BackCoverFace studioName={studioName} template={template} />
            </div>
            <div className="mt-5 flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => triggerTurn(totalSpreads)}
                className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-4 py-2 text-xs font-semibold text-white ring-1 ring-white/20 hover:bg-white/20"
              >
                <ChevronLeft className="h-4 w-4" /> Reopen Last Slide
              </button>
              <button
                type="button"
                onClick={() => triggerTurn(0)}
                className="inline-flex items-center gap-1.5 rounded-full bg-amber-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-amber-400"
              >
                Back to Front Cover
              </button>
            </div>
          </div>
        ) : (
          /* OPEN PHYSICAL 3D FOLDING SPREAD */
          <div
            className="relative w-full max-w-[980px] aspect-[2/1]"
            style={{ transformStyle: "preserve-3d" }}
          >
            {/* Outer hardcover leather frame peeking around the paper block */}
            <div
              className="absolute -inset-x-2 -inset-y-1.5 rounded-md shadow-[0_28px_65px_rgba(0,0,0,0.85)]"
              style={{
                backgroundColor: template.coverHex,
                boxShadow: `0 28px 65px rgba(0,0,0,0.85), -${leftStackPx}px 0 0 -1px #ebe5d9, ${rightStackPx}px 0 0 -1px #ebe5d9`,
              }}
            />

            {/* LEFT BASE PAGE */}
            <div className="absolute inset-y-0 left-0 w-1/2 overflow-hidden rounded-l-[2px] bg-white">
              {staticLeftView === 0 ? (
                <div className="h-full w-full" style={{ backgroundColor: template.coverHex }} />
              ) : staticLeftSpread ? (
                <HalfSpread
                  side="left"
                  spread={staticLeftSpread}
                  spreadIndex={staticLeftView - 1}
                  totalSpreads={totalSpreads}
                  template={template}
                  mediaById={mediaById}
                  showBleedGuides={showBleedGuides}
                  interactive={!turnAnim}
                  onSlotClick={handleSlotClick}
                />
              ) : null}
            </div>

            {/* RIGHT BASE PAGE */}
            <div className="absolute inset-y-0 right-0 w-1/2 overflow-hidden rounded-r-[2px] bg-white">
              {staticRightView === maxView ? (
                <div className="h-full w-full" style={{ backgroundColor: template.coverHex }} />
              ) : staticRightSpread ? (
                <HalfSpread
                  side="right"
                  spread={staticRightSpread}
                  spreadIndex={staticRightView - 1}
                  totalSpreads={totalSpreads}
                  template={template}
                  mediaById={mediaById}
                  showBleedGuides={showBleedGuides}
                  interactive={!turnAnim}
                  onSlotClick={handleSlotClick}
                />
              ) : null}
            </div>

            {/* REAL 3D FOLDING LEAF (rotates smoothly over center spine!) */}
            {turnAnim && (
              <div
                className="pointer-events-none absolute inset-y-0 right-0 z-40 w-1/2"
                style={{
                  transformOrigin: "left center",
                  transformStyle: "preserve-3d",
                  transform:
                    turnAnim.dir === "next"
                      ? turnAnim.active
                        ? "rotateY(-180deg)"
                        : "rotateY(0deg)"
                      : turnAnim.active
                      ? "rotateY(0deg)"
                      : "rotateY(-180deg)",
                  transition: `transform ${FLIP_DURATION_MS}ms cubic-bezier(0.32, 0.72, 0.25, 1)`,
                }}
              >
                {/* FRONT face of turning leaf (visible when leaf sits on the right side) */}
                <div
                  className="absolute inset-0 overflow-hidden rounded-r-[2px] shadow-2xl"
                  style={{ backfaceVisibility: "hidden" }}
                >
                  {turnAnim.dir === "next" ? (
                    turnAnim.from === 0 ? (
                      <FrontCoverFace
                        album={album}
                        event={event}
                        studioName={studioName}
                        template={template}
                        coverSrc={coverSrc}
                      />
                    ) : getSpreadAt(turnAnim.from) ? (
                      <HalfSpread
                        side="right"
                        spread={getSpreadAt(turnAnim.from)!}
                        spreadIndex={turnAnim.from - 1}
                        totalSpreads={totalSpreads}
                        template={template}
                        mediaById={mediaById}
                        showBleedGuides={showBleedGuides}
                      />
                    ) : null
                  ) : turnAnim.from === maxView ? (
                    <BackCoverFace studioName={studioName} template={template} />
                  ) : getSpreadAt(turnAnim.to) ? (
                    <HalfSpread
                      side="right"
                      spread={getSpreadAt(turnAnim.to)!}
                      spreadIndex={turnAnim.to - 1}
                      totalSpreads={totalSpreads}
                      template={template}
                      mediaById={mediaById}
                      showBleedGuides={showBleedGuides}
                    />
                  ) : null}
                  {/* Moving paper crease shadow on front face */}
                  <div
                    className="pointer-events-none absolute inset-0"
                    style={{
                      background:
                        "linear-gradient(to left, rgba(0,0,0,0.0), rgba(0,0,0,0.12) 70%, rgba(0,0,0,0.34))",
                      opacity: turnAnim.active ? 1 : 0.15,
                      transition: `opacity ${FLIP_DURATION_MS}ms ease`,
                    }}
                  />
                </div>

                {/* BACK face of turning leaf (visible after passing 90deg onto the left side) */}
                <div
                  className="absolute inset-0 overflow-hidden rounded-l-[2px] shadow-2xl"
                  style={{
                    backfaceVisibility: "hidden",
                    transform: "rotateY(180deg)",
                  }}
                >
                  {turnAnim.dir === "next" ? (
                    turnAnim.to === maxView ? (
                      <BackCoverFace studioName={studioName} template={template} />
                    ) : getSpreadAt(turnAnim.to) ? (
                      <HalfSpread
                        side="left"
                        spread={getSpreadAt(turnAnim.to)!}
                        spreadIndex={turnAnim.to - 1}
                        totalSpreads={totalSpreads}
                        template={template}
                        mediaById={mediaById}
                        showBleedGuides={showBleedGuides}
                      />
                    ) : null
                  ) : turnAnim.from === 1 ? (
                    <div
                      className="h-full w-full"
                      style={{ backgroundColor: template.coverHex }}
                    />
                  ) : getSpreadAt(turnAnim.from) ? (
                    <HalfSpread
                      side="left"
                      spread={getSpreadAt(turnAnim.from)!}
                      spreadIndex={turnAnim.from - 1}
                      totalSpreads={totalSpreads}
                      template={template}
                      mediaById={mediaById}
                      showBleedGuides={showBleedGuides}
                    />
                  ) : null}
                  {/* Moving sheen shadow on back face */}
                  <div
                    className="pointer-events-none absolute inset-0"
                    style={{
                      background:
                        "linear-gradient(to right, rgba(0,0,0,0.0), rgba(0,0,0,0.1) 70%, rgba(0,0,0,0.3))",
                      opacity: turnAnim.active ? 0.15 : 0.9,
                      transition: `opacity ${FLIP_DURATION_MS}ms ease`,
                    }}
                  />
                </div>
              </div>
            )}

            {/* Physical Left & Right Side Edge Hit Targets for effortless flipping */}
            <button
              type="button"
              aria-label="Turn previous page"
              onClick={() => triggerTurn(viewIndex - 1)}
              className="absolute inset-y-0 left-0 z-30 w-10 cursor-pointer bg-transparent hover:bg-gradient-to-r hover:from-black/15 hover:to-transparent"
            />
            <button
              type="button"
              aria-label="Turn next page"
              onClick={() => triggerTurn(viewIndex + 1)}
              className="absolute inset-y-0 right-0 z-30 w-10 cursor-pointer bg-transparent hover:bg-gradient-to-l hover:from-black/15 hover:to-transparent"
            />

            {/* Crisp center layflat spine crease highlight */}
            <div
              className="pointer-events-none absolute inset-y-0 left-1/2 z-50 w-[3px] -translate-x-1/2"
              style={{
                background:
                  "linear-gradient(to right, rgba(0,0,0,0.28), rgba(255,255,255,0.22), rgba(0,0,0,0.28))",
              }}
            />
          </div>
        )}
      </div>

      {/* Physical Album Navigation & Slide Scrubber Bar */}
      <div className="flex w-full flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-2.5 shadow-sm">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => triggerTurn(viewIndex === 0 ? 1 : 0)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
          >
            <BookOpen className="h-3.5 w-3.5" />
            {viewIndex === 0 ? "Open Cover" : "Close Cover"}
          </button>
          <button
            type="button"
            disabled={viewIndex <= 0 || Boolean(turnAnim)}
            onClick={() => triggerTurn(viewIndex - 1)}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
          >
            <ChevronLeft className="h-3.5 w-3.5" /> Prev
          </button>
          <button
            type="button"
            disabled={viewIndex >= maxView || Boolean(turnAnim)}
            onClick={() => triggerTurn(viewIndex + 1)}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
          >
            Next <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Slide Scrubber */}
        <div className="flex min-w-[180px] flex-1 items-center gap-3 px-2">
          <input
            type="range"
            min={0}
            max={maxView}
            value={viewIndex}
            onChange={(e) => triggerTurn(Number(e.target.value))}
            className="h-1.5 flex-1 cursor-pointer accent-indigo-600"
          />
          <span className="shrink-0 text-xs font-bold text-slate-700">
            {viewIndex === 0
              ? "Front Cover"
              : viewIndex === maxView
              ? "Back Cover"
              : `Slide ${viewIndex} / ${totalSpreads}`}
          </span>
        </div>

        <button
          type="button"
          onClick={() => setIsFullscreen((f) => !f)}
          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          title="Toggle Fullscreen Book View"
        >
          {isFullscreen ? (
            <Minimize2 className="h-3.5 w-3.5" />
          ) : (
            <Maximize2 className="h-3.5 w-3.5" />
          )}
          <span className="hidden sm:inline">
            {isFullscreen ? "Exit Fullscreen" : "Fullscreen"}
          </span>
        </button>
      </div>

      {/* Swap Photo Quick Picker Modal */}
      {swapTarget && onSwapSlot && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="max-h-[85vh] w-full max-w-2xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
              <div>
                <h4 className="text-sm font-bold text-slate-900">
                  Swap Photo — Slide {swapTarget.spreadIndex + 1}, Slot{" "}
                  {swapTarget.slotIndex + 1}
                </h4>
                <p className="text-[11px] text-slate-500">
                  Click any event photo below to place it into this mosaic cell.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSwapTarget(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="grid max-h-[65vh] grid-cols-3 gap-2.5 overflow-y-auto p-5 sm:grid-cols-4">
              {media.map((asset) => {
                const src = asset.thumbnail_url || asset.download_url;
                return (
                  <button
                    key={asset.id}
                    type="button"
                    onClick={() => {
                      onSwapSlot(
                        swapTarget.spreadIndex,
                        swapTarget.slotIndex,
                        asset.id
                      );
                      setSwapTarget(null);
                    }}
                    className="group relative aspect-square overflow-hidden rounded-lg border border-slate-200 bg-slate-100 transition hover:border-indigo-500 hover:ring-2 hover:ring-indigo-300"
                  >
                    {src && (
                      <img
                        src={src}
                        alt={asset.file_name}
                        className="h-full w-full object-cover object-top"
                      />
                    )}
                    <span className="absolute inset-x-0 bottom-0 truncate bg-black/65 px-1.5 py-0.5 text-[9px] text-white opacity-0 transition group-hover:opacity-100">
                      {asset.file_name}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );

  if (isFullscreen) {
    return (
      <div className="fixed inset-0 z-[80] flex flex-col justify-center bg-[#09090b]/98 p-4 sm:p-8">
        <div className="mx-auto w-full max-w-6xl">{renderViewerBody()}</div>
      </div>
    );
  }

  return renderViewerBody();
}

export { SpreadSurface };
