import "./style.css";
import OBR, { Image, isImage, Theme } from "@owlbear-rodeo/sdk";
import {
  broadcastClearAll,
  broadcastDismissBubble,
  broadcastSpeechBubble,
  BubbleStylePreset,
  CHANNEL_CLEAR,
  CHANNEL_DISMISS,
  CHANNEL_SAY,
  clearAllLocalBubbles,
  DEFAULT_PRESET_RANGES,
  EXTENSION_ID,
  getBubbleMetadata,
  getTokenDisplayName,
  pruneExpiredLocalBubbles,
  removeLocalBubble,
  renderReceivedSpeechBubble,
  SpeechBroadcastPayload,
} from "./bubbles";
import { getInitialLang, Lang, saveLang, TRANSLATIONS } from "./i18n";

const appTitleEl = document.getElementById("app-title") as HTMLSpanElement;
const allTokensLabel = document.getElementById("all-tokens-label") as HTMLLabelElement;
const allTokensText = document.getElementById("all-tokens-text") as HTMLSpanElement;
const includeAllCheckbox = document.getElementById("include-all-tokens") as HTMLInputElement;
const langBtn = document.getElementById("lang-btn") as HTMLButtonElement;
const sceneWarning = document.getElementById("scene-warning") as HTMLDivElement;
const avatarWrap = document.getElementById("avatar-wrap") as HTMLDivElement;
const characterSelect = document.getElementById("character-select") as HTMLSelectElement;
const selectionHint = document.getElementById("selection-hint") as HTMLSpanElement;
const messageInput = document.getElementById("message-input") as HTMLTextAreaElement;
const stylePills = document.getElementById("style-pills") as HTMLDivElement;
const durationText = document.getElementById("duration-text") as HTMLSpanElement;
const durationSelect = document.getElementById("duration-select") as HTMLSelectElement;
const showNameCheckbox = document.getElementById("show-name") as HTMLInputElement;
const showNameText = document.getElementById("show-name-text") as HTMLSpanElement;
const distanceEnabledCheckbox = document.getElementById("distance-enabled") as HTMLInputElement;
const distanceToggleText = document.getElementById("distance-toggle-text") as HTMLSpanElement;
const distanceInputsWrap = document.getElementById("distance-inputs") as HTMLDivElement;
const distanceClearText = document.getElementById("distance-clear-text") as HTMLSpanElement;
const distanceMaxText = document.getElementById("distance-max-text") as HTMLSpanElement;
const distanceClearInput = document.getElementById("distance-clear") as HTMLInputElement;
const distanceMaxInput = document.getElementById("distance-max") as HTMLInputElement;
const listenerRow = document.getElementById("listener-row") as HTMLDivElement;
const listenerLabel = document.getElementById("listener-label") as HTMLSpanElement;
const listenerSelect = document.getElementById("listener-select") as HTMLSelectElement;
const sendBtn = document.getElementById("send-btn") as HTMLButtonElement;
const activeHeaderText = document.getElementById("active-header-text") as HTMLSpanElement;
const activeList = document.getElementById("active-list") as HTMLUListElement;
const clearAllBtn = document.getElementById("clear-all-btn") as HTMLButtonElement;

const LISTENER_STORAGE_KEY = `${EXTENSION_ID}:listenerTokenId`;

let currentLang: Lang = getInitialLang();
let tokens: Image[] = [];
let selectedTokenId: string | null = null;
let listenerTokenId: string | null = loadSavedListenerToken();
let selectedStyle: BubbleStylePreset = "speech";
let sceneReady = false;
let currentSelection: string[] = [];

function loadSavedListenerToken(): string | null {
  try {
    return localStorage.getItem(LISTENER_STORAGE_KEY);
  } catch {
    return null;
  }
}

function saveListenerToken(id: string | null): void {
  try {
    if (id) localStorage.setItem(LISTENER_STORAGE_KEY, id);
    else localStorage.removeItem(LISTENER_STORAGE_KEY);
  } catch {
    // ignore
  }
}

function t() {
  return TRANSLATIONS[currentLang];
}

function applyTheme(theme: Theme): void {
  document.body.classList.toggle("light", theme.mode === "LIGHT");
  document.documentElement.style.setProperty("--primary", theme.primary.main);
}

function applyLanguage(): void {
  const tr = t();
  document.documentElement.lang = currentLang;
  appTitleEl.textContent = tr.appTitle;
  allTokensLabel.title = tr.allTokensTitle;
  allTokensText.textContent = tr.allTokens;
  langBtn.textContent = currentLang === "ru" ? "EN" : "RU";
  sceneWarning.textContent = tr.sceneWarning;
  messageInput.placeholder = tr.messagePlaceholder;
  durationText.textContent = tr.durationLabel;
  showNameText.textContent = tr.showName;
  distanceToggleText.textContent = tr.distanceToggle;
  distanceClearText.textContent = tr.distanceClear;
  distanceMaxText.textContent = tr.distanceMax;
  listenerLabel.textContent = tr.listenerLabel;
  sendBtn.textContent = tr.sendBtn;
  activeHeaderText.textContent = tr.activeHeader;
  clearAllBtn.textContent = tr.clearAll;

  document.querySelectorAll<HTMLElement>("[data-unit]").forEach((el) => {
    el.textContent = tr.cellsUnit;
  });

  Array.from(durationSelect.options).forEach((opt) => {
    const sec = Number(opt.value) / 1000;
    opt.textContent = `${sec} ${tr.secondsShort}`;
  });

  stylePills.querySelectorAll<HTMLButtonElement>(".pill").forEach((btn) => {
    const key = btn.dataset.style as BubbleStylePreset | undefined;
    if (key) btn.textContent = tr.styles[key];
  });

  renderTokenOptions();
  renderListenerOptions();
  updateSelectionHint();
  void refreshActiveBubbles();
}

function updateSendState(): void {
  const hasToken =
    selectedTokenId !== null && tokens.some((tk) => tk.id === selectedTokenId);
  const hasText = messageInput.value.trim().length > 0;
  sendBtn.disabled = !sceneReady || !hasToken || !hasText;
}

function updateAvatar(): void {
  const token = tokens.find((tk) => tk.id === selectedTokenId);
  avatarWrap.innerHTML = "";
  if (!token) {
    avatarWrap.textContent = "?";
    return;
  }

  const img = document.createElement("img");
  img.src = token.image.url;
  img.alt = getTokenDisplayName(token, t().unnamedToken);
  avatarWrap.appendChild(img);
}

function updateSelectionHint(): void {
  const tr = t();
  const matched = tokens.find((tk) => currentSelection.includes(tk.id));
  if (matched) {
    selectionHint.textContent = tr.selectionHintPicked(
      getTokenDisplayName(matched, tr.unnamedToken)
    );
  } else {
    selectionHint.textContent = tr.selectionHintDefault;
  }
}

function renderTokenOptions(): void {
  const tr = t();
  const previousId = selectedTokenId;
  characterSelect.innerHTML = "";

  if (tokens.length === 0) {
    const option = document.createElement("option");
    option.value = "";
    option.textContent = sceneReady ? tr.noTokens : tr.noScene;
    characterSelect.appendChild(option);
    characterSelect.disabled = true;
    selectedTokenId = null;
    updateAvatar();
    updateSendState();
    return;
  }

  characterSelect.disabled = false;
  for (const token of tokens) {
    const option = document.createElement("option");
    option.value = token.id;
    option.textContent = getTokenDisplayName(token, tr.unnamedToken);
    characterSelect.appendChild(option);
  }

  if (previousId && tokens.some((tk) => tk.id === previousId)) {
    selectedTokenId = previousId;
  } else {
    selectedTokenId = tokens[0].id;
  }
  characterSelect.value = selectedTokenId;
  updateAvatar();
  updateSendState();
}

function renderListenerOptions(): void {
  const tr = t();
  listenerSelect.innerHTML = "";

  const autoOpt = document.createElement("option");
  autoOpt.value = "";
  autoOpt.textContent = tr.listenerAuto;
  listenerSelect.appendChild(autoOpt);

  for (const token of tokens) {
    const opt = document.createElement("option");
    opt.value = token.id;
    opt.textContent = getTokenDisplayName(token, tr.unnamedToken);
    listenerSelect.appendChild(opt);
  }

  if (listenerTokenId && tokens.some((tk) => tk.id === listenerTokenId)) {
    listenerSelect.value = listenerTokenId;
  } else {
    listenerSelect.value = "";
  }
}

async function refreshTokens(): Promise<void> {
  if (!sceneReady) {
    tokens = [];
    renderTokenOptions();
    renderListenerOptions();
    return;
  }

  const includeAll = includeAllCheckbox.checked;
  const allImages = await OBR.scene.items.getItems<Image>(isImage);

  const filtered = allImages.filter((item) => {
    if (includeAll) {
      return (
        item.layer === "CHARACTER" ||
        item.layer === "MOUNT" ||
        item.layer === "PROP"
      );
    }
    return item.layer === "CHARACTER" || item.layer === "MOUNT";
  });

  const locale = currentLang === "ru" ? "ru" : "en";
  filtered.sort((a, b) =>
    getTokenDisplayName(a, t().unnamedToken).localeCompare(
      getTokenDisplayName(b, t().unnamedToken),
      locale
    )
  );
  tokens = filtered;
  renderTokenOptions();
  renderListenerOptions();
}

async function refreshActiveBubbles(): Promise<void> {
  if (!sceneReady) {
    activeList.innerHTML = "";
    clearAllBtn.classList.add("hidden");
    return;
  }

  const active = await pruneExpiredLocalBubbles();
  activeList.innerHTML = "";
  clearAllBtn.classList.toggle("hidden", active.length === 0);

  for (const bubble of active) {
    const meta = getBubbleMetadata(bubble);
    if (!meta) continue;

    const li = document.createElement("li");
    li.className = "active-item";

    const span = document.createElement("span");
    span.className = "active-item-text";
    span.textContent = `${meta.tokenName}: ${meta.previewText}`;
    span.title = span.textContent;

    const closeBtn = document.createElement("button");
    closeBtn.type = "button";
    closeBtn.className = "active-item-close";
    closeBtn.textContent = "×";
    closeBtn.title = t().removeBubbleTitle;
    closeBtn.addEventListener("click", () => {
      void broadcastDismissBubble(bubble.id);
    });

    li.append(span, closeBtn);
    activeList.appendChild(li);
  }
}

function syncFromSelection(selection?: string[]): void {
  currentSelection = selection ?? [];
  const matched = tokens.find((tk) => currentSelection.includes(tk.id));
  if (matched) {
    selectedTokenId = matched.id;
    characterSelect.value = matched.id;
    updateAvatar();
    updateSendState();
  }
  updateSelectionHint();
}

async function handleSend(): Promise<void> {
  const token = tokens.find((tk) => tk.id === selectedTokenId);
  const text = messageInput.value.trim();
  if (!sceneReady || !token || !text) return;

  const durationMs = Number(durationSelect.value) || 6000;
  const clearCells = Math.max(0, Number(distanceClearInput.value) || 0);
  const maxCells = Math.max(clearCells + 1, Number(distanceMaxInput.value) || 16);
  distanceMaxInput.value = String(maxCells);

  sendBtn.disabled = true;

  try {
    await broadcastSpeechBubble({
      token,
      text,
      preset: selectedStyle,
      durationMs,
      showName: showNameCheckbox.checked,
      distance: {
        enabled: distanceEnabledCheckbox.checked,
        clearCells,
        maxCells,
      },
    });
    messageInput.value = "";
    messageInput.focus();
  } finally {
    updateSendState();
  }
}

async function registerContextMenu(): Promise<void> {
  await OBR.contextMenu.create({
    id: `${EXTENSION_ID}/speak`,
    icons: [
      {
        icon: new URL("icon.svg", window.location.href).href,
        label: t().contextMenuSpeak,
        filter: {
          min: 1,
          max: 1,
          every: [{ key: "type", value: "IMAGE" }],
        },
      },
    ],
    onClick(context) {
      const token = context.items[0];
      if (!token) return;
      selectedTokenId = token.id;
      if (tokens.some((tk) => tk.id === token.id)) {
        characterSelect.value = token.id;
        updateAvatar();
        updateSendState();
      }
      void OBR.action.open();
    },
  });
}

function setupDomEvents(): void {
  langBtn.addEventListener("click", () => {
    currentLang = currentLang === "ru" ? "en" : "ru";
    saveLang(currentLang);
    applyLanguage();
    if (OBR.isReady) {
      void registerContextMenu();
    }
  });

  includeAllCheckbox.addEventListener("change", () => {
    void refreshTokens();
  });

  characterSelect.addEventListener("change", () => {
    selectedTokenId = characterSelect.value || null;
    updateAvatar();
    updateSendState();
  });

  listenerSelect.addEventListener("change", () => {
    listenerTokenId = listenerSelect.value || null;
    saveListenerToken(listenerTokenId);
  });

  distanceEnabledCheckbox.addEventListener("change", () => {
    const enabled = distanceEnabledCheckbox.checked;
    distanceInputsWrap.classList.toggle("disabled", !enabled);
    listenerRow.classList.toggle("hidden", !enabled);
  });

  messageInput.addEventListener("input", updateSendState);
  messageInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      void handleSend();
    }
  });

  stylePills.addEventListener("click", (event) => {
    const target = event.target as HTMLElement;
    const btn = target.closest<HTMLButtonElement>(".pill");
    if (!btn || !btn.dataset.style) return;

    selectedStyle = btn.dataset.style as BubbleStylePreset;
    stylePills
      .querySelectorAll(".pill")
      .forEach((el) => el.classList.remove("active"));
    btn.classList.add("active");

    const range = DEFAULT_PRESET_RANGES[selectedStyle];
    distanceClearInput.value = String(range.clear);
    distanceMaxInput.value = String(range.max);
  });

  sendBtn.addEventListener("click", () => {
    void handleSend();
  });

  clearAllBtn.addEventListener("click", () => {
    void broadcastClearAll();
  });
}

async function init(): Promise<void> {
  setupDomEvents();
  applyLanguage();

  OBR.onReady(async () => {
    applyTheme(await OBR.theme.getTheme());
    OBR.theme.onChange(applyTheme);

    await registerContextMenu();

    // Hide listener selector for GM since GM always hears everything clearly
    const role = await OBR.player.getRole();
    if (role === "GM") {
      listenerRow.classList.add("hidden");
    }

    OBR.broadcast.onMessage(CHANNEL_SAY, (event) => {
      const payload = event.data as SpeechBroadcastPayload;
      void renderReceivedSpeechBubble(
        payload,
        listenerTokenId,
        t().bubblePrefix
      ).then(() => refreshActiveBubbles());
    });

    OBR.broadcast.onMessage(CHANNEL_DISMISS, (event) => {
      const data = event.data as { bubbleId?: string };
      if (data?.bubbleId) {
        void removeLocalBubble(data.bubbleId).then(() => refreshActiveBubbles());
      }
    });

    OBR.broadcast.onMessage(CHANNEL_CLEAR, () => {
      void clearAllLocalBubbles().then(() => refreshActiveBubbles());
    });

    const onSceneState = async (ready: boolean) => {
      sceneReady = ready;
      sceneWarning.classList.toggle("hidden", ready);
      await refreshTokens();
      await refreshActiveBubbles();
      if (ready) {
        syncFromSelection(await OBR.player.getSelection());
      }
      updateSendState();
    };

    await onSceneState(await OBR.scene.isReady());
    OBR.scene.onReadyChange((ready) => {
      void onSceneState(ready);
    });

    OBR.scene.items.onChange(() => {
      void refreshTokens();
    });

    OBR.scene.local.onChange(() => {
      void refreshActiveBubbles();
    });

    OBR.player.onChange((player) => {
      syncFromSelection(player.selection);
    });
  });
}

void init();
