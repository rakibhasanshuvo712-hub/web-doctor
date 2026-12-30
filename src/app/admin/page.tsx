import type { Metadata } from "next";
import { AdminClient } from "@/components/AdminClient";
import { isAdminConfigured, isAuthenticatedAdmin } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Admin Leads — SiteSastho",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const authed = await isAuthenticatedAdmin();
  const configured = isAdminConfigured();
  return <AdminClient initialAuthed={authed} adminConfigured={configured} />;
}
