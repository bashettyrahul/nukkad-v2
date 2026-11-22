"use client";
import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { idle } from "@/lib/result";
import { sendMagicLink } from "@/modules/auth/actions";

export function LoginForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState(sendMagicLink, idle);

  if (state?.ok) {
    return (
      <p className="border-line mt-8 rounded-xl border bg-white p-4">
        Check <strong>{state.data.email}</strong> for your sign-in link.
      </p>
    );
  }

  return (
    <form action={action} className="mt-8 flex flex-col gap-4">
      <input type="hidden" name="next" value={next} />
      <Field
        label="Email"
        name="email"
        type="email"
        autoComplete="email"
        required
        error={state?.ok === false ? state.fieldErrors?.email : undefined}
      />
      {state?.ok === false && !state.fieldErrors && <p className="text-danger text-sm">{state.error}</p>}
      <Button disabled={pending}>{pending ? "Sending…" : "Email me a link"}</Button>
    </form>
  );
}
