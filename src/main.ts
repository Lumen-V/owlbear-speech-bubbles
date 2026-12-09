import "./style.css";
import OBR, { Image, isImage, Theme } from "@owlbear-rodeo/sdk";
import {
  BubbleStylePreset,
  clearAllBubbles,
  EXTENSION_ID,
  getBubbleMetadata,
  getTokenDisplayName,
  pruneAndRescheduleBubbles,
  removeBubble,
  spawnSpeechBubble,
} from "./bubbles";

const sceneWarning = document.getElementById("scene-warning") as HTMLDivElement;
const includeAllCheckbox = document.getElementById("include-all-tokens") as HTMLInputElement;
const avatarWrap = document.getElementById("avatar-wrap") as HTMLDivElement;
const characterSelect = document.getElementById("character-select") as HTMLSelectElement;
const selectionHint = document.getElementById("selection-hint") as HTMLSpanElement;
const messageInput = document.getElementById("message-input") as HTMLTextAreaElement;
const stylePills = document.getElementById("style-pills") as HTMLDivElement;
const durationSelect = document.getElementById("duration-select") as HTMLSelectElement;
const showNameCheckbox = document.getElementById("show-name") as HTMLInputElement;
const sendBtn = document.getElementById("send-btn") as HTMLButtonElement;
const activeList = document.getElementById("active-list") as HTMLUListElement;
const clearAllBtn = document.getElementById("clear-all-btn") as HTMLButtonElement;

let tokens: Image[] = [];
let selectedTokenId: string | null = null;
let selectedStyle: BubbleStylePreset = "speech";
let sceneReady = false;

function applyTheme(theme: Theme): void {
  document.body.classList.toggle("light", theme.mode === "LIGHT");
  document.documentElement.style.setProperty("--primary", theme.primary.main);
}

function updateSendState(): void {
  const hasToken = selectedTokenId !== null && tokens.some((t) => t.id === selectedTokenId);
  const hasText = messageInput.value.trim().length > 0;
  sendBtn.disabled = !sceneReady || !hasToken || !hasText;
}

function updateAvatar(): void {
  const token = tokens.find((t) => t.id === selectedTokenId);
  avatarWrap.innerHTML = "";
  if (!token) {
    avatarWrap.textContent = "?";
    return;
  }

  const img = document.createElement("img");
  img.src = token.image.url;
  img.alt = getTokenDisplayName(token);
  avatarWrap.appendChild(img);
}

function renderTokenOptions(): void {
  const previousId = selectedTokenId;
  characterSelect.innerHTML = "";

  if (tokens.length === 0) {
    const option = document.createElement("option");
    option.value = "";
    option.textContent = sceneReady
      ? "На сцене нет токенов персонажей"
      : "Сцена не открыта";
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
    option.textContent = getTokenDisplayName(token);
    characterSelect.appendChild(option);
  }

  if (previousId && tokens.some((t) => t.id === previousId)) {
    selectedTokenId = previousId;
  } else {
    selectedTokenId = tokens[0].id;
  }
  characterSelect.value = selectedTokenId;
  updateAvatar();
  updateSendState();
}

async function refreshTokens(): Promise<void> {
  if (!sceneReady) {
    tokens = [];
    renderTokenOptions();
    return;
  }

  const includeAll = includeAllCheckbox.checked;
  const allImages = await OBR.scene.items.getItems<Image>(isImage);

  const filtered = allImages.filter((item) => {
    if (includeAll) {
      return item.layer === "CHARACTER" || item.layer === "MOUNT" || item.layer === "PROP";
    }
    return item.layer === "CHARACTER" || item.layer === "MOUNT";
  });

  filtered.sort((a, b) =>
    getTokenDisplayName(a).localeCompare(getTokenDisplayName(b), "ru")
  );
  tokens = filtered;
  renderTokenOptions();
}

async function refreshActiveBubbles(): Promise<void> {
  if (!sceneReady) {
    activeList.innerHTML = "";
    clearAllBtn.classList.add("hidden");
    return;
  }

  const active = await pruneAndRescheduleBubbles();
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
    closeBtn.title = "Убрать облачко";
    closeBtn.addEventListener("click", () => {
      void removeBubble(bubble.id);
    });

    li.append(span, closeBtn);
    activeList.appendChild(li);
  }
}

async function syncFromSelection(selection?: string[]): Promise<void> {
  if (!selection || selection.length === 0) {
    selectionHint.textContent = "Можно также кликнуть токен на карте";
    return;
  }
  const matched = tokens.find((t) => selection.includes(t.id));
  if (matched) {
    selectedTokenId = matched.id;
    characterSelect.value = matched.id;
    selectionHint.textContent = `Выбран на карте: ${getTokenDisplayName(matched)}`;
    updateAvatar();
    updateSendState();
  }
}

async function handleSend(): Promise<void> {
  const token = tokens.find((t) => t.id === selectedTokenId);
  const text = messageInput.value.trim();
  if (!sceneReady || !token || !text) return;

  const durationMs = Number(durationSelect.value) || 6000;
  sendBtn.disabled = true;

  try {
    await spawnSpeechBubble({
      token,
      text,
      preset: selectedStyle,
      durationMs,
      showName: showNameCheckbox.checked,
    });
    messageInput.value = "";
    messageInput.focus();
    await refreshActiveBubbles();
  } finally {
    updateSendState();
  }
}

function setupDomEvents(): void {
  includeAllCheckbox.addEventListener("change", () => {
    void refreshTokens();
  });

  characterSelect.addEventListener("change", () => {
    selectedTokenId = characterSelect.value || null;
    updateAvatar();
    updateSendState();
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
    stylePills.querySelectorAll(".pill").forEach((el) => el.classList.remove("active"));
    btn.classList.add("active");
  });

  sendBtn.addEventListener("click", () => {
    void handleSend();
  });

  clearAllBtn.addEventListener("click", () => {
    void clearAllBubbles().then(refreshActiveBubbles);
  });
}

async function init(): Promise<void> {
  setupDomEvents();

  OBR.onReady(async () => {
    applyTheme(await OBR.theme.getTheme());
    OBR.theme.onChange(applyTheme);

    await OBR.contextMenu.create({
      id: `${EXTENSION_ID}/speak`,
      icons: [
        {
          icon: new URL("icon.svg", window.location.href).href,
          label: "Сказать от имени…",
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
        if (tokens.some((t) => t.id === token.id)) {
          characterSelect.value = token.id;
          updateAvatar();
          updateSendState();
        }
        void OBR.action.open();
      },
    });

    const onSceneState = async (ready: boolean) => {
      sceneReady = ready;
      sceneWarning.classList.toggle("hidden", ready);
      await refreshTokens();
      await refreshActiveBubbles();
      if (ready) {
        await syncFromSelection(await OBR.player.getSelection());
      }
      updateSendState();
    };

    await onSceneState(await OBR.scene.isReady());
    OBR.scene.onReadyChange((ready) => {
      void onSceneState(ready);
    });

    OBR.scene.items.onChange(() => {
      void refreshTokens();
      void refreshActiveBubbles();
    });

    OBR.player.onChange((player) => {
      void syncFromSelection(player.selection);
    });
  });
}

void init();
