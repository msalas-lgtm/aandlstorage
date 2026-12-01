"use client";

import { useState } from "react";
import { ROLE_INFO, ROLES, type Role } from "@/lib/admin/roles";
import { createUserAction } from "../../actions";
import { AdminForm } from "../../AdminForm";

// "Add a user": pick one of the three roles, then fill in who they are. Clients also need a username for /login.
export function AddUserForm() {
  const [role, setRole] = useState<Role>("manager");
  return (
    <AdminForm action={createUserAction} submitLabel="Create account and generate password" resetOnSuccess onReset={() => setRole("manager")}>
      <fieldset className="adm-roles">
        <legend className="adm-label">Role</legend>
        <div className="adm-role-cards">
          {ROLES.map((value) => (
            <label key={value} className={`adm-role-card${role === value ? " is-on" : ""}`}>
              <input type="radio" name="role" value={value} checked={role === value} onChange={() => setRole(value)} />
              <strong>{ROLE_INFO[value].label}</strong>
              <span>{ROLE_INFO[value].summary}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <div className="adm-fields">
        <div className="adm-field">
          <label htmlFor="u-name">{role === "client" ? "Full name" : "Name"}</label>
          <input id="u-name" name="name" className="adm-input" autoComplete="off" maxLength={120} required={role === "client"} />
        </div>
        <div className="adm-field">
          <label htmlFor="u-email">Email</label>
          <input id="u-email" name="email" type="email" className="adm-input" required autoComplete="off" maxLength={254} />
        </div>
        {role === "client" && (
          <div className="adm-field is-wide">
            <label htmlFor="u-username">Username</label>
            <input id="u-username" name="username" className="adm-input" required autoComplete="off" autoCapitalize="none" maxLength={40} />
            <small>3 to 40 letters, numbers, dots, dashes or underscores. The client uses it to sign in at /login.</small>
          </div>
        )}
      </div>
      <p className="adm-hint">
        {role === "client"
          ? "This creates a customer account with online access. Add their phone, address and rentals later under Customers."
          : "They sign in at /admin/login with their email and the generated password."}
      </p>
    </AdminForm>
  );
}
