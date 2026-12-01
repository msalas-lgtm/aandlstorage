"use client";

import { useActionState, useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { keepValues } from "@/lib/keep-form-values";
import type { ActionState } from "./actions";
import { AdminIcon } from "./AdminIcon";

const INITIAL: ActionState = { status: "idle", message: "" };

// <form> that runs a server action and shows its result (saved / error) under the buttons.
export function AdminForm({
  action,
  children,
  submitLabel = "Save changes",
  extra,
  encType,
  resetOnSuccess,
  onReset,
}: {
  action: (state: ActionState, data: FormData) => Promise<ActionState>;
  children: ReactNode;
  submitLabel?: string;
  extra?: ReactNode;
  encType?: "multipart/form-data";
  resetOnSuccess?: boolean;
  onReset?: () => void;
}) {
  const [state, formAction, pending] = useActionState(action, INITIAL);
  const formRef = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (resetOnSuccess && state.status === "ok") formRef.current?.reset();
  }, [resetOnSuccess, state]);
  return (
    <form ref={formRef} className="adm-form" action={formAction} onSubmit={keepValues(formAction)} onReset={onReset} encType={encType}>
      {children}
      <div className="adm-formbar">
        <button className="adm-btn is-primary" type="submit" disabled={pending}>
          {pending ? "Saving..." : submitLabel}
        </button>
        {extra}
      </div>
      {state.status !== "idle" && state.message && (
        <div className={`adm-note ${state.status === "ok" ? "is-ok" : "is-err"}`} role="status">
          <AdminIcon name={state.status === "ok" ? "check" : "info"} size={18} />
          <div>{state.message}</div>
        </div>
      )}
    </form>
  );
}

// <form> that asks in a styled dialog before running its action (instead of the browser's plain popup).
export function ConfirmForm({
  action,
  children,
  title = "Are you sure?",
  message,
  confirmLabel = "Confirm",
  danger = false,
  style,
}: {
  action: (data: FormData) => void | Promise<void>;
  children: ReactNode;
  title?: string;
  message: string;
  confirmLabel?: string;
  danger?: boolean;
  style?: CSSProperties;
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const confirmed = useRef(false);
  const titleId = useId();
  return (
    <form
      ref={formRef}
      action={action}
      style={style}
      onSubmit={(event) => {
        if (confirmed.current) {
          confirmed.current = false;
          return;
        }
        event.preventDefault();
        dialogRef.current?.showModal();
      }}
    >
      {children}
      <dialog
        ref={dialogRef}
        className="adm-dialog"
        aria-labelledby={titleId}
        onClick={(event) => {
          if (event.target === dialogRef.current) dialogRef.current?.close();
        }}
      >
        <div className={`adm-dialog-icon${danger ? " is-danger" : ""}`}>
          <AdminIcon name={danger ? "trash" : "info"} size={22} />
        </div>
        <h3 id={titleId}>{title}</h3>
        <p>{message}</p>
        <div className="adm-dialog-actions">
          <button type="button" className="adm-btn" onClick={() => dialogRef.current?.close()}>
            Cancel
          </button>
          <button
            type="button"
            className={`adm-btn ${danger ? "is-danger-solid" : "is-primary"}`}
            onClick={() => {
              confirmed.current = true;
              dialogRef.current?.close();
              formRef.current?.requestSubmit();
            }}
          >
            {confirmLabel}
          </button>
        </div>
      </dialog>
    </form>
  );
}

// Delete button that asks first. Pass the server action that performs the delete.
export function ConfirmButton({
  action,
  fields,
  label = "Delete",
  message,
  title,
  small = true,
}: {
  action: (data: FormData) => void | Promise<void>;
  fields: Record<string, string>;
  label?: string;
  message: string;
  title?: string;
  small?: boolean;
}) {
  return (
    <ConfirmForm action={action} style={{ display: "inline" }} title={title ?? `${label}?`} message={message} confirmLabel={label} danger>
      {Object.entries(fields).map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}
      <button className={`adm-btn is-danger${small ? " is-small" : ""}`} type="submit">
        <AdminIcon name="trash" size={14} />
        {label}
      </button>
    </ConfirmForm>
  );
}

// Body editor with a live preview next to the HTML.
export function PostBodyEditor({ initial }: { initial: string }) {
  const [html, setHtml] = useState(initial);
  return (
    <div className="adm-grid cols-2">
      <div className="adm-field">
        <label htmlFor="f-html">Body (HTML)</label>
        <textarea
          id="f-html"
          name="html"
          className="adm-textarea is-code"
          value={html}
          onChange={(event) => setHtml(event.target.value)}
          spellCheck={false}
          required
        />
        <small>Use headings, paragraphs, lists and images. The public page keeps the live site&apos;s styling.</small>
      </div>
      <div className="adm-field">
        <span className="adm-label">Preview</span>
        <iframe className="adm-preview" title="Preview" sandbox="" srcDoc={`<base target="_blank"><style>body{font:15px/1.6 system-ui,sans-serif;margin:12px}img{max-width:100%;height:auto}</style>${html}`} style={{ width: "100%", minHeight: 320, border: 0 }} />
      </div>
    </div>
  );
}
