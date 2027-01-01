"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Camera,
  CalendarDays,
  ChevronDown,
  Crown,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  ShieldCheck,
  Users,
  X,
} from "lucide-react";
import { useAuth } from "@/lib/auth/AuthContext";
import { BRAND, isPlatformAdminEmail } from "@/config/brand";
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

  const handleSignOut = async () => {
    await signOut();
    router.push("/login");
  };

  return (
    <div className="flex min-h-screen bg-slate-50">
      {/* Mobile overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/40 lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-slate-200 bg-white transition-transform lg:static lg:translate-x-0",
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        )}
      >
        <div className="flex h-16 items-center justify-between border-b border-slate-100 px-5">
          <Link href="/dashboard" className="flex items-center gap-2.5">
            <div
              className="flex h-8 w-8 items-center justify-center rounded-lg text-white"
              style={{ backgroundColor: activeStudio.brand_color || BRAND.defaultBrandColor }}
            >
              <Camera className="h-4 w-4" />
            </div>
            <span className="text-base font-bold tracking-tight text-slate-900">
              {BRAND.name}
            </span>
          </Link>
          <button
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 lg:hidden"
            onClick={() => setMobileOpen(false)}
            aria-label="Close navigation"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Workspace Switcher */}
        <div className="border-b border-slate-100 p-4">
          <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Studio Workspace
          </label>
          <div className="relative">
            <select
              value={activeStudio.id}
              onChange={(e) => switchStudio(e.target.value)}
              className="w-full appearance-none rounded-lg border border-slate-200 bg-slate-50 py-2 pl-3 pr-8 text-sm font-medium text-slate-900 focus:border-indigo-500 focus:outline-none"
            >
              {studios.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-2.5 top-2.5 h-4 w-4 text-slate-400" />
          </div>
          <div className="mt-2">
            <span className="text-[11px] text-slate-500">
              {activeMembership ? ROLE_LABELS[activeMembership.role] : "Member"}
            </span>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 space-y-1 p-3">
          {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
            const active =
              pathname === href || (href !== "/dashboard" && pathname.startsWith(href));
            return (
              <Link
                key={href}
                href={href}
                onClick={() => setMobileOpen(false)}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                  active
                    ? "bg-indigo-50 text-indigo-700"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                )}
              >
                <Icon className="h-4 w-4" />
                {label}
              </Link>
            );
          })}

          {isPlatformAdminEmail(firebaseUser.email) && (
            <div className="pt-3 mt-3 border-t border-slate-100">
              <p className="px-3 mb-1 text-[10px] font-semibold uppercase tracking-wider text-amber-600">
                Owner Only
              </p>
              <Link
                href="/admin"
                onClick={() => setMobileOpen(false)}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                  pathname.startsWith("/admin")
                    ? "bg-amber-50 text-amber-800 ring-1 ring-amber-200"
                    : "text-amber-700 hover:bg-amber-50"
                )}
              >
                <Crown className="h-4 w-4" />
                Platform Admin
              </Link>
            </div>
          )}
        </nav>

        {/* User Footer */}
        <div className="border-t border-slate-100 p-4">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-slate-900">
                {profile?.display_name ?? "Studio User"}
              </p>
              <p className="truncate text-xs text-slate-500">
                {profile?.email ?? firebaseUser.email}
              </p>
            </div>
            <button
              onClick={handleSignOut}
              title="Sign out"
              className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-rose-600"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-16 items-center justify-between border-b border-slate-200 bg-white px-4 lg:hidden">
          <button
            onClick={() => setMobileOpen(true)}
            className="rounded-lg p-2 text-slate-600 hover:bg-slate-100"
            aria-label="Open menu"
          >
            <Menu className="h-5 w-5" />
          </button>
          <span className="text-sm font-semibold text-slate-900">
            {activeStudio.name}
          </span>
          <div className="w-9" />
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
