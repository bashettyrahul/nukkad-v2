"use client";
import { useActionState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Field, TextArea } from "@/components/ui/field";
import { idle } from "@/lib/result";
import { createProduct } from "../actions";

export function ProductForm() {
  const [state, action, pending] = useActionState(createProduct, idle);
  const formRef = useRef<HTMLFormElement>(null);
  const errors = state?.ok === false ? state.fieldErrors : undefined;

  useEffect(() => {
    if (state?.ok) formRef.current?.reset();
  }, [state]);

  return (
    <form ref={formRef} action={action} className="mt-4 flex flex-col gap-4">
      <Field label="Name" name="name" required maxLength={120} error={errors?.name} />
      <Field label="Price (₹)" name="price" inputMode="decimal" required placeholder="299" error={errors?.price} />
      <TextArea label="Description" name="description" maxLength={4000} error={errors?.description} />
      <Field
        label="Stock (optional)"
        name="stock"
        inputMode="numeric"
        hint="Leave empty if you don't track stock"
        error={errors?.stock}
      />
      {/* Photo upload + AI listing arrive in the next increment (see docs/ROADMAP.md). */}
      {state?.ok === false && !errors && <p className="text-danger text-sm">{state.error}</p>}
      {state?.ok && <p className="text-brand text-sm">Saved. It&apos;s live on your shop.</p>}
      <Button disabled={pending}>{pending ? "Saving…" : "Add product"}</Button>
    </form>
  );
}
