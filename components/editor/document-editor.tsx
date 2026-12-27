"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { EditorContent, useEditor } from "@tiptap/react";
import {
  AlertTriangle,
  Check,
  ChevronLeft,
  Loader2,
  RefreshCw,
  Share2,
  Trash2,
} from "lucide-react";
import { editorExtensions } from "@/lib/editor/extensions";
import { MAX_TITLE_LENGTH, normalizeDocumentTitle } from "@/lib/validation";
import type { ApiErrorResponse, DocumentDetail } from "@/lib/types";
import { BrandWordmark } from "@/components/ui/brand-wordmark";
import { RoleBadge } from "@/components/ui/role-badge";
import { SignOutButton } from "@/components/ui/sign-out-button";
import { ConfirmDeleteDialog } from "@/components/ui/confirm-delete-dialog";
import { EditorToolbar } from "@/components/editor/editor-toolbar";
import { ShareDialog } from "@/components/sharing/share-dialog";

type SaveStatus = "saved" | "unsaved" | "saving" | "error" | "conflict";

type DocumentEditorProps = {
  initialDocument: DocumentDetail;
  userLabel: string;
};

export function DocumentEditor({
  initialDocument,
  userLabel,
}: DocumentEditorProps) {
  const router = useRouter();
  const canEdit = initialDocument.role !== "viewer";
  const isOwner = initialDocument.role === "owner";

  const [title, setTitle] = useState(initialDocument.title);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>("saved");
  const [saveErrorMessage, setSaveErrorMessage] = useState<string>(
    "Couldn't save. Your text is still here."
  );
  const [isNavigatingAway, setIsNavigatingAway] = useState(false);

  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [shareDialogOpen, setShareDialogOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const versionRef = useRef<number>(initialDocument.version);
  const latestTitleRef = useRef<string>(initialDocument.title);
  const savedTitleRef = useRef<string>(initialDocument.title);
  const latestContentRef = useRef<Record<string, unknown>>(
    initialDocument.content
  );

  const dirtyTitleRef = useRef<boolean>(false);
  const dirtyContentRef = useRef<boolean>(false);
  const inFlightRef = useRef<boolean>(false);
  const conflictRef = useRef<boolean>(false);
  const debounceTimerRef = useRef<number | null>(null);
  const saveWaitersRef = useRef<Array<(ok: boolean) => void>>([]);

  const resolveWaiters = useCallback((ok: boolean) => {
    const waiters = saveWaitersRef.current;
    saveWaitersRef.current = [];
    for (const resolve of waiters) {
      resolve(ok);
    }
  }, []);

  const runSaveLoop = useCallback(async (): Promise<boolean> => {
    if (debounceTimerRef.current !== null) {
      window.clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }

    if (!canEdit || conflictRef.current) {
      resolveWaiters(false);
      return false;
    }

    if (inFlightRef.current) {
      return new Promise<boolean>((resolve) => {
        saveWaitersRef.current.push(resolve);
      });
    }

    if (!dirtyTitleRef.current && !dirtyContentRef.current) {
      setSaveStatus("saved");
      resolveWaiters(true);
      return true;
    }

    inFlightRef.current = true;
    setSaveStatus("saving");

    try {
      while (dirtyTitleRef.current || dirtyContentRef.current) {
        const sendTitle = dirtyTitleRef.current
          ? normalizeDocumentTitle(latestTitleRef.current)
          : undefined;
        const sendContent = dirtyContentRef.current
          ? latestContentRef.current
          : undefined;

        dirtyTitleRef.current = false;
        dirtyContentRef.current = false;

        try {
          const response = await fetch(`/api/documents/${initialDocument.id}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              version: versionRef.current,
              ...(sendTitle !== undefined ? { title: sendTitle } : {}),
              ...(sendContent !== undefined ? { content: sendContent } : {}),
            }),
          });

          if (response.status === 401) {
            if (sendTitle !== undefined) {
              dirtyTitleRef.current = true;
            }
            if (sendContent !== undefined) {
              dirtyContentRef.current = true;
            }
            inFlightRef.current = false;
            resolveWaiters(false);
            router.push("/login");
            router.refresh();
            return false;
          }

          if (response.status === 409) {
            conflictRef.current = true;
            if (sendTitle !== undefined) {
              dirtyTitleRef.current = true;
            }
            if (sendContent !== undefined) {
              dirtyContentRef.current = true;
            }
            setSaveStatus("conflict");
            inFlightRef.current = false;
            resolveWaiters(false);
            return false;
          }

          if (!response.ok) {
            const body = (await response
              .json()
              .catch(() => null)) as ApiErrorResponse | null;
            if (sendTitle !== undefined) {
              dirtyTitleRef.current = true;
            }
            if (sendContent !== undefined) {
              dirtyContentRef.current = true;
            }
            setSaveErrorMessage(
              body?.error?.message && response.status >= 400 && response.status < 500
                ? body.error.message
                : "Couldn't save. Your text is still here."
            );
            setSaveStatus("error");
            inFlightRef.current = false;
            resolveWaiters(false);
            return false;
          }

          const updated = (await response.json()) as {
            version: number;
            updatedAt: string;
          };
          versionRef.current = updated.version;
          if (sendTitle !== undefined) {
            savedTitleRef.current = sendTitle;
          }
        } catch {
          if (sendTitle !== undefined) {
            dirtyTitleRef.current = true;
          }
          if (sendContent !== undefined) {
            dirtyContentRef.current = true;
          }
          setSaveErrorMessage("Couldn't save. Your text is still here.");
          setSaveStatus("error");
          inFlightRef.current = false;
          resolveWaiters(false);
          return false;
        }
      }

      setSaveStatus("saved");
      inFlightRef.current = false;
      resolveWaiters(true);
      return true;
    } finally {
      inFlightRef.current = false;
    }
  }, [canEdit, initialDocument.id, resolveWaiters, router]);

  const scheduleAutosave = useCallback(() => {
    if (!canEdit || conflictRef.current) {
      return;
    }

    if (debounceTimerRef.current !== null) {
      window.clearTimeout(debounceTimerRef.current);
    }

    // Do not clear an active error banner while typing offline; wait for explicit Retry or Ctrl/Cmd+S.
    setSaveStatus((current) => {
      if (current === "error" || current === "conflict" || current === "saving") {
        return current;
      }
      return "unsaved";
    });

    debounceTimerRef.current = window.setTimeout(() => {
      debounceTimerRef.current = null;
      if (!conflictRef.current) {
        void runSaveLoop();
      }
    }, 1000);
  }, [canEdit, runSaveLoop]);

  const editor = useEditor({
    extensions: editorExtensions,
    content: initialDocument.content,
    editable: canEdit,
    immediatelyRender: false,
    onUpdate: ({ editor: currentEditor }) => {
      if (!canEdit) {
        return;
      }
      latestContentRef.current = currentEditor.getJSON() as Record<
        string,
        unknown
      >;
      dirtyContentRef.current = true;
      scheduleAutosave();
    },
  });

  useEffect(() => {
    return () => {
      if (debounceTimerRef.current !== null) {
        window.clearTimeout(debounceTimerRef.current);
      }
    };
  }, []);

  // Warn before browser tab close / reload when unsaved changes exist.
  useEffect(() => {
    if (!canEdit) {
      return;
    }

    function handleBeforeUnload(event: BeforeUnloadEvent) {
      const hasPending =
        dirtyTitleRef.current ||
        dirtyContentRef.current ||
        inFlightRef.current ||
        saveStatus !== "saved";

      if (hasPending) {
        event.preventDefault();
        event.returnValue = "";
      }
    }

    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [canEdit, saveStatus]);

  // Ctrl/Cmd+S manual save shortcut.
  useEffect(() => {
    if (!canEdit) {
      return;
    }

    function handleKeyDown(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "s") {
        event.preventDefault();
        if (!conflictRef.current) {
          void runSaveLoop();
        }
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [canEdit, runSaveLoop]);

  function handleTitleChange(nextValue: string) {
    setTitle(nextValue);
    latestTitleRef.current = nextValue;
    dirtyTitleRef.current = true;
    scheduleAutosave();
  }

  function commitNormalizedTitle() {
    if (!canEdit) {
      return;
    }
    const normalized = normalizeDocumentTitle(latestTitleRef.current);
    setTitle(normalized);
    latestTitleRef.current = normalized;

    if (normalized !== savedTitleRef.current) {
      dirtyTitleRef.current = true;
      if (!conflictRef.current) {
        void runSaveLoop();
      }
    } else {
      dirtyTitleRef.current = false;
      if (!dirtyContentRef.current && !inFlightRef.current && saveStatus === "unsaved") {
        setSaveStatus("saved");
      }
    }
  }

  async function handleNavigateToDocuments() {
    if (isNavigatingAway) {
      return;
    }

    if (conflictRef.current) {
      const shouldLeave = window.confirm(
        "This document has conflicting edits that aren't saved. Leave without saving?"
      );
      if (!shouldLeave) {
        return;
      }
      router.push("/documents");
      return;
    }

    const hasPending =
      dirtyTitleRef.current || dirtyContentRef.current || inFlightRef.current;

    if (!hasPending) {
      router.push("/documents");
      return;
    }

    setIsNavigatingAway(true);
    const saved = await runSaveLoop();
    setIsNavigatingAway(false);

    if (saved) {
      router.push("/documents");
      return;
    }

    const shouldLeave = window.confirm(
      "Your latest changes couldn't be saved. Leave without saving?"
    );
    if (shouldLeave) {
      router.push("/documents");
    }
  }

  async function handleConfirmDelete() {
    setIsDeleting(true);
    setDeleteError(null);

    try {
      const response = await fetch(`/api/documents/${initialDocument.id}`, {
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

      dirtyTitleRef.current = false;
      dirtyContentRef.current = false;
      router.push("/documents");
      router.refresh();
    } catch {
      setDeleteError("Couldn't delete document. Check your connection.");
      setIsDeleting(false);
    }
  }

  return (
    <div className="min-h-screen bg-canvas">
      <header className="border-b border-border bg-surface">
        <div className="mx-auto flex min-h-14 max-w-5xl flex-wrap items-center justify-between gap-2 px-4 py-2 sm:flex-nowrap sm:gap-3 sm:px-6 sm:py-0">
          <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => void handleNavigateToDocuments()}
              disabled={isNavigatingAway}
              aria-label="Inkwell documents"
              className="hidden shrink-0 rounded-control py-1 sm:inline-flex"
            >
              <BrandWordmark />
            </button>

            <button
              type="button"
              onClick={() => void handleNavigateToDocuments()}
              disabled={isNavigatingAway}
              className="inline-flex h-8 shrink-0 items-center gap-1 rounded-control px-2 text-sm font-medium text-muted transition-colors duration-150 hover:bg-canvas hover:text-ink disabled:opacity-60"
            >
              <ChevronLeft
                className="h-[18px] w-[18px]"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <span>{isNavigatingAway ? "Saving…" : "Back"}</span>
            </button>

            {canEdit ? (
              <input
                type="text"
                value={title}
                maxLength={MAX_TITLE_LENGTH}
                aria-label="Document title"
                placeholder="Untitled document"
                onChange={(e) => handleTitleChange(e.target.value)}
                onBlur={commitNormalizedTitle}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    e.currentTarget.blur();
                  }
                }}
                className="h-9 min-w-[110px] flex-1 max-w-xs rounded-control border border-transparent bg-transparent px-2 text-sm font-medium text-ink transition-colors duration-150 hover:border-border focus:border-control-border focus:bg-surface"
              />
            ) : (
              <h1 className="min-w-0 flex-1 max-w-xs truncate px-2 text-sm font-medium text-ink">
                {title}
              </h1>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            {canEdit ? (
              <div
                aria-live="polite"
                className="flex items-center gap-2 text-xs font-medium"
              >
                {saveStatus === "saving" ? (
                  <span className="inline-flex items-center gap-1 text-muted">
                    <Loader2
                      className="h-3.5 w-3.5 animate-spin"
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                    <span>Saving…</span>
                  </span>
                ) : saveStatus === "unsaved" ? (
                  <span className="text-muted">Unsaved changes</span>
                ) : saveStatus === "saved" ? (
                  <span className="inline-flex items-center gap-1 text-success">
                    <Check className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                    <span>Saved</span>
                  </span>
                ) : null}
              </div>
            ) : (
              <span className="text-xs font-medium text-muted">Read only</span>
            )}

            <RoleBadge role={initialDocument.role} />

            {isOwner ? (
              <>
                <button
                  type="button"
                  onClick={() => setShareDialogOpen(true)}
                  aria-label="Share document"
                  title="Share document"
                  className="inline-flex h-9 items-center gap-1.5 rounded-control border border-control-border bg-surface px-2.5 sm:px-3 text-sm font-medium text-ink transition-colors duration-150 hover:bg-canvas"
                >
                  <Share2
                    className="h-[18px] w-[18px]"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                  <span className="hidden sm:inline">Share</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDeleteError(null);
                    setDeleteDialogOpen(true);
                  }}
                  aria-label="Delete document"
                  title="Delete document"
                  className="inline-flex h-9 items-center gap-1.5 rounded-control border border-control-border bg-surface px-2.5 text-sm font-medium text-danger transition-colors duration-150 hover:bg-canvas"
                >
                  <Trash2
                    className="h-[18px] w-[18px]"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                  <span className="hidden md:inline">Delete</span>
                </button>
              </>
            ) : null}

            <span className="hidden text-sm text-muted lg:inline">
              {userLabel}
            </span>
            <div className="hidden sm:block">
              <SignOutButton />
            </div>
          </div>
        </div>
      </header>

      {canEdit ? (
        <EditorToolbar editor={editor} disabled={saveStatus === "conflict"} />
      ) : null}

      {saveStatus === "error" ? (
        <div className="border-b border-danger/25 bg-surface">
          <div
            role="alert"
            className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-2.5 sm:px-6"
          >
            <p className="text-sm font-medium text-danger">{saveErrorMessage}</p>
            <button
              type="button"
              onClick={() => void runSaveLoop()}
              className="inline-flex h-8 items-center gap-1.5 rounded-control border border-control-border bg-surface px-3 text-xs font-medium text-ink transition-colors duration-150 hover:bg-canvas"
            >
              <RefreshCw
                className="h-3.5 w-3.5"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <span>Retry</span>
            </button>
          </div>
        </div>
      ) : null}

      {saveStatus === "conflict" ? (
        <div className="border-b border-warning/30 bg-warning-soft">
          <div
            role="alert"
            className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-2.5 sm:px-6"
          >
            <div className="flex items-center gap-2 text-sm font-medium text-warning">
              <AlertTriangle
                className="h-[18px] w-[18px] shrink-0"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <span>
                This document changed elsewhere. Copy your edits, then reload.
              </span>
            </div>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex h-8 items-center gap-1.5 rounded-control border border-control-border bg-surface px-3 text-xs font-medium text-ink transition-colors duration-150 hover:bg-canvas"
            >
              <RefreshCw
                className="h-3.5 w-3.5"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <span>Reload</span>
            </button>
          </div>
        </div>
      ) : null}

      <main className="px-4 py-6 sm:px-6 sm:py-8">
        <div
          onClick={() => {
            if (editor && canEdit && !editor.isFocused) {
              editor.commands.focus();
            }
          }}
          className={
            canEdit
              ? "mx-auto min-h-[720px] max-w-[760px] cursor-text rounded-card border border-border bg-surface px-5 py-8 sm:p-16"
              : "mx-auto min-h-[720px] max-w-[760px] cursor-default rounded-card border border-border bg-surface px-5 py-8 sm:p-16"
          }
        >
          <EditorContent editor={editor} />
        </div>
      </main>

      <ConfirmDeleteDialog
        isOpen={deleteDialogOpen}
        title={normalizeDocumentTitle(title)}
        isDeleting={isDeleting}
        errorMessage={deleteError}
        onCancel={() => {
          if (!isDeleting) {
            setDeleteDialogOpen(false);
            setDeleteError(null);
          }
        }}
        onConfirm={() => void handleConfirmDelete()}
      />

      {isOwner && shareDialogOpen ? (
        <ShareDialog
          isOpen={shareDialogOpen}
          documentId={initialDocument.id}
          documentTitle={normalizeDocumentTitle(title)}
          onClose={() => setShareDialogOpen(false)}
        />
      ) : null}
    </div>
  );
}
