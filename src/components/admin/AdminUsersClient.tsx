"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

interface UserRow {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  isActive: boolean;
  role: { code: string; name: string };
}

interface AuditRow {
  id: string;
  action: string;
  entityType: string;
  entityId: string;
  createdAt: string | Date;
  actorUser: { name: string; email: string } | null;
}

export function AdminUsersClient({
  users,
  auditLogs,
}: {
  users: UserRow[];
  auditLogs: AuditRow[];
}) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [roleCode, setRoleCode] = useState("ORDER_MANAGER");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  async function handleCreateUser(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password, roleCode }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? "Failed to create staff user.");
        return;
      }
      setNotice("Staff account created.");
      setName("");
      setEmail("");
      setPassword("");
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-brand-ink">
          Staff RBAC & Security Audit Logs
        </h1>
        <p className="text-xs text-brand-ink-muted">
          Owner-only control over operational staff roles and security audit events.
        </p>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}
      {notice && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          {notice}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="rounded-2xl border border-brand-border bg-brand-surface p-5 lg:col-span-7">
          <h2 className="text-sm font-bold text-brand-ink">Staff Accounts</h2>
          <ul className="mt-3 divide-y divide-white/10 text-xs">
            {users.map((u) => (
              <li key={u.id} className="flex items-center justify-between py-2.5">
                <div>
                  <p className="font-semibold text-brand-ink">{u.name}</p>
                  <p className="text-brand-ink-muted">{u.email}</p>
                </div>
                <span className="rounded-full bg-[#d926a9]/15 px-2.5 py-0.5 font-semibold text-brand-primary">
                  {u.role.code}
                </span>
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-2xl border border-brand-border bg-brand-surface p-5 lg:col-span-5">
          <h2 className="text-sm font-bold text-brand-ink">Add Staff Member</h2>
          <form onSubmit={handleCreateUser} className="mt-3 space-y-2.5 text-xs">
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Full Name"
              className="min-h-[40px] w-full rounded-xl border border-brand-border px-3"
            />
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Staff Email"
              className="min-h-[40px] w-full rounded-xl border border-brand-border px-3"
            />
            <input
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Password (min 8 chars)"
              className="min-h-[40px] w-full rounded-xl border border-brand-border px-3"
            />
            <select
              value={roleCode}
              onChange={(e) => setRoleCode(e.target.value)}
              className="min-h-[40px] w-full rounded-xl border border-brand-border bg-[#131317] px-3"
            >
              <option value="ORDER_MANAGER">Order Manager</option>
              <option value="INVENTORY_MANAGER">Procurement & Inventory Manager</option>
              <option value="CATALOG_MANAGER">Catalog Manager</option>
              <option value="OWNER">Owner</option>
            </select>
            <button
              type="submit"
              disabled={busy}
              className="min-h-[42px] w-full rounded-xl bg-brand-primary font-semibold text-white"
            >
              Create Staff Account
            </button>
          </form>
        </section>
      </div>

      <section className="rounded-2xl border border-brand-border bg-brand-surface p-5">
        <h2 className="text-sm font-bold text-brand-ink">Recent Security & Ops Audit Log</h2>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[600px] text-left text-xs">
            <thead className="border-b border-white/10 text-slate-500">
              <tr>
                <th className="py-2 pr-3">Action</th>
                <th className="py-2 pr-3">Entity</th>
                <th className="py-2 pr-3">Actor</th>
                <th className="py-2 pr-3">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {auditLogs.map((log) => (
                <tr key={log.id}>
                  <td className="py-2 pr-3 font-mono font-semibold">{log.action}</td>
                  <td className="py-2 pr-3">
                    {log.entityType} ({log.entityId})
                  </td>
                  <td className="py-2 pr-3">
                    {log.actorUser ? log.actorUser.name : "System / Guest"}
                  </td>
                  <td className="py-2 pr-3 text-brand-ink-muted">
                    {new Date(log.createdAt).toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
