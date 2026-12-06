export type AcademicYearScoped = {
  academic_year: string | null;
  branch_id: string | null;
};

export function academicYearForDate(date: Date): string {
  const startYear = date.getMonth() >= 3 ? date.getFullYear() : date.getFullYear() - 1;
  return \`\${startYear}-\${String((startYear + 1) % 100).padStart(2, "0")}\`;
}

export function matchesAcademicYearScope<T extends AcademicYearScoped>(
  row: T,
  academicYear: string,
  branchId: string | "All",
): boolean {
  return row.academic_year === academicYear && (branchId === "All" || row.branch_id === branchId);
}

export function uniqueAcademicYears(values: Array<string | null | undefined>): string[] {
  return [...new Set(values.filter((value): value is string => Boolean(value?.trim())))].sort((a, b) => b.localeCompare(a));
}
