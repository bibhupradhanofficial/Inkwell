import Link from "next/link";
import { BrandWordmark } from "@/components/ui/brand-wordmark";
import { SignOutButton } from "@/components/ui/sign-out-button";

type AppHeaderProps = {
  userLabel: string;
};

export function AppHeader({ userLabel }: AppHeaderProps) {
  return (
    <header className="border-b border-border bg-surface">
      <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link
          href="/documents"
          className="rounded-control py-1"
          aria-label="Inkwell documents"
        >
          <BrandWordmark />
        </Link>

        <div className="flex items-center gap-3">
          <span className="hidden text-sm text-muted sm:inline">
            {userLabel}
          </span>
          <SignOutButton />
        </div>
      </div>
    </header>
  );
}
