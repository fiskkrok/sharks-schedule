import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { mergeStories, pickPosts } from '../../api/news';
import { forget, nhl } from '../../api/nhl';
import { answer } from '../../api/routes';

describe('news', () => {
  const story = (title, date) => ({ title, date });

  it('leaves out the same news in the other language', () => {
    const merged = mergeStories(
      [story('Nytt kontrakt', '2026-05-20T21:37:00Z')],
      [
        story('New contract', '2026-05-20T20:44:00Z'),
        story('Traded', '2024-10-31T21:01:00Z'),
      ]
    );
    expect(merged.map((item) => item.title)).toEqual([
      'Nytt kontrakt',
      'Traded',
    ]);
  });

  const now = new Date('2026-12-29T18:00:00Z').getTime();
  const post = (text, more = {}) => ({
    uri: 'at://did:plc:abc/app.bsky.feed.post/xyz',
    author: { did: 'did:plc:abc', handle: 'a.bsky.social', ...more.author },
    record: { text, createdAt: '2026-12-28T12:00:00Z', reply: more.reply },
    likeCount: more.likes ?? 5,
    labels: more.labels,
  });
  const kept = (...posts) => pickPosts(posts, now).length;

  it('keeps posts about him that people liked, or from verified accounts', () => {
    const verified = { verification: { verifiedStatus: 'valid' } };
    expect(kept(post('Liljegren with a big block for the Capitals'))).toBe(1);
    expect(
      kept(post('Liljegren in tonight', { likes: 0, author: verified }))
    ).toBe(1);
    expect(kept(post('Liljegren for the Capitals', { likes: 1 }))).toBe(0);
  });

  it('skips other people called Liljegren, rude posts and answers', () => {
    const to = (uri) => ({ reply: { parent: { uri } } });
    expect(kept(post('Anders Liljegren, AFU Newsletter, no. 23'))).toBe(0);
    expect(kept(post('Capitals: Liljegren just fucking did it'))).toBe(0);
    expect(kept(post('Capitals: Liljegren', to('at://did:plc:other/x')))).toBe(
      0
    );
    expect(kept(post('Capitals: Liljegren', to('at://did:plc:abc/x')))).toBe(1);
  });

  it('respects people who hide their posts from logged-out readers', () => {
    const author = { labels: [{ val: '!no-unauthenticated' }] };
    expect(kept(post('Capitals: Liljegren', { author }))).toBe(0);
  });
});

it('sends paths to the right place', async () => {
  const none = new URLSearchParams();
  expect((await answer('nhl/draft/picks', none)).status).toBe(404);
  expect((await answer('whatever', none)).status).toBe(404);
});

describe('asking the NHL', () => {
  const PATH = 'standings/now';
  let asked;
  const nhlSays = (...answers) => {
    asked = 0;
    vi.stubGlobal('fetch', async () => {
      const [status, body, headers] =
        answers[Math.min(asked, answers.length - 1)];
      asked += 1;
      return new Response(body, { status, headers });
    });
  };

  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    forget();
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('asks once for everyone who wants the same thing', async () => {
    nhlSays([200, '1']);
    await Promise.all([nhl(PATH), nhl(PATH), nhl(PATH)]);
    await nhl(PATH);
    expect(asked).toBe(1);
  });

  it('waits when told to, then tries again', async () => {
    nhlSays([429, '', { 'Retry-After': '1' }], [200, '1']);
    expect((await nhl(PATH)).body).toBe('1');
    expect(asked).toBe(2);
  });

  it('uses the last good answer when the NHL keeps saying no', async () => {
    nhlSays([200, 'good'], [429, '', { 'Retry-After': '60' }]);
    await nhl(PATH);
    vi.advanceTimersByTime(20 * 60_000);
    expect((await nhl(PATH)).body).toBe('good');
    expect((await nhl(PATH)).body).toBe('good');
    expect(asked).toBe(2); // and leaves it alone for that minute
  });

  it('says so when there is nothing to fall back on', async () => {
    nhlSays([429, '', { 'Retry-After': '60' }]);
    const answer = await nhl(PATH);
    expect(answer.status).toBe(503);
    expect(answer.headers['Cache-Control']).toBe('no-store');
  });
});
