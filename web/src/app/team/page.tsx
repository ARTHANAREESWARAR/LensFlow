"use client";

import React, { useCallback, useEffect, useState } from "react";
import { MailPlus, Shield, Trash2 } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { Button, Card, Input, Label } from "@/components/ui/primitives";
import { useAuth } from "@/lib/auth/AuthContext";
import { getRepositories } from "@/lib/repositories";
import type { Invitation, StudioMembership, StudioRole } from "@/lib/domain/types";
import {
  DEFAULT_ROLE_PERMISSIONS,
  ROLE_DESCRIPTIONS,
  ROLE_LABELS,
} from "@/lib/domain/permissions";
import { formatDate } from "@/lib/utils";

const INVITABLE_ROLES: StudioRole[] = [
  "studio_admin",
  "photographer",
  "editor",
  "album_designer",
  "client_manager",
  "finance_readonly",
];

export default function TeamPage() {
  const { activeStudio, profile, can } = useAuth();
  const [members, setMembers] = useState<StudioMembership[]>([]);
  const [invitations, setInvitations] = useState<Invitation[]>([]);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<StudioRole>("photographer");
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    if (!activeStudio) return;
    try {
      const repos = getRepositories();
      const mems = await repos.memberships.listByStudio(activeStudio.id);
      setMembers(mems);
      if (can("team:manage")) {
        const invs = await repos.invitations.listByStudio(activeStudio.id);
        setInvitations(invs);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load team.");
    }
  }, [activeStudio, can]);

  useEffect(() => {
    load();
  }, [load]);

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeStudio || !profile) return;
    setError(null);
    setNotice(null);
    setSubmitting(true);
    try {
      const repos = getRepositories();
      const inv = await repos.invitations.create({
        studio_id: activeStudio.id,
        studio_name: activeStudio.name,
        email: inviteEmail.trim().toLowerCase(),
        role: inviteRole,
        permissions: DEFAULT_ROLE_PERMISSIONS[inviteRole],
        invited_by_user_id: profile.id,
        expires_at: new Date(Date.now() + 7 * 86400 * 1000).toISOString(),
      });
      await repos.auditLogs.log({
        studio_id: activeStudio.id,
        actor_user_id: profile.id,
        actor_name: profile.display_name,
        action: "team.invited",
        target_type: "invitation",
        target_id: inv.id,
        metadata: { email: inv.email, role: inv.role },
      });
      setInvitations((prev) => [inv, ...prev]);
      setInviteEmail("");
      setNotice(`Invitation created for ${inv.email} (${ROLE_LABELS[inv.role]}).`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send invite.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleRevoke = async (inv: Invitation) => {
    try {
      await getRepositories().invitations.revoke(inv.id);
      setInvitations((prev) =>
        prev.map((i) => (i.id === inv.id ? { ...i, status: "revoked" } : i))
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not revoke invite.");
    }
  };

  const handleRoleUpdate = async (mem: StudioMembership, newRole: StudioRole) => {
    if (!activeStudio || !profile) return;
    try {
      const repos = getRepositories();
      const perms = DEFAULT_ROLE_PERMISSIONS[newRole];
      await repos.memberships.updateRole(mem.id, newRole, perms);
      await repos.auditLogs.log({
        studio_id: activeStudio.id,
        actor_user_id: profile.id,
        actor_name: profile.display_name,
        action: "team.role_updated",
        target_type: "membership",
        target_id: mem.id,
        metadata: { user_email: mem.user_email, role: newRole },
      });
      setMembers((prev) =>
        prev.map((m) => (m.id === mem.id ? { ...m, role: newRole, permissions: perms } : m))
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update role.");
    }
  };

  return (
    <AppShell>
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Team &amp; Least-Privilege Roles
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Invite photographers, editors, album designers, and managers with scoped permissions.
        </p>
      </div>

      {error && (
        <div className="mt-4 rounded-lg bg-rose-50 p-3 text-xs text-rose-700 ring-1 ring-rose-200">
          {error}
        </div>
      )}
      {notice && (
        <div className="mt-4 rounded-lg bg-emerald-50 p-3 text-xs text-emerald-700 ring-1 ring-emerald-200">
          {notice}
        </div>
      )}

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        {/* Members List */}
        <Card className="lg:col-span-2 overflow-hidden">
          <div className="border-b border-slate-100 px-5 py-4">
            <h2 className="text-sm font-semibold text-slate-900">
              Active Members ({members.length})
            </h2>
          </div>
          <div className="divide-y divide-slate-100">
            {members.map((m) => (
              <div
                key={m.id}
                className="flex flex-wrap items-center justify-between gap-4 px-5 py-4"
              >
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    {m.user_name}
                  </p>
                  <p className="text-xs text-slate-500">
                    {m.user_email} · {m.permissions.length} permissions
                  </p>
                </div>
                {can("team:manage") && m.role !== "owner" ? (
                  <select
                    value={m.role}
                    onChange={(e) =>
                      handleRoleUpdate(m, e.target.value as StudioRole)
                    }
                    className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700"
                  >
                    {INVITABLE_ROLES.map((r) => (
                      <option key={r} value={r}>
                        {ROLE_LABELS[r]}
                      </option>
                    ))}
                  </select>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700">
                    <Shield className="h-3 w-3" /> {ROLE_LABELS[m.role]}
                  </span>
                )}
              </div>
            ))}
          </div>
        </Card>

        {/* Invite Form */}
        {can("team:manage") && (
          <Card className="p-5 h-fit">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
              <MailPlus className="h-4 w-4 text-indigo-600" /> Invite Team Member
            </h2>
            <form onSubmit={handleInvite} className="mt-4 space-y-4">
              <div>
                <Label htmlFor="invite-email">Email address</Label>
                <Input
                  id="invite-email"
                  type="email"
                  required
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  placeholder="editor@studio.com"
                />
              </div>
              <div>
                <Label htmlFor="invite-role">Role</Label>
                <select
                  id="invite-role"
                  value={inviteRole}
                  onChange={(e) => setInviteRole(e.target.value as StudioRole)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900"
                >
                  {INVITABLE_ROLES.map((r) => (
                    <option key={r} value={r}>
                      {ROLE_LABELS[r]}
                    </option>
                  ))}
                </select>
                <p className="mt-1.5 text-[11px] leading-relaxed text-slate-500">
                  {ROLE_DESCRIPTIONS[inviteRole]}
                </p>
              </div>
              <Button type="submit" className="w-full" disabled={submitting}>
                {submitting ? "Creating invite..." : "Send invitation"}
              </Button>
            </form>
          </Card>
        )}
      </div>

      {/* Pending Invitations */}
      {can("team:manage") && invitations.length > 0 && (
        <Card className="mt-6 overflow-hidden">
          <div className="border-b border-slate-100 px-5 py-4">
            <h2 className="text-sm font-semibold text-slate-900">
              Invitations ({invitations.length})
            </h2>
          </div>
          <div className="divide-y divide-slate-100">
            {invitations.map((inv) => (
              <div
                key={inv.id}
                className="flex flex-wrap items-center justify-between gap-4 px-5 py-3.5 text-sm"
              >
                <div>
                  <p className="font-medium text-slate-900">{inv.email}</p>
                  <p className="text-xs text-slate-500">
                    {ROLE_LABELS[inv.role]} · Expires {formatDate(inv.expires_at)}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium capitalize text-slate-700">
                    {inv.status}
                  </span>
                  {inv.status === "pending" && (
                    <button
                      onClick={() => handleRevoke(inv)}
                      className="text-rose-600 hover:text-rose-700"
                      title="Revoke invitation"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}
    </AppShell>
  );
}
