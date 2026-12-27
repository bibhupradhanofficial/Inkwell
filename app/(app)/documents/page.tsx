import { redirect } from "next/navigation";
import { getAuthenticatedSession } from "@/lib/auth";
import { AppHeader } from "@/components/ui/app-header";
import { DocumentsDashboard } from "@/components/documents/documents-dashboard";

export default async function DocumentsPage() {
  const session = await getAuthenticatedSession();
  if (!session) {
    redirect("/login");
  }

  const { data: profile } = await session.supabase
    .from("profiles")
    .select("display_name, email")
    .eq("id", session.userId)
    .maybeSingle();

  const userLabel =
    profile?.display_name ??
    profile?.email ??
    (session.email || "Signed-in user");

  return (
    <div className="min-h-screen bg-canvas">
      <AppHeader userLabel={userLabel} />
      <DocumentsDashboard />
    </div>
  );
}
