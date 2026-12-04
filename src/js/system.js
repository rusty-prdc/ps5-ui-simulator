const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const OS = document.getElementById('os');

const SESSION = { name: 'Stepa_', level: 24, guest: false, avatar: state.user.avatar };

const DATE_FMT = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long' });
const TIME_FMT = new Intl.DateTimeFormat('ru-RU', { hour: '2-digit', minute: '2-digit' });

function clockTick() {
  const now = new Date();
  const time = TIME_FMT.format(now);
  const date = DATE_FMT.format(now);
  const c = document.getElementById('clock');
  if (c) c.textContent = time;
  const d = document.getElementById('clockDate');
  if (d) d.textContent = date;
  const lc = document.getElementById('lockClock');
  if (lc) lc.textContent = time;
  const ld = document.getElementById('lockDate');
  if (ld) ld.textContent = date;
  const ss = document.getElementById('ssClock');
  if (ss) ss.textContent = time;
  const ssd = document.getElementById('ssDate');
  if (ssd) ssd.textContent = date;
}

/* ============ toast ============ */
let toastTimer = 0;
function toast(text, iconName = 'info', ms = 3800) {
  const box = document.getElementById('toasts');
  if (!box) return;
  const el = document.createElement('div');
  el.className = 'toast';
  el.innerHTML = `${icon(iconName)}<span>${text}</span>`;
  box.appendChild(el);
  while (box.children.length > 4) box.removeChild(box.firstElementChild);
  const t = setTimeout(() => {
    el.classList.add('is-out');
    setTimeout(() => el.remove(), 320);
  }, ms);
  el.addEventListener('click', () => { clearTimeout(t); el.remove(); });
}

/* ============ notify (плашки PS5, верхний правый угол) ============ */
const Notify = {
  history: [],
  _e(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); },
  ensure() {
    let box = document.getElementById('psnots');
    if (!box) {
      box = document.createElement('div');
      box.id = 'psnots';
      box.className = 'psnots';
      document.body.appendChild(box);
    }
    return box;
  },
  push(opts = {}) {
    const { ico = 'info', title = '', text = '', ms = 5200, cls = '', sound = true } = opts;
    if (!title && !text) return;
    const box = this.ensure();
    const el = document.createElement('div');
    el.className = 'psnot ' + cls;
    el.innerHTML = `<span class="psnot__ico">${icon(ico)}</span><span class="psnot__txt"><b>${this._e(title)}</b>${text ? `<span>${this._e(text)}</span>` : ''}</span>`;
    box.appendChild(el);
    while (box.children.length > 4) box.firstElementChild.remove();
    this.history.unshift({ ico, title, text, at: Date.now() });
    if (this.history.length > 20) this.history.pop();
    const hide = () => { el.classList.add('is-out'); setTimeout(() => el.remove(), 320); };
    const t = setTimeout(hide, ms);
    el.addEventListener('click', () => { clearTimeout(t); hide(); });
    if (sound && window.Sfx) Sfx.notify();
  },
  trophy(name, gameName) {
    this.push({ ico: 'trophy', title: name, text: gameName, ms: 6500, cls: 'psnot--trophy', sound: false });
    if (window.Sfx) Sfx.trophy();
  },
  panel() {
    const ago = (at) => {
      const s = Math.max(0, Math.round((Date.now() - at) / 1000));
      if (s < 45) return 'только что';
      if (s < 3600) return Math.round(s / 60) + ' мин назад';
      return Math.round(s / 3600) + ' ч назад';
    };
    const items = this.history.length
      ? this.history.map(h => `<div class="ntrow">
          <span class="ntrow__ico">${icon(h.ico)}</span>
          <div class="ntrow__txt"><b>${this._e(h.title)}</b>${h.text ? `<small>${this._e(h.text)}</small>` : ''}</div>
          <time>${ago(h.at)}</time>
        </div>`).join('')
      : '<p class="ntempty">Нет уведомлений</p>';
    Layer.open(`<div class="notifpanel">
      <div class="dlm__head"><div><p class="eyebrow">Уведомления</p><h2>Центр уведомлений</h2></div><button class="iconbtn" data-ntclose aria-label="Закрыть">${icon('x')}</button></div>
      <div class="ntlist">${items}</div>
    </div>`, {
      cls: 'layer--center',
      onMount(el) { el.querySelector('[data-ntclose]')?.addEventListener('click', () => Layer.close()); }
    });
  }
};
window.Notify = Notify;

/* ============ оверлей производительности (FPS) ============ */
const Perf = {
  on: false, raf: 0, tick: 0, frames: 0, last: 0, started: 0, el: null,
  show() {
    this.on = true;
    if (!this.el) {
      this.el = document.createElement('div');
      this.el.className = 'perf';
      document.body.appendChild(this.el);
    }
    this.el.hidden = false;
    this.frames = 0;
    this.last = performance.now();
    this.started = Date.now();
    clearInterval(this.tick);
    this.tick = setInterval(() => {
      if (!this.on) return;
      const t = performance.now();
      const fps = Math.round((this.frames * 1000) / Math.max(1, t - this.last));
      const sec = Math.floor((Date.now() - this.started) / 1000);
      const mm = String(Math.floor(sec / 60)).padStart(2, '0');
      const ss = String(sec % 60).padStart(2, '0');
      this.el.innerHTML = `<b>${fps} FPS</b><span>${mm}:${ss}</span><span>${window.innerWidth}×${window.innerHeight}</span>`;
      this.frames = 0;
      this.last = t;
    }, 500);
    const loop = () => {
      if (!this.on) return;
      this.frames++;
      this.raf = requestAnimationFrame(loop);
    };
    this.raf = requestAnimationFrame(loop);
  },
  hide() {
    this.on = false;
    cancelAnimationFrame(this.raf);
    clearInterval(this.tick);
    if (this.el) this.el.hidden = true;
  },
  toggle() { this.on ? this.hide() : this.show(); if (window.Sfx) Sfx.select(); }
};
window.Perf = Perf;

/* ============ layer ============ */
const Layer = {
  open(html, opts = {}) {
    const layer = document.getElementById('layer');
    layer.className = 'layer is-on ' + (opts.cls || '');
    layer.innerHTML = `<div class="layer__scrim" data-layer-close></div><div class="layer__panel ${opts.panelCls || ''}" role="dialog" aria-modal="true">${html}</div>`;
    paintIcons(layer);
    layer.dataset.kind = opts.kind || '';
    requestAnimationFrame(() => layer.classList.add('is-in'));
    const focusable = layer.querySelector('button:not([disabled]), [href], input');
    if (focusable && opts.focus !== false) setTimeout(() => focusable.focus({ preventScroll: true }), 60);
    if (opts.onMount) opts.onMount(layer);
    this.isOpen = true;
  },
  close() {
    const layer = document.getElementById('layer');
    if (!layer || !layer.classList.contains('is-on')) return;
    layer.classList.remove('is-in');
    this.isOpen = false;
    setTimeout(() => {
      if (!layer.classList.contains('is-in')) { layer.className = 'layer'; layer.innerHTML = ''; layer.dataset.kind = ''; }
    }, 260);
  }
};

function dialog({ title, text, iconName = 'info', actions = [], dismiss = true, tone = '' }) {
  const buttons = actions.map((a, i) =>
    `<button class="btn ${a.cls || (i === 0 ? 'btn--primary' : 'btn--ghost')}" data-dialog-act="${i}">${a.label}</button>`
  ).join('');
  Layer.open(`
    <div class="dialog ${tone ? 'dialog--' + tone : ''}">
      <div class="dialog__icon">${icon(iconName)}</div>
      <h3>${title}</h3>
      ${text ? `<p>${text}</p>` : ''}
      <div class="dialog__actions">${buttons}</div>
    </div>`, {
    cls: 'layer--center',
    onMount(el) {
      el.querySelectorAll('[data-dialog-act]').forEach(btn => {
        btn.addEventListener('click', () => {
          const a = actions[Number(btn.dataset.dialogAct)];
          Layer.close();
          if (a && a.onClick) setTimeout(a.onClick, 80);
        });
      });
    }
  });
  if (dismiss) {
    const scrim = document.querySelector('#layer .layer__scrim');
    scrim?.addEventListener('click', () => Layer.close());
  }
}

/* ============ router ============ */
const Router = {
  stack: [],
  open(name, params = {}) {
    this.saveScroll();
    const top = this.stack[this.stack.length - 1];
    if (top && top.name === name && name !== 'game') {
      top.params = Object.assign(top.params, params);
    } else {
      this.stack.push({ name, params, scroll: 0 });
    }
    this.render();
    document.getElementById('viewScreen').classList.add('is-active');
    OS.classList.add('has-view');
    document.getElementById('homeScreen').classList.add('is-active');
  },
  replace(name, params = {}) {
    if (this.stack.length) this.stack.pop();
    this.open(name, params);
  },
  render() {
    const entry = this.stack[this.stack.length - 1];
    if (!entry) return this.close();
    const root = document.getElementById('viewRoot');
    if (!window.Views) return;
    root.innerHTML = Views.render(entry.name, entry.params);
    paintIcons(root);
    if (Views.mount) Views.mount(entry.name, entry.params);
    requestAnimationFrame(() => {
      const scroll = root.querySelector('.view__scroll');
      if (scroll) scroll.scrollTop = entry.scroll || 0;
    });
  },
  saveScroll() {
    const entry = this.stack[this.stack.length - 1];
    const scroll = document.querySelector('#viewRoot .view__scroll');
    if (entry && scroll) entry.scroll = scroll.scrollTop;
  },
  back() {
    if (Layer.isOpen) { Layer.close(); return; }
    const appScreen = document.getElementById('appScreen');
    if (appScreen.classList.contains('is-active')) { AppHost.close(); return; }
    if (!this.stack.length) return;
    this.stack.pop();
    if (!this.stack.length) { this.close(); return; }
    this.render();
  },
  close() {
    this.stack = [];
    document.getElementById('viewScreen').classList.remove('is-active');
    OS.classList.remove('has-view');
    document.getElementById('viewRoot').innerHTML = '';
    if (window.Home) Home.focusSelected();
  }
};

/* ============ boot ============ */
const Boot = {
  active: false,
  stage: 'idle',
  timers: [],
  start(opts = {}) {
    this.clear();
    if (typeof Launch !== 'undefined') Launch.abort();
    this.active = true;
    OS.dataset.screen = 'boot';
    const boot = document.getElementById('boot');
    boot.classList.remove('is-done', 'is-logo', 'is-reel', 'is-user', 'is-load');
    document.getElementById('lock').classList.remove('is-on');
    document.getElementById('powerOff').classList.remove('is-on');
    document.getElementById('restScreen').classList.remove('is-on');
    document.getElementById('gameView').classList.remove('is-on');
    document.getElementById('screensaver').classList.remove('is-on');
    document.getElementById('homeScreen').classList.remove('is-active');
    document.getElementById('viewScreen').classList.remove('is-active');
    document.getElementById('appScreen').classList.remove('is-active');
    OS.classList.remove('has-view', 'has-app', 'is-paused');

    if (opts.userOnly) {
      this.setStage('user');
      return;
    }
    this.stage = 'black';
    this.timers.push(setTimeout(() => { if (this.active && this.stage === 'black') this.setStage('logo'); }, 520));
    this.timers.push(setTimeout(() => { if (this.active && this.stage === 'logo') this.setStage('reel'); }, 2800));
    this.timers.push(setTimeout(() => { if (this.active && this.stage === 'reel') this.setStage('user'); }, 5800));
  },
  clear() {
    this.timers.forEach(clearTimeout);
    this.timers = [];
  },
  setStage(stage) {
    this.stage = stage;
    const boot = document.getElementById('boot');
    boot.classList.toggle('is-logo', stage === 'logo');
    boot.classList.toggle('is-reel', stage === 'reel');
    boot.classList.toggle('is-user', stage === 'user');
    boot.classList.toggle('is-load', stage === 'load');
    if (stage === 'user') {
      if (state.setupDone === false && window.FirstRun) FirstRun.start();
      else this.renderUsers();
    }
    if (stage === 'load') this.loadUser();
  },
  renderUsers() {
    const wall = document.getElementById('userWall');
    if (!wall) return;
    wall.innerHTML = `
      <button class="userpick" data-boot-user="main">
        ${avatarHTML(state.user, 'avatar')}
        <strong>${state.user.name}</strong>
        <small>Уровень ${state.user.level} · PS Plus</small>
      </button>
      <button class="userpick" data-boot-user="guest">
        <span class="avatar avatar--guest">Г</span>
        <strong>Гость</strong>
        <small>Локальный профиль</small>
      </button>`;
    wall.querySelectorAll('[data-boot-user]').forEach(btn => {
      btn.addEventListener('click', () => {
        const who = btn.dataset.bootUser;
        if (who === 'add') return;
        this.choose(who);
      });
    });
  },
  choose(who) {
    if (this.stage !== 'user') return;
    if (window.FirstRun && FirstRun.active) return; /* идёт мастер первого запуска */
    if (who === 'guest') { SESSION.name = 'Гость'; SESSION.level = 0; SESSION.guest = true; SESSION.avatar = null; }
    else { SESSION.name = state.user.name; SESSION.level = state.user.level; SESSION.guest = false; SESSION.avatar = state.user.avatar; }
    this.applySession();
    this.setStage('load');
  },
  applySession() {
    const nameEl = document.getElementById('topName');
    if (nameEl) nameEl.textContent = SESSION.name;
    const lvlEl = document.getElementById('topLevel');
    if (lvlEl) lvlEl.textContent = SESSION.guest ? 'Гостевой профиль' : `Уровень ${SESSION.level}`;
    const qn = document.getElementById('quickName');
    if (qn) qn.textContent = SESSION.name;
    const bName = document.getElementById('bootName');
    if (bName) bName.textContent = SESSION.name;
    const bAv = document.getElementById('bootAvatar');
    if (bAv) {
      if (SESSION.guest || !SESSION.avatar) {
        bAv.classList.remove('avatar--photo');
        bAv.textContent = 'Г';
      } else {
        bAv.classList.add('avatar--photo');
        bAv.innerHTML = `<img src="${assetUrl(SESSION.avatar)}" alt="">`;
      }
    }
  },
  loadUser() {
    const bar = document.getElementById('bootBar');
    const status = document.getElementById('bootStatus');
    bar.style.width = '0%';
    const steps = [
      { at: 120, w: 18, t: 'Подготовка системы…' },
      { at: 620, w: 42, t: 'Вход в профиль…' },
      { at: 1150, w: 63, t: 'Загрузка библиотеки…' },
      { at: 1750, w: 82, t: 'Проверка обновлений…' },
      { at: 2250, w: 100, t: 'Почти готово…' }
    ];
    this.applySession();
    steps.forEach(s => {
      this.timers.push(setTimeout(() => {
        if (this.stage !== 'load') return;
        bar.style.width = s.w + '%';
        status.textContent = s.t;
      }, s.at));
    });
    this.timers.push(setTimeout(() => this.finish(), 2850));
  },
  finish() {
    const boot = document.getElementById('boot');
    boot.classList.add('is-done');
    boot.classList.remove('is-logo', 'is-reel', 'is-user', 'is-load');
    document.getElementById('homeScreen').classList.add('is-active');
    OS.dataset.screen = 'home';
    this.active = false;
    if (window.Home) Home.refresh();
    setTimeout(() => toast(`Добро пожаловать, ${SESSION.name}`, 'user'), 700);
  },
  skip() {
    if (!this.active) return;
    if (this.stage === 'black' || this.stage === 'logo' || this.stage === 'reel') {
      this.clear();
      this.setStage('user');
    } else if (this.stage === 'user') {
      this.choose('main');
    }
  }
};

/* ============ first run: новый PS5 из коробки ============ */
const FirstRun = (() => {
  const nets = ['HomeChats_5G', 'PLAYSTATION-2G', 'МТС_Гостевой'];
  const WALL_KEYS = ['aurora', 'ocean', 'sunset', 'mono'];
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  let step = 0, net = 0, av = 0, wall = 'aurora', name = 'Игрок';
  let el = null, busy = false;
  const active = { value: false };

  function card(inner) { return `<div class="fr-card">${inner}</div>`; }

  function stepHTML() {
    if (step === 0) return card(`
      <div class="fr-hero"><img class="fr-logo" src="assets/logos/playstation.svg" alt="PlayStation"></div>
      <p class="eyebrow">PlayStation 5</p>
      <h2>Добро пожаловать</h2>
      <p class="fr-sub">Консоль настроена с нуля: сеть, профиль и оформление. Позже вы пополните кошелёк и купите первые игры в магазине.</p>
      <div class="fr-actions"><button class="btn btn--primary" data-frnext>Начать настройку ${icon('arrowRight')}</button></div>`);
    if (step === 1) return card(`
      <p class="eyebrow">Шаг 1 из 3</p>
      <h2>Подключение к сети</h2>
      <p class="fr-sub">Выберите Wi-Fi сеть для доступа к PlayStation Network.</p>
      <div class="fr-nets">${nets.map((n, i) => `<button class="fr-net ${i === net ? 'is-on' : ''}" data-frnet="${i}">${icon('wifi')}<b>${n}</b><small>${i === 1 ? 'WPA2' : 'Открытая'}</small><span class="fr-sig">${icon('check')}</span></button>`).join('')}</div>
      <div class="fr-actions"><button class="btn btn--primary" data-frconnect>${busy ? 'Подключение…' : 'Подключиться ' + icon('arrowRight')}</button></div>`);
    if (step === 2) return card(`
      <p class="eyebrow">Шаг 2 из 3</p>
      <h2>Создание аккаунта</h2>
      <p class="fr-sub">Придумайте имя профиля и выберите аватар.</p>
      <label class="fr-field"><span>Имя профиля</span><input data-frname maxlength="16" value="${esc(name)}" autocomplete="off" spellcheck="false"></label>
      <div class="fr-avs">${AVATARS.slice(0, 8).map((a, i) => `<button class="fr-av ${i === av ? 'is-on' : ''}" data-frav="${i}" aria-label="Аватар ${i + 1}"><img src="${assetUrl(a.src)}" alt=""></button>`).join('')}</div>
      <div class="fr-actions"><button class="btn btn--primary" data-frnext>Создать аккаунт ${icon('check')}</button></div>`);
    if (step === 3) return card(`
      <p class="eyebrow">Шаг 3 из 3</p>
      <h2>Оформление</h2>
      <p class="fr-sub">Выберите обои главного экрана — их можно поменять позже в настройках.</p>
      <div class="fr-walls">${WALL_KEYS.map(k => `<button class="wall-swatch wall-${k} ${wall === k ? 'is-on' : ''}" data-frwall="${k}" title="${k}" aria-label="${k}"></button>`).join('')}</div>
      <div class="fr-actions"><button class="btn btn--primary" data-frnext>Продолжить ${icon('arrowRight')}</button></div>`);
    return card(`
      <div class="fr-done">${icon('check')}</div>
      <h2>Консоль готова!</h2>
      <p class="fr-sub">Профиль <b>${esc(name)}</b> создан. Библиотека пока пуста — загляните в магазин, пополните кошелёк и установите первую игру.</p>
      <div class="fr-actions"><button class="btn btn--primary" data-frfinish>Перейти в меню ${icon('arrowRight')}</button></div>`);
  }

  function render() {
    if (!el) return;
    el.innerHTML = stepHTML();
    paintIcons(el);
  }

  function finish() {
    const nm = (name || '').trim() || 'Игрок';
    state.user.name = nm;
    state.user.avatar = AVATARS[av].src;
    state.user.wallpaper = wall;
    state.user.level = 1;
    state.settings.name = nm;
    state.setupDone = true;
    save();
    document.body.dataset.wallpaper = wall;
    active.value = false;
    if (el) el.hidden = true;
    if (window.Sfx) Sfx.trophy();
    if (window.Notify) Notify.push({ ico: 'user', title: 'Аккаунт создан', text: `Добро пожаловать, ${nm}!`, sound: false });
    Boot.choose('main');
  }

  function onClick(e) {
    const t = e.target.closest('[data-frnext], [data-frfinish], [data-frnet], [data-frconnect], [data-frav], [data-frwall]');
    if (!t || busy) return;
    if (t.hasAttribute('data-frnext')) {
      if (step === 2) {
        const inp = el.querySelector('[data-frname]');
        name = (inp && inp.value.trim()) || 'Игрок';
      }
      step++;
      render();
    } else if (t.hasAttribute('data-frfinish')) {
      finish();
    } else if (t.hasAttribute('data-frnet')) {
      net = +t.dataset.frnet;
      render();
    } else if (t.hasAttribute('data-frconnect')) {
      busy = true;
      render();
      setTimeout(() => {
        busy = false;
        step = 2;
        render();
        if (window.Sfx) Sfx.notify();
      }, 1100);
    } else if (t.hasAttribute('data-frav')) {
      av = +t.dataset.frav;
      render();
    } else if (t.hasAttribute('data-frwall')) {
      wall = t.dataset.frwall;
      document.body.dataset.wallpaper = wall;
      render();
    }
  }

  return {
    get active() { return active.value; },
    start() {
      if (active.value) return;
      active.value = true;
      step = 0; net = 0; av = 0; busy = false;
      name = 'Игрок';
      wall = (state.user.wallpaper && WALL_KEYS.includes(state.user.wallpaper)) ? state.user.wallpaper : 'aurora';
      if (!el) {
        el = document.createElement('div');
        el.className = 'firstrun';
        el.id = 'firstrun';
        el.addEventListener('click', onClick);
        document.body.appendChild(el);
      }
      el.hidden = false;
      render();
      if (window.Sfx) Sfx.notify();
    }
  };
})();
window.FirstRun = FirstRun;

/* ============ lock ============ */
const Lock = {
  on: false,
  show() {
    Layer.close();
    this.on = true;
    const lock = document.getElementById('lock');
    const av = document.getElementById('lockAvatar');
    const nm = document.getElementById('lockName');
    if (av) {
      if (SESSION.guest || !SESSION.avatar) { av.classList.remove('avatar--photo'); av.textContent = 'Г'; }
      else { av.classList.add('avatar--photo'); av.innerHTML = `<img src="${assetUrl(SESSION.avatar)}" alt="">`; }
    }
    if (nm) nm.textContent = SESSION.name;
    lock.classList.add('is-on');
    document.getElementById('screensaver').classList.remove('is-on');
    clockTick();
  },
  hide() {
    if (!this.on) return;
    this.on = false;
    document.getElementById('lock').classList.remove('is-on');
    OS.dataset.screen = 'home';
    if (window.Home) Home.refresh();
    toast(`С возвращением, ${SESSION.name}`, 'unlock');
  },
  toggle() { this.on ? this.hide() : this.show(); }
};

/* ============ power ============ */
const Power = {
  menu() {
    Layer.close();
    if (window.Sfx) Sfx.ps();
    const rest = state.settings.restMode;
    /* Activity-карточки: последняя игра (Quick Resume) и активные загрузки */
    const activityHTML = (() => {
      const ids = Object.keys(state.lastPlayed || {}).sort((a, b) => state.lastPlayed[b] - state.lastPlayed[a]);
      const g = ids.length ? getGame(ids[0]) : null;
      const dl = window.Downloads ? Downloads.activeCount() : 0;
      if (!g && !dl) return '';
      const mins = +(state.playtime && state.playtime[g ? g.id : ''] || 0);
      const hrs = mins >= 60 ? (mins / 60).toFixed(1).replace('.', ',') + ' ч' : mins + ' мин';
      const ts = g ? state.lastPlayed[g.id] : 0;
      const d = ts ? Date.now() - ts : 0;
      const ago = !ts ? '' : d < 60000 ? 'только что'
        : d < 3600000 ? Math.round(d / 60000) + ' мин назад'
        : d < 86400000 ? Math.round(d / 3600000) + ' ч назад'
        : Math.round(d / 86400000) + ' дн назад';
      let html = '<div class="qma">';
      if (g) {
        html += `<button class="qma__card qma__card--game" data-qmresume="${g.id}">
          <span class="qma__art">${coverArt(g, { compact: true, plain: true })}</span>
          <span class="qma__txt"><small>Quick Resume</small><b>${g.title}</b><span>Пройдено ${g.progress || 0}% · ${hrs} · ${ago}</span></span>
          <span class="qma__go">${icon('play')}</span>
        </button>`;
      }
      if (dl) {
        html += `<button class="qma__card qma__card--dl" data-qmdl>
          <span class="qma__ico">${icon('download')}</span>
          <span class="qma__txt"><small>Сейчас</small><b>Загрузки</b><span>${dl} в работе</span></span>
          <span class="qma__go">${icon('chevronRight')}</span>
        </button>`;
      }
      return html + '</div>';
    })();
    Layer.open(`
      <div class="quickmenu">
        <div class="quickmenu__head">
          ${SESSION.guest || !SESSION.avatar ? `<span class="avatar avatar--sm">Г</span>` : `<span class="avatar avatar--sm avatar--photo"><img src="${assetUrl(SESSION.avatar)}" alt=""></span>`}
          <div><strong id="quickName">${SESSION.name}</strong><small>${SESSION.guest ? 'Гостевой профиль' : 'Уровень ' + SESSION.level}</small></div>
          <span class="quickmenu__net">${icon('wifi')} Wi-Fi</span>
        </div>
        ${activityHTML}
        <div class="quickmenu__grid quickmenu__grid--quick">
          <button class="quickitem" data-quick="downloads">
            <span class="quickitem__ico">${icon('download')}</span><span>Загрузки</span><small>${window.Downloads ? Downloads.activeCount() + ' в работе' : 'нет'}</small>
          </button>
          <button class="quickitem" data-quick="friends">
            <span class="quickitem__ico">${icon('users')}</span><span>Друзья</span><small>${state.friends.filter(f => f.status === 'online').length} в сети</small>
          </button>
          <button class="quickitem" data-quick="party">
            <span class="quickitem__ico">${icon('users')}</span><span>Party</span><small>${state.party && state.party.open ? (state.party.members || []).length + ' в party' : 'создать'}</small>
          </button>
          <button class="quickitem" data-quick="music">
            <span class="quickitem__ico">${icon(state.settings.musicPlaying === false ? 'play' : 'pause')}</span><span>Музыка</span><small>${state.settings.musicPlaying === false ? 'пауза' : 'играет'}</small>
          </button>
          <button class="quickitem" data-quick="mic">
            <span class="quickitem__ico">${icon('controller')}</span><span>Микрофон</span><small>${state.settings.micMuted ? 'выключен' : 'включён'}</small>
          </button>
          <button class="quickitem" data-quick="notifications">
            <span class="quickitem__ico">${icon('bell')}</span><span>Уведомления</span><small>${unreadCount()} новых</small>
          </button>
          <button class="quickitem" data-quick="capture">
            <span class="quickitem__ico">${icon('camera')}</span><span>Создать</span><small>${state.captures || 0} снимков</small>
          </button>
          <button class="quickitem" data-quick="trophies">
            <span class="quickitem__ico">${icon('trophy')}</span><span>Трофеи</span><small>последняя игра</small>
          </button>
        </div>
        <div class="quickmenu__grid">
          <button class="quickitem" data-power="rest" ${rest ? '' : 'disabled'}>
            <span class="quickitem__ico">${icon('moon')}</span><span>Режим покоя</span>
          </button>
          <button class="quickitem" data-power="off">
            <span class="quickitem__ico">${icon('power')}</span><span>Выключить PS5</span>
          </button>
          <button class="quickitem" data-power="restart">
            <span class="quickitem__ico">${icon('restart')}</span><span>Перезагрузить</span>
          </button>
          <button class="quickitem" data-power="logout">
            <span class="quickitem__ico">${icon('logout')}</span><span>Выйти из системы</span>
          </button>
          <button class="quickitem" data-power="lock">
            <span class="quickitem__ico">${icon('lock')}</span><span>Заблокировать</span>
          </button>
          <button class="quickitem" data-power="settings">
            <span class="quickitem__ico">${icon('settings')}</span><span>Настройки</span>
          </button>
        </div>
        <div class="quickmenu__foot">
          <div class="quickmenu__row">
            <span>${icon('sound')} Громкость</span>
            <div class="volslider" data-volslider><i style="width:${state.settings.volume}%"></i></div>
            <b data-vol-label>${state.settings.volume}</b>
          </div>
          <div class="quickmenu__row">
            <span>${icon('display')} Яркость</span>
            <div class="volslider" data-brightslider><i style="width:${state.settings.brightness}%"></i></div>
            <b data-bright-label>${state.settings.brightness}</b>
          </div>
          <div class="quickmenu__row">
            <span>${icon('controller')} Контроллер</span>
            <span class="quickmenu__ok"><span class="dot dot--live"></span> DualSense подключён</span>
          </div>
          <button type="button" class="quickmenu__row quickmenu__row--btn" data-quick="perf">
            <span>${icon('display')} Производительность</span>
            <span class="quickmenu__ok" data-perf-state>${Perf.on ? 'FPS включён' : 'FPS выключен'}</span>
          </button>
        </div>
      </div>`, { cls: 'layer--quick', kind: 'quick' });

    const layer = document.getElementById('layer');
    layer.querySelectorAll('[data-power]').forEach(btn => {
      btn.addEventListener('click', () => {
        const p = btn.dataset.power;
        if (p === 'lock') { Layer.close(); Lock.show(); }
        else if (p === 'settings') { Layer.close(); Router.open('settings', { tab: 'system' }); }
        else if (p === 'rest') this.rest();
        else if (p === 'off') this.confirmOff();
        else if (p === 'restart') this.confirmRestart();
        else if (p === 'logout') this.confirmLogout();
      });
    });
    layer.querySelectorAll('[data-quick]').forEach(btn => {
      btn.addEventListener('click', () => {
        const q = btn.dataset.quick;
        if (q === 'downloads') { Layer.close(); if (window.Downloads) Downloads.openManager(); }
        else if (q === 'friends') { Layer.close(); Router.open('friends'); }
        else if (q === 'party') { Layer.close(); if (window.Extras) Extras.openParty(); }
        else if (q === 'notifications') { Layer.close(); Router.open('notifications'); }
        else if (q === 'perf') {
          Perf.toggle();
          const st = layer.querySelector('[data-perf-state]');
          if (st) st.textContent = Perf.on ? 'FPS включён' : 'FPS выключен';
        }
        else if (q === 'trophies') { Layer.close(); if (window.Extras) Extras.openTrophiesForLast(); }
        else if (q === 'capture') { Layer.close(); if (window.Create) Create.open(); } else if (q === 'music') {
          state.settings.musicPlaying = state.settings.musicPlaying === false; save();
          btn.querySelector('small').textContent = state.settings.musicPlaying ? 'играет' : 'пауза';
          btn.querySelector('.quickitem__ico').innerHTML = icon(state.settings.musicPlaying ? 'pause' : 'play');
          toast(state.settings.musicPlaying ? 'Музыка играет' : 'Музыка на паузе', 'sound');
        } else if (q === 'mic') {
          state.settings.micMuted = !state.settings.micMuted; save();
          btn.querySelector('small').textContent = state.settings.micMuted ? 'выключен' : 'включён';
          toast(state.settings.micMuted ? 'Микрофон выключен' : 'Микрофон включён', 'controller');
        }
      });
    });
    layer.querySelectorAll('[data-qmresume]').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.qmresume;
        Layer.close();
        setTimeout(() => {
          if (window.GameBoot && GameBoot.resume) GameBoot.resume(id);
          else Launch.start(id);
        }, 120);
      });
    });
    layer.querySelector('[data-qmdl]')?.addEventListener('click', () => {
      Layer.close();
      if (window.Downloads) Downloads.openManager();
    });
    const slider = layer.querySelector('[data-volslider]');
    slider?.addEventListener('click', (e) => {
      const r = slider.getBoundingClientRect();
      const v = Math.max(0, Math.min(100, Math.round((e.clientX - r.left) / r.width * 100)));
      state.settings.volume = v; save();
      slider.querySelector('i').style.width = v + '%';
      layer.querySelector('[data-vol-label]').textContent = v;
    });
    const bright = layer.querySelector('[data-brightslider]');
    bright?.addEventListener('click', (e) => {
      const r = bright.getBoundingClientRect();
      const v = Math.max(20, Math.min(100, Math.round((e.clientX - r.left) / r.width * 100)));
      state.settings.brightness = v; save();
      bright.querySelector('i').style.width = v + '%';
      layer.querySelector('[data-bright-label]').textContent = v;
      document.getElementById('os').style.filter = `brightness(${v}%)`;
    });
  },
  rest() {
    Layer.close();
    if (window.AppHost) AppHost.close(true);
    if (typeof Launch !== 'undefined') Launch.abort();
    const rest = document.getElementById('restScreen');
    document.getElementById('restScreen').classList.add('is-on');
    OS.dataset.screen = 'rest';
    const wake = () => {
      rest.classList.remove('is-on');
      OS.dataset.screen = 'home';
      document.removeEventListener('keydown', wake);
      rest.removeEventListener('click', wake);
      toast('Консоль вышла из режима покоя', 'sun');
      if (window.Home) Home.focusSelected();
    };
    setTimeout(() => {
      document.addEventListener('keydown', wake);
      rest.addEventListener('click', wake);
    }, 350);
  },
  confirmOff() {
    dialog({
      title: 'Выключить PlayStation 5?',
      text: 'Все несохранённые данные будут потеряны. Консоль можно будет включить снова в любой момент.',
      iconName: 'power',
      actions: [
        { label: 'Выключить', cls: 'btn--danger', onClick: () => this.off() },
        { label: 'Отмена', cls: 'btn--ghost', onClick: () => {} }
      ]
    });
  },
  off() {
    if (typeof Launch !== 'undefined') Launch.abort();
    const off = document.getElementById('powerOff');
    document.getElementById('powerOffText').textContent = 'Система выключена';
    document.getElementById('powerOnBtn').hidden = false;
    off.classList.add('is-on');
    OS.dataset.screen = 'off';
    document.getElementById('screensaver').classList.remove('is-on');
  },
  confirmRestart() {
    dialog({
      title: 'Перезагрузить консоль?',
      text: 'Система закроет все приложения и выполнит полную перезагрузку.',
      iconName: 'restart',
      actions: [
        { label: 'Перезагрузить', cls: 'btn--primary', onClick: () => this.restart() },
        { label: 'Отмена', cls: 'btn--ghost', onClick: () => {} }
      ]
    });
  },
  restart() {
    Layer.close();
    const off = document.getElementById('powerOff');
    document.getElementById('powerOffText').textContent = 'Перезагрузка…';
    document.getElementById('powerOnBtn').hidden = true;
    off.classList.add('is-on');
    OS.dataset.screen = 'boot';
    setTimeout(() => { off.classList.remove('is-on'); Boot.start(); }, 1500);
  },
  confirmLogout() {
    dialog({
      title: `Выйти из профиля ${SESSION.name}?`,
      text: 'Вы вернётесь к выбору пользователя. Загрузки и сохранения останутся на консоли.',
      iconName: 'logout',
      actions: [
        { label: 'Выйти', cls: 'btn--danger', onClick: () => { Layer.close(); setTimeout(() => Boot.start({ userOnly: true }), 120); } },
        { label: 'Отмена', cls: 'btn--ghost', onClick: () => {} }
      ]
    });
  }
};

/* ============ app host ============ */
const AppHost = {
  current: null,
  open(id) {
    const app = getApp(id);
    if (!app) return;
    this.current = app;
    state.recentApps = [id, ...(state.recentApps || []).filter(x => x !== id)].slice(0, 6);
    save();
    const host = document.getElementById('appHost');
    host.innerHTML = Views.renderApp(app);
    paintIcons(host);
    document.getElementById('appScreen').classList.add('is-active');
    OS.classList.add('has-app');
    OS.dataset.app = app.id;
    if (Views.mountApp) Views.mountApp(app);
  },
  close(silent = false) {
    if (!this.current) return;
    this.current = null;
    document.getElementById('appScreen').classList.remove('is-active');
    OS.classList.remove('has-app');
    OS.dataset.app = '';
    document.getElementById('appHost').innerHTML = '';
    if (!silent && window.Home) Home.focusSelected();
  }
};

/* ============ game launch ============ */
const Launch = {
  game: null,
  active: false,
  session: 0,
  timer: null,
  bootTimer: null,
  start(id) {
    const g = getGame(id);
    if (!g) return;
    clearInterval(this.timer);
    clearTimeout(this.bootTimer);
    Layer.close();
    Router.close();
    AppHost.close(true);
    this.game = g;
    this.active = true;
    this.session = 0;
    const view = document.getElementById('gameView');
    const art = document.getElementById('gameViewArt');
    art.innerHTML = coverArt(g, { hero: true, plain: true });
    document.getElementById('gvTitle').textContent = g.title;
    document.getElementById('gvSub').textContent = 'Запуск игры…';
    document.getElementById('gvKicker').textContent = `${g.studio} · ${g.genre}`;
    document.getElementById('gvStatus').textContent = 'Запуск';
    document.getElementById('gvClock').textContent = '00:00';
    document.getElementById('pauseTitle').textContent = g.title;
    document.getElementById('pauseSession').textContent = '00:00';
    document.getElementById('pauseMenu').classList.remove('is-on');
    document.getElementById('gvLoader').hidden = false;
    document.getElementById('gvHud').style.opacity = '0';
    view.classList.add('is-on');
    OS.dataset.screen = 'game';
    OS.classList.remove('has-view');
    const bar = document.querySelector('#gvLoader i');
    bar.style.transition = 'none';
    bar.style.width = '0%';
    requestAnimationFrame(() => {
      bar.style.transition = 'width 2.6s cubic-bezier(.3,.7,.2,1)';
      bar.style.width = '100%';
    });
    document.getElementById('gvSub').textContent = 'Загрузка сохранения и ресурсов…';
    this.bootTimer = setTimeout(() => {
      if (!this.active) return;
      document.getElementById('gvLoader').hidden = true;
      document.getElementById('gvStatus').textContent = 'Игра запущена';
      document.getElementById('gvSub').innerHTML = `Нажмите <kbd>Esc</kbd>, чтобы открыть меню паузы`;
      document.getElementById('gvHud').style.opacity = '1';
      this.timer = setInterval(() => this.tick(), 1000);
      toast(`${g.title} — игра запущена`, 'controller');
    }, 2750);
  },
  tick() {
    if (!this.active) return;
    this.session++;
    const m = String(Math.floor(this.session / 60)).padStart(2, '0');
    const s = String(this.session % 60).padStart(2, '0');
    const t = `${m}:${s}`;
    const a = document.getElementById('gvClock');
    const b = document.getElementById('pauseSession');
    if (a) a.textContent = t;
    if (b) b.textContent = t;
  },
  abort() {
    this.active = false;
    clearInterval(this.timer);
    clearTimeout(this.bootTimer);
    const menu = document.getElementById('pauseMenu');
    if (menu) menu.classList.remove('is-on');
    const view = document.getElementById('gameView');
    if (view) view.classList.remove('is-on');
    OS.classList.remove('is-paused');
    this.game = null;
  },
  togglePause(force) {
    if (!this.active) return;
    const menu = document.getElementById('pauseMenu');
    const open = typeof force === 'boolean' ? force : !menu.classList.contains('is-on');
    menu.classList.toggle('is-on', open);
    OS.classList.toggle('is-paused', open);
  },
  resume() { this.togglePause(false); },
  close() {
    if (!this.active) return;
    this.active = false;
    clearInterval(this.timer);
    clearTimeout(this.bootTimer);
    document.getElementById('pauseMenu').classList.remove('is-on');
    document.getElementById('gameView').classList.remove('is-on');
    OS.classList.remove('is-paused');
    OS.dataset.screen = 'home';
    const g = this.game;
    this.game = null;
    setTimeout(() => toast(`${g ? g.title : 'Игра'} — приложение закрыто`, 'x'), 250);
    if (window.Home) { Home.refresh(); Home.focusSelected(); }
  }
};

/* ============ screensaver ============ */
const Saver = {
  timer: null,
  on: false,
  reset() {
    clearTimeout(this.timer);
    if (this.on) this.hide();
    this.timer = setTimeout(() => this.show(), 180000);
  },
  show() {
    if (!state.settings.screensaver) return;
    if (Boot.active || Lock.on || OS.dataset.screen === 'game' || OS.dataset.screen === 'rest') return;
    if (Layer.isOpen || Router.stack.length || AppHost.current) return;
    this.on = true;
    document.getElementById('screensaver').classList.add('is-on');
  },
  hide() {
    if (!this.on) return;
    this.on = false;
    document.getElementById('screensaver').classList.remove('is-on');
    this.reset();
  }
};

/* ============ pages ============ */
function openView(name, params) { Router.open(name, params); }

/* clock */
setInterval(clockTick, 1000);

window.Boot = Boot; window.Router = Router; window.Lock = Lock; window.Power = Power; window.Launch = Launch; window.AppHost = AppHost; window.Layer = Layer; window.Saver = Saver;
