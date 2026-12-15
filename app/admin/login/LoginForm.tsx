"use client";

import { useSearchParams } from "next/navigation";
import { useActionState } from "react";
import { keepValues } from "@/lib/keep-form-values";
import { loginAction, type ActionState } from "../actions";
import { AdminIcon } from "../AdminIcon";

const INITIAL: ActionState = { status: "idle", message: "" };

const GOOGLE_ERRORS: Record<string, string> = {
  google_denied: "That Google account isn't allowed to sign in as an admin.",
  google_cancelled: "Google sign-in was cancelled.",
  google_failed: "Google sign-in didn't work. Please try again.",
  google_off: "Google sign-in isn't set up yet.",
};

export function LoginForm({ googleEnabled = false }: { googleEnabled?: boolean }) {
  const params = useSearchParams();
  const next = params.get("next") ?? "";
  const googleError = GOOGLE_ERRORS[params.get("error") ?? ""];
  const [state, action, pending] = useActionState(loginAction, INITIAL);
  return (
    <form className="adm-form" action={action} onSubmit={keepValues(action)}>
      <input type="hidden" name="next" value={next} />
      <div className="adm-field">
        <label htmlFor="email">Email</label>
        <input id="email" name="email" type="text" className="adm-input" autoComplete="username" autoCapitalize="none" required autoFocus />
      </div>
      <div className="adm-field">
        <label htmlFor="password">Password</label>
        <input
          id="password"
          name="password"
          type="password"
          className="adm-input"
          autoComplete="current-password"
          required
        />
      </div>
      <button className="adm-btn is-primary" type="submit" disabled={pending}>
        {pending ? "Signing in..." : "Sign in"}
      </button>
      {googleEnabled && (
        <a className="adm-btn" href={`/api/admin/google/start${next ? `?next=${encodeURIComponent(next)}` : ""}`}>
          Sign in with Google
        </a>
      )}
      {googleError && state.status !== "error" && (
        <div className="adm-note is-err" role="alert">
          <AdminIcon name="info" size={18} />
          <div>{googleError}</div>
        </div>
      )}
      {state.status === "error" && (
        <div className="adm-note is-err" role="alert">
          <AdminIcon name="info" size={18} />
          <div>{state.message}</div>
        </div>
      )}
    </form>
  );
}
