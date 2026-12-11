import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";
import { cx } from "@/lib/cx";

/** 50px white field, sand border; focus = 1.5px green border + soft green ring. */
export const controlClass =
  "w-full min-h-[50px] rounded-2xl border border-line bg-surface px-4 py-3 text-base text-ink placeholder:text-ink-soft/70 outline-none focus-visible:outline-none transition focus:border-brand focus:ring-3 focus:ring-brand/12 aria-[invalid=true]:border-danger";

/** Label above, control, then an error or hint line. Wraps any control. */
export function FormField({
  label,
  error,
  hint,
  optional,
  children,
  className,
}: {
  label: string;
  error?: string[];
  hint?: ReactNode;
  optional?: boolean;
  children: ReactNode;
  className?: string;
}) {
  return (
    <label className={cx("flex flex-col gap-1.5", className)}>
      <span className="text-label-lg text-ink">
        {label}
        {optional && <span className="text-ink-soft font-normal"> (optional)</span>}
      </span>
      {children}
      {error?.length ? (
        <span className="text-danger text-sm font-medium" role="alert">
          {error[0]}
        </span>
      ) : hint ? (
        <span className="text-ink-soft text-sm">{hint}</span>
      ) : null}
    </label>
  );
}

type Common = { label: string; error?: string[]; hint?: ReactNode; optional?: boolean; wrapperClassName?: string };

export function Field({
  label,
  error,
  hint,
  optional,
  wrapperClassName,
  className,
  ...props
}: Common & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <FormField label={label} error={error} hint={hint} optional={optional} className={wrapperClassName}>
      <input className={cx(controlClass, className)} aria-invalid={Boolean(error?.length)} {...props} />
    </FormField>
  );
}

export function TextArea({
  label,
  error,
  hint,
  optional,
  wrapperClassName,
  className,
  ...props
}: Common & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <FormField label={label} error={error} hint={hint} optional={optional} className={wrapperClassName}>
      <textarea className={cx(controlClass, "min-h-24", className)} aria-invalid={Boolean(error?.length)} {...props} />
    </FormField>
  );
}

export function Select({
  label,
  error,
  hint,
  optional,
  wrapperClassName,
  className,
  options,
  ...props
}: Common & SelectHTMLAttributes<HTMLSelectElement> & { options: readonly { id: string; label: string }[] }) {
  return (
    <FormField label={label} error={error} hint={hint} optional={optional} className={wrapperClassName}>
      <select className={cx(controlClass, className)} aria-invalid={Boolean(error?.length)} {...props}>
        {options.map((o) => (
          <option key={o.id} value={o.id}>
            {o.label}
          </option>
        ))}
      </select>
    </FormField>
  );
}
