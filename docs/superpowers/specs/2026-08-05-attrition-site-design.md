# HR Employee Attrition Analysis — Website Design

**Date:** 2026-08-05
**Author:** Emmanuel Bett (with Claude)
**Status:** Approved

## Goal

Publish the existing `HR Employee Attrition Data Analysis.ipynb` as an interactive web
report. The notebook contains 15 exploratory analyses over 1,470 employee records but is
only readable as a `.ipynb` file or a PDF. The site makes the analysis browsable,
interactive, and linkable.

## Visual reference

The site adopts the design system of
[mpesad3js](https://github.com/Emmanuelbett67/mpesad3js) verbatim — same author, same
deploy target, same stack. Tokens are copied, not reinterpreted, so the two sites read as
siblings.

| Token | Value |
|---|---|
| `--paper` / `--background` | `40 20% 98.5%` (warm paper, not white) |
| `--ink` | `220 15% 9%` |
| `--ink-muted` | `220 6% 42%` |
| `--ink-faint` | `220 6% 62%` |
| `--border` | `38 12% 89%` |
| `--border-strong` | `38 10% 80%` |
| `--positive` | `162 78% 24%` |
| `--negative` | `12 62% 42%` |
| `--radius` | `0.25rem` |

Carried over unchanged: Inter + JetBrains Mono via `next/font/google`; tabular numerals on
all figures (`.tnum`); the `.eyebrow` label (11px, uppercase, `0.14em` tracking); the
`.card-flat` panel (hairline border, **no shadow** — depth comes from spacing); the `.chart`
D3 furniture block, including dropped axis spines, gridline-carried structure, and the dark
`.chart-tooltip` with its 120ms fade.

From [bettdev](https://bettdev.vercel.app/) the site takes only its editorial posture:
evidence stated plainly, nothing rounded up. Concretely, this means every panel carries its
finding as prose and the Method section states limitations rather than hiding them.

**Deviation from the reference:** `next.config.mjs` sets
`typescript.ignoreBuildErrors: true`. This spec drops it — it lets type errors ship
silently.

## Stack

Next.js 14.2.5, TypeScript, Tailwind CSS 3.4, D3 7.9, PapaParse. Static export
(`output: "export"`), deployed to GitHub Pages by GitHub Actions. Light theme only, matching
the reference.

`next.config.mjs` derives `basePath` and `assetPrefix` from `GITHUB_REPOSITORY` at build
time, so the config is portable and needs no repo-specific edits. Target URL:
`https://emmanuelbett67.github.io/HR-employee-Attrition-Analysis/`.

## Data

The notebook read `C:\Users\eyego\Downloads\HR-Employee-Attrition-Data.csv`, which is not
present in this repo or on the current machine. The site ships the equivalent public IBM
dataset at `public/hr-attrition.csv` — 1,470 rows × 35 columns, verified column-for-column
against the notebook.

Parsed client-side with PapaParse. Every figure on the site is computed in the browser from
this CSV; nothing is hardcoded. This keeps the site reproducible from source and makes the
charts genuinely interactive.

### Categorical mappings

Applied at load, from the notebook's stated assumptions:

| Column | 1 | 2 | 3 | 4 | 5 |
|---|---|---|---|---|---|
| `Education` | Student | Diploma | Undergraduate | Graduate | Postgraduate |
| `EnvironmentSatisfaction` | Not Satisfied | Somewhat Satisfied | Satisfied | Very Satisfied | — |
| `JobLevel` | Entry-Level | Junior-Level | Mid-Senior Level | Senior-Level | Executive Level |
| `JobSatisfaction` | Not Satisfied | Somewhat Satisfied | Satisfied | Very Satisfied | — |
| `JobInvolvement` | Low | Medium | High | Very High | — |
| `WorkLifeBalance` | Bad | Good | Better | Best | — |
| `PerformanceRating` | Needs Improvement | Met Expectations | Above Expectations | Outstanding | — |

`EmployeeCount`, `Over18`, and `StandardHours` are constant across all 1,470 rows and are
dropped at load.

### Verified figures

Computed against the shipped CSV. These are the expected values; a test asserts the
headline set.

- 1,470 employees; 237 left; **16.1%** attrition rate
- Average age 36.9; average monthly income $6,503; average distance from home 9.2 km;
  average tenure 7.0 years
- Overtime: **30.5%** vs 10.4% — the single sharpest split in the data
- Department: Sales 20.6% · Human Resources 19.0% · Research & Development 13.8%
- Job role: Sales Representative 39.8% · Laboratory Technician 23.9% · Human Resources 23.1%
  (down to Research Director 2.5%)
- Job level: Entry-Level 26.3%, falling to 4.7% at Senior-Level
- Environment satisfaction: Not Satisfied 25.4% vs Very Satisfied 13.5%
- Job satisfaction: Not Satisfied 22.8% vs Very Satisfied 11.3%
- Education field: Human Resources 25.9% · Technical Degree 24.2% · Marketing 22.0%
- Gender: Male 17.0% vs Female 14.8%

## Architecture

Ten of the notebook's analyses share one shape — *attrition rate by category*. Building ten
bespoke charts would create ten places for a bug to hide. Instead the site is four chart
primitives plus configuration.

```
public/hr-attrition.csv           1,470 rows
src/lib/csv-loader.ts             PapaParse → typed Employee[]; applies mappings, drops constants
src/lib/attrition.ts              all aggregation: rateBy(), distribution(), crosstab()
src/lib/format.ts                 number, percent, currency formatting
src/lib/tooltip.ts                shared D3 tooltip attach/detach
src/components/charts/            the four primitives
src/components/panels/            thin wrappers: select data, pass to primitive, render finding
src/app/page.tsx                  composition only
```

The boundary that matters: **`lib/attrition.ts` computes, `components/charts/` draws, and
neither knows about the other's concerns.** Aggregation functions take `Employee[]` and
return plain arrays; chart primitives take those arrays and know nothing about attrition
semantics. Panels are the only place the two meet, and each is small enough to read at a
glance.

### Chart primitives

**`RateBar`** — attrition rate by category, sorted descending, with a dashed reference line
at the 16.1% company baseline so each panel is self-anchoring without cross-referencing.
Renders horizontally for job role, education field, and job level (long labels); vertically
for department, education, environment satisfaction, job satisfaction, work-life balance,
overtime, gender, and performance rating. Eleven panels in total.

**`DistributionHistogram`** — overlapping stayed/left distributions with a shared x-scale.
Powers age, monthly income, and distance from home.

The notebook plotted distance from home as two group means. A distribution is used instead:
it reuses an existing primitive and shows the spread that a pair of means hides, while
supporting the same conclusion (leavers live farther out).

**`Heatmap`** — job role × monthly-income band, cells shaded by attrition rate. Carries over
the notebook's most sophisticated visualization.

**`DonutStat`** — the headline 16.1% split for the summary band.

### Chart color

`--negative` (`12 62% 42%`, muted brick) for *left*; ink grey for *stayed*; the neutral ink
ladder (`--chart-2` … `--chart-5`) for multi-category ramps. The notebook's `#E42D2E` /
`#344F9E` are deliberately not carried over — they are too saturated for the paper surface
and would fight the hairline system.

## Page structure

Single page. Sticky top nav with section anchors, plus links to the GitHub repo and the
existing PDF report.

1. **Masthead** — title, eyebrow, and a `<dl>` of dataset facts (records, features, source)
2. **Summary** — metrics band: 1,470 employees · 237 left · 16.1% · avg age 37 · avg income
   $6,503, with the `DonutStat`
3. **Who leaves** — age distribution, department, job role, job level, education, education
   field, gender
4. **Why they leave** — overtime, environment satisfaction, job satisfaction, work-life
   balance, performance rating
5. **Compensation & commute** — monthly income distribution, distance-from-home
   distribution, the job role × income heatmap
6. **Findings** — carried from the notebook, corrected (see below)
7. **Recommendations** — carried from the notebook
8. **Method** — the limitations section below
9. **Footer** — colophon

Each panel renders its finding as one `text-ink-muted` line beneath the chart, drawn from
the notebook's *"Point to note"* commentary. This is the notebook's most valuable asset and
a pure dashboard would discard it.

## Corrections to the notebook

Three claims do not survive recomputation against the source data. The site states the
corrected version.

1. **Performance rating shows no signal.** The notebook concludes leavers "had strong
   performance ratings, indicating a loss of talent and top performers." The actual rates
   are 16.4% (Outstanding) versus 16.1% (Above Expectations) — a 0.3pp difference against a
   16.1% baseline. Further, `PerformanceRating` contains only values 3 and 4; no employee in
   the dataset has a low rating, so the comparison has no low-performer group to contrast
   against. The panel ships with this stated plainly rather than being dropped, because the
   absence of signal is itself worth showing.

2. **Age direction in Key Findings.** The notebook's Key Findings says employees who are
   "low JobLevel, MonthlyIncome, and **older** are more likely to quit," contradicting its
   own Age analysis ("attrition decreases as Age increases"). The age analysis is correct;
   the site uses that direction.

3. **Work-life balance is non-monotonic.** Rates run 31.2% (Bad) → 16.9% (Good) → 14.2%
   (Better) → 17.6% (Best). "Best" is *higher* than "Better". The notebook reports only that
   "Bad" is highest, which is true but incomplete; the site notes the reversal.

## Method section

Stated on the page, not buried:

- **This is IBM's fictional dataset.** It was synthesized by IBM data scientists as a
  teaching set, not collected from a real workforce. The findings demonstrate analytical
  method; they are not claims about any real organization.
- **Descriptive, not causal.** Every figure is a rate difference between groups. Nothing
  here establishes that a factor *causes* attrition, and confounding is unaddressed.
- **`PerformanceRating` has only two levels** (3 and 4) in the source data.
- **Ordinal categories rest on assumed labels.** The 1–5 codes are unlabeled in the source;
  the mappings above are the notebook's reasonable interpretation, not documented ground
  truth.
- **`EmployeeCount`, `Over18`, `StandardHours`** are constant and dropped.

## Testing

- Unit tests on `lib/attrition.ts` aggregations against the verified figures above —
  overall rate, overtime split, department rates, and the constant-column drop.
- A loader test asserting 1,470 rows parse and all seven categorical mappings apply.
- Manual responsive check at 375px, 768px, and 1440px; charts must reflow, not overflow.
- `npm run build` must pass with type checking enabled.

## Out of scope

- Predictive modeling or feature importance — the notebook is exploratory and the site
  stays exploratory
- Cross-filtering between panels
- Dark mode (the reference is light-only)
- Any CMS, backend, or analytics
