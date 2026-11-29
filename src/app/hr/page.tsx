import type { Metadata } from "next";
import { DashboardShell } from "@/components/dashboard-shell";

export const metadata: Metadata = { title: "HR · Vettora" };

export default function HrPage() {
  return <DashboardShell role="hr" />;
}
