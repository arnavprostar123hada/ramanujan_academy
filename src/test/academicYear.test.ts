import { describe, expect, it } from "vitest";
import { academicYearForDate, matchesAcademicYearScope, uniqueAcademicYears } from "@/lib/finance/academicYear";

describe("academic year finance scoping", () => {
  it("uses the April-to-March academic year boundary", () => {
    expect(academicYearForDate(new Date("2026-12-06T12:00:00"))).toBe("2026-27");
    expect(academicYearForDate(new Date("2027-03-31T12:00:00"))).toBe("2026-27");
    expect(academicYearForDate(new Date("2027-04-01T12:00:00"))).toBe("2027-28");
  });

  it("isolates records by academic year and branch", () => {
    const row = { academic_year: "2026-27", branch_id: "branch-a" };
    expect(matchesAcademicYearScope(row, "2026-27", "branch-a")).toBe(true);
    expect(matchesAcademicYearScope(row, "2025-26", "branch-a")).toBe(false);
    expect(matchesAcademicYearScope(row, "2026-27", "branch-b")).toBe(false);
    expect(matchesAcademicYearScope(row, "2026-27", "All")).toBe(true);
  });

  it("returns unique years in descending order", () => {
    expect(uniqueAcademicYears(["2025-26", "2026-27", "2025-26", null])).toEqual(["2026-27", "2025-26"]);
  });

  it("ignores null and blank academic-year values", () => {
    expect(uniqueAcademicYears([null, undefined, "", "   ", "2026-27"])).toEqual(["2026-27"]);
  });

  it("does not treat an unassigned branch as a specific branch", () => {
    expect(matchesAcademicYearScope(
      { academic_year: "2026-27", branch_id: null },
      "2026-27",
      "branch-a",
    )).toBe(false);
  });
});
