import type { Metadata } from "next";
import { DashboardShell } from "@/components/dashboard-shell";

export const metadata: Metadata = { title: "Admin · Vettora" };

export default function AdminPage() {
  return <DashboardShell role="admin" />;
}
