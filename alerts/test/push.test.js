import { Buffer } from 'node:buffer';
import { createECDH, createPublicKey, randomBytes, verify } from 'node:crypto';
import { decrypt } from 'http_ece';
import { afterEach, expect, it, vi } from 'vitest';
import {
  createSenderKeys,
  encrypt,
  fromBase64Url,
  push,
  toBase64Url,
} from '../push';

/** A browser's side of a subscription. */
function browser() {
  const keys = createECDH('prime256v1');
  keys.generateKeys();
  const auth = randomBytes(16);
  return {
    keys: { p256dh: toBase64Url(keys.getPublicKey()), auth: toBase64Url(auth) },
    read: (bytes) =>
      decrypt(Buffer.from(bytes), {
        version: 'aes128gcm',
        privateKey: keys,
        authSecret: auth,
      }).toString(),
  };
}

afterEach(() => vi.unstubAllGlobals());

it('writes messages another implementation can read', async () => {
  const phone = browser();
  const message = JSON.stringify({ title: 'Mål av Timothy!', body: '1–0' });
  expect(phone.read(await encrypt(message, phone.keys))).toBe(message);
});

it('signs who it is from', async () => {
  let sent;
  vi.stubGlobal('fetch', async (url, options) => {
    sent = { url, ...options };
    return { status: 201 };
  });
  const sender = await createSenderKeys();
  const endpoint = 'https://web.push.apple.com/abc';
  const { keys } = browser();
  expect(await push({ endpoint, keys }, { title: 'x' }, sender, 60)).toBe(201);

  const [, token, key] = sent.headers.Authorization.match(
    /^vapid t=(.+), k=(.+)$/
  );
  expect(key).toBe(sender.publicKey);
  const [head, body, signature] = token.split('.');
  const raw = fromBase64Url(key);
  const publicKey = createPublicKey({
    format: 'jwk',
    key: {
      kty: 'EC',
      crv: 'P-256',
      x: toBase64Url(raw.slice(1, 33)),
      y: toBase64Url(raw.slice(33)),
    },
  });
  expect(
    verify(
      'sha256',
      Buffer.from(`${head}.${body}`),
      { key: publicKey, dsaEncoding: 'ieee-p1363' },
      fromBase64Url(signature)
    )
  ).toBe(true);
  const claims = JSON.parse(Buffer.from(body, 'base64url'));
  expect(claims.aud).toBe('https://web.push.apple.com');
  expect(claims.exp - Date.now() / 1000).toBeLessThan(24 * 60 * 60);
});
