import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";

const control =
  "w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-base outline-none focus:border-brand focus:ring-2 focus:ring-brand/20";

function Wrapper({
  label,
  error,
  hint,
  children,
}: {
  label: string;
  error?: string[];
  hint?: string;
  children: ReactNode;
}) {
  return (
    <label className="flex flex-col gap-1.5 text-sm">
      <span className="font-medium">{label}</span>
      {children}
      {error?.length ? (
        <span className="text-danger">{error[0]}</span>
      ) : hint ? (
        <span className="text-ink-soft">{hint}</span>
      ) : null}
    </label>
  );
}

type Common = { label: string; error?: string[]; hint?: string };

export function Field({ label, error, hint, ...props }: Common & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <Wrapper label={label} error={error} hint={hint}>
      <input className={control} aria-invalid={Boolean(error?.length)} {...props} />
    </Wrapper>
  );
}

export function TextArea({ label, error, hint, ...props }: Common & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <Wrapper label={label} error={error} hint={hint}>
      <textarea className={`${control} min-h-24`} aria-invalid={Boolean(error?.length)} {...props} />
    </Wrapper>
  );
}

export function Select({
  label,
  error,
  hint,
  options,
  ...props
}: Common & SelectHTMLAttributes<HTMLSelectElement> & { options: readonly { id: string; label: string }[] }) {
  return (
    <Wrapper label={label} error={error} hint={hint}>
      <select className={control} aria-invalid={Boolean(error?.length)} {...props}>
        {options.map((o) => (
          <option key={o.id} value={o.id}>
            {o.label}
          </option>
        ))}
      </select>
    </Wrapper>
  );
}
