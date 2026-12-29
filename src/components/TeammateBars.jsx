import { useState } from 'react';
import { useAsync } from '../hooks/useAsync';
import { api } from '../lib/api';
import { clock } from '../lib/format';

const METRICS = [
  {
    key: 'toi',
    label: 'Ice time',
    of: (p) => p.avgTimeOnIcePerGame / 60,
    show: clock,
  },
  { key: 'points', label: 'Points', of: (p) => p.points, show: String },
  { key: 'shots', label: 'Shots', of: (p) => p.shots, show: String },
];

const group = (position) => (position === 'D' ? 'D' : 'F');

export default function TeammateBars({
  team,
  teamName,
  season,
  playerId,
  position,
}) {
  const { data, error } = useAsync(api.clubStats, team, season);
  const [metric, setMetric] = useState(METRICS[0]);

  if (error && !data)
    return (
      <p>Teammate stats didn&apos;t load. Reload the page to try again.</p>
    );
  if (!data) return <p className="text-muted">Loading teammates…</p>;

  const rows = data.skaters
    .filter((p) => group(p.positionCode) === group(position))
    .map((p) => ({
      id: p.playerId,
      name: p.lastName.default,
      games: p.gamesPlayed,
      value: metric.of(p),
    }))
    .sort((a, b) => b.value - a.value);
  const top = Math.max(...rows.map((row) => row.value), 1);

  return (
    <div>
      <div
        role="group"
        aria-label={`Compare ${teamName} by`}
        className="flex gap-5"
      >
        {METRICS.map((item) => (
          <button
            key={item.key}
            type="button"
            aria-pressed={item === metric}
            onClick={() => setMetric(item)}
            className="min-h-11 border-b-2 border-transparent text-muted aria-pressed:border-accent aria-pressed:font-semibold aria-pressed:text-ink"
          >
            {item.label}
          </button>
        ))}
      </div>
      <ol className="mt-3 space-y-2">
        {rows.map((row) => {
          const him = row.id === playerId;
          return (
            <li
              key={row.id}
              className={`grid grid-cols-[6.5rem_1fr_3rem] items-center gap-3 ${him ? 'font-bold' : ''}`}
            >
              <span className="truncate">{row.name}</span>
              <span>
                <span
                  className={`block h-3.5 rounded-r-[4px] ${him ? 'bg-accent' : 'bg-quiet'}`}
                  style={{ width: `${(row.value / top) * 100}%` }}
                />
              </span>
              <span className="text-right tabular-nums">
                {metric.show(row.value)}
              </span>
            </li>
          );
        })}
      </ol>
      <p className="mt-3 text-[0.9375rem] text-muted">
        {metric.key === 'toi'
          ? 'Average per game.'
          : 'Season totals, so players with more games have an edge.'}
      </p>
    </div>
  );
}
