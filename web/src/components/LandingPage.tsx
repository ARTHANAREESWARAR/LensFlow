"use client";

import React from "react";
import Link from "next/link";
import { motion, useScroll, useSpring } from "framer-motion";
import {
  ArrowRight,
  BookOpen,
  Camera,
  CheckCircle2,
  Download,
  Heart,
  Layers,
  Lock,
  QrCode,
  ScanFace,
  ShieldCheck,
  Sparkles,
  UploadCloud,
  Users,
  Zap,
} from "lucide-react";
import { BRAND } from "@/config/brand";

const MARQUEE_ITEMS = [
  "128-D AI Face Matching",
  "Instant Event QR Access",
  "Bulk ZIP Downloads",
  "Blur & Exposure Scan",
  "Duplicate Burst Grouping",
  "Multi-Tenant Studios",
  "Consent-First Privacy",
  "Smart Scene Tagging",
  "Luxury Album Designer",
  "Real-Time Analytics",
];

const WORKFLOW_STEPS = [
  {
    step: "01",
    icon: Users,
    title: "Studio Workspace",
    desc: "Isolated branding, team invites, least-privilege RBAC roles, and audit trails.",
    color: "from-indigo-500 to-violet-500",
  },
  {
    step: "02",
    icon: QrCode,
    title: "Event & QR Code",
    desc: "Issue unguessable event-scoped QR links with live expiry, revoke & download policies.",
    color: "from-violet-500 to-fuchsia-500",
  },
  {
    step: "03",
    icon: UploadCloud,
    title: "Cloud Uploads",
    desc: "Fast multi-photo uploads organized by collection with automatic live QR sync.",
    color: "from-fuchsia-500 to-rose-500",
  },
  {
    step: "04",
    icon: ScanFace,
    title: "AI Intelligence",
    desc: "Quality scoring, blur detection, duplicate grouping & on-device 128-D face matching.",
    color: "from-rose-500 to-amber-500",
  },
  {
    step: "05",
    icon: BookOpen,
    title: "Galleries & Albums",
    desc: "Guests favourite & bulk-download matches; studios build print-ready albums.",
    color: "from-amber-400 to-emerald-400",
  },
];

const STATS = [
  { value: "128-D", label: "Neural Face Embeddings" },
  { value: "100%", label: "On-Device Selfie Privacy" },
  { value: "1-Tap", label: "Bulk ZIP Photo Downloads" },
  { value: "Zero", label: "Cross-Event Data Leakage" },
];

export function LandingPage() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 140,
    damping: 26,
    restDelta: 0.001,
  });

  return (
    <div className="relative min-h-screen overflow-x-clip bg-[#05070e] text-slate-100">
      {/* Scroll progress laser bar */}
      <motion.div
        className="fixed left-0 right-0 top-0 z-50 h-[3px] origin-left bg-gradient-to-r from-indigo-500 via-fuchsia-500 to-amber-400"
        style={{ scaleX }}
      />

      {/* Ambient drifting aurora orbs */}
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        <div className="lf-aurora-a absolute -left-32 -top-32 h-[520px] w-[520px] rounded-full bg-indigo-600/25 blur-[130px]" />
        <div className="lf-aurora-b absolute -right-32 top-32 h-[480px] w-[480px] rounded-full bg-fuchsia-600/20 blur-[130px]" />
        <div className="lf-aurora-a absolute bottom-0 left-1/3 h-[420px] w-[420px] rounded-full bg-amber-500/15 blur-[140px]" />
        <div
          className="absolute inset-0 opacity-[0.035]"
          style={{
            backgroundImage:
              "linear-gradient(to right, #ffffff 1px, transparent 1px), linear-gradient(to bottom, #ffffff 1px, transparent 1px)",
            backgroundSize: "56px 56px",
          }}
        />
      </div>

      {/* Sticky Glass Header */}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#05070e]/75 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-5 sm:px-8">
          <Link href="/" className="flex items-center gap-2.5 group">
            <motion.div
              whileHover={{ rotate: -8, scale: 1.06 }}
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 via-violet-500 to-amber-400 text-white shadow-lg shadow-indigo-500/30"
            >
              <Camera className="h-4.5 w-4.5" />
            </motion.div>
            <span className="text-lg font-bold tracking-tight text-white">
              {BRAND.name}
            </span>
          </Link>

          <nav className="hidden items-center gap-7 text-sm font-medium text-slate-300 md:flex">
            <a href="#workflow" className="transition-colors hover:text-white">
              Workflow
            </a>
            <a href="#features" className="transition-colors hover:text-white">
              Features
            </a>
            <a href="#showcase" className="transition-colors hover:text-white">
              AI Showcase
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            <Link
              href="/login"
              className="rounded-lg px-3.5 py-2 text-sm font-medium text-slate-200 transition-colors hover:bg-white/10 hover:text-white"
            >
              Sign in
            </Link>
            <Link
              href="/signup"
              className="group inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-indigo-500 to-violet-500 px-4 py-2 text-sm font-semibold text-white shadow-lg shadow-indigo-500/30 transition-all hover:from-indigo-400 hover:to-violet-400 hover:shadow-indigo-500/50"
            >
              Create studio
              <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
            </Link>
          </div>
        </div>
      </header>

      <main className="relative z-10">
        {/* HERO SECTION */}
        <section className="mx-auto grid max-w-7xl items-center gap-14 px-5 pb-20 pt-14 sm:px-8 lg:grid-cols-12 lg:pb-28 lg:pt-20">
          {/* Left Copy */}
          <div className="lg:col-span-6">
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55 }}
              className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3.5 py-1.5 text-xs font-medium text-amber-200 backdrop-blur-md"
            >
              <span className="relative flex h-2 w-2">
                <span className="lf-pulse-ring absolute inline-flex h-full w-full rounded-full bg-emerald-400" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
              </span>
              AI Face Matching &amp; Smart Studio OS · Live in Cloud
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, delay: 0.1 }}
              className="mt-6 text-4xl font-extrabold leading-[1.08] tracking-tight text-white sm:text-5xl lg:text-6xl"
            >
              Capture every moment.{" "}
              <span className="lf-gradient-text bg-gradient-to-r from-indigo-400 via-fuchsia-400 to-amber-300 bg-clip-text text-transparent">
                Let AI find every face.
              </span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, delay: 0.2 }}
              className="mt-6 max-w-xl text-base leading-relaxed text-slate-300 sm:text-lg"
            >
              The modern photography studio SaaS built for wedding &amp; event
              creators. Manage isolated studio teams, publish private QR
              galleries with instant on-device face matching, and deliver
              unforgettable albums.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.3 }}
              className="mt-8 flex flex-wrap items-center gap-3.5"
            >
              <Link
                href="/signup"
                className="group inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-500 via-violet-500 to-fuchsia-500 px-6 py-3.5 text-sm font-semibold text-white shadow-xl shadow-indigo-500/30 transition-all hover:scale-[1.02] hover:shadow-indigo-500/50"
              >
                Start your studio free
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </Link>
              <Link
                href="/login"
                className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-6 py-3.5 text-sm font-semibold text-white backdrop-blur-md transition-all hover:bg-white/10"
              >
                Open studio dashboard
              </Link>
            </motion.div>

            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.7, delay: 0.45 }}
              className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-400"
            >
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" /> No credit card to start
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Lock className="h-3.5 w-3.5 text-indigo-400" /> Consent-first face privacy
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Zap className="h-3.5 w-3.5 text-amber-400" /> Real-time QR delivery
              </span>
            </motion.div>
          </div>

          {/* Right Animated Visual Collage */}
          <div className="relative mx-auto w-full max-w-lg lg:col-span-6 lg:max-w-none">
            <div className="relative h-[460px] sm:h-[520px]">
              {/* Primary Hero Portrait with Live AI Face Scan Beam */}
              <motion.div
                initial={{ opacity: 0, scale: 0.92, y: 24 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                transition={{ duration: 0.8, delay: 0.15 }}
                style={{ ["--r" as string]: "-2deg" }}
                className="lf-float absolute left-1/2 top-4 z-20 w-[260px] -translate-x-1/2 overflow-hidden rounded-3xl border border-white/20 bg-slate-900 shadow-2xl shadow-indigo-950/80 sm:w-[300px]"
              >
                <div className="relative aspect-[3/4] overflow-hidden">
                  <img
                    src="/showcase/wedding-hero.jpg"
                    alt="Luxury Indian wedding couple golden hour portrait"
                    className="h-full w-full object-cover"
                  />
                  {/* Sweeping AI Scan Laser */}
                  <div className="lf-scan-beam pointer-events-none absolute inset-x-0 top-0 h-14 bg-gradient-to-b from-transparent via-cyan-300/45 to-emerald-400/80" />

                  {/* Viewfinder Brackets */}
                  <div className="pointer-events-none absolute left-8 top-12 h-24 w-24 rounded-xl border-2 border-emerald-400/80 shadow-[0_0_24px_rgba(52,211,153,0.4)]" />

                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent p-4">
                    <div className="flex items-center justify-end gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/95 px-2.5 py-1 text-[11px] font-bold text-white shadow-lg">
                        <ScanFace className="h-3.5 w-3.5" /> 96% Face Match
                      </span>
                      <span className="rounded-full bg-black/50 p-1.5 text-rose-400 backdrop-blur-md">
                        <Heart className="h-3.5 w-3.5 fill-current" />
                      </span>
                    </div>
                  </div>
                </div>
              </motion.div>

              {/* Floating Secondary Reception Card */}
              <motion.div
                initial={{ opacity: 0, x: -30, y: 30 }}
                animate={{ opacity: 1, x: 0, y: 0 }}
                transition={{ duration: 0.85, delay: 0.35 }}
                style={{ ["--r" as string]: "5deg" }}
                className="lf-float-slow absolute -bottom-4 -left-4 z-30 hidden w-[180px] overflow-hidden rounded-2xl border border-white/20 bg-slate-900 shadow-2xl sm:block lg:-left-6"
              >
                <div className="relative aspect-[4/3]">
                  <img
                    src="/showcase/reception-lights.jpg"
                    alt="Wedding reception fairy lights candid"
                    className="h-full w-full object-cover"
                  />
                  <span className="absolute left-2 top-2 rounded-full bg-amber-400 px-2 py-0.5 text-[10px] font-bold text-slate-950">
                    Quality 94
                  </span>
                </div>
                <div className="flex items-center justify-between px-3 py-2 text-[11px] text-slate-200">
                  <span className="font-semibold">Reception</span>
                  <span className="text-emerald-400">LIVE</span>
                </div>
              </motion.div>

              {/* Floating Event QR Radar Card */}
              <motion.div
                initial={{ opacity: 0, x: 30, y: -20 }}
                animate={{ opacity: 1, x: 0, y: 0 }}
                transition={{ duration: 0.85, delay: 0.45 }}
                style={{ ["--r" as string]: "-3deg" }}
                className="lf-float absolute right-0 top-12 z-30 w-[165px] rounded-2xl border border-white/20 bg-slate-900/90 p-3.5 shadow-2xl backdrop-blur-xl sm:right-2"
              >
                <div className="relative mx-auto flex h-14 w-14 items-center justify-center rounded-xl bg-white text-slate-950">
                  <span className="lf-pulse-ring absolute inset-0 rounded-xl border-2 border-indigo-400" />
                  <QrCode className="h-9 w-9" />
                </div>
                <p className="mt-2.5 text-center text-[11px] font-bold text-white">
                  Scan Event QR
                </p>
                <p className="text-center text-[10px] text-slate-400">
                  Private · Instant
                </p>
              </motion.div>

              {/* Floating Bulk ZIP Toast Card */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.85, delay: 0.55 }}
                className="lf-float-slow absolute bottom-8 right-2 z-30 flex items-center gap-2.5 rounded-2xl border border-emerald-400/30 bg-slate-900/90 px-3.5 py-2.5 shadow-2xl backdrop-blur-xl"
              >
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/20 text-emerald-300">
                  <Download className="h-4 w-4" />
                </div>
                <div className="text-[11px]">
                  <p className="font-semibold text-white">7 Matches Ready</p>
                  <p className="text-emerald-300">1-Tap ZIP Download</p>
                </div>
              </motion.div>
            </div>
          </div>
        </section>

        {/* INFINITE MARQUEE STRIP */}
        <section className="overflow-hidden border-y border-white/10 bg-white/[0.02] py-4">
          <div className="lf-marquee-track flex w-max gap-10 pr-10">
            {[...MARQUEE_ITEMS, ...MARQUEE_ITEMS].map((item, idx) => (
              <span
                key={`${item}-${idx}`}
                className="inline-flex items-center gap-2.5 text-xs font-semibold uppercase tracking-widest text-slate-300"
              >
                <Sparkles className="h-3.5 w-3.5 text-amber-400" />
                {item}
              </span>
            ))}
          </div>
        </section>

        {/* STATS STRIP */}
        <section className="mx-auto max-w-6xl px-5 py-16 sm:px-8">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {STATS.map((s, idx) => (
              <motion.div
                key={s.label}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.3 }}
                transition={{ duration: 0.5, delay: idx * 0.08 }}
                whileHover={{ y: -4 }}
                className="rounded-2xl border border-white/10 bg-white/[0.04] p-6 text-center backdrop-blur-md transition-colors hover:border-indigo-400/40"
              >
                <p className="bg-gradient-to-r from-white to-amber-200 bg-clip-text text-3xl font-extrabold text-transparent">
                  {s.value}
                </p>
                <p className="mt-1.5 text-xs font-medium text-slate-400">
                  {s.label}
                </p>
              </motion.div>
            ))}
          </div>
        </section>

        {/* WORKFLOW PIPELINE */}
        <section id="workflow" className="mx-auto max-w-7xl px-5 py-16 sm:px-8">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="mx-auto max-w-2xl text-center"
          >
            <span className="text-xs font-semibold uppercase tracking-widest text-amber-300">
              End-to-End Platform Flow
            </span>
            <h2 className="mt-3 text-3xl font-bold tracking-tight text-white sm:text-4xl">
              From shoot day to guest smiles — in motion
            </h2>
            <p className="mt-3 text-sm text-slate-400 sm:text-base">
              Every stage works together seamlessly while keeping the photographer in complete control.
            </p>
          </motion.div>

          <div className="mt-12 grid gap-4 md:grid-cols-5">
            {WORKFLOW_STEPS.map(({ step, icon: Icon, title, desc, color }, idx) => (
              <motion.div
                key={step}
                initial={{ opacity: 0, y: 26 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.25 }}
                transition={{ duration: 0.5, delay: idx * 0.1 }}
                whileHover={{ y: -6, scale: 1.02 }}
                className="group relative rounded-2xl border border-white/10 bg-white/[0.04] p-5 backdrop-blur-md transition-colors hover:border-white/25"
              >
                <div className="flex items-center justify-between">
                  <div
                    className={`flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br ${color} text-white shadow-lg`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <span className="font-mono text-xs font-bold text-slate-500 group-hover:text-amber-300">
                    {step}
                  </span>
                </div>
                <h3 className="mt-4 text-sm font-bold text-white">{title}</h3>
                <p className="mt-2 text-xs leading-relaxed text-slate-400">
                  {desc}
                </p>
              </motion.div>
            ))}
          </div>
        </section>

        {/* BENTO FEATURES & ALBUM SHOWCASE */}
        <section id="features" className="mx-auto max-w-7xl px-5 py-16 sm:px-8">
          <div className="grid gap-5 lg:grid-cols-12">
            {/* Large Album Showcase Card */}
            <motion.div
              id="showcase"
              initial={{ opacity: 0, x: -24 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.65 }}
              whileHover={{ y: -4 }}
              className="group overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-white/[0.07] to-white/[0.02] p-6 backdrop-blur-md lg:col-span-7"
            >
              <div className="overflow-hidden rounded-2xl border border-white/10">
                <img
                  src="/showcase/album-spread.jpg"
                  alt="Luxury open linen-bound wedding photo album"
                  className="h-64 w-full object-cover transition-transform duration-700 group-hover:scale-105 sm:h-72"
                />
              </div>
              <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-amber-300">
                    <Sparkles className="h-3 w-3" /> Coming Next · Stage 4
                  </span>
                  <h3 className="mt-2 text-xl font-bold text-white">
                    AI Album Design Engine
                  </h3>
                  <p className="mt-1 max-w-lg text-sm text-slate-400">
                    Curated studio-approved templates with smart story sequencing,
                    balanced spreads, print-safe validation, and one-click PDF output.
                  </p>
                </div>
              </div>
            </motion.div>

            {/* Stacked Right Feature Cards */}
            <div className="grid gap-5 lg:col-span-5">
              {[
                {
                  icon: ShieldCheck,
                  title: "Multi-Tenant Security & RBAC",
                  desc: "Strict studio_id isolation, least-privilege roles (Owner, Admin, Photographer, Editor, Designer), and append-only audit logs.",
                  badge: "Live",
                  accent: "text-emerald-300 bg-emerald-500/15",
                },
                {
                  icon: ScanFace,
                  title: "Consent-Gated Face Recognition",
                  desc: "Real 128-D neural embeddings run privately on the guest's device. Logos & strangers are strictly excluded; withdraw consent anytime.",
                  badge: "Live",
                  accent: "text-indigo-300 bg-indigo-500/15",
                },
                {
                  icon: Layers,
                  title: "Firebase Now → Cloud DB Ready",
                  desc: "Clean repository abstraction with normalized schemas so scaling to PostgreSQL / Cloud SQL later requires zero UI rewrite.",
                  badge: "Architecture",
                  accent: "text-amber-300 bg-amber-500/15",
                },
              ].map((card, idx) => (
                <motion.div
                  key={card.title}
                  initial={{ opacity: 0, x: 24 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.5, delay: idx * 0.1 }}
                  whileHover={{ y: -3, x: 2 }}
                  className="rounded-2xl border border-white/10 bg-white/[0.04] p-5 backdrop-blur-md transition-colors hover:border-indigo-400/40"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/10 text-white">
                      <card.icon className="h-4.5 w-4.5" />
                    </div>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${card.accent}`}
                    >
                      {card.badge}
                    </span>
                  </div>
                  <h3 className="mt-3.5 text-base font-bold text-white">
                    {card.title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
                    {card.desc}
                  </p>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* FINAL CTA */}
        <section className="mx-auto max-w-6xl px-5 pb-24 pt-10 sm:px-8">
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="relative overflow-hidden rounded-3xl border border-white/15 bg-gradient-to-br from-indigo-600/35 via-violet-600/25 to-amber-500/20 p-10 text-center backdrop-blur-xl sm:p-14"
          >
            <h2 className="mx-auto max-w-2xl text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
              Give every guest their memories before the night ends.
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-sm text-slate-200 sm:text-base">
              Launch your isolated {BRAND.name} workspace in under 60 seconds and share your first AI-powered QR gallery today.
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5">
              <Link
                href="/signup"
                className="group inline-flex items-center gap-2 rounded-xl bg-white px-6 py-3.5 text-sm font-bold text-slate-950 shadow-xl transition-transform hover:scale-105"
              >
                Create your studio
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </Link>
              <Link
                href="/login"
                className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-6 py-3.5 text-sm font-semibold text-white backdrop-blur-md hover:bg-white/20"
              >
                Sign in
              </Link>
            </div>
          </motion.div>
        </section>
      </main>

      {/* Footer */}
      <footer className="relative z-10 border-t border-white/10 bg-[#05070e]/90">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-5 py-6 text-xs text-slate-400 sm:px-8">
          <div className="flex items-center gap-2">
            <Camera className="h-4 w-4 text-indigo-400" />
            <span>
              © {new Date().getFullYear()} {BRAND.name}. AI-Powered Photography Studio SaaS.
            </span>
          </div>
          <Link
            href="/admin"
            prefetch={false}
            className="font-medium text-slate-400 transition-colors hover:text-amber-300"
          >
            Owner Portal
          </Link>
        </div>
      </footer>
    </div>
  );
}
