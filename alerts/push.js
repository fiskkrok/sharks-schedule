// Web Push without a library: message encryption (RFC 8291) and the signature
// that tells the push service who is sending (VAPID, RFC 8292).
const encoder = new TextEncoder();
const CURVE = { name: 'ECDH', namedCurve: 'P-256' };
const SIGN = { name: 'ECDSA', namedCurve: 'P-256' };
const RECORD_SIZE = 4096;
const CONTACT = 'https://github.com/fiskkrok/sharks-schedule';

export const toBase64Url = (bytes) =>
  btoa(String.fromCharCode(...new Uint8Array(bytes)))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replace(/=+$/, '');

export const fromBase64Url = (text) =>
  Uint8Array.from(
    atob(text.replaceAll('-', '+').replaceAll('_', '/')),
    (char) => char.charCodeAt(0)
  );

const join = (...parts) => {
  const arrays = parts.map((part) =>
    typeof part === 'string' ? encoder.encode(part) : new Uint8Array(part)
  );
  const all = new Uint8Array(arrays.reduce((n, a) => n + a.length, 0));
  arrays.reduce((at, array) => (all.set(array, at), at + array.length), 0);
  return all;
};

async function hkdf(salt, secret, info, length) {
  const key = await crypto.subtle.importKey('raw', secret, 'HKDF', false, [
    'deriveBits',
  ]);
  return crypto.subtle.deriveBits(
    { name: 'HKDF', hash: 'SHA-256', salt, info },
    key,
    length * 8
  );
}

/** Encrypts so only the subscribed browser can read it. */
export async function encrypt(message, { p256dh, auth }) {
  const theirs = fromBase64Url(p256dh);
  const mine = await crypto.subtle.generateKey(CURVE, true, ['deriveBits']);
  const minePublic = await crypto.subtle.exportKey('raw', mine.publicKey);
  const shared = await crypto.subtle.deriveBits(
    {
      name: 'ECDH',
      public: await crypto.subtle.importKey('raw', theirs, CURVE, false, []),
    },
    mine.privateKey,
    256
  );
  const secret = await hkdf(
    fromBase64Url(auth),
    shared,
    join('WebPush: info\0', theirs, minePublic),
    32
  );
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const info = (name) => join(`Content-Encoding: ${name}\0`);
  const key = await crypto.subtle.importKey(
    'raw',
    await hkdf(salt, secret, info('aes128gcm'), 16),
    'AES-GCM',
    false,
    ['encrypt']
  );
  const sealed = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv: await hkdf(salt, secret, info('nonce'), 12) },
    key,
    join(message, [2]) // 2 marks the last and only record
  );
  const size = new Uint8Array(4);
  new DataView(size.buffer).setUint32(0, RECORD_SIZE);
  return join(salt, size, [65], minePublic, sealed);
}

/** A fresh pair of sender keys, in a form that can be stored. */
export async function createSenderKeys() {
  const pair = await crypto.subtle.generateKey(SIGN, true, ['sign', 'verify']);
  return {
    publicKey: toBase64Url(
      await crypto.subtle.exportKey('raw', pair.publicKey)
    ),
    privateKey: await crypto.subtle.exportKey('jwk', pair.privateKey),
  };
}

async function authorization(endpoint, { publicKey, privateKey }, now) {
  const part = (value) => toBase64Url(encoder.encode(JSON.stringify(value)));
  const unsigned = `${part({ typ: 'JWT', alg: 'ES256' })}.${part({
    aud: new URL(endpoint).origin,
    exp: Math.floor(now / 1000) + 12 * 60 * 60,
    sub: CONTACT,
  })}`;
  const key = await crypto.subtle.importKey('jwk', privateKey, SIGN, false, [
    'sign',
  ]);
  const signature = await crypto.subtle.sign(
    { name: 'ECDSA', hash: 'SHA-256' },
    key,
    encoder.encode(unsigned)
  );
  return `vapid t=${unsigned}.${toBase64Url(signature)}, k=${publicKey}`;
}

/** Sends one message and returns the push service's status code. */
export async function push({ endpoint, keys }, message, senderKeys, ttl) {
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      Authorization: await authorization(endpoint, senderKeys, Date.now()),
      'Content-Encoding': 'aes128gcm',
      'Content-Type': 'application/octet-stream',
      TTL: String(ttl),
      Urgency: 'high',
    },
    body: await encrypt(JSON.stringify(message), keys),
    signal: AbortSignal.timeout(10_000),
  });
  return response.status;
}
