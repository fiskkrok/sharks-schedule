import { useCallback, useEffect, useState } from 'react';
import { api } from './api';
import AlertsSheet from './components/AlertsSheet';
import CalendarDialog from './components/CalendarDialog';
import CareerView from './components/CareerView';
import GameDialog from './components/GameDialog';
import GameList from './components/GameList';
import InstallLink from './components/InstallLink';
import NewsView from './components/NewsView';
import NextGame from './components/NextGame';
import SeasonView from './components/SeasonView';
import Sweater from './components/Sweater';
import { LATEST_START, PLAYER_ID } from './config';
import { useAlerts } from './hooks/useAlerts';
import { useAsync } from './hooks/useAsync';
import { useLiveGame } from './hooks/useLiveGame';
import { useMode } from './hooks/useMode';
import { useNow } from './hooks/useNow';
import { startsBefore } from './lib/format';
import { loadPlayer } from './lib/loadPlayer';
import { readStore, writeStore } from './lib/store';
import { applyTheme } from './lib/theme';
import { useText } from './text';

const TABS = ['games', 'season', 'career', 'news'];
const loadApp = (id) => loadPlayer(api, id);
const SAVED = 'season-v2'; // change the number when the shape of the data does
const LINK = 'min-h-11 font-semibold text-accent underline underline-offset-4';
const STALE_MS = 10 * 60 * 1000;

const tabFromHash = () =>
  TABS.find((tab) => `#${tab}` === window.location.hash) ?? TABS[0];

/** Tabs live in the address, so back works and each one can be linked to. */
function useTab() {
  const [tab, setTab] = useState(tabFromHash);
  useEffect(() => {
    const update = () => setTab(tabFromHash());
    window.addEventListener('hashchange', update);
    return () => window.removeEventListener('hashchange', update);
  }, []);
  return tab;
}

/** Fetch again when the tab comes back after a while. */
function useRefreshOnReturn(data, reload) {
  useEffect(() => {
    if (!data) return undefined;
    const loadedAt = Date.now();
    const refresh = () => {
      if (!document.hidden && Date.now() - loadedAt > STALE_MS) reload();
    };
    document.addEventListener('visibilitychange', refresh);
    return () => document.removeEventListener('visibilitychange', refresh);
  }, [data, reload]);
}

export default function App() {
  const text = useText();
  const { data: fresh, error, reload } = useAsync(loadApp, PLAYER_ID);
  // Last visit's schedule shows at once and is replaced when the new one lands.
  const [saved] = useState(() => readStore(SAVED));
  const data = fresh ?? saved;
  const [mode, toggleMode] = useMode();
  const [open, setOpen] = useState(null);
  const now = useNow();
  const tab = useTab();
  const games = data?.games ?? [];
  const live = useLiveGame(games, now, reload);
  useRefreshOnReturn(fresh, reload);

  useEffect(() => {
    if (fresh) writeStore(SAVED, fresh);
  }, [fresh]);

  const player = data?.player;
  const sweater = player
    ? {
        team: data.team,
        number: player.sweaterNumber ?? null,
        lastName: player.lastName.default,
        teamName: player.fullTeamName?.default ?? null,
      }
    : readStore('sweater');
  const { team, number, lastName, teamName } = sweater ?? {};

  useEffect(() => {
    applyTheme({ team, number, mode });
  }, [team, number, mode]);

  useEffect(() => {
    if (!player) return;
    writeStore('sweater', { team, number, lastName, teamName });
    document.title = [`${player.firstName.default} ${lastName}`, teamName]
      .filter(Boolean)
      .join(', ');
  }, [player, team, number, lastName, teamName]);

  const closeDialog = useCallback(() => setOpen(null), []);

  return (
    <div className="lg:grid lg:grid-cols-[2fr_3fr]">
      <Sweater
        lastName={lastName}
        number={number}
        subtitle={teamName ?? (player ? text.noTeam : '')}
        mode={mode}
        onToggleMode={toggleMode}
      />
      <main className="mx-auto w-full max-w-2xl pb-16">
        {data && error && (
          <p role="status" className="border-b border-line px-5 py-3">
            {text.notRefreshed}{' '}
            <button
              type="button"
              onClick={reload}
              className="font-semibold text-accent underline underline-offset-4"
            >
              {text.retry}
            </button>
          </p>
        )}
        {data ? (
          <Content
            season={data}
            live={live}
            now={now}
            mode={mode}
            tab={tab}
            onOpen={setOpen}
          />
        ) : error ? (
          <div className="px-5 pt-7">
            <h2 className="font-display text-4xl font-bold">
              {text.failedTitle}
            </h2>
            <p className="mt-2">{text.failedBody}</p>
            <button
              type="button"
              onClick={reload}
              className="mt-4 min-h-11 bg-body px-5 font-semibold text-on-body"
            >
              {text.retry}
            </button>
          </div>
        ) : (
          <p className="px-5 pt-7 text-muted">{text.loading}</p>
        )}
      </main>
      {open && (
        <GameDialog
          game={open}
          standings={data.standings}
          playerId={PLAYER_ID}
          firstName={player.firstName.default}
          mode={mode}
          onClose={closeDialog}
        />
      )}
    </div>
  );
}

function Content({ season, live, now, mode, tab, onOpen }) {
  const text = useText();
  const [earlyOnly, setEarlyOnly] = useState(() => readStore('early') ?? false);
  const [calendar, setCalendar] = useState(false);
  const [alertsOpen, setAlertsOpen] = useState(false);
  const alerts = useAlerts(text.code);
  const { player, team, games, standings } = season;
  const firstName = player.firstName.default;
  const results = games.filter((game) => game.state === 'final').reverse();
  const ahead = games.filter(
    (game) => game.state !== 'final' && game.id !== live?.game.id
  );
  const next = ahead.find(
    (game) => game.state === 'upcoming' && new Date(game.start) > now
  );

  const early = ahead.filter(
    (game) => game.timeKnown && startsBefore(game.start, LATEST_START)
  );
  // Where every game is at a decent hour there is nothing to filter.
  const canFilter = early.length < ahead.length;
  const filtered = canFilter && earlyOnly;
  const toggleEarly = (event) => {
    setEarlyOnly(event.target.checked);
    writeStore('early', event.target.checked);
  };

  const zone = Intl.DateTimeFormat()
    .resolvedOptions()
    .timeZone.replaceAll('_', ' ');

  return (
    <>
      {team && (
        <NextGame
          live={live}
          next={next}
          last={results[0]}
          standings={standings}
          now={now}
          playerId={PLAYER_ID}
          firstName={firstName}
          mode={mode}
          onOpen={onOpen}
        />
      )}
      <nav
        aria-label={text.sections}
        className="sticky top-0 z-10 flex gap-x-[clamp(0.5rem,4.5vw,1.75rem)] border-y border-line bg-page px-5"
      >
        {TABS.map((item) => (
          <a
            key={item}
            href={`#${item}`}
            aria-current={item === tab ? 'page' : undefined}
            className="flex min-h-12 items-center border-b-3 max-[340px]:text-base border-transparent text-muted aria-[current]:border-accent aria-[current]:font-semibold aria-[current]:text-ink"
          >
            {text.tabs[item]}
          </a>
        ))}
      </nav>
      {!team && ['games', 'season'].includes(tab) && (
        <p className="px-5 pt-7">{text.noTeamBody(firstName)}</p>
      )}
      {team && tab === 'games' && (
        <>
          <GameList
            title={text.comingUp}
            games={filtered ? early : ahead}
            currentTeam={team}
            mode={mode}
            empty={filtered ? text.noneEarly(LATEST_START) : text.noneAhead}
            onOpen={onOpen}
          >
            <p className="flex flex-wrap gap-x-6 px-5">
              <button
                type="button"
                onClick={() => setCalendar(true)}
                className={LINK}
              >
                {text.addToCalendar}
              </button>
              {alerts.status !== 'hidden' && (
                <button
                  type="button"
                  onClick={() => setAlertsOpen(true)}
                  className={LINK}
                >
                  {alerts.status === 'on' ? text.alertsLinkOn : text.alertsLink}
                </button>
              )}
            </p>
            {canFilter && (
              <label className="mx-5 flex min-h-11 items-center gap-3">
                <input
                  type="checkbox"
                  checked={earlyOnly}
                  onChange={toggleEarly}
                  className="size-5 accent-accent"
                />
                <span>
                  {text.onlyEarly(LATEST_START)}{' '}
                  <span className="text-muted">
                    {text.outOf(early.length, ahead.length)}
                  </span>
                </span>
              </label>
            )}
          </GameList>
          <GameList
            title={text.results}
            games={results}
            currentTeam={team}
            mode={mode}
            empty={text.noResults}
            onOpen={onOpen}
          />
          <p className="px-5 pt-8 text-[0.9375rem] text-muted">
            {text.timeZone(zone)}
          </p>
        </>
      )}
      {team && tab === 'season' && (
        <SeasonView season={season} player={player} firstName={firstName} />
      )}
      {tab === 'career' && (
        <CareerView player={player} team={team} mode={mode} />
      )}
      {tab === 'news' && <NewsView team={team} />}
      <InstallLink />
      {alertsOpen && (
        <AlertsSheet control={alerts} onClose={() => setAlertsOpen(false)} />
      )}
      {calendar && (
        <CalendarDialog
          earlyOnly={filtered}
          canFilter={canFilter}
          onClose={() => setCalendar(false)}
        />
      )}
    </>
  );
}
