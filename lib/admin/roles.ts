// The three kinds of people who can have a login. This file has no server-only code, so the sign-in gate (proxy.ts),
// the admin menu and the Users page all read the same rules.
//
//   admin   - full access to the admin dashboard, including settings, website content and user accounts.
//   manager - runs the facility day to day (customers, rentals, units, payments, messages, tasks, reports),
//             but cannot change settings, prices, website content or user accounts.
//   client  - a customer. Signs in on the public /login page to see their own account. Never sees the admin dashboard.

export const ROLES = ["admin", "manager", "client"] as const;
export type Role = (typeof ROLES)[number];

// Roles that sign in to the admin dashboard (stored in admin_users). Clients are customers, stored in customers.
export const STAFF_ROLES = ["admin", "manager"] as const;
export type StaffRole = (typeof STAFF_ROLES)[number];

export const isRole = (value: unknown): value is Role => typeof value === "string" && (ROLES as readonly string[]).includes(value);
export const isStaffRole = (value: unknown): value is StaffRole => typeof value === "string" && (STAFF_ROLES as readonly string[]).includes(value);

// A missing or unknown role (for example a database that hasn't had the role column added yet) means "admin",
// which is what every existing staff account was before roles existed.
export const staffRoleOf = (value: unknown): StaffRole => (isStaffRole(value) ? value : "admin");

export const ROLE_INFO: Record<Role, { label: string; summary: string; can: string[]; cannot: string[] }> = {
  admin: {
    label: "Admin",
    summary: "Full access to the admin dashboard.",
    can: ["Everything a manager can do", "Settings, fees, taxes and payment processing", "Website pages, blog and image library", "Unit types, prices and rate changes", "Add, change and remove users"],
    cannot: [],
  },
  manager: {
    label: "Manager",
    summary: "Runs the facility day to day.",
    can: ["Customers, rentals, reservations and the waiting list", "Units, the site map and tasks", "Charges, payments, billing and reports", "Website messages, letters and emails"],
    cannot: ["Settings, fees, taxes and payment processing", "Website pages, blog and image library", "Unit types, prices and rate changes", "Adding or changing users"],
  },
  client: {
    label: "Client",
    summary: "A customer with an online account.",
    can: ["Sign in at /login", "See their balance, statements and rentals", "Pay, edit their profile and rent more units"],
    cannot: ["Anything in the admin dashboard"],
  },
};

// Pages a manager must not open. Anything not listed here is open to managers. Admins can open everything.
// "/admin/setup" covers every page under it; matching is by whole path segment, so "/admin/units" is not caught by "/admin/unit_types".
export const MANAGER_BLOCKED = [
  "/admin/setup",
  "/admin/manual_fees",
  "/admin/past_due_rule_batches",
  "/admin/easy_storage_payments",
  "/admin/quickbooks",
  "/admin/tax_rates",
  "/admin/rate_management_settings_changes",
  "/admin/available_promotions",
  "/admin/sparefoot",
  "/admin/unit_types",
  "/admin/unit_form_field_order_forms",
  "/admin/customer_form_field_order_forms",
  "/admin/customer_import_previews",
  "/admin/rental_rate_change_batches",
  "/admin/website_pages",
  "/admin/blog_posts",
  "/admin/widget_images",
  "/admin/additional_services",
  "/admin/notification_templates",
  "/admin/site_notification_settings_changes",
] as const;

// Reduces a URL path to the form the router matches on: decoded, lower-case, no repeated or trailing slashes.
// A path that can't be decoded is treated as blocked for managers rather than guessed at.
function normalizePath(pathname: string): string | null {
  let path = pathname.split("?")[0].split("#")[0];
  try {
    for (let pass = 0; pass < 3 && path.includes("%"); pass += 1) path = decodeURIComponent(path);
  } catch {
    return null;
  }
  path = path.toLowerCase().replace(/\/{2,}/g, "/");
  return path.length > 1 ? path.replace(/\/+$/, "") : path;
}

export function pathAllowed(role: StaffRole, pathname: string) {
  if (role === "admin") return true;
  const path = normalizePath(pathname);
  if (path === null) return false;
  return !MANAGER_BLOCKED.some((blocked) => path === blocked || path.startsWith(`${blocked}/`));
}
