"use client";

import React, { useEffect, useState } from "react";
import { ShieldCheck } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { Card } from "@/components/ui/primitives";
import { useAuth } from "@/lib/auth/AuthContext";
import { getRepositories } from "@/lib/repositories";
import type { AuditLog } from "@/lib/domain/types";
import { formatDateTime } from "@/lib/utils";

export default function AuditPage() {
  const { activeStudio, can } = useAuth();
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!activeStudio || !can("audit:view")) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const rows = await getRepositories().auditLogs.listByStudio(
          activeStudio.id,
          100
        );
        if (!cancelled) setLogs(rows);
      } catch (err) {
        console.error("Failed to fetch audit logs:", err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [activeStudio, can]);

  return (
    <AppShell>
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Security &amp; Audit Logs
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Append-only record of memberships, QR sharing, media uploads, deletions, and studio actions.
        </p>
      </div>

      <Card className="mt-6 overflow-hidden">
        {!can("audit:view") ? (
          <div className="p-10 text-center text-sm text-slate-500">
            Your current role does not have permission to view audit logs.
          </div>
        ) : loading ? (
          <div className="p-8 text-center text-sm text-slate-500">
            Loading audit history...
          </div>
        ) : logs.length === 0 ? (
          <div className="p-10 text-center">
            <ShieldCheck className="mx-auto h-8 w-8 text-slate-300" />
            <p className="mt-2 text-sm text-slate-500">No audit entries yet.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3">Timestamp</th>
                  <th className="px-5 py-3">Action</th>
                  <th className="px-5 py-3">Actor</th>
                  <th className="px-5 py-3">Target</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {logs.map((l) => (
                  <tr key={l.id} className="hover:bg-slate-50">
                    <td className="whitespace-nowrap px-5 py-3 text-xs text-slate-500">
                      {formatDateTime(l.created_at)}
                    </td>
                    <td className="px-5 py-3">
                      <code className="rounded bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-800">
                        {l.action}
                      </code>
                    </td>
                    <td className="px-5 py-3 text-xs text-slate-700">
                      {l.actor_name}
                    </td>
                    <td className="px-5 py-3 text-xs text-slate-500">
                      {l.target_type} · {l.target_id.slice(0, 8)}…
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </AppShell>
  );
}
