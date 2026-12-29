import { useAsync } from '../hooks/useAsync';
import { api } from '../lib/api';

const kmh = (value) => `${value.toFixed(1)} km/h`;

// Percentiles come from the NHL and compare him with players in his position.
const measures = (data) => [
  {
    label: 'Top skating speed',
    value: kmh(data.skatingSpeed.speedMax.metric),
    average: kmh(data.skatingSpeed.speedMax.leagueAvg.metric),
    percentile: data.skatingSpeed.speedMax.percentile,
  },
  {
    label: 'Bursts above 32 km/h',
    value: data.skatingSpeed.burstsOver20.value,
    average: data.skatingSpeed.burstsOver20.leagueAvg.value.toFixed(0),
    percentile: data.skatingSpeed.burstsOver20.percentile,
  },
  {
    label: 'Hardest shot',
    value: kmh(data.topShotSpeed.metric),
    average: kmh(data.topShotSpeed.leagueAvg.metric),
    percentile: data.topShotSpeed.percentile,
  },
  {
    label: 'Distance skated this season',
    value: `${data.totalDistanceSkated.metric.toFixed(0)} km`,
    average: `${data.totalDistanceSkated.leagueAvg.metric.toFixed(0)} km`,
    percentile: data.totalDistanceSkated.percentile,
  },
  {
    label: 'Time in the offensive zone',
    value: `${(data.zoneTimeDetails.offensiveZonePctg * 100).toFixed(1)}%`,
    average: `${(data.zoneTimeDetails.offensiveZoneLeagueAvg * 100).toFixed(1)}%`,
    percentile: data.zoneTimeDetails.offensiveZonePercentile,
  },
];

const read = (data) => {
  try {
    return measures(data);
  } catch {
    return null; // players with few games have holes in their tracking data
  }
};

export default function EdgeStats({ playerId, season, group }) {
  const { data, error } = useAsync(api.edge, playerId, season);
  if (!data && !error)
    return <p className="text-muted">Loading tracking data…</p>;
  const rows = data && read(data);
  if (!rows)
    return <p>The NHL has no tracking data for him this season yet.</p>;

  return (
    <ul className="space-y-5">
      {rows.map(({ label, value, average, percentile }) => {
        const share = Math.round(percentile * 100);
        return (
          <li key={label}>
            <p className="flex justify-between gap-4">
              <span>{label}</span>
              <strong className="tabular-nums">{value}</strong>
            </p>
            <div aria-hidden="true" className="relative my-2.5 h-0.5 bg-quiet">
              <span className="absolute top-1/2 left-1/2 h-2.5 w-0.5 -translate-1/2 bg-quiet" />
              <span
                className="absolute top-1/2 size-4 -translate-1/2 rounded-full bg-accent ring-2 ring-page"
                style={{ left: `${share}%` }}
              />
            </div>
            <p className="text-[0.9375rem] text-muted">
              Higher than {share}% of NHL {group}. Average is {average}.
            </p>
          </li>
        );
      })}
    </ul>
  );
}
