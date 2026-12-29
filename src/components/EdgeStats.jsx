import { api } from '../api';
import { useAsync } from '../hooks/useAsync';
import { useText } from '../text';

// Percentiles come from the NHL and compare him with players in his position.
function measures(data, text) {
  const kmh = (value) => `${text.number(value, 1)} km/h`;
  const km = (value) => `${text.number(value)} km`;
  const { speedMax, burstsOver20 } = data.skatingSpeed;
  const shot = data.topShotSpeed;
  const distance = data.totalDistanceSkated;
  const zone = data.zoneTimeDetails;
  return [
    {
      key: 'speed',
      value: kmh(speedMax.metric),
      average: kmh(speedMax.leagueAvg.metric),
      percentile: speedMax.percentile,
    },
    {
      key: 'bursts',
      value: text.number(burstsOver20.value),
      average: text.number(burstsOver20.leagueAvg.value),
      percentile: burstsOver20.percentile,
    },
    {
      key: 'shot',
      value: kmh(shot.metric),
      average: kmh(shot.leagueAvg.metric),
      percentile: shot.percentile,
    },
    {
      key: 'distance',
      value: km(distance.metric),
      average: km(distance.leagueAvg.metric),
      percentile: distance.percentile,
    },
    {
      key: 'zone',
      value: text.percent(zone.offensiveZonePctg, 1),
      average: text.percent(zone.offensiveZoneLeagueAvg, 1),
      percentile: zone.offensiveZonePercentile,
    },
  ];
}

const read = (data, text) => {
  try {
    return measures(data, text);
  } catch {
    return null; // players with few games have holes in their tracking data
  }
};

export default function EdgeStats({ playerId, season, group }) {
  const text = useText();
  const { data, error } = useAsync(api.edge, playerId, season);
  if (!data && !error)
    return <p className="text-muted">{text.loadingTracking}</p>;
  const rows = data && read(data, text);
  if (!rows) return <p>{text.noTracking}</p>;

  return (
    <ul className="space-y-5">
      {rows.map(({ key, value, average, percentile }) => {
        return (
          <li key={key}>
            <p className="flex justify-between gap-4">
              <span>{text.tracked[key]}</span>
              <strong className="tabular-nums">{value}</strong>
            </p>
            <div aria-hidden="true" className="relative my-2.5 h-0.5 bg-quiet">
              <span className="absolute top-1/2 left-1/2 h-2.5 w-0.5 -translate-1/2 bg-quiet" />
              <span
                className="absolute top-1/2 size-4 -translate-1/2 rounded-full bg-accent ring-2 ring-page"
                style={{ left: `${percentile * 100}%` }}
              />
            </div>
            <p className="text-[0.9375rem] text-muted">
              {text.higherThan[group](text.percent(percentile), average)}
            </p>
          </li>
        );
      })}
    </ul>
  );
}
