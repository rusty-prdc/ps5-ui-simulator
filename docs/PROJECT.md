# Проект: полное описание «что где как»

Неофициальный симулятор интерфейса PlayStation 5 на чистом HTML/CSS/JS (без фреймворков и сборщиков).
Документ собран для навигации по коду: структура, модули, потоки, сборка, хранилище, деплой.

---

## 1. Корень репозитория

| Файл | Что это |
|---|---|
| `ps5-os.html` | **Собранный бандл** — единственная рабочая страница. Весь CSS инлайн в `<style>`, весь JS инлайн в `<script>` (23 JS-блока + 10 CSS-блоков). ~58 МБ (59 455 934 байта на `fe7dbff`) из-за инлайн-аудио и скриншотов в base64. |
| `index.html` | Точная копия `ps5-os.html` (для GitHub Pages: страница по умолчанию `index.html`). Синхронизируется командой `Copy-Item ps5-os.html index.html -Force`. **Тело страницы между ними НЕ синхронизируется** — синхронизируются только инлайн-блоки CSS/JS из `src/`. |
| `ps5-os-local.html` | Локальная рабочая копия (35 МБ, без части инлайна), в `.gitignore` не входит, но и не является источником истины. |
| `README.md`, `CHANGELOG.md`, `TERMS.md`, `LICENSE`, `NOTICE` | Описания, история, юридические тексты. Кодировка UTF-8 (читать в PowerShell с `-Encoding UTF8`). |
| `package.json` | Минимальный (`name: chat-13`, `type: commonjs`) — только для work-скриптов на Node. Сборщика нет. |
| `.gitignore` | `work/`, `dist/`, `rustore/`, `android/build`, `*.apk`, `*.jks`, `auth.log` и пр. |
| `rustore-package.zip` | Пакет для RuStore (артефакт, не источник). |
| `docs/` | `PROJECT.md` (этот файл), `telegram-post.md`, скриншоты `home/launch/loading/game-menu.png`. |

## 2. Структура `src/` (источники)

```
src/
├── index.html      # исходник разметки и порядка подключений (10 <link> + 23 <script>)
├── css/            # 10 стилевых блоков
├── js/             # 23 модуля
└── assets/
    ├── audio/      # 3 файла: gta5.mp3, gta6.mp3, gtasa.mp3 (темы загрузки GTA)
    ├── avatars/    # 50 аватаров
    ├── covers/     # 15 обложек (включая covers/gta.jpg)
    ├── fonts/      # 2 шрифта
    ├── gta/        # 6 файлов (cover.webp и пр. ассеты GTA-флоу)
    ├── heroes/     # 15 hero-изображений (heroes/gta.jpg — первый кадр ротации)
    ├── logos/      # 16 логотипов (playstation.svg и др.)
    ├── media/      # 10 файлов (логотипы медиа-приложений)
    └── store/      # 189 файлов: 53 shots + 47 covers + остальное (галереи магазина)
```

### Порядок подключений (эталон — `src/index.html`)

CSS (строки 15–24): `base → boot → home → views → real → downloads → extras → gameboot → gta → touch-controls`.

JS (строки 231–253), порядок важен (зависимости по глобалам):
`icons → data → catalog → avatars → friends → media → assets-inline → art → setup → state → system → home → views → views2 → downloads → store2 → main → gameboot → docs → extras → create → desktop → touch-controls`.

---

## 3. JS-модули (23 шт.) — что делает каждый

### Данные и ассеты
| Модуль | Размер | Назначение |
|---|---|---|
| `icons.js` | 8 КБ | Словарь `ICONS` — SVG-пути для `<span data-ico="…">`. |
| `data.js` | 19 КБ | `GAMES` — 43 игры (базовая библиотека), дефолтный профиль/друзья, `INITIAL_LIBRARY`. |
| `catalog.js` | 89 КБ | Каталог магазина: `STORE_EXISTING` (15 игр с реальными ассетами, подмножество `data.js`), `CATALOG_NEW` (46 новых карточек, без пересечений с `data.js`), `GAME_MAP`, сборка `screenshots` у игр (строка ~3516). **Итого 87 уникальных игр.** |
| `avatars.js` | 4 КБ | Массив `AVATARS` (50 шт., `assets/avatars/av-XX.png`). |
| `friends.js` | 5 КБ | Список друзей, статусы (`FRIEND_STATUS`), аватары. |
| `media.js` | 7 КБ | `MEDIA_APPS` — медиа-приложения (YouTube и др.) с категориями и «featured». |
| `assets-inline.js` | **56 652 КБ** | `ASSET_INLINE` — base64-инлайн: аудио GTA (gta6/gta5/gtasa) и кадры магазина `gta-1..5`. Самый большой модуль, даёт ~56 МБ бандла. |
| `art.js` | 6 КБ | `PATTERNS` (14 паттернов фонов) + `GAME_ART` — сопоставление игры → cover/hero/logo. |

### Ядро ОС
| Модуль | Размер | Назначение |
|---|---|---|
| `setup.js` | 36 КБ | OOBE-мастер (тег `s5`), гейт первого запуска; пишет `ps5os_install_v1`, `ps5os_profile_v1`. Единственная реализация мастер-экранов. |
| `state.js` | 10 КБ | `LS_KEY = 'ps5os_state_v2'` — всё состояние (настройки, библиотека, профиль, вкладки), миграции/дефолты, `FACTORY_KEY = 'ps5os_factory_v1'`. |
| `system.js` | 41 КБ | Ядро: `Boot`, `Router`, `Lock`, `Power`, `Launch`, `AppHost`, `Layer`, `Saver` (экран-заставка). Всё на `window.*` (строка 961). |
| `main.js` | 7 КБ | Wiring статичных кнопок, `applyPrefs`, **гейт `if (!window.__PS5_OOBE) Boot.start()`** — старт системы после OOBE. |
| `gameboot.js` | 62 КБ | Запуск игр: флоу `oslaunch → gta-loading → gta-cover → gta-studio → gta-setup (7 шагов) → menu`; ротация кадров на загрузке, темы (`data-theme="v"` для GTA V), GTA-настройки, музыка (`startTheme`). |

### Экраны и представления
| Модуль | Размер | Назначение |
|---|---|---|
| `home.js` | 17 КБ | `Home` — домашний экран (строки игр, активности, Quick Resume). |
| `views.js` | 72 КБ | `Views.render(name)` — рендер экранов: `library, folder, game, apps, settings, profile, friends, notifications, store` + биндинги. |
| `views2.js` | 35 КБ | Доп. представления: `profile2`, выбор темы (`THEMES`), пикер аватаров, `head/shell/esc`-хелперы. |
| `downloads.js` | 19 КБ | `Downloads` — очередь и прогресс загрузок (Map + таймер). |
| `store2.js` | 17 КБ | UI магазина: галерея скриншотов `.slice(0, 6)` (строка 117), карточки, покупки. |
| `docs.js` | 8 КБ | `window.PS5_DOCS` — ссылки на репо, TERMS, LICENSE, NOTICE. |

### Оформление и расширения
| Модуль | Размер | Назначение |
|---|---|---|
| `extras.js` | 44 КБ | `Extras` (интерфейс-утилиты, форматирование) + `Sfx` — звуковые эффекты UI (WebAudio, шумы/клики). |
| `create.js` | 4 КБ | `Create` — панель Create-режима (снимки экрана, счётчик `state.captures`). |
| `desktop.js` | 11 КБ | Режим для Electron-десктопа (`__PS5_DESKTOP__`, `__PS5_DESKTOP_LIBRARY__`); без флага — неактивен. |
| `touch-controls.js` | 8 КБ | Тач-управление (свайпы, виртуальные кнопки) для мобильных/планшетов. |

---

## 4. CSS-бандлы (10 шт.)

| Файл | Размер | Назначение |
|---|---|---|
| `base.css` | 18 КБ | Сброс, переменные, типографика, базовые классы `.os`, ambient-фон. |
| `boot.css` | 16 КБ | Экран загрузки/включения, лого PlayStation. |
| `home.css` | 23 КБ | Домашний экран: topbar, строки игр, карточки активности. |
| `views.css` | 35 КБ | Общие стили экранов-просмотрщиков (`.view__bar`, `.view__scroll`). |
| `real.css` | 27 КБ | «Реалистичные» детали: свечения, материалы, глубина. |
| `downloads.css` | 5 КБ | Экран загрузок. |
| `extras.css` | 16 КБ | Create-панель, уведомления, тосты, служебные оверлеи. |
| `gameboot.css` | 13 КБ | Область запуска игр `#gb` (кроме GTA-специфики). |
| `gta.css` | **461 КБ** | Весь GTA-флоу + встроенный шрифт Barlow Condensed (data-URL) + тема GTA V (`[data-theme="v"]`, графит) и темы GTA 6 (violet/pool/boulevard/waterway) + reduced-motion правила. |
| `touch-controls.css` | 7 КБ | Тач-элементы управления. |

Порядок подключений задаёт каскад: поздние файлы перекрывают ранние.

---

## 5. Потоки (как всё запускается)

### 5.1. Старт системы
```
index/ps5-os.html загружен
  → main.js: если нет window.__PS5_OOBE → Boot.start()
      (setup.js объявляет __PS5_OOBE — мастер s5 при первом запуске,
       ключ ps5os_oobe_v1=done; после OOBE — Boot.start() из setup)
  → Boot: экран включения → Lock (экран блокировки) → Home
  → state.js поднимает состояние из ps5os_state_v2
```

### 5.2. Навигация
```
Home (home.js) → Views.render(name) (views.js/views2.js)
  → Router (system.js) держит стек
  → Layer/AppHost — оверлеи и «приложения» (окна)
  → Power/Lock/Saver — меню питания, блокировка, заставка
```

### 5.3. Запуск игры (Launch.start(id))
```
Launch.start(id) (gameboot.js)
  → clearTimers(), закрытие Layer/Router/AppHost
  → фаза oslaunch (экран «Запуск», ~2.6 с, интервал 1000/250 мс)
  → для GTA (id gta/gta6/gtasa):
      gta-loading: кривая прогресса ~60 с;
        GTA V (gtaIsV): ротация 6 кадров (heroes/gta.jpg + 5 shots галереи),
        интервал max(4000, 60000/frames.length)=10000 мс, кроссфейд gtaFade,
        под prefers-reduced-motion — без ротации; музыка startTheme(g)
      gta-cover: обложка + PLAY (для V: is-v, «PLAY GTA V»)
      gta-studio: фильм/заставка
      gta-setup: 7 шагов GTA_STEPS = navigation, type, subtitles,
                 brightness, finish, legal, terms
                 (юридический экран с таймером предупреждения)
      menu: игровое меню; F → Settings (GTA_SET_TABS, 4 вкладки)
  → прочие игры: showMenu/showSettings (гейт меню, resume/close)
Launch.close() → stopTheme(), clearTimers(), сброс #gb
```

### 5.4. Тема GTA V vs GTA 6
- `gtaIsV` (id === `gta`) управляет: классы `is-v` на загрузке и обложке, `menu.dataset.theme = 'v'` в `renderGtaMenu()`/`renderGtaSettings()`.
- В `gta.css`: для V — графитовый градиент `#1e1e21→#101011`, нейтральные акценты (`#ececee`, `#e6e6e8`), загрузка `#0f0f0f`; для 6 — розово-фиолетовые темы violet/pool/boulevard/waterway.
- Экран яркости (`data-page="brightness"`) остаётся серым `#404040` у всех.

---

## 6. Сборка и синхронизация `src/` → бандл

Сборщика как такового нет — **ручная инлайн-синхронизация** work-скриптами:

```powershell
# 1. CSS: копирует src/css/*.css в <style>-блоки ps5-os.html
node work\sync_css_bundle.cjs

# 2. JS: копирует src/js/*.js в <script>-блоки ps5-os.html
node work\check_scripts_src.cjs     # «JS обновлён: …; JS блоков: 23»

# 3. Проверка согласованности (оба check_* = и синхронизируют, и сверяют)
node work\check_css_src.cjs         # «CSS блоков: 10»

# 4. Копия для Pages
Copy-Item ps5-os.html index.html -Force
```

**Правила:**
- Правки — только в `src/`, затем синхронизация (никогда не править `ps5-os.html` руками).
- Новый `<script>`/`<link>` в `src/index.html` подхватывается автоматически (скрипты ищут блоки по имени файла).
- После правок — всегда прогонять оба check и убедиться `match=true` по всем блокам.
- Кодировки: файлы UTF-8; в PowerShell читать с `-Encoding UTF8`.

### work/ (в .gitignore, не коммитится)
Ключевые скрипты: `sync_css_bundle.cjs`, `check_scripts_src.cjs`, `check_css_src.cjs`, `add_gta_shots.cjs` (инлайн кадров), `resize_gta_shots.py` (PIL, 640×360 q82), `reinline_audio.cjs` (инлайн mp3), `backport_bundle_to_src.cjs`, `check_bundle.cjs`. Плюс вспомогательные материалы: `shots/`, `raw/`, `research/`, `themes/`.

---

## 7. Хранилище (localStorage)

| Ключ | Пишет | Содержимое |
|---|---|---|
| `ps5os_state_v2` | `state.js` | Основное состояние: настройки, библиотека, профиль, вкладки, статистика. |
| `ps5os_factory_v1` | `state.js` | Признак «сброса к заводским». |
| `ps5os_oobe_v1` | `setup.js` | `= done` — мастер первого запуска пройден (гейт `__PS5_OOBE`). |
| `ps5os_install_v1` | `setup.js` | `{ at, account, version, build, loaded, online, docs, complete }` — данные установки. |
| `ps5os_profile_v1` | `setup.js` | `{ account, name, avatar, at }` — профиль из OOBE (state.js подхватывает). |
| `ps5os_gta_setup_v1` | `gameboot.js` (`GTA_STORAGE`) | Пройден ли 7-шаговый setup GTA и его ответы. |
| `ps5os_gta_settings_v1` | `gameboot.js` (`GTA_SET_STORAGE`) | Значения GTA-настроек (4 вкладки Settings). |

---

## 8. Ассеты и их инлайн

- **Инлайн через `assets-inline.js` (base64):** аудио GTA (`gta6/gta5/gtasa.mp3`) и кадры магазина (`shots/gta-1..5.jpg`, 640×360, q82). Из-за этого бандл ~59 МБ (warning GH001 при пуше — пуш проходит).
- **Внешние файлы** (запрашиваются как `assets/...`): heroes, covers, logos, avatars, store/shots и store/covers (53 + 47), fonts.
- Шрифт Barlow Condensed вшит в `gta.css` как data-URL (поэтому файл 461 КБ).
- Кадры GTA V в галерее магазина: `catalog.js` — `g.screenshots = (m.screenshots?.length ? m.screenshots : [hero, cover]).filter(Boolean)`; `STORE_EXISTING.gta.screenshots` — 5 путей.
- Новые кадры/треки добавляются: положить файл → прогнать `work/resize_gta_shots.py` (для jpg) или `work/reinline_audio.cjs` (для mp3) → `work/add_gta_shots.cjs`/`add_*` → sync → коммит.

---

## 9. Платформы и деплой

| Путь | Как |
|---|---|
| **GitHub Pages (основной)** | Репо `rusty-prdc/ps5-ui-simulator`, ветка `main`, страница = `index.html`. URL: https://rusty-prdc.github.io/ps5-ui-simulator/. Пуш → автосборка; проверка: `gh api repos/rusty-prdc/ps5-ui-simulator/pages/builds/latest`, затем сверка `Content-Length` с `git cat-file -s HEAD:index.html`. |
| **Десктоп (Electron)** | `desktop/` (app, package.json, scripts) + артефакт `dist/win-unpacked/` (PS5-UI-Simulator.exe). Сборка через electron-builder; `desktop.js` активируется флагом `__PS5_DESKTOP__`. |
| **Android** | `android/` — Gradle-проект (`build.gradle`, `settings.gradle`, keystore в gitignore); `android/app/src/main/assets/ps5-os.html` — копия бандла (gitignore). |
| **RuStore** | `rustore/` (gitignore) + `rustore-package.zip` — пакет для публикации. |

**Push с обходом credential-проблем:**
```powershell
git -c credential.helper= -c credential.helper='!gh auth git-credential' push origin main
```

---

## 10. Конвенции кода

- Чистый HTML/CSS/JS, без фреймворков, без сборщиков; глобальные объекты через `window.*` (`Boot`, `Launch`, `Views`, `Home`, `Sfx`, …).
- Модули — IIFE/`const X = (() => {…})()`; экранирование через локальный `esc()`.
- Дизайн — «сдержанная премиальность Sony»: тёмные фоны, мягкие градиенты, акценты без крикливости.
- Анимации — только `transform`/`opacity`; **обязательно** уважать `prefers-reduced-motion: reduce` (правила в конце каждого CSS-файла).
- Интерактив с клавиатуры и тача: `touch-controls.js` + обработчики `keydown` в gameboot/system.
- Кириллица в исходниках — UTF-8.
- Репозиторий общий для параллельных сессий — не откатывать чужие коммиты; `work/` не коммитить.

## 11. Итоговые цифры (на `fe7dbff`)

- **87 уникальных игр** (43 в `data.js` + 46 в `CATALOG_NEW`, без пересечений; `STORE_EXISTING` — 15, подмножество `data.js`).
- **23 JS-модуля**, **10 CSS-бандлов**.
- **53 shots + 47 covers** в `src/assets/store/`, 50 аватаров, 15 heroes, 15 covers, 16 logos.
- Бандл: 59 455 934 байта; `assets-inline.js` — 56.6 МБ, `gta.css` — 461 КБ.
- HEAD: `fe7dbff` (Pages `built`, remote == local).
