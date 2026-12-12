const millisecondsPerDay = 86_400_000;

export function localDayNumber(date: Date): number {
  // Map the local calendar date to a day number so daylight saving changes don't affect adjacency.
  return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / millisecondsPerDay;
}

export function countWorkoutStreak(days: ReadonlySet<number>, today: number): number {
  let day = days.has(today) ? today : today - 1;
  let streak = 0;
  while (days.has(day)) {
    streak++;
    day--;
  }
  return streak;
}
