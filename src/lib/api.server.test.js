import { describe, expect, it } from 'vitest';
import { blocks } from '../../api/blocks';
import { mergeStories, pickPosts } from '../../api/news';
import { answer } from '../../api/routes';

describe('blocked shots', () => {
  const box = (id, home, away) => ({
    id,
    homeTeam: { abbrev: 'WSH' },
    awayTeam: { abbrev: 'NYI' },
    playerByGameStats: {
      homeTeam: { forwards: [], defense: home },
      awayTeam: { forwards: [], defense: away },
    },
  });
  const line = (playerId, blockedShots) => ({ playerId, blockedShots });
  const api = {
    schedule: async () => ({
      games: [
        { id: 1, gameType: 1, gameState: 'FINAL' }, // preseason
        { id: 2, gameType: 2, gameState: 'OFF' },
        { id: 3, gameType: 2, gameState: 'OFF' },
        { id: 4, gameType: 2, gameState: 'FUT' },
      ],
    }),
    boxscore: async (id) =>
      box(id, [line(8, id), ...(id === 3 ? [line(9, 5)] : [])], [line(7, 50)]),
  };

  it('adds up finished regular season games for our side only', async () => {
    const { jsonBody } = await blocks('WSH', api);
    expect(jsonBody).toEqual({ games: 2, blocks: { 8: 5, 9: 5 } });
  });

  it('refuses anything that is not a team', async () => {
    expect((await blocks('../x', api)).status).toBe(404);
  });
});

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
  expect((await answer('blocks/wsh', none)).status).toBe(404);
  expect((await answer('whatever', none)).status).toBe(404);
});
