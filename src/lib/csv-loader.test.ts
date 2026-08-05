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
