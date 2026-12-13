export interface YearMonth {
  year: number;
  month: number;
}

export function getPreviousMonth(year: number, month: number): YearMonth {
  if (month === 1) {
    return { year: year - 1, month: 12 };
  }
  return { year, month: month - 1 };
}
