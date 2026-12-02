import "server-only";
import nodemailer from "nodemailer";
import { getSettings } from "@/lib/content";
import { sendSms } from "@/lib/sms";

// Office notification email through Gmail (an app password, not the normal Gmail password).
// Everything important is saved in Supabase first, so a failed or unconfigured email never loses a request.
// Notices go to the office only (CONTACT_TO_EMAIL or the notifications email in Setup), never to customers.
export function emailConfigured() {
  return Boolean(process.env.GMAIL_USER && process.env.GMAIL_APP_PASSWORD);
}

export async function sendEmail(options: { to?: string; subject: string; text: string; replyTo?: string }) {
  const user = process.env.GMAIL_USER;
  const pass = process.env.GMAIL_APP_PASSWORD?.replace(/\s+/g, "");
  const settings = await getSettings();
  // An office notice (no recipient given) is also texted to the office phone, as a short one-line alert.
  if (!options.to) {
    await sendSms(settings.notificationsPhone || process.env.OFFICE_ALERT_PHONE, `A&L Storage: ${options.subject.replace(/\s+/g, " ").trim()}`);
  }
  if (!user || !pass) return false;
  try {
    const transport = nodemailer.createTransport({ service: "gmail", auth: { user, pass } });
    await transport.sendMail({
      from: `A&L Self Storage <${user}>`,
      to: options.to || process.env.CONTACT_TO_EMAIL || settings.notificationsEmail,
      replyTo: options.replyTo,
      subject: options.subject.replace(/\s+/g, " ").trim(),
      text: options.text,
    });
    return true;
  } catch (error) {
    console.error("Gmail notification failed:", error instanceof Error ? error.message : error);
    return false;
  }
}
