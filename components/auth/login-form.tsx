"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { BrandWordmark } from "@/components/ui/brand-wordmark";

type DemoAccount = {
  label: string;
  email: string;
};

const DEMO_ACCOUNTS: DemoAccount[] = [
  { label: "Alice", email: "alice@inkwell.test" },
  { label: "Bob", email: "bob@inkwell.test" },
  { label: "Carol", email: "carol@inkwell.test" },
];

export function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [emailError, setEmailError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const demoPassword = process.env.NEXT_PUBLIC_DEMO_PASSWORD ?? "";

  function handleDemoFill(account: DemoAccount) {
    setEmail(account.email);
    setPassword(demoPassword);
    setEmailError(null);
    setPasswordError(null);
    setFormError(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setEmailError(null);
    setPasswordError(null);
    setFormError(null);

    const trimmedEmail = email.trim().toLowerCase();
    let hasValidationError = false;

    if (!trimmedEmail || !trimmedEmail.includes("@")) {
      setEmailError("Enter a valid email address.");
      hasValidationError = true;
    }

    if (!password) {
      setPasswordError("Enter your password.");
      hasValidationError = true;
    }

    if (hasValidationError) {
      return;
    }

    setIsSubmitting(true);

    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signInWithPassword({
        email: trimmedEmail,
        password,
      });

      if (error) {
        setFormError(
          "Email or password didn't match. Check your details or try a demo account."
        );
        setIsSubmitting(false);
        return;
      }

      router.push("/documents");
      router.refresh();
    } catch {
      setFormError("Couldn't connect to sign in. Try again.");
      setIsSubmitting(false);
    }
  }

  return (
    <div className="w-full max-w-[400px] rounded-card border border-border bg-surface p-8 shadow-sm">
      <div className="mb-6">
        <BrandWordmark />
        <p className="mt-2 text-sm text-muted">Write it. Share it. Done.</p>
      </div>

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div>
          <label
            htmlFor="login-email"
            className="mb-1.5 block text-sm font-medium text-ink"
          >
            Email
          </label>
          <input
            id="login-email"
            name="email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            aria-invalid={emailError ? "true" : "false"}
            aria-describedby={emailError ? "login-email-error" : undefined}
            placeholder="alice@inkwell.test"
            className="h-10 w-full rounded-control border border-control-border bg-surface px-3 text-sm text-ink placeholder:text-muted/70"
          />
          {emailError ? (
            <p id="login-email-error" className="mt-1 text-xs font-medium text-danger">
              {emailError}
            </p>
          ) : null}
        </div>

        <div>
          <label
            htmlFor="login-password"
            className="mb-1.5 block text-sm font-medium text-ink"
          >
            Password
          </label>
          <input
            id="login-password"
            name="password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            aria-invalid={passwordError ? "true" : "false"}
            aria-describedby={passwordError ? "login-password-error" : undefined}
            className="h-10 w-full rounded-control border border-control-border bg-surface px-3 text-sm text-ink"
          />
          {passwordError ? (
            <p
              id="login-password-error"
              className="mt-1 text-xs font-medium text-danger"
            >
              {passwordError}
            </p>
          ) : null}
        </div>

        {formError ? (
          <div
            role="alert"
            className="rounded-control border border-danger/30 bg-danger/5 px-3 py-2 text-xs font-medium text-danger"
          >
            {formError}
          </div>
        ) : null}

        <button
          type="submit"
          disabled={isSubmitting}
          className="inline-flex h-10 w-full items-center justify-center rounded-control bg-primary px-4 text-sm font-medium text-surface transition-colors duration-150 hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSubmitting ? "Signing in…" : "Sign in"}
        </button>
      </form>

      <div className="mt-6 border-t border-border pt-5">
        <p className="mb-2.5 text-xs font-medium text-muted">
          Fill a demo account
        </p>
        <div className="grid grid-cols-3 gap-2">
          {DEMO_ACCOUNTS.map((account) => (
            <button
              key={account.email}
              type="button"
              onClick={() => handleDemoFill(account)}
              className="inline-flex h-9 items-center justify-center rounded-control border border-control-border bg-surface px-2.5 text-sm font-medium text-ink transition-colors duration-150 hover:bg-canvas"
            >
              {account.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
