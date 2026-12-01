"use client";

import { useActionState } from "react";
import { ConfirmForm } from "../../AdminForm";
import { resetAdminPasswordAction, type ActionState } from "../../actions";

const INITIAL: ActionState = { status: "idle", message: "" };

// "Reset password" button that shows the new generated password right under it (once).
export function ResetPassword({ id, email }: { id: number; email: string }) {
  const [state, action, pending] = useActionState(resetAdminPasswordAction, INITIAL);
  return (
    <ConfirmForm
      action={action}
      style={{ display: "inline-block", textAlign: "left" }}
      title="Reset this password?"
      message={`${email} will get a new generated password and their current password will stop working straight away.`}
      confirmLabel="Reset password"
      danger
    >
      <input type="hidden" name="id" value={id} />
      <button className="adm-btn is-small" type="submit" disabled={pending}>
        {pending ? "Resetting..." : "Reset password"}
      </button>
      {state.status !== "idle" && (
        <div className={`adm-note ${state.status === "ok" ? "is-ok" : "is-err"}`} style={{ marginTop: 8, userSelect: "all" }}>
          <div>{state.message}</div>
        </div>
      )}
    </ConfirmForm>
  );
}
