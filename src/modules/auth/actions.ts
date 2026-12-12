"use server";
import { redirect } from "next/navigation";
import { z } from "zod";
import { publicEnv } from "@/lib/env";
import { fail, ok, type FormState } from "@/lib/result";
import { safeNextPath } from "@/lib/safe-next";
import { createUserClient } from "@/lib/supabase/server";

const emailSchema = z.object({
  email: z.email("Enter a valid email"),
  next: z.string().optional().transform(safeNextPath),
});

export async function sendMagicLink(_prev: FormState<{ email: string }>, formData: FormData) {
  const parsed = emailSchema.safeParse({
    email: formData.get("email"),
    next: formData.get("next") || undefined,
  });
  if (!parsed.success) return fail("Check your email address", z.flattenError(parsed.error).fieldErrors);

  const supabase = await createUserClient();
  const redirectTo = new URL("/auth/callback", publicEnv.NEXT_PUBLIC_SITE_URL);
  redirectTo.searchParams.set("next", parsed.data.next);

  const { error } = await supabase.auth.signInWithOtp({
    email: parsed.data.email,
    options: { emailRedirectTo: redirectTo.toString() },
  });
  if (error) return fail("We couldn't send the link. Try again in a minute.");
  return ok({ email: parsed.data.email });
}

export async function signOut() {
  const supabase = await createUserClient();
  await supabase.auth.signOut();
  redirect("/");
}
