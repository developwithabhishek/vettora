import type { Metadata } from "next";
import { DashboardShell } from "@/components/dashboard-shell";

export const metadata: Metadata = { title: "Candidate · Vettora" };

export default function CandidatePage() {
  return <DashboardShell role="candidate" />;
}
