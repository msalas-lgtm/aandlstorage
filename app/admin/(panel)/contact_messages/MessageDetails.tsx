"use client";

import { useId, useRef } from "react";
import { setMessageStatusAction } from "../../actions";
import { AdminIcon } from "../../AdminIcon";

export type MessageView = {
  id: number;
  name: string;
  email: string;
  phone: string;
  message: string;
  status: "new" | "read" | "archived";
  received: string;
};

// Only a plain address becomes a mailto link. Anything with "?", "&" or "#" could smuggle in extra recipients or text.
const SAFE_EMAIL = /^[^\s@?&#,;<>"']+@[^\s@?&#,;<>"']+\.[^\s@?&#,;<>"']+$/;

const STATUS = { new: ["red", "New"], read: ["blue", "Read"], archived: ["gray", "Archived"] } as const;

// "View" button that opens a popup with everything the visitor submitted, plus quick actions.
export function MessageDetails({ message }: { message: MessageView }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [tone, label] = STATUS[message.status];
  const tel = message.phone.replace(/[^\d+]/g, "");
  const safeEmail = SAFE_EMAIL.test(message.email);
  const subject = encodeURIComponent("Re: your message to A&L Self Storage");
  const close = () => dialog.current?.close();

  const StatusForm = ({ status, text }: { status: string; text: string }) => (
    <form action={setMessageStatusAction} onSubmit={close}>
      <input type="hidden" name="id" value={message.id} />
      <input type="hidden" name="status" value={status} />
      <button className="adm-btn" type="submit">{text}</button>
    </form>
  );

  return (
    <>
      <button type="button" className="adm-btn is-small" onClick={() => dialog.current?.showModal()}>
        <AdminIcon name="mail" size={14} />
        View
      </button>
      <dialog
        ref={dialog}
        className="adm-dialog adm-msg"
        aria-labelledby={titleId}
        onClick={(event) => {
          if (event.target === dialog.current) close();
        }}
      >
        <div className="adm-msg-head">
          <span className="adm-msg-avatar" aria-hidden="true">{message.name.trim().charAt(0).toUpperCase() || "?"}</span>
          <div>
            <h3 id={titleId}>{message.name}</h3>
            <span className={`adm-badge ${tone}`}>{label}</span>
          </div>
          <button type="button" className="adm-msg-x" onClick={close} aria-label="Close">×</button>
        </div>
        <dl className="adm-msg-meta">
          <div>
            <dt>Email</dt>
            <dd>{safeEmail ? <a href={`mailto:${message.email}`}>{message.email}</a> : message.email}</dd>
          </div>
          <div>
            <dt>Phone</dt>
            <dd>{message.phone ? (tel.length >= 7 ? <a href={`tel:${tel}`}>{message.phone}</a> : message.phone) : <span className="adm-sub-faint">Not given</span>}</dd>
          </div>
          <div>
            <dt>Received</dt>
            <dd>{message.received}</dd>
          </div>
        </dl>
        <div className="adm-msg-label">Message</div>
        <div className="adm-msg-body">{message.message}</div>
        <div className="adm-msg-actions">
          {safeEmail && (
            <a className="adm-btn is-primary" href={`mailto:${message.email}?subject=${subject}`}>
              <AdminIcon name="mail" size={15} />
              Reply by email
            </a>
          )}
          {message.status !== "read" && <StatusForm status="read" text="Mark as read" />}
          {message.status !== "archived" ? <StatusForm status="archived" text="Archive" /> : <StatusForm status="new" text="Restore" />}
          <button type="button" className="adm-btn" onClick={close}>Close</button>
        </div>
      </dialog>
    </>
  );
}
