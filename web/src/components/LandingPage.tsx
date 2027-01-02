"use client";

import React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRight,
  BookOpen,
  Bot,
  Camera,
  CheckCircle2,
  Clapperboard,
  Download,
  Frame,
  Heart,
  ImagePlus,
  Layers,
  LayoutGrid,
  Lock,
  MessageSquareText,
  Palette,
  QrCode,
  ScanFace,
  Search,
  ShieldCheck,
  Sparkles,
  Stars,
  UploadCloud,
  Users,
  Wand2,
  Zap,
} from "lucide-react";
import { BRAND } from "@/config/brand";
import {
  CINEMA_EASE,
  CinematicReveal,
  FloatingBokehField,
  ScrollProgressBar,
  ShimmerText,
  SpotlightCard,
} from "@/components/ui/MotionPrimitives";

const MARQUEE_ITEMS = [
  "60 Occasion Templates",
  "28 Pro PSD Backgrounds",
  "3D Hardcover Folding Album",
  "Auto AI Photo Enhancement",
  "128-D Multi-Selfie Matching",
  "Instant Collage & Frame Studio",
  "Ken Burns Memory Video",
  "Natural Language Photo Search",
  "240 Curated Short Quotes",
  "Floating AI Photo Assistant",
  "Consent-First On-Device Privacy",
  "1-Tap Bulk ZIP Downloads",
];

const JOURNEY_STEPS = [
  {
    step: "01",
    icon: QrCode,
    title: "QR Entry",
    desc: "Guests scan your private, revocable event QR with custom expiry & access policy.",
    color: "from-indigo-500 to-violet-500",
  },
  {
    step: "02",
    icon: ScanFace,
    title: "Selfie Match",
    desc: "128-D on-device neural matching finds solo & family photos privately in seconds.",
    color: "from-violet-500 to-fuchsia-500",
  },
  {
    step: "03",
    icon: Search,
    title: "Discover",
    desc: "Filter by Family, Best Shots, Special Moments, or Natural Language search.",
    color: "from-fuchsia-500 to-rose-500",
  },
  {
    step: "04",
    icon: Wand2,
    title: "Enhance",
    desc: "Automatic exposure & skin tone lift, Before/After slider, 4 backgrounds & 6 art styles.",
    color: "from-rose-500 to-amber-500",
  },
  {
    step: "05",
    icon: BookOpen,
    title: "Create",
    desc: "Auto-built 3D folding album, PNG collage, wall-art frame & Ken Burns video reel.",
    color: "from-amber-400 to-emerald-400",
  },
  {
    step: "06",
    icon: Download,
    title: "Save",
    desc: "Strict selfie-first download unlock with instant single or bulk ZIP export.",
    color: "from-emerald-400 to-cyan-400",
  },
];

const STATS = [
  { value: "60", label: "Occasion Album Templates", color: "from-indigo-300 to-white" },
  { value: "1,800", label: "Spread Slide Blueprints", color: "from-amber-200 to-white" },
  { value: "28", label: "Pixel-Matched PSD Styles", color: "from-fuchsia-300 to-white" },
  { value: "18", label: "AI Features (P1–P3 Live)", color: "from-emerald-300 to-white" },
  { value: "128-D", label: "Neural Face Embeddings", color: "from-cyan-300 to-white" },
  { value: "100%", label: "On-Device Selfie Privacy", color: "from-rose-300 to-white" },
];

const PILLARS = [
  {
    module: "Module 01",
    badge: "Discovery · Live",
    badgeTone: "bg-indigo-500/15 text-indigo-300 border-indigo-400/25",
    spotlight: "rgba(99, 102, 241, 0.18)",
    icon: ScanFace,
    iconBg: "from-indigo-500 to-violet-500",
    title: "AI Photo Discovery",
    subtitle: "Find the right photographs instantaneously",
    items: [
      { icon: Users, label: "Multi-Selfie & Family Photo Finder" },
      { icon: Search, label: "Natural Language Search & Smart Chips" },
      { icon: Layers, label: "AI Memory Timeline & Grid Toggle" },
      { icon: ShieldCheck, label: "Strict Selfie-First Privacy Unlock" },
    ],
  },
  {
    module: "Module 02",
    badge: "Enhancement · Live",
    badgeTone: "bg-emerald-500/15 text-emerald-300 border-emerald-400/25",
    spotlight: "rgba(16, 185, 129, 0.16)",
    icon: Wand2,
    iconBg: "from-emerald-500 to-teal-500",
    title: "AI Photo Enhancement",
    subtitle: "Studio-grade quality applied automatically on upload",
    items: [
      { icon: Zap, label: "Zero-Click Auto-Enhance on Upload" },
      { icon: Sparkles, label: "Interactive Before / After Slider" },
      { icon: ImagePlus, label: "4 Background Mood Modes (Bokeh / Warm)" },
      { icon: Palette, label: "6 Art Style Transforms (Noir / Painterly)" },
    ],
  },
  {
    module: "Module 03",
    badge: "Creativity · Live",
    badgeTone: "bg-amber-500/15 text-amber-300 border-amber-400/25",
    spotlight: "rgba(251, 191, 36, 0.18)",
    icon: BookOpen,
    iconBg: "from-amber-400 to-orange-500",
    title: "AI Album & Creativity",
    subtitle: "From raw gallery to physical-feel memories automatically",
    items: [
      { icon: BookOpen, label: "60 Occasion Templates × 30 Slides (3D Fold)" },
      { icon: Palette, label: "28 Pro PSD Styles · Top-6 Pixel AI Match" },
      { icon: LayoutGrid, label: "Instant Face-Safe Collage PNG (4 Grids)" },
      { icon: Clapperboard, label: "Ken Burns Video Reel & Wall-Art Frames" },
    ],
  },
  {
    module: "Module 04",
    badge: "Experiences · Live",
    badgeTone: "bg-fuchsia-500/15 text-fuchsia-300 border-fuchsia-400/25",
    spotlight: "rgba(217, 70, 239, 0.16)",
    icon: Stars,
    iconBg: "from-fuchsia-500 to-rose-500",
    title: "Unique AI Experiences",
    subtitle: "Intelligent curation that delights every guest",
    items: [
      { icon: Sparkles, label: "Best Shot & Expression Highlights" },
      { icon: Users, label: "Group Photo Recommendations" },
      { icon: Heart, label: "Special Moments & AI Picks For You" },
      { icon: Bot, label: "Floating Ask-AI Photo Assistant" },
    ],
  },
];

export function LandingPage() {
  return (
    <div className="relative min-h-screen overflow-x-clip bg-[#05070e] text-slate-100">
      <ScrollProgressBar />
      <FloatingBokehField />

      {/* Ambient drifting aurora orbs */}
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        <div className="lf-aurora-a absolute -left-40 -top-40 h-[560px] w-[560px] rounded-full bg-indigo-600/25 blur-[140px]" />
        <div className="lf-aurora-b absolute -right-40 top-24 h-[520px] w-[520px] rounded-full bg-fuchsia-600/20 blur-[140px]" />
        <div className="lf-aurora-a absolute bottom-0 left-1/3 h-[460px] w-[460px] rounded-full bg-amber-500/15 blur-[150px]" />
        <div
          className="absolute inset-0 opacity-[0.03]"
          style={{
            backgroundImage:
              "linear-gradient(to right, #ffffff 1px, transparent 1px), linear-gradient(to bottom, #ffffff 1px, transparent 1px)",
            backgroundSize: "56px 56px",
          }}
        />
      </div>

      {/* Sticky Glass Header */}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#05070e]/75 backdrop-blur-2xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-5 sm:px-8">
          <Link href="/" className="group flex items-center gap-2.5">
            <motion.div
              whileHover={{ rotate: -10, scale: 1.08 }}
              transition={{ type: "spring", stiffness: 360, damping: 20 }}
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 via-violet-500 to-amber-400 text-white shadow-lg shadow-indigo-500/35"
            >
              <Camera className="h-4.5 w-4.5" />
            </motion.div>
            <div className="flex items-center gap-2">
              <span className="text-lg font-bold tracking-tight text-white">
                {BRAND.name}
              </span>
              <span className="hidden rounded-full border border-emerald-400/25 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-emerald-300 sm:inline-flex">
                Cloud Live
              </span>
            </div>
          </Link>

          <nav className="hidden items-center gap-7 text-sm font-medium text-slate-300 md:flex">
            <a href="#journey" className="transition-colors hover:text-white">
              Journey
            </a>
            <a href="#pillars" className="transition-colors hover:text-white">
              4 AI Pillars
            </a>
            <a href="#showcase" className="transition-colors hover:text-white">
              3D Albums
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
              className="group inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-500 via-violet-500 to-fuchsia-500 px-4 py-2 text-sm font-semibold text-white shadow-lg shadow-indigo-500/30 transition-all hover:scale-[1.03] hover:shadow-indigo-500/50"
            >
              Create studio
              <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
            </Link>
          </div>
        </div>
      </header>

      <main className="relative z-10">
        {/* HERO SECTION */}
        <section className="mx-auto grid max-w-7xl items-center gap-14 px-5 pb-20 pt-14 sm:px-8 lg:grid-cols-12 lg:pb-24 lg:pt-20">
          {/* Left Copy */}
          <div className="lg:col-span-6">
            <motion.div
              initial={{ opacity: 0, y: 16, filter: "blur(6px)" }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              transition={{ duration: 0.6, ease: CINEMA_EASE }}
              className="inline-flex items-center gap-2 rounded-full border border-amber-400/25 bg-white/[0.05] px-3.5 py-1.5 text-xs font-medium text-amber-200 backdrop-blur-md"
            >
              <span className="relative flex h-2 w-2">
                <span className="lf-pulse-ring absolute inline-flex h-full w-full rounded-full bg-emerald-400" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
              </span>
              60 Templates · 28 PSD Styles · 3D Albums · P1–P3 Live
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 22, filter: "blur(8px)" }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              transition={{ duration: 0.72, delay: 0.08, ease: CINEMA_EASE }}
              className="mt-6 text-4xl font-extrabold leading-[1.06] tracking-tight text-white sm:text-5xl lg:text-6xl"
            >
              Capture every moment.{" "}
              <ShimmerText className="block sm:inline">
                Let AI craft the memory.
              </ShimmerText>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, delay: 0.18, ease: CINEMA_EASE }}
              className="mt-6 max-w-xl text-base leading-relaxed text-slate-300 sm:text-lg"
            >
              The flagship AI photography platform for modern studios. Upload once
              for automatic AI enhancement, share a private QR gallery with on-device
              face matching, and let guests experience instant 3D folding albums,
              collages, wall-art frames &amp; cinematic video reels.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.28, ease: CINEMA_EASE }}
              className="mt-8 flex flex-wrap items-center gap-3.5"
            >
              <Link
                href="/signup"
                className="group relative inline-flex items-center gap-2 overflow-hidden rounded-xl bg-gradient-to-r from-indigo-500 via-violet-500 to-amber-400 px-6 py-3.5 text-sm font-bold text-white shadow-xl shadow-indigo-500/35 transition-all hover:scale-[1.03] hover:shadow-amber-500/25"
              >
                <span className="relative z-10 flex items-center gap-2">
                  Start your studio free
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </span>
              </Link>
              <Link
                href="/login"
                className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/[0.06] px-6 py-3.5 text-sm font-semibold text-white backdrop-blur-md transition-all hover:border-white/30 hover:bg-white/10"
              >
                Open studio dashboard
              </Link>
            </motion.div>

            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.7, delay: 0.42 }}
              className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-400"
            >
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" /> Auto-enhanced uploads
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Lock className="h-3.5 w-3.5 text-indigo-400" /> Consent-first face privacy
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Zap className="h-3.5 w-3.5 text-amber-400" /> Zero-click memory showcase
              </span>
            </motion.div>
          </div>

          {/* Right Animated Visual Collage */}
          <div className="relative mx-auto w-full max-w-lg lg:col-span-6 lg:max-w-none">
            <div className="relative h-[470px] sm:h-[530px]">
              {/* Primary Hero Portrait with Live AI Face Scan Beam */}
              <motion.div
                initial={{ opacity: 0, scale: 0.9, y: 28, filter: "blur(8px)" }}
                animate={{ opacity: 1, scale: 1, y: 0, filter: "blur(0px)" }}
                transition={{ duration: 0.85, delay: 0.12, ease: CINEMA_EASE }}
                whileHover={{ scale: 1.03, rotate: 0 }}
                style={{ ["--r" as string]: "-2deg" }}
                className="lf-float absolute left-1/2 top-4 z-20 w-[265px] -translate-x-1/2 overflow-hidden rounded-3xl border border-white/20 bg-slate-900 shadow-2xl shadow-indigo-950/80 sm:w-[305px]"
              >
                <div className="relative aspect-[3/4] overflow-hidden">
                  <img
                    src="/showcase/wedding-hero.jpg"
                    alt="Luxury Indian wedding couple golden hour portrait"
                    className="h-full w-full object-cover"
                  />
                  {/* Sweeping AI Scan Laser */}
                  <div className="lf-scan-beam pointer-events-none absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-transparent via-cyan-300/45 to-emerald-400/80" />
                  {/* Viewfinder Brackets */}
                  <div className="pointer-events-none absolute left-8 top-12 h-24 w-24 rounded-xl border-2 border-emerald-400/80 shadow-[0_0_24px_rgba(52,211,153,0.4)]" />
                  <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-black/55 px-2.5 py-1 text-[10px] font-semibold text-amber-300 backdrop-blur-md">
                    <Sparkles className="h-3 w-3" /> Auto-Enhanced
                  </span>
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent p-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-full bg-white/15 px-2.5 py-1 text-[10px] font-medium text-white backdrop-blur-md">
                        3D Album Ready
                      </span>
                      <div className="flex items-center gap-1.5">
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/95 px-2.5 py-1 text-[11px] font-bold text-white shadow-lg">
                          <ScanFace className="h-3.5 w-3.5" /> 96% Match
                        </span>
                        <span className="rounded-full bg-black/50 p-1.5 text-rose-400 backdrop-blur-md">
                          <Heart className="h-3.5 w-3.5 fill-current" />
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>

              {/* Floating Secondary Reception Card */}
              <motion.div
                initial={{ opacity: 0, x: -34, y: 34 }}
                animate={{ opacity: 1, x: 0, y: 0 }}
                transition={{ duration: 0.85, delay: 0.32, ease: CINEMA_EASE }}
                whileHover={{ scale: 1.05, y: -4 }}
                style={{ ["--r" as string]: "5deg" }}
                className="lf-float-slow absolute -bottom-4 -left-4 z-30 hidden w-[190px] overflow-hidden rounded-2xl border border-white/20 bg-slate-900 shadow-2xl sm:block lg:-left-6"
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
                  <span className="font-semibold">Bokeh Matched</span>
                  <span className="font-bold text-emerald-400">LIVE</span>
                </div>
              </motion.div>

              {/* Floating Event QR Radar Card */}
              <motion.div
                initial={{ opacity: 0, x: 34, y: -24 }}
                animate={{ opacity: 1, x: 0, y: 0 }}
                transition={{ duration: 0.85, delay: 0.42, ease: CINEMA_EASE }}
                whileHover={{ scale: 1.05 }}
                style={{ ["--r" as string]: "-3deg" }}
                className="lf-float absolute right-0 top-10 z-30 w-[168px] rounded-2xl border border-white/20 bg-slate-900/90 p-3.5 shadow-2xl backdrop-blur-xl sm:right-2"
              >
                <div className="relative mx-auto flex h-14 w-14 items-center justify-center rounded-xl bg-white text-slate-950">
                  <span className="lf-pulse-ring absolute inset-0 rounded-xl border-2 border-indigo-400" />
                  <QrCode className="h-9 w-9" />
                </div>
                <p className="mt-2.5 text-center text-[11px] font-bold text-white">
                  Scan Event QR
                </p>
                <p className="text-center text-[10px] text-slate-400">
                  Private · Selfie Unlock
                </p>
              </motion.div>

              {/* Floating AI Creative Pack Toast */}
              <motion.div
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.85, delay: 0.54, ease: CINEMA_EASE }}
                className="lf-float-slow absolute bottom-8 right-2 z-30 flex items-center gap-2.5 rounded-2xl border border-emerald-400/30 bg-slate-900/90 px-3.5 py-2.5 shadow-2xl backdrop-blur-xl"
              >
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-300">
                  <Frame className="h-4.5 w-4.5" />
                </div>
                <div className="text-[11px]">
                  <p className="font-bold text-white">Collage, Frame &amp; Reel</p>
                  <p className="text-emerald-300">Auto-built in seconds</p>
                </div>
              </motion.div>
            </div>
          </div>
        </section>

        {/* INFINITE MARQUEE STRIP */}
        <section className="overflow-hidden border-y border-white/10 bg-white/[0.025] py-4 backdrop-blur-sm">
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
        <section className="mx-auto max-w-7xl px-5 py-16 sm:px-8">
          <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-6">
            {STATS.map((s, idx) => (
              <CinematicReveal key={s.label} delay={idx * 0.05}>
                <SpotlightCard
                  className="h-full rounded-2xl border border-white/10 bg-white/[0.04] p-5 text-center backdrop-blur-md transition-colors hover:border-amber-400/35"
                  spotlightColor="rgba(251, 191, 36, 0.14)"
                >
                  <p
                    className={`bg-gradient-to-r ${s.color} bg-clip-text text-3xl font-extrabold tracking-tight text-transparent`}
                  >
                    {s.value}
                  </p>
                  <p className="mt-1.5 text-[11px] font-medium text-slate-400">
                    {s.label}
                  </p>
                </SpotlightCard>
              </CinematicReveal>
            ))}
          </div>
        </section>

        {/* 6-STEP CUSTOMER EXPERIENCE JOURNEY */}
        <section id="journey" className="mx-auto max-w-7xl px-5 py-14 sm:px-8">
          <CinematicReveal className="mx-auto max-w-2xl text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/20 bg-amber-500/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-widest text-amber-300">
              <Sparkles className="h-3 w-3" /> Automated 6-Step Guest Journey
            </span>
            <h2 className="mt-4 text-3xl font-bold tracking-tight text-white sm:text-4xl">
              One seamless flow from QR scan to finished memories
            </h2>
            <p className="mt-3 text-sm text-slate-400 sm:text-base">
              No cluttered toolbars. Guests simply scan and take a selfie — LensFlow automates enhancement, matching, album creation, collage, frame &amp; video.
            </p>
          </CinematicReveal>

          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-6">
            {JOURNEY_STEPS.map(({ step, icon: Icon, title, desc, color }, idx) => (
              <CinematicReveal key={step} delay={idx * 0.06}>
                <SpotlightCard className="group h-full rounded-2xl border border-white/10 bg-white/[0.04] p-5 backdrop-blur-md transition-colors hover:border-white/25">
                  <div className="flex items-center justify-between">
                    <div
                      className={`flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br ${color} text-white shadow-lg transition-transform duration-300 group-hover:scale-110`}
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
                </SpotlightCard>
              </CinematicReveal>
            ))}
          </div>
        </section>

        {/* 4-PILLAR AI BENTO SHOWCASE */}
        <section id="pillars" className="mx-auto max-w-7xl px-5 py-16 sm:px-8">
          <CinematicReveal className="mx-auto max-w-2xl text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-400/20 bg-indigo-500/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-widest text-indigo-300">
              Complete Platform Architecture
            </span>
            <h2 className="mt-4 text-3xl font-bold tracking-tight text-white sm:text-4xl">
              Four AI pillars working as one studio OS
            </h2>
            <p className="mt-3 text-sm text-slate-400 sm:text-base">
              Everything from P1 through P3 is engineered, deployed, and running live in the cloud.
            </p>
          </CinematicReveal>

          <div className="mt-12 grid gap-5 md:grid-cols-2">
            {PILLARS.map((pillar, idx) => {
              const Icon = pillar.icon;
              return (
                <CinematicReveal key={pillar.module} delay={idx * 0.08}>
                  <SpotlightCard
                    spotlightColor={pillar.spotlight}
                    className="h-full rounded-3xl border border-white/10 bg-gradient-to-br from-white/[0.06] to-white/[0.02] p-7 backdrop-blur-xl transition-colors hover:border-white/25"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div
                          className={`flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br ${pillar.iconBg} text-white shadow-lg`}
                        >
                          <Icon className="h-5 w-5" />
                        </div>
                        <div>
                          <p className="text-[11px] font-bold uppercase tracking-widest text-slate-400">
                            {pillar.module}
                          </p>
                          <h3 className="text-xl font-bold text-white">
                            {pillar.title}
                          </h3>
                        </div>
                      </div>
                      <span
                        className={`rounded-full border px-3 py-1 text-[11px] font-semibold ${pillar.badgeTone}`}
                      >
                        {pillar.badge}
                      </span>
                    </div>

                    <p className="mt-3 text-sm text-slate-400">
                      {pillar.subtitle}
                    </p>

                    <div className="mt-5 grid gap-2.5 sm:grid-cols-2">
                      {pillar.items.map((item) => {
                        const ItemIcon = item.icon;
                        return (
                          <div
                            key={item.label}
                            className="flex items-center gap-2.5 rounded-xl border border-white/[0.08] bg-black/25 px-3 py-2.5 text-xs font-medium text-slate-200 transition-colors hover:border-white/20 hover:bg-white/[0.06]"
                          >
                            <ItemIcon className="h-3.5 w-3.5 shrink-0 text-amber-300" />
                            <span>{item.label}</span>
                          </div>
                        );
                      })}
                    </div>
                  </SpotlightCard>
                </CinematicReveal>
              );
            })}
          </div>
        </section>

        {/* FLAGSHIP 3D ALBUM & ARCHITECTURE SHOWCASE */}
        <section id="showcase" className="mx-auto max-w-7xl px-5 py-14 sm:px-8">
          <div className="grid gap-5 lg:grid-cols-12">
            {/* Large Live 3D Album Card */}
            <CinematicReveal className="lg:col-span-7">
              <SpotlightCard
                spotlightColor="rgba(251, 191, 36, 0.16)"
                className="group h-full rounded-3xl border border-white/10 bg-gradient-to-br from-white/[0.07] to-white/[0.02] p-6 backdrop-blur-md"
              >
                <div className="relative overflow-hidden rounded-2xl border border-white/10">
                  <img
                    src="/showcase/album-spread.jpg"
                    alt="Luxury open linen-bound wedding photo album"
                    className="h-64 w-full object-cover transition-transform duration-700 group-hover:scale-105 sm:h-72"
                  />
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent p-4">
                    <div className="flex flex-wrap gap-2">
                      <span className="rounded-full bg-emerald-500/90 px-2.5 py-0.5 text-[10px] font-bold text-white">
                        60 Occasion Templates
                      </span>
                      <span className="rounded-full bg-amber-400/90 px-2.5 py-0.5 text-[10px] font-bold text-slate-950">
                        28 PSD Backgrounds
                      </span>
                      <span className="rounded-full bg-indigo-500/90 px-2.5 py-0.5 text-[10px] font-bold text-white">
                        240 Short Quotes
                      </span>
                    </div>
                  </div>
                </div>
                <div className="mt-5">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/25 bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
                    <Sparkles className="h-3 w-3" /> Live · Stage 4 AI Album Engine
                  </span>
                  <h3 className="mt-2.5 text-2xl font-bold text-white">
                    3D Hardcover Folding Album Designer
                  </h3>
                  <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-slate-400">
                    Pixel-based AI analyzes your selected photos to recommend only the top 6
                    matching bokeh backgrounds, applies face-safe natural-aspect framing, adds
                    poetic 2–3 word event quotes, and opens in a realistic 3D page-turning viewer
                    with print-ready PDF export.
                  </p>
                </div>
              </SpotlightCard>
            </CinematicReveal>

            {/* Stacked Right Feature Cards */}
            <div className="grid gap-5 lg:col-span-5">
              {[
                {
                  icon: ShieldCheck,
                  title: "Multi-Tenant Security & RBAC",
                  desc: "Strict studio_id isolation, least-privilege roles (Owner, Admin, Photographer, Editor, Designer), and append-only audit logs.",
                  badge: "Live",
                  accent: "text-emerald-300 bg-emerald-500/15 border-emerald-400/20",
                },
                {
                  icon: MessageSquareText,
                  title: "AI Photo Assistant & Smart Quotes",
                  desc: "Floating Ask-AI concierge helps guests find shots by vibe, faces, or moments — while every album slide carries a short poetic quote.",
                  badge: "Live",
                  accent: "text-indigo-300 bg-indigo-500/15 border-indigo-400/20",
                },
                {
                  icon: Layers,
                  title: "Firebase Now → Cloud DB Ready",
                  desc: "Clean repository abstraction with normalized schemas so scaling to PostgreSQL / Cloud SQL later requires zero UI rewrite.",
                  badge: "Architecture",
                  accent: "text-amber-300 bg-amber-500/15 border-amber-400/20",
                },
              ].map((card, idx) => (
                <CinematicReveal key={card.title} delay={idx * 0.08}>
                  <SpotlightCard className="h-full rounded-2xl border border-white/10 bg-white/[0.04] p-5 backdrop-blur-md transition-colors hover:border-indigo-400/40">
                    <div className="flex items-center justify-between">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 text-white">
                        <card.icon className="h-4.5 w-4.5" />
                      </div>
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[10px] font-semibold ${card.accent}`}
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
                  </SpotlightCard>
                </CinematicReveal>
              ))}
            </div>
          </div>
        </section>

        {/* FINAL CTA */}
        <section className="mx-auto max-w-6xl px-5 pb-24 pt-10 sm:px-8">
          <CinematicReveal>
            <SpotlightCard
              spotlightColor="rgba(251, 191, 36, 0.22)"
              className="rounded-3xl border border-white/15 bg-gradient-to-br from-indigo-600/35 via-violet-600/25 to-amber-500/20 p-10 text-center backdrop-blur-2xl sm:p-14"
            >
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-widest text-amber-200">
                <UploadCloud className="h-3.5 w-3.5" /> Ready for your next event
              </span>
              <h2 className="mx-auto mt-5 max-w-2xl text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
                Give every guest their memories before the night ends.
              </h2>
              <p className="mx-auto mt-4 max-w-xl text-sm text-slate-200 sm:text-base">
                Launch your isolated {BRAND.name} workspace in under 60 seconds and deliver
                AI-enhanced galleries, 3D folding albums, collages, frames &amp; video reels.
              </p>
              <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5">
                <Link
                  href="/signup"
                  className="group inline-flex items-center gap-2 rounded-xl bg-white px-7 py-3.5 text-sm font-bold text-slate-950 shadow-xl transition-transform hover:scale-105"
                >
                  Create your studio
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </Link>
                <Link
                  href="/login"
                  className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-7 py-3.5 text-sm font-semibold text-white backdrop-blur-md transition-colors hover:bg-white/20"
                >
                  Sign in
                </Link>
              </div>
            </SpotlightCard>
          </CinematicReveal>
        </section>
      </main>

      {/* Footer */}
      <footer className="relative z-10 border-t border-white/10 bg-[#05070e]/90 backdrop-blur-md">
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
