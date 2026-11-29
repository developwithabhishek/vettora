import "server-only";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { dashboardPath, isRole, type Role } from "@/lib/roles";

export type Profile = {
  id: string;
  role: Role;
  fullName: string | null;
};

/** Returns the signed-in user's profile, or null if not signed in / no profile. */
export async function getCurrentProfile(): Promise<Profile | null> {
  const supabase = await createClient();

  // getClaims() verifies the JWT; never trust getSession() on the server.
  const { data, error } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (error || !userId) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, role, full_name")
    .eq("id", userId)
    .maybeSingle();

  if (!profile || !isRole(profile.role)) return null;
  return { id: profile.id, role: profile.role, fullName: profile.full_name };
}

/**
 * Server-side guard for a role's section. proxy.ts already redirects, but
 * pages re-check close to the data as the Next.js docs recommend.
 */
export async function requireRole(role: Role): Promise<Profile> {
  const profile = await getCurrentProfile();
  if (!profile) redirect("/login");
  if (profile.role !== role) redirect(dashboardPath(profile.role));
  return profile;
}
