import { connection } from "next/server";
import { saveSettingsAction } from "../../../actions";
import { AdminForm } from "../../../AdminForm";
import { Card, PageHeader } from "../../../ui";
import { getSettings } from "@/lib/content";
import { ADMIN_NAV, ALWAYS_ON_GROUPS, ALWAYS_ON_PAGES, groupKey, pageKey } from "@/lib/admin/nav";
import { requireAdminRole } from "@/lib/admin/auth";

export default async function FeaturesPage() {
  await requireAdminRole();
  await connection();
  const hidden = (await getSettings()).hiddenMenu ?? [];
  return (
    <>
      <PageHeader
        title="Menu & Features"
        description="Switch off the parts of the admin you don't use, like Email, Txt & Print. Anything unchecked disappears from the sidebar and the admin search."
      />
      <Card title="Sidebar sections and pages">
        <AdminForm action={saveSettingsAction} submitLabel="Save Menu">
          <input type="hidden" name="section" value="menu" />
          <div className="adm-fields">
            {ADMIN_NAV.map((group) => {
              const groupLocked = ALWAYS_ON_GROUPS.includes(group.id);
              return (
                <fieldset key={group.id} className="adm-field is-wide" style={{ border: "1px solid var(--a-border, #e2e5ea)", borderRadius: 8, padding: "12px 16px" }}>
                  <label className="adm-check" htmlFor={`g-${group.id}`}>
                    <input id={`g-${group.id}`} name="show" type="checkbox" value={groupKey(group.id)} defaultChecked={groupLocked || !hidden.includes(groupKey(group.id))} disabled={groupLocked} />
                    <span><strong>{group.label}</strong>{groupLocked && " (always on)"}</span>
                  </label>
                  {groupLocked && <input type="hidden" name="show" value={groupKey(group.id)} />}
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", gap: "6px 16px", margin: "8px 0 0 26px" }}>
                    {group.items
                      .filter((item) => !item.external)
                      .map((item) => {
                        const locked = ALWAYS_ON_PAGES.includes(item.href);
                        return (
                          <label key={item.href} className="adm-check" htmlFor={`i-${item.href}`}>
                            <input id={`i-${item.href}`} name="show" type="checkbox" value={pageKey(item.href)} defaultChecked={locked || !hidden.includes(pageKey(item.href))} disabled={locked} />
                            <span>{item.label}{locked && " (always on)"}</span>
                          </label>
                        );
                      })}
                  </div>
                </fieldset>
              );
            })}
          </div>
          <p className="adm-note">
            Untick a whole section to hide it with everything inside. This only hides menu links, so nothing is deleted. Tick it again any time to bring it back.
          </p>
        </AdminForm>
      </Card>
    </>
  );
}
