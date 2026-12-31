import "./style.css";
import OBR, { Image, isImage, Player, Theme } from "@owlbear-rodeo/sdk";
import {
  CHANNEL_LOCK_SYNC,
  CharacterLockEntry,
  claimCharacterLock,
  clearMyLocalAndPlayerLock,
  findOtherOwnerOfToken,
  gmAssignPlayerLock,
  gmPersistIncomingLock,
  gmUnlockAll,
  gmUnlockPlayer,
  isLockRevoked,
  isValidLockEntry,
  loadLocalLock,
  LockSyncMessage,
  mergeEffectiveLocks,
  readPlayerLockMeta,
  readRoomLockState,
  resolveLockedTokenOnScene,
  RoomLockState,
  saveLocalLock,
} from "./characterLock";
import {
  broadcastClearAll,
  broadcastDismissBubble,
  broadcastSpeechBubble,
  broadcastTyping,
  BubbleColorTheme,
  BubbleStylePreset,
  CHANNEL_CLEAR,
  CHANNEL_DISMISS,
  CHANNEL_SAY,
  CHANNEL_TYPING,
  clearAllLocalBubbles,
  DEFAULT_PRESET_RANGES,
  EXTENSION_ID,
  getBubbleMetadata,
  getTokenDisplayName,
  isValidSpeechPayload,
  isValidTypingPayload,
  pruneExpiredLocalBubbles,
  removeBubblesForHiddenTokens,
  removeLocalBubble,
  renderReceivedSpeechBubble,
  renderTypingIndicator,
} from "./bubbles";
import {
  isTokenIdUnderFog,
  isTokenUnderFog,
  loadFogVisibilityState,
} from "./fogVisibility";
import {
  DialogueLine,
  DialogueScript,
  loadDialogues,
  saveDialogues,
} from "./dialogues";
import { getInitialLang, Lang, saveLang, TRANSLATIONS } from "./i18n";
import {
  ARCHETYPE_PACKS,
  ArchetypeId,
  CUSTOM_PACK_SVG,
  CustomMacroItem,
  loadCustomMacros,
  MacroPhrase,
  saveCustomMacros,
} from "./macros";
import {
  applyFormToMapToken,
  createBaseFormFromToken,
  createFormFromToken,
  createFormFromUrl,
  getActiveForm,
  loadTokenForms,
  saveTokenForms,
  TokenFormEntry,
  TokenFormsRecord,
} from "./tokenForms";

type TabId = "chat" | "macros" | "dialogues" | "log" | "players";

interface LogEntry {
  time: string;
  tokenName: string;
  text: string;
  preset: BubbleStylePreset;
}

const appTitleEl = document.getElementById("app-title") as HTMLSpanElement;
const allTokensLabel = document.getElementById("all-tokens-label") as HTMLLabelElement;
const allTokensText = document.getElementById("all-tokens-text") as HTMLSpanElement;
const includeAllCheckbox = document.getElementById("include-all-tokens") as HTMLInputElement;
const langBtn = document.getElementById("lang-btn") as HTMLButtonElement;
const sceneWarning = document.getElementById("scene-warning") as HTMLDivElement;
const avatarWrap = document.getElementById("avatar-wrap") as HTMLDivElement;
const characterSelect = document.getElementById("character-select") as HTMLSelectElement;
const selectionHint = document.getElementById("selection-hint") as HTMLSpanElement;
const lockCharBtn = document.getElementById("lock-char-btn") as HTMLButtonElement;
const lockCharText = document.getElementById("lock-char-text") as HTMLSpanElement;
const lockedBadge = document.getElementById("locked-badge") as HTMLSpanElement;
const lockedBadgeText = document.getElementById("locked-badge-text") as HTMLSpanElement;
const lockConfirmBar = document.getElementById("lock-confirm-bar") as HTMLDivElement;
const lockConfirmText = document.getElementById("lock-confirm-text") as HTMLDivElement;
const lockConfirmBtn = document.getElementById("lock-confirm-btn") as HTMLButtonElement;
const lockCancelBtn = document.getElementById("lock-cancel-btn") as HTMLButtonElement;
const formSwapBtn = document.getElementById("form-swap-btn") as HTMLButtonElement;
const formSwapText = document.getElementById("form-swap-text") as HTMLSpanElement;
const formManageBtn = document.getElementById("form-manage-btn") as HTMLButtonElement;
const formsPanel = document.getElementById("forms-panel") as HTMLDivElement;
const formsPanelTitle = document.getElementById("forms-panel-title") as HTMLSpanElement;
const formsSyncMap = document.getElementById("forms-sync-map") as HTMLInputElement;
const formsSyncText = document.getElementById("forms-sync-text") as HTMLSpanElement;
const formsList = document.getElementById("forms-list") as HTMLDivElement;
const formsEmpty = document.getElementById("forms-empty") as HTMLDivElement;
const formsTokenSelect = document.getElementById("forms-token-select") as HTMLSelectElement;
const formsAddTokenBtn = document.getElementById("forms-add-token-btn") as HTMLButtonElement;
const formsUrlName = document.getElementById("forms-url-name") as HTMLInputElement;
const formsUrlInput = document.getElementById("forms-url-input") as HTMLInputElement;
const formsAddUrlBtn = document.getElementById("forms-add-url-btn") as HTMLButtonElement;
const lockNotice = document.getElementById("lock-notice") as HTMLDivElement;

const mainTabs = document.getElementById("main-tabs") as HTMLElement;
const tabChat = document.getElementById("tab-chat") as HTMLButtonElement;
const tabMacros = document.getElementById("tab-macros") as HTMLButtonElement;
const tabDialogues = document.getElementById("tab-dialogues") as HTMLButtonElement;
const tabLog = document.getElementById("tab-log") as HTMLButtonElement;
const tabPlayers = document.getElementById("tab-players") as HTMLButtonElement;
const panelChat = document.getElementById("panel-chat") as HTMLDivElement;
const panelMacros = document.getElementById("panel-macros") as HTMLDivElement;
const panelDialogues = document.getElementById("panel-dialogues") as HTMLDivElement;
const panelLog = document.getElementById("panel-log") as HTMLDivElement;
const panelPlayers = document.getElementById("panel-players") as HTMLDivElement;

const messageInput = document.getElementById("message-input") as HTMLTextAreaElement;
const stylePills = document.getElementById("style-pills") as HTMLDivElement;
const bubbleColorLabel = document.getElementById("bubble-color-label") as HTMLSpanElement;
const colorDots = document.getElementById("color-dots") as HTMLDivElement;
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

const archetypeBar = document.getElementById("archetype-bar") as HTMLDivElement;
const customMacroForm = document.getElementById("custom-macro-form") as HTMLDivElement;
const customMacroLabel = document.getElementById("custom-macro-label") as HTMLInputElement;
const customMacroStyle = document.getElementById("custom-macro-style") as HTMLSelectElement;
const customMacroAdd = document.getElementById("custom-macro-add") as HTMLButtonElement;
const customMacroText = document.getElementById("custom-macro-text") as HTMLInputElement;
const macrosHint = document.getElementById("macros-hint") as HTMLDivElement;
const macrosList = document.getElementById("macros-list") as HTMLDivElement;

const dialogueSelect = document.getElementById("dialogue-select") as HTMLSelectElement;
const dialogueNewBtn = document.getElementById("dialogue-new-btn") as HTMLButtonElement;
const dialogueDelBtn = document.getElementById("dialogue-del-btn") as HTMLButtonElement;
const dialogueEditor = document.getElementById("dialogue-editor") as HTMLDivElement;
const dialogueNameInput = document.getElementById("dialogue-name-input") as HTMLInputElement;
const dialogueLinesWrap = document.getElementById("dialogue-lines") as HTMLDivElement;
const dialogueAddLineBtn = document.getElementById("dialogue-add-line-btn") as HTMLButtonElement;
const dialoguePlayBtn = document.getElementById("dialogue-play-btn") as HTMLButtonElement;
const dialogueNextBtn = document.getElementById("dialogue-next-btn") as HTMLButtonElement;
const dialogueStopBtn = document.getElementById("dialogue-stop-btn") as HTMLButtonElement;
const dialogueProgress = document.getElementById("dialogue-progress") as HTMLDivElement;

const logHeaderText = document.getElementById("log-header-text") as HTMLSpanElement;
const logClearBtn = document.getElementById("log-clear-btn") as HTMLButtonElement;
const logEmpty = document.getElementById("log-empty") as HTMLDivElement;
const logList = document.getElementById("log-list") as HTMLUListElement;

const playersHeaderText = document.getElementById("players-header-text") as HTMLSpanElement;
const playersUnlockAllBtn = document.getElementById("players-unlock-all-btn") as HTMLButtonElement;
const playersHint = document.getElementById("players-hint") as HTMLDivElement;
const playersEmpty = document.getElementById("players-empty") as HTMLDivElement;
const playersList = document.getElementById("players-list") as HTMLUListElement;

const LISTENER_STORAGE_KEY = `${EXTENSION_ID}:listenerTokenId`;

let currentLang: Lang = getInitialLang();
let currentTab: TabId = "chat";
let currentArchetype: ArchetypeId = "goblins";
let tokens: Image[] = [];
let allSceneTokens: Image[] = [];
let formsPanelOpen = false;
let currentFormsRecord: TokenFormsRecord | null = null;
let currentFormsOwnerKey = "";
let allSceneTokenIds = new Set<string>();
let foggedTokenIds = new Set<string>();
let refreshTokensSeq = 0;
let selectedTokenId: string | null = null;
let listenerTokenId: string | null = loadSavedListenerToken();
let selectedStyle: BubbleStylePreset = "speech";
let selectedColor: BubbleColorTheme = "default";
let sceneReady = false;
let playerRole: "GM" | "PLAYER" = "PLAYER";
let myPlayerId = "";
let myPlayerName = "";
let roomLockState: RoomLockState = { locks: {}, unlockedAt: {}, unlockEpoch: {} };
let partyPlayers: Player[] = [];
let localMyLock: CharacterLockEntry | null = null;
let effectiveLocks: Record<string, CharacterLockEntry> = {};
let obrInitialized = false;
let transientNoticeTimer: number | undefined;
let transientNoticeText: string | null = null;
let transientNoticeIsError = false;
let pendingLockConfirm = false;
let currentSelection: string[] = [];
let logEntries: LogEntry[] = [];
let lastTypingSentAt = 0;
let lastTypingTokenId: string | null = null;

let dialogues: DialogueScript[] = loadDialogues();
let activeDialogueId: string | null = dialogues[0]?.id ?? null;
let playingLineIdx: number | null = null;
let dialogueTimer: number | null = null;
let customMacros: CustomMacroItem[] = loadCustomMacros();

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

function getMyActiveLock(): CharacterLockEntry | null {
  if (playerRole === "GM" || !myPlayerId) return null;
  return effectiveLocks[myPlayerId] ?? null;
}

function getResolvedLockedToken(): Image | null {
  const lock = getMyActiveLock();
  if (!lock) return null;
  return resolveLockedTokenOnScene(lock, tokens);
}

function getAllowedSpeakerToken(): Image | null {
  if (!sceneReady) return null;
  const myLock = getMyActiveLock();
  if (myLock) {
    return getResolvedLockedToken();
  }
  const token = tokens.find((tk) => tk.id === selectedTokenId) ?? null;
  if (!token) return null;
  if (
    playerRole !== "GM" &&
    findOtherOwnerOfToken(
      token,
      myPlayerId,
      effectiveLocks,
      tokens,
      allSceneTokenIds
    )
  ) {
    return null;
  }
  return token;
}

function showTransientLockNotice(text: string, isError = false): void {
  transientNoticeText = text;
  transientNoticeIsError = isError;
  renderLockNotice();
  window.clearTimeout(transientNoticeTimer);
  transientNoticeTimer = window.setTimeout(() => {
    transientNoticeText = null;
    transientNoticeIsError = false;
    renderLockNotice();
  }, 4500);
}

function renderLockNotice(): void {
  const myLock = getMyActiveLock();
  if (transientNoticeText) {
    lockNotice.textContent = transientNoticeText;
    lockNotice.classList.toggle("error", transientNoticeIsError);
    lockNotice.classList.remove("hidden");
    return;
  }
  if (myLock && sceneReady && !getResolvedLockedToken()) {
    lockNotice.textContent = t().lockMissingOnScene(myLock.tokenName);
    lockNotice.classList.add("error");
    lockNotice.classList.remove("hidden");
    return;
  }
  lockNotice.classList.add("hidden");
  lockNotice.classList.remove("error");
}

function recomputeEffectiveLocks(notifyOnUnlock = true): void {
  const hadLock = Boolean(myPlayerId && effectiveLocks[myPlayerId]);

  if (localMyLock && isLockRevoked(localMyLock, roomLockState)) {
    localMyLock = null;
    if (obrInitialized) {
      void clearMyLocalAndPlayerLock();
    }
  }

  effectiveLocks = mergeEffectiveLocks(
    roomLockState,
    partyPlayers,
    localMyLock,
    myPlayerId
  );

  const nowHasLock = Boolean(myPlayerId && effectiveLocks[myPlayerId]);
  if (nowHasLock) {
    pendingLockConfirm = false;
    lockConfirmBar.classList.add("hidden");
  }
  if (notifyOnUnlock && playerRole !== "GM" && hadLock && !nowHasLock) {
    showTransientLockNotice(t().lockUnlockedNotice, false);
  }
}

function updateRoleUi(): void {
  const isGm = playerRole === "GM";
  tabDialogues.classList.toggle("hidden", !isGm);
  tabPlayers.classList.toggle("hidden", !isGm);
  mainTabs.classList.toggle("has-gm-tab", isGm);
  if (!isGm && (currentTab === "players" || currentTab === "dialogues")) {
    stopDialoguePlayback();
    setTab("chat");
  }
  listenerRow.classList.toggle("hidden", isGm || !distanceEnabledCheckbox.checked);
}

function setTab(tab: TabId): void {
  if ((tab === "players" || tab === "dialogues") && playerRole !== "GM") {
    tab = "chat";
  }
  currentTab = tab;
  mainTabs.querySelectorAll(".tab-btn").forEach((b) => {
    b.classList.toggle("active", (b as HTMLElement).dataset.tab === tab);
  });
  panelChat.classList.toggle("hidden", tab !== "chat");
  panelMacros.classList.toggle("hidden", tab !== "macros");
  panelDialogues.classList.toggle("hidden", tab !== "dialogues");
  panelLog.classList.toggle("hidden", tab !== "log");
  panelPlayers.classList.toggle("hidden", tab !== "players");
  if (tab === "macros") renderMacros();
  if (tab === "dialogues") renderDialogues();
  if (tab === "log") renderLog();
  if (tab === "players") renderPlayersPanel();
}

function renderLog(): void {
  const tr = t();
  logList.innerHTML = "";
  logEmpty.classList.toggle("hidden", logEntries.length > 0);
  logClearBtn.classList.toggle("hidden", logEntries.length === 0);

  for (const entry of logEntries) {
    const li = document.createElement("li");
    li.className = "log-item";

    const meta = document.createElement("div");
    meta.className = "log-meta";
    const speaker = document.createElement("span");
    speaker.className = "log-speaker";
    speaker.textContent = entry.tokenName;
    const right = document.createElement("span");
    right.textContent = `${tr.styles[entry.preset]} · ${entry.time}`;
    meta.append(speaker, right);

    const txt = document.createElement("div");
    txt.className = "log-text";
    txt.textContent = entry.text;

    li.append(meta, txt);
    logList.appendChild(li);
  }
}

const MAX_LOG_ENTRIES = 100;
const VALID_PRESETS = new Set<BubbleStylePreset>([
  "speech",
  "whisper",
  "shout",
  "thought",
]);

function getLogStorageKey(roomId: string): string {
  return `${EXTENSION_ID}:log:${roomId}`;
}

function isValidLogEntry(value: unknown): value is LogEntry {
  if (!value || typeof value !== "object") return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.time === "string" &&
    typeof v.tokenName === "string" &&
    typeof v.text === "string" &&
    typeof v.preset === "string" &&
    VALID_PRESETS.has(v.preset as BubbleStylePreset)
  );
}

function loadLogEntries(roomId: string): LogEntry[] {
  try {
    const raw = localStorage.getItem(getLogStorageKey(roomId));
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isValidLogEntry).slice(0, MAX_LOG_ENTRIES);
  } catch {
    return [];
  }
}

function saveLogEntries(roomId: string, entries: LogEntry[]): void {
  try {
    if (entries.length === 0) {
      localStorage.removeItem(getLogStorageKey(roomId));
    } else {
      localStorage.setItem(
        getLogStorageKey(roomId),
        JSON.stringify(entries.slice(0, MAX_LOG_ENTRIES))
      );
    }
  } catch {
    // ignore storage errors
  }
}

function addLogEntry(tokenName: string, text: string, preset: BubbleStylePreset): void {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, "0");
  const mm = String(now.getMinutes()).padStart(2, "0");
  logEntries.unshift({ time: `${hh}:${mm}`, tokenName, text, preset });
  if (logEntries.length > MAX_LOG_ENTRIES) logEntries.length = MAX_LOG_ENTRIES;
  if (obrInitialized) {
    saveLogEntries(OBR.room.id, logEntries);
  }
  if (currentTab === "log") renderLog();
}

function applyLanguage(): void {
  const tr = t();
  document.documentElement.lang = currentLang;
  appTitleEl.textContent = tr.appTitle;
  allTokensLabel.title = tr.allTokensTitle;
  allTokensText.textContent = tr.allTokens;
  langBtn.textContent = currentLang === "ru" ? "EN" : "RU";
  sceneWarning.textContent = tr.sceneWarning;
  tabChat.textContent = tr.tabs.chat;
  tabMacros.textContent = tr.tabs.macros;
  tabDialogues.textContent = tr.tabs.dialogues;
  tabLog.textContent = tr.tabs.log;
  tabPlayers.textContent = tr.tabs.players;
  lockCharText.textContent = tr.lockCharBtn;
  lockedBadgeText.textContent = tr.lockedBadge;
  lockConfirmBtn.textContent = tr.lockConfirmBtn;
  lockCancelBtn.textContent = tr.lockCancelBtn;
  formSwapText.textContent = tr.formSwapBtn;
  formSwapBtn.title = tr.formSwapTitle;
  formManageBtn.title = tr.formManageBtn;
  formsPanelTitle.textContent = tr.formsPanelTitle;
  formsSyncText.textContent = tr.formsSyncMap;
  formsAddTokenBtn.textContent = tr.formsAddFromToken;
  formsUrlName.placeholder = tr.formsNamePlaceholder;
  formsUrlInput.placeholder = tr.formsUrlPlaceholder;
  formsAddUrlBtn.textContent = tr.formsAddUrlBtn;
  playersHeaderText.textContent = tr.playersHeader;
  playersUnlockAllBtn.textContent = tr.playersUnlockAll;
  playersHint.textContent = tr.playersHint;
  playersEmpty.textContent = tr.playersEmpty;
  bubbleColorLabel.textContent = tr.bubbleColorLabel;
  logHeaderText.textContent = tr.tabs.log;
  logEmpty.textContent = tr.logEmpty;
  logClearBtn.textContent = tr.logClear;
  macrosHint.textContent = tr.macrosHint;
  customMacroLabel.placeholder = tr.macroLabelPlaceholder;
  customMacroText.placeholder = tr.macroTextPlaceholder;
  customMacroAdd.textContent = tr.macroAddBtn;
  customMacroStyle.innerHTML = "";
  (["speech", "whisper", "shout", "thought"] as BubbleStylePreset[]).forEach((st) => {
    const opt = document.createElement("option");
    opt.value = st;
    opt.textContent = tr.styles[st];
    customMacroStyle.appendChild(opt);
  });
  dialogueNewBtn.textContent = tr.dialogueNewBtn;
  dialogueNameInput.placeholder = tr.dialogueNamePlaceholder;
  dialogueAddLineBtn.textContent = tr.dialogueAddLine;
  dialoguePlayBtn.textContent = tr.dialoguePlayAll;
  dialogueNextBtn.textContent = tr.dialogueNextLine;
  dialogueStopBtn.textContent = tr.dialogueStop;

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
  renderMacros();
  renderDialogues();
  renderPlayersPanel();
  renderLockNotice();
  updateSelectionHint();
  void refreshActiveBubbles();
}

function getDistanceConfigForStyle(style: BubbleStylePreset) {
  const range = DEFAULT_PRESET_RANGES[style];
  const clearRaw = distanceClearInput.value.trim();
  const clearParsed = clearRaw === "" ? NaN : Number(clearRaw);
  const clearCells = Number.isFinite(clearParsed)
    ? Math.max(0, clearParsed)
    : range.clear;
  const maxRaw = distanceMaxInput.value.trim();
  const maxParsed = maxRaw === "" ? NaN : Number(maxRaw);
  const maxCells = Math.max(
    clearCells + 1,
    Number.isFinite(maxParsed) ? maxParsed : range.max
  );
  return {
    enabled: distanceEnabledCheckbox.checked,
    clearCells,
    maxCells,
  };
}

function updateSendState(): void {
  const hasToken = getAllowedSpeakerToken() !== null;
  const hasText = messageInput.value.trim().length > 0;
  sendBtn.disabled = !sceneReady || !hasToken || !hasText;
}

function getFormsOwnerKey(token: Image | null): string {
  if (!token) return "";
  const myLock = getMyActiveLock();
  return myLock ? myLock.tokenId : token.id;
}

function loadCurrentFormsRecord(): TokenFormsRecord | null {
  const token = getAllowedSpeakerToken();
  const ownerKey = getFormsOwnerKey(token);
  if (!obrInitialized || !ownerKey) {
    currentFormsOwnerKey = "";
    currentFormsRecord = null;
    return null;
  }
  if (ownerKey !== currentFormsOwnerKey) {
    currentFormsOwnerKey = ownerKey;
    currentFormsRecord = loadTokenForms(OBR.room.id, ownerKey);
  }
  return currentFormsRecord;
}

function getEffectiveSpeakerName(token: Image): string {
  const activeToken = getAllowedSpeakerToken();
  if (activeToken && activeToken.id === token.id) {
    const rec = loadCurrentFormsRecord();
    const activeForm = getActiveForm(rec);
    if (activeForm && activeForm.name.trim()) {
      return activeForm.name.trim();
    }
  }
  return getTokenDisplayName(token, t().unnamedToken);
}

function renderFormsUi(): void {
  const tr = t();
  const token = getAllowedSpeakerToken();
  const showButtons = Boolean(sceneReady && token);
  formSwapBtn.classList.toggle("hidden", !showButtons);
  formManageBtn.classList.toggle("hidden", !showButtons);

  if (!showButtons || !token) {
    formsPanelOpen = false;
    formsPanel.classList.add("hidden");
    return;
  }

  const record = loadCurrentFormsRecord();
  const formCount = record?.forms.length ?? 0;
  formSwapBtn.classList.toggle("has-forms", formCount >= 2);
  formSwapBtn.title = tr.formSwapTitle;
  formManageBtn.title = tr.formManageBtn;
  formsPanel.classList.toggle("hidden", !formsPanelOpen);
  if (!formsPanelOpen) return;

  formsSyncMap.checked = record?.syncOnMap ?? true;
  formsList.innerHTML = "";

  if (!record || record.forms.length === 0) {
    formsEmpty.textContent = tr.formsEmptyHint;
    formsEmpty.classList.remove("hidden");
  } else {
    formsEmpty.classList.add("hidden");
    for (const form of record.forms) {
      const chip = document.createElement("div");
      const isActive = form.id === record.activeFormId;
      chip.className = `form-chip ${isActive ? "active" : ""}`;

      const pickBtn = document.createElement("button");
      pickBtn.type = "button";
      pickBtn.className = `form-chip ${isActive ? "active" : ""}`;
      pickBtn.style.border = "0";
      pickBtn.style.background = "transparent";
      pickBtn.style.padding = "0";
      pickBtn.title = form.name;

      const img = document.createElement("img");
      img.className = "form-chip-img";
      img.src = form.image.url;
      img.alt = form.name;

      const nameEl = document.createElement("span");
      nameEl.className = "form-chip-name";
      nameEl.textContent = form.name;

      pickBtn.append(img, nameEl);
      if (form.isBase) {
        const tag = document.createElement("span");
        tag.className = "form-chip-tag";
        tag.textContent = tr.formsBaseTag;
        pickBtn.appendChild(tag);
      }
      if (isActive) {
        const tag = document.createElement("span");
        tag.className = "form-chip-tag";
        tag.textContent = tr.formsActiveTag;
        pickBtn.appendChild(tag);
      }
      pickBtn.addEventListener("click", () => {
        void switchToForm(token, form);
      });

      chip.appendChild(pickBtn);

      if (!form.isBase && record.forms.length > 1) {
        const del = document.createElement("button");
        del.type = "button";
        del.className = "form-chip-del";
        del.textContent = "×";
        del.addEventListener("click", (e) => {
          e.stopPropagation();
          const nextForms = record.forms.filter((f) => f.id !== form.id);
          const nextActive =
            record.activeFormId === form.id ? nextForms[0].id : record.activeFormId;
          const nextRec: TokenFormsRecord = {
            ...record,
            activeFormId: nextActive,
            forms: nextForms.length <= 1 ? [] : nextForms,
          };
          currentFormsRecord = nextRec.forms.length === 0 ? null : nextRec;
          saveTokenForms(OBR.room.id, currentFormsOwnerKey, currentFormsRecord);
          updateAvatar();
          renderFormsUi();
        });
        chip.appendChild(del);
      }

      formsList.appendChild(chip);
    }
  }

  // Populate token picker: GMs see all map tokens; players see only tokens they uploaded themselves
  const pickables = allSceneTokens.filter(
    (tk) =>
      tk.id !== token.id &&
      (playerRole === "GM" ||
        (tk.createdUserId === myPlayerId &&
          tk.visible &&
          !foggedTokenIds.has(tk.id))) &&
      (tk.layer === "CHARACTER" || tk.layer === "MOUNT" || tk.layer === "PROP")
  );
  const prevChoice = formsTokenSelect.value;
  formsTokenSelect.innerHTML = "";
  const placeholder = document.createElement("option");
  placeholder.value = "";
  placeholder.textContent =
    playerRole !== "GM" && pickables.length === 0
      ? tr.formsPickEmptyOwn
      : tr.formsPickPlaceholder;
  formsTokenSelect.appendChild(placeholder);
  for (const tk of pickables) {
    const opt = document.createElement("option");
    opt.value = tk.id;
    opt.textContent = `${getTokenDisplayName(tk, tr.unnamedToken)} (#${tk.id.slice(0, 4)})`;
    formsTokenSelect.appendChild(opt);
  }
  if (prevChoice && pickables.some((tk) => tk.id === prevChoice)) {
    formsTokenSelect.value = prevChoice;
  }
  formsAddTokenBtn.disabled = !formsTokenSelect.value;
}

async function switchToForm(token: Image, form: TokenFormEntry): Promise<void> {
  const ownerKey = getFormsOwnerKey(token);
  const record = loadCurrentFormsRecord();
  if (!record || !ownerKey) return;

  const updated: TokenFormsRecord = {
    ...record,
    activeFormId: form.id,
  };
  currentFormsRecord = updated;
  currentFormsOwnerKey = ownerKey;
  saveTokenForms(OBR.room.id, ownerKey, updated);

  if (updated.syncOnMap) {
    const ok = await applyFormToMapToken(token.id, form);
    if (!ok) {
      showTransientLockNotice(t().formsLocalOnlyNotice, false);
    }
  }

  // If this token is locked to the current player, refresh the lock's fallback metadata too
  if (
    playerRole !== "GM" &&
    localMyLock &&
    localMyLock.playerId === myPlayerId &&
    getMyActiveLock()
  ) {
    const updatedLock: CharacterLockEntry = {
      ...localMyLock,
      tokenName: form.name,
      tokenRawName: form.name,
      tokenImageUrl: form.image.url,
    };
    localMyLock = updatedLock;
    saveLocalLock(OBR.room.id, updatedLock);
  }

  updateAvatar();
  renderFormsUi();
  showTransientLockNotice(t().formsSwitchedToast(form.name), false);
}

function ensureFormsRecordForToken(token: Image): TokenFormsRecord {
  const existing = loadCurrentFormsRecord();
  if (existing && existing.forms.length > 0) return existing;
  const base = createBaseFormFromToken(token, t().unnamedToken);
  return {
    activeFormId: base.id,
    syncOnMap: formsSyncMap.checked,
    forms: [base],
  };
}

function updateAvatar(): void {
  const token = tokens.find((tk) => tk.id === selectedTokenId);
  avatarWrap.innerHTML = "";
  if (!token) {
    avatarWrap.textContent = "?";
    renderFormsUi();
    return;
  }

  const activeForm =
    getAllowedSpeakerToken()?.id === token.id
      ? getActiveForm(loadCurrentFormsRecord())
      : null;

  const img = document.createElement("img");
  img.src = activeForm?.image.url ?? token.image.url;
  img.alt = activeForm?.name ?? getTokenDisplayName(token, t().unnamedToken);
  avatarWrap.appendChild(img);
  renderFormsUi();
}

function updateSelectionHint(): void {
  const tr = t();
  if (getMyActiveLock()) {
    selectionHint.textContent = tr.lockHintLocked;
    return;
  }
  const matched = tokens.find((tk) => currentSelection.includes(tk.id));
  if (matched) {
    selectionHint.textContent = tr.selectionHintPicked(
      getTokenDisplayName(matched, tr.unnamedToken)
    );
  } else {
    selectionHint.textContent = tr.selectionHintDefault;
  }
}

function formatTokenOptionLabel(token: Image): string {
  const tr = t();
  let label = getTokenDisplayName(token, tr.unnamedToken);
  if (playerRole === "GM") {
    if (!token.visible) {
      label += ` (${tr.hiddenTag})`;
    }
    if (foggedTokenIds.has(token.id)) {
      label += ` (${tr.inFogTag})`;
    }
    const owner = findOtherOwnerOfToken(
      token,
      myPlayerId,
      effectiveLocks,
      tokens,
      allSceneTokenIds
    );
    if (owner) {
      label += ` [${owner.playerName}]`;
    }
  } else {
    const owner = findOtherOwnerOfToken(
      token,
      myPlayerId,
      effectiveLocks,
      tokens,
      allSceneTokenIds
    );
    if (owner) {
      label += ` (${tr.lockTakenBy(owner.playerName)})`;
    }
  }
  return label;
}

function renderPlayersPanel(): void {
  const tr = t();
  playersList.innerHTML = "";
  if (playerRole !== "GM") return;

  const connectedPlayers = partyPlayers.filter((p) => p.role === "PLAYER");
  const connectedById = new Map(connectedPlayers.map((p) => [p.id, p]));
  const allIds = Array.from(
    new Set([
      ...connectedPlayers.map((p) => p.id),
      ...Object.keys(effectiveLocks),
    ])
  );

  const hasAnyLock = Object.keys(effectiveLocks).length > 0;
  playersUnlockAllBtn.classList.toggle("hidden", !hasAnyLock);
  playersEmpty.classList.toggle("hidden", allIds.length > 0);

  for (const pid of allIds) {
    const connected = connectedById.get(pid);
    const lock = effectiveLocks[pid] ?? null;
    const displayName =
      connected?.name || lock?.playerName || tr.playersUnknownPlayer;

    const li = document.createElement("li");
    li.className = "player-item";

    const topRow = document.createElement("div");
    topRow.className = "player-top-row";

    const info = document.createElement("div");
    info.className = "player-info";

    const nameRow = document.createElement("div");
    nameRow.className = "player-name-row";

    const dot = document.createElement("span");
    dot.className = "player-dot";
    dot.style.backgroundColor = connected?.color ?? "#94a3b8";

    const nameEl = document.createElement("span");
    nameEl.className = "player-name";
    nameEl.textContent = displayName;

    const idBadge = document.createElement("span");
    idBadge.className = "player-id-tag";
    idBadge.textContent = `#${pid.slice(0, 4)}`;
    idBadge.title = pid;

    nameRow.append(dot, nameEl, idBadge);

    if (!connected) {
      const off = document.createElement("span");
      off.className = "player-offline";
      off.textContent = tr.playersOffline;
      nameRow.appendChild(off);
    }

    const charEl = document.createElement("div");
    charEl.className = `player-char ${lock ? "locked" : ""}`;
    if (lock) {
      const resolved = resolveLockedTokenOnScene(lock, tokens);
      const liveTokenName = resolved
        ? getTokenDisplayName(resolved, tr.unnamedToken)
        : lock.tokenName;
      const tokShortId = (resolved?.id ?? lock.tokenId).slice(0, 4);
      charEl.textContent = `${liveTokenName} (#${tokShortId})`;
      charEl.title = `ID: ${resolved?.id ?? lock.tokenId}`;
    } else {
      charEl.textContent = tr.playersNotLocked;
    }

    info.append(nameRow, charEl);
    topRow.appendChild(info);

    if (lock) {
      const unlockBtn = document.createElement("button");
      unlockBtn.type = "button";
      unlockBtn.className = "mini-action-btn";
      unlockBtn.textContent = tr.playersUnlockBtn;
      unlockBtn.addEventListener("click", () => {
        void gmUnlockPlayer(pid, roomLockState).then((nextState) => {
          roomLockState = nextState;
          recomputeEffectiveLocks(false);
          renderTokenOptions();
          renderPlayersPanel();
        });
      });
      topRow.appendChild(unlockBtn);
    }

    li.appendChild(topRow);

    // Direct GM assignment by exact playerId + tokenId
    if (tokens.length > 0) {
      const assignRow = document.createElement("div");
      assignRow.className = "player-assign-row";

      const tokSel = document.createElement("select");
      const emptyOpt = document.createElement("option");
      emptyOpt.value = "";
      emptyOpt.textContent = tr.playersPickToken;
      tokSel.appendChild(emptyOpt);

      const resolvedId = lock
        ? (resolveLockedTokenOnScene(lock, tokens)?.id ?? lock.tokenId)
        : "";
      for (const tk of tokens) {
        const opt = document.createElement("option");
        opt.value = tk.id;
        opt.textContent = `${getTokenDisplayName(tk, tr.unnamedToken)} (#${tk.id.slice(0, 4)})`;
        if (tk.id === resolvedId) opt.selected = true;
        tokSel.appendChild(opt);
      }

      const assignBtn = document.createElement("button");
      assignBtn.type = "button";
      assignBtn.className = "mini-action-btn primary";
      assignBtn.textContent = tr.playersAssignBtn;
      assignBtn.disabled = !tokSel.value;
      tokSel.addEventListener("change", () => {
        assignBtn.disabled = !tokSel.value;
      });
      assignBtn.addEventListener("click", () => {
        const chosen = tokens.find((tk) => tk.id === tokSel.value);
        if (!chosen) return;
        void gmAssignPlayerLock(pid, displayName, chosen, roomLockState).then(
          (nextState) => {
            roomLockState = nextState;
            recomputeEffectiveLocks(false);
            renderTokenOptions();
            renderPlayersPanel();
          }
        );
      });

      assignRow.append(tokSel, assignBtn);
      li.appendChild(assignRow);
    }

    playersList.appendChild(li);
  }
}

function renderTokenOptions(): void {
  const tr = t();
  const previousId = selectedTokenId;
  const myLock = getMyActiveLock();
  const isGm = playerRole === "GM";
  characterSelect.innerHTML = "";

  // Locked player view: pinned strictly to their bound character
  if (myLock) {
    const resolved = resolveLockedTokenOnScene(myLock, tokens);
    const opt = document.createElement("option");
    opt.value = resolved?.id ?? "";
    opt.textContent = resolved
      ? getTokenDisplayName(resolved, tr.unnamedToken)
      : myLock.tokenName;
    characterSelect.appendChild(opt);
    characterSelect.disabled = true;
    selectedTokenId = resolved?.id ?? null;
    characterSelect.value = selectedTokenId ?? "";
    includeAllCheckbox.disabled = true;
    lockCharBtn.classList.add("hidden");
    lockedBadge.classList.remove("hidden");
    lockConfirmBar.classList.add("hidden");
    updateAvatar();
    updateSendState();
    updateSelectionHint();
    renderLockNotice();
    return;
  }

  includeAllCheckbox.disabled = false;
  lockedBadge.classList.add("hidden");

  if (tokens.length === 0) {
    const option = document.createElement("option");
    option.value = "";
    option.textContent = sceneReady ? tr.noTokens : tr.noScene;
    characterSelect.appendChild(option);
    characterSelect.disabled = true;
    selectedTokenId = null;
    lockCharBtn.classList.toggle("hidden", isGm);
    lockCharBtn.disabled = true;
    pendingLockConfirm = false;
    lockConfirmBar.classList.add("hidden");
    updateAvatar();
    updateSendState();
    updateSelectionHint();
    renderLockNotice();
    return;
  }

  characterSelect.disabled = false;
  const availableIds: string[] = [];

  for (const token of tokens) {
    const option = document.createElement("option");
    option.value = token.id;
    option.textContent = formatTokenOptionLabel(token);
    const owner = !isGm
      ? findOtherOwnerOfToken(
          token,
          myPlayerId,
          effectiveLocks,
          tokens,
          allSceneTokenIds
        )
      : null;
    if (owner) {
      option.disabled = true;
    } else {
      availableIds.push(token.id);
    }
    characterSelect.appendChild(option);
  }

  if (previousId && availableIds.includes(previousId)) {
    selectedTokenId = previousId;
  } else {
    selectedTokenId = availableIds[0] ?? null;
  }
  characterSelect.value = selectedTokenId ?? "";

  lockCharBtn.classList.toggle("hidden", isGm);
  lockCharBtn.disabled = !sceneReady || !selectedTokenId;
  if (!pendingLockConfirm || !selectedTokenId || selectedTokenId !== previousId) {
    pendingLockConfirm = false;
    lockConfirmBar.classList.add("hidden");
  } else {
    const chosen = tokens.find((tk) => tk.id === selectedTokenId);
    if (chosen) {
      lockConfirmText.textContent = tr.lockConfirmText(
        getTokenDisplayName(chosen, tr.unnamedToken)
      );
      lockConfirmBar.classList.remove("hidden");
    }
  }

  updateAvatar();
  updateSendState();
  updateSelectionHint();
  renderLockNotice();
}

function renderListenerOptions(): void {
  const tr = t();
  const myLock = getMyActiveLock();
  listenerSelect.innerHTML = "";

  if (myLock) {
    const resolved = getResolvedLockedToken();
    const opt = document.createElement("option");
    opt.value = resolved?.id ?? "";
    opt.textContent = resolved
      ? getTokenDisplayName(resolved, tr.unnamedToken)
      : myLock.tokenName;
    listenerSelect.appendChild(opt);
    listenerTokenId = resolved?.id ?? null;
    listenerSelect.value = listenerTokenId ?? "";
    listenerSelect.disabled = true;
    return;
  }

  listenerSelect.disabled = false;
  const autoOpt = document.createElement("option");
  autoOpt.value = "";
  autoOpt.textContent = tr.listenerAuto;
  listenerSelect.appendChild(autoOpt);

  for (const token of tokens) {
    const opt = document.createElement("option");
    opt.value = token.id;
    opt.textContent = formatTokenOptionLabel(token);
    listenerSelect.appendChild(opt);
  }

  if (listenerTokenId && tokens.some((tk) => tk.id === listenerTokenId)) {
    listenerSelect.value = listenerTokenId;
  } else {
    if (playerRole !== "GM" && sceneReady && listenerTokenId) {
      listenerTokenId = null;
      saveListenerToken(null);
    }
    listenerSelect.value = "";
  }
}

function createArchetypeButton(
  svgMarkup: string,
  label: string,
  isActive: boolean,
  onClick: () => void
): HTMLButtonElement {
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = `arch-btn ${isActive ? "active" : ""}`;

  const iconWrap = document.createElement("span");
  iconWrap.className = "arch-icon-svg";
  const parsed = new DOMParser().parseFromString(svgMarkup, "image/svg+xml");
  const svgEl = parsed.documentElement;
  if (svgEl && svgEl.tagName.toLowerCase() === "svg") {
    iconWrap.appendChild(document.importNode(svgEl, true));
  }

  const labelEl = document.createElement("span");
  labelEl.textContent = label;

  btn.append(iconWrap, labelEl);
  btn.addEventListener("click", onClick);
  return btn;
}

function renderMacros(): void {
  const tr = t();
  archetypeBar.innerHTML = "";

  for (const pack of ARCHETYPE_PACKS) {
    archetypeBar.appendChild(
      createArchetypeButton(
        pack.svg,
        pack.name[currentLang],
        pack.id === currentArchetype,
        () => {
          currentArchetype = pack.id;
          renderMacros();
        }
      )
    );
  }

  // Custom macros tab button
  archetypeBar.appendChild(
    createArchetypeButton(
      CUSTOM_PACK_SVG,
      tr.customPackName,
      currentArchetype === "custom",
      () => {
        currentArchetype = "custom";
        renderMacros();
      }
    )
  );

  const isCustom = currentArchetype === "custom";
  customMacroForm.classList.toggle("hidden", !isCustom);

  const hasToken = getAllowedSpeakerToken() !== null;

  const phrases: MacroPhrase[] = isCustom
    ? customMacros.map((cm) => ({
        id: cm.id,
        label: { ru: cm.label, en: cm.label },
        text: { ru: cm.text, en: cm.text },
        style: cm.style,
        isCustom: true,
      }))
    : (ARCHETYPE_PACKS.find((p) => p.id === currentArchetype) ?? ARCHETYPE_PACKS[0])
        .phrases;

  macrosList.innerHTML = "";
  if (isCustom && phrases.length === 0) {
    const empty = document.createElement("div");
    empty.className = "macros-hint";
    empty.textContent = tr.macroEmptyCustom;
    macrosList.appendChild(empty);
    return;
  }

  for (const phrase of phrases) {
    const row = document.createElement("div");
    row.className = "macro-row-wrap";

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "macro-btn";
    btn.disabled = !hasToken;

    const head = document.createElement("div");
    head.className = "macro-head";
    const lblSpan = document.createElement("span");
    lblSpan.textContent = phrase.label[currentLang];
    const styleSpan = document.createElement("span");
    styleSpan.className = "macro-style-tag";
    styleSpan.textContent = tr.styles[phrase.style];
    head.append(lblSpan, styleSpan);

    const txtDiv = document.createElement("div");
    txtDiv.className = "macro-text";
    txtDiv.textContent = phrase.text[currentLang];

    btn.append(head, txtDiv);
    btn.addEventListener("click", () => {
      const token = getAllowedSpeakerToken();
      if (!token || !sceneReady) return;
      const range = DEFAULT_PRESET_RANGES[phrase.style];
      void broadcastSpeechBubble({
        token,
        text: phrase.text[currentLang],
        preset: phrase.style,
        colorTheme: selectedColor,
        durationMs: Number(durationSelect.value) || 6000,
        showName: showNameCheckbox.checked,
        distance: {
          enabled: distanceEnabledCheckbox.checked,
          clearCells: range.clear,
          maxCells: range.max,
        },
        allowOwnLocked: Boolean(getMyActiveLock()),
        nameOverride: getEffectiveSpeakerName(token),
      });
    });

    row.appendChild(btn);

    if (phrase.isCustom) {
      const del = document.createElement("button");
      del.type = "button";
      del.className = "macro-del-btn";
      del.textContent = "×";
      del.addEventListener("click", () => {
        customMacros = customMacros.filter((m) => m.id !== phrase.id);
        saveCustomMacros(customMacros);
        renderMacros();
      });
      row.appendChild(del);
    }

    macrosList.appendChild(row);
  }
}

function getActiveDialogue(): DialogueScript | null {
  if (!activeDialogueId) return null;
  return dialogues.find((d) => d.id === activeDialogueId) ?? null;
}

function stopDialoguePlayback(): void {
  if (dialogueTimer !== null) {
    window.clearTimeout(dialogueTimer);
    dialogueTimer = null;
  }
  playingLineIdx = null;
  dialogueStopBtn.disabled = true;
  dialogueProgress.textContent = "";
  renderDialogueLines();
}

async function speakDialogueLine(line: DialogueLine): Promise<void> {
  if (playerRole !== "GM" || !sceneReady || !line.text.trim()) return;
  let token: Image | null = null;
  if (getMyActiveLock()) {
    token = getResolvedLockedToken();
  } else {
    token = tokens.find((tk) => tk.id === line.tokenId) ?? null;
    if (!token) {
      if (line.speakerSlot !== undefined && tokens.length > 0) {
        token = tokens[line.speakerSlot % tokens.length];
      } else {
        token = getAllowedSpeakerToken();
      }
    }
    if (
      token &&
      playerRole !== "GM" &&
      findOtherOwnerOfToken(
        token,
        myPlayerId,
        effectiveLocks,
        tokens,
        allSceneTokenIds
      )
    ) {
      token = getAllowedSpeakerToken();
    }
  }
  if (!token) return;

  const range = DEFAULT_PRESET_RANGES[line.style];
  await broadcastSpeechBubble({
    token,
    text: line.text.trim(),
    preset: line.style,
    colorTheme: selectedColor,
    durationMs: Math.max(3000, line.delayMs + 1200),
    showName: showNameCheckbox.checked,
    distance: {
      enabled: distanceEnabledCheckbox.checked,
      clearCells: range.clear,
      maxCells: range.max,
    },
  });
}

function playDialogueFrom(startIdx: number, autoContinue: boolean): void {
  if (playerRole !== "GM") return;
  const script = getActiveDialogue();
  if (!script || script.lines.length === 0 || !sceneReady) return;

  if (dialogueTimer !== null) {
    window.clearTimeout(dialogueTimer);
    dialogueTimer = null;
  }

  if (startIdx >= script.lines.length) {
    stopDialoguePlayback();
    return;
  }

  playingLineIdx = startIdx;
  dialogueStopBtn.disabled = false;
  dialogueProgress.textContent = t().dialogueProgress(
    startIdx + 1,
    script.lines.length
  );
  renderDialogueLines();

  const line = script.lines[startIdx];
  void speakDialogueLine(line);

  if (autoContinue) {
    dialogueTimer = window.setTimeout(() => {
      const nextIdx = playingLineIdx !== null ? playingLineIdx + 1 : startIdx + 1;
      playDialogueFrom(nextIdx, true);
    }, Math.max(1500, line.delayMs));
  }
}

function renderDialogueLines(): void {
  const tr = t();
  const script = getActiveDialogue();
  dialogueLinesWrap.innerHTML = "";
  if (!script) return;

  script.lines.forEach((line, idx) => {
    const card = document.createElement("div");
    card.className = `dialogue-line-card ${playingLineIdx === idx ? "playing" : ""}`;

    const top = document.createElement("div");
    top.className = "dialogue-line-top";

    const tokenSel = document.createElement("select");
    const defaultOpt = document.createElement("option");
    defaultOpt.value = "";
    defaultOpt.textContent = tr.dialoguePickToken;
    tokenSel.appendChild(defaultOpt);
    for (const tk of tokens) {
      const opt = document.createElement("option");
      opt.value = tk.id;
      opt.textContent = formatTokenOptionLabel(tk);
      tokenSel.appendChild(opt);
    }
    tokenSel.value = line.tokenId;
    tokenSel.addEventListener("change", () => {
      line.tokenId = tokenSel.value;
      saveDialogues(dialogues);
    });

    const styleSel = document.createElement("select");
    (["speech", "whisper", "shout", "thought"] as BubbleStylePreset[]).forEach(
      (st) => {
        const opt = document.createElement("option");
        opt.value = st;
        opt.textContent = tr.styles[st];
        styleSel.appendChild(opt);
      }
    );
    styleSel.value = line.style;
    styleSel.addEventListener("change", () => {
      line.style = styleSel.value as BubbleStylePreset;
      saveDialogues(dialogues);
    });

    const delayInput = document.createElement("input");
    delayInput.type = "number";
    delayInput.className = "dialogue-line-delay";
    delayInput.min = "2";
    delayInput.max = "15";
    delayInput.title = tr.durationLabel;
    delayInput.value = String(Math.round(line.delayMs / 1000));
    delayInput.addEventListener("change", () => {
      line.delayMs = Math.max(2, Math.min(15, Number(delayInput.value) || 3)) * 1000;
      saveDialogues(dialogues);
    });

    const delLineBtn = document.createElement("button");
    delLineBtn.type = "button";
    delLineBtn.className = "active-item-close";
    delLineBtn.textContent = "×";
    delLineBtn.addEventListener("click", () => {
      if (playingLineIdx !== null) {
        if (idx === playingLineIdx) {
          stopDialoguePlayback();
        } else if (idx < playingLineIdx) {
          playingLineIdx--;
          dialogueProgress.textContent = t().dialogueProgress(
            playingLineIdx + 1,
            script.lines.length - 1
          );
        }
      }
      script.lines.splice(idx, 1);
      saveDialogues(dialogues);
      renderDialogueLines();
    });

    top.append(tokenSel, styleSel, delayInput, delLineBtn);

    const textInput = document.createElement("input");
    textInput.type = "text";
    textInput.placeholder = tr.dialogueLinePlaceholder;
    textInput.value = line.text;
    textInput.addEventListener("input", () => {
      line.text = textInput.value;
      saveDialogues(dialogues);
    });

    card.append(top, textInput);
    dialogueLinesWrap.appendChild(card);
  });
}

function renderDialogues(): void {
  const tr = t();
  dialogueSelect.innerHTML = "";

  if (dialogues.length === 0) {
    const opt = document.createElement("option");
    opt.value = "";
    opt.textContent = tr.dialogueNoScripts;
    dialogueSelect.appendChild(opt);
    dialogueSelect.disabled = true;
    dialogueDelBtn.disabled = true;
    dialogueEditor.classList.add("hidden");
    return;
  }

  dialogueSelect.disabled = false;
  dialogueDelBtn.disabled = false;
  dialogueEditor.classList.remove("hidden");

  if (!activeDialogueId || !dialogues.some((d) => d.id === activeDialogueId)) {
    activeDialogueId = dialogues[0].id;
  }

  for (const script of dialogues) {
    const opt = document.createElement("option");
    opt.value = script.id;
    opt.textContent = script.name;
    dialogueSelect.appendChild(opt);
  }
  dialogueSelect.value = activeDialogueId;

  const active = getActiveDialogue();
  if (active) {
    dialogueNameInput.value = active.name;
  }
  renderDialogueLines();
}

async function refreshTokens(): Promise<void> {
  const seq = ++refreshTokensSeq;
  if (!sceneReady) {
    tokens = [];
    allSceneTokenIds = new Set();
    foggedTokenIds = new Set();
    renderTokenOptions();
    renderListenerOptions();
    renderMacros();
    renderDialogues();
    return;
  }

  const includeAll = includeAllCheckbox.checked;
  const allItems = await OBR.scene.items.getItems();
  if (seq !== refreshTokensSeq) return;

  const allImages = allItems.filter(isImage);
  allSceneTokens = allImages;
  allSceneTokenIds = new Set(allImages.map((item) => item.id));
  const myLock = getMyActiveLock();
  const hasExactLockedOnScene = Boolean(
    myLock && allSceneTokenIds.has(myLock.tokenId)
  );

  const candidates = allImages.filter((item) => {
    if (playerRole !== "GM" && !item.visible) {
      return false;
    }
    if (myLock && item.id === myLock.tokenId) {
      return true;
    }
    // Include PROP when a locked player switches scenes without an exact ID match
    // so a uniquely renamed/re-placed locked PROP token can still resolve.
    if (includeAll || (myLock && !hasExactLockedOnScene)) {
      return (
        item.layer === "CHARACTER" ||
        item.layer === "MOUNT" ||
        item.layer === "PROP"
      );
    }
    return item.layer === "CHARACTER" || item.layer === "MOUNT";
  });

  const fogState = await loadFogVisibilityState(
    allItems,
    candidates.map((item) => item.id)
  );
  if (seq !== refreshTokensSeq) return;

  const nextFogged = new Set<string>();
  for (const item of candidates) {
    if (playerRole === "GM" && fogState === null) continue;
    if (isTokenUnderFog(item, fogState)) {
      nextFogged.add(item.id);
    }
  }
  foggedTokenIds = nextFogged;

  const ownVisibleLocked =
    playerRole !== "GM" && myLock
      ? resolveLockedTokenOnScene(myLock, candidates)
      : null;

  const filtered =
    playerRole === "GM"
      ? candidates
      : candidates.filter(
          (item) =>
            !nextFogged.has(item.id) ||
            (ownVisibleLocked !== null && item.id === ownVisibleLocked.id)
        );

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
  if (currentTab === "macros") renderMacros();
  if (currentTab === "dialogues") renderDialogueLines();
  if (currentTab === "players") renderPlayersPanel();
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
    const speakerToken = tokens.find((tk) => tk.id === meta.tokenId);
    const flags: string[] = [];
    if (playerRole === "GM" && speakerToken && !speakerToken.visible) {
      flags.push(t().hiddenTag);
    }
    if (playerRole === "GM" && foggedTokenIds.has(meta.tokenId)) {
      flags.push(t().inFogTag);
    }
    const statusSuffix = flags.length > 0 ? ` (${flags.join(", ")})` : "";
    span.textContent = `${meta.tokenName}${statusSuffix}: ${meta.previewText}`;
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
  if (getMyActiveLock()) {
    updateSelectionHint();
    return;
  }
  const matched = tokens.find((tk) => currentSelection.includes(tk.id));
  if (
    matched &&
    (playerRole === "GM" ||
      !findOtherOwnerOfToken(
        matched,
        myPlayerId,
        effectiveLocks,
        tokens,
        allSceneTokenIds
      ))
  ) {
    selectedTokenId = matched.id;
    characterSelect.value = matched.id;
    pendingLockConfirm = false;
    lockConfirmBar.classList.add("hidden");
    updateAvatar();
    updateSendState();
    if (currentTab === "macros") renderMacros();
  }
  updateSelectionHint();
}

async function handleSend(): Promise<void> {
  const token = getAllowedSpeakerToken();
  const text = messageInput.value.trim();
  if (!sceneReady || !token || !text) return;

  const durationMs = Number(durationSelect.value) || 6000;
  sendBtn.disabled = true;

  try {
    await broadcastSpeechBubble({
      token,
      text,
      preset: selectedStyle,
      colorTheme: selectedColor,
      durationMs,
      showName: showNameCheckbox.checked,
      distance: getDistanceConfigForStyle(selectedStyle),
      allowOwnLocked: Boolean(getMyActiveLock()),
      nameOverride: getEffectiveSpeakerName(token),
    });
    messageInput.value = "";
    lastTypingSentAt = 0;
    lastTypingTokenId = null;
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
          some: [
            { key: "layer", value: "CHARACTER" },
            { key: "layer", value: "MOUNT" },
            { key: "layer", value: "PROP" },
          ],
        },
      },
    ],
    onClick(context) {
      const token = context.items[0];
      if (!token) return;
      if (
        token.layer !== "CHARACTER" &&
        token.layer !== "MOUNT" &&
        token.layer !== "PROP"
      ) {
        return;
      }
      if (playerRole !== "GM") {
        if (!token.visible || foggedTokenIds.has(token.id)) return;
        if (getMyActiveLock()) {
          void OBR.action.open();
          return;
        }
        const imgToken = tokens.find((tk) => tk.id === token.id) ?? (isImage(token) ? token : null);
        if (
          imgToken &&
          findOtherOwnerOfToken(
            imgToken,
            myPlayerId,
            effectiveLocks,
            tokens,
            allSceneTokenIds
          )
        ) {
          void OBR.action.open();
          return;
        }
        void isTokenIdUnderFog(token.id).then((inFog) => {
          if (inFog || getMyActiveLock() || !token.visible) return;
          const freshImg =
            tokens.find((tk) => tk.id === token.id) ??
            (isImage(token) ? token : null);
          if (
            !freshImg ||
            !freshImg.visible ||
            findOtherOwnerOfToken(
              freshImg,
              myPlayerId,
              effectiveLocks,
              tokens,
              allSceneTokenIds
            )
          ) {
            return;
          }
          selectedTokenId = token.id;
          if (tokens.some((tk) => tk.id === token.id)) {
            characterSelect.value = token.id;
            updateAvatar();
            updateSendState();
          }
          void OBR.action.open();
        });
        return;
      }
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

  mainTabs.addEventListener("click", (e) => {
    const btn = (e.target as HTMLElement).closest<HTMLButtonElement>(".tab-btn");
    if (btn?.dataset.tab) setTab(btn.dataset.tab as TabId);
  });

  includeAllCheckbox.addEventListener("change", () => {
    void refreshTokens();
  });

  characterSelect.addEventListener("change", () => {
    if (getMyActiveLock()) {
      renderTokenOptions();
      return;
    }
    const prevTypingTokenId = lastTypingTokenId;
    selectedTokenId = characterSelect.value || null;
    if (prevTypingTokenId && prevTypingTokenId !== selectedTokenId && sceneReady) {
      lastTypingSentAt = 0;
      lastTypingTokenId = null;
      void broadcastTyping(prevTypingTokenId, "", false);
    }
    pendingLockConfirm = false;
    lockConfirmBar.classList.add("hidden");
    updateAvatar();
    updateSendState();
    if (currentTab === "macros") renderMacros();
  });

  lockCharBtn.addEventListener("click", () => {
    if (playerRole === "GM" || getMyActiveLock() || !sceneReady) return;
    const token = getAllowedSpeakerToken();
    if (!token) return;
    const owner = findOtherOwnerOfToken(
      token,
      myPlayerId,
      effectiveLocks,
      tokens,
      allSceneTokenIds
    );
    if (owner) {
      showTransientLockNotice(t().lockTakenError(owner.playerName), true);
      return;
    }
    pendingLockConfirm = true;
    lockConfirmText.textContent = t().lockConfirmText(
      getTokenDisplayName(token, t().unnamedToken)
    );
    lockConfirmBar.classList.remove("hidden");
  });

  lockCancelBtn.addEventListener("click", () => {
    pendingLockConfirm = false;
    lockConfirmBar.classList.add("hidden");
  });

  lockConfirmBtn.addEventListener("click", () => {
    if (playerRole === "GM" || getMyActiveLock() || !sceneReady) return;
    const token = getAllowedSpeakerToken();
    if (!token || !myPlayerId) return;
    const owner = findOtherOwnerOfToken(
      token,
      myPlayerId,
      effectiveLocks,
      tokens,
      allSceneTokenIds
    );
    if (owner) {
      pendingLockConfirm = false;
      lockConfirmBar.classList.add("hidden");
      showTransientLockNotice(t().lockTakenError(owner.playerName), true);
      return;
    }
    const entry: CharacterLockEntry = {
      playerId: myPlayerId,
      playerName: myPlayerName || t().playersUnknownPlayer,
      tokenId: token.id,
      tokenName: getTokenDisplayName(token, t().unnamedToken),
      tokenRawName: token.name || "",
      tokenImageUrl: token.image?.url || "",
      lockedAt: Date.now(),
    };
    pendingLockConfirm = false;
    lockConfirmBar.classList.add("hidden");
    void claimCharacterLock(entry, roomLockState).then((result) => {
      roomLockState = result.nextState;
      if (result.persisted) {
        localMyLock = result.entry;
      } else {
        localMyLock = null;
        showTransientLockNotice(t().lockPersistError, true);
      }
      recomputeEffectiveLocks(false);
      renderTokenOptions();
      renderListenerOptions();
      if (currentTab === "macros") renderMacros();
    });
  });

  playersUnlockAllBtn.addEventListener("click", () => {
    if (playerRole !== "GM") return;
    const allIds = Array.from(
      new Set([
        ...partyPlayers.filter((p) => p.role === "PLAYER").map((p) => p.id),
        ...Object.keys(effectiveLocks),
      ])
    );
    void gmUnlockAll(allIds, roomLockState).then((nextState) => {
      roomLockState = nextState;
      recomputeEffectiveLocks(false);
      renderTokenOptions();
      renderPlayersPanel();
    });
  });

  // One-click token form swap & manager events
  formSwapBtn.addEventListener("click", () => {
    const token = getAllowedSpeakerToken();
    if (!token || !sceneReady) return;
    const record = loadCurrentFormsRecord();
    if (!record || record.forms.length < 2) {
      formsPanelOpen = !formsPanelOpen;
      renderFormsUi();
      return;
    }
    const idx = record.forms.findIndex((f) => f.id === record.activeFormId);
    const nextForm = record.forms[(idx + 1) % record.forms.length];
    void switchToForm(token, nextForm);
  });

  formManageBtn.addEventListener("click", () => {
    formsPanelOpen = !formsPanelOpen;
    renderFormsUi();
  });

  formsSyncMap.addEventListener("change", () => {
    const token = getAllowedSpeakerToken();
    const ownerKey = getFormsOwnerKey(token);
    if (!ownerKey || !currentFormsRecord) return;
    currentFormsRecord = {
      ...currentFormsRecord,
      syncOnMap: formsSyncMap.checked,
    };
    saveTokenForms(OBR.room.id, ownerKey, currentFormsRecord);
  });

  formsTokenSelect.addEventListener("change", () => {
    formsAddTokenBtn.disabled = !formsTokenSelect.value;
  });

  formsAddTokenBtn.addEventListener("click", () => {
    const token = getAllowedSpeakerToken();
    const source = allSceneTokens.find((tk) => tk.id === formsTokenSelect.value);
    if (!token || !source) return;
    if (
      playerRole !== "GM" &&
      (source.createdUserId !== myPlayerId ||
        !source.visible ||
        foggedTokenIds.has(source.id))
    ) {
      return;
    }
    const ownerKey = getFormsOwnerKey(token);
    const record = ensureFormsRecordForToken(token);
    const newForm = createFormFromToken(source, t().unnamedToken);
    const nextRec: TokenFormsRecord = {
      ...record,
      forms: [...record.forms, newForm],
    };
    currentFormsOwnerKey = ownerKey;
    currentFormsRecord = nextRec;
    saveTokenForms(OBR.room.id, ownerKey, nextRec);
    formsTokenSelect.value = "";
    renderFormsUi();
  });

  formsAddUrlBtn.addEventListener("click", () => {
    const token = getAllowedSpeakerToken();
    if (!token) return;
    const name = formsUrlName.value.trim();
    const url = formsUrlInput.value.trim();
    formsAddUrlBtn.disabled = true;
    void createFormFromUrl(name, url, token)
      .then((newForm) => {
        if (!newForm) {
          showTransientLockNotice(t().formsInvalidUrl, true);
          return;
        }
        const ownerKey = getFormsOwnerKey(token);
        const record = ensureFormsRecordForToken(token);
        const nextRec: TokenFormsRecord = {
          ...record,
          forms: [...record.forms, newForm],
        };
        currentFormsOwnerKey = ownerKey;
        currentFormsRecord = nextRec;
        saveTokenForms(OBR.room.id, ownerKey, nextRec);
        formsUrlName.value = "";
        formsUrlInput.value = "";
        renderFormsUi();
      })
      .finally(() => {
        formsAddUrlBtn.disabled = false;
      });
  });

  listenerSelect.addEventListener("change", () => {
    listenerTokenId = listenerSelect.value || null;
    saveListenerToken(listenerTokenId);
  });

  distanceEnabledCheckbox.addEventListener("change", () => {
    const enabled = distanceEnabledCheckbox.checked;
    distanceInputsWrap.classList.toggle("disabled", !enabled);
    listenerRow.classList.toggle("hidden", playerRole === "GM" || !enabled);
  });

  messageInput.addEventListener("input", () => {
    updateSendState();
    const token = getAllowedSpeakerToken();
    if (!sceneReady || !token) return;
    const now = Date.now();
    const hasText = messageInput.value.trim().length > 0;
    if (hasText && now - lastTypingSentAt > 1200) {
      lastTypingSentAt = now;
      lastTypingTokenId = token.id;
      void broadcastTyping(token.id, getTokenDisplayName(token, t().unnamedToken), true);
    } else if (!hasText) {
      const stopTokenId = lastTypingTokenId ?? token.id;
      lastTypingSentAt = 0;
      lastTypingTokenId = null;
      void broadcastTyping(stopTokenId, getTokenDisplayName(token, t().unnamedToken), false);
    }
  });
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

  colorDots.addEventListener("click", (e) => {
    const dot = (e.target as HTMLElement).closest<HTMLButtonElement>(".color-dot");
    if (!dot?.dataset.color) return;
    selectedColor = dot.dataset.color as BubbleColorTheme;
    colorDots.querySelectorAll(".color-dot").forEach((el) => el.classList.remove("active"));
    dot.classList.add("active");
  });

  logClearBtn.addEventListener("click", () => {
    logEntries = [];
    if (obrInitialized) {
      saveLogEntries(OBR.room.id, logEntries);
    }
    renderLog();
  });

  // Dialogue events
  dialogueSelect.addEventListener("change", () => {
    stopDialoguePlayback();
    activeDialogueId = dialogueSelect.value || null;
    renderDialogues();
  });

  dialogueNewBtn.addEventListener("click", () => {
    stopDialoguePlayback();
    const script: DialogueScript = {
      id: crypto.randomUUID(),
      name: currentLang === "ru" ? `Диалог #${dialogues.length + 1}` : `Dialogue #${dialogues.length + 1}`,
      lines: [
        {
          id: crypto.randomUUID(),
          tokenId: tokens[0]?.id ?? "",
          text: "",
          style: "speech",
          delayMs: 3200,
        },
        {
          id: crypto.randomUUID(),
          tokenId: tokens[1]?.id ?? tokens[0]?.id ?? "",
          text: "",
          style: "speech",
          delayMs: 3200,
        },
      ],
    };
    dialogues.unshift(script);
    activeDialogueId = script.id;
    saveDialogues(dialogues);
    renderDialogues();
  });

  dialogueDelBtn.addEventListener("click", () => {
    if (!activeDialogueId) return;
    stopDialoguePlayback();
    dialogues = dialogues.filter((d) => d.id !== activeDialogueId);
    activeDialogueId = dialogues[0]?.id ?? null;
    saveDialogues(dialogues);
    renderDialogues();
  });

  dialogueNameInput.addEventListener("input", () => {
    const active = getActiveDialogue();
    if (!active) return;
    active.name = dialogueNameInput.value;
    saveDialogues(dialogues);
    const opt = Array.from(dialogueSelect.options).find(
      (o) => o.value === active.id
    );
    if (opt) opt.textContent = active.name;
  });

  dialogueAddLineBtn.addEventListener("click", () => {
    const active = getActiveDialogue();
    if (!active) return;
    active.lines.push({
      id: crypto.randomUUID(),
      tokenId: tokens[active.lines.length % Math.max(1, tokens.length)]?.id ?? "",
      text: "",
      style: "speech",
      delayMs: 3200,
    });
    saveDialogues(dialogues);
    renderDialogueLines();
  });

  dialoguePlayBtn.addEventListener("click", () => {
    playDialogueFrom(0, true);
  });

  dialogueNextBtn.addEventListener("click", () => {
    const next = playingLineIdx === null ? 0 : playingLineIdx + 1;
    playDialogueFrom(next, false);
  });

  dialogueStopBtn.addEventListener("click", () => {
    stopDialoguePlayback();
  });

  customMacroAdd.addEventListener("click", () => {
    const text = customMacroText.value.trim();
    if (!text) return;
    const label =
      customMacroLabel.value.trim() ||
      (text.length > 14 ? `${text.slice(0, 14)}…` : text);
    customMacros.unshift({
      id: crypto.randomUUID(),
      label,
      text,
      style: customMacroStyle.value as BubbleStylePreset,
    });
    saveCustomMacros(customMacros);
    customMacroLabel.value = "";
    customMacroText.value = "";
    renderMacros();
  });
}

async function init(): Promise<void> {
  setupDomEvents();
  applyLanguage();

  OBR.onReady(async () => {
    applyTheme(await OBR.theme.getTheme());
    OBR.theme.onChange(applyTheme);

    await registerContextMenu();

    obrInitialized = true;
    const [role, pId, pName, players, roomMeta, playerMeta] = await Promise.all([
      OBR.player.getRole(),
      OBR.player.getId(),
      OBR.player.getName(),
      OBR.party.getPlayers().catch(() => [] as Player[]),
      OBR.room.getMetadata().catch(() => ({})),
      OBR.player.getMetadata().catch(() => ({})),
    ]);
    playerRole = role;
    myPlayerId = pId;
    myPlayerName = pName;
    partyPlayers = players;
    roomLockState = readRoomLockState(roomMeta);
    const rawSavedLocal = loadLocalLock(OBR.room.id);
    const savedLocal =
      rawSavedLocal && rawSavedLocal.playerId === myPlayerId
        ? rawSavedLocal
        : null;
    const rawMetaLock = readPlayerLockMeta(playerMeta);
    const metaLock =
      rawMetaLock && rawMetaLock.playerId === myPlayerId ? rawMetaLock : null;
    localMyLock =
      metaLock &&
      (!savedLocal ||
        (metaLock.epoch ?? 0) > (savedLocal.epoch ?? 0) ||
        ((metaLock.epoch ?? 0) === (savedLocal.epoch ?? 0) &&
          metaLock.lockedAt >= savedLocal.lockedAt))
        ? metaLock
        : savedLocal;

    if (localMyLock && isLockRevoked(localMyLock, roomLockState)) {
      localMyLock = null;
      await clearMyLocalAndPlayerLock();
      if (playerRole !== "GM") {
        showTransientLockNotice(t().lockUnlockedNotice, false);
      }
    } else if (
      playerRole !== "GM" &&
      roomLockState.locks[myPlayerId] &&
      !localMyLock
    ) {
      localMyLock = roomLockState.locks[myPlayerId];
      saveLocalLock(OBR.room.id, localMyLock);
    }

    logEntries = loadLogEntries(OBR.room.id);
    renderLog();

    recomputeEffectiveLocks(false);
    updateRoleUi();

    OBR.broadcast.onMessage(CHANNEL_LOCK_SYNC, (event) => {
      const msg = event.data as LockSyncMessage | undefined;
      if (!msg || typeof msg !== "object" || !("type" in msg)) return;

      const sender = partyPlayers.find(
        (p) => p.connectionId === event.connectionId
      );

      if (msg.type === "LOCK") {
        if (!isValidLockEntry(msg.entry)) return;
        if (!sender || (sender.role !== "GM" && sender.id !== msg.entry.playerId)) return;

        if (playerRole === "GM") {
          void gmPersistIncomingLock(msg.entry, roomLockState).then(
            ({ nextState }) => {
              roomLockState = nextState;
              recomputeEffectiveLocks(false);
              renderTokenOptions();
              renderPlayersPanel();
            }
          );
        } else {
          const prev = roomLockState.locks[msg.entry.playerId];
          const prevEpoch = prev?.epoch ?? 0;
          const nextEpoch = msg.entry.epoch ?? 0;
          const isNewer =
            sender.role === "GM" ||
            !prev ||
            nextEpoch > prevEpoch ||
            (nextEpoch === prevEpoch && msg.entry.lockedAt >= prev.lockedAt);
          if (isNewer && !isLockRevoked(msg.entry, roomLockState)) {
            roomLockState = {
              locks: { ...roomLockState.locks, [msg.entry.playerId]: msg.entry },
              unlockedAt: { ...roomLockState.unlockedAt },
              unlockEpoch: { ...roomLockState.unlockEpoch },
            };
            if (msg.entry.playerId === myPlayerId) {
              localMyLock = msg.entry;
              saveLocalLock(OBR.room.id, msg.entry);
            }
          }
          recomputeEffectiveLocks(false);
          renderTokenOptions();
          renderListenerOptions();
        }
        return;
      }

      if (msg.type === "UNLOCK" || msg.type === "UNLOCK_ALL") {
        // Fail closed: only verified GM senders may unlock locks
        if (!sender || sender.role !== "GM") return;
        if (typeof msg.unlockedAt !== "number" || !Number.isFinite(msg.unlockedAt)) {
          return;
        }

        if (msg.type === "UNLOCK") {
          if (typeof msg.playerId !== "string" || !msg.playerId) return;
          const nextLocks = { ...roomLockState.locks };
          delete nextLocks[msg.playerId];
          const nextUnlockEpoch = { ...roomLockState.unlockEpoch };
          if (
            typeof msg.unlockEpoch === "number" &&
            Number.isFinite(msg.unlockEpoch)
          ) {
            nextUnlockEpoch[msg.playerId] = Math.max(
              nextUnlockEpoch[msg.playerId] ?? 0,
              msg.unlockEpoch
            );
          }
          roomLockState = {
            locks: nextLocks,
            unlockedAt: {
              ...roomLockState.unlockedAt,
              [msg.playerId]: Math.max(
                roomLockState.unlockedAt[msg.playerId] ?? 0,
                msg.unlockedAt
              ),
            },
            unlockEpoch: nextUnlockEpoch,
          };
        } else {
          const nextUnlockedAt = { ...roomLockState.unlockedAt };
          const nextUnlockEpoch = { ...roomLockState.unlockEpoch };
          const targetIds = new Set<string>([
            ...Object.keys(effectiveLocks),
            ...Object.keys(roomLockState.locks),
          ]);
          if (myPlayerId) targetIds.add(myPlayerId);
          if (msg.unlockEpoch && typeof msg.unlockEpoch === "object") {
            for (const [pid, ep] of Object.entries(msg.unlockEpoch)) {
              if (typeof ep === "number" && Number.isFinite(ep)) {
                targetIds.add(pid);
                nextUnlockEpoch[pid] = Math.max(nextUnlockEpoch[pid] ?? 0, ep);
              }
            }
          }
          for (const pid of targetIds) {
            nextUnlockedAt[pid] = Math.max(
              nextUnlockedAt[pid] ?? 0,
              msg.unlockedAt
            );
          }
          roomLockState = {
            locks: {},
            unlockedAt: nextUnlockedAt,
            unlockEpoch: nextUnlockEpoch,
          };
        }
        recomputeEffectiveLocks(true);
        renderTokenOptions();
        renderListenerOptions();
        renderPlayersPanel();
        if (currentTab === "macros") renderMacros();
      }
    });

    OBR.room.onMetadataChange((meta) => {
      roomLockState = readRoomLockState(meta);
      recomputeEffectiveLocks(true);
      renderTokenOptions();
      renderListenerOptions();
      renderPlayersPanel();
      if (currentTab === "macros") renderMacros();
    });

    OBR.party.onChange((updatedPlayers) => {
      partyPlayers = updatedPlayers;
      recomputeEffectiveLocks(false);
      renderTokenOptions();
      renderListenerOptions();
      renderPlayersPanel();
      if (currentTab === "macros") renderMacros();
    });

    OBR.broadcast.onMessage(CHANNEL_SAY, (event) => {
      if (!isValidSpeechPayload(event.data)) return;
      void renderReceivedSpeechBubble(
        event.data,
        listenerTokenId,
        t().bubblePrefix
      ).then((logged) => {
        if (logged) {
          addLogEntry(logged.tokenName, logged.heardText, logged.preset);
        }
        return refreshActiveBubbles();
      });
    });

    OBR.broadcast.onMessage(CHANNEL_TYPING, (event) => {
      if (isValidTypingPayload(event.data)) {
        void renderTypingIndicator(event.data);
      }
    });

    OBR.broadcast.onMessage(CHANNEL_DISMISS, (event) => {
      const data = event.data as { bubbleId?: unknown } | undefined;
      if (data && typeof data.bubbleId === "string" && data.bubbleId.length > 0) {
        void removeLocalBubble(data.bubbleId).then(() => refreshActiveBubbles());
      }
    });

    OBR.broadcast.onMessage(CHANNEL_CLEAR, () => {
      void clearAllLocalBubbles().then(() => refreshActiveBubbles());
    });

    const onSceneState = async (ready: boolean) => {
      sceneReady = ready;
      if (!ready) stopDialoguePlayback();
      sceneWarning.classList.toggle("hidden", ready);
      if (ready && playerRole !== "GM") {
        await removeBubblesForHiddenTokens(undefined, getResolvedLockedToken()?.id);
      }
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

    OBR.scene.items.onChange((items) => {
      void refreshTokens();
      if (playerRole !== "GM") {
        void removeBubblesForHiddenTokens(items, getResolvedLockedToken()?.id).then((removed) => {
          if (removed) return refreshActiveBubbles();
        });
      } else {
        void refreshActiveBubbles();
      }
    });

    OBR.scene.fog.onChange(() => {
      void refreshTokens();
      if (playerRole !== "GM") {
        void removeBubblesForHiddenTokens(undefined, getResolvedLockedToken()?.id).then((removed) => {
          if (removed) return refreshActiveBubbles();
        });
      } else {
        void refreshActiveBubbles();
      }
    });

    OBR.scene.local.onChange(() => {
      void refreshActiveBubbles();
    });

    OBR.player.onChange((player) => {
      const prevName = myPlayerName;
      myPlayerName = player.name;
      // Keep the bound player display name up to date without altering playerId / tokenId
      if (
        playerRole !== "GM" &&
        player.name &&
        player.name !== prevName &&
        localMyLock &&
        getMyActiveLock() &&
        localMyLock.playerId === myPlayerId
      ) {
        const updated: CharacterLockEntry = {
          ...localMyLock,
          playerName: player.name,
        };
        localMyLock = updated;
        saveLocalLock(OBR.room.id, updated);
        void claimCharacterLock(updated, roomLockState).then((res) => {
          roomLockState = res.nextState;
          recomputeEffectiveLocks(false);
        });
      }
      if (player.role !== playerRole) {
        playerRole = player.role;
        updateRoleUi();
        recomputeEffectiveLocks(false);
        void refreshTokens();
        renderPlayersPanel();
        if (playerRole !== "GM") {
          void removeBubblesForHiddenTokens(undefined, getResolvedLockedToken()?.id).then((removed) => {
            if (removed) return refreshActiveBubbles();
          });
        } else {
          void refreshActiveBubbles();
        }
      }
      syncFromSelection(player.selection);
    });
  });
}

void init();
