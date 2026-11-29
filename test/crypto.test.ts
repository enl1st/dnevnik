import { describe, expect, it } from 'vitest';
import {
  decryptJson,
  deriveBits,
  encryptJson,
  importVaultKey,
  openVault,
  sealVault,
} from '../lib/crypto';
import { emptyVault } from '../lib/types';
import { profile } from './fixtures';

describe('шифрование', () => {
  it('AES-GCM туда и обратно', async () => {
    const bits = await deriveBits('4821', new Uint8Array(16).fill(7), 1000);
    const key = await importVaultKey(bits);
    const blob = await encryptJson(key, { hello: 'мир', n: 42 });
    await expect(decryptJson(key, blob.iv, blob.ct)).resolves.toEqual({ hello: 'мир', n: 42 });
  });

  it('один и тот же PIN даёт один и тот же ключ', async () => {
    const salt = new Uint8Array(16).fill(3);
    const a = await deriveBits('1234', salt, 1000);
    const b = await deriveBits('1234', salt, 1000);
    expect(Array.from(a)).toEqual(Array.from(b));
  });

  it('конверт открывается своим PIN и не открывается чужим', async () => {
    const vault = emptyVault(profile());
    const { envelope } = await sealVault('1234', vault);

    const opened = await openVault('1234', envelope);
    expect(opened.vault.profile.goal).toBe('observe');
    expect(opened.vault.version).toBe(1);

    await expect(openVault('4321', envelope)).rejects.toBeTruthy();
  }, 30_000);

  it('подмена шифротекста обнаруживается', async () => {
    const vault = emptyVault(profile());
    const { envelope } = await sealVault('1234', vault);
    const bytes = atob(envelope.ct);
    const tampered = `${String.fromCharCode(bytes.charCodeAt(0) ^ 1)}${bytes.slice(1)}`;
    await expect(openVault('1234', { ...envelope, ct: btoa(tampered) })).rejects.toBeTruthy();
  }, 30_000);
});
