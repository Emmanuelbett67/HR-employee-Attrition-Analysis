"use client";

import React from "react";

const SECTIONS = [
  { id: "summary", label: "Summary" },
  { id: "who", label: "Who leaves" },
  { id: "why", label: "Why they leave" },
  { id: "pay", label: "Pay & commute" },
  { id: "findings", label: "Findings" },
  { id: "method", label: "Method" },
];

const Nav: React.FC = () => (
  /* Opaque, not translucent: content scrolling underneath ghosted through at
     85%, and a shadowless hairline system has nothing to gain from blur. */
  <nav className="sticky top-0 z-40 border-b border-border bg-paper">
    <div className="mx-auto flex max-w-[1240px] items-center justify-between gap-6 px-6 py-3 lg:px-10">
      <ul className="flex flex-wrap items-center gap-x-5 gap-y-1">
        {SECTIONS.map((s) => (
          <li key={s.id}>
            <a
              href={`#${s.id}`}
              className="text-xs text-ink-muted transition-colors hover:text-ink"
            >
              {s.label}
            </a>
          </li>
        ))}
      </ul>
      <a
        href="https://github.com/Emmanuelbett67/HR-employee-Attrition-Analysis"
        target="_blank"
        rel="noreferrer"
        className="shrink-0 text-xs text-ink-muted transition-colors hover:text-ink"
      >
        Source ↗
      </a>
    </div>
  </nav>
);

export default Nav;
