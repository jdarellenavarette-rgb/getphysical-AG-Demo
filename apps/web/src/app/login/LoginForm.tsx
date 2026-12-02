"use client";

import { useState } from "react";
import { submitWith, useServerForm } from "../../lib/use-server-form";
import { GoogleMark } from "../../components/ui/brand";
import { Button } from "../../components/ui/button";
import { FieldError, Input, Label } from "../../components/ui/input";
import { sendMagicLink, signInWithPassword, signInWithProvider, type AuthFormState } from "../actions/auth";

/** The sign-in fields match the 44px buttons beside them, on every device. */
const bigField = "h-11 text-[0.9375rem]";

const initialState: AuthFormState = { status: "idle" };

export function LoginForm({ next }: { next: string }) {
  const [mode, setMode] = useState<"password" | "magic">("password");
  const [passwordState, passwordAction, passwordPending] = useServerForm(signInWithPassword, initialState);
  const [magicState, magicAction, magicPending] = useServerForm(sendMagicLink, initialState);
  const state = mode === "password" ? passwordState : magicState;
  const pending = mode === "password" ? passwordPending : magicPending;

  return (
    <div className="grid gap-4">
      <form action={signInWithProvider.bind(null, "google")}>
        <input type="hidden" name="next" value={next} />
        <Button type="submit" variant="secondary" size="lg" className="w-full">
          <GoogleMark />
          Continue with Google
        </Button>
      </form>

      <div className="flex items-center gap-3 text-[0.8125rem] text-muted-foreground">
        <span className="h-px flex-1 bg-border" />
        or with email
        <span className="h-px flex-1 bg-border" />
      </div>

      <form onSubmit={submitWith(mode === "password" ? passwordAction : magicAction)} noValidate className="grid gap-4">
        <input type="hidden" name="next" value={next} />
        <Label>
          Email
          <Input
            name="email"
            type="email"
            className={bigField}
            autoComplete="email"
            required
            aria-invalid={Boolean(state.fieldErrors?.email)}
            aria-describedby="email-error"
          />
          <FieldError id="email-error">{state.fieldErrors?.email}</FieldError>
        </Label>

        {mode === "password" && (
          <Label>
            Password
            <Input
              name="password"
              type="password"
              className={bigField}
              autoComplete="current-password"
              required
              aria-invalid={Boolean(state.fieldErrors?.password)}
              aria-describedby="password-error"
            />
            <FieldError id="password-error">{state.fieldErrors?.password}</FieldError>
          </Label>
        )}

        {state.message && (
          <p
            role={state.status === "error" ? "alert" : "status"}
            className={state.status === "error" ? "text-sm text-danger" : "text-sm text-success"}
          >
            {state.message}
          </p>
        )}

        <Button type="submit" size="lg" disabled={pending}>
          {pending ? "Please wait…" : mode === "password" ? "Sign in" : "Email me a sign-in link"}
        </Button>
        <button
          type="button"
          onClick={() => setMode(mode === "password" ? "magic" : "password")}
          className="-my-1 justify-self-center rounded-md px-2 py-1.5 text-[0.8125rem] font-medium text-muted-foreground underline underline-offset-4 hover:text-foreground"
        >
          {mode === "password" ? "Use a one-time email link instead" : "Use my password instead"}
        </button>
      </form>
    </div>
  );
}
