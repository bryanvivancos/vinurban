import { redirect } from "next/navigation";
import { getCurrentProfile } from "@/services/auth";
import { homePathForRole } from "@/types/database";

export default async function HomePage() {
  const profile = await getCurrentProfile();
  if (!profile || !profile.is_active) redirect("/login");
  redirect(homePathForRole(profile.role));
}
