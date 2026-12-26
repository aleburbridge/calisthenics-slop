import { workoutDayStart } from './workoutDay.ts';
import { setDisplayString, type WorkoutLog } from './types.ts';

const sessionLimit = 5;

// Fetch through the first older day so a page boundary never cuts a workout short.
export async function loadSessionLogs(
  fetchPage: (offset: number, size: number) => Promise<WorkoutLog[] | null>,
  scope: 'last' | 'recent' | 'month' = 'recent',
) {
  const pageSize = 50;
  const dayLimit = scope === 'last' ? 1 : sessionLimit;
  const logs: WorkoutLog[] = [];
  const days = new Set<number>();
  while (scope === 'month' || days.size <= dayLimit) {
    const page = await fetchPage(logs.length, pageSize);
    if (!page) break;
    logs.push(...page);
    if (page.length < pageSize) break;
    if (scope !== 'month') {
      for (const log of page) days.add(workoutDayStart(new Date(log.logged_at)).getTime());
    }
  }
  return logs;
}

export function summarizeSets(logs: readonly WorkoutLog[], { showSingleSet = false } = {}) {
  const groups = new Map<string, { count: number; notes: string[] }>();
  // Logs arrive newest first. Show the groups and notes in workout order.
  for (let i = logs.length - 1; i >= 0; i--) {
    const log = logs[i];
    const value = setDisplayString(log);
    const group = groups.get(value) ?? { count: 0, notes: [] };
    group.count += log.sets_completed ?? 1;
    if (log.notes) group.notes.push(log.notes);
    groups.set(value, group);
  }
  return Array.from(groups, ([value, { count, notes }]) => ({
    value: showSingleSet || count > 1 || groups.size > 1 ? `${count} × ${value}` : value,
    notes: notes.join(' · '),
  }));
}

export function lastWorkout(logs: readonly WorkoutLog[], today: Date) {
  const exercises = new Map<string, WorkoutLog[]>();
  let date: Date | undefined;
  // Both guest and cloud logs are newest first. Skip today's workout in progress.
  for (const log of logs) {
    const time = new Date(log.logged_at);
    if (time >= today) continue;
    date ??= workoutDayStart(time);
    if (time < date) break;
    const entries = exercises.get(log.progression_id) ?? [];
    entries.push(log);
    exercises.set(log.progression_id, entries);
  }
  if (!date) return null;
  return {
    date,
    exercises: Array.from(exercises, ([progressionId, entries]) => ({
      progressionId,
      sets: summarizeSets(entries, { showSingleSet: true }).map(set => set.value),
    })),
  };
}

export function recentSessions(logs: WorkoutLog[], progressionId: string) {
  const days = new Map<number, WorkoutLog[]>();
  for (const log of logs) {
    if (log.progression_id !== progressionId) continue;
    const day = workoutDayStart(new Date(log.logged_at)).getTime();
    const entries = days.get(day);
    if (entries) {
      entries.push(log);
    } else {
      if (days.size === sessionLimit) break;
      days.set(day, [log]);
    }
  }
  return Array.from(days, ([day, entries]) => ({
    date: new Date(day),
    sets: summarizeSets(entries),
  }));
}
