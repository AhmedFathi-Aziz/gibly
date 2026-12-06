"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { GiblyLogo } from "@/components/gibly-logo";
import { authClient } from "@/lib/auth-client";

export default function SignInPage() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError("");

    const form = new FormData(event.currentTarget);
    const email = String(form.get("email") ?? "");
    const password = String(form.get("password") ?? "");
    const callbackFromUrl = new URL(window.location.href).searchParams.get(
      "callbackUrl",
    );
    const callbackUrl =
      callbackFromUrl && callbackFromUrl.startsWith("/")
        ? callbackFromUrl
        : "/dashboard";

    const result = await authClient.signIn.email({
      email,
      password,
      callbackURL: callbackUrl,
    });

    if (result.error) {
      setError(result.error.message ?? "Unable to sign in.");
      setPending(false);
      return;
    }

    router.push(callbackUrl);
  }

  return (
    <main className="grid min-h-screen place-items-center bg-background px-5">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md rounded-3xl border border-border bg-white p-7 shadow-[0_20px_60px_rgba(11,59,56,.08)]"
      >
        <Link href="/" aria-label="Gibly">
          <GiblyLogo size={36} name="Gibly" />
        </Link>
        <h1 className="mt-6 text-3xl font-semibold tracking-[-0.035em]">
          مرحبًا بعودتك
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          سجّل دخولك لإدارة طلباتك في جيبلي.
        </p>
        <label className="mt-7 block text-sm font-semibold" htmlFor="email">
          البريد الإلكتروني
        </label>
        <input
          id="email"
          name="email"
          type="email"
          required
          autoComplete="email"
          className="mt-2 h-11 w-full rounded-xl border border-border px-3 outline-none focus:border-brand-gold"
        />
        <label className="mt-5 block text-sm font-semibold" htmlFor="password">
          كلمة المرور
        </label>
        <input
          id="password"
          name="password"
          type="password"
          required
          autoComplete="current-password"
          className="mt-2 h-11 w-full rounded-xl border border-border px-3 outline-none focus:border-brand-gold"
        />
        {error ? (
          <p role="alert" className="mt-4 text-sm text-red-700">
            {error}
          </p>
        ) : null}
        <button
          type="submit"
          disabled={pending}
          className="mt-6 h-11 w-full rounded-full bg-primary text-sm font-bold text-white disabled:opacity-60"
        >
          {pending ? "جارٍ تسجيل الدخول..." : "تسجيل الدخول"}
        </button>
        <p className="mt-5 text-center text-sm text-muted-foreground">
          جديد في جيبلي؟{" "}
          <a href="/sign-up" className="font-bold text-brand-gold-strong">
            أنشئ حسابًا
          </a>
        </p>
      </form>
    </main>
  );
}
