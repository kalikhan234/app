"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Badge, Button, Card, CardHeader, inputClass, selectClass } from "@/components/ui/kit";

export type UserRow = {
  id: string;
  name: string;
  email: string;
  role: string;
  active: boolean;
  lastLoginAt: string | null;
};

export function UserManager({ users, currentUserId, isSuperAdmin }: { users: UserRow[]; currentUserId: string; isSuperAdmin: boolean }) {
  const router = useRouter();
  const [form, setForm] = useState({ name: "", email: "", password: "", role: "admin" });
  const [busy, setBusy] = useState("");
  const [notice, setNotice] = useState("");

  async function create() {
    setBusy("create");
    setNotice("");
    try {
      const response = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload?.error?.message ?? "Could not add user");
      setForm({ name: "", email: "", password: "", role: "admin" });
      setNotice("User added.");
      router.refresh();
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Could not add user");
    } finally {
      setBusy("");
    }
  }

  async function patch(id: string, body: Record<string, unknown>) {
    setBusy(id);
    setNotice("");
    try {
      const response = await fetch(`/api/admin/users/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload?.error?.message ?? "Could not update user");
      router.refresh();
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Could not update user");
    } finally {
      setBusy("");
    }
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader title="Administrators" subtitle="Anyone listed here can sign in to the management console." />
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-tint text-left text-[11px] uppercase tracking-wide text-ink-faint">
              <tr>
                <th className="px-4 py-2 font-medium">Name</th>
                <th className="px-4 py-2 font-medium">Email</th>
                <th className="px-4 py-2 font-medium">Role</th>
                <th className="px-4 py-2 font-medium">Status</th>
                <th className="px-4 py-2 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {users.map((user) => (
                <tr key={user.id} className="align-middle">
                  <td className="px-4 py-2.5 font-medium text-ink">
                    {user.name}
                    {user.id === currentUserId && <span className="ml-1.5 text-[11px] text-ink-faint">(you)</span>}
                  </td>
                  <td className="px-4 py-2.5 text-ink-soft">{user.email}</td>
                  <td className="px-4 py-2.5">
                    {isSuperAdmin ? (
                      <select
                        value={user.role}
                        onChange={(event) => patch(user.id, { role: event.target.value })}
                        disabled={busy === user.id}
                        className={`${selectClass} h-8 w-36 text-xs`}
                      >
                        <option value="admin">admin</option>
                        <option value="super_admin">super_admin</option>
                      </select>
                    ) : (
                      <Badge tone={user.role === "super_admin" ? "brand" : "neutral"}>{user.role}</Badge>
                    )}
                  </td>
                  <td className="px-4 py-2.5">
                    <Badge tone={user.active ? "ok" : "muted"}>{user.active ? "active" : "disabled"}</Badge>
                  </td>
                  <td className="px-4 py-2.5 text-right">
                    {isSuperAdmin && (
                      <Button
                        size="sm"
                        variant="secondary"
                        disabled={busy === user.id || user.id === currentUserId}
                        onClick={() => patch(user.id, { active: !user.active })}
                      >
                        {user.active ? "Disable" : "Enable"}
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {isSuperAdmin && (
        <Card>
          <CardHeader title="Add administrator" subtitle="Passwords must be at least 10 characters." />
          <div className="grid gap-3 p-4 sm:grid-cols-4">
            <input
              value={form.name}
              onChange={(event) => setForm((prev) => ({ ...prev, name: event.target.value }))}
              placeholder="Full name"
              className={`${inputClass} h-10`}
            />
            <input
              value={form.email}
              onChange={(event) => setForm((prev) => ({ ...prev, email: event.target.value }))}
              placeholder="Email"
              type="email"
              className={`${inputClass} h-10`}
            />
            <input
              value={form.password}
              onChange={(event) => setForm((prev) => ({ ...prev, password: event.target.value }))}
              placeholder="Temporary password"
              type="password"
              className={`${inputClass} h-10`}
            />
            <div className="flex gap-2">
              <select
                value={form.role}
                onChange={(event) => setForm((prev) => ({ ...prev, role: event.target.value }))}
                className={`${selectClass} h-10`}
              >
                <option value="admin">admin</option>
                <option value="super_admin">super_admin</option>
              </select>
              <Button variant="primary" onClick={create} disabled={busy === "create"}>
                Add
              </Button>
            </div>
          </div>
          {notice && <p className="px-4 pb-4 text-xs text-ink-soft">{notice}</p>}
        </Card>
      )}
    </div>
  );
}
