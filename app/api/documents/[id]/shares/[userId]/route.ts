import { NextResponse, type NextRequest } from "next/server";
import { getAuthenticatedSession } from "@/lib/auth";
import { apiError } from "@/lib/api-errors";
import { documentIdSchema, userIdSchema } from "@/lib/validation";

type RouteContext = {
  params: Promise<{ id: string; userId: string }>;
};

export async function DELETE(_request: NextRequest, context: RouteContext) {
  const session = await getAuthenticatedSession();
  if (!session) {
    return apiError(401, "UNAUTHENTICATED", "Sign in to remove access.");
  }

  const { id, userId: targetUserId } = await context.params;
  const parsedDocId = documentIdSchema.safeParse(id);
  const parsedUserId = userIdSchema.safeParse(targetUserId);
  if (!parsedDocId.success || !parsedUserId.success) {
    return apiError(400, "INVALID_INPUT", "Invalid document or user id.");
  }

  const { supabase, userId } = session;
  const { data: doc, error: docError } = await supabase
    .from("documents")
    .select("id, owner_id")
    .eq("id", parsedDocId.data)
    .maybeSingle();

  if (docError) {
    return apiError(500, "INVALID_INPUT", "Couldn't update sharing.");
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
      "Only the owner can remove access."
    );
  }

  const { data: deletedRows, error: deleteError } = await supabase
    .from("document_shares")
    .delete()
    .eq("document_id", parsedDocId.data)
    .eq("user_id", parsedUserId.data)
    .select("user_id");

  if (deleteError) {
    return apiError(500, "INVALID_INPUT", "Couldn't remove access.");
  }

  if (!deletedRows || deletedRows.length === 0) {
    return apiError(
      404,
      "NOT_FOUND",
      "That person doesn't have access to this document."
    );
  }

  return new NextResponse(null, { status: 204 });
}
