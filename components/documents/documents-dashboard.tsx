"use client";

import { useCallback, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FileText, Plus, RefreshCw, Trash2, Upload } from "lucide-react";
import { RoleBadge } from "@/components/ui/role-badge";
import { ConfirmDeleteDialog } from "@/components/ui/confirm-delete-dialog";
import type { ApiErrorResponse, DocumentListItem } from "@/lib/types";

const ImportDialog = dynamic(
  () =>
    import("@/components/documents/import-dialog").then(
      (mod) => mod.ImportDialog
    ),
  { ssr: false }
);

type TabKey = "owned" | "shared";

function formatUpdatedTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return "";
  }

  const diffMs = Date.now() - date.getTime();
  const diffMinutes = Math.floor(diffMs / 60_000);
  if (diffMinutes < 1) {
    return "Updated just now";
  }
  if (diffMinutes < 60) {
    return `Updated ${diffMinutes}m ago`;
  }
  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) {
    return `Updated ${diffHours}h ago`;
  }

  return `Updated ${date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year:
      date.getFullYear() === new Date().getFullYear() ? undefined : "numeric",
  })}`;
}

export function DocumentsDashboard() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<TabKey>("owned");
  const [owned, setOwned] = useState<DocumentListItem[]>([]);
  const [shared, setShared] = useState<DocumentListItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<DocumentListItem | null>(
    null
  );
  const [importDialogOpen, setImportDialogOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const loadDocuments = useCallback(async () => {
    setIsLoading(true);
    setLoadError(null);

    try {
      const response = await fetch("/api/documents", {
        cache: "no-store",
      });

      if (response.status === 401) {
        router.push("/login");
        router.refresh();
        return;
      }

      if (!response.ok) {
        const body = (await response
          .json()
          .catch(() => null)) as ApiErrorResponse | null;
        setLoadError(
          body?.error?.message ?? "Couldn't load documents. Try again."
        );
        setIsLoading(false);
        return;
      }

      const data = (await response.json()) as {
        owned: DocumentListItem[];
        shared: DocumentListItem[];
      };

      setOwned(data.owned ?? []);
      setShared(data.shared ?? []);
      setIsLoading(false);
    } catch {
      setLoadError("Couldn't load documents. Check your connection and retry.");
      setIsLoading(false);
    }
  }, [router]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadDocuments();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadDocuments]);

  async function handleCreateDocument() {
    setIsCreating(true);
    setActionError(null);

    try {
      const response = await fetch("/api/documents", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });

      if (response.status === 401) {
        router.push("/login");
        router.refresh();
        return;
      }

      if (!response.ok) {
        const body = (await response
          .json()
          .catch(() => null)) as ApiErrorResponse | null;
        setActionError(
          body?.error?.message ?? "Couldn't create a document. Try again."
        );
        setIsCreating(false);
        return;
      }

      const created = (await response.json()) as { id: string };
      router.push(`/documents/${created.id}`);
    } catch {
      setActionError("Couldn't create a document. Check your connection.");
      setIsCreating(false);
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) {
      return;
    }

    setIsDeleting(true);
    setDeleteError(null);

    try {
      const response = await fetch(`/api/documents/${deleteTarget.id}`, {
        method: "DELETE",
      });

      if (response.status === 401) {
        router.push("/login");
        router.refresh();
        return;
      }

      if (!response.ok) {
        const body = (await response
          .json()
          .catch(() => null)) as ApiErrorResponse | null;
        setDeleteError(
          body?.error?.message ?? "Couldn't delete document. Try again."
        );
        setIsDeleting(false);
        return;
      }

      setOwned((prev) => prev.filter((doc) => doc.id !== deleteTarget.id));
      setDeleteTarget(null);
      setIsDeleting(false);
    } catch {
      setDeleteError("Couldn't delete document. Check your connection.");
      setIsDeleting(false);
    }
  }

  const visibleDocuments = activeTab === "owned" ? owned : shared;

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold leading-8 text-ink">Documents</h1>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setImportDialogOpen(true)}
            className="inline-flex h-10 items-center gap-2 rounded-control border border-control-border bg-surface px-4 text-sm font-medium text-ink transition-colors duration-150 hover:bg-canvas"
          >
            <Upload
              className="h-[18px] w-[18px]"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            <span>Import file</span>
          </button>

          <button
            type="button"
            onClick={handleCreateDocument}
            disabled={isCreating}
            className="inline-flex h-10 items-center gap-2 rounded-control bg-primary px-4 text-sm font-medium text-surface transition-colors duration-150 hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Plus
              className="h-[18px] w-[18px]"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            <span>{isCreating ? "Creating…" : "New document"}</span>
          </button>
        </div>
      </div>

      {actionError ? (
        <div
          role="alert"
          className="mt-4 flex items-center justify-between gap-3 rounded-control border border-danger/30 bg-surface px-4 py-3 text-sm text-danger"
        >
          <span>{actionError}</span>
          <button
            type="button"
            onClick={() => setActionError(null)}
            className="text-xs font-medium text-ink underline"
          >
            Dismiss
          </button>
        </div>
      ) : null}

      <div
        role="tablist"
        aria-label="Document lists"
        onKeyDown={(event) => {
          if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
            event.preventDefault();
            setActiveTab((prev) => (prev === "owned" ? "shared" : "owned"));
          }
        }}
        className="mt-6 flex items-center gap-6 border-b border-border"
      >
        <button
          id="tab-owned"
          type="button"
          role="tab"
          aria-selected={activeTab === "owned"}
          aria-controls="documents-tabpanel"
          onClick={() => setActiveTab("owned")}
          className={
            activeTab === "owned"
              ? "border-b-2 border-primary pb-3 text-sm font-medium text-ink"
              : "border-b-2 border-transparent pb-3 text-sm font-medium text-muted hover:text-ink"
          }
        >
          My documents ({owned.length})
        </button>
        <button
          id="tab-shared"
          type="button"
          role="tab"
          aria-selected={activeTab === "shared"}
          aria-controls="documents-tabpanel"
          onClick={() => setActiveTab("shared")}
          className={
            activeTab === "shared"
              ? "border-b-2 border-primary pb-3 text-sm font-medium text-ink"
              : "border-b-2 border-transparent pb-3 text-sm font-medium text-muted hover:text-ink"
          }
        >
          Shared with me ({shared.length})
        </button>
      </div>

      <section
        id="documents-tabpanel"
        role="tabpanel"
        aria-labelledby={activeTab === "owned" ? "tab-owned" : "tab-shared"}
        className="mt-6"
        aria-live="polite"
      >
        {isLoading ? (
          <div
            aria-label="Loading documents"
            className="overflow-hidden rounded-card border border-border bg-surface divide-y divide-border"
          >
            {[0, 1, 2].map((index) => (
              <div
                key={index}
                className="flex items-center justify-between gap-4 px-5 py-4"
              >
                <div className="space-y-2">
                  <div className="h-4 w-48 animate-pulse rounded bg-canvas" />
                  <div className="h-3 w-36 animate-pulse rounded bg-canvas" />
                </div>
                <div className="h-5 w-16 animate-pulse rounded-full bg-canvas" />
              </div>
            ))}
          </div>
        ) : loadError ? (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-4 rounded-card border border-border bg-surface p-6"
          >
            <p className="text-sm text-danger">{loadError}</p>
            <button
              type="button"
              onClick={() => void loadDocuments()}
              className="inline-flex h-9 items-center gap-1.5 rounded-control border border-control-border bg-surface px-3.5 text-sm font-medium text-ink transition-colors duration-150 hover:bg-canvas"
            >
              <RefreshCw
                className="h-[18px] w-[18px]"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <span>Retry</span>
            </button>
          </div>
        ) : visibleDocuments.length === 0 ? (
          <div className="rounded-card border border-border bg-surface px-6 py-12 text-center">
            <FileText
              className="mx-auto h-7 w-7 text-muted"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            <p className="mt-3 text-sm text-muted">
              {activeTab === "owned"
                ? "No documents yet. Create one or import a file."
                : "Nothing shared with you yet."}
            </p>
          </div>
        ) : (
          <ul className="overflow-hidden rounded-card border border-border bg-surface divide-y divide-border">
            {visibleDocuments.map((doc) => (
              <li
                key={doc.id}
                className="flex items-center justify-between gap-4 px-5 py-4 transition-colors duration-150 hover:bg-canvas/50"
              >
                <Link
                  href={`/documents/${doc.id}`}
                  className="min-w-0 flex-1 rounded-control focus-visible:outline-2"
                >
                  <p className="truncate text-sm font-medium leading-5 text-ink">
                    {doc.title}
                  </p>
                  <p className="mt-1 truncate text-xs leading-4 text-muted">
                    {doc.role === "owner" ? "You" : doc.ownerName} ·{" "}
                    {formatUpdatedTime(doc.updatedAt)}
                  </p>
                </Link>

                <div className="flex shrink-0 items-center gap-3">
                  <RoleBadge role={doc.role} />
                  {doc.role === "owner" ? (
                    <button
                      type="button"
                      onClick={() => {
                        setDeleteError(null);
                        setDeleteTarget(doc);
                      }}
                      aria-label={`Delete ${doc.title}`}
                      title={`Delete ${doc.title}`}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-control text-muted transition-colors duration-150 hover:bg-canvas hover:text-danger"
                    >
                      <Trash2
                        className="h-[18px] w-[18px]"
                        strokeWidth={1.75}
                        aria-hidden="true"
                      />
                    </button>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <ConfirmDeleteDialog
        isOpen={deleteTarget !== null}
        title={deleteTarget?.title ?? ""}
        isDeleting={isDeleting}
        errorMessage={deleteError}
        onCancel={() => {
          if (!isDeleting) {
            setDeleteTarget(null);
            setDeleteError(null);
          }
        }}
        onConfirm={() => void handleConfirmDelete()}
      />

      {importDialogOpen ? (
        <ImportDialog
          isOpen={importDialogOpen}
          onClose={() => setImportDialogOpen(false)}
        />
      ) : null}
    </main>
  );
}
