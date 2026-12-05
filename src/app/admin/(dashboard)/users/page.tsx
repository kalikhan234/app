import { UserManager, type UserRow } from "@/components/admin/user-manager";
import { getSessionUser } from "@/lib/auth";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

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
        <h1 className="text-2xl font-semibold tracking-tight text-ink">Team &amp; access</h1>
        <p className="mt-1 text-sm text-ink-muted">
          Administrators can manage webinars, participants and certificates. Super admins can also manage accounts.
        </p>
      </div>
      <UserManager users={rows} currentUserId={session?.id ?? ""} isSuperAdmin={session?.role === "super_admin"} />
    </div>
  );
}
