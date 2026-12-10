# Speech Bubbles — Owlbear Rodeo Extension

[English](#english) | [Русский](#русский)

---

<a name="english"></a>
## English

A lightweight **Owlbear Rodeo 2.0** extension that lets GMs and players speak in-character using temporary speech bubbles above tokens.

### Features
- **Character selection**: lists tokens on the scene (`CHARACTER` / `MOUNT` layers, with an optional toggle for `PROP`), automatically syncs with the token selected on the map, and adds a **"Сказать от имени…"** right-click context menu action on tokens.
- **Native speech bubbles (`buildLabel`)**: spawns a rounded label with a pointer directly above the token, attached to it (`attachedTo`) so it moves with the token without rotating or scaling.
- **4 styles**: Speech, Whisper, Shout, and Thought, plus an optional character name prefix.
- **Distance-based hearing (grid cells)**: configurable **Clear** and **Max** cell ranges per bubble (with automatic defaults per style). Listeners beyond the clear range see muffled text with `#` replacing random letters; listeners beyond max range do not see the bubble at all (GMs always hear clearly).
- **Live animations**: smooth fade-in, live character-by-character typing effect, and fade-out before removal.
- **Bilingual UI (EN / RU)**: instant language switcher in the header.
- **Auto-dismissal**: configurable duration (`4s`, `6s`, `10s`, `15s`), automatic replacement of the previous bubble on the same token, and an active bubbles list for manual dismissal.
- **Theme sync**: adapts to Owlbear Rodeo's Light/Dark theme.

### Installation (Custom Extension)
1. Sign in to [Owlbear Rodeo](https://www.owlbear.rodeo).
2. Open **Profile → Extensions** and click **`+`** to add a custom extension.
3. Paste the manifest URL:
   - **GitHub Pages** (ready to paste): `https://Lumen-V.github.io/owlbear-speech-bubbles/manifest.json`
   - **Local dev server**: `http://localhost:5173/manifest.json`
4. Enable **Speech Bubbles** in your room and refresh the page.

### Local Development
```bash
npm install
npm run dev      # starts local server on http://localhost:5173
npm run build    # type-checks and builds production bundle into dist/
```

---

<a name="русский"></a>
## Русский

Лёгкое расширение для **Owlbear Rodeo 2.0**, позволяющее мастеру и игрокам писать реплики от имени персонажей — над токеном появляется временное облачко с текстом.

### Возможности
- **Выбор персонажа**: список токенов со сцены (слои `CHARACTER` и `MOUNT`, с галочкой «Все токены» для `PROP`), автоматическая привязка к выделенному на карте токену и пункт **«Сказать от имени…»** в контекстном меню по правому клику.
- **Нативные облачка (`buildLabel`)**: появляются над верхней границей токена, двигаются вместе с ним (`attachedTo`), не вращаются и не масштабируются, защищены от случайного перетаскивания.
- **4 стиля**: Обычная речь, Шёпот, Крик, Мысли + опция «Имя в тексте».
- **Слышимость по клеткам**: настраиваемые пороги **Чётко до** и **Макс.** в клетках сетки (с автоподстановкой для каждого стиля). На средней дистанции часть букв заменяется на `#`, а дальше максимальной дистанции облачко вообще не появляется (мастер всегда слышит всё).
- **Живая анимация**: плавное появление, эффект постепенного набора текста в реальном времени и плавное исчезновение.
- **Двуязычный интерфейс (RU / EN)**: мгновенное переключение языка в шапке.
- **Таймер исчезновения**: `4`, `6`, `10` или `15` секунд, замена предыдущего облачка того же токена и список активных облачков для ручного удаления.
- **Поддержка тем**: автоматически подстраивается под светлую и тёмную тему Owlbear Rodeo.

### Установка в Owlbear Rodeo
1. Войдите в аккаунт на [owlbear.rodeo](https://www.owlbear.rodeo).
2. Откройте **Profile → Extensions** и нажмите **`+`** для добавления своего расширения.
3. Вставьте ссылку на `manifest.json`:
   - **GitHub Pages** (готовая ссылка для вставки): `https://Lumen-V.github.io/owlbear-speech-bubbles/manifest.json`
   - **Локально**: `http://localhost:5173/manifest.json`
4. Включите **Speech Bubbles** в нужной комнате и обновите вкладку.

### Локальный запуск и сборка
```bash
npm install
npm run dev      # запуск локального сервера на http://localhost:5173
npm run build    # проверка типов и сборка в папку dist/
```
