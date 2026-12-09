"use client";

import { useActionState, useId } from "react";
import { CircleAlert, CircleCheck, LoaderCircle } from "lucide-react";
import { buttonClass, ButtonLink } from "@/components/Button";
import { LIMITS, ROLES, type ContactField, type ContactState, type Role } from "@/lib/contact";
import { cn } from "@/lib/utils";
import { submitContact } from "./actions";

const INITIAL: ContactState = { status: "idle" };

const INPUT =
  "mt-2 block w-full rounded-xl border border-input bg-card px-4 py-3 text-base text-card-foreground placeholder:text-muted-foreground/70 aria-[invalid=true]:border-danger";

function Field({
  name,
  label,
  optional = false,
  error,
  children,
}: {
  name: ContactField;
  label: string;
  optional?: boolean;
  error?: string;
  children: (props: {
    id: string;
    name: ContactField;
    "aria-invalid": boolean;
    "aria-describedby"?: string;
  }) => React.ReactNode;
}) {
  const id = useId();
  const errorId = `${id}-error`;
  return (
    <div>
      <label htmlFor={id} className="text-sm font-semibold">
        {label} {optional && <span className="font-normal text-muted-foreground">(optional)</span>}
      </label>
      {children({ id, name, "aria-invalid": Boolean(error), "aria-describedby": error ? errorId : undefined })}
      {error && (
        <p id={errorId} className="mt-2 text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}

export function ContactForm({
  initialRole,
  source,
  enabled,
}: {
  initialRole?: Role;
  /** Where the visitor came from, carried into the email. */
  source?: string;
  enabled: boolean;
}) {
  const [state, formAction, pending] = useActionState(submitContact, INITIAL);

  if (state.status === "success") {
    return (
      <div
        role="status"
        className="self-start rounded-3xl border border-border bg-card p-8 text-card-foreground sm:p-10"
      >
        <CircleCheck className="size-10 text-success" />
        <h2 className="font-display mt-5 text-2xl">Thank you. We have your message.</h2>
        <p className="mt-3 leading-7 text-muted-foreground">
          {state.role === "member"
            ? "You are on the list. We will email you when the GetPhysical app opens near you."
            : "We will reply by email. In the meantime you can look around the Business Suite with a demo venue."}
        </p>
        <ButtonLink href="/" variant="outline" className="mt-7">
          Back to the home page
        </ButtonLink>
      </div>
    );
  }

  const errors = state.status === "error" ? state.fieldErrors : {};
  const values = state.status === "error" ? state.values : {};
  const selectedRole = values.role ?? initialRole;

  return (
    <form
      action={formAction}
      noValidate
      className="space-y-6 rounded-3xl border border-border bg-card p-6 text-card-foreground sm:p-9"
    >
      {source && <input type="hidden" name="source" value={source} />}
      {!enabled && (
        <p role="status" className="flex gap-3 rounded-xl bg-warning-muted p-4 text-sm leading-6 text-warning">
          <CircleAlert className="mt-0.5 size-5 shrink-0" />
          This form is not switched on yet. Please check back soon.
        </p>
      )}
      {state.status === "error" && (
        <p role="alert" className="flex gap-3 rounded-xl bg-danger-muted p-4 text-sm leading-6 text-danger">
          <CircleAlert className="mt-0.5 size-5 shrink-0" />
          {state.message}
        </p>
      )}

      <fieldset aria-describedby={errors.role ? "role-error" : undefined}>
        <legend className="text-sm font-semibold">I am a…</legend>
        <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
          {ROLES.map((role) => (
            <label
              key={role.value}
              className="flex cursor-pointer items-center gap-3 rounded-xl border border-input px-4 py-3 text-sm transition-colors has-checked:border-accent has-checked:bg-accent/8 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring"
            >
              <input
                type="radio"
                name="role"
                value={role.value}
                defaultChecked={selectedRole === role.value}
                className="size-4 accent-accent outline-none"
              />
              <span>
                <span className="font-semibold">{role.label}</span>
                <span className="block text-xs text-muted-foreground">{role.product}</span>
              </span>
            </label>
          ))}
        </div>
        {errors.role && (
          <p id="role-error" className="mt-2 text-sm text-danger">
            {errors.role}
          </p>
        )}
      </fieldset>

      <div className="grid gap-6 sm:grid-cols-2">
        <Field name="name" label="Your name" error={errors.name}>
          {(props) => (
            <input
              {...props}
              type="text"
              autoComplete="name"
              maxLength={LIMITS.name}
              defaultValue={values.name}
              className={INPUT}
            />
          )}
        </Field>
        <Field name="email" label="Email address" error={errors.email}>
          {(props) => (
            <input
              {...props}
              type="email"
              autoComplete="email"
              inputMode="email"
              maxLength={LIMITS.email}
              defaultValue={values.email}
              className={INPUT}
            />
          )}
        </Field>
        <Field name="business" label="Business or venue" optional error={errors.business}>
          {(props) => (
            <input
              {...props}
              type="text"
              autoComplete="organization"
              maxLength={LIMITS.business}
              defaultValue={values.business}
              className={INPUT}
            />
          )}
        </Field>
        <Field name="city" label="City" optional error={errors.city}>
          {(props) => (
            <input
              {...props}
              type="text"
              autoComplete="address-level2"
              maxLength={LIMITS.city}
              defaultValue={values.city}
              className={INPUT}
            />
          )}
        </Field>
      </div>

      <Field name="message" label="Anything we should know" optional error={errors.message}>
        {(props) => (
          <textarea
            {...props}
            rows={4}
            maxLength={LIMITS.message}
            defaultValue={values.message}
            className={cn(INPUT, "resize-y")}
          />
        )}
      </Field>

      {/* Not for people: left empty by visitors, filled in by automated form-fillers. */}
      <div aria-hidden className="absolute -left-[9999px] size-px overflow-hidden">
        <label>
          Company website
          <input type="text" name="company_website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      <button
        type="submit"
        disabled={!enabled || pending}
        className={buttonClass("primary", "w-full disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto")}
      >
        {pending && <LoaderCircle className="size-4 animate-spin" />}
        {pending ? "Sending…" : "Send message"}
      </button>
    </form>
  );
}
