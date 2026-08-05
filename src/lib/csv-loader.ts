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
