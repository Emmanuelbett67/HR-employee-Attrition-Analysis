# HR Attrition Analysis Website Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Publish the existing attrition notebook as a single-page interactive D3 report, styled identically to mpesad3js, static-exported to GitHub Pages.

**Architecture:** A client-side Next.js static export. `lib/attrition.ts` computes every figure from a shipped CSV; four D3 chart primitives draw them; thin panel wrappers pair a chart with its written finding. Aggregation never knows about drawing, and drawing never knows about attrition semantics — panels are the only place they meet.

**Tech Stack:** Next.js 14.2.5, TypeScript, Tailwind CSS 3.4, D3 7.9, PapaParse, Vitest.

**Spec:** `docs/superpowers/specs/2026-08-05-attrition-site-design.md`

**Node:** v22.21.0, npm 10.9.4 (verified on this machine).

---

## File Structure

| Path | Responsibility |
|---|---|
| `public/hr-attrition.csv` | 1,470-row dataset, BOM-stripped |
| `src/lib/csv-loader.ts` | Parse CSV → `Employee[]`; apply categorical mappings |
| `src/lib/attrition.ts` | All aggregation. No React, no D3 rendering. |
| `src/lib/format.ts` | Number/percent/currency formatting |
| `src/lib/chart.ts` | Shared colour vocabulary, margins, tooltip factory |
| `src/components/charts/RateBar.tsx` | Attrition rate by category (11 panels) |
| `src/components/charts/DistributionHistogram.tsx` | Overlapping distributions (3 panels) |
| `src/components/charts/Heatmap.tsx` | Job role × income band |
| `src/components/charts/DonutStat.tsx` | Headline 16.1% split |
| `src/components/Panel.tsx` | Titled hairline card wrapper |
| `src/components/SummaryStats.tsx` | Metrics band |
| `src/components/Nav.tsx` | Sticky section nav |
| `src/app/page.tsx` | Composition only |
| `src/app/layout.tsx` | Fonts + metadata |
| `src/app/globals.css` | Design tokens (copied from reference) |

---

### Task 1: Scaffold the project

**Files:**
- Create: `package.json`, `tsconfig.json`, `next.config.mjs`, `postcss.config.mjs`, `.gitignore`, `.eslintrc.json`

- [ ] **Step 1: Create `package.json`**

```json
{
  "name": "hr-attrition-analysis",
  "version": "0.1.0",
  "private": true,
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "lint": "next lint",
    "test": "vitest run",
    "test:watch": "vitest"
  },
  "dependencies": {
    "clsx": "^2.1.1",
    "d3": "^7.9.0",
    "next": "14.2.5",
    "papaparse": "^5.5.3",
    "react": "^18",
    "react-dom": "^18",
    "tailwind-merge": "^2.4.0",
    "tailwindcss-animate": "^1.0.7"
  },
  "devDependencies": {
    "@types/d3": "^7.4.3",
    "@types/node": "^20",
    "@types/papaparse": "^5.3.16",
    "@types/react": "^18",
    "@types/react-dom": "^18",
    "eslint": "^8",
    "eslint-config-next": "14.2.5",
    "postcss": "^8",
    "tailwindcss": "^3.4.1",
    "typescript": "^5",
    "vitest": "^2.1.8"
  }
}
```

- [ ] **Step 2: Create `next.config.mjs`**

Derives `basePath` from `GITHUB_REPOSITORY` so no repo-specific value is hardcoded. Note: unlike the mpesad3js reference, `ignoreBuildErrors` is deliberately **not** set — type errors must fail the build.

```js
const isGithubActions = process.env.GITHUB_ACTIONS || false;

let assetPrefix = "";
let basePath = "";

if (isGithubActions) {
  const repo = process.env.GITHUB_REPOSITORY.replace(/.*?\//, "");
  assetPrefix = `/${repo}/`;
  basePath = `/${repo}`;
}

/** @type {import('next').NextConfig} */
const nextConfig = {
  output: "export",
  assetPrefix,
  basePath,
  images: { unoptimized: true },
};

export default nextConfig;
```

- [ ] **Step 3: Create `tsconfig.json`**

```json
{
  "compilerOptions": {
    "lib": ["dom", "dom.iterable", "esnext"],
    "allowJs": true,
    "skipLibCheck": true,
    "strict": true,
    "noEmit": true,
    "esModuleInterop": true,
    "module": "esnext",
    "moduleResolution": "bundler",
    "resolveJsonModule": true,
    "isolatedModules": true,
    "jsx": "preserve",
    "incremental": true,
    "plugins": [{ "name": "next" }],
    "paths": { "@/*": ["./src/*"] }
  },
  "include": ["next-env.d.ts", "**/*.ts", "**/*.tsx", ".next/types/**/*.ts"],
  "exclude": ["node_modules"]
}
```

- [ ] **Step 4: Create `postcss.config.mjs`**

```js
/** @type {import('postcss-load-config').Config} */
const config = {
  plugins: { tailwindcss: {} },
};

export default config;
```

- [ ] **Step 5: Create `.eslintrc.json`**

```json
{
  "extends": ["next/core-web-vitals"]
}
```

- [ ] **Step 6: Create `.gitignore`**

```
/node_modules
/.next/
/out/
/build
.DS_Store
*.pem
npm-debug.log*
.env*.local
.vercel
next-env.d.ts
tsconfig.tsbuildinfo
```

- [ ] **Step 7: Install**

Run: `npm install`
Expected: completes with no `ERR!` lines. A few deprecation warnings are normal.

- [ ] **Step 8: Commit**

```bash
git add package.json package-lock.json tsconfig.json next.config.mjs postcss.config.mjs .eslintrc.json .gitignore
git commit -m "chore: scaffold Next.js project"
```

---

### Task 2: Design tokens

Copied verbatim from mpesad3js so the two sites read as siblings. Do not adjust values.

**Files:**
- Create: `tailwind.config.ts`, `src/app/globals.css`, `src/app/layout.tsx`

- [ ] **Step 1: Create `tailwind.config.ts`**

```ts
import type { Config } from "tailwindcss";

const config = {
  darkMode: ["class"],
  content: ["./src/**/*.{ts,tsx}"],
  prefix: "",
  theme: {
    container: { center: true, padding: "2rem", screens: { "2xl": "1400px" } },
    extend: {
      fontFamily: {
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
        mono: ["var(--font-mono)", "ui-monospace", "monospace"],
      },
      colors: {
        border: "hsl(var(--border))",
        "border-strong": "hsl(var(--border-strong))",
        paper: "hsl(var(--paper))",
        ink: {
          DEFAULT: "hsl(var(--ink))",
          muted: "hsl(var(--ink-muted))",
          faint: "hsl(var(--ink-faint))",
        },
        positive: {
          DEFAULT: "hsl(var(--positive))",
          soft: "hsl(var(--positive-soft))",
        },
        negative: {
          DEFAULT: "hsl(var(--negative))",
          soft: "hsl(var(--negative-soft))",
        },
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
} satisfies Config;

export default config;
```

- [ ] **Step 2: Create `src/app/globals.css`**

```css
@tailwind base;
@tailwind components;
@tailwind utilities;

@layer base {
  :root {
    --paper: 40 20% 98.5%;
    --background: 40 20% 98.5%;
    --foreground: 220 15% 9%;
    --card: 0 0% 100%;
    --card-foreground: 220 15% 9%;
    --popover: 220 15% 9%;
    --popover-foreground: 40 20% 98.5%;

    --ink: 220 15% 9%;
    --ink-muted: 220 6% 42%;
    --ink-faint: 220 6% 62%;

    --muted: 40 12% 95%;
    --muted-foreground: 220 6% 42%;

    --border: 38 12% 89%;
    --border-strong: 38 10% 80%;

    --positive: 162 78% 24%;
    --positive-soft: 162 40% 94%;
    --negative: 12 62% 42%;
    --negative-soft: 12 55% 95%;

    --radius: 0.25rem;
  }
}

@layer base {
  * {
    @apply border-border;
  }

  html {
    -webkit-font-smoothing: antialiased;
    -moz-osx-font-smoothing: grayscale;
    text-rendering: optimizeLegibility;
    scroll-behavior: smooth;
    scroll-padding-top: 5rem;
  }

  body {
    @apply bg-background text-foreground;
    font-feature-settings: "cv02", "cv03", "cv04", "cv11";
  }

  .tnum,
  table,
  [data-numeric] {
    font-variant-numeric: tabular-nums;
    font-feature-settings: "tnum";
  }
}

@layer components {
  .card-flat {
    @apply bg-card border border-border rounded;
  }

  .eyebrow {
    @apply text-[11px] font-medium uppercase tracking-[0.14em] text-muted-foreground;
  }

  .stat-figure {
    @apply text-[26px] leading-none font-medium tracking-[-0.02em] tnum;
  }

  .rule {
    @apply border-t border-border;
  }
}

@layer utilities {
  .text-positive {
    color: hsl(var(--positive));
  }
  .text-negative {
    color: hsl(var(--negative));
  }
}

/* ---- D3 chart chrome -------------------------------------------------- */

.chart text {
  font-family: var(--font-sans), system-ui, sans-serif;
  fill: hsl(var(--ink-muted));
  font-size: 11px;
}

.chart .axis text {
  font-variant-numeric: tabular-nums;
  fill: hsl(var(--ink-faint));
  font-size: 10.5px;
  letter-spacing: 0.01em;
}

.chart .axis .domain {
  display: none;
}

.chart .axis line {
  stroke: hsl(var(--border));
}

.chart .axis--baseline .domain {
  display: initial;
  stroke: hsl(var(--border-strong));
}

.chart .grid line {
  stroke: hsl(var(--border));
  stroke-width: 1;
  shape-rendering: crispEdges;
}

.chart .grid .domain {
  display: none;
}

.chart .value-label {
  fill: hsl(var(--ink));
  font-size: 11px;
  font-weight: 500;
  font-variant-numeric: tabular-nums;
}

/* Company-baseline reference line, drawn behind the bars. */
.chart .baseline-rule {
  stroke: hsl(var(--ink-faint));
  stroke-dasharray: 3 3;
  stroke-width: 1;
}

.chart .baseline-label {
  fill: hsl(var(--ink-faint));
  font-size: 10px;
  letter-spacing: 0.01em;
}

.chart-tooltip {
  position: absolute;
  z-index: 50;
  pointer-events: none;
  min-width: 170px;
  padding: 10px 12px;
  border-radius: 4px;
  background: hsl(var(--popover));
  color: hsl(var(--popover-foreground));
  font-family: var(--font-sans), system-ui, sans-serif;
  font-size: 12px;
  line-height: 1.45;
  box-shadow: 0 8px 24px -6px rgb(0 0 0 / 0.35);
  opacity: 0;
  transition: opacity 120ms ease;
}

.chart-tooltip[data-show="true"] {
  opacity: 1;
}

.chart-tooltip .tt-title {
  font-weight: 500;
  letter-spacing: -0.01em;
  padding-bottom: 6px;
  margin-bottom: 6px;
  border-bottom: 1px solid rgb(255 255 255 / 0.14);
}

.chart-tooltip .tt-row {
  display: flex;
  justify-content: space-between;
  gap: 20px;
}

.chart-tooltip .tt-key {
  color: rgb(255 255 255 / 0.6);
}

.chart-tooltip .tt-val {
  font-variant-numeric: tabular-nums;
}
```

- [ ] **Step 3: Create `src/app/layout.tsx`**

```tsx
import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-sans", display: "swap" });
const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "HR Employee Attrition — Analysis Report",
  description:
    "Exploratory analysis of 1,470 employee records: who leaves, why, and what the organisation might do about it.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${inter.variable} ${jetbrainsMono.variable}`}>
      <body className="font-sans antialiased">{children}</body>
    </html>
  );
}
```

- [ ] **Step 4: Commit**

```bash
git add tailwind.config.ts src/app/globals.css src/app/layout.tsx
git commit -m "feat: add design tokens and root layout"
```

---

### Task 3: Test harness

**Files:**
- Create: `vitest.config.ts`

- [ ] **Step 1: Create `vitest.config.ts`**

```ts
import { defineConfig } from "vitest/config";
import path from "path";

export default defineConfig({
  test: {
    environment: "node",
    include: ["src/**/*.test.ts"],
    // No test files exist until Task 5; without this the runner exits 1 here.
    passWithNoTests: true,
  },
  resolve: { alias: { "@": path.resolve(__dirname, "./src") } },
});
```

- [ ] **Step 2: Verify the runner starts**

Run: `npm test`
Expected: exits 0 with "No test files found, exiting with code 0".

- [ ] **Step 3: Commit**

```bash
git add vitest.config.ts
git commit -m "chore: add vitest config"
```

---

### Task 4: Ship the dataset

The source CSV carries a UTF-8 BOM, which would otherwise make the first header `﻿Age` instead of `Age`. Strip it here so the loader stays simple.

**Files:**
- Create: `public/hr-attrition.csv`

- [ ] **Step 1: Download and strip the BOM**

```bash
mkdir -p public
curl -sL "https://raw.githubusercontent.com/IBM/employee-attrition-aif360/master/data/emp_attrition.csv" \
  | sed '1s/^\xEF\xBB\xBF//' > public/hr-attrition.csv
```

- [ ] **Step 2: Verify shape and headers**

```bash
head -c 3 public/hr-attrition.csv          # expect: Age
awk -F, 'NR==1{print NF}' public/hr-attrition.csv   # expect: 35
wc -l < public/hr-attrition.csv            # expect: 1471 (1470 rows + header)
```

Expected: `Age`, `35`, `1471`.

- [ ] **Step 3: Commit**

```bash
git add public/hr-attrition.csv
git commit -m "data: add IBM HR attrition dataset (1,470 rows)"
```

---

### Task 5: CSV loader

**Files:**
- Create: `src/lib/csv-loader.ts`
- Test: `src/lib/csv-loader.test.ts`

- [ ] **Step 1: Write the failing test**

```ts
import { describe, it, expect } from "vitest";
import { readFileSync } from "fs";
import path from "path";
import { parseEmployees, DROPPED_COLUMNS } from "./csv-loader";

const csv = readFileSync(path.resolve(__dirname, "../../public/hr-attrition.csv"), "utf8");

describe("parseEmployees", () => {
  const employees = parseEmployees(csv);

  it("parses every row", () => {
    expect(employees).toHaveLength(1470);
  });

  it("keeps Attrition as a Yes/No string", () => {
    expect(employees.filter((e) => e.Attrition === "Yes")).toHaveLength(237);
  });

  it("parses numerics as numbers, not strings", () => {
    expect(typeof employees[0].Age).toBe("number");
    expect(typeof employees[0].MonthlyIncome).toBe("number");
  });

  it("maps ordinal codes to labels", () => {
    const labels = new Set(employees.map((e) => e.WorkLifeBalance));
    expect(labels).toEqual(new Set(["Bad", "Good", "Better", "Best"]));
  });

  it("maps education to its five levels", () => {
    expect(new Set(employees.map((e) => e.Education))).toEqual(
      new Set(["Student", "Diploma", "Undergraduate", "Graduate", "Postgraduate"])
    );
  });

  it("drops the three constant columns", () => {
    expect(DROPPED_COLUMNS).toEqual(["EmployeeCount", "Over18", "StandardHours"]);
    expect(employees[0]).not.toHaveProperty("EmployeeCount");
  });

  it("keeps only the two performance levels present in the data", () => {
    expect(new Set(employees.map((e) => e.PerformanceRating))).toEqual(
      new Set(["Above Expectations", "Outstanding"])
    );
  });
});
```

- [ ] **Step 2: Run to verify it fails**

Run: `npm test`
Expected: FAIL — `Failed to resolve import "./csv-loader"`.

- [ ] **Step 3: Implement**

```ts
import Papa from "papaparse";

/** Constant across all 1,470 rows — carries no information, so never surfaced. */
export const DROPPED_COLUMNS = ["EmployeeCount", "Over18", "StandardHours"] as const;

export type AttritionFlag = "Yes" | "No";

export interface Employee {
  Age: number;
  Attrition: AttritionFlag;
  BusinessTravel: string;
  DailyRate: number;
  Department: string;
  DistanceFromHome: number;
  Education: string;
  EducationField: string;
  EmployeeNumber: number;
  EnvironmentSatisfaction: string;
  Gender: string;
  HourlyRate: number;
  JobInvolvement: string;
  JobLevel: string;
  JobRole: string;
  JobSatisfaction: string;
  MaritalStatus: string;
  MonthlyIncome: number;
  MonthlyRate: number;
  NumCompaniesWorked: number;
  OverTime: string;
  PercentSalaryHike: number;
  PerformanceRating: string;
  RelationshipSatisfaction: string;
  StockOptionLevel: number;
  TotalWorkingYears: number;
  TrainingTimesLastYear: number;
  WorkLifeBalance: string;
  YearsAtCompany: number;
  YearsInCurrentRole: number;
  YearsSinceLastPromotion: number;
  YearsWithCurrManager: number;
}

/**
 * The source encodes several categoricals as bare integers with no legend.
 * These mappings are the notebook's stated interpretation — reasonable, but
 * assumed rather than documented ground truth. The Method section says so.
 */
const SATISFACTION = ["Not Satisfied", "Somewhat Satisfied", "Satisfied", "Very Satisfied"];

const MAPPINGS: Record<string, string[]> = {
  Education: ["Student", "Diploma", "Undergraduate", "Graduate", "Postgraduate"],
  EnvironmentSatisfaction: SATISFACTION,
  JobSatisfaction: SATISFACTION,
  RelationshipSatisfaction: SATISFACTION,
  JobLevel: [
    "Entry-Level",
    "Junior-Level",
    "Mid-Senior Level",
    "Senior-Level",
    "Executive Level",
  ],
  JobInvolvement: ["Low", "Medium", "High", "Very High"],
  WorkLifeBalance: ["Bad", "Good", "Better", "Best"],
  PerformanceRating: [
    "Needs Improvement",
    "Met Expectations",
    "Above Expectations",
    "Outstanding",
  ],
};

/** Ordinal display order, so ordinal charts read low→high instead of by rank. */
export const ORDER = MAPPINGS;

type RawRow = Record<string, string | number | null>;

export function parseEmployees(csvText: string): Employee[] {
  const { data } = Papa.parse<RawRow>(csvText, {
    header: true,
    dynamicTyping: true,
    skipEmptyLines: true,
  });

  return data
    .filter((row) => row && typeof row.Age === "number")
    .map((row) => {
      const employee: RawRow = { ...row };

      for (const column of DROPPED_COLUMNS) delete employee[column];

      for (const [column, labels] of Object.entries(MAPPINGS)) {
        const code = employee[column];
        if (typeof code === "number") employee[column] = labels[code - 1] ?? String(code);
      }

      return employee as unknown as Employee;
    });
}

export const loadEmployees = (csvUrl: string): Promise<Employee[]> =>
  fetch(csvUrl)
    .then((response) => {
      if (!response.ok) throw new Error(`Failed to load dataset (${response.status})`);
      return response.text();
    })
    .then(parseEmployees);
```

- [ ] **Step 4: Run to verify it passes**

Run: `npm test`
Expected: PASS, 7 tests.

- [ ] **Step 5: Commit**

```bash
git add src/lib/csv-loader.ts src/lib/csv-loader.test.ts
git commit -m "feat: add CSV loader with categorical mappings"
```

---

### Task 6: Aggregation

The heart of the site. Every figure on the page comes from here, so it is tested against the values verified in the spec.

`rateBy` sorts by rate descending **by default**, but accepts an explicit `order`. This matters: work-life balance is non-monotonic (Bad 31.2% → Good 16.9% → Better 14.2% → Best 17.6%), and rank-sorting it would hide exactly the reversal the spec calls out.

**Files:**
- Create: `src/lib/attrition.ts`
- Test: `src/lib/attrition.test.ts`

- [ ] **Step 1: Write the failing test**

```ts
import { describe, it, expect } from "vitest";
import { readFileSync } from "fs";
import path from "path";
import { parseEmployees, ORDER } from "./csv-loader";
import { summarise, rateBy, splitBy, crosstab, INCOME_BANDS } from "./attrition";

const csv = readFileSync(path.resolve(__dirname, "../../public/hr-attrition.csv"), "utf8");
const employees = parseEmployees(csv);

const near = (actual: number, expected: number, tol = 0.05) =>
  expect(Math.abs(actual - expected)).toBeLessThan(tol);

describe("summarise", () => {
  const s = summarise(employees);

  it("reports the headline figures", () => {
    expect(s.total).toBe(1470);
    expect(s.left).toBe(237);
    near(s.rate, 16.12);
    near(s.avgAge, 36.9, 0.1);
    near(s.avgIncome, 6503, 1);
    near(s.avgDistance, 9.2, 0.1);
    near(s.avgTenure, 7.0, 0.1);
  });
});

describe("rateBy", () => {
  it("computes the overtime split", () => {
    const rows = rateBy(employees, "OverTime");
    expect(rows[0].label).toBe("Yes");
    near(rows[0].rate, 30.5);
    near(rows[1].rate, 10.4);
  });

  it("sorts descending by default", () => {
    const rows = rateBy(employees, "Department");
    expect(rows.map((r) => r.label)).toEqual([
      "Sales",
      "Human Resources",
      "Research & Development",
    ]);
    near(rows[0].rate, 20.6);
  });

  it("respects an explicit ordinal order", () => {
    const rows = rateBy(employees, "WorkLifeBalance", ORDER.WorkLifeBalance);
    expect(rows.map((r) => r.label)).toEqual(["Bad", "Good", "Better", "Best"]);
    near(rows[0].rate, 31.2);
    near(rows[3].rate, 17.6);
  });

  it("keeps totals and counts alongside each rate", () => {
    const rows = rateBy(employees, "Gender");
    const total = rows.reduce((sum, r) => sum + r.total, 0);
    const left = rows.reduce((sum, r) => sum + r.left, 0);
    expect(total).toBe(1470);
    expect(left).toBe(237);
  });

  it("ranks job roles with Sales Representative highest", () => {
    const rows = rateBy(employees, "JobRole");
    expect(rows[0].label).toBe("Sales Representative");
    near(rows[0].rate, 39.8);
    expect(rows[rows.length - 1].label).toBe("Research Director");
  });

  it("finds no meaningful performance-rating signal", () => {
    const rows = rateBy(employees, "PerformanceRating");
    expect(rows).toHaveLength(2);
    expect(Math.abs(rows[0].rate - rows[1].rate)).toBeLessThan(1);
  });
});

describe("splitBy", () => {
  it("partitions a numeric field by attrition status", () => {
    const { stayed, left } = splitBy(employees, "Age");
    expect(stayed).toHaveLength(1233);
    expect(left).toHaveLength(237);
  });
});

describe("crosstab", () => {
  it("returns a cell per role-band pair", () => {
    const cells = crosstab(employees, "JobRole", "MonthlyIncome", INCOME_BANDS);
    const roles = new Set(cells.map((c) => c.row));
    expect(roles.size).toBe(9);
    expect(cells).toHaveLength(roles.size * INCOME_BANDS.length);
  });

  it("marks empty cells as null rather than zero", () => {
    const cells = crosstab(employees, "JobRole", "MonthlyIncome", INCOME_BANDS);
    const empty = cells.filter((c) => c.total === 0);
    expect(empty.every((c) => c.rate === null)).toBe(true);
  });
});
```

- [ ] **Step 2: Run to verify it fails**

Run: `npm test`
Expected: FAIL — `Failed to resolve import "./attrition"`.

- [ ] **Step 3: Implement**

```ts
import * as d3 from "d3";
import type { Employee } from "./csv-loader";

/** Percentage of a group that left. Returns 0 for an empty group. */
export const rateOf = (employees: Employee[]): number =>
  employees.length
    ? (employees.filter((e) => e.Attrition === "Yes").length / employees.length) * 100
    : 0;

export interface Summary {
  total: number;
  left: number;
  stayed: number;
  rate: number;
  avgAge: number;
  avgIncome: number;
  avgDistance: number;
  avgTenure: number;
}

export function summarise(employees: Employee[]): Summary {
  const left = employees.filter((e) => e.Attrition === "Yes").length;
  return {
    total: employees.length,
    left,
    stayed: employees.length - left,
    rate: rateOf(employees),
    avgAge: d3.mean(employees, (e) => e.Age) ?? 0,
    avgIncome: d3.mean(employees, (e) => e.MonthlyIncome) ?? 0,
    avgDistance: d3.mean(employees, (e) => e.DistanceFromHome) ?? 0,
    avgTenure: d3.mean(employees, (e) => e.YearsAtCompany) ?? 0,
  };
}

export interface RateDatum {
  label: string;
  rate: number;
  total: number;
  left: number;
}

type CategoricalKey = {
  [K in keyof Employee]: Employee[K] extends string ? K : never;
}[keyof Employee];

type NumericKey = {
  [K in keyof Employee]: Employee[K] extends number ? K : never;
}[keyof Employee];

/**
 * Attrition rate per category level.
 *
 * Defaults to rate-descending, which is right for nominal categories where rank
 * is the story. Pass `order` for ordinal categories — sorting those by rank
 * destroys the sequence, and with it any non-monotonic pattern.
 */
export function rateBy(
  employees: Employee[],
  key: CategoricalKey,
  order?: readonly string[]
): RateDatum[] {
  const groups = d3.group(employees, (e) => e[key] as string);

  const rows: RateDatum[] = Array.from(groups, ([label, members]) => ({
    label,
    rate: rateOf(members),
    total: members.length,
    left: members.filter((e) => e.Attrition === "Yes").length,
  }));

  if (order) {
    const rank = new Map(order.map((label, i) => [label, i]));
    return rows
      .filter((r) => rank.has(r.label))
      .sort((a, b) => rank.get(a.label)! - rank.get(b.label)!);
  }

  return rows.sort((a, b) => b.rate - a.rate);
}

/** A numeric field partitioned by attrition status, for overlapping histograms. */
export function splitBy(
  employees: Employee[],
  key: NumericKey
): { stayed: number[]; left: number[] } {
  return {
    stayed: employees.filter((e) => e.Attrition === "No").map((e) => e[key] as number),
    left: employees.filter((e) => e.Attrition === "Yes").map((e) => e[key] as number),
  };
}

export interface Band {
  label: string;
  min: number;
  max: number;
}

/** Matches the notebook's income bins. */
export const INCOME_BANDS: Band[] = [
  { label: "0–2k", min: 0, max: 2000 },
  { label: "2–4k", min: 2000, max: 4000 },
  { label: "4–6k", min: 4000, max: 6000 },
  { label: "6–8k", min: 6000, max: 8000 },
  { label: "8–10k", min: 8000, max: 10000 },
  { label: "10–12k", min: 10000, max: 12000 },
  { label: "12–14k", min: 12000, max: 14000 },
  { label: "14–16k", min: 14000, max: 16000 },
  { label: "16–18k", min: 16000, max: 18000 },
  { label: "18–20k", min: 18000, max: 20000 },
];

export interface CrossCell {
  row: string;
  column: string;
  /** null when the cell has no employees — distinct from a genuine 0% rate. */
  rate: number | null;
  total: number;
}

export function crosstab(
  employees: Employee[],
  rowKey: CategoricalKey,
  valueKey: NumericKey,
  bands: Band[]
): CrossCell[] {
  const rows = Array.from(new Set(employees.map((e) => e[rowKey] as string))).sort();

  return rows.flatMap((row) => {
    const inRow = employees.filter((e) => e[rowKey] === row);
    return bands.map((band) => {
      const cell = inRow.filter((e) => {
        const value = e[valueKey] as number;
        return value > band.min && value <= band.max;
      });
      return {
        row,
        column: band.label,
        rate: cell.length ? rateOf(cell) : null,
        total: cell.length,
      };
    });
  });
}
```

- [ ] **Step 4: Run to verify it passes**

Run: `npm test`
Expected: PASS, 17 tests total across both files.

- [ ] **Step 5: Commit**

```bash
git add src/lib/attrition.ts src/lib/attrition.test.ts
git commit -m "feat: add attrition aggregation with verified figures"
```

---

### Task 7: Shared chart vocabulary

**Files:**
- Create: `src/lib/format.ts`, `src/lib/chart.ts`

- [ ] **Step 1: Create `src/lib/format.ts`**

```ts
import * as d3 from "d3";

const grouped = d3.format(",");

/** `16.1%` — one decimal, the precision every rate on the site uses. */
export const percent = (value: number) => `${d3.format(".1f")(value)}%`;

/** `1,470` */
export const count = (value: number) => grouped(Math.round(value));

/** `$6,503` */
export const usd = (value: number) => `$${grouped(Math.round(value))}`;

/** `6.5k` — for axis ticks where magnitude beats digits. */
export const compact = (value: number) =>
  Math.abs(value) >= 1000 ? `${d3.format(".1~f")(value / 1000)}k` : d3.format(".0f")(value);

/** `+14.4pp` / `−5.7pp` — difference from baseline, with a real minus sign. */
export const points = (value: number) =>
  `${value >= 0 ? "+" : "−"}${d3.format(".1f")(Math.abs(value))}pp`;
```

- [ ] **Step 2: Create `src/lib/chart.ts`**

The tooltip factory is lifted from the reference unchanged — it appends one node, reuses it across every chart, and hides rather than destroys so the CSS fade works.

```ts
import * as d3 from "d3";

/**
 * One shared palette so fifteen panels read as a single report. `left` is the
 * only saturated colour on the page; everything else is a neutral ink ladder.
 */
export const ink = {
  base: "#16181d",
  muted: "#666b75",
  faint: "#9a9ea6",
  hairline: "#e5e2dd",
  paper: "#ffffff",
} as const;

export const status = {
  left: "#a94a2c",
  leftSoft: "#e8d5cd",
  stayed: "#bcb8b0",
  stayedDeep: "#6b7280",
} as const;

/** Sequential ramp for the heatmap — paper through to the `left` accent. */
export const HEAT_RAMP = ["#f7f4ef", "#e8d5cd", "#d4a894", "#bf7a5d", "#a94a2c"] as const;

type TooltipRow = { key: string; value: string; accent?: string };

export function tooltip() {
  const node = d3
    .select<HTMLElement, unknown>("body")
    .selectAll<HTMLDivElement, unknown>("div.chart-tooltip")
    .data([null])
    .join("div")
    .attr("class", "chart-tooltip");

  return {
    show(event: MouseEvent, title: string, rows: TooltipRow[]) {
      node.attr("data-show", "true").html(
        `<div class="tt-title">${title}</div>` +
          rows
            .map(
              (r) =>
                `<div class="tt-row"><span class="tt-key">${r.key}</span>` +
                `<span class="tt-val"${
                  r.accent ? ` style="color:${r.accent}"` : ""
                }>${r.value}</span></div>`
            )
            .join("")
      );
      this.move(event);
    },
    move(event: MouseEvent) {
      const { width, height } = (node.node() as HTMLDivElement).getBoundingClientRect();
      const left =
        event.pageX + 16 + width > window.scrollX + window.innerWidth
          ? event.pageX - width - 16
          : event.pageX + 16;
      const top =
        event.pageY - height / 2 < window.scrollY
          ? window.scrollY + 8
          : event.pageY - height / 2;
      node.style("left", `${left}px`).style("top", `${top}px`);
    },
    hide() {
      node.attr("data-show", "false");
    },
  };
}
```

- [ ] **Step 3: Commit**

```bash
git add src/lib/format.ts src/lib/chart.ts
git commit -m "feat: add shared chart palette, formatters and tooltip"
```

---

### Task 8: RateBar primitive

Powers eleven panels. Follows the reference's responsive approach exactly: a fixed `viewBox` inside an `overflow-x-auto` wrapper with a `minWidth`, so narrow screens scroll rather than squash.

**Files:**
- Create: `src/components/charts/RateBar.tsx`

- [ ] **Step 1: Implement**

```tsx
"use client";

import React, { useEffect, useRef } from "react";
import * as d3 from "d3";
import type { RateDatum } from "@/lib/attrition";
import { ink, status, tooltip } from "@/lib/chart";
import { percent, count, points } from "@/lib/format";

interface RateBarProps {
  data: RateDatum[];
  /** Company-wide rate, drawn as a dashed reference so each panel self-anchors. */
  baseline: number;
  /** Horizontal for long category labels; vertical otherwise. */
  orientation?: "vertical" | "horizontal";
  label: string;
}

const WIDTH = 720;

const RateBar: React.FC<RateBarProps> = ({
  data,
  baseline,
  orientation = "vertical",
  label,
}) => {
  const ref = useRef<SVGSVGElement>(null);
  const height = orientation === "horizontal" ? Math.max(220, data.length * 38 + 60) : 340;

  useEffect(() => {
    if (!ref.current || !data.length) return;

    const svg = d3.select(ref.current);
    svg.selectAll("*").remove();

    const margin =
      orientation === "horizontal"
        ? { top: 20, right: 48, bottom: 34, left: 168 }
        : { top: 28, right: 16, bottom: 46, left: 52 };

    const width = WIDTH - margin.left - margin.right;
    const innerHeight = height - margin.top - margin.bottom;

    const max = (d3.max(data, (d) => d.rate) ?? 0) * 1.15;
    const g = svg
      .append("g")
      .attr("transform", `translate(${margin.left},${margin.top})`);

    const tip = tooltip();
    const fill = (d: RateDatum) => (d.rate >= baseline ? status.left : status.stayed);

    const showTip = function (this: SVGRectElement, event: MouseEvent, d: RateDatum) {
      d3.select(this).attr("fill", ink.base);
      tip.show(event, d.label, [
        { key: "Attrition rate", value: percent(d.rate) },
        { key: "vs company", value: points(d.rate - baseline) },
        { key: "Left", value: count(d.left) },
        { key: "Group size", value: count(d.total) },
      ]);
    };

    const hideTip = function (this: SVGRectElement, _e: MouseEvent, d: RateDatum) {
      d3.select(this).attr("fill", fill(d));
      tip.hide();
    };

    if (orientation === "horizontal") {
      const y = d3
        .scaleBand()
        .domain(data.map((d) => d.label))
        .range([0, innerHeight])
        .padding(0.28);
      const x = d3.scaleLinear().domain([0, max]).nice().range([0, width]);

      g.append("g")
        .attr("class", "grid")
        .attr("transform", `translate(0,${innerHeight})`)
        .call(d3.axisBottom(x).ticks(5).tickSize(-innerHeight).tickFormat(() => ""));

      g.append("g")
        .attr("class", "axis")
        .call(d3.axisLeft(y).tickSize(0).tickPadding(10));

      g.append("g")
        .attr("class", "axis")
        .attr("transform", `translate(0,${innerHeight})`)
        .call(
          d3.axisBottom(x).ticks(5).tickSize(0).tickPadding(10).tickFormat((v) => `${v}%`)
        );

      g.append("line")
        .attr("class", "baseline-rule")
        .attr("x1", x(baseline))
        .attr("x2", x(baseline))
        .attr("y1", 0)
        .attr("y2", innerHeight);

      g.append("text")
        .attr("class", "baseline-label")
        .attr("x", x(baseline) + 5)
        .attr("y", -7)
        .text(`company ${percent(baseline)}`);

      const bars = g
        .selectAll("rect.bar")
        .data(data)
        .join("rect")
        .attr("class", "bar")
        .attr("y", (d) => y(d.label) ?? 0)
        .attr("height", y.bandwidth())
        .attr("x", 0)
        .attr("width", 0)
        .attr("rx", 1)
        .attr("fill", fill)
        .style("cursor", "pointer");

      bars
        .on("mouseenter", showTip)
        .on("mousemove", (event: MouseEvent) => tip.move(event))
        .on("mouseleave", hideTip);

      bars
        .transition()
        .duration(650)
        .delay((_d, i) => i * 45)
        .ease(d3.easeCubicOut)
        .attr("width", (d) => x(d.rate));

      g.selectAll("text.value-label")
        .data(data)
        .join("text")
        .attr("class", "value-label")
        .attr("x", (d) => x(d.rate) + 7)
        .attr("y", (d) => (y(d.label) ?? 0) + y.bandwidth() / 2 + 4)
        .attr("opacity", 0)
        .text((d) => percent(d.rate))
        .transition()
        .delay(600)
        .duration(300)
        .attr("opacity", 1);
    } else {
      const x = d3
        .scaleBand()
        .domain(data.map((d) => d.label))
        .range([0, width])
        .padding(0.45);
      const y = d3.scaleLinear().domain([0, max]).nice().range([innerHeight, 0]);

      g.append("g")
        .attr("class", "grid")
        .call(d3.axisLeft(y).ticks(5).tickSize(-width).tickFormat(() => ""));

      g.append("g")
        .attr("class", "axis axis--baseline")
        .attr("transform", `translate(0,${innerHeight})`)
        .call(d3.axisBottom(x).tickSize(0).tickPadding(10))
        .selectAll("text")
        .style("font-size", "11px");

      g.append("g")
        .attr("class", "axis")
        .call(
          d3.axisLeft(y).ticks(5).tickSize(0).tickPadding(10).tickFormat((v) => `${v}%`)
        );

      g.append("line")
        .attr("class", "baseline-rule")
        .attr("x1", 0)
        .attr("x2", width)
        .attr("y1", y(baseline))
        .attr("y2", y(baseline));

      g.append("text")
        .attr("class", "baseline-label")
        .attr("x", width)
        .attr("y", y(baseline) - 6)
        .attr("text-anchor", "end")
        .text(`company ${percent(baseline)}`);

      const bars = g
        .selectAll("rect.bar")
        .data(data)
        .join("rect")
        .attr("class", "bar")
        .attr("x", (d) => x(d.label) ?? 0)
        .attr("width", x.bandwidth())
        .attr("y", innerHeight)
        .attr("height", 0)
        .attr("rx", 1)
        .attr("fill", fill)
        .style("cursor", "pointer");

      bars
        .on("mouseenter", showTip)
        .on("mousemove", (event: MouseEvent) => tip.move(event))
        .on("mouseleave", hideTip);

      bars
        .transition()
        .duration(650)
        .delay((_d, i) => i * 45)
        .ease(d3.easeCubicOut)
        .attr("y", (d) => y(d.rate))
        .attr("height", (d) => innerHeight - y(d.rate));

      g.selectAll("text.value-label")
        .data(data)
        .join("text")
        .attr("class", "value-label")
        .attr("x", (d) => (x(d.label) ?? 0) + x.bandwidth() / 2)
        .attr("y", (d) => y(d.rate) - 8)
        .attr("text-anchor", "middle")
        .attr("opacity", 0)
        .text((d) => percent(d.rate))
        .transition()
        .delay(600)
        .duration(300)
        .attr("opacity", 1);
    }

    return () => tip.hide();
  }, [data, baseline, orientation, height]);

  return (
    <div className="w-full overflow-x-auto">
      <svg
        ref={ref}
        className="chart"
        role="img"
        aria-label={label}
        width="100%"
        viewBox={`0 0 ${WIDTH} ${height}`}
        preserveAspectRatio="xMidYMid meet"
        style={{ display: "block", height: "auto", minWidth: 420 }}
      />
    </div>
  );
};

export default RateBar;
```

- [ ] **Step 2: Typecheck**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add src/components/charts/RateBar.tsx
git commit -m "feat: add RateBar chart primitive"
```

---

### Task 9: DistributionHistogram primitive

**Files:**
- Create: `src/components/charts/DistributionHistogram.tsx`

- [ ] **Step 1: Implement**

```tsx
"use client";

import React, { useEffect, useRef } from "react";
import * as d3 from "d3";
import { status, tooltip } from "@/lib/chart";
import { count, percent } from "@/lib/format";

interface DistributionHistogramProps {
  stayed: number[];
  left: number[];
  /** Axis tick formatter — raw years, or compacted currency. */
  format?: (value: number) => string;
  xLabel: string;
  bins?: number;
  label: string;
}

const WIDTH = 720;
const HEIGHT = 340;

/**
 * Stayed and left drawn on a shared x-scale. Counts, not densities: the groups
 * are very different sizes (1,233 vs 237) and normalising would imply a
 * comparison of shapes the raw counts don't support. The tooltip carries the
 * per-bin rate, which is the honest comparison.
 */
const DistributionHistogram: React.FC<DistributionHistogramProps> = ({
  stayed,
  left,
  format = (v) => String(v),
  xLabel,
  bins = 24,
  label,
}) => {
  const ref = useRef<SVGSVGElement>(null);

  useEffect(() => {
    if (!ref.current || (!stayed.length && !left.length)) return;

    const svg = d3.select(ref.current);
    svg.selectAll("*").remove();

    const margin = { top: 20, right: 16, bottom: 52, left: 56 };
    const width = WIDTH - margin.left - margin.right;
    const height = HEIGHT - margin.top - margin.bottom;

    const all = [...stayed, ...left];
    const x = d3
      .scaleLinear()
      .domain(d3.extent(all) as [number, number])
      .nice()
      .range([0, width]);

    const binner = d3.bin<number, number>().domain(x.domain() as [number, number]).thresholds(bins);
    const stayedBins = binner(stayed);
    const leftBins = binner(left);

    const y = d3
      .scaleLinear()
      .domain([0, (d3.max([...stayedBins, ...leftBins], (b) => b.length) ?? 0) * 1.1])
      .nice()
      .range([height, 0]);

    const g = svg
      .append("g")
      .attr("transform", `translate(${margin.left},${margin.top})`);

    g.append("g")
      .attr("class", "grid")
      .call(d3.axisLeft(y).ticks(5).tickSize(-width).tickFormat(() => ""));

    g.append("g")
      .attr("class", "axis axis--baseline")
      .attr("transform", `translate(0,${height})`)
      .call(d3.axisBottom(x).ticks(8).tickPadding(10).tickFormat((v) => format(v as number)));

    g.append("g")
      .attr("class", "axis")
      .call(d3.axisLeft(y).ticks(5).tickSize(0).tickPadding(10));

    g.append("text")
      .attr("class", "baseline-label")
      .attr("x", width / 2)
      .attr("y", height + 42)
      .attr("text-anchor", "middle")
      .text(xLabel);

    const draw = (
      data: d3.Bin<number, number>[],
      fill: string,
      opacity: number,
      className: string
    ) =>
      g
        .selectAll(`rect.${className}`)
        .data(data)
        .join("rect")
        .attr("class", className)
        .attr("x", (b) => x(b.x0 ?? 0) + 1)
        .attr("width", (b) => Math.max(0, x(b.x1 ?? 0) - x(b.x0 ?? 0) - 2))
        .attr("y", height)
        .attr("height", 0)
        .attr("fill", fill)
        .attr("opacity", opacity)
        .transition()
        .duration(650)
        .ease(d3.easeCubicOut)
        .attr("y", (b) => y(b.length))
        .attr("height", (b) => height - y(b.length));

    draw(stayedBins, status.stayed, 0.9, "bin-stayed");
    draw(leftBins, status.left, 0.75, "bin-left");

    // One transparent hit-rect per bin, so hovering anywhere in the column works.
    const tip = tooltip();
    g.selectAll("rect.hit")
      .data(stayedBins)
      .join("rect")
      .attr("class", "hit")
      .attr("x", (b) => x(b.x0 ?? 0))
      .attr("width", (b) => Math.max(0, x(b.x1 ?? 0) - x(b.x0 ?? 0)))
      .attr("y", 0)
      .attr("height", height)
      .attr("fill", "transparent")
      .style("cursor", "pointer")
      .on("mouseenter", (event: MouseEvent, b) => {
        const i = stayedBins.indexOf(b);
        const leftCount = leftBins[i]?.length ?? 0;
        const total = b.length + leftCount;
        tip.show(event, `${format(b.x0 ?? 0)} – ${format(b.x1 ?? 0)}`, [
          { key: "Stayed", value: count(b.length) },
          { key: "Left", value: count(leftCount), accent: status.left },
          { key: "Attrition rate", value: total ? percent((leftCount / total) * 100) : "—" },
        ]);
      })
      .on("mousemove", (event: MouseEvent) => tip.move(event))
      .on("mouseleave", () => tip.hide());

    return () => tip.hide();
  }, [stayed, left, format, xLabel, bins]);

  return (
    <div className="w-full">
      <div className="mb-3 flex items-center gap-5">
        <span className="flex items-center gap-2 text-xs text-ink-muted">
          <span
            className="inline-block h-2.5 w-2.5 rounded-sm"
            style={{ background: status.stayed }}
          />
          Stayed
        </span>
        <span className="flex items-center gap-2 text-xs text-ink-muted">
          <span
            className="inline-block h-2.5 w-2.5 rounded-sm"
            style={{ background: status.left }}
          />
          Left
        </span>
      </div>
      <div className="w-full overflow-x-auto">
        <svg
          ref={ref}
          className="chart"
          role="img"
          aria-label={label}
          width="100%"
          viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
          preserveAspectRatio="xMidYMid meet"
          style={{ display: "block", height: "auto", minWidth: 420 }}
        />
      </div>
    </div>
  );
};

export default DistributionHistogram;
```

- [ ] **Step 2: Typecheck**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add src/components/charts/DistributionHistogram.tsx
git commit -m "feat: add DistributionHistogram chart primitive"
```

---

### Task 10: Heatmap primitive

**Files:**
- Create: `src/components/charts/Heatmap.tsx`

- [ ] **Step 1: Implement**

```tsx
"use client";

import React, { useEffect, useRef } from "react";
import * as d3 from "d3";
import type { CrossCell } from "@/lib/attrition";
import { HEAT_RAMP, ink, tooltip } from "@/lib/chart";
import { count, percent } from "@/lib/format";

interface HeatmapProps {
  cells: CrossCell[];
  columns: string[];
  label: string;
}

const WIDTH = 860;

const Heatmap: React.FC<HeatmapProps> = ({ cells, columns, label }) => {
  const ref = useRef<SVGSVGElement>(null);
  const rows = Array.from(new Set(cells.map((c) => c.row)));
  const height = rows.length * 42 + 90;

  useEffect(() => {
    if (!ref.current || !cells.length) return;

    const svg = d3.select(ref.current);
    svg.selectAll("*").remove();

    const margin = { top: 40, right: 16, bottom: 50, left: 178 };
    const width = WIDTH - margin.left - margin.right;
    const innerHeight = height - margin.top - margin.bottom;

    const x = d3.scaleBand().domain(columns).range([0, width]).padding(0.06);
    const y = d3.scaleBand().domain(rows).range([0, innerHeight]).padding(0.06);

    const max = d3.max(cells, (c) => c.rate ?? 0) ?? 100;
    const colour = d3
      .scaleLinear<string>()
      .domain(d3.range(HEAT_RAMP.length).map((i) => (i / (HEAT_RAMP.length - 1)) * max))
      .range([...HEAT_RAMP])
      .clamp(true);

    const g = svg
      .append("g")
      .attr("transform", `translate(${margin.left},${margin.top})`);

    g.append("g")
      .attr("class", "axis")
      .call(d3.axisTop(x).tickSize(0).tickPadding(8))
      .selectAll("text")
      .style("font-size", "10px");

    g.append("g").attr("class", "axis").call(d3.axisLeft(y).tickSize(0).tickPadding(10));

    const tip = tooltip();

    g.selectAll("rect.cell")
      .data(cells)
      .join("rect")
      .attr("class", "cell")
      .attr("x", (c) => x(c.column) ?? 0)
      .attr("y", (c) => y(c.row) ?? 0)
      .attr("width", x.bandwidth())
      .attr("height", y.bandwidth())
      .attr("rx", 1)
      // Empty cells get hatched paper, never a colour — a 0% rate and "no
      // employees here" are different facts and must not look alike.
      .attr("fill", (c) => (c.rate === null ? "#f2efe9" : colour(c.rate)))
      .attr("stroke", (c) => (c.rate === null ? ink.hairline : "none"))
      .style("cursor", "pointer")
      .on("mouseenter", (event: MouseEvent, c) =>
        tip.show(event, `${c.row}`, [
          { key: "Income band", value: c.column },
          { key: "Attrition rate", value: c.rate === null ? "no employees" : percent(c.rate) },
          { key: "Group size", value: count(c.total) },
        ])
      )
      .on("mousemove", (event: MouseEvent) => tip.move(event))
      .on("mouseleave", () => tip.hide());

    g.selectAll("text.cell-label")
      .data(cells.filter((c) => c.rate !== null && c.total >= 5))
      .join("text")
      .attr("class", "cell-label")
      .attr("x", (c) => (x(c.column) ?? 0) + x.bandwidth() / 2)
      .attr("y", (c) => (y(c.row) ?? 0) + y.bandwidth() / 2 + 3.5)
      .attr("text-anchor", "middle")
      .attr("font-size", 9.5)
      .attr("fill", (c) => ((c.rate ?? 0) > max * 0.55 ? "#ffffff" : ink.base))
      .text((c) => d3.format(".0f")(c.rate ?? 0));

    return () => tip.hide();
  }, [cells, columns, rows, height]);

  return (
    <div className="w-full overflow-x-auto">
      <svg
        ref={ref}
        className="chart"
        role="img"
        aria-label={label}
        width="100%"
        viewBox={`0 0 ${WIDTH} ${height}`}
        preserveAspectRatio="xMidYMid meet"
        style={{ display: "block", height: "auto", minWidth: 640 }}
      />
    </div>
  );
};

export default Heatmap;
```

- [ ] **Step 2: Typecheck**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add src/components/charts/Heatmap.tsx
git commit -m "feat: add Heatmap chart primitive"
```

---

### Task 11: DonutStat and the metrics band

**Files:**
- Create: `src/components/charts/DonutStat.tsx`, `src/components/SummaryStats.tsx`

- [ ] **Step 1: Create `src/components/charts/DonutStat.tsx`**

```tsx
"use client";

import React, { useEffect, useRef } from "react";
import * as d3 from "d3";
import { status } from "@/lib/chart";
import { count, percent } from "@/lib/format";

interface DonutStatProps {
  left: number;
  stayed: number;
}

const SIZE = 220;

const DonutStat: React.FC<DonutStatProps> = ({ left, stayed }) => {
  const ref = useRef<SVGSVGElement>(null);
  const rate = (left / (left + stayed)) * 100;

  useEffect(() => {
    if (!ref.current) return;

    const svg = d3.select(ref.current);
    svg.selectAll("*").remove();

    const radius = SIZE / 2;
    const g = svg.append("g").attr("transform", `translate(${radius},${radius})`);

    const slices = [
      { key: "Left", value: left, fill: status.left },
      { key: "Stayed", value: stayed, fill: status.stayed },
    ];

    const pie = d3
      .pie<(typeof slices)[number]>()
      .value((d) => d.value)
      .sort(null)
      .startAngle(0);

    const arc = d3
      .arc<d3.PieArcDatum<(typeof slices)[number]>>()
      .innerRadius(radius * 0.68)
      .outerRadius(radius * 0.98)
      .cornerRadius(1);

    g.selectAll("path")
      .data(pie(slices))
      .join("path")
      .attr("fill", (d) => d.data.fill)
      .transition()
      .duration(750)
      .ease(d3.easeCubicOut)
      .attrTween("d", function (d) {
        const i = d3.interpolate({ ...d, endAngle: d.startAngle }, d);
        return (t) => arc(i(t)) ?? "";
      });

    g.append("text")
      .attr("text-anchor", "middle")
      .attr("y", -2)
      .attr("font-size", 30)
      .attr("font-weight", 500)
      .attr("letter-spacing", "-0.02em")
      .attr("fill", "#16181d")
      .style("font-variant-numeric", "tabular-nums")
      .text(percent(rate));

    g.append("text")
      .attr("text-anchor", "middle")
      .attr("y", 18)
      .attr("font-size", 10.5)
      .attr("letter-spacing", "0.14em")
      .attr("fill", "#9a9ea6")
      .text("ATTRITION");
  }, [left, stayed, rate]);

  return (
    <div className="flex flex-col items-center gap-4 sm:flex-row sm:gap-8">
      <svg
        ref={ref}
        className="chart"
        role="img"
        aria-label={`Attrition rate ${percent(rate)}`}
        width={SIZE}
        height={SIZE}
        viewBox={`0 0 ${SIZE} ${SIZE}`}
        style={{ flexShrink: 0 }}
      />
      <dl className="flex flex-col gap-4">
        <div>
          <dt className="eyebrow mb-1.5">Left the organisation</dt>
          <dd className="stat-figure text-negative">{count(left)}</dd>
        </div>
        <div>
          <dt className="eyebrow mb-1.5">Stayed</dt>
          <dd className="stat-figure text-ink">{count(stayed)}</dd>
        </div>
      </dl>
    </div>
  );
};

export default DonutStat;
```

- [ ] **Step 2: Create `src/components/SummaryStats.tsx`**

The `gap-px` over a border-coloured background trick is from the reference — it draws the hairline grid without per-cell rules, staying correct at every breakpoint.

```tsx
import React from "react";
import type { Summary } from "@/lib/attrition";
import { count, percent, usd } from "@/lib/format";

interface StatProps {
  label: string;
  value: string;
  detail?: string;
  tone?: "neutral" | "negative";
  unit?: string;
}

const toneClass = { neutral: "text-ink", negative: "text-negative" } as const;

const Stat: React.FC<StatProps> = ({ label, value, detail, tone = "neutral", unit }) => (
  <div className="flex flex-col gap-2.5 bg-card px-5 py-5">
    <span className="eyebrow">
      {label}
      {unit && <span className="ml-1.5 text-ink-faint">{unit}</span>}
    </span>
    <span className={`stat-figure whitespace-nowrap ${toneClass[tone]}`}>{value}</span>
    <span className="h-4 truncate text-xs text-ink-faint tnum">{detail ?? ""}</span>
  </div>
);

const SummaryStats: React.FC<{ summary: Summary }> = ({ summary }) => (
  <div className="grid grid-cols-1 gap-px overflow-hidden rounded border border-border bg-border sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
    <Stat label="Employees" value={count(summary.total)} detail="records analysed" />
    <Stat
      label="Left"
      value={count(summary.left)}
      detail={`${percent(summary.rate)} of headcount`}
      tone="negative"
    />
    <Stat label="Attrition Rate" value={percent(summary.rate)} detail="all departments" tone="negative" />
    <Stat label="Average Age" value={summary.avgAge.toFixed(1)} detail="years" />
    <Stat label="Average Income" unit="USD" value={usd(summary.avgIncome)} detail="per month" />
    <Stat label="Average Tenure" value={summary.avgTenure.toFixed(1)} detail="years at company" />
  </div>
);

export default SummaryStats;
```

- [ ] **Step 3: Typecheck**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 4: Commit**

```bash
git add src/components/charts/DonutStat.tsx src/components/SummaryStats.tsx
git commit -m "feat: add donut stat and summary metrics band"
```

---

### Task 12: Panel wrapper and nav

**Files:**
- Create: `src/components/Panel.tsx`, `src/components/Nav.tsx`

- [ ] **Step 1: Create `src/components/Panel.tsx`**

```tsx
import React from "react";

interface PanelProps {
  title: string;
  note?: string;
  /** The written finding, shown beneath the chart. */
  finding?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

const Panel: React.FC<PanelProps> = ({ title, note, finding, children, className = "" }) => (
  <section className={`card-flat flex flex-col ${className}`}>
    <header className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b border-border px-5 py-4">
      <h3 className="text-[15px] font-medium tracking-[-0.01em] text-ink">{title}</h3>
      {note && <p className="text-xs text-ink-faint">{note}</p>}
    </header>
    <div className="flex-1 p-5">{children}</div>
    {finding && (
      <footer className="border-t border-border px-5 py-4">
        <p className="text-sm leading-relaxed text-ink-muted">{finding}</p>
      </footer>
    )}
  </section>
);

export default Panel;
```

- [ ] **Step 2: Create `src/components/Nav.tsx`**

```tsx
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
  <nav className="sticky top-0 z-40 border-b border-border bg-paper/85 backdrop-blur">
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
```

- [ ] **Step 3: Commit**

```bash
git add src/components/Panel.tsx src/components/Nav.tsx
git commit -m "feat: add panel wrapper and sticky nav"
```

---

### Task 13: Compose the page

Fifteen panels across four sections, plus findings, recommendations, and method. The findings text carries the three corrections from the spec.

**Files:**
- Create: `src/app/page.tsx`

- [ ] **Step 1: Implement**

```tsx
"use client";

import React, { useEffect, useMemo, useState } from "react";
import { loadEmployees, ORDER, type Employee } from "@/lib/csv-loader";
import {
  summarise,
  rateBy,
  splitBy,
  crosstab,
  INCOME_BANDS,
} from "@/lib/attrition";
import { compact, percent } from "@/lib/format";
import Nav from "@/components/Nav";
import Panel from "@/components/Panel";
import SummaryStats from "@/components/SummaryStats";
import DonutStat from "@/components/charts/DonutStat";
import RateBar from "@/components/charts/RateBar";
import DistributionHistogram from "@/components/charts/DistributionHistogram";
import Heatmap from "@/components/charts/Heatmap";

const CSV_PATH = `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/hr-attrition.csv`;

export default function Home() {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadEmployees(CSV_PATH)
      .then(setEmployees)
      .catch(() => setError("Failed to load the dataset."))
      .finally(() => setLoading(false));
  }, []);

  const s = useMemo(() => (employees.length ? summarise(employees) : null), [employees]);

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-paper">
        <div className="flex flex-col items-center gap-4">
          <div className="h-5 w-5 animate-spin rounded-full border border-border-strong border-t-ink" />
          <p className="eyebrow">Loading dataset</p>
        </div>
      </main>
    );
  }

  if (error || !s) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-paper px-6">
        <div className="card-flat max-w-sm px-6 py-6 text-center">
          <p className="eyebrow mb-2 text-negative">Error</p>
          <p className="text-sm text-ink-muted">{error ?? "No data available."}</p>
        </div>
      </main>
    );
  }

  const base = s.rate;
  const age = splitBy(employees, "Age");
  const income = splitBy(employees, "MonthlyIncome");
  const distance = splitBy(employees, "DistanceFromHome");

  return (
    <main className="min-h-screen bg-paper">
      <header className="border-b border-border bg-card">
        <div className="mx-auto flex max-w-[1240px] flex-wrap items-end justify-between gap-x-8 gap-y-4 px-6 py-8 lg:px-10 lg:py-10">
          <div>
            <p className="eyebrow mb-3">Human Resources Analytics</p>
            <h1 className="text-[28px] font-medium leading-tight tracking-[-0.03em] text-ink lg:text-[34px]">
              Employee Attrition Analysis
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-ink-muted">
              Which employees leave this organisation, and what separates them from the
              ones who stay.
            </p>
          </div>
          <dl className="flex gap-8">
            <div>
              <dt className="eyebrow mb-1.5">Records</dt>
              <dd className="text-sm tnum text-ink">{s.total.toLocaleString()}</dd>
            </div>
            <div>
              <dt className="eyebrow mb-1.5">Features</dt>
              <dd className="text-sm tnum text-ink">32</dd>
            </div>
            <div>
              <dt className="eyebrow mb-1.5">Author</dt>
              <dd className="text-sm text-ink">Emmanuel Bett</dd>
            </div>
          </dl>
        </div>
      </header>

      <Nav />

      <div className="mx-auto max-w-[1240px] px-6 py-10 lg:px-10 lg:py-12">
        {/* Summary ---------------------------------------------------- */}
        <section id="summary" className="mb-12 scroll-mt-20">
          <h2 className="eyebrow mb-4">Summary</h2>
          <SummaryStats summary={s} />
          <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
            <Panel
              title="Overall Attrition"
              note="All 1,470 records"
              finding={`${s.left} of ${s.total} employees left — ${percent(
                s.rate
              )}. HR practitioners typically treat 4–7% as healthy, so this organisation sits well above a comfortable band.`}
            >
              <DonutStat left={s.left} stayed={s.stayed} />
            </Panel>
            <Panel
              title="Attrition by Overtime"
              note="The sharpest single split in the data"
              finding="Employees working overtime leave at 30.5%, roughly triple the 10.4% among those who don't. No other single factor separates the two groups as cleanly."
            >
              <RateBar
                data={rateBy(employees, "OverTime")}
                baseline={base}
                label="Attrition rate by overtime status"
              />
            </Panel>
          </div>
        </section>

        {/* Who leaves ------------------------------------------------- */}
        <section id="who" className="mb-12 scroll-mt-20">
          <h2 className="eyebrow mb-4">Who leaves</h2>
          <div className="grid grid-cols-1 gap-6">
            <Panel
              title="Age Distribution"
              note="Stayed vs left, 24 bins"
              finding="Most of the workforce sits between 30 and 40. Attrition falls steadily as age rises — the youngest employees leave at markedly higher rates than the oldest."
            >
              <DistributionHistogram
                stayed={age.stayed}
                left={age.left}
                xLabel="Age (years)"
                label="Age distribution by attrition status"
              />
            </Panel>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <Panel
                title="By Department"
                finding="Sales loses one in five. Research & Development, the largest department, is the most stable at 13.8%."
              >
                <RateBar
                  data={rateBy(employees, "Department")}
                  baseline={base}
                  label="Attrition rate by department"
                />
              </Panel>
              <Panel
                title="By Gender"
                finding="Men leave at 17.0% against 14.8% for women — a 2.2 point gap. The organisation employs more men overall, so raw counts overstate this difference."
              >
                <RateBar
                  data={rateBy(employees, "Gender")}
                  baseline={base}
                  label="Attrition rate by gender"
                />
              </Panel>
            </div>

            <Panel
              title="By Job Role"
              note="Nine roles, ranked"
              finding="Sales Representatives leave at 39.8% — nearly two and a half times the company rate, and sixteen times the rate among Research Directors."
            >
              <RateBar
                data={rateBy(employees, "JobRole")}
                baseline={base}
                orientation="horizontal"
                label="Attrition rate by job role"
              />
            </Panel>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <Panel
                title="By Job Level"
                note="Entry through executive"
                finding="Entry-Level staff leave at 26.3%, falling to 4.7% at Senior-Level. Seniority is among the strongest gradients in the data."
              >
                <RateBar
                  data={rateBy(employees, "JobLevel", ORDER.JobLevel)}
                  baseline={base}
                  orientation="horizontal"
                  label="Attrition rate by job level"
                />
              </Panel>
              <Panel
                title="By Education Field"
                finding="Human Resources (25.9%), Technical Degree (24.2%) and Marketing (22.0%) backgrounds show the highest attrition."
              >
                <RateBar
                  data={rateBy(employees, "EducationField")}
                  baseline={base}
                  orientation="horizontal"
                  label="Attrition rate by education field"
                />
              </Panel>
            </div>

            <Panel
              title="By Education Level"
              note="Ordered lowest to highest"
              finding="Attrition broadly falls as education rises, from 18.2% among Students to 10.4% among Postgraduates — though the trend is not perfectly monotonic."
            >
              <RateBar
                data={rateBy(employees, "Education", ORDER.Education)}
                baseline={base}
                label="Attrition rate by education level"
              />
            </Panel>
          </div>
        </section>

        {/* Why they leave --------------------------------------------- */}
        <section id="why" className="mb-12 scroll-mt-20">
          <h2 className="eyebrow mb-4">Why they leave</h2>
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <Panel
              title="Environment Satisfaction"
              note="Ordered lowest to highest"
              finding="Employees who rated their environment 'Not Satisfied' leave at 25.4%, against 13.5% among the very satisfied."
            >
              <RateBar
                data={rateBy(employees, "EnvironmentSatisfaction", ORDER.EnvironmentSatisfaction)}
                baseline={base}
                label="Attrition rate by environment satisfaction"
              />
            </Panel>
            <Panel
              title="Job Satisfaction"
              note="Ordered lowest to highest"
              finding="A clean gradient: 22.8% among the least satisfied down to 11.3% among the most."
            >
              <RateBar
                data={rateBy(employees, "JobSatisfaction", ORDER.JobSatisfaction)}
                baseline={base}
                label="Attrition rate by job satisfaction"
              />
            </Panel>
            <Panel
              title="Work-Life Balance"
              note="Ordered lowest to highest"
              finding="'Bad' balance carries by far the highest attrition at 31.2%. The trend then reverses at the top: 'Best' (17.6%) exceeds 'Better' (14.2%), so more balance is not uniformly better here."
            >
              <RateBar
                data={rateBy(employees, "WorkLifeBalance", ORDER.WorkLifeBalance)}
                baseline={base}
                label="Attrition rate by work-life balance"
              />
            </Panel>
            <Panel
              title="Performance Rating"
              note="No signal — see Method"
              finding="Outstanding performers leave at 16.4% against 16.1% for Above Expectations: a 0.3 point difference that is indistinguishable from noise. The source data contains no low ratings at all, so this factor cannot support any conclusion about losing top talent."
            >
              <RateBar
                data={rateBy(employees, "PerformanceRating", ORDER.PerformanceRating)}
                baseline={base}
                label="Attrition rate by performance rating"
              />
            </Panel>
          </div>
        </section>

        {/* Pay & commute ---------------------------------------------- */}
        <section id="pay" className="mb-12 scroll-mt-20">
          <h2 className="eyebrow mb-4">Pay &amp; commute</h2>
          <div className="grid grid-cols-1 gap-6">
            <Panel
              title="Monthly Income Distribution"
              note="Stayed vs left"
              finding="Most employees earn under $10,000 a month. Attrition concentrates heavily in the lowest income bands and thins out as pay rises."
            >
              <DistributionHistogram
                stayed={income.stayed}
                left={income.left}
                format={(v) => `$${compact(v)}`}
                xLabel="Monthly income (USD)"
                label="Monthly income distribution by attrition status"
              />
            </Panel>

            <Panel
              title="Distance From Home"
              note="Stayed vs left"
              finding="Leavers live farther out on average — about 10.6 km against 8.9 km — though the distributions overlap heavily, so distance alone separates the groups only weakly."
            >
              <DistributionHistogram
                stayed={distance.stayed}
                left={distance.left}
                xLabel="Distance from home (km)"
                bins={15}
                label="Distance from home distribution by attrition status"
              />
            </Panel>

            <Panel
              title="Job Role by Income Band"
              note="Cell shows attrition rate %; hatched cells have no employees"
              finding="The lowest-paid bands within Laboratory Technician, Sales Representative and Research Scientist carry the heaviest attrition, which is where the role and pay effects compound."
            >
              <Heatmap
                cells={crosstab(employees, "JobRole", "MonthlyIncome", INCOME_BANDS)}
                columns={INCOME_BANDS.map((b) => b.label)}
                label="Attrition rate by job role and monthly income band"
              />
            </Panel>
          </div>
        </section>

        {/* Findings & recommendations --------------------------------- */}
        <section id="findings" className="mb-12 scroll-mt-20">
          <h2 className="eyebrow mb-4">Findings &amp; recommendations</h2>
          <div className="card-flat grid grid-cols-1 gap-px bg-border md:grid-cols-2">
            <div className="bg-card px-5 py-6">
              <h3 className="mb-4 text-[15px] font-medium tracking-[-0.01em] text-ink">
                What the data shows
              </h3>
              <ul className="flex flex-col gap-2.5 text-sm leading-relaxed text-ink-muted">
                <li>Overall attrition is 16.1% — well above the 4–7% considered healthy.</li>
                <li>Overtime is the sharpest divider: 30.5% against 10.4%.</li>
                <li>
                  Attrition falls as job level, income, age and education rise. Entry-Level
                  staff leave at 26.3%.
                </li>
                <li>
                  Sales Representatives, Laboratory Technicians and Human Resources staff
                  leave most; Research Directors least.
                </li>
                <li>
                  Low environment and job satisfaction both track higher attrition, cleanly
                  and monotonically.
                </li>
                <li>
                  Performance rating shows no usable signal, and the data contains no low
                  ratings to compare against.
                </li>
              </ul>
            </div>
            <div className="bg-card px-5 py-6">
              <h3 className="mb-4 text-[15px] font-medium tracking-[-0.01em] text-ink">
                What might be done
              </h3>
              <ul className="flex flex-col gap-2.5 text-sm leading-relaxed text-ink-muted">
                <li>
                  Review salary structure at the lowest bands, where attrition concentrates.
                </li>
                <li>
                  Manage overtime actively — cap it, compensate it fairly, and keep it
                  voluntary.
                </li>
                <li>
                  Build career progression for entry-level staff, the group leaving fastest.
                </li>
                <li>
                  Act on environment and job satisfaction feedback rather than only
                  collecting it.
                </li>
                <li>
                  Offer flexible or remote arrangements to employees with long commutes.
                </li>
                <li>
                  Focus retention effort on Sales and Laboratory roles, where rates are
                  highest.
                </li>
              </ul>
            </div>
          </div>
        </section>

        {/* Method ----------------------------------------------------- */}
        <section id="method" className="scroll-mt-20">
          <h2 className="eyebrow mb-4">Method &amp; limitations</h2>
          <div className="card-flat px-5 py-6">
            <ul className="flex flex-col gap-3 text-sm leading-relaxed text-ink-muted">
              <li>
                <span className="text-ink">This is IBM&apos;s fictional dataset.</span> It was
                synthesised by IBM data scientists as a teaching set, not collected from a
                real workforce. Everything here demonstrates analytical method; none of it is
                a claim about a real organisation.
              </li>
              <li>
                <span className="text-ink">Descriptive, not causal.</span> Every figure is a
                rate difference between groups. Nothing here establishes that a factor causes
                attrition, and confounding is unaddressed — job role, income and job level in
                particular move together.
              </li>
              <li>
                <span className="text-ink">Performance rating has only two levels</span> (3
                and 4) in the source. No employee carries a low rating, so that comparison has
                no low-performer group to contrast against.
              </li>
              <li>
                <span className="text-ink">Ordinal labels are assumed.</span> The source
                encodes satisfaction, education and job level as bare integers with no legend.
                The labels used here are a reasonable interpretation, not documented ground
                truth.
              </li>
              <li>
                <span className="text-ink">Three columns were dropped.</span>{" "}
                <code className="font-mono text-xs">EmployeeCount</code>,{" "}
                <code className="font-mono text-xs">Over18</code> and{" "}
                <code className="font-mono text-xs">StandardHours</code> are constant across
                all 1,470 rows.
              </li>
            </ul>
          </div>
        </section>
      </div>

      <footer className="border-t border-border">
        <div className="mx-auto flex max-w-[1240px] flex-wrap items-center justify-between gap-4 px-6 py-8 lg:px-10">
          <p className="text-xs text-ink-faint">
            Analysis by Emmanuel Bett. Rates computed in-browser from the source CSV; no
            figure on this page is hardcoded.
          </p>
          <a
            href="https://github.com/Emmanuelbett67/HR-employee-Attrition-Analysis"
            target="_blank"
            rel="noreferrer"
            className="text-xs text-ink-muted transition-colors hover:text-ink"
          >
            Notebook &amp; source ↗
          </a>
        </div>
      </footer>
    </main>
  );
}
```

- [ ] **Step 2: Wire `NEXT_PUBLIC_BASE_PATH` in `next.config.mjs`**

The CSV is fetched at runtime, so it needs the basePath prefix that `next/image` and `<Link>` get automatically. Add to the `nextConfig` object:

```js
  env: { NEXT_PUBLIC_BASE_PATH: basePath },
```

- [ ] **Step 3: Run the dev server and check**

Run: `npm run dev`
Open `http://localhost:3000`. Expected: spinner briefly, then the full report. Confirm the metrics band reads 1,470 / 237 / 16.1%, and that hovering a bar shows a tooltip.

- [ ] **Step 4: Commit**

```bash
git add src/app/page.tsx next.config.mjs
git commit -m "feat: compose the attrition report page"
```

---

### Task 14: Responsive and build verification

- [ ] **Step 1: Check the three breakpoints**

With `npm run dev` running, use browser devtools at 375px, 768px, and 1440px.

Expected at 375px: no horizontal scroll on `<body>`; charts scroll inside their own wrappers; the metrics band stacks to one column; nav links wrap.

Fix any panel whose chart forces body-level overflow by confirming its wrapper has `overflow-x-auto` and the SVG has a `minWidth`.

- [ ] **Step 2: Full check**

```bash
npm test
npx tsc --noEmit
npm run build
```

Expected: tests pass; no type errors; build completes and writes `out/`.

- [ ] **Step 3: Verify the export**

```bash
ls out/index.html out/hr-attrition.csv
```

Expected: both exist.

- [ ] **Step 4: Commit any fixes**

```bash
git add -A
git commit -m "fix: responsive and build corrections"
```

---

### Task 15: Deploy

**Files:**
- Create: `.github/workflows/gh-pages.deploy.yml`

- [ ] **Step 1: Create the workflow**

```yaml
name: Deploy to GitHub Pages

on:
  push:
    branches: [main]
  workflow_dispatch:

permissions:
  contents: read
  pages: write
  id-token: write

concurrency:
  group: "pages"
  cancel-in-progress: false

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 20
          cache: "npm"
      - run: npm ci
      - run: npm test
      - run: npm run build
      - run: touch ./out/.nojekyll
      - uses: actions/configure-pages@v5
      - uses: actions/upload-pages-artifact@v3
        with:
          path: ./out
  deploy:
    needs: build
    runs-on: ubuntu-latest
    environment:
      name: github-pages
      url: ${{ steps.deployment.outputs.page_url }}
    steps:
      - id: deployment
        uses: actions/deploy-pages@v4
```

- [ ] **Step 2: Commit**

```bash
git add .github/workflows/gh-pages.deploy.yml
git commit -m "ci: add GitHub Pages deploy workflow"
```

- [ ] **Step 3: Enable Pages**

In the GitHub repo: Settings → Pages → Source → **GitHub Actions**. This is a manual step; the workflow fails without it.

- [ ] **Step 4: Update `README.md`**

Add above the existing Objectives section:

```markdown
## Live report

**https://emmanuelbett67.github.io/HR-employee-Attrition-Analysis/**

An interactive D3 report built from the analysis notebook. Every figure is computed
in-browser from `public/hr-attrition.csv` — nothing is hardcoded.

Built with Next.js, TypeScript, Tailwind CSS and D3. Run locally with `npm install && npm run dev`.

> The dataset is IBM's fictional HR teaching set, not real employee records. See the
> Method section of the report for full limitations.
```

- [ ] **Step 5: Commit**

```bash
git add README.md
git commit -m "docs: link the live report from the README"
```

---

## Verification Checklist

- [ ] `npm test` passes (17 tests: 7 in `csv-loader.test.ts`, 10 in `attrition.test.ts`)
- [ ] `npx tsc --noEmit` reports no errors
- [ ] `npm run build` completes and writes `out/`
- [ ] Metrics band reads 1,470 employees / 237 left / 16.1%
- [ ] Ordinal panels (work-life balance, satisfaction, education, job level) read low→high, **not** rank-sorted — the work-life-balance reversal must be visible
- [ ] Every panel shows a baseline reference line at 16.1%
- [ ] Tooltips appear on hover and flip near the viewport edge
- [ ] No body-level horizontal scroll at 375px
- [ ] Method section states the fictional-dataset caveat
