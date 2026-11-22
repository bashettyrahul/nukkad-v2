"use client";
import { useActionState, useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, Select } from "@/components/ui/field";
import { idle } from "@/lib/result";
import { slugify } from "@/lib/slug";
import { createStore } from "../actions";
import { STORE_CATEGORIES } from "../schemas";

export function CreateStoreForm() {
  const [state, action, pending] = useActionState(createStore, idle);
  const [handle, setHandle] = useState("");
  const [handleTouched, setHandleTouched] = useState(false);
  const errors = state?.ok === false ? state.fieldErrors : undefined;

  return (
    <form action={action} className="mt-6 flex flex-col gap-4">
      <Field
        label="Shop name"
        name="name"
        required
        maxLength={80}
        error={errors?.name}
        onChange={(e) => !handleTouched && setHandle(slugify(e.target.value, 30))}
      />
      <Field
        label="Shop link"
        name="handle"
        required
        value={handle}
        onChange={(e) => {
          setHandleTouched(true);
          setHandle(e.target.value.toLowerCase());
        }}
        hint={`nukkad.app/${handle || "your-shop"}`}
        error={errors?.handle}
      />
      <Select label="What do you sell?" name="category" options={STORE_CATEGORIES} error={errors?.category} />
      <Field label="City" name="city" required error={errors?.city} />
      <Field
        label="WhatsApp number for orders"
        name="whatsapp"
        type="tel"
        inputMode="tel"
        required
        placeholder="98765 43210"
        error={errors?.whatsapp}
      />
      <Field label="One line about your shop (optional)" name="tagline" maxLength={160} error={errors?.tagline} />
      {state?.ok === false && <p className="text-danger text-sm">{state.error}</p>}
      <Button disabled={pending}>{pending ? "Creating…" : "Create my shop"}</Button>
    </form>
  );
}
