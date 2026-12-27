import { NextResponse, type NextRequest } from "next/server";
import { getAuthenticatedSession } from "@/lib/auth";
import { apiError } from "@/lib/api-errors";
import {
  createDocumentSchema,
  DEFAULT_DOCUMENT_CONTENT,
  DEFAULT_DOCUMENT_TITLE,
} from "@/lib/validation";
import type { DocumentDetail, DocumentListItem, DocumentRole } from "@/lib/types";

type RawDocumentListRow = {
  id: string;
  owner_id: string;
  title: string;
  updated_at: string;
  owner:
    | { id: string; email: string; display_name: string }
    | { id: string; email: string; display_name: string }[]
    | null;
  document_shares:
    | { user_id: string; role: "editor" | "viewer" }[]
    | null;
};

export async function GET() {
  const session = await getAuthenticatedSession();
  if (!session) {
    return apiError(401, "UNAUTHENTICATED", "Sign in to view documents.");
  }

  const { supabase, userId } = session;

  const { data, error } = await supabase
    .from("documents")
    .select(
      "id, owner_id, title, updated_at, owner:profiles!documents_owner_id_fkey(id, email, display_name), document_shares(user_id, role)"
    )
    .order("updated_at", { ascending: false });

  if (error || !data) {
    return apiError(500, "INVALID_INPUT", "Couldn't load documents.");
  }

  const owned: DocumentListItem[] = [];
  const shared: DocumentListItem[] = [];

  for (const row of data as unknown as RawDocumentListRow[]) {
    const ownerObj = Array.isArray(row.owner) ? row.owner[0] : row.owner;
    const ownerName = ownerObj?.display_name ?? "Unknown";
    const ownerEmail = ownerObj?.email ?? "";

    if (row.owner_id === userId) {
      owned.push({
        id: row.id,
        title: row.title,
        ownerId: row.owner_id,
        ownerName,
        ownerEmail,
        updatedAt: row.updated_at,
        role: "owner",
      });
    } else {
      const share = row.document_shares?.find((s) => s.user_id === userId);
      const role: DocumentRole = share?.role ?? "editor";
      shared.push({
        id: row.id,
        title: row.title,
        ownerId: row.owner_id,
        ownerName,
        ownerEmail,
        updatedAt: row.updated_at,
        role,
      });
    }
  }

  return NextResponse.json({ owned, shared });
}

export async function POST(request: NextRequest) {
  const session = await getAuthenticatedSession();
  if (!session) {
    return apiError(401, "UNAUTHENTICATED", "Sign in to create a document.");
  }

  let rawBody: unknown = {};
  const text = await request.text();
  if (text.trim().length > 0) {
    try {
      rawBody = JSON.parse(text);
    } catch {
      return apiError(400, "INVALID_INPUT", "Request body must be valid JSON.");
    }
  }

  const parsed = createDocumentSchema.safeParse(rawBody);
  if (!parsed.success) {
    return apiError(
      400,
      "INVALID_INPUT",
      parsed.error.issues[0]?.message ?? "Invalid document payload."
    );
  }

  const title = parsed.data.title ?? DEFAULT_DOCUMENT_TITLE;
  const content = parsed.data.content ?? DEFAULT_DOCUMENT_CONTENT;

  const { data, error } = await session.supabase
    .from("documents")
    .insert({
      owner_id: session.userId,
      title,
      content,
    })
    .select("id, owner_id, title, content, version, created_at, updated_at")
    .single();

  if (error || !data) {
    return apiError(500, "INVALID_INPUT", "Couldn't create document.");
  }

  const detail: DocumentDetail = {
    id: data.id,
    ownerId: data.owner_id,
    title: data.title,
    content: data.content as Record<string, unknown>,
    version: data.version,
    createdAt: data.created_at,
    updatedAt: data.updated_at,
    role: "owner",
  };

  return NextResponse.json(detail, { status: 201 });
}
