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
  inFogTag: string;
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
    players: string;
  };
  lockCharBtn: string;
  lockedBadge: string;
  lockConfirmText: (name: string) => string;
  lockConfirmBtn: string;
  lockCancelBtn: string;
  lockHintLocked: string;
  lockMissingOnScene: (name: string) => string;
  lockTakenBy: (name: string) => string;
  lockTakenError: (name: string) => string;
  lockPersistError: string;
  lockUnlockedNotice: string;
  formSwapBtn: string;
  formSwapTitle: string;
  formManageBtn: string;
  formsPanelTitle: string;
  formsSyncMap: string;
  formsPickPlaceholder: string;
  formsPickEmptyOwn: string;
  formsAddFromToken: string;
  formsNamePlaceholder: string;
  formsUrlPlaceholder: string;
  formsAddUrlBtn: string;
  formsEmptyHint: string;
  formsSwitchedToast: (name: string) => string;
  formsLocalOnlyNotice: string;
  formsInvalidUrl: string;
  formsBaseTag: string;
  formsActiveTag: string;
  playersHeader: string;
  playersHint: string;
  playersEmpty: string;
  playersUnlockAll: string;
  playersUnlockBtn: string;
  playersAssignBtn: string;
  playersPickToken: string;
  playersNotLocked: string;
  playersOffline: string;
  playersUnknownPlayer: string;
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
  inFogTag: "в тумане",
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
    players: "Игроки",
  },
  lockCharBtn: "Закрепить",
  lockedBadge: "Закреплён",
  lockConfirmText: (name) =>
    `Закрепить «${name}» за собой? Сменить персонажа можно только после разблокировки мастером.`,
  lockConfirmBtn: "Закрепить",
  lockCancelBtn: "Отмена",
  lockHintLocked: "Смену персонажа разрешает мастер",
  lockMissingOnScene: (name) =>
    `Закреплённый персонаж «${name}» не найден на этой сцене.`,
  lockTakenBy: (name) => `занят: ${name}`,
  lockTakenError: (name) =>
    `Этот персонаж уже закреплён за игроком ${name}.`,
  lockPersistError:
    "Не удалось сохранить закрепление персонажа. Попробуйте ещё раз.",
  lockUnlockedNotice:
    "Мастер разблокировал доступ — вы можете выбрать и закрепить нового персонажа.",
  formSwapBtn: "Форма",
  formSwapTitle: "Переключить форму персонажа в 1 клик",
  formManageBtn: "Формы",
  formsPanelTitle: "Формы / подмена токена",
  formsSyncMap: "Менять картинку и имя токена на карте",
  formsPickPlaceholder: "— выбрать токен с карты —",
  formsPickEmptyOwn: "— нет загруженных вами токенов —",
  formsAddFromToken: "+ Из токена",
  formsNamePlaceholder: "Название формы (напр. Волк)",
  formsUrlPlaceholder: "https://... (ссылка на картинку)",
  formsAddUrlBtn: "+ По ссылке",
  formsEmptyHint: "Добавьте вторую форму с карты или по ссылке — после этого кнопка «Форма» меняет облик в 1 клик.",
  formsSwitchedToast: (name) => `Активная форма: ${name}`,
  formsLocalOnlyNotice: "Нет прав менять токен на карте — подменены имя и аватар в облачках.",
  formsInvalidUrl: "Введите название и корректную http/https ссылку на картинку.",
  formsBaseTag: "осн.",
  formsActiveTag: "актив.",
  playersHeader: "Закреплённые персонажи",
  playersHint:
    "Игроки могут закрепить своего персонажа за собой. Разблокируйте доступ, чтобы дать игроку выбрать нового.",
  playersEmpty: "В комнате пока нет игроков и закреплённых персонажей.",
  playersUnlockAll: "Разблокировать всех",
  playersUnlockBtn: "Разблокировать",
  playersAssignBtn: "Назначить",
  playersPickToken: "— выбрать токен —",
  playersNotLocked: "Персонаж не закреплён",
  playersOffline: "не в сети",
  playersUnknownPlayer: "Игрок",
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
  dialoguePlayAll: "Запустить",
  dialogueNextLine: "След.",
  dialogueStop: "Стоп",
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
  inFogTag: "in fog",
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
    players: "Players",
  },
  lockCharBtn: "Lock",
  lockedBadge: "Locked",
  lockConfirmText: (name) =>
    `Lock "${name}" as your character? Only the GM can unlock it so you can pick a new one.`,
  lockConfirmBtn: "Confirm",
  lockCancelBtn: "Cancel",
  lockHintLocked: "Only the GM can unlock character selection",
  lockMissingOnScene: (name) =>
    `Your locked character "${name}" is not on this scene.`,
  lockTakenBy: (name) => `taken: ${name}`,
  lockTakenError: (name) =>
    `This character is already locked by ${name}.`,
  lockPersistError:
    "Could not save character lock. Please try again.",
  lockUnlockedNotice:
    "The GM unlocked your access — you can select and lock a new character.",
  formSwapBtn: "Form",
  formSwapTitle: "Switch character form in 1 click",
  formManageBtn: "Forms",
  formsPanelTitle: "Forms / Token Swap",
  formsSyncMap: "Update token image & name on the map",
  formsPickPlaceholder: "— pick a token from map —",
  formsPickEmptyOwn: "— no tokens uploaded by you —",
  formsAddFromToken: "+ From token",
  formsNamePlaceholder: "Form name (e.g. Wolf)",
  formsUrlPlaceholder: "https://... (image URL)",
  formsAddUrlBtn: "+ From URL",
  formsEmptyHint: "Add a second form from a map token or URL — then the Form button swaps it in 1 click.",
  formsSwitchedToast: (name) => `Active form: ${name}`,
  formsLocalOnlyNotice: "No map edit permission — swapped name & avatar in bubbles only.",
  formsInvalidUrl: "Enter a name and a valid http/https image URL.",
  formsBaseTag: "base",
  formsActiveTag: "active",
  playersHeader: "Locked characters",
  playersHint:
    "Players can lock their character for the session. Unlock access to let them pick a new one.",
  playersEmpty: "No players or locked characters in this room yet.",
  playersUnlockAll: "Unlock all",
  playersUnlockBtn: "Unlock",
  playersAssignBtn: "Assign",
  playersPickToken: "— pick token —",
  playersNotLocked: "No character locked",
  playersOffline: "offline",
  playersUnknownPlayer: "Player",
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
  dialoguePlayAll: "Play",
  dialogueNextLine: "Next",
  dialogueStop: "Stop",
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
