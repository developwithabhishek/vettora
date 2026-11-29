"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { SIGNUP_ROLES, dashboardPath, isRole, type SignupRole } from "@/lib/roles";

export type AuthFormState = {
  error?: string;
  message?: string;
  fields?: Record<string, string>;
} | undefined;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD = 8;

function str(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

export async function login(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const email = str(formData, "email");
  const password = String(formData.get("password") ?? "");
  const fields = { email };

  if (!EMAIL_RE.test(email) || !password) {
    return { error: "Enter your email and password.", fields };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });

  if (error || !data.user) {
    const message =
      error?.code === "email_not_confirmed"
        ? "Please confirm your email address before logging in."
        : "Invalid email or password.";
    return { error: message, fields };
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", data.user.id)
    .maybeSingle();

  if (!profile || !isRole(profile.role)) {
    await supabase.auth.signOut();
    return { error: "Your account has no profile yet. Please contact support.", fields };
  }

  redirect(dashboardPath(profile.role));
}

export async function signup(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const fullName = str(formData, "full_name");
  const email = str(formData, "email");
  const password = String(formData.get("password") ?? "");
  const role = str(formData, "role");
  const fields = { full_name: fullName, email, role };

  if (!fullName) return { error: "Enter your full name.", fields };
  if (!EMAIL_RE.test(email)) return { error: "Enter a valid email address.", fields };
  if (password.length < MIN_PASSWORD) {
    return { error: `Password must be at least ${MIN_PASSWORD} characters.`, fields };
  }
  if (!(SIGNUP_ROLES as readonly string[]).includes(role)) {
    return { error: "Choose Candidate or HR.", fields };
  }

  const h = await headers();
  const origin =
    h.get("origin") ?? process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      // The database trigger creates the profiles row from this metadata.
      data: { full_name: fullName, role: role as SignupRole },
      emailRedirectTo: `${origin}/auth/callback`,
    },
  });

  if (error) return { error: error.message, fields };

  // Email confirmation disabled: we already have a session.
  if (data.session) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", data.session.user.id)
      .maybeSingle();
    redirect(isRole(profile?.role) ? dashboardPath(profile.role) : "/login");
  }

  return {
    message: "Account created. Check your email to confirm your address, then log in.",
  };
}

export async function logout() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
