"use client";

import Link from "next/link";
import { useActionState } from "react";
import { StripeCheckoutDialog } from "@/app/components/StripeCheckoutDialog";
import { keepValues } from "@/lib/keep-form-values";
import { proceedToPaymentAction, type PayState } from "./actions";

const INITIAL: PayState = { status: "idle", message: "" };

export function PayForm({ amountDue }: { amountDue: string }) {
  const [state, action, pending] = useActionState(proceedToPaymentAction, INITIAL);
  return (
    <>
      <form action={action} onSubmit={keepValues(action)}>
        <div className="pcard-body">
          <div className="field">
            <label htmlFor="amount">Amount due</label>
            {/* Filled in for the customer and locked. The server works out the amount itself, so this is only a display. */}
            <div className="money-input is-locked">
              <span aria-hidden="true">$</span>
              <input id="amount" type="text" value={amountDue} readOnly aria-readonly="true" tabIndex={-1} />
            </div>
            <small className="amount-note">The full amount due, after any credit. It is filled in for you and can&apos;t be changed.</small>
          </div>
          {state.message && (
            <p className={`form-note ${state.status === "error" ? "error" : "ok"}`} role="status">
              {state.message}
            </p>
          )}
        </div>
        <div className="pcard-foot pcard-foot-split">
          <button className="button primary" type="submit" disabled={pending || Number(amountDue) <= 0}>
            {pending ? "One moment..." : "Proceed to Payment"}
          </button>
          <Link className="button navy" href="/statement/download" prefetch={false}>
            Download
          </Link>
        </div>
      </form>
      {state.status === "checkout" && state.clientSecret && state.publishableKey && (
        <StripeCheckoutDialog
          key={state.clientSecret}
          clientSecret={state.clientSecret}
          publishableKey={state.publishableKey}
          title="Secure payment"
          doneTitle="Thank you!"
          doneText="Your payment went through. Press Done to go to your dashboard."
          redirectTo="/dashboard"
          redirectOnlyIfPaid
        />
      )}
    </>
  );
}
