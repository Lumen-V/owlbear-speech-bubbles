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
  hiddenTag: string;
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
  tabs: {
    chat: string;
    macros: string;
    dialogues: string;
    log: string;
  };
  logEmpty: string;
  logClear: string;
  bubbleColorLabel: string;
  macrosHint: string;
  customPackName: string;
  macroLabelPlaceholder: string;
  macroTextPlaceholder: string;
  macroAddBtn: string;
  macroEmptyCustom: string;
  dialogueNewBtn: string;
  dialogueNamePlaceholder: string;
  dialogueAddLine: string;
  dialogueLinePlaceholder: string;
  dialoguePlayAll: string;
  dialogueNextLine: string;
  dialogueStop: string;
  dialogueNoScripts: string;
  dialogueProgress: (current: number, total: number) => string;
  dialogueNeedToken: string;
  dialoguePickToken: string;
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
  hiddenTag: "скрыт",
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
  tabs: {
    chat: "Чат",
    macros: "Макросы",
    dialogues: "Диалоги",
    log: "Лог",
  },
  logEmpty: "История реплик пока пуста.",
  logClear: "Очистить лог",
  bubbleColorLabel: "Цвет:",
  macrosHint: "Нажмите на фразу — выбранный персонаж сразу произнесёт её:",
  customPackName: "Свои",
  macroLabelPlaceholder: "Название (напр. Пароль)",
  macroTextPlaceholder: "Текст макроса…",
  macroAddBtn: "+ Добавить",
  macroEmptyCustom: "Пока нет своих макросов — добавьте первый выше.",
  dialogueNewBtn: "+ Новый диалог",
  dialogueNamePlaceholder: "Название сцены (напр. Засада)",
  dialogueAddLine: "+ Реплика",
  dialogueLinePlaceholder: "Текст реплики…",
  dialoguePlayAll: "▶ Запустить",
  dialogueNextLine: "⏭ След.",
  dialogueStop: "■ Стоп",
  dialogueNoScripts: "Нет сценариев — создайте новый!",
  dialogueProgress: (c, tot) => `Реплика ${c} / ${tot}`,
  dialogueNeedToken: "Привяжите токен",
  dialoguePickToken: "— текущий токен —",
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
  hiddenTag: "hidden",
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
  tabs: {
    chat: "Chat",
    macros: "Macros",
    dialogues: "Dialogues",
    log: "Log",
  },
  logEmpty: "Dialogue log is empty.",
  logClear: "Clear log",
  bubbleColorLabel: "Color:",
  macrosHint: "Click any phrase — the selected character speaks it immediately:",
  customPackName: "Custom",
  macroLabelPlaceholder: "Label (e.g. Password)",
  macroTextPlaceholder: "Macro phrase…",
  macroAddBtn: "+ Add",
  macroEmptyCustom: "No custom macros yet — create one above.",
  dialogueNewBtn: "+ New Dialogue",
  dialogueNamePlaceholder: "Scene name (e.g. Ambush)",
  dialogueAddLine: "+ Line",
  dialogueLinePlaceholder: "Line text…",
  dialoguePlayAll: "▶ Play",
  dialogueNextLine: "⏭ Next",
  dialogueStop: "■ Stop",
  dialogueNoScripts: "No scripts yet — create one!",
  dialogueProgress: (c, tot) => `Line ${c} / ${tot}`,
  dialogueNeedToken: "Link a token",
  dialoguePickToken: "— current token —",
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
