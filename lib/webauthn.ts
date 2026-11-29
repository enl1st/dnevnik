import { b64ToBytes, bytesToB64 } from './crypto';

function rpId(): string {
  return window.location.hostname;
}

export function biometricSupported(): boolean {
  return typeof window !== 'undefined' && typeof window.PublicKeyCredential !== 'undefined';
}

export async function biometricAvailable(): Promise<boolean> {
  if (!biometricSupported()) return false;
  try {
    const fn = (
      window.PublicKeyCredential as unknown as {
        isUserVerifyingPlatformAuthenticatorAvailable?: () => Promise<boolean>;
      }
    ).isUserVerifyingPlatformAuthenticatorAvailable;
    if (typeof fn !== 'function') return false;
    return await fn.call(window.PublicKeyCredential);
  } catch {
    return false;
  }
}

/** Возвращает credentialId (base64) или null, если платформа не даёт биометрию. */
export async function registerBiometric(): Promise<string | null> {
  try {
    if (!(await biometricAvailable())) return null;
    const challenge = globalThis.crypto.getRandomValues(new Uint8Array(32));
    const userId = globalThis.crypto.getRandomValues(new Uint8Array(16));
    const credential = (await navigator.credentials.create({
      publicKey: {
        challenge,
        rp: { name: 'Дневник', id: rpId() },
        user: { id: userId, name: 'local', displayName: 'Дневник' },
        pubKeyCredParams: [
          { type: 'public-key', alg: -7 },
          { type: 'public-key', alg: -257 },
        ],
        authenticatorSelection: {
          userVerification: 'required',
          authenticatorAttachment: 'platform',
          residentKey: 'preferred',
        },
        timeout: 60_000,
        attestation: 'none',
      },
    })) as PublicKeyCredential | null;
    if (!credential) return null;
    return bytesToB64(new Uint8Array(credential.rawId));
  } catch {
    return null;
  }
}

export async function assertBiometric(credentialId: string): Promise<boolean> {
  try {
    const challenge = globalThis.crypto.getRandomValues(new Uint8Array(32));
    const result = await navigator.credentials.get({
      publicKey: {
        challenge,
        rpId: rpId(),
        allowCredentials: [{ id: b64ToBytes(credentialId) as BufferSource, type: 'public-key' }],
        userVerification: 'required',
        timeout: 60_000,
      },
    });
    return Boolean(result);
  } catch {
    return false;
  }
}
