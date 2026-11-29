import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { dashboardPath, isRole, sectionRole, type Role } from "@/lib/roles";

const AUTH_PAGES = ["/login", "/signup"];

export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet, headers) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options)
          );
          Object.entries(headers ?? {}).forEach(([key, value]) =>
            response.headers.set(key, value)
          );
        },
      },
    }
  );

  // Do not run code between createServerClient and getClaims():
  // this call refreshes the session and writes updated cookies.
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;

  const { pathname } = request.nextUrl;
  const section = sectionRole(pathname);
  const isAuthPage = AUTH_PAGES.includes(pathname);
  const isHome = pathname === "/";

  // Redirect while keeping any refreshed auth cookies.
  const redirectTo = (path: string) => {
    const url = request.nextUrl.clone();
    url.pathname = path;
    url.search = "";
    const redirect = NextResponse.redirect(url);
    response.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie));
    response.headers.forEach((value, key) => {
      if (key.toLowerCase() === "cache-control") redirect.headers.set(key, value);
    });
    return redirect;
  };

  if (!userId) {
    // Signed-out visitors may see the landing page at "/".
    if (section) return redirectTo("/login");
    return response;
  }

  if (section || isAuthPage || isHome) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", userId)
      .maybeSingle();
    const role: Role | null = isRole(profile?.role) ? profile.role : null;

    if (!role) {
      // Signed in but no profile row: let them reach /login to see the error.
      if (section || isHome) return redirectTo("/login");
      return response;
    }

    if (isAuthPage || isHome) return redirectTo(dashboardPath(role));
    if (section && section !== role) return redirectTo(dashboardPath(role));
  }

  return response;
}
