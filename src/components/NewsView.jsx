import { useState } from 'react';
import { site } from '../api';
import { useAsync } from '../hooks/useAsync';
import { TEAM_NAMES, teamAbbreviation } from '../lib/teams';
import { useText } from '../text';

const LINK =
  'inline-flex min-h-11 items-center font-semibold text-accent underline underline-offset-4';

function Section({ title, items, first, children }) {
  const text = useText();
  const [all, setAll] = useState(false);
  if (items.length === 0) return null;
  return (
    <section className="pt-7">
      <h2 className="px-5 pb-3 font-display text-3xl font-bold">{title}</h2>
      <ul className="border-b border-line">
        {(all ? items : items.slice(0, first)).map((item) => (
          <li key={item.url} className="border-t border-line">
            <a
              href={item.url}
              target="_blank"
              rel="noreferrer"
              className="block px-5 py-3 hover:bg-raised"
            >
              {children(item)}
            </a>
          </li>
        ))}
      </ul>
      {!all && items.length > first && (
        <button
          type="button"
          onClick={() => setAll(true)}
          className={`${LINK} px-5`}
        >
          {text.showMore}
        </button>
      )}
    </section>
  );
}

const Headline = ({ title, details }) => (
  <>
    <span className="block font-semibold">{title}</span>
    <span className="text-[0.9375rem] text-muted">{details.join(', ')}</span>
  </>
);

function xSearch(team) {
  const name = TEAM_NAMES.find((full) => teamAbbreviation(full) === team);
  const nickname = name?.split(' ').at(-1) ?? 'NHL';
  const query = `"Timothy Liljegren" OR (Liljegren ${nickname})`;
  return `https://x.com/search?${new URLSearchParams({ q: query, f: 'live' })}`;
}

export default function NewsView({ team }) {
  const text = useText();
  const { data, error } = useAsync(site.news, text.code);

  if (!data) {
    return (
      <p className="px-5 pt-7 text-muted">
        {error ? text.newsFailed : text.loadingNews}
      </p>
    );
  }

  const { stories, clips, posts } = data;
  return (
    <>
      {stories.length + clips.length + posts.length === 0 && (
        <p className="px-5 pt-7 text-muted">{text.noNews}</p>
      )}
      <Section title={text.newsTitle} items={stories} first={4}>
        {({ title, date, language }) => (
          <Headline
            title={title}
            details={[
              'NHL.com',
              ...(language === text.code ? [] : [text.inOtherLanguage]),
              text.date(date),
            ]}
          />
        )}
      </Section>
      <Section title={text.clipsTitle} items={clips} first={3}>
        {({ title, date, duration }) => (
          <Headline
            title={title}
            details={[...(duration ? [duration] : []), text.date(date)]}
          />
        )}
      </Section>
      <Section title={text.postsTitle} items={posts} first={4}>
        {({ text: post, author, date }) => (
          <>
            <span className="line-clamp-5 break-words whitespace-pre-line">
              {post}
            </span>
            <span className="mt-1 block text-[0.9375rem] text-muted">
              {text.onBluesky(author)}, {text.date(date)}
            </span>
          </>
        )}
      </Section>
      <p className="px-5 pt-4">
        <a
          href={xSearch(team)}
          target="_blank"
          rel="noreferrer"
          className={LINK}
        >
          {text.searchX}
        </a>
      </p>
    </>
  );
}
