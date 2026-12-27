"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { RefreshCw, X } from "lucide-react";
import { RoleBadge } from "@/components/ui/role-badge";
import type { ApiErrorResponse, ShareListItem } from "@/lib/types";

type ShareDialogProps = {
  isOpen: boolean;
  documentId: string;
  documentTitle: string;
  onClose: () => void;
};

export function ShareDialog({
  isOpen,
  documentId,
  documentTitle,
  onClose,
}: ShareDialogProps) {
  const router = useRouter();
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const emailInputRef = useRef<HTMLInputElement | null>(null);

  const [shares, setShares] = useState<ShareListItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [email, setEmail] = useState("");
  const [role, setRole] = useState<"editor" | "viewer">("editor");
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [removingUserId, setRemovingUserId] = useState<string | null>(null);
  const [removeError, setRemoveError] = useState<string | null>(null);

  const loadShares = useCallback(async () => {
    setIsLoading(true);
    setLoadError(null);

    try {
      const response = await fetch(`/api/documents/${documentId}/shares`, {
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
          body?.error?.message ?? "Couldn't load sharing list. Try again."
        );
        setIsLoading(false);
        return;
      }

      const data = (await response.json()) as { shares: ShareListItem[] };
      setShares(data.shares ?? []);
      setIsLoading(false);
    } catch {
      setLoadError("Couldn't load sharing list. Check your connection.");
      setIsLoading(false);
    }
  }, [documentId, router]);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const focusTimer = window.setTimeout(() => {
      emailInputRef.current?.focus();
      void loadShares();
    }, 0);

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && !isSubmitting && !removingUserId) {
        event.preventDefault();
        onClose();
        return;
      }

      if (event.key === "Tab" && dialogRef.current) {
        const focusable = dialogRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input:not([disabled]), [tabindex]:not([tabindex="-1"])'
        );
        if (focusable.length === 0) {
          return;
        }
        const first = focusable[0];
        const last = focusable[focusable.length - 1];

        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, isSubmitting, removingUserId, loadShares, onClose]);

  if (!isOpen) {
    return null;
  }

  async function handleShareSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    const trimmed = email.trim().toLowerCase();
    if (!trimmed || !trimmed.includes("@")) {
      setFormError("Enter a valid email address.");
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await fetch(`/api/documents/${documentId}/shares`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: trimmed, role }),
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
        setFormError(body?.error?.message ?? "Couldn't share document. Try again.");
        setIsSubmitting(false);
        return;
      }

      const data = (await response.json()) as { share: ShareListItem };
      setShares((prev) => [...prev, data.share]);
      setEmail("");
      setRole("editor");
      setIsSubmitting(false);
    } catch {
      setFormError("Couldn't share document. Check your connection.");
      setIsSubmitting(false);
    }
  }

  async function handleRemoveAccess(target: ShareListItem) {
    setRemovingUserId(target.userId);
    setRemoveError(null);

    try {
      const response = await fetch(
        `/api/documents/${documentId}/shares/${target.userId}`,
        {
          method: "DELETE",
        }
      );

      if (response.status === 401) {
        router.push("/login");
        router.refresh();
        return;
      }

      if (!response.ok) {
        const body = (await response
          .json()
          .catch(() => null)) as ApiErrorResponse | null;
        setRemoveError(
          body?.error?.message ?? "Couldn't remove access. Try again."
        );
        setRemovingUserId(null);
        return;
      }

      setShares((prev) => prev.filter((item) => item.userId !== target.userId));
      setRemovingUserId(null);
    } catch {
      setRemoveError("Couldn't remove access. Check your connection.");
      setRemovingUserId(null);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/30 px-4"
      onClick={(event) => {
        if (
          event.target === event.currentTarget &&
          !isSubmitting &&
          !removingUserId
        ) {
          onClose();
        }
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="share-dialog-title"
        className="w-full max-w-md rounded-card border border-border bg-surface p-6 shadow-lg"
      >
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h2
              id="share-dialog-title"
              className="truncate text-base font-semibold leading-6 text-ink"
            >
              Share &ldquo;{documentTitle}&rdquo;
            </h2>
            <p className="mt-1 text-xs text-muted">
              Editors can edit and rename. Viewers can read only. To change a
              role, remove and share again.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting || removingUserId !== null}
            aria-label="Close share dialog"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-control text-muted transition-colors duration-150 hover:bg-canvas hover:text-ink disabled:opacity-50"
          >
            <X className="h-[18px] w-[18px]" strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleShareSubmit} noValidate className="mt-5 space-y-3">
          <div>
            <label
              htmlFor="share-email"
              className="mb-1.5 block text-sm font-medium text-ink"
            >
              Email
            </label>
            <input
              ref={emailInputRef}
              id="share-email"
              name="email"
              type="email"
              autoComplete="off"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (formError) {
                  setFormError(null);
                }
              }}
              aria-invalid={formError ? "true" : "false"}
              aria-describedby={formError ? "share-email-error" : undefined}
              placeholder="bob@inkwell.test"
              className="h-10 w-full rounded-control border border-control-border bg-surface px-3 text-sm text-ink placeholder:text-muted/70"
            />
          </div>

          <div className="flex items-end gap-2">
            <div className="flex-1">
              <label
                htmlFor="share-role"
                className="mb-1.5 block text-sm font-medium text-ink"
              >
                Role
              </label>
              <select
                id="share-role"
                name="role"
                value={role}
                disabled={isSubmitting}
                onChange={(e) =>
                  setRole(e.target.value === "viewer" ? "viewer" : "editor")
                }
                className="h-10 w-full rounded-control border border-control-border bg-surface px-3 text-sm text-ink"
              >
                <option value="editor">Editor</option>
                <option value="viewer">Viewer</option>
              </select>
            </div>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex h-10 shrink-0 items-center justify-center rounded-control bg-primary px-4 text-sm font-medium text-surface transition-colors duration-150 hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting ? "Sharing…" : "Share"}
            </button>
          </div>
          {formError ? (
            <p
              id="share-email-error"
              role="alert"
              className="text-xs font-medium text-danger"
            >
              {formError}
            </p>
          ) : null}
        </form>

        <div className="mt-6 border-t border-border pt-4">
          <h3 className="text-xs font-medium uppercase tracking-wide text-muted">
            People with access
          </h3>

          {removeError ? (
            <p role="alert" className="mt-2 text-xs font-medium text-danger">
              {removeError}
            </p>
          ) : null}

          <div className="mt-3">
            {isLoading ? (
              <div className="space-y-2.5" aria-label="Loading people with access">
                {[0, 1].map((idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between gap-3 py-1.5"
                  >
                    <div className="space-y-1.5">
                      <div className="h-3.5 w-28 animate-pulse rounded bg-canvas" />
                      <div className="h-3 w-40 animate-pulse rounded bg-canvas" />
                    </div>
                    <div className="h-7 w-16 animate-pulse rounded-control bg-canvas" />
                  </div>
                ))}
              </div>
            ) : loadError ? (
              <div
                role="alert"
                className="flex items-center justify-between gap-3 rounded-control border border-border bg-canvas/50 px-3 py-2.5"
              >
                <span className="text-xs font-medium text-danger">
                  {loadError}
                </span>
                <button
                  type="button"
                  onClick={() => void loadShares()}
                  className="inline-flex h-7 items-center gap-1 rounded-control border border-control-border bg-surface px-2.5 text-xs font-medium text-ink hover:bg-canvas"
                >
                  <RefreshCw className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                  <span>Retry</span>
                </button>
              </div>
            ) : shares.length === 0 ? (
              <p className="py-2 text-sm text-muted">
                Not shared with anyone yet.
              </p>
            ) : (
              <ul className="divide-y divide-border">
                {shares.map((share) => {
                  const isRemoving = removingUserId === share.userId;
                  return (
                    <li
                      key={share.userId}
                      className="flex items-center justify-between gap-3 py-2.5"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="truncate text-sm font-medium text-ink">
                            {share.displayName}
                          </span>
                          <RoleBadge role={share.role} />
                        </div>
                        <p className="truncate text-xs text-muted">
                          {share.email}
                        </p>
                      </div>

                      <button
                        type="button"
                        disabled={isRemoving}
                        onClick={() => void handleRemoveAccess(share)}
                        aria-label={`Remove ${share.email}`}
                        className="inline-flex h-8 shrink-0 items-center justify-center rounded-control border border-control-border bg-surface px-3 text-xs font-medium text-ink transition-colors duration-150 hover:bg-canvas hover:text-danger disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {isRemoving ? "Removing…" : "Remove"}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
