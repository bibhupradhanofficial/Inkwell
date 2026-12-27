import Link from "next/link";
import { redirect } from "next/navigation";
import { getAuthenticatedSession } from "@/lib/auth";
import { documentIdSchema } from "@/lib/validation";
import type { DocumentDetail, DocumentRole } from "@/lib/types";
import { AppHeader } from "@/components/ui/app-header";
import { DocumentEditor } from "@/components/editor/document-editor";

type PageProps = {
  params: Promise<{ id: string }>;
};

function DocumentNotFoundView({ userLabel }: { userLabel: string }) {
  return (
    <div className="min-h-screen bg-canvas">
      <AppHeader userLabel={userLabel} />
      <main className="mx-auto max-w-xl px-4 py-16 text-center">
        <div className="rounded-card border border-border bg-surface p-8">
          <h1 className="text-lg font-semibold text-ink">Document not found</h1>
          <p className="mt-2 text-sm text-muted">
            This document doesn&apos;t exist or you don&apos;t have access.
          </p>
          <Link
            href="/documents"
            className="mt-6 inline-flex h-10 items-center justify-center rounded-control bg-primary px-4 text-sm font-medium text-surface transition-colors duration-150 hover:bg-primary-hover"
          >
            Back to documents
          </Link>
        </div>
      </main>
    </div>
  );
}

export default async function DocumentDetailPage({ params }: PageProps) {
  const session = await getAuthenticatedSession();
  if (!session) {
    redirect("/login");
  }

  const { id } = await params;
  const parsedId = documentIdSchema.safeParse(id);

  const { data: profile } = await session.supabase
    .from("profiles")
    .select("display_name, email")
    .eq("id", session.userId)
    .maybeSingle();

  const userLabel =
    profile?.display_name ??
    profile?.email ??
    (session.email || "Signed-in user");

  if (!parsedId.success) {
    return <DocumentNotFoundView userLabel={userLabel} />;
  }

  const { data: doc } = await session.supabase
    .from("documents")
    .select("id, owner_id, title, content, version, created_at, updated_at")
    .eq("id", parsedId.data)
    .maybeSingle();

  if (!doc) {
    return <DocumentNotFoundView userLabel={userLabel} />;
  }

  let role: DocumentRole = "owner";
  if (doc.owner_id !== session.userId) {
    const { data: share } = await session.supabase
      .from("document_shares")
      .select("role")
      .eq("document_id", doc.id)
      .eq("user_id", session.userId)
      .maybeSingle();

    role = (share?.role as DocumentRole | undefined) ?? "editor";
  }

  const initialDocument: DocumentDetail = {
    id: doc.id,
    ownerId: doc.owner_id,
    title: doc.title,
    content: doc.content as Record<string, unknown>,
    version: doc.version,
    createdAt: doc.created_at,
    updatedAt: doc.updated_at,
    role,
  };

  return (
    <DocumentEditor initialDocument={initialDocument} userLabel={userLabel} />
  );
}
