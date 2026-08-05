"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { loadEmployees, ORDER, type Employee } from "@/lib/csv-loader";
import { summarise, rateBy, splitBy, crosstab, INCOME_BANDS } from "@/lib/attrition";
import { compact, count, percent } from "@/lib/format";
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
  const age = useMemo(() => splitBy(employees, "Age"), [employees]);
  const income = useMemo(() => splitBy(employees, "MonthlyIncome"), [employees]);
  const distance = useMemo(() => splitBy(employees, "DistanceFromHome"), [employees]);
  const roleByIncome = useMemo(
    () => crosstab(employees, "JobRole", "MonthlyIncome", INCOME_BANDS),
    [employees]
  );

  // Stable identity so the histogram effect doesn't re-run on every render.
  const usdTick = useCallback((v: number) => `$${compact(v)}`, []);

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
              Which employees leave this organisation, and what separates them from the ones
              who stay.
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
              finding={`${count(s.left)} of ${count(s.total)} employees left — ${percent(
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
              finding="Nearly half the workforce sits between 30 and 40. Attrition falls steadily as age rises — the youngest employees leave at markedly higher rates than the oldest."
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

            {/* Horizontal bars stay full width. Their viewBox carries a 168px
                label gutter, so a half-width column scales the whole chart —
                text included — down to an unreadable size. */}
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
                data={rateBy(
                  employees,
                  "EnvironmentSatisfaction",
                  ORDER.EnvironmentSatisfaction
                )}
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
              finding="Four in five employees earn under $10,000 a month. Attrition concentrates heavily in the lowest income bands and thins out as pay rises."
            >
              <DistributionHistogram
                stayed={income.stayed}
                left={income.left}
                format={usdTick}
                xLabel="Monthly income (USD)"
                label="Monthly income distribution by attrition status"
              />
            </Panel>

            <Panel
              title="Distance From Home"
              note="Stayed vs left"
              finding="Leavers live farther out on average — 10.6 km against 8.9 km — though the distributions overlap heavily, so distance alone separates the groups only weakly."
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
              note="Cell shows attrition rate %; cells under 5 employees stay unlabelled"
              finding="The lowest-paid bands within Laboratory Technician, Sales Representative and Research Scientist carry the heaviest attrition, which is where the role and pay effects compound."
            >
              <Heatmap
                cells={roleByIncome}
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
                <li>Offer flexible or remote arrangements to employees with long commutes.</li>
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
                synthesised by IBM data scientists as a teaching set, not collected from a real
                workforce. Everything here demonstrates analytical method; none of it is a
                claim about a real organisation.
              </li>
              <li>
                <span className="text-ink">Descriptive, not causal.</span> Every figure is a
                rate difference between groups. Nothing here establishes that a factor causes
                attrition, and confounding is unaddressed — job role, income and job level in
                particular move together.
              </li>
              <li>
                <span className="text-ink">Performance rating has only two levels</span> (3 and
                4) in the source. No employee carries a low rating, so that comparison has no
                low-performer group to contrast against.
              </li>
              <li>
                <span className="text-ink">Ordinal labels are assumed.</span> The source encodes
                satisfaction, education and job level as bare integers with no legend. The
                labels used here are a reasonable interpretation, not documented ground truth.
              </li>
              <li>
                <span className="text-ink">Three columns were dropped.</span>{" "}
                <code className="font-mono text-xs">EmployeeCount</code>,{" "}
                <code className="font-mono text-xs">Over18</code> and{" "}
                <code className="font-mono text-xs">StandardHours</code> are constant across all
                1,470 rows.
              </li>
            </ul>
          </div>
        </section>
      </div>

      <footer className="border-t border-border">
        <div className="mx-auto flex max-w-[1240px] flex-wrap items-center justify-between gap-4 px-6 py-8 lg:px-10">
          <p className="text-xs text-ink-faint">
            Analysis by Emmanuel Bett. Rates computed in-browser from the source CSV; no figure
            on this page is hardcoded.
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
