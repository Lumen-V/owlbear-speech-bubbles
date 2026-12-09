import OBR, { buildLabel, isImage, Item, Label } from "@owlbear-rodeo/sdk";

export const EXTENSION_ID = "com.owlbear.speech-bubbles";
export const BUBBLE_META_KEY = `${EXTENSION_ID}/bubble`;

export type BubbleStylePreset = "speech" | "whisper" | "shout" | "thought";

export interface BubbleMetadata {
  tokenId: string;
  tokenName: string;
  previewText: string;
  expiresAt: number;
}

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

const activeTimers = new Map<string, number>();

export function getTokenDisplayName(item: Item): string {
  if (isImage(item) && item.text?.plainText?.trim()) {
    return item.text.plainText.trim();
  }
  if (item.name?.trim()) {
    return item.name.trim();
  }
  return "Безымянный токен";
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

export function scheduleRemoval(bubbleId: string, delayMs: number): void {
  const existing = activeTimers.get(bubbleId);
  if (existing !== undefined) {
    window.clearTimeout(existing);
  }

  const timeoutId = window.setTimeout(async () => {
    activeTimers.delete(bubbleId);
    try {
      await OBR.scene.items.deleteItems([bubbleId]);
    } catch {
      // Scene might have changed or item already deleted
    }
  }, Math.max(0, delayMs));

  activeTimers.set(bubbleId, timeoutId);
}

export async function removeBubble(bubbleId: string): Promise<void> {
  const existing = activeTimers.get(bubbleId);
  if (existing !== undefined) {
    window.clearTimeout(existing);
    activeTimers.delete(bubbleId);
  }
  await OBR.scene.items.deleteItems([bubbleId]);
}

export async function clearAllBubbles(): Promise<void> {
  const items = await OBR.scene.items.getItems(
    (item) => getBubbleMetadata(item) !== null
  );
  const ids = items.map((item) => item.id);
  for (const id of ids) {
    const timer = activeTimers.get(id);
    if (timer !== undefined) {
      window.clearTimeout(timer);
      activeTimers.delete(id);
    }
  }
  if (ids.length > 0) {
    await OBR.scene.items.deleteItems(ids);
  }
}

export async function pruneAndRescheduleBubbles(): Promise<Label[]> {
  const items = await OBR.scene.items.getItems<Label>(
    (item): item is Label => item.type === "LABEL" && getBubbleMetadata(item) !== null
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
      if (!activeTimers.has(item.id)) {
        scheduleRemoval(item.id, meta.expiresAt - now);
      }
    }
  }

  if (expiredIds.length > 0) {
    await OBR.scene.items.deleteItems(expiredIds);
  }

  return active;
}

export async function spawnSpeechBubble(params: {
  token: Item;
  text: string;
  preset: BubbleStylePreset;
  durationMs: number;
  showName: boolean;
}): Promise<void> {
  const { token, text, preset, durationMs, showName } = params;
  const tokenName = getTokenDisplayName(token);

  // Remove any existing speech bubble attached to this token
  const existing = await OBR.scene.items.getItems((item) => {
    const meta = getBubbleMetadata(item);
    return meta?.tokenId === token.id;
  });
  if (existing.length > 0) {
    for (const old of existing) {
      const timer = activeTimers.get(old.id);
      if (timer !== undefined) {
        window.clearTimeout(timer);
        activeTimers.delete(old.id);
      }
    }
    await OBR.scene.items.deleteItems(existing.map((i) => i.id));
  }

  const bounds = await OBR.scene.items.getItemBounds([token.id]);
  const style = STYLE_PRESETS[preset];
  const formattedText = formatBubbleText(
    text,
    preset,
    showName ? tokenName : undefined
  );

  const bubbleId = crypto.randomUUID();
  const metadata: BubbleMetadata = {
    tokenId: token.id,
    tokenName,
    previewText: text.trim(),
    expiresAt: Date.now() + durationMs,
  };

  const label = buildLabel()
    .id(bubbleId)
    .name(`Речь: ${tokenName}`)
    .plainText(formattedText)
    .position({
      x: bounds.center.x,
      y: bounds.min.y - 12,
    })
    .attachedTo(token.id)
    .disableAttachmentBehavior(["ROTATION", "SCALE"])
    .layer("TEXT")
    .locked(true)
    .disableHit(true)
    .backgroundColor(style.backgroundColor)
    .backgroundOpacity(style.backgroundOpacity)
    .fillColor(style.fillColor)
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

  await OBR.scene.items.addItems([label]);
  scheduleRemoval(bubbleId, durationMs);
}
