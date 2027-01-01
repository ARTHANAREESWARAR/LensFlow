import React from "react";
import { cn } from "@/lib/utils";
import type { EventStatus, MediaProcessingStatus } from "@/lib/domain/types";
import { EVENT_STATUS_LABELS } from "@/lib/domain/permissions";

export function Button({
  className,
  variant = "primary",
  size = "md",
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost" | "danger";
  size?: "sm" | "md" | "lg";
}) {
  const variants = {
    primary:
      "bg-indigo-600 text-white hover:bg-indigo-700 shadow-sm disabled:bg-indigo-300",
    secondary:
      "bg-white text-slate-900 border border-slate-200 hover:bg-slate-50 shadow-sm",
    ghost: "bg-transparent text-slate-600 hover:bg-slate-100 hover:text-slate-900",
    danger:
      "bg-rose-600 text-white hover:bg-rose-700 shadow-sm disabled:bg-rose-300",
  };
  const sizes = {
    sm: "px-3 py-1.5 text-xs",
    md: "px-4 py-2 text-sm",
    lg: "px-5 py-2.5 text-sm",
  };
  return (
    <button
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-500/30 disabled:cursor-not-allowed",
        variants[variant],
        sizes[size],
        className
      )}
      {...props}
    />
  );
}

export function Card({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "rounded-2xl border border-slate-200 bg-white shadow-sm",
        className
      )}
      {...props}
    />
  );
}

export function Input({
  className,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cn(
        "w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:bg-slate-50",
        className
      )}
      {...props}
    />
  );
}

export function Label({
  className,
  ...props
}: React.LabelHTMLAttributes<HTMLLabelElement>) {
  return (
    <label
      className={cn("block text-xs font-semibold text-slate-700 mb-1.5", className)}
      {...props}
    />
  );
}

export function EventStatusBadge({ status }: { status: EventStatus }) {
  const styles: Record<EventStatus, string> = {
    planning: "bg-slate-100 text-slate-700",
    uploading: "bg-blue-50 text-blue-700 ring-1 ring-blue-200",
    processing: "bg-amber-50 text-amber-700 ring-1 ring-amber-200",
    gallery_published: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200",
    album_review: "bg-violet-50 text-violet-700 ring-1 ring-violet-200",
    delivered: "bg-teal-50 text-teal-700 ring-1 ring-teal-200",
    archived: "bg-slate-100 text-slate-500",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium",
        styles[status]
      )}
    >
      {EVENT_STATUS_LABELS[status]}
    </span>
  );
}

export function MediaStatusBadge({ status }: { status: MediaProcessingStatus }) {
  const styles: Record<MediaProcessingStatus, string> = {
    queued: "bg-slate-100 text-slate-700",
    processing: "bg-blue-50 text-blue-700",
    ready: "bg-emerald-50 text-emerald-700",
    failed: "bg-rose-50 text-rose-700",
    retrying: "bg-amber-50 text-amber-700",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium capitalize",
        styles[status]
      )}
    >
      {status}
    </span>
  );
}

export function PageLoader({ label = "Loading..." }: { label?: string }) {
  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center gap-3 text-slate-500">
      <div className="h-7 w-7 animate-spin rounded-full border-2 border-slate-200 border-t-indigo-600" />
      <p className="text-sm">{label}</p>
    </div>
  );
}
