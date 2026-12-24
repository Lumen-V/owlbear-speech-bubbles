import "./style.css";
import OBR, { Image, isImage, Theme } from "@owlbear-rodeo/sdk";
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
  pruneExpiredLocalBubbles,
  removeBubblesForHiddenTokens,
  removeLocalBubble,
  renderReceivedSpeechBubble,
  renderTypingIndicator,
  SpeechBroadcastPayload,
  TypingBroadcastPayload,
} from "./bubbles";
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

type TabId = "chat" | "macros" | "dialogues" | "log";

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

const mainTabs = document.getElementById("main-tabs") as HTMLElement;
const tabChat = document.getElementById("tab-chat") as HTMLButtonElement;
const tabMacros = document.getElementById("tab-macros") as HTMLButtonElement;
const tabDialogues = document.getElementById("tab-dialogues") as HTMLButtonElement;
const tabLog = document.getElementById("tab-log") as HTMLButtonElement;
const panelChat = document.getElementById("panel-chat") as HTMLDivElement;
const panelMacros = document.getElementById("panel-macros") as HTMLDivElement;
const panelDialogues = document.getElementById("panel-dialogues") as HTMLDivElement;
const panelLog = document.getElementById("panel-log") as HTMLDivElement;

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

const LISTENER_STORAGE_KEY = `${EXTENSION_ID}:listenerTokenId`;

let currentLang: Lang = getInitialLang();
let currentTab: TabId = "chat";
let currentArchetype: ArchetypeId = "goblins";
let tokens: Image[] = [];
let selectedTokenId: string | null = null;
let listenerTokenId: string | null = loadSavedListenerToken();
let selectedStyle: BubbleStylePreset = "speech";
let selectedColor: BubbleColorTheme = "default";
let sceneReady = false;
let playerRole: "GM" | "PLAYER" = "PLAYER";
let currentSelection: string[] = [];
let logEntries: LogEntry[] = [];
let lastTypingSentAt = 0;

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

function setTab(tab: TabId): void {
  currentTab = tab;
  mainTabs.querySelectorAll(".tab-btn").forEach((b) => {
    b.classList.toggle("active", (b as HTMLElement).dataset.tab === tab);
  });
  panelChat.classList.toggle("hidden", tab !== "chat");
  panelMacros.classList.toggle("hidden", tab !== "macros");
  panelDialogues.classList.toggle("hidden", tab !== "dialogues");
  panelLog.classList.toggle("hidden", tab !== "log");
  if (tab === "macros") renderMacros();
  if (tab === "dialogues") renderDialogues();
  if (tab === "log") renderLog();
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

function addLogEntry(tokenName: string, text: string, preset: BubbleStylePreset): void {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, "0");
  const mm = String(now.getMinutes()).padStart(2, "0");
  logEntries.unshift({ time: `${hh}:${mm}`, tokenName, text, preset });
  if (logEntries.length > 30) logEntries.length = 30;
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
  updateSelectionHint();
  void refreshActiveBubbles();
}

function getDistanceConfigForStyle(style: BubbleStylePreset) {
  const range = DEFAULT_PRESET_RANGES[style];
  const clearCells = Math.max(0, Number(distanceClearInput.value) || range.clear);
  const maxCells = Math.max(clearCells + 1, Number(distanceMaxInput.value) || range.max);
  return {
    enabled: distanceEnabledCheckbox.checked,
    clearCells,
    maxCells,
  };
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

function formatTokenOptionLabel(token: Image): string {
  const tr = t();
  const baseName = getTokenDisplayName(token, tr.unnamedToken);
  if (playerRole === "GM" && !token.visible) {
    return `${baseName} (${tr.hiddenTag})`;
  }
  return baseName;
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
    option.textContent = formatTokenOptionLabel(token);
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
    opt.textContent = formatTokenOptionLabel(token);
    listenerSelect.appendChild(opt);
  }

  if (listenerTokenId && tokens.some((tk) => tk.id === listenerTokenId)) {
    listenerSelect.value = listenerTokenId;
  } else {
    listenerSelect.value = "";
  }
}

function renderMacros(): void {
  const tr = t();
  archetypeBar.innerHTML = "";

  for (const pack of ARCHETYPE_PACKS) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `arch-btn ${pack.id === currentArchetype ? "active" : ""}`;
    btn.innerHTML = `<span class="arch-icon-svg">${pack.svg}</span><span>${pack.name[currentLang]}</span>`;
    btn.addEventListener("click", () => {
      currentArchetype = pack.id;
      renderMacros();
    });
    archetypeBar.appendChild(btn);
  }

  // Custom macros tab button
  const customBtn = document.createElement("button");
  customBtn.type = "button";
  customBtn.className = `arch-btn ${currentArchetype === "custom" ? "active" : ""}`;
  customBtn.innerHTML = `<span class="arch-icon-svg">${CUSTOM_PACK_SVG}</span><span>${tr.customPackName}</span>`;
  customBtn.addEventListener("click", () => {
    currentArchetype = "custom";
    renderMacros();
  });
  archetypeBar.appendChild(customBtn);

  const isCustom = currentArchetype === "custom";
  customMacroForm.classList.toggle("hidden", !isCustom);

  const hasToken =
    sceneReady &&
    selectedTokenId !== null &&
    tokens.some((tk) => tk.id === selectedTokenId);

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
      const token = tokens.find((tk) => tk.id === selectedTokenId);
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
  if (!sceneReady || !line.text.trim()) return;
  let token = tokens.find((tk) => tk.id === line.tokenId);
  if (!token) {
    if (line.speakerSlot !== undefined && tokens.length > 0) {
      token = tokens[line.speakerSlot % tokens.length];
    } else {
      token = tokens.find((tk) => tk.id === selectedTokenId) ?? tokens[0];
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
      playDialogueFrom(startIdx + 1, true);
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
  if (!sceneReady) {
    tokens = [];
    renderTokenOptions();
    renderListenerOptions();
    renderMacros();
    renderDialogues();
    return;
  }

  const includeAll = includeAllCheckbox.checked;
  const allImages = await OBR.scene.items.getItems<Image>(isImage);

  const filtered = allImages.filter((item) => {
    if (playerRole !== "GM" && !item.visible) {
      return false;
    }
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
  if (currentTab === "macros") renderMacros();
  if (currentTab === "dialogues") renderDialogueLines();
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
    const hiddenSuffix =
      playerRole === "GM" && speakerToken && !speakerToken.visible
        ? ` (${t().hiddenTag})`
        : "";
    span.textContent = `${meta.tokenName}${hiddenSuffix}: ${meta.previewText}`;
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
    if (currentTab === "macros") renderMacros();
  }
  updateSelectionHint();
}

async function handleSend(): Promise<void> {
  const token = tokens.find((tk) => tk.id === selectedTokenId);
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
      if (playerRole !== "GM" && !token.visible) return;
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
    selectedTokenId = characterSelect.value || null;
    updateAvatar();
    updateSendState();
    if (currentTab === "macros") renderMacros();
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

  messageInput.addEventListener("input", () => {
    updateSendState();
    const token = tokens.find((tk) => tk.id === selectedTokenId);
    if (!sceneReady || !token) return;
    const now = Date.now();
    const hasText = messageInput.value.trim().length > 0;
    if (hasText && now - lastTypingSentAt > 1200) {
      lastTypingSentAt = now;
      void broadcastTyping(token.id, getTokenDisplayName(token, t().unnamedToken), true);
    } else if (!hasText) {
      void broadcastTyping(token.id, getTokenDisplayName(token, t().unnamedToken), false);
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
    const opt = dialogueSelect.querySelector(`option[value="${active.id}"]`);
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

    playerRole = await OBR.player.getRole();
    if (playerRole === "GM") {
      listenerRow.classList.add("hidden");
    }

    OBR.broadcast.onMessage(CHANNEL_SAY, (event) => {
      const payload = event.data as SpeechBroadcastPayload;
      void renderReceivedSpeechBubble(
        payload,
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
      const payload = event.data as TypingBroadcastPayload;
      if (payload?.tokenId) {
        void renderTypingIndicator(payload);
      }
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
      if (ready && playerRole !== "GM") {
        await removeBubblesForHiddenTokens();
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
        void removeBubblesForHiddenTokens(items).then((removed) => {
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
      if (player.role !== playerRole) {
        playerRole = player.role;
        listenerRow.classList.toggle(
          "hidden",
          playerRole === "GM" || !distanceEnabledCheckbox.checked
        );
        void refreshTokens();
        if (playerRole !== "GM") {
          void removeBubblesForHiddenTokens().then((removed) => {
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
