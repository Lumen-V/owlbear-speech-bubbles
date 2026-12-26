# Speech Bubbles — Owlbear Rodeo Extension

[English](#english) | [Русский](#русский)

---

<a name="english"></a>
## English

A lightweight **Owlbear Rodeo 2.0** extension that lets GMs and players speak in-character using temporary speech bubbles above tokens.

### Features
- **Character selection & context menu**: lists scene tokens on `CHARACTER` and `MOUNT` layers (with an optional **All tokens** toggle for `PROP`), syncs with the selected token on the map, and adds a **"Speak as…"** right-click context menu action.
- **Native speech bubbles (`buildLabel`)**: spawns a rounded label with a pointer directly above the token, attached to it (`attachedTo`) so it moves with the token without rotating or scaling, and locked against accidental dragging.
- **4 styles & 5 color themes**: **Speech**, **Whisper**, **Shout**, and **Thought** presets, optional character name prefix, and selectable color themes (**Default**, **Gold**, **Emerald**, **Sapphire**, **Crimson**).
- **Distance-based hearing (grid cells)**: configurable **Clear** and **Max** cell ranges per bubble (with automatic defaults per style, including `0` for clear range). Non-GM listeners beyond the clear range see muffled text with `#` replacing letters; listeners beyond max range do not see the bubble. GMs and senders always hear clearly. Non-GM players can pick a **Listener** token (or leave it on **Auto** for their own tokens).
- **Live animations & typing indicator**: smooth fade-in, character-by-character typewriter effect, fade-out before removal, and a live `...` typing indicator above the speaking token while drafting a message.
- **Hidden & fog concealment**: handles token visibility, static fog shapes/curves/paths (respecting `fillRule`), and Dynamic Fog walls/lights (including scaled light radii and `PRIMARY` vision sources). Players cannot speak from, eavesdrop via, or see bubbles/typing for hidden or fog-covered tokens. Concealed GM messages default to local-only delivery and skip remote typing broadcasts so secrets do not traverse player clients.
- **Archetype & custom macros**: built-in phrase packs (**Goblins**, **Bandits**, **Guards**, **Heroes**, **Villains**) plus a **Custom** tab saved in browser `localStorage` for one-click lines.
- **GM-only multi-NPC dialogues**: create, edit, and delete multi-line dialogue scripts with starter templates, per-line speaker token/slot, style, and delay, plus **Play**, **Next**, and **Stop** playback controls.
- **Per-room persisted log**: records received and heard lines (respecting distance garbling and concealment) up to 100 entries per room in `localStorage`, with manual clear.
- **Player character lock & GM unlock panel**: players can lock themselves to one character token (preventing accidental switches and duplicate claims). Locks persist across `localStorage`, player metadata, and room metadata with monotonic epoch tracking against clock skew. GMs have a **Players** tab showing connected and offline players with individual **Unlock** and **Unlock all** actions.
- **Auto-dismissal & active bubbles list**: configurable duration (`4s`, `6s`, `10s`, `15s`), replacement of the previous bubble on the same token, individual dismissal, and **Clear all**.
- **Bilingual UI (EN / RU), theme sync & mobile layout**: instant language switcher, automatic Light/Dark theme sync with Owlbear Rodeo, and responsive layout for narrow screens and touch input.

### Tabs & Permissions
| Tab | Access | Purpose |
| --- | --- | --- |
| **Chat** | GM & Players | Compose speech bubbles, choose style/color/duration/distance settings, and manage active bubbles. |
| **Macros** | GM & Players | Send one-click archetype phrases or create/delete custom phrases. |
| **Dialogues** | GM only | Build and play back multi-NPC dialogue scripts. |
| **Log** | GM & Players | Review or clear the room's persisted speech history. |
| **Players** | GM only | View locked characters and unlock individual or all players. |

### Controls Summary
- `Enter` sends the message; `Shift+Enter` inserts a newline.
- **All tokens** includes `PROP` items alongside `CHARACTER` and `MOUNT`.
- **Show name** prepends the speaker token's display name to the bubble text.
- **Distance hearing** toggles cell-based muffling/range filtering; **Listener** selects which visible token hears (hidden from GMs).
- **Lock** pins a player to the selected token until a GM unlocks access in the **Players** tab.
- Clicking a token's context menu action **Speak as…** selects that token (when permitted) and opens the popover.

### Installation (Custom Extension)
1. Sign in to [Owlbear Rodeo](https://www.owlbear.rodeo).
2. Open **Profile -> Extensions** and click **`+`** to add a custom extension.
3. Paste the manifest URL:
   - **GitHub Pages** (ready to paste): `https://Lumen-V.github.io/owlbear-speech-bubbles/manifest.json`
   - **Local dev server**: `http://localhost:5173/manifest.json`
4. Enable **Speech Bubbles** in your room and refresh the page.

### Local Development
```bash
npm install
npm run dev      # starts local server on http://localhost:5173
npm run build    # type-checks (tsc --noEmit) and builds dist/
```

---

<a name="русский"></a>
## Русский

Лёгкое расширение для **Owlbear Rodeo 2.0**, позволяющее мастеру и игрокам писать реплики от имени персонажей — над токеном появляется временное облачко с текстом.

### Возможности
- **Выбор персонажа и контекстное меню**: список токенов со сцены (слои `CHARACTER` и `MOUNT`, плюс переключатель **Все токены** для `PROP`), автопривязка к выделенному токену на карте и пункт **«Сказать от имени…»** в контекстном меню.
- **Нативные облачка (`buildLabel`)**: появляются над верхней границей токена, двигаются вместе с ним (`attachedTo`), не вращаются и не масштабируются, защищены от случайного перетаскивания.
- **4 стиля и 5 цветовых тем**: **Речь**, **Шёпот**, **Крик**, **Мысли**, опция **Имя в тексте** и цветовые темы (**Стандарт**, **Золото**, **Изумруд**, **Сапфир**, **Багрянец**).
- **Слышимость по клеткам**: настраиваемые пороги **Чётко до** (поддерживается `0`) и **Макс.** в клетках сетки с автоподстановкой для каждого стиля. На средней дистанции часть букв заменяется на `#`, дальше максимума облачко не показывается. Мастер и отправитель всегда слышат чётко. Игроки могут выбрать токен-**Слушатель** или оставить **Авто** (свои токены).
- **Живая анимация и индикатор набора**: плавное появление, постепенный набор текста, плавное исчезновение и индикатор `...` над токеном, пока пользователь печатает реплику.
- **Скрытность и туман войны**: учитываются видимость токена, статические фигуры/кривые/пути тумана (с поддержкой `fillRule`), а также стены и источники света динамического тумана (с учётом масштаба радиуса и приоритета `PRIMARY`). Игроки не могут говорить, подслушивать или видеть облачка и индикатор набора скрытых или закрытых туманом токенов. Скрытые реплики мастера по умолчанию отправляются только локально, а удалённый индикатор набора для них не рассылается, чтобы секреты не попадали на клиенты игроков.
- **Архетипы и свои макросы**: встроенные наборы фраз (**Гоблины**, **Бандиты**, **Стражники**, **Герои**, **Злодеи**) и вкладка **Свои** с сохранением в `localStorage` браузера.
- **Диалоги NPC (только для мастера)**: создание, редактирование и удаление многорепличных сценариев (включая стартовые шаблоны) с выбором токена или слота, стиля и задержки, а также кнопками **Запустить**, **След.** и **Стоп**.
- **Лог комнаты с сохранением**: до 100 услышанных реплик на комнату в `localStorage` (с учётом искажения по дистанции и скрытности) и кнопкой очистки.
- **Закрепление персонажа и панель мастера**: игроки могут закрепить за собой одного персонажа (без повторного захвата чужого токена). Состояние синхронизируется через `localStorage`, метаданные игрока и метаданные комнаты с монотонной эпохой разблокировки (устойчиво к рассинхронизации часов). Во вкладке **Игроки** мастер видит подключённых и офлайн-игроков и может нажать **Разблокировать** или **Разблокировать всех**.
- **Автоисчезновение и список активных облачков**: длительность `4`, `6`, `10` или `15` секунд, замена предыдущего облачка того же токена, ручное закрытие и кнопка **Убрать все**.
- **Двуязычный интерфейс (RU / EN), темы и мобильная вёрстка**: мгновенное переключение языка, синхронизация со светлой/тёмной темой Owlbear Rodeo и адаптивный интерфейс для узких и сенсорных экранов.

### Вкладки и права доступа
| Вкладка | Доступ | Назначение |
| --- | --- | --- |
| **Чат** | Мастер и игроки | Отправка реплик, выбор стиля, цвета, времени, дистанции и управление активными облачками. |
| **Макросы** | Мастер и игроки | Быстрая отправка готовых фраз архетипов и управление своими макросами. |
| **Диалоги** | Только мастер | Создание и проигрывание сценариев для нескольких NPC. |
| **Лог** | Мастер и игроки | Просмотр и очистка сохранённой истории реплик комнаты. |
| **Игроки** | Только мастер | Просмотр закреплённых персонажей и снятие блокировок. |

### Управление
- `Enter` — отправить реплику; `Shift+Enter` — перенос строки.
- **Все токены** — добавить слой `PROP` к слоям `CHARACTER` и `MOUNT`.
- **Имя в тексте** — добавить имя токена перед текстом реплики.
- **Слышимость по клеткам** — включить/выключить фильтрацию по дистанции; **Слушатель** — выбрать видимый токен для расчёта слышимости (скрыто у мастера).
- **Закрепить** — привязать выбранный токен к игроку до разблокировки мастером во вкладке **Игроки**.
- Пункт контекстного меню **«Сказать от имени…»** выбирает токен (если это разрешено) и открывает окно расширения.

### Установка в Owlbear Rodeo
1. Войдите в аккаунт на [owlbear.rodeo](https://www.owlbear.rodeo).
2. Откройте **Profile -> Extensions** и нажмите **`+`** для добавления своего расширения.
3. Вставьте ссылку на `manifest.json`:
   - **GitHub Pages** (готовая ссылка для вставки): `https://Lumen-V.github.io/owlbear-speech-bubbles/manifest.json`
   - **Локально**: `http://localhost:5173/manifest.json`
4. Включите **Speech Bubbles** в нужной комнате и обновите вкладку.

### Локальный запуск и сборка
```bash
npm install
npm run dev      # запуск локального сервера на http://localhost:5173
npm run build    # проверка типов (tsc --noEmit) и сборка в папку dist/
```
