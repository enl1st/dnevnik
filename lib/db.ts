import { clear, createStore, get, set } from 'idb-keyval';
import type { Envelope, SealedBlob } from './crypto';

let _store: ReturnType<typeof createStore> | undefined;
function store() {
  if (typeof indexedDB === 'undefined') {
    throw new Error('IndexedDB недоступен в этом окружении');
  }
  if (!_store) _store = createStore('dnevnik', 'kv');
  return _store;
}

const ENVELOPE_KEY = 'envelope';
const META_KEY = 'meta';
const DEVICE_KEY = 'device-key';
const DEVICE_BLOB = 'device-blob';

export interface Meta {
  schema: number;
  deviceUnlock: boolean;
  credentialId: string | null;
  autolockMin: number;
}

export const DEFAULT_META: Meta = {
  schema: 1,
  deviceUnlock: false,
  credentialId: null,
  autolockMin: 5,
};

export async function loadEnvelope(): Promise<Envelope | null> {
  return (await get<Envelope>(ENVELOPE_KEY, store())) ?? null;
}

export async function saveEnvelope(envelope: Envelope): Promise<void> {
  await set(ENVELOPE_KEY, envelope, store());
}

export async function loadMeta(): Promise<Meta> {
  const stored = await get<Partial<Meta>>(META_KEY, store());
  return { ...DEFAULT_META, ...(stored ?? {}) };
}

export async function saveMeta(patch: Partial<Meta>): Promise<Meta> {
  const next = { ...(await loadMeta()), ...patch };
  await set(META_KEY, next, store());
  return next;
}

export async function loadDeviceKey(): Promise<CryptoKey | null> {
  return (await get<CryptoKey>(DEVICE_KEY, store())) ?? null;
}

export async function saveDeviceKey(key: CryptoKey): Promise<void> {
  await set(DEVICE_KEY, key, store());
}

export async function loadDeviceBlob(): Promise<SealedBlob | null> {
  return (await get<SealedBlob>(DEVICE_BLOB, store())) ?? null;
}

export async function saveDeviceBlob(blob: SealedBlob): Promise<void> {
  await set(DEVICE_BLOB, blob, store());
}

/** Полное удаление: хранилище, кеши service worker, база целиком. */
export async function clearEverything(): Promise<void> {
  if (typeof indexedDB !== 'undefined') {
    await clear(store());
  }
  if (typeof caches !== 'undefined') {
    const keys = await caches.keys();
    await Promise.all(keys.map((key) => caches.delete(key)));
  }
  try {
    if (typeof indexedDB !== 'undefined') indexedDB.deleteDatabase('dnevnik');
  } catch {
    // База удалится при следующей перезагрузке — данные уже стёрты.
  }
}
