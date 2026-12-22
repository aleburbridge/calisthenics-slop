import { setDisplayString, type WorkoutLog } from './types.ts';

const sessionLimit = 5;

// A full page may end partway through a workout. Stop once we see an older day.
export async function loadSessionLogs(fetchPage: (offset: number, size: number) => Promise<WorkoutLog[] | null>) {
  const pageSize = 50;
  const logs: WorkoutLog[] = [];
  const days = new Set<string>();
  while (days.size <= sessionLimit) {
    const page = await fetchPage(logs.length, pageSize);
    if (!page) break;
    logs.push(...page);
    if (page.length < pageSize) break;
    for (const log of page) days.add(new Date(log.logged_at).toDateString());
  }
  return logs;
}

function summarizeSets(logs: WorkoutLog[]) {
  const groups = new Map<string, { count: number; notes: string[] }>();
  for (const log of logs) {
    const value = setDisplayString(log);
    const group = groups.get(value) ?? { count: 0, notes: [] };
    group.count += log.sets_completed ?? 1;
    if (log.notes) group.notes.push(log.notes);
    groups.set(value, group);
  }
  return Array.from(groups, ([value, { count, notes }]) => ({
    value: count > 1 || groups.size > 1 ? `${count} × ${value}` : value,
    notes: notes.join(' · '),
  }));
}

// Guest and cloud logs arrive newest first. Keep whole days, then show sets in workout order.
export function recentSessions(logs: WorkoutLog[], progressionId: string) {
  const days = new Map<string, WorkoutLog[]>();
  for (const log of logs) {
    if (log.progression_id !== progressionId) continue;
    const day = new Date(log.logged_at).toDateString();
    const entries = days.get(day);
    if (entries) {
      entries.push(log);
    } else {
      if (days.size === sessionLimit) break;
      days.set(day, [log]);
    }
  }
  return Array.from(days.values(), entries => ({
    date: new Date(entries[0].logged_at),
    sets: summarizeSets(entries.reverse()),
  }));
}
