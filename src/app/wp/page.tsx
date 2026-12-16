import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";

export default async function WpDisabledPage() {
  const session = await getSession();
  if (session?.role === "SUPER_ADMIN") {
    redirect("/admin");
  }
  redirect("/login");
}
