import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useApp } from '../AppContext';
import { SessionCard } from '../components/SessionCard';
import { summarizeSets } from '../recentSessions';
import { workoutDayStart, workoutMonthStart } from '../workoutDay';
import { SERIES_NAMES, type WorkoutLog } from '../types';

function dateKey(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

export function CalendarHistoryPage() {
  const { seriesId, progressionId } = useParams();
  const app = useApp();

  const progression = app.progressionRecords.find(p => p.id === progressionId);
  const retired = progression?.step_number === null;
  const [browsedMonth, setBrowsedMonth] = useState<Date | null>(null);
  const currentYear = app.workoutDay.getFullYear();
  const currentMonth = app.workoutDay.getMonth();
  const displayedMonth = useMemo(() => browsedMonth ?? workoutMonthStart(currentYear, currentMonth),
    [browsedMonth, currentYear, currentMonth]);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);

  const knownProgressionId = progression?.id;
  const { loadLogs } = app;
  useEffect(() => {
    if (knownProgressionId) void loadLogs(knownProgressionId, displayedMonth);
  }, [knownProgressionId, displayedMonth, loadLogs]);

  // Build a map: "YYYY-MM-DD" -> WorkoutLog[]
  const logsByDay: Record<string, WorkoutLog[]> = {};
  for (const log of app.logs) {
    if (log.progression_id !== progressionId) continue;
    const key = dateKey(workoutDayStart(new Date(log.logged_at)));
    if (!logsByDay[key]) logsByDay[key] = [];
    logsByDay[key].push(log);
  }

  // Days in month grid (Mon-first, nullable padding)
  const year = displayedMonth.getFullYear();
  const month = displayedMonth.getMonth();
  const firstDay = new Date(year, month, 1).getDay(); // 0=Sun
  const offset = (firstDay + 6) % 7; // Mon=0
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells: (number | null)[] = [
    ...Array(offset).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];
  while (cells.length % 7 !== 0) cells.push(null);

  const monthTitle = displayedMonth.toLocaleString('en-US', { month: 'long', year: 'numeric' });

  function advanceMonth(delta: number) {
    setBrowsedMonth(workoutMonthStart(year, month + delta));
    setSelectedDate(null);
  }

  const todayKey = dateKey(app.workoutDay);
  const selectedLogs = selectedDate ? (logsByDay[selectedDate] ?? []) : [];

  return (
    <div className="page">
      <div className="page-inner">
        {retired ? (
          <Link to={'/series/' + seriesId} className="breadcrumb">‹ {SERIES_NAMES[progression.series_id - 1]}</Link>
        ) : (
          <Link to={'/series/' + seriesId + '/progression/' + progressionId} className="breadcrumb">‹ {progression?.name ?? 'Exercise'}</Link>
        )}
        <h1 className="page-title">{retired ? progression.name + ' history' : 'Workout history'}</h1>
        <div className="card calendar">
          <div className="cal-nav">
            <button className="icon-btn" aria-label="Previous month" onClick={() => advanceMonth(-1)}>‹</button>
            <span className="cal-month">{monthTitle}</span>
            <button className="icon-btn" aria-label="Next month" onClick={() => advanceMonth(1)}>›</button>
          </div>

          {/* Day headers */}
          <div className="cal-day-headers">
            {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => (
              <div key={i} className="cal-day-header">{d}</div>
            ))}
          </div>

          {/* Grid */}
          <div className="cal-grid">
            {cells.map((day, i) => {
              if (day === null) return <div key={i} aria-hidden="true" />;
              const date = new Date(year, month, day);
              const key = dateKey(date);
              const count = logsByDay[key]?.reduce((total, log) => total + (log.sets_completed ?? 1), 0) ?? 0;
              const isSelected = selectedDate === key;
              const isToday = key === todayKey;
              const dateName = date.toLocaleDateString('en-US', { month: 'long', day: 'numeric' });
              const number = <span className={'cal-day-num' + (isToday ? ' today' : '')}>{day}</span>;
              return count > 0 ? (
                <button
                  key={key}
                  className={'cal-cell' + (isSelected ? ' selected' : '')}
                  aria-label={dateName + ', ' + count + (count === 1 ? ' logged set' : ' logged sets')}
                  aria-pressed={isSelected}
                  onClick={() => {
                    setBrowsedMonth(displayedMonth);
                    setSelectedDate(isSelected ? null : key);
                  }}
                >
                  {number}
                  <span className="cal-dot" />
                </button>
              ) : <div key={key} className="cal-cell">{number}</div>;
            })}
          </div>
        </div>

        {/* Selected logs */}
        {selectedDate && selectedLogs.length > 0 && (
          <section>
            <h2 className="section-heading">
              {new Date(selectedDate + 'T12:00:00').toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}
            </h2>
            <SessionCard sets={summarizeSets(selectedLogs)} />
          </section>
        )}
      </div>
    </div>
  );
}
