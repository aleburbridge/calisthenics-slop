import type { summarizeSets } from '../recentSessions';

interface Props {
  date?: Date;
  sets: ReturnType<typeof summarizeSets>;
}

export function SessionCard({ date, sets }: Props) {
  return (
    <div className="log-row">
      {date && (
        <span className="log-row-date">
          {date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
        </span>
      )}
      <div className="session-sets">
        {sets.map(({ value, notes }) => (
          <div key={value} className="session-set">
            <span className="log-row-val">{value}</span>
            {notes && <span className="log-row-note">{notes}</span>}
          </div>
        ))}
      </div>
    </div>
  );
}
