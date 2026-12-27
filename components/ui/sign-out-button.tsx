"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export function SignOutButton() {
  const router = useRouter();
  const [isPending, setIsPending] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function handleSignOut() {
    setIsPending(true);
    setErrorMessage(null);

    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signOut();
      if (error) {
        setErrorMessage("Couldn't sign out. Try again.");
        setIsPending(false);
        return;
      }

      router.push("/login");
      router.refresh();
    } catch {
      setErrorMessage("Couldn't sign out. Try again.");
      setIsPending(false);
    }
  }

  return (
    <div className="inline-flex items-center gap-2">
      {errorMessage ? (
        <span className="text-xs font-medium text-danger" role="alert">
          {errorMessage}
        </span>
      ) : null}
      <button
        type="button"
        onClick={handleSignOut}
        disabled={isPending}
        className="inline-flex h-9 items-center gap-1.5 rounded-control border border-control-border bg-surface px-3 text-sm font-medium text-ink transition-colors duration-150 hover:bg-canvas disabled:cursor-not-allowed disabled:opacity-60"
      >
        <LogOut className="h-[18px] w-[18px]" strokeWidth={1.75} aria-hidden="true" />
        <span>{isPending ? "Signing out…" : "Sign out"}</span>
      </button>
    </div>
  );
}
