import { BubbleStylePreset } from "./bubbles";

export interface DialogueLine {
  id: string;
  tokenId: string; // Empty string = fallback to currently selected token
  text: string;
  style: BubbleStylePreset;
  delayMs: number; // Pause before the next line plays
}

export interface DialogueScript {
  id: string;
  name: string;
  lines: DialogueLine[];
}

const STORAGE_KEY = "owlbear-speech-bubbles:dialogues";

export function getStarterDialogues(): DialogueScript[] {
  return [
    {
      id: "starter-guard-bandit",
      name: "Спор стражи и бандита",
      lines: [
        {
          id: "l1",
          tokenId: "",
          text: "Стой! Кто идёт? Покажи пропуск!",
          style: "shout",
          delayMs: 3200,
        },
        {
          id: "l2",
          tokenId: "",
          text: "Тихо, служивый… может, договоримся?",
          style: "whisper",
          delayMs: 3500,
        },
        {
          id: "l3",
          tokenId: "",
          text: "Тревога! Задержать нарушителя!",
          style: "shout",
          delayMs: 3500,
        },
      ],
    },
    {
      id: "starter-goblins-argue",
      name: "Гоблины спорят",
      lines: [
        {
          id: "g1",
          tokenId: "",
          text: "Это моя блестяшка! Я первый нашёл!",
          style: "shout",
          delayMs: 3000,
        },
        {
          id: "g2",
          tokenId: "",
          text: "Хи-хи, тсс… смотри, туда кто-то идёт!",
          style: "whisper",
          delayMs: 3200,
        },
      ],
    },
  ];
}

export function loadDialogues(): DialogueScript[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // ignore
  }
  return getStarterDialogues();
}

export function saveDialogues(scripts: DialogueScript[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(scripts));
  } catch {
    // ignore
  }
}
