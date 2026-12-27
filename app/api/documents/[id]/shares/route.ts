import { NextResponse, type NextRequest } from "next/server";
import { getAuthenticatedSession } from "@/lib/auth";
import { apiError } from "@/lib/api-errors";
import { createShareSchema, documentIdSchema } from "@/lib/validation";
import type { ShareListItem } from "@/lib/types";

type RouteContext = {
  params: Promise<{ id: string }>;
};

type RawShareRow = {
  user_id: string;
  role: "editor" | "viewer";
  created_at: string;
  profile:
    | { id: string; email: string; display_name: string }
    | { id: string; email: string; display_name: string }[]
    | null;
};

export async function GET(_request: NextRequest, context: RouteContext) {
  const session = await getAuthenticatedSession();
  if (!session) {
    return apiError(401, "UNAUTHENTICATED", "Sign in to view sharing.");
  }

  const { id } = await context.params;
  const parsedId = documentIdSchema.safeParse(id);
  if (!parsedId.success) {
    return apiError(400, "INVALID_INPUT", "Invalid document id.");
  }

  const { supabase, userId } = session;
  const { data: doc, error: docError } = await supabase
    .from("documents")
    .select("id, owner_id")
    .eq("id", parsedId.data)
    .maybeSingle();

  if (docError) {
    return apiError(500, "INVALID_INPUT", "Couldn't load sharing list.");
  }

  if (!doc) {
    return apiError(
      404,
      "NOT_FOUND",
      "This document doesn't exist or you don't have access."
    );
  }

  if (doc.owner_id !== userId) {
    return apiError(
      403,
      "FORBIDDEN",
      "Only the owner can view who has access."
    );
  }

  const { data: rows, error: sharesError } = await supabase
    .from("document_shares")
    .select(
      "user_id, role, created_at, profile:profiles!document_shares_user_id_fkey(id, email, display_name)"
    )
    .eq("document_id", parsedId.data)
    .order("created_at", { ascending: true });

  if (sharesError || !rows) {
    return apiError(500, "INVALID_INPUT", "Couldn't load sharing list.");
  }

  const shares: ShareListItem[] = (rows as unknown as RawShareRow[]).map(
    (row) => {
      const profile = Array.isArray(row.profile)
        ? row.profile[0]
        : row.profile;
      return {
        userId: row.user_id,
        email: profile?.email ?? "",
        displayName: profile?.display_name ?? profile?.email ?? "User",
        role: row.role,
        createdAt: row.created_at,
      };
    }
  );

  return NextResponse.json({ shares });
}

export async function POST(request: NextRequest, context: RouteContext) {
  const session = await getAuthenticatedSession();
  if (!session) {
    return apiError(401, "UNAUTHENTICATED", "Sign in to share documents.");
  }

  const { id } = await context.params;
  const parsedId = documentIdSchema.safeParse(id);
  if (!parsedId.success) {
    return apiError(400, "INVALID_INPUT", "Invalid document id.");
  }

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return apiError(400, "INVALID_INPUT", "Request body must be valid JSON.");
  }

  const parsedBody = createShareSchema.safeParse(rawBody);
  if (!parsedBody.success) {
    return apiError(
      400,
      "INVALID_INPUT",
      parsedBody.error.issues[0]?.message ?? "Enter a valid email address."
    );
  }

  const { supabase, userId, email: currentUserEmail } = session;
  const { data: doc, error: docError } = await supabase
    .from("documents")
    .select("id, owner_id")
    .eq("id", parsedId.data)
    .maybeSingle();

  if (docError) {
    return apiError(500, "INVALID_INPUT", "Couldn't share document.");
  }

  if (!doc) {
    return apiError(
      404,
      "NOT_FOUND",
      "This document doesn't exist or you don't have access."
    );
  }

  if (doc.owner_id !== userId) {
    return apiError(
      403,
      "FORBIDDEN",
      "Only the owner can share this document."
    );
  }

  const targetEmail = parsedBody.data.email;
  if (currentUserEmail && targetEmail === currentUserEmail.toLowerCase()) {
    return apiError(400, "INVALID_INPUT", "You already own this document.");
  }

  const { data: targetProfile, error: profileError } = await supabase
    .from("profiles")
    .select("id, email, display_name")
    .eq("email", targetEmail)
    .maybeSingle();

  if (profileError) {
    return apiError(500, "INVALID_INPUT", "Couldn't look up that account.");
  }

  if (!targetProfile) {
    return apiError(
      404,
      "USER_NOT_FOUND",
      "No account uses that email. Try a demo account."
    );
  }

  if (targetProfile.id === userId) {
    return apiError(400, "INVALID_INPUT", "You already own this document.");
  }

  const { data: inserted, error: insertError } = await supabase
    .from("document_shares")
    .insert({
      document_id: parsedId.data,
      user_id: targetProfile.id,
      role: parsedBody.data.role,
    })
    .select("user_id, role, created_at")
    .single();

  if (insertError) {
    if (insertError.code === "23505") {
      return apiError(
        409,
        "ALREADY_SHARED",
        "This document is already shared with that account."
      );
    }
    if (insertError.code === "42501") {
      return apiError(
        403,
        "FORBIDDEN",
        "Only the owner can share this document."
      );
    }
    return apiError(500, "INVALID_INPUT", "Couldn't share document.");
  }

  const share: ShareListItem = {
    userId: inserted.user_id,
    email: targetProfile.email,
    displayName: targetProfile.display_name,
    role: inserted.role as "editor" | "viewer",
    createdAt: inserted.created_at,
  };

  return NextResponse.json({ share }, { status: 201 });
}
