import type { DocumentRole } from "@/lib/types";

const ROLE_LABELS: Record<DocumentRole, string> = {
  owner: "Owner",
  editor: "Editor",
  viewer: "Viewer",
};

export function RoleBadge({ role }: { role: DocumentRole }) {
  const isOwner = role === "owner";

  return (
    <span
      className={
        isOwner
          ? "inline-flex items-center rounded-full border border-border bg-surface px-2.5 py-0.5 text-xs font-medium leading-4 text-ink"
          : "inline-flex items-center rounded-full bg-primary-soft px-2.5 py-0.5 text-xs font-medium leading-4 text-primary"
      }
    >
      {ROLE_LABELS[role]}
    </span>
  );
}
