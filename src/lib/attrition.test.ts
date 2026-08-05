import { describe, it, expect } from "vitest";
import { readFileSync } from "fs";
import path from "path";
import { parseEmployees, ORDER } from "./csv-loader";
import { summarise, rateBy, splitBy, crosstab, INCOME_BANDS } from "./attrition";

const csv = readFileSync(path.resolve(__dirname, "../../public/hr-attrition.csv"), "utf8");
const employees = parseEmployees(csv);

/**
 * Expected values below are quoted to one decimal place, so an exact match can
 * still sit a full half-unit away (17.55 vs "17.6"). The default tolerance
 * clears that half-unit plus float error rather than landing exactly on it.
 */
const near = (actual: number, expected: number, tol = 0.06) =>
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
