import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getCurrentProfile } from "@/lib/auth";
import { dashboardPath } from "@/lib/roles";

// proxy.ts normally redirects "/" before this renders; this is a fallback.
export default function Home() {
  return (
    <Suspense>
      <RedirectHome />
    </Suspense>
  );
}

async function RedirectHome(): Promise<null> {
  const profile = await getCurrentProfile();
  redirect(profile ? dashboardPath(profile.role) : "/login");
}
