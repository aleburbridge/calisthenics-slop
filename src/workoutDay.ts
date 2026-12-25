// Construct local clock times so the cutoff stays at 3 a.m. across DST changes.
const resetHour = 3;

export function workoutDayStart(date: Date, offset = 0): Date {
  const day = date.getDate() - (date.getHours() < resetHour ? 1 : 0);
  return new Date(date.getFullYear(), date.getMonth(), day + offset, resetHour);
}

export function workoutMonthStart(year: number, month: number): Date {
  return new Date(year, month, 1, resetHour);
}

export function workoutDayNumber(date: Date): number {
  const start = workoutDayStart(date);
  // Adjacent workout days can be 23 or 25 hours apart.
  return Date.UTC(start.getFullYear(), start.getMonth(), start.getDate()) / 86_400_000;
}
