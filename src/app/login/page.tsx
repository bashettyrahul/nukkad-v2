import type { Metadata } from "next";
import { Suspense } from "react";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Seller login" };

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center px-5 py-16">
      <h1 className="text-2xl font-bold">Sign in to Nukkad</h1>
      <p className="text-ink-soft mt-2">We&apos;ll email you a one-tap sign-in link. No password needed.</p>
      <Suspense>
        {searchParams.then((sp) => (
          <LoginForm next={typeof sp.next === "string" && sp.next.startsWith("/") ? sp.next : "/dashboard"} />
        ))}
      </Suspense>
    </main>
  );
}
