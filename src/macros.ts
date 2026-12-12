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
 * Five dark-fantasy character archetypes sharing a parallel pool of
 * tactical & roleplay situations with harsh, grounded, non-cliché phrasing.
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
          ru: "Чуешь? Тёплая кровь. Не спугни — пусть дойдут до ямы.",
          en: "Smell that? Warm blood. Don't spook 'em—let 'em reach the pit.",
        },
        style: "whisper",
      },
      {
        id: "gob-threat",
        label: { ru: "Угроза", en: "Threat" },
        text: {
          ru: "Сделаешь шаг — подрежем сухожилия, а дальше крысы доедят.",
          en: "One step closer and we slice your tendons; the rats finish the rest.",
        },
        style: "shout",
      },
      {
        id: "gob-attack",
        label: { ru: "Атака", en: "Attack" },
        text: {
          ru: "Рви глотку и бей в глаза! Живыми не оставлять!",
          en: "Go for the throat and eyes! Leave none of 'em breathing!",
        },
        style: "shout",
      },
      {
        id: "gob-hurt",
        label: { ru: "Отход", en: "Retreat" },
        text: {
          ru: "В нору! Обрушь подпорку за собой, пусть захлебнутся в пыли!",
          en: "Into the burrow! Knock the timber out—bury 'em in dust!",
        },
        style: "shout",
      },
      {
        id: "gob-gloat",
        label: { ru: "Насмешка", en: "Mock" },
        text: {
          ru: "Погляди на свои кишки, рыцарь. До рассвета не дотянешь.",
          en: "Look down at your gut, knight. You won't last till dawn.",
        },
        style: "speech",
      },
      {
        id: "gob-whisper",
        label: { ru: "Засада", en: "Ambush" },
        text: {
          ru: "Жди, пока погаснет факел. Потом режь того, что без щита.",
          en: "Wait till the torch gutters. Then gut the one without a shield.",
        },
        style: "whisper",
      },
      {
        id: "gob-deal",
        label: { ru: "Сделка", en: "Deal" },
        text: {
          ru: "Бросай железо и уползай в темноту. Сегодня нам хватит чужих костей.",
          en: "Drop the iron and crawl back into the dark. We have enough bones tonight.",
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
          ru: "Идут прямо под стрелы. Натяни тетиву и не дыши до свиста.",
          en: "Walking straight under the bows. Draw and hold till the whistle.",
        },
        style: "whisper",
      },
      {
        id: "ban-threat",
        label: { ru: "Угроза", en: "Threat" },
        text: {
          ru: "Дёрнешься к эфесу — обратно с этой дороги уедут только твои сапоги.",
          en: "Touch that hilt and only your boots leave this road.",
        },
        style: "shout",
      },
      {
        id: "ban-attack",
        label: { ru: "Атака", en: "Attack" },
        text: {
          ru: "Сначала свалите колдуна! Остальных добьём в грязи!",
          en: "Put the caster in the dirt first! Butcher the rest where they kneel!",
        },
        style: "shout",
      },
      {
        id: "ban-hurt",
        label: { ru: "Отход", en: "Retreat" },
        text: {
          ru: "Бросай обоз, уходим в овраг! Задержите их, кто не сдох!",
          en: "Ditch the cart, scatter to the ravine! Hold 'em off if you're still standing!",
        },
        style: "shout",
      },
      {
        id: "ban-gloat",
        label: { ru: "Насмешка", en: "Mock" },
        text: {
          ru: "Земля тут сырая и глубокая. Сгниёшь тихо — никто и не спросит.",
          en: "Soil's wet and deep out here. You'll rot quiet, and no one asks.",
        },
        style: "speech",
      },
      {
        id: "ban-whisper",
        label: { ru: "Засада", en: "Ambush" },
        text: {
          ru: "Обойди сзади по кустам. Как заговорю с ними — бей под рёбра.",
          en: "Circle behind the brush. Once I get 'em talking, slip steel under the ribs.",
        },
        style: "whisper",
      },
      {
        id: "ban-deal",
        label: { ru: "Сделка", en: "Deal" },
        text: {
          ru: "Сложите мешки у межевого камня и уходите молча. Вернётесь — прикопаем.",
          en: "Drop the packs by the milestone and walk. Come back and we bury you.",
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
          ru: "На месте замри. Руки на свет, или болт войдёт тебе под ключицу.",
          en: "Freeze right there. Hands in the light, or a bolt takes your collarbone.",
        },
        style: "shout",
      },
      {
        id: "grd-threat",
        label: { ru: "Приказ", en: "Order" },
        text: {
          ru: "Железо в грязь, лицом в булыжник. Ещё один шаг — сломаю челюсть.",
          en: "Iron in the mud, face to the cobbles. Move an inch and I break your jaw.",
        },
        style: "shout",
      },
      {
        id: "grd-attack",
        label: { ru: "Атака", en: "Attack" },
        text: {
          ru: "Колодки не нужны! Валить на месте, перекрыть подворотню!",
          en: "Forget the shackles! Cut 'em down on the spot, seal the alley!",
        },
        style: "shout",
      },
      {
        id: "grd-hurt",
        label: { ru: "Тревога", en: "Alarm" },
        text: {
          ru: "Кровь на посту! Бей в колокол — здесь вооружённый сброд!",
          en: "Blood at the post! Ring the bell—armed cutthroats in the ward!",
        },
        style: "shout",
      },
      {
        id: "grd-gloat",
        label: { ru: "Приговор", en: "Sentence" },
        text: {
          ru: "Палач сегодня трезвый и злой. Молись, чтобы петля затянулась сразу.",
          en: "The headsman's sober and foul-tempered today. Pray the noose snaps clean.",
        },
        style: "speech",
      },
      {
        id: "grd-whisper",
        label: { ru: "Подозр.", en: "Suspect" },
        text: {
          ru: "Слишком чистые плащи для ночной дороги. Проверь, не свежая ли под ними кровь.",
          en: "Cloaks are too clean for night travelers. Check what's bleeding underneath.",
        },
        style: "whisper",
      },
      {
        id: "grd-deal",
        label: { ru: "Взятка", en: "Bribe" },
        text: {
          ru: "Десять золотых в ладонь — и я не видел ни вас, ни трупа за углом.",
          en: "Ten gold in my palm, and I never saw you—or the body round the corner.",
        },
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
        label: { ru: "Заметил", en: "Spot" },
        text: {
          ru: "Замри. Воздух тянет гарью и сталью — впереди кто-то ждёт.",
          en: "Hold. Air reeks of ash and oil—something's waiting up ahead.",
        },
        style: "whisper",
      },
      {
        id: "hro-threat",
        label: { ru: "Предупр.", en: "Warn" },
        text: {
          ru: "Убери лапу с клинка. На этой неделе я уже закопал троих таких же упрямых.",
          en: "Take your hand off that blade. I've buried three fools just as stubborn this week.",
        },
        style: "speech",
      },
      {
        id: "hro-attack",
        label: { ru: "Натиск", en: "Charge" },
        text: {
          ru: "Сомкнуть строй! Руби под основание — пощады не будет!",
          en: "Close the line! Hew them down—give no quarter!",
        },
        style: "shout",
      },
      {
        id: "hro-hurt",
        label: { ru: "Ранен", en: "Wounded" },
        text: {
          ru: "Кровь заливает глаза… Запри проход, не пусти их за спину!",
          en: "Blood's blinding me… choke the pass, don't let 'em behind us!",
        },
        style: "shout",
      },
      {
        id: "hro-gloat",
        label: { ru: "Итог", en: "Aftermath" },
        text: {
          ru: "Встань, кто дышит. Пожалеем мёртвых, когда выйдем из этой ямы.",
          en: "Get up if you're breathing. We mourn the dead once we're out of this pit.",
        },
        style: "speech",
      },
      {
        id: "hro-whisper",
        label: { ru: "Тактика", en: "Tactic" },
        text: {
          ru: "Сними часового тихо. Поднимет ор — выжжем весь барак дотла.",
          en: "Take the sentry out silent. If he yells, we burn the whole barracks.",
        },
        style: "whisper",
      },
      {
        id: "hro-deal",
        label: { ru: "Допрос", en: "Parley" },
        text: {
          ru: "Отвечай быстро и без лжи. Моё терпение кончилось два трупа назад.",
          en: "Talk fast and don't lie. My mercy ran out two corpses ago.",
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
          ru: "Так далеко шли… и всё равно принесли мне лишь собственную агонию.",
          en: "You bled so far to get here… only to lay your agony at my feet.",
        },
        style: "speech",
      },
      {
        id: "vil-threat",
        label: { ru: "Угроза", en: "Threat" },
        text: {
          ru: "Сразу вы не умрёте. Хочу проверить, на какой день сломается ваша воля.",
          en: "You won't die quickly. I'm curious which day breaks your mind.",
        },
        style: "speech",
      },
      {
        id: "vil-attack",
        label: { ru: "Приказ", en: "Command" },
        text: {
          ru: "Отрежьте им языки, чтобы не портили тишину визгом. Тела — в ров.",
          en: "Cut out their tongues before they spoil the silence with prayers. Dump the rest.",
        },
        style: "shout",
      },
      {
        id: "vil-hurt",
        label: { ru: "Ярость", en: "Fury" },
        text: {
          ru: "Смеете пачкать мой камень своей дешёвой кровью?! Сожгите их заживо!",
          en: "You dare foul my stone with your cheap blood?! Burn them alive!",
        },
        style: "shout",
      },
      {
        id: "vil-gloat",
        label: { ru: "Презр.", en: "Scorn" },
        text: {
          ru: "Ваши имена сгниют раньше, чем остынут кости. Вы даже не строка в хронике.",
          en: "Your names will rot before your bones grow cold. Not even a footnote.",
        },
        style: "speech",
      },
      {
        id: "vil-whisper",
        label: { ru: "Сомнение", en: "Doubt" },
        text: {
          ru: "Взгляни на своего соратника… За сколько монет он уже продал твою шею?",
          en: "Look at the ally beside you… how much silver did your throat cost?",
        },
        style: "whisper",
      },
      {
        id: "vil-deal",
        label: { ru: "Искуш.", en: "Bargain" },
        text: {
          ru: "Перережь им глотки сам — и я позволю выбрать, как сдохнешь ты.",
          en: "Slit their throats yourself, and I'll let you choose the manner of your own death.",
        },
        style: "speech",
      },
    ],
  },
];
