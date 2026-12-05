"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Badge, Button, Card, CardHeader, inputClass, selectClass } from "@/components/ui/kit";
import { ERROR_FA, ROLE_LABEL } from "@/lib/fa";

export type UserRow = {
  id: string;
  name: string;
  email: string;
  role: string;
  active: boolean;
  lastLoginAt: string | null;
};

export function UserManager({
  users,
  currentUserId,
  isSuperAdmin,
}: {
  users: UserRow[];
  currentUserId: string;
  isSuperAdmin: boolean;
}) {
  const router = useRouter();
  const [form, setForm] = useState({ name: "", email: "", password: "", role: "admin" });
  const [busy, setBusy] = useState("");
  const [notice, setNotice] = useState("");
  const [failed, setFailed] = useState(false);

  async function create() {
    setBusy("create");
    setNotice("");
    setFailed(false);
    try {
      const response = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload?.error?.message ?? ERROR_FA.generic);
      setForm({ name: "", email: "", password: "", role: "admin" });
      setNotice("مدیر جدید افزوده شد.");
      router.refresh();
    } catch {
      setFailed(true);
      setNotice(ERROR_FA.network);
    } finally {
      setBusy("");
    }
  }

  async function patch(id: string, body: Record<string, unknown>) {
    setBusy(id);
    setNotice("");
    setFailed(false);
    try {
      const response = await fetch(`/api/admin/users/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload?.error?.message ?? ERROR_FA.generic);
      router.refresh();
    } catch {
      setFailed(true);
      setNotice(ERROR_FA.network);
    } finally {
      setBusy("");
    }
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader title="مدیران سیستم" description="هر کسی که در این فهرست است می‌تواند وارد پنل مدیریت شود." />
        <div className="overflow-x-auto">
          <table className="w-full text-right text-[13px]">
            <thead className="bg-tint text-[11.5px] text-ink-faint">
              <tr>
                <th className="px-4 py-2 font-medium">نام</th>
                <th className="px-4 py-2 font-medium">ایمیل</th>
                <th className="px-4 py-2 font-medium">نقش</th>
                <th className="px-4 py-2 font-medium">وضعیت</th>
                <th className="px-4 py-2 font-medium">عملیات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {users.map((user) => (
                <tr key={user.id} className="align-middle">
                  <td className="px-4 py-2.5 font-medium text-ink">
                    {user.name}
                    {user.id === currentUserId && <span className="ms-1.5 text-[11px] text-ink-faint">(شما)</span>}
                  </td>
                  <td dir="ltr" className="px-4 py-2.5 text-right text-ink-soft">
                    {user.email}
                  </td>
                  <td className="px-4 py-2.5">
                    {isSuperAdmin ? (
                      <select
                        value={user.role}
                        onChange={(event) => patch(user.id, { role: event.target.value })}
                        disabled={busy === user.id}
                        className={`${selectClass} h-8 w-36 text-[12px]`}
                      >
                        <option value="admin">{ROLE_LABEL.admin}</option>
                        <option value="super_admin">{ROLE_LABEL.super_admin}</option>
                      </select>
                    ) : (
                      <Badge tone={user.role === "super_admin" ? "brand" : "neutral"}>
                        {ROLE_LABEL[user.role] ?? user.role}
                      </Badge>
                    )}
                  </td>
                  <td className="px-4 py-2.5">
                    <Badge tone={user.active ? "success" : "neutral"}>{user.active ? "فعال" : "غیرفعال"}</Badge>
                  </td>
                  <td className="px-4 py-2.5">
                    {isSuperAdmin && (
                      <Button
                        size="sm"
                        variant="secondary"
                        disabled={busy === user.id || user.id === currentUserId}
                        onClick={() => patch(user.id, { active: !user.active })}
                      >
                        {user.active ? "غیرفعال کردن" : "فعال کردن"}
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
          <CardHeader title="افزودن مدیر" description="رمز عبور باید حداقل ۱۰ حرف باشد." />
          <div className="grid gap-3 p-4 sm:grid-cols-4">
            <input
              value={form.name}
              onChange={(event) => setForm((prev) => ({ ...prev, name: event.target.value }))}
              placeholder="نام کامل"
              className={`${inputClass} h-10`}
            />
            <input
              value={form.email}
              onChange={(event) => setForm((prev) => ({ ...prev, email: event.target.value }))}
              placeholder="ایمیل"
              type="email"
              dir="ltr"
              className={`${inputClass} h-10`}
            />
            <input
              value={form.password}
              onChange={(event) => setForm((prev) => ({ ...prev, password: event.target.value }))}
              placeholder="رمز عبور موقت"
              type="password"
              dir="ltr"
              className={`${inputClass} h-10`}
            />
            <div className="flex gap-2">
              <select
                value={form.role}
                onChange={(event) => setForm((prev) => ({ ...prev, role: event.target.value }))}
                className={`${selectClass} h-10`}
              >
                <option value="admin">{ROLE_LABEL.admin}</option>
                <option value="super_admin">{ROLE_LABEL.super_admin}</option>
              </select>
              <Button variant="primary" onClick={create} disabled={busy === "create"}>
                افزودن
              </Button>
            </div>
          </div>
          {notice && <p className={`px-4 pb-4 text-[12px] ${failed ? "text-danger" : "text-ink-soft"}`}>{notice}</p>}
        </Card>
      )}
    </div>
  );
}
