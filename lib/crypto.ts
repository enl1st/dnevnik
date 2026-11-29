import type { Vault } from './types';

export const KDF_ITERATIONS = 600_000;
const AAD = new TextEncoder().encode('vault:v1');

export interface Envelope {
  v: 1;
  kdf: 'PBKDF2-SHA256';
  iterations: number;
  salt: string;
  iv: string;
  ct: string;
}

export interface SealedBlob {
  iv: string;
  ct: string;
}

export function bytesToB64(bytes: Uint8Array): string {
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

export function b64ToBytes(text: string): Uint8Array {
  const binary = atob(text);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) out[i] = binary.charCodeAt(i);
  return out;
}

function subtle(): SubtleCrypto {
  const c = globalThis.crypto;
  if (!c || !c.subtle) throw new Error('WebCrypto недоступен в этом браузере');
  return c.subtle;
}

/** PBKDF2-SHA256 -> 256 бит. WebCrypto не умеет Argon2, это осознанный компромисс. */
export async function deriveBits(
  pin: string,
  salt: Uint8Array,
  iterations = KDF_ITERATIONS,
): Promise<Uint8Array> {
  const base = await subtle().importKey('raw', new TextEncoder().encode(pin), 'PBKDF2', false, [
    'deriveBits',
  ]);
  const bits = await subtle().deriveBits(
    { name: 'PBKDF2', salt: salt as BufferSource, iterations, hash: 'SHA-256' },
    base,
    256,
  );
  return new Uint8Array(bits);
}

export async function importVaultKey(bits: Uint8Array): Promise<CryptoKey> {
  return subtle().importKey('raw', bits as BufferSource, { name: 'AES-GCM' }, false, [
    'encrypt',
    'decrypt',
  ]);
}

export async function encryptJson(key: CryptoKey, value: unknown): Promise<SealedBlob> {
  const iv = globalThis.crypto.getRandomValues(new Uint8Array(12));
  const data = new TextEncoder().encode(JSON.stringify(value));
  const ct = await subtle().encrypt(
    { name: 'AES-GCM', iv, additionalData: AAD },
    key,
    data as BufferSource,
  );
  return { iv: bytesToB64(iv), ct: bytesToB64(new Uint8Array(ct)) };
}

export async function decryptJson<T>(key: CryptoKey, iv: string, ct: string): Promise<T> {
  const plain = await subtle().decrypt(
    { name: 'AES-GCM', iv: b64ToBytes(iv) as BufferSource, additionalData: AAD },
    key,
    b64ToBytes(ct) as BufferSource,
  );
  return JSON.parse(new TextDecoder().decode(plain)) as T;
}

export async function sealVault(
  pin: string,
  vault: Vault,
): Promise<{ envelope: Envelope; bits: Uint8Array }> {
  const salt = globalThis.crypto.getRandomValues(new Uint8Array(16));
  const bits = await deriveBits(pin, salt);
  const key = await importVaultKey(bits);
  const { iv, ct } = await encryptJson(key, vault);
  return {
    envelope: {
      v: 1,
      kdf: 'PBKDF2-SHA256',
      iterations: KDF_ITERATIONS,
      salt: bytesToB64(salt),
      iv,
      ct,
    },
    bits,
  };
}

export async function openVault(
  pin: string,
  envelope: Envelope,
): Promise<{ vault: Vault; bits: Uint8Array }> {
  const bits = await deriveBits(pin, b64ToBytes(envelope.salt), envelope.iterations);
  const key = await importVaultKey(bits);
  const vault = await decryptJson<Vault>(key, envelope.iv, envelope.ct);
  return { vault, bits };
}

/** Ключ устройства: неизвлекаемый, лежит в IndexedDB. */
export async function createDeviceKey(): Promise<CryptoKey> {
  return subtle().generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}

export async function wrapBits(deviceKey: CryptoKey, bits: Uint8Array): Promise<SealedBlob> {
  return encryptJson(deviceKey, bytesToB64(bits));
}

export async function unwrapBits(deviceKey: CryptoKey, blob: SealedBlob): Promise<Uint8Array> {
  const encoded = await decryptJson<string>(deviceKey, blob.iv, blob.ct);
  return b64ToBytes(encoded);
}
