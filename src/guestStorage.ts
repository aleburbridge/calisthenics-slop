import type { UserProgressionStatus, WorkoutLog } from './types';

const storageKey = 'calisthenics-slop:guest:v1';
export const guestUserId = 'guest';

export interface GuestData {
  active: boolean;
  logs: WorkoutLog[];
  statuses: UserProgressionStatus[];
}

export function readGuestData(): GuestData {
  try {
    const data = JSON.parse(localStorage.getItem(storageKey) ?? 'null');
    if (typeof data?.active === 'boolean' && Array.isArray(data.logs) && Array.isArray(data.statuses)) {
      const statuses: UserProgressionStatus[] = data.statuses;
      return {
        active: data.active,
        logs: data.logs,
        statuses: data.squatProgressionUpdated ? statuses : statuses.map(status => {
          if (status.series_id !== 2 || status.current_step > 7) return status;
          return {
            ...status,
            current_step: Math.max(1, status.current_step - 1),
            beginner_done: status.current_step === 1 || status.current_step === 7 ? false : status.beginner_done,
          };
        }),
      };
    }
  } catch {
    // Recover from unavailable storage or an unreadable record.
  }
  return { active: false, logs: [], statuses: [] };
}

export function updateGuestData(update: (data: GuestData) => GuestData): Promise<GuestData> {
  function write() {
    const data = update(readGuestData());
    try {
      localStorage.setItem(storageKey, JSON.stringify({ ...data, squatProgressionUpdated: true }));
    } catch {
      throw new Error('This browser couldn’t save your guest data. Check that site storage is available and try again.');
    }
    return data;
  }

  return navigator.locks?.request(storageKey, write) ?? Promise.resolve().then(write);
}

export function watchGuestData(onChange: (data: GuestData) => void) {
  function handleStorage(event: StorageEvent) {
    if (event.key === storageKey || event.key === null) onChange(readGuestData());
  }

  window.addEventListener('storage', handleStorage);
  return () => window.removeEventListener('storage', handleStorage);
}
