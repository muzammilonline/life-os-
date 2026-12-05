import { ArrowLeft, Lock } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { LoginForm } from "./login-form";

export const metadata: Metadata = {
  title: "Sign in",
  robots: { index: false },
};

export default function LoginPage() {
  return (
    <section className="grid min-h-[80vh] place-items-center px-4 py-10">
      <div className="w-full max-w-sm">
        <Link
          href="/"
          className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted hover:text-foreground"
        >
          <ArrowLeft aria-hidden className="size-4" strokeWidth={1.5} />
          Back to site
        </Link>
        <div className="glass p-6">
          <span className="mb-4 grid size-10 place-items-center rounded-xl bg-accent/15 text-accent">
            <Lock aria-hidden className="size-5" strokeWidth={1.5} />
          </span>
          <h1 className="text-xl font-semibold tracking-tight">
            Sign in to Life OS
          </h1>
          <p className="mt-1 mb-6 text-sm text-muted">Owner access only.</p>
          <Suspense fallback={<div className="h-56" />}>
            <LoginForm />
          </Suspense>
        </div>
      </div>
    </section>
  );
}
