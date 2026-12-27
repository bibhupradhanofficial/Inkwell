import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { BrandWordmark } from "@/components/ui/brand-wordmark";
import { SignOutButton } from "@/components/ui/sign-out-button";

export default async function DocumentsPage() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;

  if (!claims) {
    redirect("/login");
  }

  const email =
    typeof claims.email === "string" ? claims.email : "Signed-in user";

  return (
    <div className="min-h-screen bg-canvas">
      <header className="border-b border-border bg-surface">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4 sm:px-6">
          <BrandWordmark />
          <div className="flex items-center gap-3">
            <span className="text-sm text-muted">{email}</span>
            <SignOutButton />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        <div className="rounded-card border border-border bg-surface p-6">
          <h1 className="text-2xl font-semibold leading-8 text-ink">
            Documents
          </h1>
          <p className="mt-2 text-sm text-muted">
            Signed in as <span className="font-medium text-ink">{email}</span>.
            The document dashboard and editor will be built in the next phase.
          </p>
        </div>
      </main>
    </div>
  );
}
