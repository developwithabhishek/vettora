export const ROLES = ["candidate", "hr", "admin"] as const;
export type Role = (typeof ROLES)[number];

/** Roles a user may pick for themselves at signup. Admins are assigned manually. */
export const SIGNUP_ROLES = ["candidate", "hr"] as const;
export type SignupRole = (typeof SIGNUP_ROLES)[number];

export const ROLE_LABELS: Record<Role, string> = {
  candidate: "Candidate",
  hr: "HR",
  admin: "Admin",
};

export function isRole(value: unknown): value is Role {
  return typeof value === "string" && (ROLES as readonly string[]).includes(value);
}

export function dashboardPath(role: Role): string {
  return `/${role}`;
}

/** Returns the role whose section a pathname belongs to, if any. */
export function sectionRole(pathname: string): Role | null {
  for (const role of ROLES) {
    if (pathname === `/${role}` || pathname.startsWith(`/${role}/`)) return role;
  }
  return null;
}
