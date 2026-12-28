import OBR, { Image, isImage, Metadata, Player } from "@owlbear-rodeo/sdk";
import { EXTENSION_ID, getTokenDisplayName } from "./bubbles";

export const LOCK_ROOM_META_KEY = `${EXTENSION_ID}/char-locks`;
export const LOCK_PLAYER_META_KEY = `${EXTENSION_ID}/char-lock`;
export const CHANNEL_LOCK_SYNC = `${EXTENSION_ID}/lock-sync`;

export interface CharacterLockEntry {
  playerId: string;
  playerName: string;
  tokenId: string;
  tokenName: string;
  tokenRawName?: string;
  tokenImageUrl?: string;
  lockedAt: number;
  epoch?: number;
}

export interface RoomLockState {
  locks: Record<string, CharacterLockEntry>;
  unlockedAt: Record<string, number>;
  unlockEpoch: Record<string, number>;
}

export type LockSyncMessage =
  | { type: "LOCK"; entry: CharacterLockEntry }
  | {
      type: "UNLOCK";
      playerId: string;
      unlockedAt: number;
      unlockEpoch?: number;
    }
  | {
      type: "UNLOCK_ALL";
      unlockedAt: number;
      unlockEpoch?: Record<string, number>;
    };

export function isValidLockEntry(value: unknown): value is CharacterLockEntry {
  if (!value || typeof value !== "object") return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.playerId === "string" &&
    v.playerId.length > 0 &&
    typeof v.playerName === "string" &&
    typeof v.tokenId === "string" &&
    v.tokenId.length > 0 &&
    typeof v.tokenName === "string" &&
    (v.tokenRawName === undefined || typeof v.tokenRawName === "string") &&
    (v.tokenImageUrl === undefined || typeof v.tokenImageUrl === "string") &&
    typeof v.lockedAt === "number" &&
    Number.isFinite(v.lockedAt) &&
    (v.epoch === undefined ||
      (typeof v.epoch === "number" && Number.isFinite(v.epoch)))
  );
}

export function isLockRevoked(
  entry: CharacterLockEntry,
  roomState: RoomLockState
): boolean {
  const minEpoch = roomState.unlockEpoch[entry.playerId] ?? 0;
  // When unlockEpoch has been used for this player and the entry carries an epoch,
  // compare monotonically so client/GM clock skew cannot defeat or resurrect locks.
  if (minEpoch > 0 && typeof entry.epoch === "number") {
    return entry.epoch < minEpoch;
  }
  const unlockedTs = roomState.unlockedAt[entry.playerId] ?? 0;
  return unlockedTs >= entry.lockedAt;
}

export function readRoomLockState(metadata: Metadata): RoomLockState {
  const raw = metadata?.[LOCK_ROOM_META_KEY];
  const locks: Record<string, CharacterLockEntry> = {};
  const unlockedAt: Record<string, number> = {};
  const unlockEpoch: Record<string, number> = {};

  if (raw && typeof raw === "object") {
    const obj = raw as Record<string, unknown>;
    if (obj.locks && typeof obj.locks === "object") {
      for (const [playerId, entry] of Object.entries(
        obj.locks as Record<string, unknown>
      )) {
        if (isValidLockEntry(entry) && entry.playerId === playerId) {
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
    if (obj.unlockEpoch && typeof obj.unlockEpoch === "object") {
      for (const [playerId, ep] of Object.entries(
        obj.unlockEpoch as Record<string, unknown>
      )) {
        if (typeof ep === "number" && Number.isFinite(ep)) {
          unlockEpoch[playerId] = ep;
        }
      }
    }
  }

  return { locks, unlockedAt, unlockEpoch };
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
    if (isLockRevoked(entry, roomState)) return;
    const prev = merged[entry.playerId];
    if (!prev) {
      merged[entry.playerId] = entry;
      return;
    }
    const prevEpoch = prev.epoch ?? 0;
    const nextEpoch = entry.epoch ?? 0;
    if (
      nextEpoch > prevEpoch ||
      (nextEpoch === prevEpoch && entry.lockedAt > prev.lockedAt)
    ) {
      merged[entry.playerId] = entry;
    }
  };

  for (const player of players) {
    const entry = readPlayerLockMeta(player.metadata);
    if (entry && entry.playerId === player.id) {
      consider(entry);
    }
  }

  if (localMyLock && localMyLock.playerId === myPlayerId) {
    consider(localMyLock);
  }

  for (const [playerId, entry] of Object.entries(merged)) {
    if (isLockRevoked(entry, roomState)) {
      delete merged[playerId];
    }
  }

  return merged;
}

export function resolveLockedTokenOnScene(
  lock: CharacterLockEntry,
  sceneTokens: Image[]
): Image | null {
  // 1. Primary binding: exact Owlbear token ID
  const exact = sceneTokens.find((tk) => tk.id === lock.tokenId);
  if (exact) return exact;

  // 2. Fallback across scenes/renames: unique portrait image URL
  if (lock.tokenImageUrl) {
    const byImage = sceneTokens.filter(
      (tk) => tk.image?.url === lock.tokenImageUrl
    );
    if (byImage.length === 1) return byImage[0];
  }

  // 3. Fallback: unique raw token asset name (unaffected by map label edits)
  const rawName = lock.tokenRawName?.trim().toLowerCase() ?? "";
  if (rawName) {
    const byRawName = sceneTokens.filter(
      (tk) => (tk.name ?? "").trim().toLowerCase() === rawName
    );
    if (byRawName.length === 1) return byRawName[0];
  }

  // 4. Fallback: unique display name match
  const targetName = lock.tokenName.trim().toLowerCase();
  if (targetName) {
    const byName = sceneTokens.filter(
      (tk) => getTokenDisplayName(tk, "").trim().toLowerCase() === targetName
    );
    if (byName.length === 1) return byName[0];
  }

  // 5. Fallback: unique token created/owned by this player ID
  const byOwner = sceneTokens.filter(
    (tk) =>
      (tk.layer === "CHARACTER" || tk.layer === "MOUNT") &&
      tk.createdUserId === lock.playerId
  );
  if (byOwner.length === 1) return byOwner[0];

  return null;
}

export function findOtherOwnerOfToken(
  token: Image,
  myPlayerId: string,
  effectiveLocks: Record<string, CharacterLockEntry>,
  sceneTokens: Image[],
  allSceneTokenIds?: Set<string>
): CharacterLockEntry | null {
  for (const entry of Object.values(effectiveLocks)) {
    if (entry.playerId === myPlayerId) continue;
    if (entry.tokenId === token.id) return entry;

    // Fallback when another player's locked token was re-placed on a new scene.
    // Use unfiltered scene IDs when available so hidden/fogged tokens do not
    // cause false conflicts with same-named visible tokens.
    const hasExactOnScene = allSceneTokenIds
      ? allSceneTokenIds.has(entry.tokenId)
      : sceneTokens.some((tk) => tk.id === entry.tokenId);
    if (!hasExactOnScene) {
      const resolved = resolveLockedTokenOnScene(entry, sceneTokens);
      if (resolved?.id === token.id) return entry;
    }
  }
  return null;
}

async function fetchFreshRoomLockState(
  fallback: RoomLockState
): Promise<RoomLockState> {
  try {
    const meta = await OBR.room.getMetadata();
    return readRoomLockState(meta);
  } catch {
    return fallback;
  }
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
): Promise<{
  nextState: RoomLockState;
  entry: CharacterLockEntry;
  persisted: boolean;
}> {
  const freshState = await fetchFreshRoomLockState(currentRoomState);
  const stampedEntry: CharacterLockEntry = {
    ...entry,
    epoch: freshState.unlockEpoch[entry.playerId] ?? 0,
  };

  let playerMetaOk = false;
  try {
    await OBR.player.setMetadata({
      [LOCK_PLAYER_META_KEY]: stampedEntry,
    });
    playerMetaOk = true;
  } catch {
    playerMetaOk = false;
  }

  const nextState: RoomLockState = {
    locks: {
      ...freshState.locks,
      [stampedEntry.playerId]: stampedEntry,
    },
    unlockedAt: { ...freshState.unlockedAt },
    unlockEpoch: { ...freshState.unlockEpoch },
  };

  const roomMetaOk = await persistRoomLockState(nextState);
  if (!playerMetaOk && !roomMetaOk) {
    return { nextState: freshState, entry: stampedEntry, persisted: false };
  }

  saveLocalLock(OBR.room.id, stampedEntry);

  const msg: LockSyncMessage = { type: "LOCK", entry: stampedEntry };
  await OBR.broadcast.sendMessage(CHANNEL_LOCK_SYNC, msg, {
    destination: "REMOTE",
  });

  return {
    nextState: roomMetaOk ? nextState : freshState,
    entry: stampedEntry,
    persisted: true,
  };
}

export async function gmAssignPlayerLock(
  playerId: string,
  playerName: string,
  token: Image,
  currentRoomState: RoomLockState
): Promise<RoomLockState> {
  const role = await OBR.player.getRole();
  if (role !== "GM") return currentRoomState;

  const freshState = await fetchFreshRoomLockState(currentRoomState);
  const existing = freshState.locks[playerId];
  const nextEpoch = Math.max(
    (freshState.unlockEpoch[playerId] ?? 0) + 1,
    typeof existing?.epoch === "number" ? existing.epoch + 1 : 0
  );
  const entry: CharacterLockEntry = {
    playerId,
    playerName,
    tokenId: token.id,
    tokenName: getTokenDisplayName(token, token.name || "Unnamed token"),
    tokenRawName: token.name || "",
    tokenImageUrl: token.image?.url || "",
    lockedAt: Date.now(),
    epoch: nextEpoch,
  };

  // Clear any conflicting lock held on this exact token by another player
  const nextLocks: Record<string, CharacterLockEntry> = { ...freshState.locks };
  const nextUnlockedAt = { ...freshState.unlockedAt };
  const nextUnlockEpoch = { ...freshState.unlockEpoch, [playerId]: nextEpoch };

  for (const [pid, other] of Object.entries(nextLocks)) {
    if (pid !== playerId && other.tokenId === token.id) {
      delete nextLocks[pid];
      nextUnlockedAt[pid] = Math.max(Date.now(), (nextUnlockedAt[pid] ?? 0) + 1, other.lockedAt);
      nextUnlockEpoch[pid] = Math.max((nextUnlockEpoch[pid] ?? 0) + 1, (other.epoch ?? 0) + 1);
    }
  }
  nextLocks[playerId] = entry;

  const nextState: RoomLockState = {
    locks: nextLocks,
    unlockedAt: nextUnlockedAt,
    unlockEpoch: nextUnlockEpoch,
  };

  const persisted = await persistRoomLockState(nextState);
  if (!persisted) return freshState;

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

  const freshState = await fetchFreshRoomLockState(currentRoomState);
  const existing = freshState.locks[playerId];
  const ts = Math.max(
    Date.now(),
    (freshState.unlockedAt[playerId] ?? 0) + 1,
    existing ? existing.lockedAt : 0
  );
  const nextEpoch = Math.max(
    (freshState.unlockEpoch[playerId] ?? 0) + 1,
    typeof existing?.epoch === "number" ? existing.epoch + 1 : 0
  );
  const nextLocks = { ...freshState.locks };
  delete nextLocks[playerId];

  const nextState: RoomLockState = {
    locks: nextLocks,
    unlockedAt: {
      ...freshState.unlockedAt,
      [playerId]: ts,
    },
    unlockEpoch: {
      ...freshState.unlockEpoch,
      [playerId]: nextEpoch,
    },
  };

  const persisted = await persistRoomLockState(nextState);
  if (!persisted) return freshState;

  const msg: LockSyncMessage = {
    type: "UNLOCK",
    playerId,
    unlockedAt: ts,
    unlockEpoch: nextEpoch,
  };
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

  const freshState = await fetchFreshRoomLockState(currentRoomState);
  const now = Date.now();
  const nextUnlockedAt = { ...freshState.unlockedAt };
  const nextUnlockEpoch = { ...freshState.unlockEpoch };
  const ids = new Set<string>([
    ...Object.keys(freshState.locks),
    ...playerIds,
  ]);
  const updatedEpochs: Record<string, number> = {};

  for (const pid of ids) {
    const existing = freshState.locks[pid];
    nextUnlockedAt[pid] = Math.max(
      now,
      (freshState.unlockedAt[pid] ?? 0) + 1,
      existing ? existing.lockedAt : 0
    );
    const nextEpoch = Math.max(
      (freshState.unlockEpoch[pid] ?? 0) + 1,
      typeof existing?.epoch === "number" ? existing.epoch + 1 : 0
    );
    nextUnlockEpoch[pid] = nextEpoch;
    updatedEpochs[pid] = nextEpoch;
  }

  const nextState: RoomLockState = {
    locks: {},
    unlockedAt: nextUnlockedAt,
    unlockEpoch: nextUnlockEpoch,
  };

  const persisted = await persistRoomLockState(nextState);
  if (!persisted) return freshState;

  const msg: LockSyncMessage = {
    type: "UNLOCK_ALL",
    unlockedAt: now,
    unlockEpoch: updatedEpochs,
  };
  await OBR.broadcast.sendMessage(CHANNEL_LOCK_SYNC, msg, {
    destination: "REMOTE",
  });

  return nextState;
}

export async function gmPersistIncomingLock(
  entry: CharacterLockEntry,
  currentRoomState: RoomLockState
): Promise<{ nextState: RoomLockState; rejected: boolean }> {
  const role = await OBR.player.getRole();
  if (role !== "GM") return { nextState: currentRoomState, rejected: false };

  const [freshState, players, ready] = await Promise.all([
    fetchFreshRoomLockState(currentRoomState),
    OBR.party.getPlayers().catch(() => [] as Player[]),
    OBR.scene.isReady().catch(() => false),
  ]);

  if (isLockRevoked(entry, freshState)) {
    return { nextState: freshState, rejected: true };
  }

  let allSceneTokens: Image[] = [];
  if (ready) {
    try {
      allSceneTokens = await OBR.scene.items.getItems(isImage);
    } catch {
      allSceneTokens = [];
    }
  }

  const mergedLocks = mergeEffectiveLocks(freshState, players, null, "");

  // Reject if another player already owns the exact same token (or unique re-placed name)
  for (const existing of Object.values(mergedLocks)) {
    if (existing.playerId === entry.playerId) continue;
    const conflictExact = existing.tokenId === entry.tokenId;
    const existingHasSceneToken = allSceneTokens.some(
      (tk) => tk.id === existing.tokenId
    );
    let conflictByFallback = false;
    if (!existingHasSceneToken) {
      const resolved = resolveLockedTokenOnScene(existing, allSceneTokens);
      conflictByFallback = resolved?.id === entry.tokenId;
    }

    if (conflictExact || conflictByFallback) {
      const nextState = await gmUnlockPlayer(entry.playerId, freshState);
      return { nextState, rejected: true };
    }
  }

  const nextState: RoomLockState = {
    locks: {
      ...freshState.locks,
      [entry.playerId]: entry,
    },
    unlockedAt: { ...freshState.unlockedAt },
    unlockEpoch: { ...freshState.unlockEpoch },
  };
  const persisted = await persistRoomLockState(nextState);
  return { nextState: persisted ? nextState : freshState, rejected: false };
}
