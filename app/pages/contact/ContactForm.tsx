"use client";

import { useActionState } from "react";
import { Icon } from "@/app/components/Icon";
import { Honeypot } from "@/app/components/Honeypot";
import { keepValues } from "@/lib/keep-form-values";
import { sendContactMessage, type ContactState } from "./actions";

const INITIAL: ContactState = { status: "idle", message: "" };

export function ContactForm() {
  const [state, action, pending] = useActionState(sendContactMessage, INITIAL);

  return (
    <form className="contact-form cx-form" action={action} onSubmit={keepValues(action)}>
      <div className="cx-form-head">
        <h2>Send us a message</h2>
        <p>Tell us how we can help and we&apos;ll get back to you.</p>
      </div>
      {/* Spam trap: real visitors never see or fill this field. */}
      <Honeypot />
      <div className="cx-row">
        <div className="field">
          <label htmlFor="name">Name</label>
          <input
            id="name"
            name="name"
            type="text"
            placeholder="Enter your name"
            required
            autoComplete="name"
          />
        </div>
        <div className="field">
          <label htmlFor="email">Email</label>
          <input
            id="email"
            name="email"
            type="email"
            placeholder="Enter your email address"
            required
            autoComplete="email"
          />
        </div>
      </div>
      <div className="field">
        <label htmlFor="phone">Phone</label>
        <input
          id="phone"
          name="phone"
          type="tel"
          inputMode="tel"
          placeholder="Phone Number (optional)"
          autoComplete="tel"
        />
      </div>
      <div className="field">
        <label htmlFor="message">Message</label>
        <textarea
          id="message"
          name="message"
          rows={6}
          placeholder="How can we help you?"
          required
        />
      </div>
      <button className="button primary cx-submit" type="submit" disabled={pending}>
        {pending ? "Sending..." : "Send Message"}
        {!pending && <Icon name="arrow" />}
      </button>
      {state.status !== "idle" && state.message && (
        <p
          className={state.status === "success" ? "form-note ok cx-note" : "form-note error cx-note"}
          role="status"
        >
          {state.message}
        </p>
      )}
    </form>
  );
}
