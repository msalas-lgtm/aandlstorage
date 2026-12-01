import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./admin.css";

export const metadata: Metadata = {
  title: { absolute: "Admin | A&L Self Storage" },
  robots: { index: false, follow: false },
};

// Applies the saved (or system) light/dark choice before the page paints, so there is no flash.
const THEME_SCRIPT = `try{var t=localStorage.getItem("adm-theme");if(!t)t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";document.documentElement.setAttribute("data-admin-theme",t)}catch(e){}`;

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      {children}
    </>
  );
}
