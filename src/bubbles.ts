import OBR, {
  AttachmentBehavior,
  buildLabel,
  isImage,
  Item,
  Label,
  Vector2,
} from "@owlbear-rodeo/sdk";
import {
  isTokenIdUnderFog,
  isTokenUnderFog,
  loadFogVisibilityState,
} from "./fogVisibility";

export const EXTENSION_ID = "com.owlbear.speech-bubbles";
export const BUBBLE_META_KEY = `${EXTENSION_ID}/bubble`;
export const CHANNEL_SAY = `${EXTENSION_ID}/say`;
export const CHANNEL_TYPING = `${EXTENSION_ID}/typing`;
export const CHANNEL_DISMISS = `${EXTENSION_ID}/dismiss`;
export const CHANNEL_CLEAR = `${EXTENSION_ID}/clear`;

export type BubbleStylePreset = "speech" | "whisper" | "shout" | "thought";
export type BubbleColorTheme = "default" | "gold" | "emerald" | "sapphire" | "crimson";

export interface TypingBroadcastPayload {
  tokenId: string;
  tokenName: string;
  senderPlayerId: string;
  active: boolean;
}

export interface DistanceConfig {
  enabled: boolean;
  clearCells: number;
  maxCells: number;
}

export interface SpeechBroadcastPayload {
  bubbleId: string;
  tokenId: string;
  tokenName: string;
  senderPlayerId: string;
  rawText: string;
  preset: BubbleStylePreset;
  colorTheme?: BubbleColorTheme;
  durationMs: number;
  showName: boolean;
  distance: DistanceConfig;
}

const COLOR_THEME_OVERRIDES: Record<
  Exclude<BubbleColorTheme, "default">,
  { backgroundColor: string; fillColor: string }
> = {
  gold: { backgroundColor: "#fef3c7", fillColor: "#451a03" },
  emerald: { backgroundColor: "#d1fae5", fillColor: "#064e3b" },
  sapphire: { backgroundColor: "#dbeafe", fillColor: "#1e3a8a" },
  crimson: { backgroundColor: "#fee2e2", fillColor: "#7f1d1d" },
};

export interface BubbleMetadata {
  tokenId: string;
  tokenName: string;
  previewText: string;
  expiresAt: number;
}

export const DEFAULT_PRESET_RANGES: Record<
  BubbleStylePreset,
  { clear: number; max: number }
> = {
  speech: { clear: 8, max: 16 },
  whisper: { clear: 3, max: 6 },
  shout: { clear: 18, max: 35 },
  thought: { clear: 2, max: 4 },
};

interface StyleConfig {
  backgroundColor: string;
  backgroundOpacity: number;
  fillColor: string;
  fontSize: number;
  fontWeight: number;
  cornerRadius: number;
  pointerWidth: number;
  pointerHeight: number;
}

const STYLE_PRESETS: Record<BubbleStylePreset, StyleConfig> = {
  speech: {
    backgroundColor: "#ffffff",
    backgroundOpacity: 0.96,
    fillColor: "#111827",
    fontSize: 16,
    fontWeight: 500,
    cornerRadius: 12,
    pointerWidth: 14,
    pointerHeight: 12,
  },
  whisper: {
    backgroundColor: "#334155",
    backgroundOpacity: 0.92,
    fillColor: "#e2e8f0",
    fontSize: 14,
    fontWeight: 400,
    cornerRadius: 12,
    pointerWidth: 10,
    pointerHeight: 10,
  },
  shout: {
    backgroundColor: "#dc2626",
    backgroundOpacity: 0.96,
    fillColor: "#ffffff",
    fontSize: 18,
    fontWeight: 700,
    cornerRadius: 10,
    pointerWidth: 16,
    pointerHeight: 14,
  },
  thought: {
    backgroundColor: "#eef2ff",
    backgroundOpacity: 0.94,
    fillColor: "#312e81",
    fontSize: 15,
    fontWeight: 400,
    cornerRadius: 18,
    pointerWidth: 8,
    pointerHeight: 10,
  },
};

interface ActiveAnimation {
  intervalId?: number;
  fadeOutTimer?: number;
  fadeOutInterval?: number;
  tokenId: string;
}

const activeAnimations = new Map<string, ActiveAnimation>();
const typingTimers = new Map<string, number>();

function getTypingItemId(tokenId: string): string {
  return `${EXTENSION_ID}/typing-${tokenId}`;
}

function getTokenIdFromTypingItemId(itemId: string): string | null {
  const prefix = `${EXTENSION_ID}/typing-`;
  return itemId.startsWith(prefix) ? itemId.slice(prefix.length) : null;
}

async function clearTypingIndicator(tokenId: string): Promise<void> {
  const typingId = getTypingItemId(tokenId);
  const prevTimer = typingTimers.get(typingId);
  if (prevTimer !== undefined) {
    window.clearTimeout(prevTimer);
    typingTimers.delete(typingId);
  }
  try {
    await OBR.scene.local.deleteItems([typingId]);
  } catch {
    // ignore
  }
}

async function hasOtherGmInParty(): Promise<boolean> {
  try {
    const [myConnId, players] = await Promise.all([
      OBR.player.getConnectionId(),
      OBR.party.getPlayers(),
    ]);
    return players.some(
      (p) => p.role === "GM" && p.connectionId !== myConnId
    );
  } catch {
    // Fail-closed: treat as no other GM when unable to verify
    return false;
  }
}

export async function renderTypingIndicator(
  payload: TypingBroadcastPayload
): Promise<void> {
  const ready = await OBR.scene.isReady();
  if (!ready) return;

  const typingId = getTypingItemId(payload.tokenId);
  const prevTimer = typingTimers.get(typingId);
  if (prevTimer !== undefined) {
    window.clearTimeout(prevTimer);
    typingTimers.delete(typingId);
  }

  if (!payload.active) {
    try {
      await OBR.scene.local.deleteItems([typingId]);
    } catch {
      // ignore
    }
    return;
  }

  const [speakers, role] = await Promise.all([
    OBR.scene.items.getItems((item) => item.id === payload.tokenId),
    OBR.player.getRole(),
  ]);
  const speaker = speakers[0];
  if (!speaker || (role !== "GM" && (!speaker.visible || (await isTokenIdUnderFog(speaker.id))))) {
    try {
      await OBR.scene.local.deleteItems([typingId]);
    } catch {
      // ignore
    }
    return;
  }

  for (const anim of activeAnimations.values()) {
    if (anim.tokenId === payload.tokenId) return;
  }

  const disableAttachment: AttachmentBehavior[] =
    role === "GM" ? ["ROTATION", "SCALE", "VISIBLE"] : ["ROTATION", "SCALE"];

  const bounds = await OBR.scene.items.getItemBounds([speaker.id]);
  const existing = await OBR.scene.local.getItems((i) => i.id === typingId);
  if (existing.length === 0) {
    const label = buildLabel()
      .id(typingId)
      .name("Typing")
      .plainText("...")
      .position({ x: bounds.center.x, y: bounds.min.y - 12 })
      .attachedTo(payload.tokenId)
      .disableAttachmentBehavior(disableAttachment)
      .layer("TEXT")
      .locked(true)
      .disableHit(true)
      .backgroundColor("#1f2937")
      .backgroundOpacity(0.82)
      .fillColor("#f3f4f6")
      .fontSize(15)
      .fontWeight(700)
      .padding(6)
      .cornerRadius(12)
      .pointerDirection("DOWN")
      .pointerWidth(10)
      .pointerHeight(8)
      .build();
    if (role !== "GM") {
      const [freshSpeaker] = await OBR.scene.items.getItems([payload.tokenId]);
      if (
        !freshSpeaker ||
        !freshSpeaker.visible ||
        (await isTokenIdUnderFog(payload.tokenId))
      ) {
        return;
      }
    }

    await OBR.scene.local.addItems([label]);
  }

  const timeoutId = window.setTimeout(() => {
    typingTimers.delete(typingId);
    void OBR.scene.local.deleteItems([typingId]).catch(() => {});
  }, 2600);
  typingTimers.set(typingId, timeoutId);
}

export async function broadcastTyping(
  tokenId: string,
  tokenName: string,
  active: boolean
): Promise<void> {
  const [senderPlayerId, role, speakers] = await Promise.all([
    OBR.player.getId(),
    OBR.player.getRole(),
    OBR.scene.items.getItems([tokenId]),
  ]);
  const speaker = speakers[0];
  if (!speaker) return;

  const concealed = !speaker.visible || (await isTokenIdUnderFog(speaker.id));
  if (concealed) {
    if (role !== "GM") return;
    if (!(await hasOtherGmInParty())) return;
  }

  const payload: TypingBroadcastPayload = {
    tokenId,
    tokenName: concealed ? "" : tokenName,
    senderPlayerId,
    active,
  };
  await OBR.broadcast.sendMessage(CHANNEL_TYPING, payload, {
    destination: "REMOTE",
  });
}

export function getTokenDisplayName(
  item: Item,
  fallback = "Unnamed token"
): string {
  if (isImage(item) && item.text?.plainText?.trim()) {
    return item.text.plainText.trim();
  }
  if (item.name?.trim()) {
    return item.name.trim();
  }
  return fallback;
}

function wrapText(text: string, maxCharsPerLine = 32): string {
  const paragraphs = text.split(/\r?\n/);
  const lines: string[] = [];

  for (const paragraph of paragraphs) {
    const words = paragraph.trim().split(/\s+/).filter(Boolean);
    if (words.length === 0) {
      lines.push("");
      continue;
    }

    let current = "";
    for (const word of words) {
      if (!current) {
        current = word;
      } else if (current.length + 1 + word.length <= maxCharsPerLine) {
        current += " " + word;
      } else {
        lines.push(current);
        current = word;
      }
    }
    if (current) {
      lines.push(current);
    }
  }

  return lines.join("\n");
}

function hashSeed(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/**
 * Replaces a portion of letters/digits with '#' deterministically,
 * keeping spaces, newlines, and punctuation intact.
 */
export function garbleText(
  text: string,
  ratio: number,
  seedStr: string
): string {
  const clamped = Math.max(0, Math.min(0.9, ratio));
  if (clamped <= 0) return text;

  let seed = hashSeed(seedStr);
  const chars = Array.from(text);

  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    if (/[\p{L}\p{N}]/u.test(ch)) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      const roll = seed / 4294967296;
      if (roll < clamped) {
        chars[i] = "#";
      }
    }
  }

  return chars.join("");
}

function formatBubbleText(
  rawText: string,
  preset: BubbleStylePreset,
  tokenName?: string
): string {
  let content = rawText.trim();
  if (preset === "thought") {
    content = `(${content})`;
  } else if (preset === "whisper") {
    content = `*${content}*`;
  }

  const wrapped = wrapText(content);
  return tokenName ? `${tokenName}:\n${wrapped}` : wrapped;
}

export function getBubbleMetadata(item: Item): BubbleMetadata | null {
  const meta = item.metadata?.[BUBBLE_META_KEY];
  if (
    meta &&
    typeof meta === "object" &&
    "expiresAt" in meta &&
    "tokenId" in meta
  ) {
    return meta as BubbleMetadata;
  }
  return null;
}

function cancelAnimation(bubbleId: string): void {
  const anim = activeAnimations.get(bubbleId);
  if (!anim) return;
  if (anim.intervalId !== undefined) window.clearInterval(anim.intervalId);
  if (anim.fadeOutTimer !== undefined) window.clearTimeout(anim.fadeOutTimer);
  if (anim.fadeOutInterval !== undefined) window.clearInterval(anim.fadeOutInterval);
  activeAnimations.delete(bubbleId);
}

export async function removeLocalBubble(bubbleId: string): Promise<void> {
  cancelAnimation(bubbleId);
  try {
    await OBR.scene.local.deleteItems([bubbleId]);
  } catch {
    // ignore if already deleted or scene closed
  }
}

export async function clearAllLocalBubbles(): Promise<void> {
  for (const id of Array.from(activeAnimations.keys())) {
    cancelAnimation(id);
  }
  const items = await OBR.scene.local.getItems(
    (item) => getBubbleMetadata(item) !== null
  );
  if (items.length > 0) {
    await OBR.scene.local.deleteItems(items.map((i) => i.id));
  }
}

export async function removeBubblesForHiddenTokens(
  sceneItems?: Item[]
): Promise<boolean> {
  const ready = await OBR.scene.isReady();
  if (!ready) return false;

  const role = await OBR.player.getRole();
  if (role === "GM") return false;

  const localItems = await OBR.scene.local.getItems(
    (item) =>
      getBubbleMetadata(item) !== null ||
      getTokenIdFromTypingItemId(item.id) !== null
  );

  // Fast exit when there are no active local bubbles or typing indicators
  if (localItems.length === 0 && activeAnimations.size === 0) {
    return false;
  }

  const items = sceneItems ?? (await OBR.scene.items.getItems());
  const itemById = new Map(items.map((item) => [item.id, item]));

  const candidateTokenIds = new Set<string>();
  for (const item of localItems) {
    const meta = getBubbleMetadata(item);
    if (meta) candidateTokenIds.add(meta.tokenId);
    const typingTokenId = getTokenIdFromTypingItemId(item.id);
    if (typingTokenId) candidateTokenIds.add(typingTokenId);
  }
  for (const anim of activeAnimations.values()) {
    candidateTokenIds.add(anim.tokenId);
  }

  const fogState = await loadFogVisibilityState(
    items,
    Array.from(candidateTokenIds)
  );
  const visibleIds = new Set<string>();
  for (const tokenId of candidateTokenIds) {
    const token = itemById.get(tokenId);
    if (token && token.visible && !isTokenUnderFog(token, fogState)) {
      visibleIds.add(tokenId);
    }
  }

  const bubbleIdsToRemove: string[] = [];
  const typingTokenIdsToRemove: string[] = [];

  for (const item of localItems) {
    const meta = getBubbleMetadata(item);
    if (meta && !visibleIds.has(meta.tokenId)) {
      bubbleIdsToRemove.push(item.id);
      continue;
    }
    const typingTokenId = getTokenIdFromTypingItemId(item.id);
    if (typingTokenId && !visibleIds.has(typingTokenId)) {
      typingTokenIdsToRemove.push(typingTokenId);
    }
  }

  for (const [bubbleId, anim] of Array.from(activeAnimations.entries())) {
    if (!visibleIds.has(anim.tokenId) && !bubbleIdsToRemove.includes(bubbleId)) {
      bubbleIdsToRemove.push(bubbleId);
    }
  }

  for (const bubbleId of bubbleIdsToRemove) {
    cancelAnimation(bubbleId);
  }
  const typingIdsToDelete = typingTokenIdsToRemove.map((tokenId) => {
    const id = getTypingItemId(tokenId);
    const prevTimer = typingTimers.get(id);
    if (prevTimer !== undefined) {
      window.clearTimeout(prevTimer);
      typingTimers.delete(id);
    }
    return id;
  });

  const idsToDelete = [...bubbleIdsToRemove, ...typingIdsToDelete];
  if (idsToDelete.length > 0) {
    try {
      await OBR.scene.local.deleteItems(idsToDelete);
    } catch {
      // ignore if already deleted or scene closed
    }
    return bubbleIdsToRemove.length > 0;
  }

  return false;
}

export async function pruneExpiredLocalBubbles(): Promise<Label[]> {
  const items = await OBR.scene.local.getItems<Label>(
    (item): item is Label =>
      item.type === "LABEL" && getBubbleMetadata(item) !== null
  );
  const now = Date.now();
  const expiredIds: string[] = [];
  const active: Label[] = [];

  for (const item of items) {
    const meta = getBubbleMetadata(item);
    if (!meta) continue;
    if (meta.expiresAt <= now) {
      expiredIds.push(item.id);
    } else {
      active.push(item);
    }
  }

  if (expiredIds.length > 0) {
    for (const id of expiredIds) cancelAnimation(id);
    await OBR.scene.local.deleteItems(expiredIds);
  }

  return active;
}

async function resolveListenerText(
  payload: SpeechBroadcastPayload,
  speakerPos: Vector2,
  listenerTokenId: string | null
): Promise<string | null> {
  const { rawText, distance, senderPlayerId, bubbleId } = payload;
  if (!distance.enabled) return rawText;

  const [role, myPlayerId] = await Promise.all([
    OBR.player.getRole(),
    OBR.player.getId(),
  ]);

  // GM and the player who sent the message always hear clearly
  if (role === "GM" || myPlayerId === senderPlayerId) {
    return rawText;
  }

  // Find listener tokens on the scene
  const sceneItems = await OBR.scene.items.getItems(isImage);
  let listenerTokens: Item[] = [];

  if (listenerTokenId) {
    const picked = sceneItems.find((i) => i.id === listenerTokenId);
    if (picked) listenerTokens = [picked];
  }

  if (listenerTokens.length === 0) {
    listenerTokens = sceneItems.filter(
      (i) =>
        (i.layer === "CHARACTER" || i.layer === "MOUNT") &&
        i.createdUserId === myPlayerId
    );
  }

  // If the player has no character tokens on the map, let them hear normally
  if (listenerTokens.length === 0) {
    return rawText;
  }

  let minDistance = Infinity;
  for (const lt of listenerTokens) {
    if (lt.id === payload.tokenId) {
      minDistance = 0;
      break;
    }
    const bounds = await OBR.scene.items.getItemBounds([lt.id]);
    const dist = await OBR.scene.grid.getDistance(speakerPos, bounds.center);
    if (dist < minDistance) minDistance = dist;
  }

  if (minDistance <= distance.clearCells) {
    return rawText;
  }

  if (minDistance > distance.maxCells) {
    return null;
  }

  const span = Math.max(1, distance.maxCells - distance.clearCells);
  const progress = (minDistance - distance.clearCells) / span;
  const garbleRatio = 0.25 + progress * 0.55; // 25% .. 80% '#'
  return garbleText(rawText, garbleRatio, bubbleId);
}

export async function renderReceivedSpeechBubble(
  payload: SpeechBroadcastPayload,
  listenerTokenId: string | null,
  bubbleLabelPrefix = "Speech"
): Promise<{ tokenName: string; heardText: string; preset: BubbleStylePreset } | null> {
  const ready = await OBR.scene.isReady();
  if (!ready) return null;

  const [speakerItems, role] = await Promise.all([
    OBR.scene.items.getItems((item) => item.id === payload.tokenId),
    OBR.player.getRole(),
  ]);
  const speaker = speakerItems[0];

  // Clear typing indicator if active
  await clearTypingIndicator(payload.tokenId);

  // Never render or log bubbles for missing, hidden, or fog-covered tokens for non-GM players
  if (
    !speaker ||
    (role !== "GM" && (!speaker.visible || (await isTokenIdUnderFog(speaker.id))))
  ) {
    return null;
  }

  const bounds = await OBR.scene.items.getItemBounds([speaker.id]);
  const heardText = await resolveListenerText(
    payload,
    bounds.center,
    listenerTokenId
  );

  // Too far away to hear anything
  if (heardText === null) return null;

  // Remove any previous local bubble on this same token
  for (const [existingId, anim] of activeAnimations.entries()) {
    if (anim.tokenId === payload.tokenId) {
      await removeLocalBubble(existingId);
    }
  }
  const existingLocal = await OBR.scene.local.getItems((item) => {
    const meta = getBubbleMetadata(item);
    return meta?.tokenId === payload.tokenId;
  });
  if (existingLocal.length > 0) {
    await OBR.scene.local.deleteItems(existingLocal.map((i) => i.id));
  }

  const baseStyle = STYLE_PRESETS[payload.preset];
  const colorOverride =
    payload.colorTheme && payload.colorTheme !== "default"
      ? COLOR_THEME_OVERRIDES[payload.colorTheme]
      : null;
  const style = colorOverride ? { ...baseStyle, ...colorOverride } : baseStyle;
  const fullFormatted = formatBubbleText(
    heardText,
    payload.preset,
    payload.showName ? payload.tokenName : undefined
  );
  const chars = Array.from(fullFormatted);
  const initialChars = chars.slice(0, Math.min(2, chars.length)).join("");

  const metadata: BubbleMetadata = {
    tokenId: payload.tokenId,
    tokenName: payload.tokenName,
    previewText: heardText.trim(),
    expiresAt: Date.now() + payload.durationMs,
  };

  const disableAttachment: AttachmentBehavior[] =
    role === "GM" ? ["ROTATION", "SCALE", "VISIBLE"] : ["ROTATION", "SCALE"];

  const label = buildLabel()
    .id(payload.bubbleId)
    .name(`${bubbleLabelPrefix}: ${payload.tokenName}`)
    .plainText(initialChars)
    .position({
      x: bounds.center.x,
      y: bounds.min.y - 12,
    })
    .attachedTo(payload.tokenId)
    .disableAttachmentBehavior(disableAttachment)
    .layer("TEXT")
    .locked(true)
    .disableHit(true)
    .backgroundColor(style.backgroundColor)
    .backgroundOpacity(0.1)
    .fillColor(style.fillColor)
    .fillOpacity(0.1)
    .fontSize(style.fontSize)
    .fontWeight(style.fontWeight)
    .padding(10)
    .cornerRadius(style.cornerRadius)
    .pointerDirection("DOWN")
    .pointerWidth(style.pointerWidth)
    .pointerHeight(style.pointerHeight)
    .minViewScale(0.35)
    .maxViewScale(2.5)
    .metadata({
      [BUBBLE_META_KEY]: metadata,
    })
    .build();

  if (role !== "GM") {
    const [freshSpeaker] = await OBR.scene.items.getItems([payload.tokenId]);
    if (
      !freshSpeaker ||
      !freshSpeaker.visible ||
      (await isTokenIdUnderFog(payload.tokenId))
    ) {
      return null;
    }
  }

  await OBR.scene.local.addItems([label]);

  const animState: ActiveAnimation = { tokenId: payload.tokenId };
  activeAnimations.set(payload.bubbleId, animState);

  // Live typewriter + fade-in animation
  const tickMs = 30;
  const fadeInMs = 240;
  const typeDurationMs = Math.min(1500, Math.max(240, chars.length * 26));
  const startTime = Date.now();

  animState.intervalId = window.setInterval(() => {
    const elapsed = Date.now() - startTime;
    const fadeProgress = Math.min(1, elapsed / fadeInMs);
    const typeProgress = Math.min(1, elapsed / typeDurationMs);
    const charCount = Math.max(1, Math.ceil(typeProgress * chars.length));
    const currentText = chars.slice(0, charCount).join("");

    void OBR.scene.local.updateItems<Label>(
      [payload.bubbleId],
      (draft) => {
        for (const item of draft) {
          item.text.plainText = currentText;
          item.style.backgroundOpacity =
            style.backgroundOpacity * fadeProgress;
          item.text.style.fillOpacity = fadeProgress;
        }
      },
      true
    );

    if (fadeProgress >= 1 && typeProgress >= 1) {
      if (animState.intervalId !== undefined) {
        window.clearInterval(animState.intervalId);
        animState.intervalId = undefined;
      }
    }
  }, tickMs);

  // Schedule smooth fade-out and removal
  const fadeOutDurationMs = 320;
  const fadeOutDelay = Math.max(
    typeDurationMs + 200,
    payload.durationMs - fadeOutDurationMs
  );

  animState.fadeOutTimer = window.setTimeout(() => {
    const fadeStart = Date.now();
    animState.fadeOutInterval = window.setInterval(() => {
      const elapsed = Date.now() - fadeStart;
      const remaining = Math.max(0, 1 - elapsed / fadeOutDurationMs);

      void OBR.scene.local.updateItems<Label>(
        [payload.bubbleId],
        (draft) => {
          for (const item of draft) {
            item.style.backgroundOpacity =
              style.backgroundOpacity * remaining;
            item.text.style.fillOpacity = remaining;
          }
        },
        true
      );

      if (remaining <= 0) {
        void removeLocalBubble(payload.bubbleId);
      }
    }, tickMs);
  }, fadeOutDelay);
  return {
    tokenName: payload.tokenName,
    heardText: heardText.trim(),
    preset: payload.preset,
  };
}

export async function broadcastSpeechBubble(params: {
  token: Item;
  text: string;
  preset: BubbleStylePreset;
  colorTheme?: BubbleColorTheme;
  durationMs: number;
  showName: boolean;
  distance: DistanceConfig;
}): Promise<void> {
  const [senderPlayerId, role, latestItems] = await Promise.all([
    OBR.player.getId(),
    OBR.player.getRole(),
    OBR.scene.items.getItems([params.token.id]),
  ]);
  const token = latestItems[0];
  if (!token) return;

  const concealed = !token.visible || (await isTokenIdUnderFog(token.id));

  // Non-GM players cannot broadcast bubbles from hidden or fog-covered tokens
  if (role !== "GM" && concealed) return;

  const destination =
    !concealed || (await hasOtherGmInParty()) ? "ALL" : "LOCAL";

  const payload: SpeechBroadcastPayload = {
    bubbleId: crypto.randomUUID(),
    tokenId: token.id,
    tokenName: getTokenDisplayName(token),
    senderPlayerId,
    rawText: params.text.trim(),
    preset: params.preset,
    colorTheme: params.colorTheme ?? "default",
    durationMs: params.durationMs,
    showName: params.showName,
    distance: params.distance,
  };

  await OBR.broadcast.sendMessage(CHANNEL_SAY, payload, { destination });
}

export async function broadcastDismissBubble(bubbleId: string): Promise<void> {
  await OBR.broadcast.sendMessage(
    CHANNEL_DISMISS,
    { bubbleId },
    { destination: "ALL" }
  );
}

export async function broadcastClearAll(): Promise<void> {
  await OBR.broadcast.sendMessage(CHANNEL_CLEAR, {}, { destination: "ALL" });
}
