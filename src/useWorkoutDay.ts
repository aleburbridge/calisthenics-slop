import { useEffect, useState } from 'react';
import { workoutDayStart } from './workoutDay';

export function useWorkoutDay() {
  const [start, setStart] = useState(() => workoutDayStart(new Date()));

  useEffect(() => {
    let timer: number;
    function refresh() {
      const now = new Date();
      setStart(workoutDayStart(now));
      window.clearTimeout(timer);
      timer = window.setTimeout(refresh, workoutDayStart(now, 1).getTime() - now.getTime());
    }
    function refreshWhenVisible() {
      if (document.visibilityState === 'visible') refresh();
    }

    refresh();
    document.addEventListener('visibilitychange', refreshWhenVisible);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', refreshWhenVisible);
    };
  }, []);

  return start;
}
