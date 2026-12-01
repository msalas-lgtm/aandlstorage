"use client";

import { useId } from "react";
import { HONEYPOT_FIELD } from "@/lib/honeypot";

// The hidden spam-trap field. Put it inside any public form and check honeypotTripped() in the form's server action.
// It is hidden by CSS and also made inert, so people never see it, can't tab to it, and screen readers skip it.
// The extra data- attributes stop password managers from "helpfully" filling it in.
export function Honeypot() {
  const id = useId();
  return (
    <div className="hp-field" inert aria-hidden="true">
      <label htmlFor={id}>Website (leave this empty)</label>
      <input
        id={id}
        name={HONEYPOT_FIELD}
        type="text"
        tabIndex={-1}
        autoComplete="off"
        data-lpignore="true"
        data-1p-ignore="true"
        data-form-type="other"
      />
    </div>
  );
}
