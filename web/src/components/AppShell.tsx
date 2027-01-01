"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  Camera,
  CalendarDays,
  ChevronDown,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  ShieldCheck,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import { useAuth } from "@/lib/auth/AuthContext";
import { BRAND } from "@/config/brand";
import { ROLE_LABELS } from "@/lib/domain/permissions";
import { cn } from "@/lib/utils";
import { PageLoader } from "./ui/primitives";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/events", label: "Events & QR", icon: CalendarDays },
  { href: "/team", label: "Team & Roles", icon: Users },
  { href: "/audit", label: "Audit Logs", icon: ShieldCheck },
  { href: "/settings", label: "Studio Settings", icon: Settings },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const {
    firebaseUser,
    profile,
    loading,
    studios,
    activeStudio,
    activeMembership,
    switchStudio,
    signOut,
  } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);

  if (loading) return <PageLoader label={`Loading ${BRAND.name}...`} />;

  if (!firebaseUser) {
    router.replace("/login");
    return <PageLoader label="Redirecting to sign in..." />;
  }

  if (!activeStudio) {
    router.replace("/onboarding");
    return <PageLoader label="Opening studio setup..." />;
  }

  const brandColor = activeStudio.brand_color || BRAND.defaultBrandColor;
  const initials = (profile?.display_name || "S")
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const handleSignOut = async () => {
    await signOut();
    router.push("/login");
  };

  return (
    <div className="relative flex min-h-screen overflow-x-clip bg-slate-50">
      {/* Subtle drifting ambient wash on main workspace canvas */}
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden lg:left-64">
        <div
          className="lf-aurora-a absolute -right-24 -top-24 h-80 w-80 rounded-full opacity-[0.10] blur-[100px]"
          style={{ backgroundColor: brandColor }}
        />
        <div className="lf-aurora-b absolute -bottom-24 left-12 h-80 w-80 rounded-full bg-indigo-400/15 blur-[110px]" />
      </div>

      {/* Mobile overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-950/60 backdrop-blur-sm lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sleek Dark Obsidian Sidebar */}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-slate-800/80 bg-[#0b1020] text-slate-200 transition-transform duration-300 lg:static lg:translate-x-0",
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        )}
      >
        {/* Brand Header */}
        <div className="flex h-16 items-center justify-between border-b border-white/10 px-5">
          <Link href="/dashboard" className="group flex items-center gap-2.5">
            <motion.div
              whileHover={{ rotate: -8, scale: 1.08 }}
              className="relative flex h-9 w-9 items-center justify-center rounded-xl text-white shadow-lg"
              style={{
                backgroundColor: brandColor,
                boxShadow: `0 6px 20px -4px ${brandColor}80`,
              }}
            >
              <Camera className="h-4.5 w-4.5" />
            </motion.div>
            <div>
              <span className="block text-base font-bold leading-none tracking-tight text-white">
                {BRAND.name}
              </span>
              <span className="mt-0.5 inline-flex items-center gap-1 text-[10px] font-medium text-emerald-400">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                Cloud Live
              </span>
            </div>
          </Link>
          <button
            className="rounded-lg p-1 text-slate-400 hover:bg-white/10 hover:text-white lg:hidden"
            onClick={() => setMobileOpen(false)}
            aria-label="Close navigation"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Studio Workspace Switcher */}
        <div className="border-b border-white/10 p-4">
          <label className="mb-1.5 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-widest text-slate-400">
            <Sparkles className="h-3 w-3 text-amber-400" />
            Studio Workspace
          </label>
          <div className="relative">
            <select
              value={activeStudio.id}
              onChange={(e) => switchStudio(e.target.value)}
              className="w-full appearance-none rounded-xl border border-white/15 bg-white/5 py-2.5 pl-3 pr-8 text-sm font-semibold text-white transition-colors hover:border-white/25 focus:border-indigo-400 focus:outline-none"
            >
              {studios.map((s) => (
                <option key={s.id} value={s.id} className="bg-slate-900 text-white">
                  {s.name}
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-2.5 top-3 h-4 w-4 text-slate-400" />
          </div>
          <div className="mt-2 flex items-center justify-between">
            <span className="inline-flex items-center rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-semibold text-slate-200">
              {activeMembership ? ROLE_LABELS[activeMembership.role] : "Member"}
            </span>
            <span className="text-[10px] text-slate-500">
              {activeStudio.currency} · IST
            </span>
          </div>
        </div>

        {/* Animated Navigation */}
        <nav className="flex-1 space-y-1 p-3">
          {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
            const cleanPath = pathname.replace(/\/$/, "") || "/";
            const active =
              cleanPath === href ||
              (href !== "/dashboard" && cleanPath.startsWith(href));
            return (
              <Link
                key={href}
                href={href}
                onClick={() => setMobileOpen(false)}
                className={cn(
                  "group relative flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors",
                  active
                    ? "text-white"
                    : "text-slate-400 hover:bg-white/5 hover:text-white"
                )}
              >
                {active && (
                  <motion.span
                    layoutId="studio-nav-pill"
                    transition={{ type: "spring", stiffness: 380, damping: 32 }}
                    className="absolute inset-0 rounded-xl border border-white/15 bg-white/10"
                  />
                )}
                <Icon
                  className={cn(
                    "relative z-10 h-4 w-4 transition-transform group-hover:scale-110",
                    active ? "text-amber-300" : "text-slate-400 group-hover:text-white"
                  )}
                />
                <span className="relative z-10">{label}</span>
              </Link>
            );
          })}
        </nav>

        {/* User Footer */}
        <div className="border-t border-white/10 p-4">
          <div className="flex items-center justify-between gap-2.5 rounded-xl bg-white/5 p-2.5">
            <div className="flex min-w-0 items-center gap-2.5">
              <div
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-xs font-bold text-white"
                style={{ backgroundColor: brandColor }}
              >
                {initials}
              </div>
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-white">
                  {profile?.display_name ?? "Studio User"}
                </p>
                <p className="truncate text-[10px] text-slate-400">
                  {profile?.email ?? firebaseUser.email}
                </p>
              </div>
            </div>
            <button
              onClick={handleSignOut}
              title="Sign out"
              className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-rose-500/20 hover:text-rose-300"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="relative z-10 flex min-w-0 flex-1 flex-col">
        <header className="flex h-16 items-center justify-between border-b border-slate-200/80 bg-white/80 px-4 backdrop-blur-md lg:hidden">
          <button
            onClick={() => setMobileOpen(true)}
            className="rounded-lg p-2 text-slate-700 hover:bg-slate-100"
            aria-label="Open menu"
          >
            <Menu className="h-5 w-5" />
          </button>
          <span className="text-sm font-bold text-slate-900">
            {activeStudio.name}
          </span>
          <div
            className="flex h-7 w-7 items-center justify-center rounded-lg text-[10px] font-bold text-white"
            style={{ backgroundColor: brandColor }}
          >
            {initials}
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <motion.div
            key={pathname}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: "easeOut" }}
          >
            {children}
          </motion.div>
        </main>
      </div>
    </div>
  );
}
