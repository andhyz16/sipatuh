import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { AdminDashboardClient } from "@/components/admin/AdminDashboardClient";

export default async function AdminPage() {
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }
  if (session.role !== "SUPER_ADMIN") {
    redirect("/wp");
  }

  return <AdminDashboardClient adminName={session.fullName} />;
}
