import { createClient } from "@/lib/supabase/server";

export type AuthenticatedSession = {
  supabase: Awaited<ReturnType<typeof createClient>>;
  userId: string;
  email: string;
};

export async function getAuthenticatedSession(): Promise<AuthenticatedSession | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  const sub = data?.claims?.sub;

  if (error || typeof sub !== "string" || !sub) {
    return null;
  }

  const email =
    typeof data.claims.email === "string" ? data.claims.email : "";

  return { supabase, userId: sub, email };
}
