import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { WpDashboardClient } from "@/components/wp/WpDashboardClient";

export default async function WpPage() {
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }
  if (session.role === "SUPER_ADMIN") {
    redirect("/admin");
  }

  return <WpDashboardClient />;
}
