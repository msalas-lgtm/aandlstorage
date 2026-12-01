"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { Icon } from "@/app/components/Icon";
import { keepValues } from "@/lib/keep-form-values";
import { loginTenantAction, type LoginState } from "./actions";

const INITIAL: LoginState = { status: "idle", message: "" };

function Eye({ off }: { off: boolean }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {off ? (
        <>
          <path d="M3 3l18 18" />
          <path d="M10.6 6.2A9.8 9.8 0 0 1 12 6c5 0 8.5 4.2 9.5 6-.4.8-1.3 2-2.6 3.2M6.5 7.6C4.3 9 3 11 2.5 12c1 1.8 4.5 6 9.5 6 1.5 0 2.8-.4 4-1" />
          <path d="M9.9 10a3 3 0 0 0 4.1 4.1" />
        </>
      ) : (
        <>
          <path d="M2.5 12C3.5 10.2 7 6 12 6s8.5 4.2 9.5 6c-1 1.8-4.5 6-9.5 6s-8.5-4.2-9.5-6Z" />
          <circle cx="12" cy="12" r="3" />
        </>
      )}
    </svg>
  );
}

export function LoginForm({ rentLabel }: { rentLabel: string }) {
  const [state, action, pending] = useActionState(loginTenantAction, INITIAL);
  const [show, setShow] = useState(false);
  return (
    <form className="lg-form" action={action} onSubmit={keepValues(action)}>
      <div className="lg-field">
        <label htmlFor="username">Username</label>
        <div className="lg-input">
          <span className="lg-ico"><Icon name="person" /></span>
          <input id="username" name="username" type="text" autoComplete="username" autoCapitalize="none" spellCheck={false} required autoFocus />
        </div>
      </div>
      <div className="lg-field">
        <label htmlFor="password">Password</label>
        <div className="lg-input">
          <span className="lg-ico"><Icon name="shield" /></span>
          <input id="password" name="password" type={show ? "text" : "password"} autoComplete="current-password" required />
          <button type="button" className="lg-eye" onClick={() => setShow((value) => !value)} aria-pressed={show} aria-label={show ? "Hide password" : "Show password"}>
            <Eye off={show} />
          </button>
        </div>
      </div>
      <button className="button primary lg-submit" type="submit" disabled={pending}>
        {pending ? "Logging in..." : "Log in"}
        {!pending && <Icon name="arrow" />}
      </button>
      {state.status === "error" && (
        <p className="lg-error" role="alert">
          {state.message}
        </p>
      )}
      <div className="lg-links">
        <Link href="/username_recoveries/new">Forgot your username?</Link>
        <Link href="/pages/rent">{rentLabel}</Link>
      </div>
    </form>
  );
}
