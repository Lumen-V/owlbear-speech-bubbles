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
 * Five character archetypes sharing a similar pool of tactical/RP situations
 * (spot, threat, attack, hurt/flee, gloat, whisper, deal) with distinct voices.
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
        text: { ru: "Хи-хи! Мясо само пришло!", en: "Hehe! Meat walked right in!" },
        style: "speech",
      },
      {
        id: "gob-threat",
        label: { ru: "Угроза", en: "Threat" },
        text: { ru: "Отдавай блестяшки, а то тыкну!", en: "Hand over the shinies or get poked!" },
        style: "shout",
      },
      {
        id: "gob-attack",
        label: { ru: "Атака", en: "Attack" },
        text: { ru: "Рви-кусай! Валим длинноногих!", en: "Stab 'em! Get the tall-legs!" },
        style: "shout",
      },
      {
        id: "gob-hurt",
        label: { ru: "Больно", en: "Hurt" },
        text: { ru: "Ай-ай! Ноги уноси, босс злой!", en: "Ow-ow! Run away, boss gonna be mad!" },
        style: "shout",
      },
      {
        id: "gob-gloat",
        label: { ru: "Насмешка", en: "Gloat" },
        text: { ru: "Слабенький! Моя крыса бьёт сильнее!", en: "Weak! My pet rat hits harder!" },
        style: "speech",
      },
      {
        id: "gob-whisper",
        label: { ru: "Шёпот", en: "Whisper" },
        text: { ru: "Тсс… щас со спины зайду!", en: "Shh… I'll sneak up behind 'em!" },
        style: "whisper",
      },
      {
        id: "gob-deal",
        label: { ru: "Сделка", en: "Deal" },
        text: { ru: "Блестящая монетка — и я ничего не видел…", en: "One shiny coin and I saw nothing…" },
        style: "whisper",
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
        text: { ru: "Смотри-ка, жирная добыча на дороге.", en: "Look here, rich pickings on the road." },
        style: "speech",
      },
      {
        id: "ban-threat",
        label: { ru: "Угроза", en: "Threat" },
        text: { ru: "Кошелёк или жизнь — выбирай быстрее!", en: "Your coin or your life — choose fast!" },
        style: "shout",
      },
      {
        id: "ban-attack",
        label: { ru: "Атака", en: "Attack" },
        text: { ru: "Вали их, парни! Всё добро — наше!", en: "Take 'em down, lads! All loot is ours!" },
        style: "shout",
      },
      {
        id: "ban-hurt",
        label: { ru: "Ранен", en: "Hurt" },
        text: { ru: "Чёрт, они зубастые! Отходим!", en: "Damn, they fight back! Fall back!" },
        style: "shout",
      },
      {
        id: "ban-gloat",
        label: { ru: "Насмешка", en: "Gloat" },
        text: { ru: "Зря вы свернули в этот переулок.", en: "Wrong alley to wander into, friend." },
        style: "speech",
      },
      {
        id: "ban-whisper",
        label: { ru: "Шёпот", en: "Whisper" },
        text: { ru: "Тихо… ждём сигнала от главаря.", en: "Easy… wait for the boss's signal." },
        style: "whisper",
      },
      {
        id: "ban-deal",
        label: { ru: "Сделка", en: "Deal" },
        text: { ru: "Плата за проход — полсотни, и разойдёмся.", en: "Toll's fifty gold, and you walk free." },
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
        label: { ru: "Оклик", en: "Hail" },
        text: { ru: "Стой! Кто идёт? Назовись!", en: "Halt! Who goes there? State your name!" },
        style: "shout",
      },
      {
        id: "grd-threat",
        label: { ru: "Предупр.", en: "Warning" },
        text: { ru: "Оружие на землю, именем закона!", en: "Drop your weapons, by order of the law!" },
        style: "shout",
      },
      {
        id: "grd-attack",
        label: { ru: "Атака", en: "Attack" },
        text: { ru: "Тревога! Задержать нарушителей!", en: "Alarm! Seize the intruders!" },
        style: "shout",
      },
      {
        id: "grd-hurt",
        label: { ru: "Ранен", en: "Hurt" },
        text: { ru: "Подкрепление! Мне нужна помощь!", en: "Reinforcements! I need backup!" },
        style: "shout",
      },
      {
        id: "grd-gloat",
        label: { ru: "Отпор", en: "Stand" },
        text: { ru: "Порядок восторжествует. Сдавайтесь.", en: "Order prevails. Surrender now." },
        style: "speech",
      },
      {
        id: "grd-whisper",
        label: { ru: "Шёпот", en: "Whisper" },
        text: { ru: "Капитан сказал не спускать с них глаз…", en: "Captain said to keep a close eye on 'em…" },
        style: "whisper",
      },
      {
        id: "grd-deal",
        label: { ru: "Пропуск", en: "Deal" },
        text: { ru: "За небольшую пошлину я могу закрыть глаза…", en: "For a small fee, I could look the other way…" },
        style: "whisper",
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
        text: { ru: "Осторожно, впереди движение!", en: "Heads up, movement ahead!" },
        style: "speech",
      },
      {
        id: "hro-threat",
        label: { ru: "Вызов", en: "Challenge" },
        text: { ru: "Уходи с дороги — пока я добрый!", en: "Step aside — while I'm still feeling merciful!" },
        style: "speech",
      },
      {
        id: "hro-attack",
        label: { ru: "Клич", en: "Battle Cry" },
        text: { ru: "В бой! Мы не отступим ни на шаг!", en: "Charge! We yield not a single step!" },
        style: "shout",
      },
      {
        id: "hro-hurt",
        label: { ru: "Помощь", en: "Medic" },
        text: { ru: "Я ранен! Прикройте меня!", en: "I'm hit! Cover me!" },
        style: "shout",
      },
      {
        id: "hro-gloat",
        label: { ru: "Триумф", en: "Triumph" },
        text: { ru: "И это всё, на что вы способны?", en: "Is that truly the best you can do?" },
        style: "speech",
      },
      {
        id: "hro-whisper",
        label: { ru: "Шёпот", en: "Whisper" },
        text: { ru: "Держимся в тени. Бьём по сигналу.", en: "Stay in the shadows. Strike on my mark." },
        style: "whisper",
      },
      {
        id: "hro-deal",
        label: { ru: "Перегов.", en: "Negotiate" },
        text: { ru: "Может, договоримся без кровопролития?", en: "Perhaps we can settle this without blood?" },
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
        text: { ru: "Наконец-то вы пришли… как предсказуемо.", en: "At last you arrive… how predictable." },
        style: "speech",
      },
      {
        id: "vil-threat",
        label: { ru: "Угроза", en: "Threat" },
        text: { ru: "Вы умрёте здесь, и никто не услышит криков.", en: "You will die here, and none shall hear you scream." },
        style: "speech",
      },
      {
        id: "vil-attack",
        label: { ru: "Приказ", en: "Command" },
        text: { ru: "Уничтожьте этих глупцов! Пощады не будет!", en: "Crush these fools! Leave no mercy!" },
        style: "shout",
      },
      {
        id: "vil-hurt",
        label: { ru: "Ярость", en: "Fury" },
        text: { ru: "Невозможно! Вы заплатите за каждую царапину!", en: "Impossible! You will pay for every scratch!" },
        style: "shout",
      },
      {
        id: "vil-gloat",
        label: { ru: "Злорад.", en: "Gloat" },
        text: { ru: "Ваши жалкие надежды рассыпаются в прах.", en: "Your pathetic hopes crumble to dust." },
        style: "speech",
      },
      {
        id: "vil-whisper",
        label: { ru: "Шёпот", en: "Whisper" },
        text: { ru: "Один из вас уже предал остальных…", en: "One of you has already betrayed the rest…" },
        style: "whisper",
      },
      {
        id: "vil-deal",
        label: { ru: "Искуш.", en: "Offer" },
        text: { ru: "Преклоните колено — и я подарю вам власть.", en: "Kneel before me, and power shall be yours." },
        style: "speech",
      },
    ],
  },
];
