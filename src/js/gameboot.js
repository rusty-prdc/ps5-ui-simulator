/* ===== запуск игры: логотипы студии/издателя, меню игры, ошибка запуска ===== */
(function () {
  const LOGO_MAP = [
    [/rockstar/i, 'rockstar.svg'],
    [/insomniac/i, 'insomniac.png'],
    [/santa monica/i, 'santamonica.svg'],
    [/naughty dog/i, 'naughtydog.png'],
    [/cd projekt/i, 'cdpr.svg'],
    [/capcom/i, 'capcom.png'],
    [/team asobi/i, 'teamasobi.svg'],
    [/polyphony/i, 'polyphony.png'],
    [/mojang/i, 'mojang.svg'],
    [/epic games/i, 'epic.svg'],
    [/roblox/i, 'roblox.svg'],
    [/activision/i, 'activision.svg'],
    [/warner/i, 'wbgames.svg'],
    [/electronic arts|ea sports|ea vancouver|respawn/i, 'easports.svg'],
    [/playstation|sony interactive/i, 'playstation.svg']
  ];

  function logoFor(name) {
    if (!name) return '';
    for (let i = 0; i < LOGO_MAP.length; i++) {
      if (LOGO_MAP[i][0].test(name)) return 'assets/logos/' + LOGO_MAP[i][1];
    }
    return '';
  }

  const ERRS = ['CE-108255-1', 'CE-107880-4', 'CE-108262-9'];

  let root = null;
  let stage = null;
  let phase = null;
  let timers = [];
  let loadIntervals = [];
  let errIndex = 0;
  let lastSplashSrc = '';

  function clearTimers() {
    timers.forEach(t => clearTimeout(t));
    timers = [];
    loadIntervals.forEach(i => clearInterval(i));
    loadIntervals = [];
  }

  function ensureRoot() {
    if (root && document.body.contains(root)) return root;
    root = document.createElement('div');
    root.id = 'gb';
    root.className = 'gb';
    root.innerHTML = '<div class="gb__stage" id="gbStage"></div>';
    document.body.appendChild(root);
    stage = root.firstElementChild;
    root.addEventListener('click', onClick);
    return root;
  }

  function prefs(g) {
    state.gamePrefs = state.gamePrefs || {};
    if (!state.gamePrefs[g.id]) {
      state.gamePrefs[g.id] = { graphics: 'Качество', hdr: true, subs: true, lang: 'Русский', volume: 70 };
    }
    return state.gamePrefs[g.id];
  }

  function persist() {
    try { if (typeof save === 'function') save(); } catch (e) {}
  }

  const darkCache = new Map();
  function isDarkFlatLogo(src) {
    if (!src) return Promise.resolve(false);
    if (darkCache.has(src)) return Promise.resolve(darkCache.get(src));
    return new Promise(resolve => {
      const im = new Image();
      const done = v => { darkCache.set(src, v); resolve(v); };
      im.onload = () => {
        try {
          const c = document.createElement('canvas');
          c.width = 64; c.height = 64;
          const ctx = c.getContext('2d');
          ctx.drawImage(im, 0, 0, 64, 64);
          const d = ctx.getImageData(0, 0, 64, 64).data;
          let lum = 0, sat = 0, n = 0;
          for (let i = 0; i < d.length; i += 4) {
            if (d[i + 3] < 40) continue;
            const r = d[i] / 255, g = d[i + 1] / 255, b = d[i + 2] / 255;
            const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
            lum += 0.2126 * r + 0.7152 * g + 0.0722 * b;
            sat += mx > 0 ? (mx - mn) / mx : 0;
            n++;
          }
          if (!n) return done(false);
          done(lum / n < 0.4 && sat / n < 0.2);
        } catch (e) { done(false); }
      };
      im.onerror = () => done(false);
      im.src = src;
    });
  }

  function splashHtml(entry) {
    const src = entry.src ? assetUrl(entry.src) : '';
    const inner = src
      ? `<img class="gb-splash__logo" src="${src}" alt="${entry.name || ''}">`
      : `<div class="gb-splash__word">${entry.name || ''}</div>`;
    return `<div class="gb-splash">
      <div class="gb-splash__box">${inner}</div>
      <div class="gb-splash__bar"><i></i></div>
    </div>`;
  }

  function showOsLaunch(g) {
    clearTimers();
    phase = 'oslaunch';
    const hero = assetUrl(g.hero || g.cover || '');
    const dur = 2.6;
    stage.innerHTML = `<div class="gb-os">
      ${hero ? `<div class="gb-os__bg" style="background-image:url('${hero}')"></div>` : ''}
      <div class="gb-os__shade"></div>
      <div class="gb-os__badge"><i></i>Запуск</div>
      <div class="gb-os__clock"><b id="gbOsClock">00:00</b><span>Сеанс</span></div>
      <div class="gb-os__center">
        <p class="gb-os__kicker">${g.studio || ''}${g.genre ? ' · ' + g.genre : ''}</p>
        <h1 class="gb-os__title">${g.title}</h1>
        <p class="gb-os__sub">Загрузка сохранения и ресурсов…</p>
        <div class="gb-os__bar"><i style="animation-duration:${dur}s"></i></div>
      </div>
    </div>`;
    const clock = stage.querySelector('#gbOsClock');
    const started = Date.now();
    const iv = setInterval(() => {
      if (phase !== 'oslaunch') { clearInterval(iv); return; }
      const sec = Math.floor((Date.now() - started) / 1000);
      if (clock) clock.textContent = '00:' + String(sec).padStart(2, '0');
    }, 250);
    timers.push(setTimeout(() => {
      clearInterval(iv);
      if (phase === 'oslaunch') runSplash(g);
    }, dur * 1000));
  }

  function runSplash(g) {
    clearTimers();
    phase = 'splash';
    const seq = [];
    const studio = g.studio || '';
    const publisher = g.publisher || '';
    seq.push({ name: studio, src: logoFor(studio) });
    if (publisher && publisher !== studio) {
      const pubSrc = logoFor(publisher);
      if (pubSrc !== seq[0].src) seq.push({ name: publisher, src: pubSrc });
    }
    if (publisher === 'Sony Interactive Entertainment') {
      seq.push({ name: 'PlayStation Studios', src: 'assets/logos/playstation.svg' });
    }
    let i = 0;
    const step = () => {
      if (phase !== 'splash') return;
      if (i >= seq.length) { runLoading(g); return; }
      const entry = seq[i++];
      stage.innerHTML = splashHtml(entry);
      const el = stage.firstElementChild;
      const img = stage.querySelector('.gb-splash__logo');
      lastSplashSrc = entry.src || '';
      if (img) isDarkFlatLogo(img.src).then(dark => { if (dark && img.isConnected) img.classList.add('is-inv'); });
      requestAnimationFrame(() => el.classList.add('is-in'));
      timers.push(setTimeout(() => { if (el) el.classList.add('is-out'); }, 850));
      timers.push(setTimeout(step, 1100));
    };
    step();
  }

  function loadSeconds(g) {
    const size = Number(g.size) || 20;
    const year = Number(g.year) || 2022;
    const t = 62 + Math.min(26, Math.pow(size, 0.62) * 0.9) + (year >= 2024 ? 4 : 0);
    return Math.max(64, Math.min(94, t));
  }

  const STAGES = [
    [0, 'Проверка обновлений'],
    [18, 'Загрузка ресурсов'],
    [45, 'Компиляция шейдеров'],
    [75, 'Загрузка сохранения'],
    [92, 'Подготовка интерфейса']
  ];

  function isGtaStyle(g) {
    const id = (g && g.id) || '';
    return id === 'gta' || id === 'gta6'; /* San Andreas идёт по обычному запуску */
  }

  /* ======================================================================
     GTA-флоу: полный перенос grandtheftgta.com
     gta-loading → gta-cover (PLAY) → gta-studio (фильм) → gta-setup (7 шагов)
     → gta-prologue (opening) → gta-end (wasted) → showMenu
     ====================================================================== */
  const GTA_CDN = 'https://media.grandtheftgta.com/video';
  const GTA_VIDEO = {
    downloading: GTA_CDN + '/a317a0825c534e78/downloading-720.mp4',
    studio: GTA_CDN + '/e72d46765bb7b65c/studio-720.mp4',
    opening: 'assets/gta/opening-12s.mp4',
    wasted: 'assets/gta/wasted-720.mp4'
  };
  /* музыкальная тема игры: заставка и меню */
  let themeAudio = null;
  function startTheme(g) {
    stopTheme();
    try {
      const id = g && g.id ? g.id : '';
      const key = 'assets/audio/' + ({ gta: 'gta5' }[id] || id) + '.mp3';
      const src = (typeof ASSET_INLINE !== 'undefined' && ASSET_INLINE[key]) ? ASSET_INLINE[key] : '';
      if (!src) return;
      themeAudio = new Audio(src);
      themeAudio.loop = true;
      themeAudio.volume = 0.35;
      const p = themeAudio.play();
      if (p && p.catch) p.catch(() => {});
    } catch (e) {}
  }
  function stopTheme() {
    try { if (themeAudio) { themeAudio.pause(); themeAudio.src = ''; themeAudio = null; } } catch (e) {}
  }

  const GTA_STEPS = ['navigation', 'type', 'subtitles', 'brightness', 'finish', 'legal', 'terms'];
  const GTA_OPTIONS = {
    navigation: {
      title: 'Navigation Experience',
      items: ['Minimap (Dynamic)', 'Minimap & Compass (Dynamic)', 'Minimap Always On'],
      help: ['Minimap displays dynamically or on demand.', 'Compass and minimap display dynamically or on demand.', 'Minimap remains visible at all times.']
    },
    type: {
      title: 'UI Text Size', items: ['Small (Default)', 'Medium', 'Large', 'Largest'],
      help: ['Text and icons are balanced in size.', 'Text and icons are medium in size.', 'Some text is larger in size.', 'Some text is shown at its largest size.']
    },
    subtitles: {
      title: 'Subtitles', items: ['Off', 'Small (Default)', 'Medium', 'Large'],
      help: ['More options available in the Settings menu.', 'More options available in the Settings menu.', 'More options available in the Settings menu.', 'More options available in the Settings menu.']
    }
  };
  const GTA_DEFAULTS = { navigation: 0, type: 0, subtitles: 1, brightness: 15 };
  const GTA_SUB_SIZES = [23.5, 22.5, 32.5, 52];
  const GTA_STORAGE = 'ps5os_gta_setup_v1';
  const GTA_LEGAL_ROWS = ['Copyright', 'Photosensitivity Health Warning', 'Next'];
  const GTA_TERMS_ROWS = ['Privacy Policy', 'Terms of Use', 'Confirm'];
  const GTA_LEGAL_COPY = [
    'The Grand Theft Auto names and logos, characters, artwork and game footage are the property of Rockstar Games, Take-Two Interactive Software, Inc., or their respective licensors. All rights reserved.\n\nGrand Theft GTA is an independent browser port. It is unaffiliated with Rockstar Games and Take-Two Interactive.',
    'IMPORTANT HEALTH WARNING: READ BEFORE PLAYING\n\nA very small percentage of individuals may experience epileptic seizures when exposed to certain light patterns or flashing lights, including some of the visual effects that appear in certain video games. Symptoms may even be experienced by individuals with no history of epilepsy or photosensitivity.\n\nIf you or anyone in your family have an epileptic or photosensitivity condition, please consult your physician before playing.\n\nIf you experience any of the following symptoms while playing, immediately discontinue use and consult your physician before resuming play: dizziness, altered vision, eye or muscle twitches, loss of awareness, disorientation, any involuntary movement, or convulsions.',
    'Continue to the next screen.'
  ];
  const GTA_TERMS_COPY = [
    '<p>Last updated November 28, 2026</p><p>This policy describes how Grand Theft GTA handles information when you use this site. Your browser stores your preferred input method and any custom key bindings on this device.</p><p>Each visit receives a new random identifier. The site uses it to count page loads and to recognize repeated requests from the same visit.</p><p>Cloudflare delivers the site and its media. Your browser may cache these files for playback.</p>',
    '<p>Grand Theft GTA is an independent browser port. The Grand Theft Auto VI artwork, characters, logos and game footage shown here belong to Rockstar Games, Take-Two Interactive Software, Inc., or their respective licensors. All other trademarks and media belong to their respective owners.</p><p>The browser version may contain bugs. By selecting Confirm, you certify that you lawfully own a copy of Grand Theft Auto VI and agree to these Terms of Use.</p>',
    '<p>Confirm your selections to begin.</p>'
  ];
  // [elapsed seconds, completed percent] — кривая скачивания с сайта (60 с)
  const GTA_MILESTONES = [
    [0, 0], [3.4, 1], [7, 3], [10.5, 6], [13.3, 12], [15.8, 13],
    [19, 18], [22.3, 26], [24.8, 27], [29, 36], [32, 45], [34.6, 46],
    [39, 59], [42, 69], [44.4, 70], [49.2, 81], [52.1, 90], [55, 94],
    [57.3, 95], [59.1, 99], [60, 100]
  ];
  const GTA_DOWNLOAD_ASSETS = [
    'Compiled world shaders (.fxc)', 'Street collision bounds (.ybn)', 'Vehicle physics fragments (.yft)',
    'Engine audio wave packs (.awc)', 'Footstep and impact sounds (.awc)', 'Downtown map placements (.ymap)',
    'Building models and LODs (.ydr)', 'Road texture dictionaries (.ytd)', 'Vehicle handling data (handling.meta)',
    'Traffic paths (.ynd)', 'Pedestrian navigation meshes (.ynv)', 'Pedestrian animation clips (.ycd)',
    'Interior ambience wave packs (.awc)', 'Dialogue wave packs (.awc)', 'Distant skyline models (.ydr)'
  ];
  const GTA_READY_AT = 36;

  let gtaPrefs = Object.assign({}, GTA_DEFAULTS);
  let gtaStep = 0;
  let gtaRowActive = 0;
  let gtaWarnDeadline = 0;
  let gtaWarnRead = false;
  let gtaWarnTimer = null;
  let gtaPrivacyRead = false;
  let gtaTermsAccepted = false;
  let gtaPressPending = false;
  let gtaReady = false;
  let gtaFilmEl = null;
  let gtaFilmNext = null;
  let gtaIsV = false;
  let gtaSetOpen = false;
  let gtaSetTab = 0;
  let gtaSetRow = 0;
  let gtaSetVals = {};
  const GTA_SET_STORAGE = 'ps5os_gta_settings_v1';
  const GTA_SET_TABS = [
    { name: 'Game', rows: [
      { id: 'input', label: 'Input Method', items: ['Keyboard', 'Controller'], def: 0, help: 'Choose how you navigate menus and play the game.' },
      { id: 'aim', label: 'Aim Assist', items: ['Off', 'Weak', 'Strong'], def: 1, help: 'How much the game helps you stay on target.' },
      { id: 'camera', label: 'Camera Sensitivity', items: ['Low', 'Medium', 'High'], def: 1, help: 'How fast the camera moves when you look around.' }
    ] },
    { name: 'Display', rows: [
      { id: 'hud', label: 'HUD', items: ['Full', 'Minimal', 'Off'], def: 0, help: 'Amount of on-screen information during gameplay.' },
      { id: 'motion', label: 'Motion Blur', items: ['Off', 'On'], def: 1, help: 'Blur effect applied during fast camera movement.' },
      { id: 'grain', label: 'Film Grain', items: ['Off', 'On'], def: 0, help: 'Adds a cinematic grain overlay to cutscenes.' }
    ] },
    { name: 'Audio', rows: [
      { id: 'master', label: 'Master Volume', items: ['0', '10', '20', '30', '40', '50', '60', '70', '80', '90', '100'], def: 10, help: 'The overall volume of all audio.' },
      { id: 'music', label: 'Music Volume', items: ['0', '10', '20', '30', '40', '50', '60', '70', '80', '90', '100'], def: 8, help: 'Volume of licensed music and radio stations.' },
      { id: 'sfx', label: 'SFX Volume', items: ['0', '10', '20', '30', '40', '50', '60', '70', '80', '90', '100'], def: 10, help: 'Volume of effects, weapons and vehicles.' }
    ] },
    { name: 'Controls', rows: [
      { id: 'vibration', label: 'Vibration', items: ['Off', 'On'], def: 1, help: 'Controller vibration feedback.' },
      { id: 'invertY', label: 'Invert Vertical', items: ['Off', 'On'], def: 0, help: 'Invert the vertical camera look direction.' },
      { id: 'layout', label: 'Button Layout', items: ['Default', 'Alternate', 'Southpaw'], def: 0, help: 'Mapping of face buttons and triggers.' }
    ] }
  ];

  function gtaPctTimes() {
    const at = [0];
    for (let i = 1; i < GTA_MILESTONES.length; i++) {
      const s0 = GTA_MILESTONES[i - 1][0], prev = GTA_MILESTONES[i - 1][1];
      const s1 = GTA_MILESTONES[i][0], tgt = GTA_MILESTONES[i][1];
      for (let p = prev + 1; p <= tgt; p++) {
        at.push(1000 * (s0 + ((p - prev) / (tgt - prev)) * (s1 - s0)));
      }
    }
    return at;
  }

  function gtaLoadSettings() {
    try {
      const s = JSON.parse(localStorage.getItem(GTA_STORAGE));
      if (s && typeof s === 'object') {
        for (const k in GTA_DEFAULTS) {
          const max = k === 'brightness' ? 30 : GTA_OPTIONS[k].items.length - 1;
          if (Number.isInteger(s[k]) && s[k] >= 0 && s[k] <= max) gtaPrefs[k] = s[k];
        }
      }
    } catch (e) {}
  }

  function gtaStoreSettings() {
    try { localStorage.setItem(GTA_STORAGE, JSON.stringify(gtaPrefs)); } catch (e) {}
  }

  function applyGtaPrefs() {
    if (!root) return;
    root.style.setProperty('--text', [1, 7 / 6, 4 / 3, 5 / 3][gtaPrefs.type] || 1);
    root.style.setProperty('--gta-luma', (0.82 + 0.012 * gtaPrefs.brightness).toFixed(3));
    root.style.setProperty('--gta-caption-size', GTA_SUB_SIZES[gtaPrefs.subtitles] + 'px');
  }

  function clearGtaVideo() {
    if (gtaFilmEl) {
      try { gtaFilmEl.pause(); } catch (e) {}
      try { gtaFilmEl.removeAttribute('src'); gtaFilmEl.load(); } catch (e) {}
      gtaFilmEl = null;
    }
    gtaFilmNext = null;
    if (gtaWarnTimer) { clearTimeout(gtaWarnTimer); gtaWarnTimer = null; }
  }

  function gtaExit() {
    clearGtaVideo();
    showMenu(Launch.game);
  }

  /* ---------- стадия 1: загрузка ---------- */
  function startGtaLoading(g) {
    clearGtaVideo();
    if (window.Sfx) Sfx.loadLoop(false);
    phase = 'gta-loading';
    startTheme(g);
    gtaReady = false;
    gtaIsV = g.id === 'gta';
    const artHtml = gtaIsV
      ? `<img class="loading-art" src="assets/heroes/gta.jpg" alt=""><div class="gta-v-logo">Grand Theft Auto V</div>`
      : `<video class="loading-art" src="${GTA_VIDEO.downloading}" poster="assets/gta/downloading-still.webp" autoplay muted loop playsinline preload="auto"></video>
      <img class="download-logo" src="assets/gta/download-logo.png" alt="${g.title}">`;
    stage.innerHTML = `<div class="gta-load${gtaIsV ? ' is-v' : ''}" id="gtaLoad">
      ${artHtml}
      <div class="loading-progress" id="gtaHud">
        <div class="loading-caption"><i class="loading-spinner" aria-hidden="true"></i><span>Loading <span class="gta-percent" id="gtaPct">(0%)</span></span></div>
        <div class="download-actions">
          <p class="gta-detail" id="gtaDetail"></p>
          <button type="button" class="download-start" id="gtaStart" data-gta="start" hidden><span class="button-label">Start</span><kbd class="pc-key"><span>Enter ↵</span></kbd></button>
        </div>
        <span class="download-mark" id="gtaMark"><i aria-hidden="true"></i>Ready to start</span>
        <div class="loading-track" role="progressbar" aria-label="Loading" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" id="gtaTrack"><div id="gtaBar"></div></div>
      </div>
    </div>`;
    const loadBox = stage.querySelector('#gtaLoad');
    const art = stage.querySelector('video.loading-art');
    if (art) {
      gtaFilmEl = art;
      art.addEventListener('error', () => {
        if (loadBox) loadBox.classList.add('is-fallback');
        if (art.parentNode) art.remove();
        if (gtaFilmEl === art) gtaFilmEl = null;
      });
      const p = art.play();
      if (p && p.catch) p.catch(() => {});
    }
    if (gtaIsV) {
      /* ротация кадров GTA V во время загрузки (hero + скриншоты магазина) */
      const img = stage.querySelector('img.loading-art');
      const frames = ['assets/heroes/gta.jpg'].concat((g.screenshots || []).filter(s => s && s !== 'assets/heroes/gta.jpg'));
      const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (img && frames.length > 1 && !reduce) {
        let fi = 0;
        const rot = setInterval(() => {
          if (phase !== 'gta-loading') { clearInterval(rot); return; }
          fi = (fi + 1) % frames.length;
          img.src = assetUrl(frames[fi]);
          img.style.animation = 'none';
          void img.offsetWidth; /* перезапуск кроссфейда */
          img.style.animation = '';
        }, Math.max(4000, Math.round(60000 / frames.length)));
        loadIntervals.push(rot);
      }
    }
    const pctEl = stage.querySelector('#gtaPct');
    const bar = stage.querySelector('#gtaBar');
    const detail = stage.querySelector('#gtaDetail');
    const startBtn = stage.querySelector('#gtaStart');
    const hud = stage.querySelector('#gtaHud');
    const track = stage.querySelector('#gtaTrack');
    const at = gtaPctTimes();
    const started = Date.now();
    const len = GTA_DOWNLOAD_ASSETS.length;
    const iv = setInterval(() => {
      if (phase !== 'gta-loading') { clearInterval(iv); return; }
      const elapsed = Date.now() - started;
      let p = 0;
      while (p < 100 && at[p + 1] <= elapsed) p++;
      if (pctEl) pctEl.textContent = '(' + p + '%)';
      if (bar) bar.style.transform = 'scaleX(' + (p / 100) + ')';
      if (track) track.setAttribute('aria-valuenow', String(p));
      if (detail) detail.textContent = 'Downloading ' + GTA_DOWNLOAD_ASSETS[Math.min(len - 1, Math.floor((p / 100) * len))];
      if (p >= GTA_READY_AT && !gtaReady) {
        gtaReady = true;
        if (hud) hud.classList.add('is-ready');
        if (startBtn) startBtn.hidden = false;
      }
      if (p >= 100) {
        clearInterval(iv);
        timers.push(setTimeout(() => { if (phase === 'gta-loading') toGtaCover(); }, 900));
      }
    }, 100);
  }

  /* ---------- стадия 2: обложка + PLAY ---------- */
  function toGtaCover() {
    clearGtaVideo();
    phase = 'gta-cover';
    const coverSrc = gtaIsV ? 'assets/covers/gta.jpg' : 'assets/gta/cover.webp';
    const playLabel = gtaIsV ? 'PLAY GTA V' : 'PLAY GTGTA';
    stage.innerHTML = `<div class="gta-cover${gtaIsV ? ' is-v' : ''}">
      <img class="key-art" src="${coverSrc}" alt="">
      <div class="launch-strip">
        <span>${gtaIsV ? 'PlayStation 5 Edition' : 'Reverse-engineered browser port'}</span>
        <div class="launch-play">
          <button type="button" class="gta-play" data-gta="start"><span class="button-label">${playLabel}</span><kbd class="pc-key"><span>Enter ↵</span></kbd></button>
          <small class="gta-affil">Unaffiliated with Rockstar Games</small>
        </div>
      </div>
    </div>`;
    const b = stage.querySelector('.gta-play');
    if (b) b.focus({ preventScroll: true });
  }

  /* ---------- фильмы ---------- */
  function gtaPlayFilm(src, next) {
    clearGtaVideo();
    phase = 'gta-film';
    gtaFilmNext = next;
    const filmSrc = (typeof assetUrl === 'function') ? assetUrl(src) : src;
    stage.innerHTML = `<div class="gta-film"><video playsinline preload="auto" muted src="${filmSrc}"></video></div>`;
    const v = stage.querySelector('video');
    v.muted = true; /* звук фильма не глушит тему на iPhone */
    gtaFilmEl = v;
    const done = () => { const n = gtaFilmNext; gtaFilmNext = null; if (n) n(); };
    v.addEventListener('ended', done);
    v.addEventListener('error', done);
    const p = v.play();
    if (p && p.catch) p.catch(() => { try { v.muted = true; v.play().catch(() => {}); } catch (e) {} });
  }

  function toGtaStudio() {
    if (gtaIsV) { setupGta(0); return; }
    gtaPlayFilm(GTA_VIDEO.studio, () => setupGta(0));
  }

  /* ---------- стадия 4: меню setup ---------- */
  function gtaDpad(active) {
    const dirs = ['↑', '→', '↓', '←'];
    return '<i class="dpad" aria-hidden="true">' + dirs.map((d, i) =>
      '<b class="lobe lobe-' + i + (active.includes(d) ? ' lit' : '') + '"></b>').join('') + '</i>';
  }

  function gtaPrompt(name, label, hint) {
    return `<button type="button" class="prompt" data-gta="${name}"><span class="button-label">${label}</span><kbd class="pc-key"><span>${hint}</span></kbd></button>`;
  }

  function gtaRowDisabled(i) {
    const key = GTA_STEPS[gtaStep];
    if (key === 'legal') {
      if (i === 2) return !gtaWarnRead;
      return !!gtaWarnDeadline && i !== 1;
    }
    return key === 'terms' && i === 2 && !(gtaPrivacyRead && gtaTermsAccepted);
  }

  function gtaRowHtml(i, label, next, checked) {
    const dis = gtaRowDisabled(i);
    const cls = next ? 'next-row' : 'control-row';
    const active = gtaRowActive === i ? ' is-active' : '';
    const lock = (GTA_STEPS[gtaStep] === 'legal' && i === 0) ? '<i class="notice-lock" aria-hidden="true"></i>' : '';
    const press = checked === undefined ? '' : ` aria-pressed="${checked}"`;
    const box = checked === undefined ? '' : `<span aria-hidden="true" class="checkbox${checked ? ' checked' : ''}"></span>`;
    return `<button type="button" class="${cls}${active}" data-gta="row" data-i="${i}"${dis ? ' disabled' : ''}${press}${gtaRowActive === i ? ' aria-current="true"' : ''}>${box}${lock}<span class="row-label">${label}</span></button>`;
  }

  function gtaOptionScreen(key) {
    const d = GTA_OPTIONS[key];
    const v = gtaPrefs[key];
    const minimap = key === 'navigation' ? '<div class="minimap"><span class="map-pin">▲</span></div>' : '';
    const compass = (key === 'navigation' && v === 1)
      ? '<div class="compass" aria-hidden="true"><i class="compass-rail"></i><i class="compass-heading"></i><span class="compass-south">S</span><span class="compass-west">W</span></div>' : '';
    return compass +
      `<h1 class="title">${d.title}</h1><div class="choices">` +
      `<button type="button" class="arrow prev" data-gta="decrease" aria-label="Previous option"><b aria-hidden="true"></b></button>` +
      `<span class="choice-value">${d.items[v]}</span>` +
      `<button type="button" class="arrow" data-gta="increase" aria-label="Next option"><b aria-hidden="true"></b></button></div>` +
      `<div class="dots">${d.items.map((item, i) =>
        `<button type="button" class="dot" data-gta="option" data-i="${i}" aria-label="${item}" aria-pressed="${v === i}"></button>`).join('')}</div>` +
      minimap + `<p class="help">${d.help[v]}</p>`;
  }

  function gtaBrightnessScreen() {
    return `<img class="calibration" alt="Brightness calibration" draggable="false" src="assets/gta/calibration.svg">
      <section class="brightness-box"><h1 class="small-title">Brightness</h1><div class="range-panel">
      <label for="gtaBrightness" class="range-caption">Brightness Level <output id="gtaLevel">${gtaPrefs.brightness}</output></label>
      <input id="gtaBrightness" type="range" min="0" max="30" value="${gtaPrefs.brightness}"></div>
      <p>Adjust the value until the symbol is barely visible.</p></section>`;
  }

  function gtaFinishScreen() {
    return `<div class="finish-copy"><h1>FINISH SETUP?</h1>
      <p>The <strong>controls</strong> use the arrow keys to navigate and Enter to select.</p>
      <p>The UI and subtitles are <strong>customizable</strong> to suit your preferences.</p>
      <p>Explore <button type="button" class="inline-settings" data-gta="settings">settings <span class="inline-hint"><kbd class="pc-key"><span>F</span></kbd></span></button> before you begin, or <span class="prompt-phrase">press <span class="inline-hint"><kbd class="pc-key"><span>Enter ↵</span></kbd></span></span> to continue.</p></div>`;
  }

  function gtaReadingInner() {
    const key = GTA_STEPS[gtaStep];
    const isTerms = key === 'terms';
    const labels = isTerms ? GTA_TERMS_ROWS : GTA_LEGAL_ROWS;
    const copy = isTerms
      ? GTA_TERMS_COPY[gtaRowActive]
      : GTA_LEGAL_COPY[gtaRowActive].split('\n\n').map(p => `<p>${p}</p>`).join('');
    return `<h2 class="small-title">${labels[gtaRowActive]}</h2>${copy}`;
  }

  function gtaNoticeScreen() {
    const isTerms = GTA_STEPS[gtaStep] === 'terms';
    const labels = isTerms ? GTA_TERMS_ROWS : GTA_LEGAL_ROWS;
    const list = isTerms
      ? `<h2 class="section-title">Privacy policy</h2>${gtaRowHtml(0, 'I acknowledge that I have read and understand the Privacy Policy.', false, gtaPrivacyRead)}` +
        `<h2 class="section-title">Terms of use</h2>${gtaRowHtml(1, 'I have read and agree to the Terms of Use.', false, gtaTermsAccepted)}`
      : gtaRowHtml(0, labels[0]) + gtaRowHtml(1, labels[1]);
    return `<h1 class="legal-heading">${isTerms ? 'Terms & Policies' : 'Legal Notices'}</h1>` +
      `<div class="left-list">${list}${gtaRowHtml(2, labels[2], true)}</div>` +
      `<section class="reading"><h2 class="small-title">${labels[gtaRowActive]}</h2>${
        isTerms ? GTA_TERMS_COPY[gtaRowActive] : GTA_LEGAL_COPY[gtaRowActive].split('\n\n').map(p => `<p>${p}</p>`).join('')
      }</section>`;
  }

  function gtaActionBar(key) {
    const notice = key === 'legal' || key === 'terms';
    const confirm = gtaPrompt('continue', notice ? 'Select' : 'Continue', 'Enter ↵');
    const back = gtaStep ? gtaPrompt('back', 'Back', 'Esc') : '';
    const settings = key === 'finish' ? gtaPrompt('settings', 'Settings', 'F') : '';
    const calib = key === 'brightness'
      ? `<span class="brightness-adjust"><span class="button-label">Adjust</span><span class="direction-pair">${gtaDpad('←→')}` +
        `<button type="button" data-gta="decrease" aria-label="Decrease brightness"><kbd class="pc-key"><span>←</span></kbd></button>` +
        `<button type="button" data-gta="increase" aria-label="Increase brightness"><kbd class="pc-key"><span>→</span></kbd></button></span></span>` +
        gtaPrompt('reset', 'Restore default', 'R') : '';
    const timer = key === 'legal'
      ? `<span class="notice-timer"${gtaWarnDeadline ? '' : ' hidden'} role="timer"><span class="notice-seconds"></span><i class="loading-spinner" aria-hidden="true"></i></span>` : '';
    return `<div class="game-actions${key === 'brightness' ? ' stack' : ''}">${calib}${settings}${confirm}${back}${timer}</div>`;
  }

  function gtaRotateHtml() {
    return '<div class="gta-rotate">Поверните устройство горизонтально</div>';
  }

  function gtaSyncRotate() {
    const menu = document.getElementById('gtaMenu');
    if (!menu) return;
    const landscape = window.matchMedia('(orientation: landscape)').matches;
    menu.classList.toggle('is-rotate-ok', landscape);
  }

  /* safe-area (notch / home indicator / панели Safari) — проба env() через элемент */
  let saProbe = null;
  function gtaSafeInsets() {
    if (!saProbe) {
      saProbe = document.createElement('div');
      saProbe.setAttribute('aria-hidden', 'true');
      saProbe.style.cssText = 'position:absolute;left:-9999px;top:0;visibility:hidden;pointer-events:none;' +
        'padding-top:env(safe-area-inset-top,0px);padding-right:env(safe-area-inset-right,0px);' +
        'padding-bottom:env(safe-area-inset-bottom,0px);padding-left:env(safe-area-inset-left,0px)';
      document.body.appendChild(saProbe);
    }
    const cs = getComputedStyle(saProbe);
    const v = p => parseFloat(cs[p]) || 0;
    return { top: v('paddingTop'), right: v('paddingRight'), bottom: v('paddingBottom'), left: v('paddingLeft') };
  }

  function gtaUpdateScale() {
    const menu = document.getElementById('gtaMenu');
    if (!menu) return;
    const sa = gtaSafeInsets();
    const W = window.innerWidth, H = window.innerHeight;
    const vv = window.visualViewport;
    const visW = vv ? vv.width : W;
    const visH = vv ? vv.height : H;
    const x0 = sa.left;
    const x1 = Math.min(W - sa.right, visW);
    const y0 = sa.top;
    const y1 = Math.min(H - sa.bottom, visH);
    const availW = Math.max(320, x1 - x0);
    const availH = Math.max(240, y1 - y0);
    menu.style.setProperty('--gta-scale', Math.min(availW / 1920, availH / 1080));
    menu.style.setProperty('--gta-dx', ((x0 + x1) - W) / 2 + 'px');
    menu.style.setProperty('--gta-dy', ((y0 + y1) - H) / 2 + 'px');
  }

  function syncGtaBrightness() {
    const menu = document.getElementById('gtaMenu');
    if (!menu) return;
    const r = menu.querySelector('#gtaBrightness');
    if (!r) return;
    r.value = gtaPrefs.brightness;
    r.style.setProperty('--fill', (gtaPrefs.brightness / 30 * 100) + '%');
    const out = menu.querySelector('#gtaLevel');
    if (out) out.textContent = gtaPrefs.brightness;
    const cal = menu.querySelector('.calibration');
    if (cal) cal.style.filter = 'brightness(' + Math.pow(2, (gtaPrefs.brightness - 15) / 4) + ')';
    const reset = menu.querySelector('[data-gta="reset"]');
    if (reset) reset.disabled = gtaPrefs.brightness === GTA_DEFAULTS.brightness;
  }

  function syncGtaNotice() {
    const menu = document.getElementById('gtaMenu');
    if (!menu) return;
    menu.querySelectorAll('[data-gta="row"]').forEach(b => {
      b.disabled = gtaRowDisabled(Number(b.dataset.i));
    });
    const t = menu.querySelector('.notice-timer');
    if (t) t.hidden = !gtaWarnDeadline;
  }

  function renderGtaMenu() {
    const menu = document.getElementById('gtaMenu');
    if (!menu) return;
    const key = GTA_STEPS[gtaStep];
    menu.dataset.page = key;
    menu.dataset.theme = gtaIsV ? 'v' : (({ finish: 'pool', legal: 'boulevard', terms: 'waterway' })[key] || 'violet');
    const content = GTA_OPTIONS[key] ? gtaOptionScreen(key)
      : key === 'brightness' ? gtaBrightnessScreen()
      : key === 'finish' ? gtaFinishScreen()
      : gtaNoticeScreen();
    const progress = (key === 'legal' && !gtaWarnRead && !gtaWarnDeadline) ? '<i class="notice-progress" aria-hidden="true"></i>' : '';
    menu.innerHTML = gtaRotateHtml() + `<div class="menu-layout">${content}${gtaActionBar(key)}</div>` + progress;
    gtaUpdateScale();
    gtaSyncRotate();
    if (key === 'brightness') {
      syncGtaBrightness();
      const r = menu.querySelector('#gtaBrightness');
      if (r) r.addEventListener('input', e => {
        gtaPrefs.brightness = Number(e.target.value);
        applyGtaPrefs();
        syncGtaBrightness();
      });
    }
    const focusEl = menu.querySelector('.prompt[data-gta="continue"]') || menu.querySelector('[data-gta="row"]');
    if (focusEl) focusEl.focus({ preventScroll: true });
  }

  function setupGta(index) {
    clearGtaVideo();
    phase = 'gta-setup';
    gtaStep = index;
    gtaRowActive = 0;
    gtaPressPending = false;
    if (!document.getElementById('gtaMenu')) {
      stage.innerHTML = '<div class="gta-menu" id="gtaMenu"></div>';
    }
    renderGtaMenu();
  }

  function gtaFocusRow(i) {
    if (gtaRowDisabled(i) || gtaPressPending) return;
    gtaRowActive = i;
    const menu = document.getElementById('gtaMenu');
    if (!menu) return;
    menu.querySelectorAll('[data-gta="row"]').forEach(b => {
      const idx = Number(b.dataset.i);
      b.classList.toggle('is-active', idx === i);
      if (idx === i) b.setAttribute('aria-current', 'true');
      else b.removeAttribute('aria-current');
    });
    const reading = menu.querySelector('.reading');
    if (reading) reading.innerHTML = gtaReadingInner();
  }

  function gtaTickWarning() {
    if (!gtaWarnDeadline || phase !== 'gta-setup' || GTA_STEPS[gtaStep] !== 'legal') return;
    const rem = gtaWarnDeadline - performance.now();
    const s = Math.ceil(rem / 1000);
    if (s > 0) {
      const el = document.querySelector('#gtaMenu .notice-seconds');
      if (el) el.textContent = s;
      gtaWarnTimer = setTimeout(gtaTickWarning, Math.ceil(rem - (s - 1) * 1000));
    } else {
      gtaWarnDeadline = 0;
      gtaWarnRead = true;
      syncGtaNotice();
      gtaFocusRow(2);
    }
  }

  function gtaCommit(next) {
    if (gtaPressPending) return;
    gtaPressPending = true;
    timers.push(setTimeout(() => { gtaPressPending = false; next(); }, 140));
  }

  function gtaTransitionTo(index) {
    if (gtaPressPending) return;
    gtaPressPending = true;
    const menu = document.getElementById('gtaMenu');
    const curtain = document.createElement('div');
    curtain.className = 'notice-transition';
    curtain.setAttribute('aria-hidden', 'true');
    stage.appendChild(curtain);
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    timers.push(setTimeout(() => {
      setupGta(index);
      gtaPressPending = false;
      curtain.style.transition = 'opacity .25s ease';
      curtain.style.opacity = '0';
      timers.push(setTimeout(() => { if (curtain.parentNode) curtain.remove(); }, 300));
    }, reduce ? 0 : 280));
  }

  function gtaSelectRow(i) {
    const key = GTA_STEPS[gtaStep];
    if (gtaRowDisabled(i) || gtaPressPending || gtaWarnDeadline) return;
    if (i === 2) {
      gtaFocusRow(i);
      if (key === 'legal') gtaTransitionTo(gtaStep + 1);
      else gtaCommit(gtaStartPrologue);
      return;
    }
    if (key === 'legal') {
      if (gtaWarnRead) { gtaFocusRow(Math.min(i + 1, 2)); return; }
      gtaFocusRow(1);
      gtaWarnDeadline = performance.now() + 5000;
      const menu = document.getElementById('gtaMenu');
      const prog = menu && menu.querySelector('.notice-progress');
      if (prog) prog.remove();
      syncGtaNotice();
      gtaTickWarning();
      return;
    }
    const checked = i === 0 ? !gtaPrivacyRead : !gtaTermsAccepted;
    if (i === 0) gtaPrivacyRead = checked;
    else gtaTermsAccepted = checked;
    const menu = document.getElementById('gtaMenu');
    const btn = menu && menu.querySelector('[data-gta="row"][data-i="' + i + '"]');
    if (btn) {
      btn.setAttribute('aria-pressed', String(checked));
      const box = btn.querySelector('.checkbox');
      if (box) box.classList.toggle('checked', checked);
    }
    syncGtaNotice();
    let next = i;
    if (checked) next = (gtaPrivacyRead && gtaTermsAccepted) ? 2 : 1 - i;
    gtaFocusRow(next);
  }

  function gtaChangeValue(dir) {
    const key = GTA_STEPS[gtaStep];
    if (GTA_OPTIONS[key]) {
      const n = GTA_OPTIONS[key].items.length;
      gtaPrefs[key] = (gtaPrefs[key] + dir + n) % n;
      renderGtaMenu();
    } else if (key === 'brightness') {
      const next = Math.max(0, Math.min(30, gtaPrefs.brightness + dir));
      if (next === gtaPrefs.brightness) return;
      gtaPrefs.brightness = next;
      applyGtaPrefs();
      syncGtaBrightness();
    } else if (key === 'legal' || key === 'terms') {
      let next = (gtaRowActive + dir + 3) % 3;
      while (gtaRowDisabled(next)) next = (next + dir + 3) % 3;
      gtaFocusRow(next);
    }
  }

  function gtaAdvance() {
    if (gtaPressPending) return;
    const key = GTA_STEPS[gtaStep];
    if (key === 'legal' || key === 'terms') { gtaSelectRow(gtaRowActive); return; }
    if (gtaStep < GTA_STEPS.length - 1) setupGta(gtaStep + 1);
  }

  function gtaBack() {
    if (GTA_STEPS[gtaStep] === 'legal' && gtaWarnDeadline) return;
    if (gtaStep > 0) setupGta(gtaStep - 1);
    else gtaExit();
  }

  function gtaStartPrologue() {
    gtaStoreSettings();
    if (gtaIsV) { showMenu(Launch.game); return; }
    gtaPlayFilm(GTA_VIDEO.opening, () => {
      gtaPlayFilm(GTA_VIDEO.wasted, () => showMenu(Launch.game));
    });
  }

  /* ---------- экран настроек (Settings, кнопка F на finish) ---------- */
  function gtaSetLoad() {
    gtaSetVals = {};
    try {
      const s = JSON.parse(localStorage.getItem(GTA_SET_STORAGE));
      if (s && typeof s === 'object') gtaSetVals = s;
    } catch (e) {}
  }

  function gtaSetSave() {
    try { localStorage.setItem(GTA_SET_STORAGE, JSON.stringify(gtaSetVals)); } catch (e) {}
  }

  function gtaSetVal(tab, row) {
    const r = GTA_SET_TABS[tab].rows[row];
    const v = gtaSetVals[r.id];
    return Number.isInteger(v) && v >= 0 && v < r.items.length ? v : r.def;
  }

  function renderGtaSettings() {
    const menu = document.getElementById('gtaMenu');
    if (!menu) return;
    menu.dataset.page = 'settings';
    menu.dataset.theme = gtaIsV ? 'v' : 'violet';
    const tabs = GTA_SET_TABS.map((t, i) =>
      `<button type="button" class="set-tab${i === gtaSetTab ? ' is-active' : ''}" data-gta="settab" data-i="${i}"${i === gtaSetTab ? ' aria-current="true"' : ''}>${t.name}</button>`).join('');
    const rows = GTA_SET_TABS[gtaSetTab].rows.map((r, i) => {
      const active = i === gtaSetRow ? ' is-active' : '';
      return `<button type="button" class="control-row${active}" data-gta="setrow" data-i="${i}"${gtaSetRow === i ? ' aria-current="true"' : ''}>` +
        `<span class="row-label">${r.label}</span><span class="set-value">${r.items[gtaSetVal(gtaSetTab, i)]}</span></button>`;
    }).join('');
    const cur = GTA_SET_TABS[gtaSetTab].rows[gtaSetRow];
    menu.innerHTML = gtaRotateHtml() +
      `<div class="menu-layout">
        <h1 class="legal-heading">Settings</h1>
        <div class="set-tabs">${tabs}</div>
        <div class="left-list set-list">${rows}</div>
        <section class="reading"><h2 class="small-title">${cur.label}</h2><p>${cur.help}</p></section>
        <div class="game-actions">${gtaPrompt('setback', 'Back', 'Esc')}</div>
      </div>`;
    gtaUpdateScale();
    gtaSyncRotate();
    const focusEl = menu.querySelector('.control-row.is-active');
    if (focusEl) focusEl.focus({ preventScroll: true });
  }

  function gtaSetChange(dir) {
    const r = GTA_SET_TABS[gtaSetTab].rows[gtaSetRow];
    const n = r.items.length;
    const cur = gtaSetVal(gtaSetTab, gtaSetRow);
    gtaSetVals[r.id] = (cur + dir + n) % n;
    gtaSetSave();
    renderGtaSettings();
  }

  function gtaSettingsKey(k) {
    const rows = GTA_SET_TABS[gtaSetTab].rows;
    if (k === 'Escape' || k === 'f' || k === 'F') { closeGtaSettings(); return; }
    if (k === 'ArrowUp' || k === 'ArrowLeft') {
      if (k === 'ArrowUp') { gtaSetRow = (gtaSetRow - 1 + rows.length) % rows.length; renderGtaSettings(); }
      else gtaSetChange(-1);
    } else if (k === 'ArrowDown' || k === 'ArrowRight') {
      if (k === 'ArrowDown') { gtaSetRow = (gtaSetRow + 1) % rows.length; renderGtaSettings(); }
      else gtaSetChange(1);
    } else if (k === 'Enter' || k === ' ') gtaSetChange(1);
    else if (k === 'q' || k === 'Q') { gtaSetTab = (gtaSetTab - 1 + GTA_SET_TABS.length) % GTA_SET_TABS.length; gtaSetRow = 0; renderGtaSettings(); }
    else if (k === 'e' || k === 'E') { gtaSetTab = (gtaSetTab + 1) % GTA_SET_TABS.length; gtaSetRow = 0; renderGtaSettings(); }
    else if (k === 'r' || k === 'R') {
      const r = GTA_SET_TABS[gtaSetTab].rows[gtaSetRow];
      gtaSetVals[r.id] = r.def;
      gtaSetSave();
      renderGtaSettings();
    }
  }

  function openGtaSettings() {
    gtaSetOpen = true;
    gtaSetLoad();
    gtaSetTab = 0;
    gtaSetRow = 0;
    renderGtaSettings();
  }

  function closeGtaSettings() {
    gtaSetOpen = false;
    renderGtaMenu();
  }

  function gtaAction(name, el) {
    if (phase === 'gta-loading' || phase === 'gta-cover') {
      if (name === 'start') {
        if (phase === 'gta-loading') { if (gtaReady) toGtaCover(); }
        else toGtaStudio();
      }
      return;
    }
    if (phase !== 'gta-setup') return;
    if (gtaSetOpen) {
      if (name === 'setback') closeGtaSettings();
      else if (name === 'settab') { gtaSetTab = Number(el.dataset.i); gtaSetRow = 0; renderGtaSettings(); }
      else if (name === 'setrow') { gtaSetRow = Number(el.dataset.i); renderGtaSettings(); }
      return;
    }
    const key = GTA_STEPS[gtaStep];
    if (name === 'continue') gtaAdvance();
    else if (name === 'back') gtaBack();
    else if (name === 'settings') openGtaSettings();
    else if (name === 'reset' && key === 'brightness') {
      gtaPrefs.brightness = GTA_DEFAULTS.brightness;
      applyGtaPrefs();
      syncGtaBrightness();
    }
    else if (name === 'decrease') gtaChangeValue(-1);
    else if (name === 'increase') gtaChangeValue(1);
    else if (name === 'row') gtaSelectRow(Number(el.dataset.i));
    else if (name === 'option') { gtaPrefs[key] = Number(el.dataset.i); renderGtaMenu(); }
  }

  function gtaKey(e) {
    if (e.repeat && ['Enter', ' ', 'Escape', 'f', 'F', 'r', 'R'].includes(e.key)) return;
    const k = e.key;
    if (k === 'Escape') {
      if (gtaSetOpen) { closeGtaSettings(); return; }
      if (phase === 'gta-setup') gtaBack();
      else gtaExit();
      return;
    }
    if (phase === 'gta-loading') {
      if ((k === 'Enter' || k === ' ') && gtaReady) toGtaCover();
      return;
    }
    if (phase === 'gta-cover') {
      if (k === 'Enter' || k === ' ') toGtaStudio();
      return;
    }
    if (phase === 'gta-film') return;
    if (phase === 'gta-setup') {
      if (gtaSetOpen) { gtaSettingsKey(k); return; }
      if (k === 'Enter' || k === ' ') gtaAction('continue');
      else if (k === 'ArrowUp' || k === 'ArrowLeft') gtaAction('decrease');
      else if (k === 'ArrowDown' || k === 'ArrowRight') gtaAction('increase');
      else if (k === 'f' || k === 'F') gtaAction('settings');
      else if (k === 'r' || k === 'R') gtaAction('reset');
    }
  }

  function gtaClick(e) {
    const el = e.target.closest('[data-gta]');
    if (el) { gtaAction(el.dataset.gta, el); return; }
  }

  function startGtaFlow(g) {
    gtaLoadSettings();
    applyGtaPrefs();
    startGtaLoading(g);
  }

  /* --- уникальная загрузка каждой игры --- */
  function loadShots(g) {
    const list = [];
    const push = (s) => { if (s && list.indexOf(s) < 0) list.push(s); };
    push(g.hero);
    if (Array.isArray(g.screenshots)) g.screenshots.forEach(push);
    push(g.cover);
    return list.slice(0, 4);
  }

  const LOAD_STAGE_POOLS = {
    sport: ['Проверка лицензий', 'Загрузка составов', 'Тактические схемы', 'Стадион и погода', 'Синхронизация данных', 'Подготовка матча'],
    shooter: ['Проверка обновлений', 'Компиляция шейдеров', 'Загрузка арсенала', 'Балансировка оружия', 'Подготовка карт', 'Загрузка сохранения'],
    racing: ['Проверка обновлений', 'Загрузка трасс', 'Настройка транспорта', 'Погода и покрытие', 'Тюнинг и настройки', 'Подготовка заезда'],
    rpg: ['Проверка обновлений', 'Загрузка мира', 'Квесты и диалоги', 'Инвентарь и крафт', 'Погода и время суток', 'Загрузка сохранения'],
    action: ['Проверка обновлений', 'Загрузка ресурсов', 'Анимации персонажей', 'Физика окружения', 'Катсцены и озвучка', 'Подготовка интерфейса'],
    generic: ['Проверка обновлений', 'Загрузка ресурсов', 'Компиляция шейдеров', 'Загрузка сохранения', 'Подготовка интерфейса']
  };

  const LOAD_TIPS = [
    'Снимок экрана сохраняется в Медиа-галерею по кнопке Create.',
    'Друзья могут присоединиться к Party прямо во время игры.',
    'Адаптивные триггеры DualSense реагируют на силу нажатия.',
    'Трофеи синхронизируются с профилем PlayStation автоматически.',
    'Кнопка PS и свайп вниз — быстрый переход к приложениям.',
    'В настройках игры можно включить режим производительности.',
    'Голосовой чат Party работает даже в одиночных играх.'
  ];

  function hashId(s) {
    let seed = 7;
    const str = String(s || '');
    for (let i = 0; i < str.length; i++) seed = (seed * 31 + str.charCodeAt(i)) >>> 0;
    return seed;
  }

  function loadStages(g) {
    const genre = String(g.genre || '').toLowerCase();
    let pool = LOAD_STAGE_POOLS.generic;
    if (/спорт|футбол|баскет|хоккей/.test(genre)) pool = LOAD_STAGE_POOLS.sport;
    else if (/шутер|стратег/.test(genre)) pool = LOAD_STAGE_POOLS.shooter;
    else if (/гонк|рейсинг|авторалли/.test(genre)) pool = LOAD_STAGE_POOLS.racing;
    else if (/рпг|ролев|фэнтези|fantasy/.test(genre)) pool = LOAD_STAGE_POOLS.rpg;
    else if (/экшен|открытый мир|приключ/.test(genre)) pool = LOAD_STAGE_POOLS.action;
    const shift = pool.length > 1 ? hashId(g.id || g.title) % (pool.length - 1) : 0;
    const stages = pool.slice(shift).concat(pool.slice(0, shift));
    return stages.map((label, i) => [Math.round((i / stages.length) * 94), label]);
  }

  /* детерминированная «рваная» кривая прогресса — у каждой игры своя */
  function loadWaypoints(id) {
    let seed = hashId(id) || 1;
    const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
    const pts = [{ t: 0, p: 0 }];
    let t = 0, p = 0;
    while (t < 1) {
      t = Math.min(1, t + 0.1 + rnd() * 0.16);
      p = t >= 1 ? 100 : Math.min(97, p + 8 + rnd() * 20);
      pts.push({ t, p });
    }
    pts[pts.length - 1] = { t: 1, p: 100 };
    return pts;
  }

  function curveAt(pts, t) {
    for (let i = 1; i < pts.length; i++) {
      if (t <= pts[i].t) {
        const a = pts[i - 1], b = pts[i];
        const k = (t - a.t) / Math.max(1e-6, b.t - a.t);
        return a.p + (b.p - a.p) * k;
      }
    }
    return 100;
  }

  function loadTips(g) {
    const seed = hashId(g.id || g.title) % LOAD_TIPS.length;
    const pool = LOAD_TIPS.slice(seed).concat(LOAD_TIPS.slice(0, seed));
    if (g.desc) pool.push(g.desc);
    if (Array.isArray(g.features) && g.features.length) pool.push('Особенности: ' + g.features.slice(0, 3).join(' · '));
    return pool;
  }

  function runLoading(g, overrideDur, next) {
    clearTimers();
    if (!overrideDur && isGtaStyle(g)) { startGtaFlow(g); return; }
    phase = 'loading';
    startTheme(g);
    const dur = overrideDur || loadSeconds(g);
    const shots = loadShots(g);
    const stages = loadStages(g);
    const tips = loadTips(g);
    const accent = g.accent || '#7db4ff';
    let logo = assetUrl(g.logo || '');
    if (g.logo && g.logo === lastSplashSrc) logo = '';
    const pts = loadWaypoints(g.id || g.title);
    const fast = Boolean(overrideDur);
    stage.innerHTML = `<div class="gb-load" id="gbLoad" style="--load-accent:${accent}">
      <div class="gb-load__shots">${shots.map((s, i) => `<div class="gb-load__shot${i ? '' : ' is-on'}" style="background-image:url('${assetUrl(s)}')"></div>`).join('')}</div>
      <div class="gb-load__scrim"></div>
      <div class="gb-load__inner">
        ${logo ? `<img class="gb-load__logo" src="${logo}" alt="">` : `<div class="gb-load__title">${g.title}</div>`}
        <div class="gb-load__studio">${g.studio || g.publisher || g.title}</div>
      </div>
      <div class="gb-load__foot">
        <p class="gb-load__tip" id="gbTip"><b>Совет</b>${tips[0]}</p>
        <div class="gb-load__bar"><i id="gbBar"></i></div>
        <div class="gb-load__meta">
          <span class="gb-load__stage" id="gbStage">${stages[0][1]}</span>
          <span class="gb-load__pct" id="gbPct">0%</span>
        </div>
      </div>
    </div>`;
    const pctEl = stage.querySelector('#gbPct');
    const barEl = stage.querySelector('#gbBar');
    const stageEl = stage.querySelector('#gbStage');
    const tipEl = stage.querySelector('#gbTip');
    const shotEls = stage.querySelectorAll('.gb-load__shot');
    const started = Date.now();
    const iv = setInterval(() => {
      if (phase !== 'loading') { clearInterval(iv); return; }
      const t = Math.min(1, (Date.now() - started) / (dur * 1000));
      const p = Math.round(curveAt(pts, t));
      if (pctEl) pctEl.textContent = p + '%';
      if (barEl) barEl.style.transform = 'scaleX(' + (p / 100) + ')';
      if (stageEl) {
        let name = stages[0][1];
        for (let k = 0; k < stages.length; k++) if (p >= stages[k][0]) name = stages[k][1];
        if (stageEl.textContent !== name) stageEl.textContent = name;
      }
    }, 120);
    timers.push(setTimeout(() => {
      clearInterval(iv);
      if (phase === 'loading') { if (next) next(); else showMenu(g); }
    }, dur * 1000 + 200));
    if (!fast && shotEls.length > 1) {
      let si = 0;
      loadIntervals.push(setInterval(() => {
        if (phase !== 'loading') return;
        shotEls[si].classList.remove('is-on');
        si = (si + 1) % shotEls.length;
        shotEls[si].classList.add('is-on');
      }, 3600));
    }
    if (!fast && tipEl && tips.length > 1) {
      let ti = 0;
      loadIntervals.push(setInterval(() => {
        if (phase !== 'loading') return;
        ti = (ti + 1) % tips.length;
        tipEl.classList.add('is-out');
        timers.push(setTimeout(() => {
          tipEl.innerHTML = '<b>Совет</b>' + tips[ti];
          tipEl.classList.remove('is-out');
        }, 380));
      }, 5400));
    }
    if (!fast && window.Sfx) Sfx.loadLoop(true);
  }

  function showMenu(g) {
    if (!g) return;
    clearTimers();
    if (window.Sfx) Sfx.loadLoop(false);
    phase = 'menu';
    /* первый трофей игры — поп-ап через 8 секунд */
    if (window.Notify && g.trophies && g.trophies.total && !(state.trophyShown && state.trophyShown[g.id])) {
      timers.push(setTimeout(() => {
        if (phase !== 'menu') return;
        state.trophyShown = state.trophyShown || {};
        state.trophyShown[g.id] = true;
        state.trophies = state.trophies || {};
        state.trophies[g.id] = Math.min(g.trophies.total, (state.trophies[g.id] || 0) + 1);
        Notify.trophy('Первый трофей', g.title);
        if (window.save) save();
      }, 8000));
    }
    const hero = assetUrl(g.hero || g.cover || '');
    const logo = assetUrl(g.logo || '');
    const slides = Array.isArray(g.slides) ? g.slides.filter(Boolean) : [];
    const slidesHTML = slides.length > 1
      ? `<div class="gb-menu__slides" id="gbSlides"><div class="gb-slide is-on"><img src="${assetUrl(slides[0])}" alt="" decoding="async" draggable="false"></div><div class="gb-slide"><img src="${assetUrl(slides[1])}" alt="" decoding="async" draggable="false"></div></div>`
      : '';
    stage.innerHTML = `<div class="gb-menu" id="gbMenu">
      <div class="gb-menu__bg"${hero ? ` style="background-image:url('${hero}')"` : ''}></div>
      ${slidesHTML}
      <div class="gb-menu__scrim"></div>
      <div class="gb-menu__head">
        ${logo ? `<img class="gb-menu__logo" src="${logo}" alt="${g.title}">` : `<h1 class="gb-menu__title">${g.title}</h1>`}
      </div>
      <nav class="gb-menu__items" aria-label="Главное меню игры">
        <button class="gb-item" data-gb="play">Играть</button>
        <button class="gb-item" data-gb="settings">Настройки</button>
        <button class="gb-item" data-gb="extra">Дополнительно</button>
        <button class="gb-item" data-gb="quit">Выход</button>
      </nav>
      <div class="gb-menu__foot">
        <span>${g.studio || ''}${g.publisher && g.publisher !== g.studio ? ' · ' + g.publisher : ''}</span>
        <span>v${g.version || '1.00'}${g.year ? ' · ' + g.year : ''}</span>
      </div>
    </div>`;
    if (slides.length > 1) {
      let idx = 0;
      slides.forEach(src => { const pre = new Image(); pre.src = assetUrl(src); });
      timers.push(setInterval(() => {
        const box = document.getElementById('gbSlides');
        if (!box) return;
        const on = box.querySelector('.gb-slide.is-on');
        const off = box.querySelector('.gb-slide:not(.is-on)');
        if (!on || !off) return;
        idx = (idx + 1) % slides.length;
        const img = off.querySelector('img');
        if (img) img.src = assetUrl(slides[idx]);
        off.classList.add('is-on');
        on.classList.remove('is-on');
      }, 5000));
    }
    timers.push(setTimeout(() => {
      const first = root.querySelector('.gb-item');
      if (first) first.focus({ preventScroll: true });
    }, 80));
  }

  function showError(g) {
    clearTimers();
    phase = 'error';
    const code = ERRS[errIndex % ERRS.length];
    stage.innerHTML = `<div class="gb-err">
      <div class="gb-err__icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7.6v5.6"/><path d="M12 16.6h.01"/></svg></div>
      <h2 class="gb-err__title">Не удалось запустить игру</h2>
      <p class="gb-err__text">Приложение ${g.title} завершилось с ошибкой. Данные сохранения не повреждены.</p>
      <div class="gb-err__code">${code}</div>
      <div class="gb-err__actions">
        <button class="gb-btn gb-btn--primary" data-gb="retry">Повторить</button>
        <button class="gb-btn" data-gb="quit">Закрыть приложение</button>
      </div>
    </div>`;
    timers.push(setTimeout(() => {
      const b = root.querySelector('[data-gb="retry"]');
      if (b) b.focus({ preventScroll: true });
    }, 80));
  }

  function row(label, value, key) {
    return `<button class="gb-row" data-gb-set="${key}">
      <span class="gb-row__label">${label}</span>
      <span class="gb-row__value">${value}</span>
    </button>`;
  }

  function showSettings(g) {
    clearTimers();
    phase = 'settings';
    const p = prefs(g);
    stage.innerHTML = `<div class="gb-panel" id="gbPanel">
      <header class="gb-panel__head">
        <h2>Настройки</h2>
        <span>${g.title}</span>
      </header>
      <div class="gb-panel__body">
        ${row('Режим графики', p.graphics, 'graphics')}
        ${row('HDR', p.hdr ? 'Вкл' : 'Выкл', 'hdr')}
        ${row('Субтитры', p.subs ? 'Вкл' : 'Выкл', 'subs')}
        ${row('Язык интерфейса', p.lang, 'lang')}
        ${row('Громкость музыки', p.volume + '%', 'volume')}
      </div>
      <footer class="gb-panel__foot">
        <button class="gb-btn" data-gb="back">Назад</button>
      </footer>
    </div>`;
    timers.push(setTimeout(() => {
      const b = root.querySelector('[data-gb-set]') || root.querySelector('[data-gb="back"]');
      if (b) b.focus({ preventScroll: true });
    }, 80));
  }

  function showAbout(g) {
    clearTimers();
    phase = 'about';
    const cover = assetUrl(g.cover || '');
    stage.innerHTML = `<div class="gb-panel gb-panel--about" id="gbPanel">
      <header class="gb-panel__head">
        <h2>Дополнительно</h2>
        <span>${g.title}</span>
      </header>
      <div class="gb-panel__body gb-about">
        ${cover ? `<img class="gb-about__cover" src="${cover}" alt="">` : ''}
        <div class="gb-about__info">
          <p><b>Студия:</b> ${g.studio || '—'}</p>
          <p><b>Издатель:</b> ${g.publisher || '—'}</p>
          <p><b>Жанр:</b> ${g.genre || '—'}</p>
          <p><b>Год:</b> ${g.year || '—'}</p>
          <p><b>Размер:</b> ${g.size || 0} ГБ</p>
          <p><b>Версия:</b> ${g.version || '1.00'}</p>
          <p><b>Трофеи:</b> ${(g.trophies && g.trophies.have) || 0} из ${(g.trophies && g.trophies.total) || 0}</p>
        </div>
      </div>
      <footer class="gb-panel__foot">
        <button class="gb-btn" data-gb="back">Назад</button>
      </footer>
    </div>`;
    timers.push(setTimeout(() => {
      const b = root.querySelector('[data-gb="back"]');
      if (b) b.focus({ preventScroll: true });
    }, 80));
  }

  function toggleSetting(key) {
    const g = Launch.game;
    if (!g) return;
    const p = prefs(g);
    if (key === 'graphics') p.graphics = p.graphics === 'Качество' ? 'Производительность' : 'Качество';
    else if (key === 'hdr') p.hdr = !p.hdr;
    else if (key === 'subs') p.subs = !p.subs;
    else if (key === 'lang') p.lang = p.lang === 'Русский' ? 'English' : 'Русский';
    else if (key === 'volume') p.volume = p.volume >= 100 ? 0 : p.volume + 25;
    persist();
    showSettings(g);
  }

  function onClick(e) {
    if (typeof phase === 'string' && phase.indexOf('gta-') === 0) { gtaClick(e); return; }
    if (phase === 'oslaunch' || phase === 'splash' || phase === 'loading') return;
    const setEl = e.target.closest('[data-gb-set]');
    if (setEl) { toggleSetting(setEl.dataset.gbSet); return; }
    const el = e.target.closest('[data-gb]');
    if (!el) return;
    const act = el.dataset.gb;
    const g = Launch.game;
    if (!g) return;
    if (act === 'play') { errIndex++; runLoading(g, 1.8, () => showError(g)); }
    else if (act === 'settings') showSettings(g);
    else if (act === 'extra') showAbout(g);
    else if (act === 'back') showMenu(g);
    else if (act === 'retry') showOsLaunch(g);
    else if (act === 'quit') Launch.close();
  }

  document.addEventListener('keydown', (e) => {
    if (!Launch.active) return;
    if (typeof phase === 'string' && phase.indexOf('gta-') === 0) {
      if (['Shift', 'Control', 'Alt', 'Meta'].includes(e.key)) return;
      e.preventDefault();
      e.stopPropagation();
      gtaKey(e);
      return;
    }
    if (phase === 'oslaunch' || phase === 'splash' || phase === 'loading') {
      if (['Shift', 'Control', 'Alt', 'Meta'].includes(e.key)) return;
      e.preventDefault();
      e.stopPropagation();
      return;
    }
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      if (phase === 'error') showMenu(Launch.game);
      else if (phase === 'settings' || phase === 'about') showMenu(Launch.game);
    }
  }, true);

  const baseClose = Launch.close.bind(Launch);
  Launch.close = function () {
    stopTheme();
    clearTimers();
    phase = null;
    if (root) {
      root.classList.remove('is-on');
      root.innerHTML = '<div class="gb__stage" id="gbStage"></div>';
      stage = root.firstElementChild;
    }
    baseClose();
  };

  let pendingFast = false;

  Launch.start = function (id) {
    const fast = pendingFast;
    pendingFast = false;
    const g = getGame(id);
    if (!g) return;
    ensureRoot();
    clearTimers();
    Layer.close();
    Router.close();
    AppHost.close(true);
    Launch.game = g;
    Launch.active = true;
    Launch.session = 0;
    clearInterval(Launch.timer);
    Launch.timer = setInterval(() => { Launch.session++; }, 1000);
    OS.dataset.screen = 'game';
    OS.classList.remove('has-view');
    OS.classList.remove('is-paused');
    root.classList.add('is-on');
    if (fast) {
      /* Quick Resume: мимо экранов загрузки PS5 — сразу в игру */
      if (isGtaStyle(g)) startGtaFlow(g);
      else runLoading(g, 1.8);
    } else {
      showOsLaunch(g);
    }
  };

  window.GameBoot = {
    /* быстрый вход в недавнюю сессию (Quick Resume) */
    resume(id) {
      const g = getGame(id);
      if (!g) return;
      pendingFast = true;
      Launch.start(id);
      toast('Quick Resume · ' + g.title, 'play');
    },
    navRoot() {
      if (!Launch.active) return null;
      if (phase === 'menu') return document.getElementById('gbMenu');
      if (phase === 'settings' || phase === 'about') return document.getElementById('gbPanel');
      if (phase === 'error') return root ? root.querySelector('.gb-err__actions') : null;
      return null;
    },
    get phase() { return phase; }
  };
})();
