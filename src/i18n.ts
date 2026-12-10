export type Lang = "ru" | "en";

const STORAGE_KEY = "owlbear-speech-bubbles:lang";

export interface Translations {
  appTitle: string;
  allTokens: string;
  allTokensTitle: string;
  sceneWarning: string;
  selectionHintDefault: string;
  selectionHintPicked: (name: string) => string;
  noTokens: string;
  noScene: string;
  unnamedToken: string;
  messagePlaceholder: string;
  styles: {
    speech: string;
    whisper: string;
    shout: string;
    thought: string;
  };
  durationLabel: string;
  secondsShort: string;
  showName: string;
  distanceToggle: string;
  distanceClear: string;
  distanceMax: string;
  cellsUnit: string;
  listenerLabel: string;
  listenerAuto: string;
  sendBtn: string;
  activeHeader: string;
  clearAll: string;
  removeBubbleTitle: string;
  contextMenuSpeak: string;
  bubblePrefix: string;
}

const RU: Translations = {
  appTitle: "Речь персонажа",
  allTokens: "Все токены",
  allTokensTitle: "Показывать также реквизит и транспорт",
  sceneWarning: "Откройте сцену в Owlbear Rodeo, чтобы отправлять реплики.",
  selectionHintDefault: "Можно также кликнуть токен на карте",
  selectionHintPicked: (name) => `Выбран на карте: ${name}`,
  noTokens: "На сцене нет токенов персонажей",
  noScene: "Сцена не открыта",
  unnamedToken: "Безымянный токен",
  messagePlaceholder: "Что говорит персонаж? (Enter — отправить, Shift+Enter — перенос)",
  styles: {
    speech: "Речь",
    whisper: "Шёпот",
    shout: "Крик",
    thought: "Мысли",
  },
  durationLabel: "Время:",
  secondsShort: "сек",
  showName: "Имя в тексте",
  distanceToggle: "Слышимость по клеткам",
  distanceClear: "Чётко до",
  distanceMax: "Макс.",
  cellsUnit: "кл.",
  listenerLabel: "Слушатель:",
  listenerAuto: "Авто (мои токены)",
  sendBtn: "Сказать",
  activeHeader: "Активные облачка",
  clearAll: "Убрать все",
  removeBubbleTitle: "Убрать облачко",
  contextMenuSpeak: "Сказать от имени…",
  bubblePrefix: "Речь",
};

const EN: Translations = {
  appTitle: "Character Speech",
  allTokens: "All tokens",
  allTokensTitle: "Include props and mounts",
  sceneWarning: "Open a scene in Owlbear Rodeo to send speech bubbles.",
  selectionHintDefault: "Or click a token directly on the map",
  selectionHintPicked: (name) => `Selected on map: ${name}`,
  noTokens: "No character tokens on this scene",
  noScene: "No active scene",
  unnamedToken: "Unnamed token",
  messagePlaceholder: "What does the character say? (Enter to send, Shift+Enter for newline)",
  styles: {
    speech: "Speech",
    whisper: "Whisper",
    shout: "Shout",
    thought: "Thought",
  },
  durationLabel: "Duration:",
  secondsShort: "s",
  showName: "Show name",
  distanceToggle: "Distance hearing",
  distanceClear: "Clear",
  distanceMax: "Max",
  cellsUnit: "cells",
  listenerLabel: "Listener:",
  listenerAuto: "Auto (my tokens)",
  sendBtn: "Say",
  activeHeader: "Active bubbles",
  clearAll: "Clear all",
  removeBubbleTitle: "Dismiss bubble",
  contextMenuSpeak: "Speak as…",
  bubblePrefix: "Speech",
};

export const TRANSLATIONS: Record<Lang, Translations> = { ru: RU, en: EN };

export function getInitialLang(): Lang {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === "ru" || saved === "en") return saved;
  } catch {
    // ignore storage errors
  }
  return navigator.language.toLowerCase().startsWith("ru") ? "ru" : "en";
}

export function saveLang(lang: Lang): void {
  try {
    localStorage.setItem(STORAGE_KEY, lang);
  } catch {
    // ignore storage errors
  }
}
