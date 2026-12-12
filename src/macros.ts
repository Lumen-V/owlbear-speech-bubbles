import { BubbleStylePreset } from "./bubbles";
import { Lang } from "./i18n";

export type ArchetypeId = "goblins" | "bandits" | "guards" | "heroes" | "villains";

export interface MacroPhrase {
  id: string;
  label: Record<Lang, string>;
  text: Record<Lang, string>;
  style: BubbleStylePreset;
}

export interface ArchetypePack {
  id: ArchetypeId;
  icon: string;
  name: Record<Lang, string>;
  phrases: MacroPhrase[];
}

/**
 * Five character archetypes with concise, context-free phrases usable
 * in any setting, room, or encounter.
 */
export const ARCHETYPE_PACKS: ArchetypePack[] = [
  {
    id: "goblins",
    icon: "👺",
    name: { ru: "Гоблины", en: "Goblins" },
    phrases: [
      {
        id: "gob-spot",
        label: { ru: "Заметил", en: "Spot" },
        text: {
          ru: "Кто-то близко. Тихо…",
          en: "Someone's close. Quiet…",
        },
        style: "whisper",
      },
      {
        id: "gob-threat",
        label: { ru: "Угроза", en: "Threat" },
        text: {
          ru: "Ещё шаг — и пожалеешь!",
          en: "One more step and you'll regret it!",
        },
        style: "shout",
      },
      {
        id: "gob-attack",
        label: { ru: "Атака", en: "Attack" },
        text: {
          ru: "Бейте их! Не дайте уйти!",
          en: "Get them! Don't let them escape!",
        },
        style: "shout",
      },
      {
        id: "gob-hurt",
        label: { ru: "Отход", en: "Retreat" },
        text: {
          ru: "Отступаем! Назад, быстро!",
          en: "Fall back! Move, fast!",
        },
        style: "shout",
      },
      {
        id: "gob-gloat",
        label: { ru: "Насмешка", en: "Mock" },
        text: {
          ru: "Это всё, на что ты способен?",
          en: "Is that all you've got?",
        },
        style: "speech",
      },
      {
        id: "gob-whisper",
        label: { ru: "Засада", en: "Ambush" },
        text: {
          ru: "Жди… пусть подойдут ближе.",
          en: "Wait… let them get closer.",
        },
        style: "whisper",
      },
      {
        id: "gob-deal",
        label: { ru: "Сделка", en: "Deal" },
        text: {
          ru: "Плати — и проваливай отсюда.",
          en: "Pay up and get out.",
        },
        style: "speech",
      },
    ],
  },
  {
    id: "bandits",
    icon: "🗡️",
    name: { ru: "Бандиты", en: "Bandits" },
    phrases: [
      {
        id: "ban-spot",
        label: { ru: "Заметил", en: "Spot" },
        text: {
          ru: "Цель на подходе. Не высовывайтесь.",
          en: "Target incoming. Stay out of sight.",
        },
        style: "whisper",
      },
      {
        id: "ban-threat",
        label: { ru: "Угроза", en: "Threat" },
        text: {
          ru: "Дёрнешься к оружию — упадёшь на месте.",
          en: "Reach for that weapon and you drop right here.",
        },
        style: "shout",
      },
      {
        id: "ban-attack",
        label: { ru: "Атака", en: "Attack" },
        text: {
          ru: "Вали всех! Не оставлять свидетелей!",
          en: "Drop them all! Leave no witnesses!",
        },
        style: "shout",
      },
      {
        id: "ban-hurt",
        label: { ru: "Отход", en: "Retreat" },
        text: {
          ru: "Уходим! Расходитесь по сторонам!",
          en: "Pull back! Scatter!",
        },
        style: "shout",
      },
      {
        id: "ban-gloat",
        label: { ru: "Насмешка", en: "Mock" },
        text: {
          ru: "Не стоило вам сюда приходить.",
          en: "You shouldn't have come here.",
        },
        style: "speech",
      },
      {
        id: "ban-whisper",
        label: { ru: "Засада", en: "Ambush" },
        text: {
          ru: "Зайди с фланга. Бьём по сигналу.",
          en: "Take the flank. Strike on my mark.",
        },
        style: "whisper",
      },
      {
        id: "ban-deal",
        label: { ru: "Сделка", en: "Deal" },
        text: {
          ru: "Отдайте ценное — и уходите живыми.",
          en: "Hand over the valuables and walk away alive.",
        },
        style: "speech",
      },
    ],
  },
  {
    id: "guards",
    icon: "🛡️",
    name: { ru: "Стражники", en: "Guards" },
    phrases: [
      {
        id: "grd-spot",
        label: { ru: "Оклик", en: "Halt" },
        text: {
          ru: "Стой. Назови себя и цель прибытия.",
          en: "Halt. State your name and business.",
        },
        style: "shout",
      },
      {
        id: "grd-threat",
        label: { ru: "Приказ", en: "Order" },
        text: {
          ru: "Убрать оружие. Отойти на два шага назад.",
          en: "Sheathe your weapons. Step back two paces.",
        },
        style: "shout",
      },
      {
        id: "grd-attack",
        label: { ru: "Задерж.", en: "Detain" },
        text: {
          ru: "Окружить! Задержать нарушителей!",
          en: "Surround them! Detain the violators!",
        },
        style: "shout",
      },
      {
        id: "grd-hurt",
        label: { ru: "Тревога", en: "Alarm" },
        text: {
          ru: "Тревога! Требуется подкрепление на позицию!",
          en: "Alarm! Reinforcements required at this post!",
        },
        style: "shout",
      },
      {
        id: "grd-gloat",
        label: { ru: "Проверка", en: "Inspect" },
        text: {
          ru: "Предъявите пропуск или документы к осмотру.",
          en: "Present your pass or papers for inspection.",
        },
        style: "speech",
      },
      {
        id: "grd-whisper",
        label: { ru: "Доклад", en: "Report" },
        text: {
          ru: "Замечены посторонние. Веду наблюдение.",
          en: "Unidentified individuals spotted. Keeping watch.",
        },
        style: "whisper",
      },
      {
        id: "grd-deal",
        label: { ru: "Запрет", en: "Restrict" },
        text: {
          ru: "Доступ сюда закрыт. Немедленно покиньте территорию.",
          en: "Access is restricted. Leave this area immediately.",
        },
        style: "speech",
      },
    ],
  },
  {
    id: "heroes",
    icon: "⚔️",
    name: { ru: "Герои", en: "Heroes" },
    phrases: [
      {
        id: "hro-spot",
        label: { ru: "Внимание", en: "Alert" },
        text: {
          ru: "Тихо. Впереди кто-то есть.",
          en: "Quiet. Someone's ahead.",
        },
        style: "whisper",
      },
      {
        id: "hro-threat",
        label: { ru: "Предупр.", en: "Warn" },
        text: {
          ru: "Опусти оружие. Нам не нужен этот бой.",
          en: "Lower your weapon. We don't need this fight.",
        },
        style: "speech",
      },
      {
        id: "hro-attack",
        label: { ru: "Натиск", en: "Charge" },
        text: {
          ru: "Вперёд! Держать строй!",
          en: "Forward! Hold the line!",
        },
        style: "shout",
      },
      {
        id: "hro-hurt",
        label: { ru: "Ранен", en: "Support" },
        text: {
          ru: "Нужна помощь! Прикройте меня!",
          en: "Need support! Cover me!",
        },
        style: "shout",
      },
      {
        id: "hro-gloat",
        label: { ru: "Итог", en: "Done" },
        text: {
          ru: "С этим покончено. Двигаемся дальше.",
          en: "That's done. Keep moving.",
        },
        style: "speech",
      },
      {
        id: "hro-whisper",
        label: { ru: "Тактика", en: "Tactic" },
        text: {
          ru: "Без шума. Действуем по моей команде.",
          en: "Stay quiet. Move on my command.",
        },
        style: "whisper",
      },
      {
        id: "hro-deal",
        label: { ru: "Вопрос", en: "Parley" },
        text: {
          ru: "Говори чётко. Что здесь происходит?",
          en: "Speak plainly. What is going on here?",
        },
        style: "speech",
      },
    ],
  },
  {
    id: "villains",
    icon: "👑",
    name: { ru: "Злодеи", en: "Villains" },
    phrases: [
      {
        id: "vil-spot",
        label: { ru: "Встреча", en: "Greet" },
        text: {
          ru: "Наконец-то вы здесь. Я вас ждал.",
          en: "At last you're here. I've been waiting.",
        },
        style: "speech",
      },
      {
        id: "vil-threat",
        label: { ru: "Угроза", en: "Threat" },
        text: {
          ru: "Отсюда вы уже не выйдете.",
          en: "You are not leaving this place.",
        },
        style: "speech",
      },
      {
        id: "vil-attack",
        label: { ru: "Приказ", en: "Command" },
        text: {
          ru: "Уничтожить их. Никого не выпускать.",
          en: "Destroy them. Let none escape.",
        },
        style: "shout",
      },
      {
        id: "vil-hurt",
        label: { ru: "Ярость", en: "Fury" },
        text: {
          ru: "Вы заплатите за эту дерзость!",
          en: "You will pay for that insolence!",
        },
        style: "shout",
      },
      {
        id: "vil-gloat",
        label: { ru: "Презр.", en: "Scorn" },
        text: {
          ru: "Ваши усилия абсолютно бессмысленны.",
          en: "Your efforts are completely futile.",
        },
        style: "speech",
      },
      {
        id: "vil-whisper",
        label: { ru: "Сомнение", en: "Doubt" },
        text: {
          ru: "Вы уверены, что все среди вас верны?",
          en: "Are you certain everyone beside you is loyal?",
        },
        style: "whisper",
      },
      {
        id: "vil-deal",
        label: { ru: "Сделка", en: "Bargain" },
        text: {
          ru: "Подчинитесь — и получите шанс выжить.",
          en: "Submit, and you may yet survive.",
        },
        style: "speech",
      },
    ],
  },
];
