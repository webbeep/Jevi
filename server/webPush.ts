/**
 * Browser notifications for a price watch (RFC 8291 + RFC 8292).
 * The signing key is generated in D1. No push vendor account.
 */

import { bytesToB64url } from './auth/crypto';

export type PushSubscription = { endpoint: string; keys: { p256dh: string; auth: string } };
export type PushResult = 'sent' | 'drop' | 'retry';

export type Vapid = { privateKey: CryptoKey; publicKey: string; jwk: JsonWebKey };

const enc = new TextEncoder();
const SUB = 'mailto:ask@zo.fyi';

export function b64urlToBytes(value: string): Uint8Array {
  const pad = value.length % 4 === 0 ? '' : '='.repeat(4 - (value.length % 4));
  const bin = atob(value.replace(/-/g, '+').replace(/_/g, '/') + pad);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function concat(parts: Uint8Array[]): Uint8Array {
  const out = new Uint8Array(parts.reduce((n, part) => n + part.length, 0));
  let at = 0;
  for (const part of parts) {
    out.set(part, at);
    at += part.length;
  }
  return out;
}

const source = (value: Uint8Array): BufferSource => value as BufferSource;

function asPair(key: CryptoKey | CryptoKeyPair): CryptoKeyPair {
  if ('privateKey' in key && 'publicKey' in key) return key;
  throw new Error('expected a key pair');
}

async function exportRaw(key: CryptoKey): Promise<Uint8Array> {
  const exported = await crypto.subtle.exportKey('raw', key);
  if (!(exported instanceof ArrayBuffer)) throw new Error('expected raw key');
  return new Uint8Array(exported);
}

async function exportJwk(key: CryptoKey): Promise<JsonWebKey> {
  const exported = await crypto.subtle.exportKey('jwk', key);
  if (exported instanceof ArrayBuffer) throw new Error('expected jwk');
  return exported;
}

async function hkdf(salt: Uint8Array, ikm: Uint8Array, info: Uint8Array, bits: number): Promise<Uint8Array> {
  const key = await crypto.subtle.importKey('raw', source(ikm), 'HKDF', false, ['deriveBits']);
  const derived = await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt: source(salt), info: source(info) }, key, bits);
  return new Uint8Array(derived);
}

export async function generateVapid(): Promise<Vapid> {
  const pair = asPair(await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign']));
  const jwk = await exportJwk(pair.privateKey);
  const raw = await exportRaw(pair.publicKey);
  return { privateKey: pair.privateKey, publicKey: bytesToB64url(raw), jwk };
}

export async function importVapid(stored: { jwk: JsonWebKey; publicKey: string }): Promise<Vapid> {
  const privateKey = await crypto.subtle.importKey('jwk', stored.jwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  return { privateKey, publicKey: stored.publicKey, jwk: stored.jwk };
}

async function vapidJwt(vapid: Vapid, origin: string): Promise<string> {
  const header = bytesToB64url(enc.encode(JSON.stringify({ typ: 'JWT', alg: 'ES256' })));
  const payload = bytesToB64url(enc.encode(JSON.stringify({
    aud: origin,
    exp: Math.floor(Date.now() / 1000) + 12 * 60 * 60,
    sub: SUB,
  })));
  const data = `${header}.${payload}`;
  const sig = new Uint8Array(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, vapid.privateKey, source(enc.encode(data))));
  return `${data}.${bytesToB64url(sig)}`;
}

/** Encrypt `payload` for one subscription. Record size 4096, one record. */
export async function encryptPush(sub: PushSubscription, payload: Uint8Array): Promise<Uint8Array> {
  const uaPublic = b64urlToBytes(sub.keys.p256dh);
  const auth = b64urlToBytes(sub.keys.auth);
  if (uaPublic.length !== 65 || auth.length < 16) throw new Error('bad subscription');
  const pair = asPair(await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']));
  const uaKey = await crypto.subtle.importKey('raw', source(uaPublic), { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  const secret = new Uint8Array(await crypto.subtle.deriveBits(
    { name: 'ECDH', public: uaKey } as unknown as Parameters<SubtleCrypto['deriveBits']>[0],
    pair.privateKey,
    256,
  ));
  const asPublic = await exportRaw(pair.publicKey);
  const ikm = await hkdf(auth, secret, concat([enc.encode('WebPush: info\0'), uaPublic, asPublic]), 256);
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const cek = await hkdf(salt, ikm, enc.encode('Content-Encoding: aes128gcm\0'), 128);
  const nonce = await hkdf(salt, ikm, enc.encode('Content-Encoding: nonce\0'), 96);
  const rs = 4096;
  const paddedLen = rs - 16;
  const padded = new Uint8Array(paddedLen);
  padded.set(payload);
  padded[payload.length] = 2;
  const aes = await crypto.subtle.importKey('raw', source(cek), 'AES-GCM', false, ['encrypt']);
  const cipher = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: source(nonce) }, aes, source(padded)));
  const header = new Uint8Array(16 + 4 + 1 + asPublic.length);
  header.set(salt, 0);
  new DataView(header.buffer).setUint32(16, rs);
  header[20] = asPublic.length;
  header.set(asPublic, 21);
  return concat([header, cipher]);
}

export async function sendWebPush(sub: PushSubscription, payload: string, vapid: Vapid, fetchImpl: typeof fetch = fetch): Promise<PushResult> {
  let body: Uint8Array;
  try {
    body = await encryptPush(sub, enc.encode(payload));
  } catch {
    return 'retry';
  }
  let origin: string;
  try {
    origin = new URL(sub.endpoint).origin;
  } catch {
    return 'drop';
  }
  const jwt = await vapidJwt(vapid, origin);
  let res: Response;
  try {
    res = await fetchImpl(sub.endpoint, {
      method: 'POST',
      headers: {
        Authorization: `vapid t=${jwt}, k=${vapid.publicKey}`,
        'Content-Encoding': 'aes128gcm',
        'Content-Type': 'application/octet-stream',
        TTL: '86400',
      },
      body: source(body),
    });
  } catch {
    return 'retry';
  }
  if (res.status === 404 || res.status === 410) return 'drop';
  if (res.ok) return 'sent';
  return 'retry';
}
