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
