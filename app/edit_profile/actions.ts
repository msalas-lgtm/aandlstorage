"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { clearLoginMisses, loginLocked, recordLoginMiss } from "@/lib/rate-limit";
import { passwordProblem, hashPassword, verifyPassword } from "@/lib/tenant/password";
import { requireTenant, startTenantSession } from "@/lib/tenant/session";

export type ProfileState = { status: "idle" | "ok" | "error"; message: string };

const USERNAME = /^[a-z0-9][a-z0-9._-]{2,39}$/;
// Phone numbers: digits with the usual spacing characters, 7 to 15 digits (blank is allowed).
const PHONE_CHARS = /^[\d\s()+.-]+$/;
const ZIP = /^[A-Za-z0-9][A-Za-z0-9 -]{2,9}$/;

function phoneProblem(value: string, label: string) {
  if (!value) return null;
  const digits = value.replace(/\D/g, "").length;
  if (value.length > 30 || !PHONE_CHARS.test(value) || digits < 7 || digits > 15) return `Please enter a valid ${label} number.`;
  return null;
}

function clean(data: FormData, name: string) {
  return String(data.get(name) ?? "").replace(/\s+/g, " ").trim();
}

export async function saveProfileAction(_prev: ProfileState, data: FormData): Promise<ProfileState> {
  const tenant = await requireTenant();
  const username = String(data.get("username") ?? "").trim().toLowerCase();
  const email = String(data.get("email") ?? "").trim();

  if (!USERNAME.test(username)) {
    return { status: "error", message: "Your username needs 3 to 40 letters, numbers, dots, dashes or underscores." };
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { status: "error", message: "Please include a valid email." };

  const phone = clean(data, "phone");
  const cellPhone = clean(data, "cellPhone");
  const address = clean(data, "address");
  const city = clean(data, "city");
  const state = clean(data, "state");
  const zip = clean(data, "zip");
  const problem = phoneProblem(phone, "phone") ?? phoneProblem(cellPhone, "cell phone");
  if (problem) return { status: "error", message: problem };
  if (address.length > 120) return { status: "error", message: "Your address is too long." };
  if (city.length > 60) return { status: "error", message: "Your city is too long." };
  if (state.length > 30) return { status: "error", message: "Your state is too long." };
  if (zip && !ZIP.test(zip)) return { status: "error", message: "Please enter a valid zip code." };

  const { error } = await db()
    .from("customers")
    .update({
      username,
      email,
      phone,
      cell_phone: cellPhone,
      address,
      city,
      state,
      zip,
      texting_consent: data.get("textingConsent") === "on",
      updated_at: new Date().toISOString(),
    })
    .eq("id", tenant.id);
  if (error) {
    return { status: "error", message: error.code === "23505" ? "That username is already taken." : "Sorry, we couldn't save your profile." };
  }
  revalidatePath("/dashboard");
  revalidatePath("/edit_profile");
  return { status: "ok", message: "Your profile was saved." };
}

export async function changePasswordAction(_prev: ProfileState, data: FormData): Promise<ProfileState> {
  const tenant = await requireTenant();
  const current = String(data.get("current") ?? "");
  const next = String(data.get("next") ?? "");
  const confirm = String(data.get("confirm") ?? "");

  const lockKey = `password|tenant|${tenant.id}`;
  if (await loginLocked(lockKey, 5)) {
    return { status: "error", message: "Too many attempts. Please wait 15 minutes and try again, or call the office." };
  }
  const { data: customer } = await db().from("customers").select("password_hash").eq("id", tenant.id).maybeSingle();
  if (!verifyPassword(current, customer?.password_hash)) {
    await recordLoginMiss(lockKey);
    return { status: "error", message: "Your current password isn't right." };
  }
  await clearLoginMisses(lockKey);
  const problem = passwordProblem(next);
  if (problem) return { status: "error", message: problem };
  if (next !== confirm) return { status: "error", message: "The new passwords don't match." };

  const { error } = await db()
    .from("customers")
    .update({ password_hash: hashPassword(next), updated_at: new Date().toISOString() })
    .eq("id", tenant.id);
  if (error) return { status: "error", message: "Sorry, we couldn't change your password." };
  // Every older session ended with the old password; keep this one signed in.
  await startTenantSession(tenant.id);
  return { status: "ok", message: "Your password was changed." };
}
