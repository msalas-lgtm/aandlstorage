import { connection } from "next/server";
import { changeOwnPasswordAction, deleteAdminUserAction, setAdminUserDisabledAction, setUserRoleAction } from "../../actions";
import { AdminForm, ConfirmButton } from "../../AdminForm";
import { Badge, Card, DataTable, LinkButton, Notice, PageHeader } from "../../ui";
import { currentAdmin } from "@/lib/admin/auth";
import { ROLE_INFO, ROLES, STAFF_ROLES, staffRoleOf } from "@/lib/admin/roles";
import { db, unwrap } from "@/lib/db";
import { AddUserForm } from "./AddUserForm";
import { ResetPassword } from "./UserControls";

type AdminUser = { id: number; email: string; name: string; role?: string; disabled: boolean; created_at: string; last_login_at: string | null };

const when = (value: string | null) =>
  value ? new Date(value).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short", timeZone: "America/New_York" }) : "Never";

export default async function UsersPage() {
  await connection();
  const [me, users, clients] = await Promise.all([
    currentAdmin(),
    db().from("admin_users").select("*").order("created_at").then((result) => unwrap(result, "admin users") as AdminUser[]),
    db().from("customers").select("id", { count: "exact", head: true }).eq("login_disabled", false).neq("username", "").then((result) => result.count ?? 0),
  ]);
  const canManage = me?.role === "admin";
  // A database that hasn't had the role column added yet returns no "role" field. Everyone counts as an admin until it does.
  const rolesReady = users.length === 0 || "role" in users[0];

  return (
    <>
      <PageHeader
        title="Users & Roles"
        description={canManage ? "Everyone who can sign in, and what each person is allowed to do. There are three roles: Admin, Manager and Client." : "Your account. Only admins can add or change other users."}
        actions={me && <Badge tone={me.role === "admin" ? "red" : "blue"}>You are {me.role === "admin" ? "an Admin" : "a Manager"}</Badge>}
      />

      {canManage && !rolesReady && (
        <Notice>
          Roles need a one-time database update. Run <strong>supabase/schema-phase8.sql</strong> in the Supabase SQL editor. Until then everyone
          counts as an admin and Manager accounts can&apos;t be created. (A self-hosted SQLite database updates itself.)
        </Notice>
      )}

      {canManage && (
        <Card title="Add a user" subtitle="A password is generated and shown once. Send it to them securely and ask them to keep it private.">
          <AddUserForm />
        </Card>
      )}

      <DataTable
        columns={canManage ? ["Name", "Email", "Role", "Created", "Last sign-in", "Status", "Actions"] : ["Name", "Email", "Role", "Created", "Last sign-in", "Status"]}
        empty="No staff accounts yet. Add one above."
        rows={users.map((user) => {
          const role = staffRoleOf(user.role);
          const isMe = me?.id === user.id;
          return [
            <strong key="n">{user.name || "—"}{isMe && <> <Badge tone="blue">You</Badge></>}</strong>,
            user.email,
            canManage && rolesReady && !isMe ? (
              <form key="r" action={setUserRoleAction} className="adm-rolechange">
                <input type="hidden" name="id" value={user.id} />
                <select name="role" className="adm-select" defaultValue={role} aria-label={`Role for ${user.email}`}>
                  {STAFF_ROLES.map((value) => <option key={value} value={value}>{ROLE_INFO[value].label}</option>)}
                </select>
                <button className="adm-btn is-small" type="submit">Save</button>
              </form>
            ) : (
              <Badge key="r" tone={role === "admin" ? "red" : "blue"}>{ROLE_INFO[role].label}</Badge>
            ),
            when(user.created_at),
            when(user.last_login_at),
            user.disabled ? <Badge key="s" tone="gray">Disabled</Badge> : <Badge key="s" tone="green">Active</Badge>,
            ...(canManage ? [<span key="a" style={{ display: "inline-flex", gap: 6, flexWrap: "wrap", justifyContent: "flex-end", alignItems: "flex-start" }}>
              <ResetPassword id={user.id} email={user.email} />
              <form action={setAdminUserDisabledAction} style={{ display: "inline" }}>
                <input type="hidden" name="id" value={user.id} />
                <input type="hidden" name="disabled" value={user.disabled ? "no" : "yes"} />
                <button className="adm-btn is-small" type="submit" disabled={isMe}>{user.disabled ? "Enable" : "Disable"}</button>
              </form>
              {!isMe && <ConfirmButton action={deleteAdminUserAction} fields={{ id: String(user.id) }} message={`Delete the account for ${user.email}?`} />}
            </span>] : []),
          ];
        })}
        footer={`${users.length} staff ${users.length === 1 ? "account" : "accounts"} (admins and managers). The owner login from the server settings always has full access and isn't listed.`}
      />

      <Card title="Clients" subtitle="Customers who sign in on the public /login page to see their own account.">
        <div className="adm-clients">
          <div>
            <strong>{clients}</strong>
            <span>{clients === 1 ? "client has" : "clients have"} online access</span>
          </div>
          <LinkButton href="/admin/customers" icon="users">Manage customers</LinkButton>
        </div>
      </Card>
      <Card title="What each role can do" subtitle="Managers are blocked from the pages and actions marked below, even if they type the address in.">
        <div className="adm-role-grid">
          {ROLES.map((role) => (
            <div className="adm-role-info" key={role}>
              <h3>{ROLE_INFO[role].label}</h3>
              <p>{ROLE_INFO[role].summary}</p>
              <ul className="is-can">{ROLE_INFO[role].can.map((line) => <li key={line}>{line}</li>)}</ul>
              {ROLE_INFO[role].cannot.length > 0 && <ul className="is-cannot">{ROLE_INFO[role].cannot.map((line) => <li key={line}>{line}</li>)}</ul>}
            </div>
          ))}
        </div>
      </Card>

      <Card title="Change your password" subtitle="Choose your own password. You'll need your current one.">
        <AdminForm action={changeOwnPasswordAction} submitLabel="Change password" resetOnSuccess>
          <div className="adm-fields">
            <div className="adm-field">
              <label htmlFor="p-current">Current password</label>
              <input id="p-current" name="current" type="password" className="adm-input" required autoComplete="current-password" />
            </div>
            <div className="adm-field">
              <label htmlFor="p-next">New password (8+ characters)</label>
              <input id="p-next" name="next" type="password" className="adm-input" required minLength={8} autoComplete="new-password" />
            </div>
            <div className="adm-field">
              <label htmlFor="p-confirm">Confirm new password</label>
              <input id="p-confirm" name="confirm" type="password" className="adm-input" required minLength={8} autoComplete="new-password" />
            </div>
          </div>
        </AdminForm>
      </Card>

    </>
  );
}
