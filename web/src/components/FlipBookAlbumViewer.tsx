"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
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
  AlbumArtStyle,
  AlbumProject,
  AlbumSpread,
  EventRecord,
  MediaAsset,
} from "@/lib/domain/types";
import {
  extractMonogram,
  generateSlideQuote,
  getMosaicBlueprint,
  quoteSeedFromName,
  resolveTemplateSpec,
  type AlbumTemplateSpec,
  type DecorationStyle,
} from "@/lib/album/engine";
import {
  getArtStyleSpec,
  getCategoryStampText,
  getDefaultArtStyleForCategory,
  type ProArtStyleSpec,
} from "@/lib/album/styles";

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
const SCRIPT_FONT = '"Brush Script MT", "Segoe Script", "Apple Chancery", Georgia, serif';
const FLIP_DURATION_MS = 680;

/** Organic torn-paper / watercolor brush mask rendered along left & right edges. */
function BrushEdgeMasks({ color }: { color: string }) {
  return (
    <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
      {/* Left painted torn edge */}
      <svg
        className="absolute inset-y-0 left-0 h-full w-[7%]"
        viewBox="0 0 60 400"
        preserveAspectRatio="none"
      >
        <path
          d="M0,0 L42,0 C34,26 52,44 36,68 C22,88 46,112 30,140 C18,162 48,186 28,214 C16,236 44,268 32,298 C20,322 48,354 34,378 L26,400 L0,400 Z"
          fill={color}
          opacity="0.92"
        />
      </svg>
      {/* Right painted torn edge */}
      <svg
        className="absolute inset-y-0 right-0 h-full w-[7%]"
        viewBox="0 0 60 400"
        preserveAspectRatio="none"
      >
        <path
          d="M60,0 L18,0 C28,30 10,54 26,84 C38,108 14,136 30,164 C42,188 12,216 28,246 C40,270 16,302 28,332 C38,358 14,380 26,400 L60,400 Z"
          fill={color}
          opacity="0.92"
        />
      </svg>
    </div>
  );
}

/** Procedural PSD background texture overlay (marble veins, mandala, rays, confetti, grid, paper grain). */
function TextureOverlay({
  pattern,
  isLight,
  accentHex,
  borderHex,
}: {
  pattern: ProArtStyleSpec["texturePattern"];
  isLight: boolean;
  accentHex: string;
  borderHex: string;
}) {
  if (pattern === "none") return null;

  if (pattern === "marble") {
    return (
      <div
        className="pointer-events-none absolute inset-0 opacity-25"
        style={{
          backgroundImage:
            "linear-gradient(122deg, transparent 28%, rgba(180,150,130,0.45) 29%, transparent 31%), linear-gradient(48deg, transparent 58%, rgba(160,145,135,0.35) 59%, transparent 60.5%), linear-gradient(160deg, transparent 70%, rgba(200,170,150,0.3) 71%, transparent 72.5%)",
        }}
      />
    );
  }
  if (pattern === "mandala") {
    return (
      <svg
        className="pointer-events-none absolute -right-12 -top-12 h-56 w-56 opacity-20"
        viewBox="0 0 200 200"
        fill="none"
      >
        {[88, 72, 56, 40, 24].map((r, i) => (
          <circle
            key={r}
            cx="100"
            cy="100"
            r={r}
            stroke={borderHex}
            strokeWidth={i % 2 === 0 ? "1.5" : "0.8"}
            strokeDasharray={i % 2 === 1 ? "6 4" : undefined}
          />
        ))}
        {Array.from({ length: 12 }).map((_, i) => (
          <ellipse
            key={i}
            cx="100"
            cy="26"
            rx="8"
            ry="20"
            stroke={borderHex}
            strokeWidth="1"
            transform={`rotate(${i * 30} 100 100)`}
          />
        ))}
      </svg>
    );
  }
  if (pattern === "rays") {
    return (
      <div
        className="pointer-events-none absolute inset-0 opacity-18"
        style={{
          backgroundImage: `repeating-conic-gradient(from 0deg at 50% 0%, ${borderHex}33 0deg 8deg, transparent 8deg 22deg)`,
        }}
      />
    );
  }
  if (pattern === "confetti") {
    return (
      <div className="pointer-events-none absolute inset-0 overflow-hidden opacity-65">
        {[
          ["left-[8%] top-[10%]", accentHex],
          ["left-[19%] top-[24%]", borderHex],
          ["left-[32%] top-[7%]", "#F59E0B"],
          ["right-[14%] top-[12%]", accentHex],
          ["right-[28%] top-[22%]", "#EC4899"],
          ["left-[10%] bottom-[14%]", "#38BDF8"],
          ["right-[16%] bottom-[12%]", borderHex],
          ["right-[34%] bottom-[8%]", "#F59E0B"],
        ].map(([pos, color], i) => (
          <span
            key={i}
            className={`absolute h-2 w-2 rounded-full ${pos}`}
            style={{ backgroundColor: color, opacity: 0.65 }}
          />
        ))}
      </div>
    );
  }
  if (pattern === "grid") {
    return (
      <div
        className="pointer-events-none absolute inset-0 opacity-15"
        style={{
          backgroundImage: `linear-gradient(to right, ${isLight ? "#000000" : "#FFFFFF"} 1px, transparent 1px), linear-gradient(to bottom, ${isLight ? "#000000" : "#FFFFFF"} 1px, transparent 1px)`,
          backgroundSize: "36px 36px",
        }}
      />
    );
  }
  // Subtle paper / film grain texture
  return (
    <div
      className="pointer-events-none absolute inset-0 opacity-15"
      style={{
        backgroundImage: `radial-gradient(${isLight ? "rgba(80,60,40,0.45)" : "rgba(255,255,255,0.4)"} 0.75px, transparent 0.75px)`,
        backgroundSize: "10px 10px",
      }}
    />
  );
}

/** Delicate corner vector motifs matching the uploaded PSD aesthetic. */
function CornerArtOverlay({
  motif,
  accentHex,
  borderHex,
}: {
  motif: ProArtStyleSpec["cornerMotif"];
  accentHex: string;
  borderHex: string;
}) {
  if (motif === "botanical") {
    return (
      <div className="pointer-events-none absolute inset-0 z-20 overflow-hidden">
        {/* Top-left watercolor foliage sprig */}
        <svg className="absolute -left-2 -top-2 h-24 w-24 opacity-80" viewBox="0 0 100 100" fill="none">
          <path d="M4,6 C22,22 36,36 52,58" stroke="#5f7d4f" strokeWidth="1.6" />
          <ellipse cx="22" cy="16" rx="9" ry="4.5" transform="rotate(-35 22 16)" fill="#78a263" opacity="0.78" />
          <ellipse cx="14" cy="30" rx="8" ry="4" transform="rotate(15 14 30)" fill="#9fc088" opacity="0.75" />
          <ellipse cx="36" cy="24" rx="8" ry="4" transform="rotate(-60 36 24)" fill="#d67f7f" opacity="0.7" />
          <ellipse cx="30" cy="40" rx="9" ry="4" transform="rotate(20 30 40)" fill="#78a263" opacity="0.65" />
          <circle cx="48" cy="36" r="4" fill="#eab308" opacity="0.6" />
        </svg>
        {/* Bottom-right foliage sprig */}
        <svg className="absolute -bottom-2 -right-2 h-24 w-24 rotate-180 opacity-80" viewBox="0 0 100 100" fill="none">
          <path d="M4,6 C22,22 36,36 52,58" stroke="#5f7d4f" strokeWidth="1.6" />
          <ellipse cx="22" cy="16" rx="9" ry="4.5" transform="rotate(-35 22 16)" fill="#78a263" opacity="0.78" />
          <ellipse cx="14" cy="30" rx="8" ry="4" transform="rotate(15 14 30)" fill="#9fc088" opacity="0.75" />
          <ellipse cx="36" cy="24" rx="8" ry="4" transform="rotate(-60 36 24)" fill="#e8b86d" opacity="0.68" />
          <ellipse cx="30" cy="40" rx="9" ry="4" transform="rotate(20 30 40)" fill="#78a263" opacity="0.65" />
        </svg>
      </div>
    );
  }
  if (motif === "spotlight") {
    return (
      <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
        <div
          className="absolute -top-10 left-[14%] h-[130%] w-[26%] -rotate-12 opacity-20"
          style={{
            background: "linear-gradient(to bottom, rgba(255,255,255,0.85), transparent 72%)",
          }}
        />
        <div
          className="absolute -top-10 right-[14%] h-[130%] w-[26%] rotate-12 opacity-20"
          style={{
            background: "linear-gradient(to bottom, rgba(56,189,248,0.85), transparent 72%)",
          }}
        />
      </div>
    );
  }
  if (motif === "sparkles") {
    return (
      <div className="pointer-events-none absolute inset-0 z-20 overflow-hidden">
        {[
          "left-[8%] top-[12%] h-12 w-12 bg-amber-300/35",
          "left-[24%] bottom-[10%] h-16 w-16 bg-white/25",
          "right-[18%] top-[14%] h-14 w-14 bg-amber-200/30",
          "right-[6%] bottom-[18%] h-10 w-10 bg-rose-200/30",
        ].map((cls, i) => (
          <span key={i} className={`absolute rounded-full blur-md ${cls}`} />
        ))}
        <span className="absolute left-[11%] top-[16%] text-sm opacity-75" style={{ color: accentHex }}>
          ✦
        </span>
        <span className="absolute right-[10%] bottom-[16%] text-sm opacity-75" style={{ color: borderHex }}>
          ✦
        </span>
      </div>
    );
  }
  if (motif === "gold_seal") {
    return (
      <div className="pointer-events-none absolute inset-0 z-20">
        <div className="absolute inset-2.5 border" style={{ borderColor: `${borderHex}AA` }} />
        <span className="absolute left-3.5 top-3.5 h-4 w-4 border-l-2 border-t-2" style={{ borderColor: borderHex }} />
        <span className="absolute right-3.5 top-3.5 h-4 w-4 border-r-2 border-t-2" style={{ borderColor: borderHex }} />
        <span className="absolute bottom-3.5 left-3.5 h-4 w-4 border-b-2 border-l-2" style={{ borderColor: borderHex }} />
        <span className="absolute bottom-3.5 right-3.5 h-4 w-4 border-b-2 border-r-2" style={{ borderColor: borderHex }} />
      </div>
    );
  }
  if (motif === "mandala") {
    return (
      <div className="pointer-events-none absolute inset-0 z-20 overflow-hidden">
        <svg className="absolute -bottom-8 -left-8 h-32 w-32 opacity-40" viewBox="0 0 120 120" fill="none">
          {[50, 38, 26].map((r) => (
            <circle key={r} cx="60" cy="60" r={r} stroke={borderHex} strokeWidth="1.2" />
          ))}
          {Array.from({ length: 8 }).map((_, i) => (
            <ellipse key={i} cx="60" cy="20" rx="5" ry="12" stroke={borderHex} strokeWidth="1" transform={`rotate(${i * 45} 60 60)`} />
          ))}
        </svg>
        <div className="absolute inset-2 border" style={{ borderColor: `${borderHex}80` }} />
      </div>
    );
  }
  if (motif === "geometric") {
    return (
      <div className="pointer-events-none absolute inset-0 z-20">
        <div className="absolute inset-2 border" style={{ borderColor: `${borderHex}66` }} />
        <div className="absolute left-3.5 top-3.5 h-6 w-6 border-l-2 border-t-2" style={{ borderColor: borderHex }} />
        <div className="absolute right-3.5 top-3.5 h-6 w-6 border-r-2 border-t-2" style={{ borderColor: accentHex }} />
        <div className="absolute bottom-3.5 left-3.5 h-6 w-6 border-b-2 border-l-2" style={{ borderColor: accentHex }} />
        <div className="absolute bottom-3.5 right-3.5 h-6 w-6 border-b-2 border-r-2" style={{ borderColor: borderHex }} />
      </div>
    );
  }
  if (motif === "waves") {
    return (
      <svg className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-14 w-full opacity-25" viewBox="0 0 1200 120" preserveAspectRatio="none" fill="none">
        <path d="M0,60 C240,10 480,110 720,60 C960,10 1080,85 1200,45 L1200,120 L0,120 Z" fill={borderHex} />
      </svg>
    );
  }
  if (motif === "film") {
    return (
      <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex h-3 items-center justify-around bg-black/65 px-2">
        {Array.from({ length: 22 }).map((_, i) => (
          <span key={i} className="h-1.5 w-2.5 rounded-[1px] bg-white/50" />
        ))}
      </div>
    );
  }
  return null;
}

/** Circular editorial seal stamp matching classic Photoshop wedding albums. */
function EditorialCircularSeal({
  monogram,
  sealText,
  color,
  compact,
}: {
  monogram: string;
  sealText: string;
  color: string;
  compact?: boolean;
}) {
  return (
    <div
      className={`pointer-events-none relative flex items-center justify-center rounded-full border border-dashed ${
        compact ? "h-10 w-10" : "h-14 w-14 sm:h-16 sm:w-16"
      }`}
      style={{ borderColor: color, color }}
    >
      <div
        className="flex h-[82%] w-[82%] flex-col items-center justify-center rounded-full border text-center leading-none"
        style={{ borderColor: `${color}AA` }}
      >
        <span
          className={compact ? "text-[9px] font-bold" : "text-xs font-bold"}
          style={{ fontFamily: SERIF_FONT }}
        >
          {monogram}
        </span>
        {!compact && (
          <span className="mt-0.5 text-[5px] font-semibold uppercase tracking-[0.14em] opacity-85">
            {sealText.slice(0, 12)}
          </span>
        )}
      </div>
    </div>
  );
}

/** Classic Karizma 12×6 flush-mount gutter overlay decorations. */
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
        <div className="absolute inset-1.5 rounded-[2px] border" style={{ borderColor: `${borderHex}AA` }} />
        <span className="absolute left-2 top-2 h-3.5 w-3.5 border-l-2 border-t-2" style={{ borderColor: accentHex }} />
        <span className="absolute right-2 top-2 h-3.5 w-3.5 border-r-2 border-t-2" style={{ borderColor: accentHex }} />
        <span className="absolute bottom-2 left-2 h-3.5 w-3.5 border-b-2 border-l-2" style={{ borderColor: accentHex }} />
        <span className="absolute bottom-2 right-2 h-3.5 w-3.5 border-b-2 border-r-2" style={{ borderColor: accentHex }} />
      </div>
    );
  }
  if (decoration === "royal_arch") {
    return (
      <div className="pointer-events-none absolute inset-0 z-20">
        <div className="absolute inset-1 border-2" style={{ borderColor: `${accentHex}55` }} />
        <div className="absolute inset-2 border" style={{ borderColor: `${borderHex}88` }} />
      </div>
    );
  }
  return null;
}

/** Clickable photo cell inside any artistic Photoshop-grade spread. */
function FramedPhotoCell({
  src,
  alt,
  spreadIndex,
  slotIndex,
  interactive,
  onSlotClick,
  className = "",
  style,
}: {
  src?: string;
  alt: string;
  spreadIndex: number;
  slotIndex: number;
  interactive?: boolean;
  onSlotClick?: (spreadIndex: number, slotIndex: number) => void;
  className?: string;
  style?: React.CSSProperties;
}) {
  const [objPos, setObjPos] = useState("center 25%");
  const [useContain, setUseContain] = useState(false);

  return (
    <div
      onClick={
        interactive && onSlotClick
          ? (e) => {
              e.stopPropagation();
              onSlotClick(spreadIndex, slotIndex);
            }
          : undefined
      }
      className={`group relative overflow-hidden bg-black/25 ${interactive ? "cursor-pointer" : ""} ${className}`}
      style={style}
    >
      {src ? (
        <>
          {useContain && (
            <img
              src={src}
              alt=""
              aria-hidden="true"
              draggable={false}
              className="pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover blur-md opacity-70"
            />
          )}
          <img
            src={src}
            alt={alt}
            draggable={false}
            onLoad={(e) => {
              const el = e.currentTarget;
              const parent = el.parentElement;
              if (!el.naturalWidth || !el.naturalHeight || !parent) return;
              const imgRatio = el.naturalWidth / el.naturalHeight;
              const boxRatio = parent.clientWidth / Math.max(1, parent.clientHeight);
              const mismatch = Math.max(imgRatio / boxRatio, boxRatio / imgRatio);
              // When portrait/landscape ratio differs dramatically (e.g. 536×1280 in wide frame),
              // switch to soft blurred echo + contain so ZERO eyes/foreheads/chins are ever cut!
              if (mismatch > 1.75) {
                setUseContain(true);
              } else {
                setUseContain(false);
                // Bias slightly lower than pure top edge so tall selfies keep eyes & chin centered
                setObjPos(imgRatio < 0.7 ? "center 40%" : "center 22%");
              }
            }}
            className={`relative h-full w-full transition-transform duration-300 group-hover:scale-[1.03] ${
              useContain ? "object-contain" : "object-cover"
            }`}
            style={{ objectPosition: objPos }}
          />
        </>
      ) : (
        <div className="flex h-full w-full items-center justify-center text-[10px] text-white/60">
          Empty
        </div>
      )}
      {interactive && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/0 opacity-0 transition-all group-hover:bg-black/45 group-hover:opacity-100">
          <span className="inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 text-[10px] font-semibold text-slate-900 shadow">
            <ImagePlus className="h-3 w-3" /> Swap
          </span>
        </div>
      )}
    </div>
  );
}

/**
 * Renders ANY panoramic spread — either the crisp Classic Karizma Flush Grid OR
 * one of our 7 Photoshop-grade layered atmospheric styles (blurred bokeh photo
 * backdrop + double exposure fade + watercolor brush torn edges + floating arch
 * portraits + botanical sprigs + circular monogram seal!).
 */
function SpreadSurface({
  spread,
  spreadIndex,
  totalSpreads,
  template,
  mediaById,
  eventName,
  overrideArtStyle,
  showBleedGuides,
  interactive,
  compact,
  onSlotClick,
}: {
  spread: AlbumSpread;
  spreadIndex: number;
  totalSpreads: number;
  template: AlbumTemplateSpec;
  mediaById: Map<string, MediaAsset>;
  eventName?: string;
  overrideArtStyle?: AlbumArtStyle;
  showBleedGuides?: boolean;
  interactive?: boolean;
  compact?: boolean;
  onSlotClick?: (spreadIndex: number, slotIndex: number) => void;
}) {
  const effectiveStyleId =
    overrideArtStyle ??
    spread.art_style ??
    getDefaultArtStyleForCategory(template.category);
  const artStyle = getArtStyleSpec(effectiveStyleId);
  const stamp = getCategoryStampText(template.category);
  const monogram = extractMonogram(eventName || spread.title || template.name);
  // Simple tasteful 2–3 word quote on EVERY slide (uses saved caption or auto-generates!)
  const slideQuote =
    spread.caption && spread.caption.trim().split(/\s+/).length <= 5
      ? spread.caption.trim()
      : generateSlideQuote(
          eventName || spread.title || template.name,
          template.category,
          spreadIndex,
          quoteSeedFromName(eventName || template.name)
        );

  // Resolve photo URLs for this spread
  const photoEntries = spread.media_asset_ids.map((id) => {
    const asset = mediaById.get(id);
    return { id, asset, src: asset?.thumbnail_url || asset?.download_url };
  });
  const heroBgSrc = photoEntries[0]?.src;
  const ghostSrc = photoEntries[Math.min(1, Math.max(0, photoEntries.length - 1))]?.src;
  const lightBackdrop = artStyle.isLightCanvas;
  const inkColor = lightBackdrop ? "#2C221E" : "#FAF5EE";
  const sealColor = lightBackdrop ? template.accentHex : template.borderHex;

  // ====== CLASSIC KARIZMA FLUSH GRID MODE ======
  if (artStyle.frameMode === "flush_grid") {
    const bp = getMosaicBlueprint(spread.mosaic_id);
    const gapPx = compact ? 1.5 : Math.max(2, Math.min(8, template.gutterPx));
    const padPx = compact ? 3 : Math.max(6, Math.min(18, template.paddingPx));

    return (
      <div
        className="relative h-full w-full select-none overflow-hidden"
        style={{ backgroundColor: template.bgHex, padding: `${padPx}px` }}
      >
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
            const entry = photoEntries[slotIdx % Math.max(1, photoEntries.length)];
            const radiusClass = slot.circle
              ? "rounded-full"
              : slot.archTop
              ? "rounded-t-full"
              : "rounded-[1px]";
            return (
              <FramedPhotoCell
                key={`${spread.id}-${slotIdx}`}
                src={entry?.src}
                alt={entry?.asset?.file_name ?? `Slot ${slotIdx + 1}`}
                spreadIndex={spreadIndex}
                slotIndex={slotIdx}
                interactive={interactive}
                onSlotClick={onSlotClick}
                className={`h-full w-full ${radiusClass}`}
                style={{
                  gridColumn: `${slot.col} / span ${slot.colSpan}`,
                  gridRow: `${slot.row} / span ${slot.rowSpan}`,
                }}
              />
            );
          })}
        </div>
        {!compact && (
          <DecorationOverlay
            decoration={template.decoration}
            accentHex={template.accentHex}
            borderHex={template.borderHex}
          />
        )}
        {!compact && (
          <div className="pointer-events-none absolute inset-x-0 bottom-3 z-30 flex justify-center">
            <span
              className="rounded-sm border px-4 py-0.5 text-xs font-medium tracking-wide shadow-md backdrop-blur-sm"
              style={{
                backgroundColor: `${template.bgHex}EB`,
                borderColor: template.accentHex,
                color: template.textHex,
                fontFamily: SERIF_FONT,
              }}
            >
              “{slideQuote}”
            </span>
          </div>
        )}
        {!compact && (
          <div
            className="pointer-events-none absolute bottom-1.5 right-3 z-30 text-[9px] font-semibold uppercase tracking-[0.2em] opacity-75"
            style={{ color: template.mutedHex }}
          >
            {String(spreadIndex + 1).padStart(2, "0")} / {String(totalSpreads).padStart(2, "0")}
          </div>
        )}
      </div>
    );
  }

  // ====== PHOTOSHOP-GRADE LAYERED ATMOSPHERIC SPREAD ======
  const count = Math.max(1, photoEntries.length);

  return (
    <div
      className="relative h-full w-full select-none overflow-hidden"
      style={{ backgroundColor: lightBackdrop ? "#F7F3EC" : "#120F0E" }}
    >
      {/* Layer 1: Full-Bleed Blurred Atmospheric Photo Backdrop */}
      {heroBgSrc && (
        <img
          src={heroBgSrc}
          alt=""
          draggable={false}
          className="pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover object-center"
          style={{
            filter: `blur(${compact ? Math.max(4, artStyle.bgBlurPx * 0.5) : artStyle.bgBlurPx}px) saturate(1.18)`,
            opacity: artStyle.bgPhotoOpacity,
          }}
        />
      )}

      {/* Layer 2: Cinematic Occasion Tint Wash */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{ background: artStyle.tintGradient }}
      />

      {/* Layer 2b: Procedural PSD Texture (Marble / Mandala / Rays / Confetti / Grid / Paper) */}
      <TextureOverlay
        pattern={artStyle.texturePattern}
        isLight={lightBackdrop}
        accentHex={template.accentHex}
        borderHex={template.borderHex}
      />

      {/* Layer 3: Double-Exposure Feathered Ghost Photo in Center */}
      {artStyle.hasDoubleExposure && ghostSrc && (
        <div
          className="pointer-events-none absolute inset-y-0 left-[22%] w-[56%] overflow-hidden"
          style={{
            WebkitMaskImage:
              "radial-gradient(ellipse 68% 85% at 50% 50%, rgba(0,0,0,0.95) 28%, transparent 80%)",
            maskImage:
              "radial-gradient(ellipse 68% 85% at 50% 50%, rgba(0,0,0,0.95) 28%, transparent 80%)",
          }}
        >
          <img
            src={ghostSrc}
            alt=""
            draggable={false}
            className="h-full w-full object-cover object-top mix-blend-screen"
            style={{ opacity: lightBackdrop ? 0.22 : 0.34 }}
          />
        </div>
      )}

      {/* Layer 4: Watercolor Torn-Paper Side Brush Masks */}
      {artStyle.hasBrushEdges && (
        <BrushEdgeMasks
          color={
            artStyle.id === "ps_stadium_spotlight"
              ? "rgba(241,245,249,0.94)"
              : lightBackdrop
              ? "rgba(255,253,249,0.96)"
              : "rgba(246,242,235,0.95)"
          }
        />
      )}

      {/* Layer 5: Corner Botanical Sprigs / Spotlight / Sparkles / Gold Lines */}
      <CornerArtOverlay
        motif={artStyle.cornerMotif}
        accentHex={template.accentHex}
        borderHex={template.borderHex}
      />

      {/* Layer 6: Framed Foreground Photo Composition */}
      <div
        className={`relative z-20 flex h-full w-full items-center ${
          compact ? "px-[8%] py-[6%]" : "px-[7.5%] py-[5.5%]"
        }`}
      >
        {artStyle.frameMode === "floating_arch_lframe" ? (
          /* Directly inspired by the uploaded Photoshop PSD wedding spread */
          <div className="relative grid h-full w-full grid-cols-12 items-center gap-[2.5%]">
            {/* Left Editorial Stamp + Stacked Accent */}
            <div className="col-span-3 flex h-full flex-col justify-between py-[4%]">
              <div>
                <p
                  className={`${compact ? "text-[5px]" : "text-[8px] sm:text-[9px]"} font-bold uppercase tracking-[0.26em] opacity-85`}
                  style={{ color: inkColor }}
                >
                  {stamp.eyebrow}
                </p>
                <p
                  className={`${compact ? "text-[11px]" : "mt-1 text-xl sm:text-3xl"} leading-tight`}
                  style={{ color: template.borderHex, fontFamily: SCRIPT_FONT }}
                >
                  {eventName || spread.title}
                </p>
                {!compact && (
                  <p className="mt-1 line-clamp-1 text-xs italic tracking-wide opacity-90" style={{ color: inkColor, fontFamily: SERIF_FONT }}>
                    &ldquo;{slideQuote}&rdquo;
                  </p>
                )}
              </div>

              {photoEntries[2] && (
                <FramedPhotoCell
                  src={photoEntries[2].src}
                  alt={photoEntries[2].asset?.file_name ?? "Detail"}
                  spreadIndex={spreadIndex}
                  slotIndex={2}
                  interactive={interactive}
                  onSlotClick={onSlotClick}
                  className="h-[52%] w-full rounded-[2px] border-[3px] border-white/95 shadow-[0_14px_30px_rgba(0,0,0,0.45)]"
                />
              )}

              <EditorialCircularSeal
                monogram={monogram}
                sealText={stamp.seal}
                color={sealColor}
                compact={compact}
              />
            </div>

            {/* Center Dramatic Floating Arch Cutout */}
            <div className="col-span-4 flex h-full items-center justify-center">
              <FramedPhotoCell
                src={photoEntries[0]?.src}
                alt={photoEntries[0]?.asset?.file_name ?? "Hero portrait"}
                spreadIndex={spreadIndex}
                slotIndex={0}
                interactive={interactive}
                onSlotClick={onSlotClick}
                className="h-[92%] w-[94%] rounded-t-full border-[4px] border-white/95 shadow-[0_22px_45px_rgba(0,0,0,0.55)]"
              />
            </div>

            {/* Right Asymmetric L-Frame Hero + Companion Insets */}
            <div className="col-span-5 flex h-full flex-col justify-center gap-[4%]">
              {count <= 2 ? (
                <FramedPhotoCell
                  src={photoEntries[Math.min(1, count - 1)]?.src}
                  alt="Featured"
                  spreadIndex={spreadIndex}
                  slotIndex={Math.min(1, count - 1)}
                  interactive={interactive}
                  onSlotClick={onSlotClick}
                  className="h-[84%] w-full border-b-[5px] border-l-[5px] border-white/95 shadow-[0_20px_42px_rgba(0,0,0,0.55)]"
                />
              ) : (
                <>
                  <FramedPhotoCell
                    src={photoEntries[1]?.src}
                    alt="Right Hero"
                    spreadIndex={spreadIndex}
                    slotIndex={1}
                    interactive={interactive}
                    onSlotClick={onSlotClick}
                    className="h-[56%] w-full border-b-[4px] border-l-[4px] border-white/95 shadow-[0_18px_36px_rgba(0,0,0,0.5)]"
                  />
                  <div className="grid h-[38%] w-full grid-cols-2 gap-[3%]">
                    {photoEntries.slice(3, 5).length > 0 ? (
                      photoEntries.slice(3, 5).map((entry, idx) => (
                        <FramedPhotoCell
                          key={entry.id + idx}
                          src={entry.src}
                          alt={entry.asset?.file_name ?? "Moment"}
                          spreadIndex={spreadIndex}
                          slotIndex={idx + 3}
                          interactive={interactive}
                          onSlotClick={onSlotClick}
                          className="h-full w-full rounded-[2px] border-[3px] border-white/95 shadow-xl"
                        />
                      ))
                    ) : (
                      <FramedPhotoCell
                        src={photoEntries[2]?.src}
                        alt="Moment"
                        spreadIndex={spreadIndex}
                        slotIndex={2}
                        interactive={interactive}
                        onSlotClick={onSlotClick}
                        className="col-span-2 h-full w-full rounded-[2px] border-[3px] border-white/95 shadow-xl"
                      />
                    )}
                  </div>
                </>
              )}
            </div>
          </div>
        ) : artStyle.frameMode === "pastel_bubbles" ? (
          /* Dreamy Pastel Storybook for Baby Shower & Birthdays */
          <div className="relative grid h-full w-full grid-cols-12 items-center gap-[3%]">
            <div className="col-span-4 flex h-full items-center justify-center">
              <FramedPhotoCell
                src={photoEntries[0]?.src}
                alt="Hero"
                spreadIndex={spreadIndex}
                slotIndex={0}
                interactive={interactive}
                onSlotClick={onSlotClick}
                className="aspect-square w-[90%] rounded-full border-[5px] border-white shadow-[0_18px_38px_rgba(120,80,100,0.28)]"
              />
            </div>
            <div className="col-span-4 flex h-full flex-col items-center justify-center gap-[6%] text-center">
              <p
                className={`${compact ? "text-[5px]" : "text-[9px]"} font-bold uppercase tracking-[0.26em]`}
                style={{ color: template.accentHex }}
              >
                {stamp.eyebrow}
              </p>
              <FramedPhotoCell
                src={photoEntries[Math.min(1, count - 1)]?.src}
                alt="Center Arch"
                spreadIndex={spreadIndex}
                slotIndex={Math.min(1, count - 1)}
                interactive={interactive}
                onSlotClick={onSlotClick}
                className="h-[64%] w-[86%] rounded-t-full border-[4px] border-white shadow-xl"
              />
              {!compact && (
                <p className="text-lg leading-tight" style={{ color: template.textHex, fontFamily: SCRIPT_FONT }}>
                  {slideQuote}
                </p>
              )}
            </div>
            <div className="col-span-4 flex h-full flex-col justify-center gap-[5%]">
              {photoEntries.slice(2, 4).length > 0 ? (
                photoEntries.slice(2, 4).map((entry, idx) => (
                  <FramedPhotoCell
                    key={entry.id + idx}
                    src={entry.src}
                    alt="Story"
                    spreadIndex={spreadIndex}
                    slotIndex={idx + 2}
                    interactive={interactive}
                    onSlotClick={onSlotClick}
                    className="h-[44%] w-full rounded-2xl border-[4px] border-white shadow-lg"
                  />
                ))
              ) : (
                <FramedPhotoCell
                  src={photoEntries[0]?.src}
                  alt="Story"
                  spreadIndex={spreadIndex}
                  slotIndex={0}
                  interactive={interactive}
                  onSlotClick={onSlotClick}
                  className="h-[74%] w-full rounded-2xl border-[4px] border-white shadow-lg"
                />
              )}
            </div>
          </div>
        ) : (
          /* Flexible Natural-Aspect Gallery Showcase — zero cropped faces, zero blurry bars, zero bottom clipping! */
          <div className="relative flex h-full min-h-0 w-full flex-col justify-between">
            <div className="flex shrink-0 items-center justify-between pb-1">
              <div className="flex items-center gap-2">
                <span
                  className={`${compact ? "text-[5px]" : "text-[9px]"} font-bold uppercase tracking-[0.26em]`}
                  style={{ color: lightBackdrop ? template.accentHex : template.borderHex }}
                >
                  {stamp.eyebrow}
                </span>
                {!compact && (
                  <span
                    className="text-base leading-none opacity-95"
                    style={{ color: inkColor, fontFamily: SCRIPT_FONT }}
                  >
                    {spread.title}
                  </span>
                )}
              </div>
              {!compact && (
                <EditorialCircularSeal
                  monogram={monogram}
                  sealText={stamp.seal}
                  color={sealColor}
                  compact
                />
              )}
            </div>

            <div className="my-1.5 flex min-h-0 flex-1 items-center justify-center gap-[3%] px-1">
              {photoEntries.slice(0, Math.min(5, count)).map((entry, idx) => {
                const shownCount = Math.min(5, count);
                const isHero = shownCount >= 3 && idx === Math.floor(shownCount / 2);
                const tilt =
                  artStyle.frameMode === "polaroid"
                    ? idx % 2 === 0
                      ? "-2deg"
                      : "2deg"
                    : "0deg";
                const borderColor =
                  artStyle.frameMode === "gold_lframe"
                    ? template.borderHex
                    : "#FFFFFF";
                const extraPad =
                  artStyle.frameMode === "polaroid"
                    ? compact
                      ? "bg-white p-[2px] pb-[6px]"
                      : "bg-white p-1.5 pb-4"
                    : "";
                const shapeCls =
                  artStyle.frameMode === "brush_soft" && isHero
                    ? "rounded-t-full"
                    : artStyle.frameMode === "diagonal_glow"
                    ? "rounded-sm"
                    : "rounded-[2px]";
                const maxW =
                  shownCount === 1
                    ? "78%"
                    : shownCount === 2
                    ? "46%"
                    : shownCount === 3
                    ? "31%"
                    : shownCount === 4
                    ? "23%"
                    : "18%";

                return (
                  <div
                    key={`${entry.id}-${idx}`}
                    onClick={
                      interactive && onSlotClick
                        ? (e) => {
                            e.stopPropagation();
                            onSlotClick(spreadIndex, idx);
                          }
                        : undefined
                    }
                    className={`group relative flex min-w-0 shrink items-center justify-center overflow-hidden shadow-[0_20px_44px_rgba(0,0,0,0.55)] transition-transform duration-300 ${
                      interactive ? "cursor-pointer hover:scale-[1.02]" : ""
                    } ${extraPad} ${shapeCls}`}
                    style={{
                      maxWidth: maxW,
                      maxHeight: isHero ? "98%" : shownCount === 1 ? "96%" : "88%",
                      transform: `rotate(${tilt})`,
                      border:
                        artStyle.frameMode === "polaroid"
                          ? "none"
                          : `${compact ? 2 : 3.5}px solid ${borderColor}`,
                      backgroundColor: borderColor,
                    }}
                  >
                    {entry.src ? (
                      <img
                        src={entry.src}
                        alt={entry.asset?.file_name ?? `Photo ${idx + 1}`}
                        draggable={false}
                        className={`block h-auto max-h-full w-auto max-w-full object-contain ${shapeCls}`}
                      />
                    ) : (
                      <div className="flex h-24 w-24 items-center justify-center text-[10px] text-slate-400">
                        Empty
                      </div>
                    )}
                    {interactive && (
                      <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/0 opacity-0 transition-all group-hover:bg-black/45 group-hover:opacity-100">
                        <span className="inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 text-[10px] font-semibold text-slate-900 shadow">
                          <ImagePlus className="h-3 w-3" /> Swap
                        </span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {!compact && (
              <div
                className="flex shrink-0 items-center justify-between pt-1 text-[9px] font-semibold uppercase tracking-[0.22em] opacity-85"
                style={{ color: inkColor }}
              >
                <span>{artStyle.name}</span>
                <span
                  className="text-sm font-normal normal-case tracking-normal opacity-95"
                  style={{ fontFamily: SCRIPT_FONT }}
                >
                  &ldquo;{slideQuote}&rdquo;
                </span>
                <span>
                  {String(spreadIndex + 1).padStart(2, "0")} / {String(totalSpreads).padStart(2, "0")}
                </span>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Bleed Safe-Area Guide */}
      {showBleedGuides && !compact && (
        <div
          className="pointer-events-none absolute inset-2 z-30 border border-dashed"
          style={{ borderColor: `${template.borderHex}95` }}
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
  eventName,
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
  eventName: string;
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
          eventName={eventName}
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
      <div className="pointer-events-none absolute inset-y-0 left-0 w-5 bg-gradient-to-r from-black/45 via-black/15 to-transparent" />
      <div className="pointer-events-none absolute inset-y-0 left-5 w-px bg-white/15" />
      <div className="pointer-events-none absolute inset-3 rounded-[2px] border" style={{ borderColor: `${template.borderHex}B0` }} />
      <div className="pointer-events-none absolute inset-4 rounded-[1px] border" style={{ borderColor: `${template.borderHex}55` }} />

      <div className="relative z-10 mt-1">
        <p className="text-[9px] font-semibold uppercase tracking-[0.34em]" style={{ color: template.borderHex }}>
          {template.category} Edition · {album.spreads.length} Slide{album.spreads.length === 1 ? "" : "s"}
        </p>
        <div
          className="mx-auto mt-1.5 inline-flex h-8 w-8 items-center justify-center rounded-full border text-[10px] font-bold tracking-wider text-white/95"
          style={{ borderColor: `${template.borderHex}BB`, fontFamily: SERIF_FONT }}
        >
          {monogram}
        </div>
      </div>

      <div className="relative z-10 my-2 h-[54%] w-[78%] overflow-hidden rounded-[2px] bg-white p-1.5 shadow-2xl">
        {coverSrc ? (
          <img src={coverSrc} alt="Album Cover" draggable={false} className="h-full w-full object-cover object-[center_20%]" />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-slate-900 text-xs text-slate-400">
            Cover Photo
          </div>
        )}
      </div>

      <div className="relative z-10 mb-1">
        <h3 className="text-lg font-medium tracking-wide text-amber-50 sm:text-xl" style={{ fontFamily: SERIF_FONT }}>
          {event.name}
        </h3>
        <p className="mt-0.5 text-[9px] uppercase tracking-[0.26em]" style={{ color: template.borderHex }}>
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
      <div className="pointer-events-none absolute inset-4 rounded-[2px] border" style={{ borderColor: `${template.borderHex}80` }} />
      <p className="text-sm font-medium tracking-[0.18em] text-amber-50" style={{ fontFamily: SERIF_FONT }}>
        {studioName}
      </p>
      <p className="mt-1.5 text-[9px] uppercase tracking-[0.3em]" style={{ color: template.borderHex }}>
        Handcrafted Flush-Mount Album
      </p>
      <p className="mt-4 text-[10px] text-white/50">Designed with LensFlow AI Studio</p>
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
  const maxView = totalSpreads + 1;

  const [isFullscreen, setIsFullscreen] = useState(false);
  const [swapTarget, setSwapTarget] = useState<{ spreadIndex: number; slotIndex: number } | null>(null);
  const [turnAnim, setTurnAnim] = useState<{ from: number; to: number; dir: "next" | "prev"; active: boolean } | null>(null);

  const dragStartX = useRef<number | null>(null);
  const coverAsset = album.cover_media_asset_id ? mediaById.get(album.cover_media_asset_id) : media[0];
  const coverSrc = coverAsset?.thumbnail_url || coverAsset?.download_url;

  const triggerTurn = useCallback(
    (target: number) => {
      const clamped = Math.max(0, Math.min(maxView, target));
      if (clamped === viewIndex || turnAnim) return;

      if (Math.abs(clamped - viewIndex) > 1) {
        onViewIndexChange(clamped);
        return;
      }

      const dir = clamped > viewIndex ? "next" : "prev";
      setTurnAnim({ from: viewIndex, to: clamped, dir, active: false });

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

  const openRatio = totalSpreads > 0 ? Math.min(1, Math.max(0, (viewIndex - 0.5) / totalSpreads)) : 0;
  const leftStackPx = viewIndex <= 0 ? 0 : Math.round(3 + openRatio * 14);
  const rightStackPx = viewIndex >= maxView ? 0 : Math.round(3 + (1 - openRatio) * 14);

  const displayView = turnAnim ? turnAnim.from : viewIndex;
  const isClosedFront = displayView === 0 && !turnAnim;
  const isClosedBack = displayView === maxView && !turnAnim;

  const getSpreadAt = (v: number): AlbumSpread | null =>
    v >= 1 && v <= totalSpreads ? album.spreads[v - 1] : null;

  const staticLeftView = turnAnim ? (turnAnim.dir === "next" ? turnAnim.from : turnAnim.to) : viewIndex;
  const staticRightView = turnAnim ? (turnAnim.dir === "next" ? turnAnim.to : turnAnim.from) : viewIndex;

  const staticLeftSpread = getSpreadAt(staticLeftView);
  const staticRightSpread = getSpreadAt(staticRightView);

  const handleSlotClick = (spreadIndex: number, slotIndex: number) => {
    if (onSwapSlot) setSwapTarget({ spreadIndex, slotIndex });
  };

  const renderViewerBody = () => (
    <div className="flex flex-col items-center gap-4">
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
        <div className="pointer-events-none absolute inset-x-1/4 bottom-2 h-10 rounded-full bg-black/75 blur-2xl" />

        {isClosedFront ? (
          <div className="relative flex flex-col items-center">
            <div
              onClick={() => triggerTurn(1)}
              className="group relative aspect-[1/1] w-[280px] cursor-pointer rounded-r-md shadow-[18px_22px_50px_rgba(0,0,0,0.75)] transition-transform duration-500 hover:-translate-y-1 sm:w-[340px]"
              style={{
                borderRight: "10px solid #ede7db",
                boxShadow:
                  "14px 20px 45px rgba(0,0,0,0.75), inset -2px 0 0 rgba(0,0,0,0.2), 2px 0 0 #d5cbb8, 5px 0 0 #ede7db, 7px 0 0 #cfc4b0, 10px 0 0 #f6f2ea",
              }}
            >
              <FrontCoverFace album={album} event={event} studioName={studioName} template={template} coverSrc={coverSrc} />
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
              <BookOpen className="h-4 w-4" /> Open Album ({totalSpreads} Slide{totalSpreads === 1 ? "" : "s"})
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
          <div className="relative w-full max-w-[980px] aspect-[2/1]" style={{ transformStyle: "preserve-3d" }}>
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
                  eventName={event.name}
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
                  eventName={event.name}
                  showBleedGuides={showBleedGuides}
                  interactive={!turnAnim}
                  onSlotClick={handleSlotClick}
                />
              ) : null}
            </div>

            {/* 3D FOLDING LEAF */}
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
                <div className="absolute inset-0 overflow-hidden rounded-r-[2px] shadow-2xl" style={{ backfaceVisibility: "hidden" }}>
                  {turnAnim.dir === "next" ? (
                    turnAnim.from === 0 ? (
                      <FrontCoverFace album={album} event={event} studioName={studioName} template={template} coverSrc={coverSrc} />
                    ) : getSpreadAt(turnAnim.from) ? (
                      <HalfSpread
                        side="right"
                        spread={getSpreadAt(turnAnim.from)!}
                        spreadIndex={turnAnim.from - 1}
                        totalSpreads={totalSpreads}
                        template={template}
                        mediaById={mediaById}
                        eventName={event.name}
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
                      eventName={event.name}
                      showBleedGuides={showBleedGuides}
                    />
                  ) : null}
                  <div
                    className="pointer-events-none absolute inset-0"
                    style={{
                      background: "linear-gradient(to left, rgba(0,0,0,0.0), rgba(0,0,0,0.12) 70%, rgba(0,0,0,0.34))",
                      opacity: turnAnim.active ? 1 : 0.15,
                      transition: `opacity ${FLIP_DURATION_MS}ms ease`,
                    }}
                  />
                </div>

                <div className="absolute inset-0 overflow-hidden rounded-l-[2px] shadow-2xl" style={{ backfaceVisibility: "hidden", transform: "rotateY(180deg)" }}>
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
                        eventName={event.name}
                        showBleedGuides={showBleedGuides}
                      />
                    ) : null
                  ) : turnAnim.from === 1 ? (
                    <div className="h-full w-full" style={{ backgroundColor: template.coverHex }} />
                  ) : getSpreadAt(turnAnim.from) ? (
                    <HalfSpread
                      side="left"
                      spread={getSpreadAt(turnAnim.from)!}
                      spreadIndex={turnAnim.from - 1}
                      totalSpreads={totalSpreads}
                      template={template}
                      mediaById={mediaById}
                      eventName={event.name}
                      showBleedGuides={showBleedGuides}
                    />
                  ) : null}
                  <div
                    className="pointer-events-none absolute inset-0"
                    style={{
                      background: "linear-gradient(to right, rgba(0,0,0,0.0), rgba(0,0,0,0.1) 70%, rgba(0,0,0,0.3))",
                      opacity: turnAnim.active ? 0.15 : 0.9,
                      transition: `opacity ${FLIP_DURATION_MS}ms ease`,
                    }}
                  />
                </div>
              </div>
            )}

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

            <div
              className="pointer-events-none absolute inset-y-0 left-1/2 z-50 w-[3px] -translate-x-1/2"
              style={{
                background: "linear-gradient(to right, rgba(0,0,0,0.28), rgba(255,255,255,0.22), rgba(0,0,0,0.28))",
              }}
            />
          </div>
        )}
      </div>

      {/* Navigation & Slide Scrubber Bar */}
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
          {isFullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
          <span className="hidden sm:inline">{isFullscreen ? "Exit Fullscreen" : "Fullscreen"}</span>
        </button>
      </div>

      {/* Swap Photo Quick Picker Modal (rendered via Portal above sidebar) */}
      {swapTarget && onSwapSlot && typeof document !== "undefined" &&
        createPortal(
          <div className="fixed inset-0 z-[210] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
            <div className="max-h-[85vh] w-full max-w-2xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
              <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
                <div>
                  <h4 className="text-sm font-bold text-slate-900">
                    Swap Photo — Slide {swapTarget.spreadIndex + 1}, Slot {swapTarget.slotIndex + 1}
                  </h4>
                  <p className="text-[11px] text-slate-500">Click any event photo below to place it into this frame.</p>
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
                        onSwapSlot(swapTarget.spreadIndex, swapTarget.slotIndex, asset.id);
                        setSwapTarget(null);
                      }}
                      className="group relative aspect-square overflow-hidden rounded-lg border border-slate-200 bg-slate-100 transition hover:border-indigo-500 hover:ring-2 hover:ring-indigo-300"
                    >
                      {src && <img src={src} alt={asset.file_name} className="h-full w-full object-cover object-top" />}
                      <span className="absolute inset-x-0 bottom-0 truncate bg-black/65 px-1.5 py-0.5 text-[9px] text-white opacity-0 transition group-hover:opacity-100">
                        {asset.file_name}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );

  if (isFullscreen && typeof document !== "undefined") {
    return createPortal(
      <div className="fixed inset-0 z-[190] flex flex-col justify-center bg-[#09090b]/98 p-4 sm:p-8">
        <div className="mx-auto w-full max-w-6xl">{renderViewerBody()}</div>
      </div>,
      document.body
    );
  }

  return renderViewerBody();
}

export { SpreadSurface };
