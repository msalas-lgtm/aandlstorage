"use client";

import Link from "next/link";
import { useActionState } from "react";
import { keepValues } from "@/lib/keep-form-values";
import { saveProfileAction, type ProfileState } from "./actions";

const INITIAL: ProfileState = { status: "idle", message: "" };

export function ProfileForm({
  username,
  email,
  phone,
  cellPhone,
  address,
  city,
  region,
  zip,
  textingConsent,
}: {
  username: string;
  email: string;
  phone: string;
  cellPhone: string;
  address: string;
  city: string;
  region: string;
  zip: string;
  textingConsent: boolean;
}) {
  const [state, action, pending] = useActionState(saveProfileAction, INITIAL);
  return (
    <form action={action} onSubmit={keepValues(action)}>
      <div className="pcard-body contact-form">
        <h3 className="pform-title">Account &amp; Access</h3>
        <div className="field">
          <label htmlFor="username">Username*</label>
          <input id="username" name="username" type="text" defaultValue={username} autoCapitalize="none" required />
        </div>
        <div className="field">
          <label htmlFor="email">Email*</label>
          <input id="email" name="email" type="email" defaultValue={email} required />
        </div>
        <p>
          <Link href="/edit_profile/password">Request Password Change</Link>
        </p>
        <h3 className="pform-title">Contact Info</h3>
        <div className="pform-row">
          <div className="field">
            <label htmlFor="phone">Phone</label>
            <input id="phone" name="phone" type="tel" inputMode="tel" autoComplete="tel" maxLength={30} defaultValue={phone} />
          </div>
          <div className="field">
            <label htmlFor="cellPhone">Cell Phone</label>
            <input id="cellPhone" name="cellPhone" type="tel" inputMode="tel" autoComplete="tel-national" maxLength={30} defaultValue={cellPhone} />
          </div>
        </div>
        <div className="field">
          <label htmlFor="address">Address</label>
          <input id="address" name="address" type="text" autoComplete="street-address" maxLength={120} defaultValue={address} />
        </div>
        <div className="pform-row pform-row-3">
          <div className="field">
            <label htmlFor="city">City</label>
            <input id="city" name="city" type="text" autoComplete="address-level2" maxLength={60} defaultValue={city} />
          </div>
          <div className="field">
            <label htmlFor="state">State</label>
            <input id="state" name="state" type="text" autoComplete="address-level1" maxLength={30} defaultValue={region} />
          </div>
          <div className="field">
            <label htmlFor="zip">Zip</label>
            <input id="zip" name="zip" type="text" inputMode="text" autoComplete="postal-code" maxLength={10} defaultValue={zip} />
          </div>
        </div>
        <label className="check-row" htmlFor="textingConsent">
          <input id="textingConsent" name="textingConsent" type="checkbox" defaultChecked={textingConsent} />
          <span>I agree to receive text message communications from this facility.</span>
        </label>
        {state.message && (
          <p className={`form-note ${state.status === "ok" ? "ok" : "error"}`} role="status">
            {state.message}
          </p>
        )}
      </div>
      <div className="pcard-foot pcard-foot-left">
        <button className="button primary" type="submit" disabled={pending}>
          {pending ? "Saving..." : "Save"}
        </button>
        <Link className="plink" href="/dashboard">
          Cancel
        </Link>
      </div>
      <p className="pcard-note">* Required fields are marked with an asterisk.</p>
    </form>
  );
}
