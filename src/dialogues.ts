import { BubbleStylePreset } from "./bubbles";

export interface DialogueLine {
  id: string;
  tokenId: string; // Empty string = auto-pick by speakerSlot
  speakerSlot?: number;
  text: string;
  style: BubbleStylePreset;
  delayMs: number;
}

export interface DialogueScript {
  id: string;
  name: string;
  lines: DialogueLine[];
}

const STORAGE_KEY = "owlbear-speech-bubbles:dialogues";
const MIGRATION_KEY = `${STORAGE_KEY}:v2`;

export function getStarterDialogues(): DialogueScript[] {
  return [
    {
      id: "starter-rumors-tavern",
      name: "Слухи: Пропавшие обозы",
      lines: [
        {
          id: "r1",
          tokenId: "",
          speakerSlot: 0,
          text: "Слыхал? Третий обоз из Вересковой долины так и не дошёл до ворот.",
          style: "whisper",
          delayMs: 3600,
        },
        {
          id: "r2",
          tokenId: "",
          speakerSlot: 1,
          text: "Опять разбойники на старом тракте? Стража вообще шевелится?",
          style: "speech",
          delayMs: 3600,
        },
        {
          id: "r3",
          tokenId: "",
          speakerSlot: 0,
          text: "Хуже… Телеги нашли целыми. И ни единой капли крови, только сапоги в ряд.",
          style: "whisper",
          delayMs: 4000,
        },
        {
          id: "r4",
          tokenId: "",
          speakerSlot: 1,
          text: "Помолчи ради богов… Выпьем и забудем, пока до нас не добрались.",
          style: "whisper",
          delayMs: 3600,
        },
      ],
    },
    {
      id: "starter-heart-to-heart",
      name: "Разговор по душам у костра",
      lines: [
        {
          id: "h1",
          tokenId: "",
          speakerSlot: 0,
          text: "Не спится? Руки до сих пор трясутся после той ямы…",
          style: "speech",
          delayMs: 3600,
        },
        {
          id: "h2",
          tokenId: "",
          speakerSlot: 1,
          text: "Привыкнешь. Или не проснёшься однажды — тут третьего не дано.",
          style: "speech",
          delayMs: 3800,
        },
        {
          id: "h3",
          tokenId: "",
          speakerSlot: 0,
          text: "Если завтра я не выйду из этих руин… передай кольцо сестре в Риверхельм.",
          style: "whisper",
          delayMs: 4200,
        },
        {
          id: "h4",
          tokenId: "",
          speakerSlot: 1,
          text: "Закрой рот и допивай похлёбку. Ты сам ей его принесёшь, понял?",
          style: "speech",
          delayMs: 3800,
        },
      ],
    },
    {
      id: "starter-rumors-crypt",
      name: "Слухи: Колокол под землёй",
      lines: [
        {
          id: "c1",
          tokenId: "",
          speakerSlot: 0,
          text: "Ты тоже это слышал вчера за полночь? Будто под старой мельницей звонили.",
          style: "whisper",
          delayMs: 3800,
        },
        {
          id: "c2",
          tokenId: "",
          speakerSlot: 1,
          text: "Староста велел заколотить погреба и не соваться к реке после заката.",
          style: "whisper",
          delayMs: 3800,
        },
        {
          id: "c3",
          tokenId: "",
          speakerSlot: 0,
          text: "Говорят, могильщик спустился туда за серебром — вернулся седой и немой.",
          style: "speech",
          delayMs: 4000,
        },
      ],
    },
    {
      id: "starter-interrogation",
      name: "Допрос пленного",
      lines: [
        {
          id: "i1",
          tokenId: "",
          speakerSlot: 0,
          text: "Последний раз спрашиваю по-хорошему: где ваш схрон и сколько вас в лесу?",
          style: "speech",
          delayMs: 3600,
        },
        {
          id: "i2",
          tokenId: "",
          speakerSlot: 1,
          text: "Тьфу… Режь, если смелый. Всё равно скоро сами сдохнете.",
          style: "speech",
          delayMs: 3500,
        },
        {
          id: "i3",
          tokenId: "",
          speakerSlot: 0,
          text: "Упрямый. Ну что ж, у нас до рассвета времени полно…",
          style: "whisper",
          delayMs: 3400,
        },
      ],
    },
    {
      id: "starter-alley-deal",
      name: "Сделка в подворотне",
      lines: [
        {
          id: "a1",
          tokenId: "",
          speakerSlot: 0,
          text: "Товар при тебе? Если за мной хвост из стражи — сделка отменяется.",
          style: "whisper",
          delayMs: 3600,
        },
        {
          id: "a2",
          tokenId: "",
          speakerSlot: 1,
          text: "Всё чисто. Но цена выросла вдвое — за эту печать уже ищут по всему порту.",
          style: "whisper",
          delayMs: 4000,
        },
        {
          id: "a3",
          tokenId: "",
          speakerSlot: 0,
          text: "Жадность тебя в реке утопит. Держи золото и исчезни.",
          style: "speech",
          delayMs: 3500,
        },
      ],
    },
    {
      id: "starter-bandit-raid",
      name: "Совет банды перед засадой",
      lines: [
        {
          id: "b1",
          tokenId: "",
          speakerSlot: 0,
          text: "Караван зайдёт в ущелье через минуту. Бьём по коням первыми.",
          style: "whisper",
          delayMs: 3500,
        },
        {
          id: "b2",
          tokenId: "",
          speakerSlot: 1,
          text: "А если в охране маг или наёмники в латах?",
          style: "whisper",
          delayMs: 3200,
        },
        {
          id: "b3",
          tokenId: "",
          speakerSlot: 2,
          text: "Сначала зальём стрелами. Живых в плен не тащим — только груз!",
          style: "shout",
          delayMs: 3600,
        },
      ],
    },
    {
      id: "starter-curfew-gate",
      name: "Проверка у ворот ночью",
      lines: [
        {
          id: "g1",
          tokenId: "",
          speakerSlot: 0,
          text: "Стой! Комендантский час. Куда тащите телегу в такую темень?",
          style: "shout",
          delayMs: 3500,
        },
        {
          id: "g2",
          tokenId: "",
          speakerSlot: 1,
          text: "Успокойся, начальник. Везём бочки с уксусом для лазарета, вот печать.",
          style: "speech",
          delayMs: 3800,
        },
        {
          id: "g3",
          tokenId: "",
          speakerSlot: 0,
          text: "Вонь какая-то тухлая… Открой брезент, живо!",
          style: "shout",
          delayMs: 3400,
        },
      ],
    },
  ];
}

const VALID_STYLES = new Set<string>(["speech", "whisper", "shout", "thought"]);

function isValidDialogueLine(value: unknown): value is DialogueLine {
  if (!value || typeof value !== "object") return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.id === "string" &&
    v.id.length > 0 &&
    typeof v.tokenId === "string" &&
    (v.speakerSlot === undefined ||
      (typeof v.speakerSlot === "number" && Number.isFinite(v.speakerSlot))) &&
    typeof v.text === "string" &&
    typeof v.style === "string" &&
    VALID_STYLES.has(v.style) &&
    typeof v.delayMs === "number" &&
    Number.isFinite(v.delayMs) &&
    v.delayMs > 0
  );
}

function sanitizeDialogueScript(value: unknown): DialogueScript | null {
  if (!value || typeof value !== "object") return null;
  const v = value as Record<string, unknown>;
  if (
    typeof v.id !== "string" ||
    v.id.length === 0 ||
    typeof v.name !== "string" ||
    !Array.isArray(v.lines)
  ) {
    return null;
  }
  return {
    id: v.id,
    name: v.name,
    lines: v.lines.filter(isValidDialogueLine),
  };
}

export function loadDialogues(): DialogueScript[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed: unknown = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        const validScripts = parsed
          .map(sanitizeDialogueScript)
          .filter((s): s is DialogueScript => s !== null);
        if (!localStorage.getItem(MIGRATION_KEY)) {
          localStorage.setItem(MIGRATION_KEY, "1");
          // Keep user's custom scripts (non-old-starters), deduplicated by id
          const starters = getStarterDialogues();
          const seenIds = new Set<string>(starters.map((s) => s.id));
          const custom: DialogueScript[] = [];
          for (const s of validScripts) {
            if (
              s.id === "starter-guard-bandit" ||
              s.id === "starter-goblins-argue" ||
              seenIds.has(s.id)
            ) {
              continue;
            }
            seenIds.add(s.id);
            custom.push(s);
          }
          const merged = [...starters, ...custom];
          localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
          return merged;
        }
        return validScripts;
      }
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
