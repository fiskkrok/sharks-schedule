import { useState } from 'react';
import { useAsync } from '../hooks/useAsync';
import { api, site } from '../api';
import { clock } from '../lib/format';
import { useText } from '../text';

const METRICS = [
  { key: 'toi', of: (p) => p.avgTimeOnIcePerGame / 60, show: clock },
  { key: 'points', of: (p) => p.points, show: String },
  { key: 'shots', of: (p) => p.shots, show: String },
  { key: 'blocked', of: (p, blocks) => blocks[p.playerId] ?? 0, show: String },
];

// Blocked shots take a while to add up, so only fetch them when asked for.
const loadBlocks = async (team) => {
  if (!team) return null;
  const counted = await site.blocks();
  if (counted.team !== team) throw new Error('Still counting for his old team');
  return counted;
};

export default function TeammateBars({ team, season, playerId, group }) {
  const text = useText();
  const { data, error } = useAsync(api.clubStats, team, season);
  const [metric, setMetric] = useState(METRICS[0]);
  const wantsBlocks = metric.key === 'blocked';
  const blocks = useAsync(loadBlocks, wantsBlocks ? team : null);

  if (error && !data) return <p>{text.teammatesFailed}</p>;
  if (!data) return <p className="text-muted">{text.loadingTeammates}</p>;

  const rows = data.skaters
    .filter((p) => (p.positionCode === 'D' ? 'D' : 'F') === group)
    .map((p) => ({
      id: p.playerId,
      name: p.lastName.default,
      games: p.gamesPlayed,
      value: metric.of(p, blocks.data?.blocks ?? {}),
    }))
    .sort((a, b) => b.value - a.value);
  const top = Math.max(...rows.map((row) => row.value), 1);

  return (
    <div>
      <div
        role="group"
        aria-label={text.compareBy}
        className="flex gap-5 overflow-x-auto"
      >
        {METRICS.map((item) => (
          <button
            key={item.key}
            type="button"
            aria-pressed={item === metric}
            onClick={() => setMetric(item)}
            className="min-h-11 border-b-2 border-transparent text-muted aria-pressed:border-accent aria-pressed:font-semibold aria-pressed:text-ink"
          >
            {item.key === 'blocked'
              ? text.stat.blocksShort
              : text.stat[item.key]}
          </button>
        ))}
      </div>
      {wantsBlocks && !blocks.data ? (
        <p className="mt-3 text-muted">
          {blocks.error ? text.blocksFailed : text.loadingBlocks}
        </p>
      ) : (
        <>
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
            {metric.key === 'toi' ? text.averagePerGame : text.seasonTotals}
            {wantsBlocks &&
              blocks.data?.games < blocks.data?.of &&
              ` ${text.blocksSoFar(blocks.data.games, blocks.data.of)}`}
          </p>
        </>
      )}
    </div>
  );
}
