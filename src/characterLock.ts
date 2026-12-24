import OBR, { Image, Metadata, Player } from "@owlbear-rodeo/sdk";
import { EXTENSION_ID, getTokenDisplayName } from "./bubbles";

export const LOCK_ROOM_META_KEY = `${EXTENSION_ID}/char-locks`;
export const LOCK_PLAYER_META_KEY = `${EXTENSION_ID}/char-lock`;
export const CHANNEL_LOCK_SYNC = `${EXTENSION_ID}/lock-sync`;

export interface CharacterLockEntry {
  playerId: string;
  playerName: string;
  tokenId: string;
  tokenName: string;
  lockedAt: number;
}

export interface RoomLockState {
  locks: Record<string, CharacterLockEntry>;
  unlockedAt: Record<string, number>;
}

export type LockSyncMessage =
  | { type: "LOCK"; entry: CharacterLockEntry }
  | { type: "UNLOCK"; playerId: string; unlockedAt: number }
  | { type: "UNLOCK_ALL"; unlockedAt: number };

function isValidLockEntry(value: unknown): value is CharacterLockEntry {
  if (!value || typeof value !== "object") return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.playerId === "string" &&
    typeof v.playerName === "string" &&
    typeof v.tokenId === "string" &&
    typeof v.tokenName === "string" &&
    typeof v.lockedAt === "number"
  );
}

export function readRoomLockState(metadata: Metadata): RoomLockState {
  const raw = metadata?.[LOCK_ROOM_META_KEY];
  const locks: Record<string, CharacterLockEntry> = {};
  const unlockedAt: Record<string, number> = {};

  if (raw && typeof raw === "object") {
    const obj = raw as Record<string, unknown>;
    if (obj.locks && typeof obj.locks === "object") {
      for (const [playerId, entry] of Object.entries(
        obj.locks as Record<string, unknown>
      )) {
        if (isValidLockEntry(entry)) {
          locks[playerId] = entry;
        }
      }
    }
    if (obj.unlockedAt && typeof obj.unlockedAt === "object") {
      for (const [playerId, ts] of Object.entries(
        obj.unlockedAt as Record<string, unknown>
      )) {
        if (typeof ts === "number" && Number.isFinite(ts)) {
          unlockedAt[playerId] = ts;
        }
      }
    }
  }

  return { locks, unlockedAt };
}

export function readPlayerLockMeta(
  metadata: Metadata | undefined
): CharacterLockEntry | null {
  const raw = metadata?.[LOCK_PLAYER_META_KEY];
  return isValidLockEntry(raw) ? raw : null;
}

function getLocalStorageKey(roomId: string): string {
  return `${EXTENSION_ID}:lock:${roomId}`;
}

export function loadLocalLock(roomId: string): CharacterLockEntry | null {
  try {
    const raw = localStorage.getItem(getLocalStorageKey(roomId));
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    return isValidLockEntry(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function saveLocalLock(
  roomId: string,
  entry: CharacterLockEntry | null
): void {
  try {
    const key = getLocalStorageKey(roomId);
    if (entry) {
      localStorage.setItem(key, JSON.stringify(entry));
    } else {
      localStorage.removeItem(key);
    }
  } catch {
    // ignore storage errors
  }
}

export function mergeEffectiveLocks(
  roomState: RoomLockState,
  players: Player[],
  localMyLock: CharacterLockEntry | null,
  myPlayerId: string
): Record<string, CharacterLockEntry> {
  const merged: Record<string, CharacterLockEntry> = { ...roomState.locks };

  const consider = (entry: CharacterLockEntry | null) => {
    if (!entry) return;
    const unlockedTs = roomState.unlockedAt[entry.playerId] ?? 0;
    if (unlockedTs >= entry.lockedAt) return;
    const prev = merged[entry.playerId];
    if (!prev || prev.lockedAt < entry.lockedAt) {
      merged[entry.playerId] = entry;
    }
  };

  for (const player of players) {
    consider(readPlayerLockMeta(player.metadata));
  }

  if (localMyLock && localMyLock.playerId === myPlayerId) {
    consider(localMyLock);
  }

  for (const [playerId, entry] of Object.entries(merged)) {
    const unlockedTs = roomState.unlockedAt[playerId] ?? 0;
    if (unlockedTs >= entry.lockedAt) {
      delete merged[playerId];
    }
  }

  return merged;
}

export function resolveLockedTokenOnScene(
  lock: CharacterLockEntry,
  sceneTokens: Image[]
): Image | null {
  const exact = sceneTokens.find((tk) => tk.id === lock.tokenId);
  if (exact) return exact;

  const targetName = lock.tokenName.trim().toLowerCase();
  if (!targetName) return null;

  const byName = sceneTokens.filter(
    (tk) => getTokenDisplayName(tk, "").trim().toLowerCase() === targetName
  );
  return byName.length === 1 ? byName[0] : null;
}

export function findOtherOwnerOfToken(
  token: Image,
  myPlayerId: string,
  effectiveLocks: Record<string, CharacterLockEntry>,
  sceneTokens: Image[]
): CharacterLockEntry | null {
  for (const entry of Object.values(effectiveLocks)) {
    if (entry.playerId === myPlayerId) continue;
    if (entry.tokenId === token.id) return entry;

    // Fallback when another player's locked token was re-placed on a new scene
    const hasExactOnScene = sceneTokens.some((tk) => tk.id === entry.tokenId);
    if (!hasExactOnScene) {
      const resolved = resolveLockedTokenOnScene(entry, sceneTokens);
      if (resolved?.id === token.id) return entry;
    }
  }
  return null;
}

async function persistRoomLockState(state: RoomLockState): Promise<boolean> {
  try {
    await OBR.room.setMetadata({
      [LOCK_ROOM_META_KEY]: state,
    });
    return true;
  } catch {
    return false;
  }
}

export async function clearMyLocalAndPlayerLock(): Promise<void> {
  saveLocalLock(OBR.room.id, null);
  try {
    await OBR.player.setMetadata({
      [LOCK_PLAYER_META_KEY]: null,
    });
  } catch {
    // ignore
  }
}

export async function claimCharacterLock(
  entry: CharacterLockEntry,
  currentRoomState: RoomLockState
): Promise<RoomLockState> {
  saveLocalLock(OBR.room.id, entry);

  try {
    await OBR.player.setMetadata({
      [LOCK_PLAYER_META_KEY]: entry,
    });
  } catch {
    // ignore
  }

  const nextState: RoomLockState = {
    locks: {
      ...currentRoomState.locks,
      [entry.playerId]: entry,
    },
    unlockedAt: { ...currentRoomState.unlockedAt },
  };

  await persistRoomLockState(nextState);

  const msg: LockSyncMessage = { type: "LOCK", entry };
  await OBR.broadcast.sendMessage(CHANNEL_LOCK_SYNC, msg, {
    destination: "REMOTE",
  });

  return nextState;
}

export async function gmUnlockPlayer(
  playerId: string,
  currentRoomState: RoomLockState
): Promise<RoomLockState> {
  const role = await OBR.player.getRole();
  if (role !== "GM") return currentRoomState;

  const ts = Date.now();
  const nextLocks = { ...currentRoomState.locks };
  delete nextLocks[playerId];

  const nextState: RoomLockState = {
    locks: nextLocks,
    unlockedAt: {
      ...currentRoomState.unlockedAt,
      [playerId]: ts,
    },
  };

  await persistRoomLockState(nextState);

  const msg: LockSyncMessage = { type: "UNLOCK", playerId, unlockedAt: ts };
  await OBR.broadcast.sendMessage(CHANNEL_LOCK_SYNC, msg, {
    destination: "REMOTE",
  });

  return nextState;
}

export async function gmUnlockAll(
  playerIds: string[],
  currentRoomState: RoomLockState
): Promise<RoomLockState> {
  const role = await OBR.player.getRole();
  if (role !== "GM") return currentRoomState;

  const ts = Date.now();
  const nextUnlockedAt = { ...currentRoomState.unlockedAt };
  for (const pid of Object.keys(currentRoomState.locks)) {
    nextUnlockedAt[pid] = ts;
  }
  for (const pid of playerIds) {
    nextUnlockedAt[pid] = ts;
  }

  const nextState: RoomLockState = {
    locks: {},
    unlockedAt: nextUnlockedAt,
  };

  await persistRoomLockState(nextState);

  const msg: LockSyncMessage = { type: "UNLOCK_ALL", unlockedAt: ts };
  await OBR.broadcast.sendMessage(CHANNEL_LOCK_SYNC, msg, {
    destination: "REMOTE",
  });

  return nextState;
}

export async function gmPersistIncomingLock(
  entry: CharacterLockEntry,
  currentRoomState: RoomLockState,
  sceneTokens: Image[]
): Promise<{ nextState: RoomLockState; rejected: boolean }> {
  const role = await OBR.player.getRole();
  if (role !== "GM") return { nextState: currentRoomState, rejected: false };

  const unlockedTs = currentRoomState.unlockedAt[entry.playerId] ?? 0;
  if (unlockedTs >= entry.lockedAt) {
    return { nextState: currentRoomState, rejected: true };
  }

  // Reject if another player already owns the exact same token
  for (const existing of Object.values(currentRoomState.locks)) {
    if (existing.playerId === entry.playerId) continue;
    const conflictExact = existing.tokenId === entry.tokenId;
    const existingHasSceneToken = sceneTokens.some(
      (tk) => tk.id === existing.tokenId
    );
    const conflictByName =
      !existingHasSceneToken &&
      existing.tokenName.trim().toLowerCase() ===
        entry.tokenName.trim().toLowerCase();

    if (conflictExact || conflictByName) {
      const nextState = await gmUnlockPlayer(entry.playerId, currentRoomState);
      return { nextState, rejected: true };
    }
  }

  const nextState: RoomLockState = {
    locks: {
      ...currentRoomState.locks,
      [entry.playerId]: entry,
    },
    unlockedAt: { ...currentRoomState.unlockedAt },
  };
  await persistRoomLockState(nextState);
  return { nextState, rejected: false };
}
