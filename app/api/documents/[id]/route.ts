import { NextResponse, type NextRequest } from "next/server";
import { getAuthenticatedSession } from "@/lib/auth";
import { apiError } from "@/lib/api-errors";
import { documentIdSchema, updateDocumentSchema } from "@/lib/validation";
import type { DocumentDetail, DocumentRole } from "@/lib/types";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(_request: NextRequest, context: RouteContext) {
  const session = await getAuthenticatedSession();
  if (!session) {
    return apiError(401, "UNAUTHENTICATED", "Sign in to view this document.");
  }

  const { id } = await context.params;
  const parsedId = documentIdSchema.safeParse(id);
  if (!parsedId.success) {
    return apiError(400, "INVALID_INPUT", "Invalid document id.");
  }

  const { supabase, userId } = session;
  const { data: doc, error } = await supabase
    .from("documents")
    .select("id, owner_id, title, content, version, created_at, updated_at")
    .eq("id", parsedId.data)
    .maybeSingle();

  if (error) {
    return apiError(500, "INVALID_INPUT", "Couldn't load this document.");
  }

  if (!doc) {
    return apiError(
      404,
      "NOT_FOUND",
      "This document doesn't exist or you don't have access."
    );
  }

  let role: DocumentRole = "owner";
  if (doc.owner_id !== userId) {
    const { data: share } = await supabase
      .from("document_shares")
      .select("role")
      .eq("document_id", doc.id)
      .eq("user_id", userId)
      .maybeSingle();

    role = (share?.role as DocumentRole | undefined) ?? "editor";
  }

  const detail: DocumentDetail = {
    id: doc.id,
    ownerId: doc.owner_id,
    title: doc.title,
    content: doc.content as Record<string, unknown>,
    version: doc.version,
    createdAt: doc.created_at,
    updatedAt: doc.updated_at,
    role,
  };

  return NextResponse.json(detail);
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  const session = await getAuthenticatedSession();
  if (!session) {
    return apiError(401, "UNAUTHENTICATED", "Sign in to save changes.");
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

  const parsed = updateDocumentSchema.safeParse(rawBody);
  if (!parsed.success) {
    return apiError(
      400,
      "INVALID_INPUT",
      parsed.error.issues[0]?.message ?? "Invalid document update payload."
    );
  }

  const { version, title, content } = parsed.data;
  const updates: { title?: string; content?: Record<string, unknown> } = {};
  if (title !== undefined) {
    updates.title = title;
  }
  if (content !== undefined) {
    updates.content = content;
  }

  const { supabase } = session;
  const { data: updatedRows, error: updateError } = await supabase
    .from("documents")
    .update(updates)
    .eq("id", parsedId.data)
    .eq("version", version)
    .select("version, updated_at");

  if (updateError) {
    return apiError(500, "INVALID_INPUT", "Couldn't save changes.");
  }

  if (updatedRows && updatedRows.length === 1) {
    return NextResponse.json({
      version: updatedRows[0].version,
      updatedAt: updatedRows[0].updated_at,
    });
  }

  // No row updated: distinguish missing/inaccessible (404), stale version (409), or viewer (403).
  const { data: existing, error: readError } = await supabase
    .from("documents")
    .select("id, version")
    .eq("id", parsedId.data)
    .maybeSingle();

  if (readError) {
    return apiError(500, "INVALID_INPUT", "Couldn't verify document state.");
  }

  if (!existing) {
    return apiError(
      404,
      "NOT_FOUND",
      "This document doesn't exist or you don't have access."
    );
  }

  if (existing.version !== version) {
    return apiError(
      409,
      "VERSION_CONFLICT",
      "This document changed elsewhere. Copy your edits, then reload."
    );
  }

  return apiError(
    403,
    "FORBIDDEN",
    "You don't have permission to edit this document."
  );
}

export async function DELETE(_request: NextRequest, context: RouteContext) {
  const session = await getAuthenticatedSession();
  if (!session) {
    return apiError(401, "UNAUTHENTICATED", "Sign in to delete documents.");
  }

  const { id } = await context.params;
  const parsedId = documentIdSchema.safeParse(id);
  if (!parsedId.success) {
    return apiError(400, "INVALID_INPUT", "Invalid document id.");
  }

  const { supabase } = session;
  const { data: deletedRows, error: deleteError } = await supabase
    .from("documents")
    .delete()
    .eq("id", parsedId.data)
    .select("id");

  if (deleteError) {
    return apiError(500, "INVALID_INPUT", "Couldn't delete document.");
  }

  if (deletedRows && deletedRows.length === 1) {
    return new NextResponse(null, { status: 204 });
  }

  const { data: existing } = await supabase
    .from("documents")
    .select("id")
    .eq("id", parsedId.data)
    .maybeSingle();

  if (!existing) {
    return apiError(
      404,
      "NOT_FOUND",
      "This document doesn't exist or you don't have access."
    );
  }

  return apiError(
    403,
    "FORBIDDEN",
    "Only the owner can delete this document."
  );
}
