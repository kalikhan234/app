import { UserManager, type UserRow } from "@/components/admin/user-manager";
import { getSessionUser } from "@/lib/auth";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export const metadata = { title: "مدیران و دسترسی" };

export default async function UsersPage() {
  const session = await getSessionUser();
  const users = await db.adminUser.findMany({ orderBy: [{ role: "desc" }, { createdAt: "asc" }] });

  const rows: UserRow[] = users.map((user) => ({
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    active: user.active,
    lastLoginAt: user.lastLoginAt ? user.lastLoginAt.toISOString() : null,
  }));

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-[22px] font-bold text-ink">مدیران و دسترسی</h1>
        <p className="mt-1 max-w-2xl text-[13px] leading-[1.9] text-ink-muted">
          مدیران می‌توانند وبینارها، شرکت‌کنندگان و گواهی‌نامه‌ها را مدیریت کنند. مدیر ارشد همچنین می‌تواند حساب‌ها را
          بسازد و دسترسی‌ها را تغییر دهد.
        </p>
      </div>
      <UserManager users={rows} currentUserId={session?.id ?? ""} isSuperAdmin={session?.role === "super_admin"} />
    </div>
  );
}
