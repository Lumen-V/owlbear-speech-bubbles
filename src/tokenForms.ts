import OBR, { Image, ImageContent, ImageGrid } from "@owlbear-rodeo/sdk";
import { EXTENSION_ID, getTokenDisplayName } from "./bubbles";

export interface TokenFormEntry {
  id: string;
  name: string;
  image: ImageContent;
  grid?: ImageGrid;
  isBase?: boolean;
}

export interface TokenFormsRecord {
  activeFormId: string;
  syncOnMap: boolean;
  forms: TokenFormEntry[];
}

function getStorageKey(roomId: string, ownerKey: string): string {
  return `${EXTENSION_ID}:forms:${roomId}:${ownerKey}`;
}

export function isSafeImageUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

function isValidImageContent(v: unknown): v is ImageContent {
  if (!v || typeof v !== "object") return false;
  const c = v as Record<string, unknown>;
  return (
    typeof c.url === "string" &&
    isSafeImageUrl(c.url) &&
    typeof c.width === "number" &&
    Number.isFinite(c.width) &&
    c.width > 0 &&
    typeof c.height === "number" &&
    Number.isFinite(c.height) &&
    c.height > 0 &&
    typeof c.mime === "string" &&
    c.mime.length > 0
  );
}

function isValidImageGrid(v: unknown): v is ImageGrid {
  if (!v || typeof v !== "object") return false;
  const g = v as Record<string, unknown>;
  if (!g.offset || typeof g.offset !== "object") return false;
  const off = g.offset as Record<string, unknown>;
  return (
    typeof off.x === "number" &&
    Number.isFinite(off.x) &&
    typeof off.y === "number" &&
    Number.isFinite(off.y) &&
    typeof g.dpi === "number" &&
    Number.isFinite(g.dpi) &&
    g.dpi > 0
  );
}

function isValidFormEntry(v: unknown): v is TokenFormEntry {
  if (!v || typeof v !== "object") return false;
  const f = v as Record<string, unknown>;
  return (
    typeof f.id === "string" &&
    f.id.length > 0 &&
    typeof f.name === "string" &&
    f.name.trim().length > 0 &&
    isValidImageContent(f.image) &&
    (f.grid === undefined || isValidImageGrid(f.grid))
  );
}

export function loadTokenForms(
  roomId: string,
  ownerKey: string
): TokenFormsRecord | null {
  if (!roomId || !ownerKey) return null;
  try {
    const raw = localStorage.getItem(getStorageKey(roomId, ownerKey));
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return null;
    const obj = parsed as Record<string, unknown>;
    if (!Array.isArray(obj.forms)) return null;
    const forms = obj.forms.filter(isValidFormEntry);
    if (forms.length === 0) return null;
    const activeFormId =
      typeof obj.activeFormId === "string" &&
      forms.some((f) => f.id === obj.activeFormId)
        ? obj.activeFormId
        : forms[0].id;
    const syncOnMap = obj.syncOnMap !== false;
    return { activeFormId, syncOnMap, forms };
  } catch {
    return null;
  }
}

export function saveTokenForms(
  roomId: string,
  ownerKey: string,
  record: TokenFormsRecord | null
): void {
  if (!roomId || !ownerKey) return;
  try {
    const key = getStorageKey(roomId, ownerKey);
    if (!record || record.forms.length === 0) {
      localStorage.removeItem(key);
    } else {
      localStorage.setItem(key, JSON.stringify(record));
    }
  } catch {
    // ignore storage errors
  }
}

export function createBaseFormFromToken(token: Image, fallbackName: string): TokenFormEntry {
  return {
    id: `base-${token.id}`,
    name: getTokenDisplayName(token, fallbackName),
    image: { ...token.image },
    grid: {
      offset: { ...token.grid.offset },
      dpi: token.grid.dpi,
    },
    isBase: true,
  };
}

export function createFormFromToken(token: Image, fallbackName: string): TokenFormEntry {
  return {
    id: `form-${crypto.randomUUID()}`,
    name: getTokenDisplayName(token, fallbackName),
    image: { ...token.image },
    grid: {
      offset: { ...token.grid.offset },
      dpi: token.grid.dpi,
    },
  };
}

function guessMimeFromUrl(url: string): string {
  const lower = url.toLowerCase().split("?")[0];
  if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "image/jpeg";
  if (lower.endsWith(".webp")) return "image/webp";
  if (lower.endsWith(".gif")) return "image/gif";
  return "image/png";
}

export async function createFormFromUrl(
  name: string,
  url: string,
  referenceToken: Image
): Promise<TokenFormEntry | null> {
  const trimmedUrl = url.trim();
  const trimmedName = name.trim();
  if (!trimmedName || !isSafeImageUrl(trimmedUrl)) return null;

  let width = referenceToken.image.width || 512;
  let height = referenceToken.image.height || 512;

  await new Promise<void>((resolve) => {
    const probe = new window.Image();
    const timer = window.setTimeout(resolve, 3500);
    probe.onload = () => {
      window.clearTimeout(timer);
      if (probe.naturalWidth > 0 && probe.naturalHeight > 0) {
        width = probe.naturalWidth;
        height = probe.naturalHeight;
      }
      resolve();
    };
    probe.onerror = () => {
      window.clearTimeout(timer);
      resolve();
    };
    probe.src = trimmedUrl;
  });

  // Keep the reference token's cell span so a 1x1 character stays 1x1 after swapping
  const refSpanX =
    referenceToken.grid.dpi > 0
      ? referenceToken.image.width / referenceToken.grid.dpi
      : 1;
  const dpi = Math.max(1, Math.round(width / Math.max(0.25, refSpanX)));

  return {
    id: `form-${crypto.randomUUID()}`,
    name: trimmedName,
    image: {
      url: trimmedUrl,
      width,
      height,
      mime: guessMimeFromUrl(trimmedUrl),
    },
    grid: {
      offset: { x: width / 2, y: height / 2 },
      dpi,
    },
  };
}

export async function applyFormToMapToken(
  tokenId: string,
  form: TokenFormEntry
): Promise<boolean> {
  try {
    await OBR.scene.items.updateItems<Image>([tokenId], (drafts) => {
      for (const draft of drafts) {
        draft.image = { ...form.image };
        if (form.grid) {
          draft.grid = {
            offset: { ...form.grid.offset },
            dpi: form.grid.dpi,
          };
        }
        draft.name = form.name;
        if (draft.text) {
          draft.text = {
            ...draft.text,
            plainText: form.name,
          };
        }
      }
    });
    return true;
  } catch {
    return false;
  }
}

export function getActiveForm(record: TokenFormsRecord | null): TokenFormEntry | null {
  if (!record || record.forms.length === 0) return null;
  return record.forms.find((f) => f.id === record.activeFormId) ?? record.forms[0];
}
