"use client";
import {
  ArrowRight,
  AtSign,
  Gift,
  KeyRound,
  Mail,
  MailOpen,
  MousePointerClick,
  Pencil,
  RotateCw,
  Store,
} from "lucide-react";
import { useActionState, useEffect, useState } from "react";
import { buttonClass } from "@/components/ui/button";
import { controlClass } from "@/components/ui/field";
import { cx } from "@/lib/cx";
import { idle } from "@/lib/result";
import { sendMagicLink } from "@/modules/auth/actions";

const RESEND_AFTER = 30;

/** Email → magic link. After sending, the same component shows the "Check your email" screen. */
export function LoginForm({ next, linkFailed = false }: { next: string; linkFailed?: boolean }) {
  const [state, action, pending] = useActionState(sendMagicLink, idle);
  const [editing, setEditing] = useState(false);
  const [sends, setSends] = useState(0); // restarts the resend countdown on each send

  if (state?.ok && !editing) {
    return (
      <CheckEmail
        key={sends}
        email={state.data.email}
        next={next}
        action={action}
        pending={pending}
        onResend={() => setSends((n) => n + 1)}
        onChangeEmail={() => setEditing(true)}
      />
    );
  }

  const emailError = state?.ok === false ? state.fieldErrors?.email?.[0] : undefined;

  return (
    <div className="flex flex-col">
      <div className="flex flex-col items-center text-center">
        <span className="relative mb-4">
          <span className="bg-peach shadow-card flex size-16 items-center justify-center rounded-2xl">
            <Store className="text-brand size-8" />
          </span>
          <span className="bg-mint border-paper absolute -right-1.5 -bottom-1.5 flex size-7 items-center justify-center rounded-full border-2">
            <KeyRound className="text-brand-strong size-3.5" />
          </span>
        </span>
        <h1 className="text-headline-xl lg:text-headline-lg text-[1.75rem] leading-9">Welcome to Nukkad 👋</h1>
        <p className="text-ink-soft mt-2 max-w-xs text-[15px] leading-relaxed">
          New or returning, it&apos;s the same. Enter your email and we&apos;ll send you a link. No password to
          remember.
        </p>
      </div>

      {linkFailed && !state && (
        <p className="bg-butter mt-5 rounded-2xl px-4 py-3 text-sm" role="alert">
          That login link has expired or was already used. Enter your email to get a fresh one.
        </p>
      )}

      <form
        action={action}
        onSubmit={() => {
          setEditing(false);
          setSends((n) => n + 1);
        }}
        className="border-line bg-surface shadow-card rounded-card mt-6 flex flex-col gap-4 border p-5"
      >
        <input type="hidden" name="next" value={next} />
        <label className="flex flex-col gap-1.5">
          <span className="text-label-lg flex items-center justify-between">
            Email address
            <span className="text-accent text-xs font-normal">We&apos;ll email you a link</span>
          </span>
          <span className="relative">
            <Mail className="text-ink-soft pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2" />
            <input
              name="email"
              type="email"
              autoComplete="email"
              inputMode="email"
              required
              autoFocus
              defaultValue={state?.ok ? state.data.email : undefined}
              placeholder="e.g. rida.bakes@gmail.com"
              aria-invalid={Boolean(emailError)}
              className={cx(controlClass, "bg-cream focus:bg-surface h-[52px] pl-12")}
            />
          </span>
          {emailError && (
            <span className="text-danger text-sm font-medium" role="alert">
              {emailError}
            </span>
          )}
        </label>
        {state?.ok === false && !state.fieldErrors && (
          <p className="bg-danger-soft text-danger rounded-xl p-3 text-sm font-medium" role="alert">
            {state.error}
          </p>
        )}
        <button className={buttonClass("primary", "lg", true)} disabled={pending}>
          {pending ? "Sending…" : "Send me the login link"}
          {!pending && <ArrowRight className="size-5" />}
        </button>
      </form>

      <div className="text-ink-soft mt-6 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-xs font-semibold">
        <span className="flex items-center gap-1">
          <Gift className="text-brand size-3.5" /> Free to start
        </span>
        <span aria-hidden>•</span>
        <span className="flex items-center gap-1">
          <KeyRound className="text-brand size-3.5" /> No password
        </span>
      </div>
    </div>
  );
}

function CheckEmail({
  email,
  next,
  action,
  pending,
  onResend,
  onChangeEmail,
}: {
  email: string;
  next: string;
  action: (formData: FormData) => void;
  pending: boolean;
  onResend: () => void;
  onChangeEmail: () => void;
}) {
  const [left, setLeft] = useState(RESEND_AFTER);
  useEffect(() => {
    const t = setInterval(() => setLeft((s) => (s > 0 ? s - 1 : 0)), 1000);
    return () => clearInterval(t);
  }, []);

  const isGmail = /@(gmail|googlemail)\.com$/i.test(email);
  const progress = left / RESEND_AFTER;

  return (
    <div className="flex flex-col items-center text-center" aria-live="polite">
      <span className="bg-peach text-ink text-label-sm mb-5 inline-flex items-center gap-1.5 rounded-full px-3 py-1">
        <Mail className="text-accent size-3.5" /> Login link sent
      </span>

      <span className="relative flex size-32 items-center justify-center">
        <span className="bg-line absolute size-24 rotate-6 rounded-2xl" />
        <span className="bg-peach-strong/40 absolute size-[6.5rem] -rotate-3 rounded-2xl" />
        <span className="bg-surface shadow-raised relative flex size-28 items-center justify-center rounded-2xl">
          <span className="bg-mint flex size-14 items-center justify-center rounded-full">
            <MailOpen className="text-brand size-7" />
          </span>
        </span>
      </span>

      <h1 className="text-headline-xl lg:text-headline-lg mt-5 text-[1.75rem] leading-9">Check your email ✉️</h1>
      <p className="text-ink-soft mt-2 max-w-xs text-[15px] leading-relaxed">
        We sent a login link to your inbox. Tap it and you&apos;re in.
      </p>

      <span className="bg-surface border-line shadow-card mt-4 inline-flex max-w-full items-center gap-2 rounded-full border py-1 pr-1 pl-3.5">
        <AtSign className="text-brand size-4 shrink-0" />
        <span className="text-label-lg truncate">{email}</span>
        <button
          type="button"
          onClick={onChangeEmail}
          aria-label="Change email address"
          className="bg-cream hover:text-brand flex size-9 shrink-0 items-center justify-center rounded-full"
        >
          <Pencil className="size-4" />
        </button>
      </span>

      <div className="bg-surface border-line mt-6 flex w-full items-start gap-3 rounded-2xl border p-4 text-left">
        <span className="bg-butter flex size-10 shrink-0 items-center justify-center rounded-full">
          <MousePointerClick className="size-5" />
        </span>
        <span>
          <span className="text-label-lg block">Open the link on this device</span>
          <span className="text-ink-soft text-sm leading-snug">
            That way you&apos;re logged in right here. Not there in 2 minutes? Check your Spam folder.
          </span>
        </span>
      </div>

      {isGmail && (
        <a
          href="https://mail.google.com/mail/u/0/#inbox"
          target="_blank"
          rel="noopener noreferrer"
          className={cx(buttonClass("primary", "lg", true), "mt-6")}
        >
          <Mail className="size-5" /> Open Gmail
        </a>
      )}

      <form action={action} onSubmit={onResend} className={isGmail ? "mt-4" : "mt-6"}>
        <input type="hidden" name="email" value={email} />
        <input type="hidden" name="next" value={next} />
        <button
          disabled={left > 0 || pending}
          className={cx(
            "text-label-md inline-flex h-12 items-center gap-2 rounded-full px-5 transition",
            left > 0 || pending
              ? "bg-cream text-ink-soft"
              : "bg-surface border-line text-brand shadow-card hover:bg-cream border",
          )}
        >
          {left > 0 ? (
            <>
              <svg viewBox="0 0 24 24" className="size-5 -rotate-90" aria-hidden>
                <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth="2.5" opacity="0.2" />
                <circle
                  cx="12"
                  cy="12"
                  r="9"
                  fill="none"
                  stroke="var(--color-brand)"
                  strokeWidth="2.5"
                  strokeDasharray="56.5"
                  strokeDashoffset={56.5 * (1 - progress)}
                  className="transition-[stroke-dashoffset] duration-1000 ease-linear"
                />
              </svg>
              Resend in 0:{String(left).padStart(2, "0")}
            </>
          ) : pending ? (
            "Sending…"
          ) : (
            <>
              <RotateCw className="size-4" /> Send the link again
            </>
          )}
        </button>
      </form>
    </div>
  );
}
