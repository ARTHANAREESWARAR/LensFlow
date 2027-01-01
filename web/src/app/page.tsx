import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Camera,
  QrCode,
  ShieldCheck,
  Sparkles,
  UploadCloud,
} from "lucide-react";
import { BRAND } from "@/config/brand";

const FEATURES = [
  {
    icon: Camera,
    title: "Multi-Tenant Studio Workspaces",
    desc: "Isolated studio branding, teams, least-privilege roles, workspace switching, and audit logs.",
  },
  {
    icon: UploadCloud,
    title: "Resumable Event Uploads",
    desc: "Direct private uploads organized by collection with checksum metadata and async processing statuses.",
  },
  {
    icon: QrCode,
    title: "Event-Scoped Guest QR Access",
    desc: "Unguessable QR links with expiry, revocation, optional password/OTP, and consent-first entry.",
  },
  {
    icon: Sparkles,
    title: "AI Photo Intelligence (Worker Ready)",
    desc: "FastAPI worker service ready for quality scans, duplicate grouping, tagging, and face matching.",
  },
  {
    icon: BookOpen,
    title: "AI Album Engine (Stage 4)",
    desc: "Curated studio-approved templates with editable drafts, quality checks, and print validation.",
  },
  {
    icon: ShieldCheck,
    title: "Firebase Now → Cloud DB Ready",
    desc: "Clean repository abstraction with normalized studio_id/event_id schemas for smooth SQL migration.",
  },
];

export default function HomePage() {
  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white">
              <Camera className="h-4 w-4" />
            </div>
            <span className="text-base font-bold tracking-tight text-slate-900">
              {BRAND.name}
            </span>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/login"
              className="rounded-lg px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
            >
              Sign in
            </Link>
            <Link
              href="/signup"
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-indigo-700"
            >
              Create studio
            </Link>
          </div>
        </div>
      </header>

      <main>
        <section className="mx-auto max-w-6xl px-6 py-20 text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700 ring-1 ring-indigo-200">
            Stage 1 &amp; 2 MVP · Firebase + FastAPI Ready
          </span>
          <h1 className="mx-auto mt-6 max-w-3xl text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl">
            Run your photography studio, event galleries &amp; QR guest access in one place
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-slate-600">
            {BRAND.description}
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/signup"
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700"
            >
              Get started free <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/login"
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-800 shadow-sm hover:bg-slate-50"
            >
              Open studio dashboard
            </Link>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-6 pb-20">
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map(({ icon: Icon, title, desc }) => (
              <div
                key={title}
                className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                  <Icon className="h-5 w-5" />
                </div>
                <h2 className="mt-4 text-base font-semibold text-slate-900">
                  {title}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  {desc}
                </p>
              </div>
            ))}
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-6 py-5 text-xs text-slate-500">
          <span>© {new Date().getFullYear()} {BRAND.name}. Built for photography studios.</span>
          <Link
            href="/admin"
            className="font-medium text-slate-500 transition-colors hover:text-indigo-600"
          >
            Owner Portal
          </Link>
        </div>
      </footer>
    </div>
  );
}
