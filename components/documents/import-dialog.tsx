"use client";

import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { FileUp, X } from "lucide-react";
import {
  parseImportedFile,
  titleFromFileName,
  validateImportFileMeta,
} from "@/lib/import/parse-file";
import type { ApiErrorResponse } from "@/lib/types";

type ImportDialogProps = {
  isOpen: boolean;
  onClose: () => void;
};

export function ImportDialog({ isOpen, onClose }: ImportDialogProps) {
  const router = useRouter();
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isImporting, setIsImporting] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const focusTimer = window.setTimeout(() => {
      fileInputRef.current?.focus();
    }, 0);

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && !isImporting) {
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
  }, [isOpen, isImporting, onClose]);

  if (!isOpen) {
    return null;
  }

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    setErrorMessage(null);
    const file = event.target.files?.[0] ?? null;

    if (!file) {
      setSelectedFile(null);
      return;
    }

    try {
      validateImportFileMeta(file);
      setSelectedFile(file);
    } catch (error: unknown) {
      setSelectedFile(null);
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "That file couldn't be selected."
      );
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedFile) {
      setErrorMessage("Choose a .txt, .md or .docx file to import.");
      return;
    }

    setIsImporting(true);
    setErrorMessage(null);

    try {
      const parsed = await parseImportedFile(selectedFile);

      const response = await fetch("/api/documents", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: parsed.title,
          content: parsed.content,
        }),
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
        setErrorMessage(
          body?.error?.message ?? "Couldn't import that file. Try again."
        );
        setIsImporting(false);
        return;
      }

      const created = (await response.json()) as { id: string };
      router.push(`/documents/${created.id}`);
    } catch (error: unknown) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Couldn't import that file. Try again."
      );
      setIsImporting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/30 px-4"
      onClick={(event) => {
        if (event.target === event.currentTarget && !isImporting) {
          onClose();
        }
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="import-dialog-title"
        className="w-full max-w-md rounded-card border border-border bg-surface p-6 shadow-lg"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2
              id="import-dialog-title"
              className="text-base font-semibold leading-6 text-ink"
            >
              Import file
            </h2>
            <p className="mt-1 text-xs leading-4 text-muted">
              .txt, .md or .docx, up to 2 MB. Images and tables are not
              imported.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isImporting}
            aria-label="Close import dialog"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-control text-muted transition-colors duration-150 hover:bg-canvas hover:text-ink disabled:opacity-50"
          >
            <X className="h-[18px] w-[18px]" strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
          <div>
            <label
              htmlFor="import-file-input"
              className="mb-1.5 block text-sm font-medium text-ink"
            >
              Document file
            </label>
            <div className="relative">
              <input
                ref={fileInputRef}
                id="import-file-input"
                type="file"
                accept=".txt,.md,.docx"
                disabled={isImporting}
                onChange={handleFileChange}
                className="peer sr-only"
              />
              <label
                htmlFor="import-file-input"
                className="flex cursor-pointer flex-col items-center justify-center rounded-control border border-dashed border-control-border bg-canvas/50 px-4 py-6 text-center transition-colors duration-150 hover:bg-canvas peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-primary"
              >
                <FileUp
                  className="h-6 w-6 text-primary"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <span className="mt-2 text-sm font-medium text-ink">
                  {selectedFile
                    ? selectedFile.name
                    : "Choose a .txt, .md or .docx file"}
                </span>
                {selectedFile ? (
                  <span className="mt-1 text-xs text-muted">
                    Title: {titleFromFileName(selectedFile.name)}
                  </span>
                ) : (
                  <span className="mt-1 text-xs text-muted">
                    Converted in your browser before saving
                  </span>
                )}
              </label>
            </div>
          </div>

          {errorMessage ? (
            <p
              role="alert"
              className="rounded-control border border-danger/30 bg-danger/5 px-3 py-2 text-xs font-medium text-danger"
            >
              {errorMessage}
            </p>
          ) : null}

          <div className="flex items-center justify-end gap-3 pt-1">
            <button
              type="button"
              disabled={isImporting}
              onClick={onClose}
              className="inline-flex h-9 items-center justify-center rounded-control border border-control-border bg-surface px-4 text-sm font-medium text-ink transition-colors duration-150 hover:bg-canvas disabled:cursor-not-allowed disabled:opacity-60"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!selectedFile || isImporting}
              className="inline-flex h-9 items-center justify-center rounded-control bg-primary px-4 text-sm font-medium text-surface transition-colors duration-150 hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isImporting ? "Importing…" : "Import"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
