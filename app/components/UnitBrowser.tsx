"use client";

import { useState, type ReactNode } from "react";

// Wraps the unit cards with a small filter: every size, or only the sizes that can be rented right now.
// The filter is pure CSS on the wrapper (data-show), so the cards themselves stay server-rendered.
export function UnitBrowser({ total, available, children }: { total: number; available: number; children: ReactNode }) {
  const [show, setShow] = useState<"all" | "available">("all");
  const filterable = available > 0 && available < total;
  return (
    <div className="unit-browser" data-show={filterable ? show : "all"} id="sizes">
      {filterable && (
        <div className="unit-toolbar" role="group" aria-label="Filter unit sizes">
          <button type="button" aria-pressed={show === "all"} onClick={() => setShow("all")}>
            All sizes <span>{total}</span>
          </button>
          <button type="button" aria-pressed={show === "available"} onClick={() => setShow("available")}>
            Available now <span>{available}</span>
          </button>
        </div>
      )}
      <div className="unit-grid">{children}</div>
    </div>
  );
}
