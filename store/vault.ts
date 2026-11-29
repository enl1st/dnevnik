'use client';

import { create } from 'zustand';
import type {
  Checkin,
  Concern,
  Entry,
  Goal,
  Profile,
  Screening,
  Settings,
  Vault,
} from '@/lib/types';
import { emptyVault } from '@/lib/types';
import {
  createDeviceKey,
  decryptJson,
  encryptJson,
  importVaultKey,
  openVault,
  sealVault,
  unwrapBits,
  wrapBits,
} from '@/lib/crypto';
import * as db from '@/lib/db';
import { dayKeyFromTs } from '@/lib/metrics';
import { assertBiometric, registerBiometric } from '@/lib/webauthn';

export type VaultStatus = 'booting' | 'onboarding' | 'locked' | 'unlocked' | 'error';

export interface SetupInput {
  goal: Goal;
  targetPerWeek?: number | null;
  goalAckNotMedical: boolean;
  concerns: Concern[];
  retention: 'minimal' | 'full';
  pin: string;
  settings: Settings;
}

interface VaultState {
  status: VaultStatus;
  vault: Vault | null;
  error: string | null;
  deviceUnlock: boolean;
  boot: () => Promise<void>;
  setup: (input: SetupInput) => Promise<void>;
  unlock: (pin: string) => Promise<boolean>;
  unlockWithDevice: () => Promise<boolean>;
  lock: () => void;
  updateProfile: (patch: Partial<Profile>) => void;
  updateSettings: (patch: Partial<Settings>) => void;
  addEntry: (entry: Entry) => void;
  updateEntry: (id: string, patch: Partial<Entry>) => void;
  deleteEntry: (id: string) => void;
  restoreEntry: (entry: Entry) => void;
  saveCheckin: (checkin: Checkin) => void;
  saveScreening: (screening: Screening) => void;
  dismissInsight: (id: string, until: string) => void;
  changePin: (pin: string) => Promise<boolean>;
  enableDeviceUnlock: () => Promise<boolean>;
  disableDeviceUnlock: () => Promise<void>;
  wipe: () => Promise<void>;
}

let sessionKey: CryptoKey | null = null;
let sessionBits: Uint8Array | null = null;
let saveTimer: ReturnType<typeof setTimeout> | null = null;
let pending: Vault | null = null;

async function flush(): Promise<void> {
  if (!pending || !sessionKey) return;
  const snapshot = pending;
  pending = null;
  try {
    const envelope = await db.loadEnvelope();
    if (!envelope) return;
    const { iv, ct } = await encryptJson(sessionKey, snapshot);
    await db.saveEnvelope({ ...envelope, iv, ct });
  } catch {
    // Запись не удалась (например, квота). Данные остаются в памяти,
    // следующее изменение попробует снова.
    pending = snapshot;
  }
}

function scheduleSave(vault: Vault): void {
  pending = vault;
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    saveTimer = null;
    void flush();
  }, 250);
}

function clearSession(): void {
  sessionKey = null;
  sessionBits = null;
  pending = null;
  if (saveTimer) {
    clearTimeout(saveTimer);
    saveTimer = null;
  }
}

export const useVault = create<VaultState>((set, get) => {
  function mutate(fn: (draft: Vault) => void): void {
    const current = get().vault;
    if (!current) return;
    const draft = structuredClone(current);
    fn(draft);
    set({ vault: draft });
    scheduleSave(draft);
  }

  return {
    status: 'booting',
    vault: null,
    error: null,
    deviceUnlock: false,

    boot: async () => {
      try {
        const meta = await db.loadMeta();
        const envelope = await db.loadEnvelope();
        if (!envelope) {
          set({ status: 'onboarding', deviceUnlock: false });
          return;
        }
        set({ status: 'locked', deviceUnlock: meta.deviceUnlock });
      } catch (err) {
        set({ status: 'error', error: err instanceof Error ? err.message : 'Не удалось открыть хранилище' });
      }
    },

    setup: async (input) => {
      const now = Date.now();
      const profile: Profile = {
        ageConfirmedAt: now,
        createdAt: now,
        goal: input.goal,
        targetPerWeek: input.targetPerWeek ?? null,
        goalAckNotMedical: input.goalAckNotMedical,
        concerns: input.concerns,
        retention: input.retention,
      };
      const vault = emptyVault(profile, input.settings);
      const { envelope, bits } = await sealVault(input.pin, vault);
      await db.saveEnvelope(envelope);
      await db.saveMeta({ schema: 1, autolockMin: input.settings.autolockMin });
      sessionBits = bits;
      sessionKey = await importVaultKey(bits);
      set({ vault, status: 'unlocked', error: null });
    },

    unlock: async (pin) => {
      try {
        const envelope = await db.loadEnvelope();
        if (!envelope) {
          set({ status: 'onboarding' });
          return false;
        }
        const { vault, bits } = await openVault(pin, envelope);
        sessionBits = bits;
        sessionKey = await importVaultKey(bits);
        set({ vault, status: 'unlocked', error: null });
        return true;
      } catch {
        return false;
      }
    },

    unlockWithDevice: async () => {
      try {
        const meta = await db.loadMeta();
        if (!meta.deviceUnlock) return false;
        if (meta.credentialId) {
          const ok = await assertBiometric(meta.credentialId);
          if (!ok) return false;
        }
        const [deviceKey, blob, envelope] = await Promise.all([
          db.loadDeviceKey(),
          db.loadDeviceBlob(),
          db.loadEnvelope(),
        ]);
        if (!deviceKey || !blob || !envelope) return false;
        const bits = await unwrapBits(deviceKey, blob);
        const key = await importVaultKey(bits);
        const vault = await decryptJson<Vault>(key, envelope.iv, envelope.ct);
        sessionBits = bits;
        sessionKey = key;
        set({ vault, status: 'unlocked', error: null });
        return true;
      } catch {
        return false;
      }
    },

    lock: () => {
      clearSession();
      set({ status: 'locked', vault: null });
    },

    updateProfile: (patch) => {
      mutate((draft) => {
        draft.profile = { ...draft.profile, ...patch };
      });
    },

    updateSettings: (patch) => {
      mutate((draft) => {
        draft.settings = { ...draft.settings, ...patch };
      });
      void db.saveMeta({ autolockMin: get().vault?.settings.autolockMin });
    },

    addEntry: (entry) => {
      mutate((draft) => {
        draft.entries.push(entry);
        draft.entries.sort((a, b) => a.at - b.at);
      });
    },

    updateEntry: (id, patch) => {
      mutate((draft) => {
        const index = draft.entries.findIndex((e) => e.id === id);
        if (index < 0) return;
        const next: Entry = { ...draft.entries[index], ...patch, updatedAt: Date.now() };
        if (patch.at !== undefined) next.localDate = dayKeyFromTs(patch.at);
        draft.entries[index] = next;
        draft.entries.sort((a, b) => a.at - b.at);
      });
    },

    deleteEntry: (id) => {
      mutate((draft) => {
        draft.entries = draft.entries.filter((e) => e.id !== id);
      });
    },

    restoreEntry: (entry) => {
      mutate((draft) => {
        if (draft.entries.some((e) => e.id === entry.id)) return;
        draft.entries.push(entry);
        draft.entries.sort((a, b) => a.at - b.at);
      });
    },

    saveCheckin: (checkin) => {
      mutate((draft) => {
        draft.checkins = [...draft.checkins.filter((c) => c.weekStart !== checkin.weekStart), checkin];
      });
    },

    saveScreening: (screening) => {
      mutate((draft) => {
        draft.screenings = [...draft.screenings, screening];
      });
    },

    dismissInsight: (id, until) => {
      mutate((draft) => {
        draft.dismissed = { ...draft.dismissed, [id]: until };
      });
    },

    changePin: async (pin) => {
      const vault = get().vault;
      if (!vault) return false;
      try {
        const { envelope, bits } = await sealVault(pin, vault);
        await db.saveEnvelope(envelope);
        sessionBits = bits;
        sessionKey = await importVaultKey(bits);
        const meta = await db.loadMeta();
        if (meta.deviceUnlock) {
          const deviceKey = await db.loadDeviceKey();
          if (deviceKey) await db.saveDeviceBlob(await wrapBits(deviceKey, bits));
        }
        return true;
      } catch {
        return false;
      }
    },

    enableDeviceUnlock: async () => {
      if (!sessionBits) return false;
      try {
        const credentialId = await registerBiometric();
        const deviceKey = await createDeviceKey();
        const blob = await wrapBits(deviceKey, sessionBits);
        await db.saveDeviceKey(deviceKey);
        await db.saveDeviceBlob(blob);
        await db.saveMeta({ deviceUnlock: true, credentialId });
        set({ deviceUnlock: true });
        return true;
      } catch {
        return false;
      }
    },

    disableDeviceUnlock: async () => {
      await db.saveMeta({ deviceUnlock: false, credentialId: null });
      set({ deviceUnlock: false });
    },

    wipe: async () => {
      clearSession();
      await db.clearEverything();
      set({ vault: null, status: 'onboarding', deviceUnlock: false, error: null });
    },
  };
});
