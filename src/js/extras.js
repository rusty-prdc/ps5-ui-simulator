const Extras = (() => {
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const fmtMin = (m) => {
    m = Math.max(0, Math.round(m || 0));
    if (m < 60) return `${m} мин`;
    const h = Math.floor(m / 60);
    const mm = m % 60;
    return mm ? `${h} ч ${mm} мин` : `${h} ч`;
  };
  const fmtDate = (ts) => {
    if (!ts) return '—';
    try { return new Date(ts).toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' }); }
    catch (e) { return '—'; }
  };
  const playtimeOf = (id) => +(state.playtime[id] || 0);
  const trophyTotal = (g) => (g && g.trophies && g.trophies.total) || 40;
  const trophyEarned = (g) => {
    if (!g) return 0;
    const total = trophyTotal(g);
    return Math.min(total, Math.floor(playtimeOf(g.id) / 25) + ((state.trophies && state.trophies[g.id]) || 0));
  };
  const statusLabel = (f) => {
    try { return FRIEND_STATUS[f.status].label; } catch (e) { return f.status || 'в сети'; }
  };

  const WALLPAPERS = {
    aurora: 'radial-gradient(900px 600px at 78% 12%, rgba(47,125,246,.35), transparent 62%), radial-gradient(700px 500px at 10% 90%, rgba(140,80,255,.22), transparent 64%), linear-gradient(135deg,#040812,#071a35 55%,#040812)',
    ocean: 'radial-gradient(800px 600px at 80% 20%, rgba(0,180,216,.35), transparent 62%), linear-gradient(135deg,#03111a,#052b3a 60%,#020a10)',
    sunset: 'radial-gradient(900px 600px at 78% 10%, rgba(255,120,80,.35), transparent 62%), linear-gradient(135deg,#160808,#3b1610 55%,#0c0404)',
    mono: 'radial-gradient(800px 600px at 75% 15%, rgba(255,255,255,.16), transparent 60%), linear-gradient(135deg,#08090c,#1b1d22 60%,#060709)'
  };

  state.playtime = state.playtime || {};
  state.lastPlayed = state.lastPlayed || {};
  state.trophies = state.trophies || {};
  state.purchaseHistory = state.purchaseHistory || [];
  state.party = state.party || { open: false, members: [], voice: false };
  state.watch = state.watch || {
    'youtube:Игровые итоги недели': { app: 'youtube', title: 'Игровые итоги недели', pct: 42 },
    'netflix:Stranger Things': { app: 'netflix', title: 'Stranger Things', pct: 67 },
    'spotify:Night Drive': { app: 'spotify', title: 'Night Drive', pct: 23 }
  };
  state.user.wallpaper = state.user.wallpaper && (WALLPAPERS[state.user.wallpaper] || (state.user.wallpaper === 'custom' && state.user.wallpaperCustom)) ? state.user.wallpaper : 'aurora';
  if (typeof state.settings.uiSounds === 'undefined') state.settings.uiSounds = true;
  if (typeof state.settings.gamepad === 'undefined') state.settings.gamepad = true;
  if (typeof state.settings.musicPlaying === 'undefined') state.settings.musicPlaying = true;
  if (typeof state.settings.micMuted === 'undefined') state.settings.micMuted = false;
  state.captures = state.captures || 0;
  state.quickResume = Array.isArray(state.quickResume) ? state.quickResume.filter(x => x && x.id) : [];
  state.recording = state.recording || 0;
  state.streaming = !!state.streaming;

  function applyWallpaper() {
    const w = state.user.wallpaper || 'aurora';
    document.body.dataset.wallpaper = w;
    const amb = document.getElementById('ambient');
    if (amb) {
      if (w === 'custom' && state.user.wallpaperCustom) {
        amb.style.background = `center / cover no-repeat url(${state.user.wallpaperCustom})`;
      } else {
        amb.style.background = '';
      }
    }
  }
  applyWallpaper();

  let session = null;
  function endSession() {
    if (!session) return;
    const mins = Math.max(0, (Date.now() - session.at) / 60000);
    if (mins > 0.05) {
      state.playtime[session.id] = (state.playtime[session.id] || 0) + mins;
      save();
    }
    session = null;
  }
  function beginSession(id) {
    endSession();
    session = { id, at: Date.now() };
    state.lastPlayed[id] = Date.now();
    /* Quick Resume: недавняя сессия доступна для быстрого входа */
    state.quickResume = (state.quickResume || []).filter(x => x && x.id !== id);
    state.quickResume.unshift({ id, at: Date.now() });
    state.quickResume = state.quickResume.slice(0, 5);
    save();
  }

  const origStart = Launch.start.bind(Launch);
  Launch.start = function (id) {
    beginSession(id);
    return origStart(id);
  };
  const origClose = Launch.close.bind(Launch);
  Launch.close = function () {
    endSession();
    return origClose();
  };
  const origAbort = Launch.abort.bind(Launch);
  Launch.abort = function () {
    endSession();
    return origAbort();
  };

  function decorateGame(html, params) {
    const g = getGame(params.id);
    if (!g) return html;
    const last = state.lastPlayed[g.id];
    const stats = `<div class="gpstats">
      <span>${icon('clock')} ${fmtMin(playtimeOf(g.id))}</span>
      <span class="gpstats__trophies" data-extra-trophies="${g.id}">${icon('trophy')} ${trophyEarned(g)} / ${trophyTotal(g)}</span>
      <span>${icon('clock')} ${last ? 'Играли ' + fmtDate(last) : 'Ещё не запускали'}</span>
    </div>`;
    return html.replace('<div class="gp2buy">', stats + '<div class="gp2buy">');
  }

  function bindGame(root, params) {
    const g = getGame(params.id);
    if (!g) return;
    const buy = root.querySelector('.gp2buy');
    if (buy && isInstalled(g.id) && !buy.querySelector('[data-extra-uninstall]')) {
      const btn = document.createElement('button');
      btn.className = 'btn btn--ghost';
      btn.dataset.extraUninstall = g.id;
      btn.innerHTML = `${icon('trash')} Удалить`;
      btn.addEventListener('click', () => confirmUninstall(g));
      buy.appendChild(btn);
    }
    root.querySelector('[data-extra-trophies]')?.addEventListener('click', () => openTrophies(g));
  }

  function openTrophies(g) {
    if (!g) return;
    const total = trophyTotal(g);
    const earned = trophyEarned(g);
    const defs = [
      { tier: 'platinum', name: 'Платина', desc: 'Получить все трофеи' },
      { tier: 'gold', name: 'Золото', desc: 'Пройти основной сюжет' },
      { tier: 'silver', name: 'Серебро', desc: 'Собрать коллекцию' },
      { tier: 'silver', name: 'Серебро', desc: 'Победить босса' },
      { tier: 'bronze', name: 'Бронза', desc: 'Первый трофей' },
      { tier: 'bronze', name: 'Бронза', desc: 'Открыть секрет' },
      { tier: 'bronze', name: 'Бронза', desc: 'Прокачать навык' },
      { tier: 'bronze', name: 'Бронза', desc: 'Завершить испытание' }
    ];
    const rows = defs.map((d, i) => `<div class="trophy-row ${i < earned ? 'is-on' : ''}">
      <span class="trophy-tier trophy-tier--${d.tier}">${icon('trophy')}</span>
      <div class="trophy-body"><b>${d.name}</b><small>${d.desc}</small></div>
      <span class="trophy-state">${i < earned ? 'Получен' : 'Не получен'}</span>
    </div>`).join('');
    const pct = total ? Math.round(earned / total * 100) : 0;
    Layer.open(`<div class="trophies">
      <div class="dlm__head"><div><p class="eyebrow">Трофеи</p><h2>${esc(g.title)}</h2><p>${earned} из ${total} получено · ${pct}%</p></div><button class="iconbtn" data-extra-trophiesclose>${icon('x')}</button></div>
      <div class="trophy-progress"><i style="width:${pct}%"></i></div>
      ${rows}
    </div>`, {
      cls: 'layer--center layer--wide',
      onMount(el) { el.querySelector('[data-extra-trophiesclose]')?.addEventListener('click', () => Layer.close()); }
    });
  }

  function openTrophiesForLast() {
    const ids = Object.keys(state.lastPlayed || {}).sort((a, b) => state.lastPlayed[b] - state.lastPlayed[a]);
    const id = ids[0] || (state.gameOrder || []).find(id => isInstalled(id)) || 'gta';
    openTrophies(getGame(id) || getGame('gta'));
  }

  function confirmUninstall(g) {
    dialog({
      title: `Удалить «${g.title}»?`,
      text: 'Игра останется в библиотеке, но освободит место. Установить можно снова.',
      iconName: 'trash',
      tone: 'danger',
      actions: [
        { label: 'Удалить', cls: 'btn--danger', onClick: () => {
          state.removed = [...new Set([...state.removed, g.id])];
          g.installed = false;
          save();
          toast(`«${g.title}» удалена с консоли`, 'trash', 2200);
          if (window.Home) Home.refresh();
          Router.render();
        } },
        { label: 'Отмена', cls: 'btn--ghost', onClick: () => {} }
      ]
    });
  }

  function decorateLibrary(html) {
    const installed = state.gameOrder.map(getGame).filter(g => g && isInstalled(g.id));
    const size = installed.reduce((n, g) => n + (g.size || 0), 0);
    const time = state.gameOrder.reduce((n, id) => n + playtimeOf(id), 0);
    const trophies = state.gameOrder.reduce((n, id) => { const g = getGame(id); return n + (g ? trophyEarned(g) : 0); }, 0);
    const stats = `<div class="libstats">
      <span>${icon('folder')} Игр в библиотеке: <b>${state.gameOrder.length}</b></span>
      <span>${icon('download')} Установлено: <b>${installed.length}</b></span>
      <span>${icon('storage')} Занято: <b>${Math.round(size)} ГБ</b></span>
      <span>${icon('clock')} В играх: <b>${fmtMin(time)}</b></span>
      <span>${icon('trophy')} Трофеев: <b>${trophies}</b></span>
    </div>`;
    return html.replace('<div class="toolbar">', stats + '<div class="toolbar">');
  }

  function wishButton(id) {
    const on = state.storeFavs.includes(id);
    return `<button class="sc2-wish ${on ? 'is-on' : ''}" data-extra-wish="${id}" title="В избранное">${icon('heart')}</button>`;
  }

  function decorateStore(html) {
    html = html.replace(/<div class="store-card2" data-storeopen="([^"]+)">/g, (m, id) => `<div class="store-card2" data-storeopen="${id}">${wishButton(id)}`);
    html = html.replace('<div class="store-cats">', '<div class="extra-store-actions"><button class="segchip" data-extra-history>История покупок</button><button class="segchip" data-extra-wishfilter>Избранное</button></div><div class="store-cats">');
    return html;
  }

  function bindStore(root) {
    let wishOnly = false;
    const grid = root.querySelector('[data-sgrid]');
    const decorateCards = () => {
      if (!grid) return;
      grid.querySelectorAll('.store-card2').forEach(card => {
        const id = card.dataset.storeopen;
        card.tabIndex = 0;
        card.setAttribute('role', 'button');
        if (id && !card.querySelector('[data-extra-wish]')) {
          const b = document.createElement('button');
          b.type = 'button';
          b.className = 'sc2-wish ' + (state.storeFavs.includes(id) ? 'is-on' : '');
          b.dataset.extraWish = id;
          b.title = 'В избранное';
          b.innerHTML = icon('heart');
          card.appendChild(b);
        }
        if (card.querySelector('.sc2-badge--sale') && !card.querySelector('.sc2-timer')) {
          const t = document.createElement('span');
          t.className = 'sc2-timer';
          t.textContent = 'Скидка ещё 2 д 14 ч';
          card.querySelector('.sc2-body')?.appendChild(t);
        }
        if (wishOnly) card.style.display = state.storeFavs.includes(id) ? '' : 'none';
      });
    };
    if (grid) {
      decorateCards();
      if (window.MutationObserver) new MutationObserver(decorateCards).observe(grid, { childList: true });
      grid.addEventListener('click', (e) => {
        const b = e.target.closest('[data-extra-wish]');
        if (!b) return;
        e.preventDefault();
        e.stopPropagation();
        const id = b.dataset.extraWish;
        if (state.storeFavs.includes(id)) state.storeFavs = state.storeFavs.filter(x => x !== id);
        else state.storeFavs.push(id);
        save();
        b.classList.toggle('is-on', state.storeFavs.includes(id));
        toast(state.storeFavs.includes(id) ? 'Добавлено в избранное' : 'Убрано из избранного', 'heart', 1600);
      });
    }
    root.querySelector('[data-extra-wishfilter]')?.addEventListener('click', (e) => {
      wishOnly = !wishOnly;
      e.currentTarget.classList.toggle('is-on', wishOnly);
      if (grid) grid.querySelectorAll('.store-card2').forEach(c => {
        c.style.display = !wishOnly || state.storeFavs.includes(c.dataset.storeopen) ? '' : 'none';
      });
    });
    root.querySelector('[data-extra-history]')?.addEventListener('click', openHistory);
  }

  function openHistory() {
    const rows = (state.purchaseHistory || []).slice(0, 20).map(h => {
      const g = getGame(h.id);
      return `<div class="dlm__row"><span class="dlm__ico">${icon('store')}</span><div class="dlm__body"><b>${esc(g ? g.title : h.id)}</b><small>${fmtDate(h.at)} · ${formatRub(h.price)}</small></div></div>`;
    }).join('');
    Layer.open(`<div class="extra-history"><div class="dlm__head"><div><p class="eyebrow">PS Store</p><h2>История покупок</h2><p>Последние приобретения на этой консоли.</p></div><button class="iconbtn" data-extra-historyclose>${icon('x')}</button></div>${rows || '<div class="dlm__empty">Покупок пока нет.</div>'}</div>`, {
      cls: 'layer--center layer--wide',
      onMount(el) { el.querySelector('[data-extra-historyclose]')?.addEventListener('click', () => Layer.close()); }
    });
  }

  function partyHTML() {
    const members = (state.party.members || []).map(getFriend).filter(Boolean);
    const names = members.length ? members.map(f => f.name).join(', ') : 'Пригласите друзей';
    return `<div class="party-card ${state.party.open ? 'is-on' : ''}">
      <div class="party-card__main"><span class="party-card__ico">${icon('users')}</span><div><b>${state.party.open ? 'Party' : 'Голосовой чат'}</b><span>${state.party.open ? names : 'Создайте party и общайтесь с друзьями'}</span></div></div>
      <button class="btn btn--ghost btn--sm" data-extra-party>${state.party.open ? 'Управлять' : 'Создать party'}</button>
    </div>`;
  }

  function activityHTML() {
    const f = state.friends || [];
    const rows = [
      f[0] ? `${esc(f[0].name)} играет в ${esc(f[0].game || 'Hogwarts Legacy')}` : 'Друзья скоро появятся в сети',
      f[1] ? `${esc(f[1].name)} получил новый трофей` : 'Новых трофеев пока нет',
      f[2] ? `${esc(f[2].name)} в сети` : 'Пригласите друзей'
    ];
    return `<div class="activityfeed"><h3>Активность</h3>${rows.map(t => `<div class="activityfeed__item"><span class="dot"></span>${t}</div>`).join('')}</div>`;
  }

  function decorateFriends(html) {
    return html.replace('<div class="friends2">', `<div class="friends2">${partyHTML()}${activityHTML()}`);
  }

  function bindFriends(root) {
    root.querySelector('[data-extra-party]')?.addEventListener('click', openParty);
  }

  function openParty() {
    if (!state.party.open) {
      state.party.open = true;
      state.party.voice = true;
      state.party.members = state.party.members || [];
      save();
    }
    const online = (state.friends || []).filter(f => f.status === 'online');
    const rows = online.map(f => {
      const on = state.party.members.includes(f.id);
      return `<button class="party-friend ${on ? 'is-on' : ''}" data-extra-partyinvite="${f.id}">
        ${avatarHTML(f, 'avatar avatar--sm')}<span>${esc(f.name)}</span><b>${on ? 'В party' : 'Пригласить'}</b>
      </button>`;
    }).join('');
    Layer.open(`<div class="party-panel">
      <div class="dlm__head"><div><p class="eyebrow">Сообщество</p><h2>Party</h2><p>${state.party.voice ? 'Голосовой чат включён' : 'Голосовой чат выключен'}</p></div><button class="iconbtn" data-extra-partyclose>${icon('x')}</button></div>
      <div class="party-list">${rows || '<div class="dlm__empty">Нет друзей онлайн.</div>'}</div>
      <div class="dialog__actions"><button class="btn ${state.party.voice ? 'btn--primary' : 'btn--ghost'}" data-extra-partyvoice>${icon('users')} ${state.party.voice ? 'Выключить голос' : 'Включить голос'}</button><button class="btn btn--ghost" data-extra-partyclose2>Закрыть</button></div>
    </div>`, {
      cls: 'layer--center',
      onMount(el) {
        el.querySelector('[data-extra-partyclose]')?.addEventListener('click', () => { Layer.close(); Router.render(); });
        el.querySelector('[data-extra-partyclose2]')?.addEventListener('click', () => { Layer.close(); Router.render(); });
        el.querySelectorAll('[data-extra-partyinvite]').forEach(b => b.addEventListener('click', () => {
          const id = b.dataset.extraPartyinvite;
          if (state.party.members.includes(id)) state.party.members = state.party.members.filter(x => x !== id);
          else state.party.members.push(id);
          save();
          b.classList.toggle('is-on', state.party.members.includes(id));
          b.querySelector('b').textContent = state.party.members.includes(id) ? 'В party' : 'Пригласить';
          toast(state.party.members.includes(id) ? 'Приглашение отправлено' : 'Убран из party', 'users', 1600);
        }));
        el.querySelector('[data-extra-partyvoice]')?.addEventListener('click', () => {
          state.party.voice = !state.party.voice;
          save();
          Layer.close();
          openParty();
        });
      }
    });
  }

  function decorateMedia(html) {
    const rows = Object.entries(state.watch || {}).slice(0, 3).map(([key, w]) => {
      const pct = Math.max(0, Math.min(100, +(w.pct || 0)));
      return `<button class="watchrow" data-extra-watch="${esc(key)}"><span class="watchrow__art">${icon('play')}</span><span class="watchrow__body"><b>${esc(w.title)}</b><small>${esc(w.app)} · ${pct}%</small><i><em style="width:${pct}%"></em></i></span></button>`;
    }).join('');
    if (!rows) return html;
    const block = `<div class="section-title"><span>Продолжить</span><span class="count-pill">${Object.keys(state.watch).length}</span></div><div class="watchlist">${rows}</div>`;
    return html.replace('<div class="section-title">', block + '<div class="section-title">');
  }

  function bindMedia(root) {
    root.querySelectorAll('[data-extra-watch]').forEach(b => b.addEventListener('click', () => openWatch(b.dataset.extraWatch)));
  }

  function openWatch(key) {
    const w = state.watch[key];
    if (!w) return;
    let pct = Math.max(0, Math.min(100, +(w.pct || 0)));
    let playing = true;
    let timer = null;
    Layer.open(`<div class="miniplayer">
      <div class="miniplayer__head"><div><p class="eyebrow">${esc(w.app)}</p><h2>${esc(w.title)}</h2></div><button class="iconbtn" data-mpclose>${icon('x')}</button></div>
      <div class="miniplayer__art">${icon('play')}</div>
      <div class="mpbar"><i data-mpbar style="width:${pct}%"></i></div>
      <div class="mpstats"><span data-mppct>${pct}%</span><span>${pct >= 100 ? 'Просмотрено' : 'Продолжить просмотр'}</span></div>
      <div class="mpcontrols"><button class="btn btn--ghost btn--sm" data-mpseek="-10">−10 сек</button><button class="btn btn--primary btn--sm" data-mpplay>${icon('pause')} Пауза</button><button class="btn btn--ghost btn--sm" data-mpseek="10">+10 сек</button></div>
    </div>`, {
      cls: 'layer--center layer--wide',
      onMount(el) {
        const bar = el.querySelector('[data-mpbar]');
        const pctEl = el.querySelector('[data-mppct]');
        const playBtn = el.querySelector('[data-mpplay]');
        const render = () => {
          bar.style.width = pct + '%';
          pctEl.textContent = Math.round(pct) + '%';
          w.pct = pct; save();
          playBtn.innerHTML = playing ? icon('pause') + ' Пауза' : icon('play') + ' Смотреть';
        };
        timer = setInterval(() => { if (!document.body.contains(el)) { clearInterval(timer); return; } if (playing) { pct = Math.min(100, pct + 0.6); render(); } }, 500);
        el.querySelector('[data-mpclose]')?.addEventListener('click', () => { clearInterval(timer); Layer.close(); Router.render(); });
        el.querySelectorAll('[data-mpseek]').forEach(b => b.addEventListener('click', () => { pct = Math.max(0, Math.min(100, pct + Number(b.dataset.mpseek))); render(); }));
        playBtn.addEventListener('click', () => { playing = !playing; render(); });
        render();
      }
    });
  }

  function decorateSettings(html) { return html; }

  /* персонализация: акцентный цвет интерфейса */
  const ACCENTS = [
    { id: 'blue', name: 'Синий', c: '#2f7df6', c2: '#6aa9ff', c3: '#a9cdff' },
    { id: 'cyan', name: 'Бирюзовый', c: '#00a8cc', c2: '#4dd6f0', c3: '#a5ecfa' },
    { id: 'green', name: 'Зелёный', c: '#2fbf71', c2: '#6fdc9c', c3: '#b2f0cd' },
    { id: 'orange', name: 'Оранжевый', c: '#f6833f', c2: '#ffa66e', c3: '#ffd3b5' },
    { id: 'violet', name: 'Фиолетовый', c: '#8c50ff', c2: '#b18cff', c3: '#d9c7ff' },
    { id: 'rose', name: 'Розовый', c: '#f64f8f', c2: '#ff87b1', c3: '#ffc7db' }
  ];
  function applyAccent(id) {
    const a = ACCENTS.find(x => x.id === id) || ACCENTS[0];
    const s = document.documentElement.style;
    s.setProperty('--blue', a.c);
    s.setProperty('--blue-2', a.c2);
    s.setProperty('--blue-3', a.c3);
  }
  if (typeof state.settings.accent === 'string') applyAccent(state.settings.accent);

  function bindSettingsExtras(root) {
    const inner = root.querySelector('.settings__inner');
    if (!inner || inner.querySelector('[data-extra-appearance]')) return;
    const group = document.createElement('div');
    group.dataset.extraAppearance = '1';
    group.innerHTML = `<div class="set-group extra-appearance"><h3>Оформление и управление</h3>
      <div class="setrow"><div class="setrow__txt"><b>Обои главного экрана</b><span>Фон интерфейса</span></div><div class="wallpapers">${Object.entries(WALLPAPERS).map(([k]) => `<button class="wall-swatch wall-${k} ${state.user.wallpaper === k ? 'is-on' : ''}" data-extra-wall="${k}" title="${k}"></button>`).join('')}<label class="wall-swatch wall-swatch--custom ${state.user.wallpaper === 'custom' ? 'is-on' : ''}" title="Свои обои">${icon('plus')}<input type="file" accept="image/*" hidden data-extra-wallfile></label></div></div>
      <div class="setrow"><div class="setrow__txt"><b>Акцент интерфейса</b><span>Цвет кнопок и подсветки меню</span></div><div class="accswatches">${ACCENTS.map(a => `<button class="accsw ${((state.settings.accent || 'blue') === a.id) ? 'is-on' : ''}" data-extra-acc="${a.id}" style="--sw:${a.c}" title="${a.name}" aria-label="${a.name}"></button>`).join('')}</div></div>
      <div class="setrow"><div class="setrow__txt"><b>Звуки интерфейса</b><span>Короткие щелчки при нажатии</span></div><button class="switch ${state.settings.uiSounds ? 'is-on' : ''}" data-extra-sounds role="switch" aria-checked="${state.settings.uiSounds}"></button></div>
      <div class="setrow"><div class="setrow__txt"><b>Геймпад</b><span>Управление контроллером</span></div><button class="switch ${state.settings.gamepad !== false ? 'is-on' : ''}" data-extra-gamepad role="switch" aria-checked="${state.settings.gamepad !== false}"></button></div>
      <div class="setrow"><div class="setrow__txt"><b>Сброс настроек</b><span>Вернуть настройки или начать консоль с нуля</span></div><button class="btn btn--ghost btn--sm" data-extra-factory>${icon('restart')} Сбросить</button></div>
    </div>`;
    inner.appendChild(group);
    root.querySelectorAll('[data-doc]').forEach(b => b.addEventListener('click', () => docDialog(b.dataset.doc)));
    group.querySelectorAll('[data-extra-acc]').forEach(b => b.addEventListener('click', () => {
      state.settings.accent = b.dataset.extraAcc;
      save();
      applyAccent(state.settings.accent);
      group.querySelectorAll('[data-extra-acc]').forEach(x => x.classList.toggle('is-on', x === b));
    }));
    group.querySelectorAll('[data-extra-wall]').forEach(b => b.addEventListener('click', () => {
      state.user.wallpaper = b.dataset.extraWall;
      save();
      applyWallpaper();
      group.querySelectorAll('[data-extra-wall]').forEach(x => x.classList.toggle('is-on', x === b));
      group.querySelector('.wall-swatch--custom')?.classList.remove('is-on');
      toast('Обои изменены', 'display', 1600);
    }));
    group.querySelector('[data-extra-wallfile]')?.addEventListener('change', (e) => {
      const f = e.target.files && e.target.files[0];
      if (!f) return;
      const rd = new FileReader();
      rd.onload = () => {
        fitImage(rd.result, 1280, 720, 0.8, (url) => {
          if (!url) { toast('Не удалось обработать изображение', 'info'); return; }
          state.user.wallpaperCustom = url;
          state.user.wallpaper = 'custom';
          save();
          applyWallpaper();
          group.querySelectorAll('[data-extra-wall]').forEach(x => x.classList.remove('is-on'));
          group.querySelector('.wall-swatch--custom')?.classList.add('is-on');
          toast('Свои обои применены', 'display', 1800);
        });
      };
      rd.readAsDataURL(f);
    });
    group.querySelector('[data-extra-sounds]')?.addEventListener('click', (e) => {
      state.settings.uiSounds = !state.settings.uiSounds;
      save();
      e.currentTarget.classList.toggle('is-on', state.settings.uiSounds);
      e.currentTarget.setAttribute('aria-checked', state.settings.uiSounds);
      toast(state.settings.uiSounds ? 'Звуки включены' : 'Звуки выключены', 'check', 1600);
    });
    group.querySelector('[data-extra-gamepad]')?.addEventListener('click', (e) => {
      state.settings.gamepad = state.settings.gamepad === false;
      save();
      e.currentTarget.classList.toggle('is-on', state.settings.gamepad !== false);
      e.currentTarget.setAttribute('aria-checked', state.settings.gamepad !== false);
      toast(state.settings.gamepad !== false ? 'Геймпад включён' : 'Геймпад выключен', 'controller', 1600);
    });
    group.querySelector('[data-extra-factory]')?.addEventListener('click', factoryDialog);
  }

  /* просмотр документов проекта */
  function docDialog(kind) {
    const d = window.PS5_DOCS || {};
    const titles = { terms: 'Пользовательское соглашение', license: 'Лицензия MIT', notice: 'Сторонние материалы' };
    const urls = { terms: d.termsUrl, license: d.licenseUrl, notice: d.noticeUrl };
    const text = String(d[kind] || 'Документ недоступен');
    const esc = (t) => t.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
    Layer.open('<div class="notifpanel">' +
      '<div class="dlm__head"><div><p class="eyebrow">Документы</p><h2>' + (titles[kind] || 'Документ') + '</h2></div><button class="iconbtn" data-tcclose aria-label="Закрыть">' + icon('x') + '</button></div>' +
      '<pre class="doc-pre">' + esc(text) + '</pre>' +
      '<div class="tc-links"><a class="btn btn--ghost btn--sm" href="' + (d.repo || 'https://github.com/rusty-prdc/ps5-ui-simulator') + '" target="_blank" rel="noopener">GitHub проекта</a>' + (urls[kind] ? '<a class="btn btn--ghost btn--sm" href="' + urls[kind] + '" target="_blank" rel="noopener">Открыть на GitHub</a>' : '') + '</div>' +
      '<div class="fr-actions"><button class="btn btn--primary" data-tcclose>Понятно</button></div>' +
    '</div>', {
      cls: 'layer--center',
      onMount(el) { el.querySelectorAll('[data-tcclose]').forEach(b => b.addEventListener('click', () => Layer.close())); }
    });
  }

  /* соглашение внутри игры */
  function termsDialog() {
    Layer.open('<div class="notifpanel">' +
      '<div class="dlm__head"><div><p class="eyebrow">Документы</p><h2>Пользовательское соглашение</h2></div><button class="iconbtn" data-tcclose aria-label="Закрыть">' + icon('x') + '</button></div>' +
      '<div class="tc-body">' +
        '<p><b>Неофициальный проект.</b> PS5 UI Simulator не связан с Sony Interactive Entertainment и не одобрен ею. PlayStation, PS5 и DualSense — товарные знаки Sony.</p>' +
        '<p><b>Код — MIT.</b> Обложки игр, кадры и логотипы принадлежат правообладателям и используются только для демонстрации.</p>' +
        '<p><b>Демонстрация.</b> Цены, баланс, покупки и запуск игр — имитация: никакие игры здесь не запускаются.</p>' +
        '<p><b>Данные</b> хранятся только на вашем устройстве. Проект для пользователей <b>18+</b>.</p>' +
        '<div class="tc-links">' +
          '<a class="btn btn--ghost btn--sm" href="https://github.com/rusty-prdc/ps5-ui-simulator" target="_blank" rel="noopener">GitHub проекта</a>' +
          '<a class="btn btn--ghost btn--sm" href="https://github.com/rusty-prdc/ps5-ui-simulator/blob/main/TERMS.md" target="_blank" rel="noopener">Полный текст (TERMS.md)</a>' +
        '</div>' +
      '</div>' +
      '<div class="fr-actions"><button class="btn btn--primary" data-tcclose>Понятно</button></div>' +
    '</div>', {
      cls: 'layer--center',
      onMount(el) {
        el.querySelectorAll('[data-tcclose]').forEach(b => b.addEventListener('click', () => Layer.close()));
      }
    });
  }

  /* подтверждение сброса */
  function factoryDialog() {
    Layer.open(`<div class="notifpanel">
      <div class="dlm__head"><div><p class="eyebrow">Система</p><h2>Сброс до заводских настроек</h2></div><button class="iconbtn" data-fcclose aria-label="Закрыть">${icon('x')}</button></div>
      <p class="fr-warn">«Сбросить настройки» вернёт только настройки и оформление — библиотека, покупки и профиль останутся. «Полный сброс» начнёт консоль с нуля: мастер первого запуска и пустая библиотека.</p>
      <div class="fr-actions"><button class="btn btn--ghost" data-fcclose>Отмена</button><button class="btn btn--ghost" data-fcsoft>${icon('restart')} Сбросить настройки</button><button class="btn btn--accent" data-fcgo>${icon('restart')} Полный сброс</button></div>
    </div>`, {
      cls: 'layer--center',
      onMount(el) {
        el.querySelectorAll('[data-fcclose]').forEach(b => b.addEventListener('click', () => Layer.close()));
        el.querySelector('[data-fcsoft]')?.addEventListener('click', () => softReset());
        el.querySelector('[data-fcgo]')?.addEventListener('click', () => factoryReset());
      }
    });
  }

  const baseRender = Views.render.bind(Views);
  const baseMount = Views.mount.bind(Views);

  Views.render = function (name, params = {}) {
    let html = baseRender(name, params);
    if (name === 'game') html = decorateGame(html, params);
    else if (name === 'library') html = decorateLibrary(html);
    else if (name === 'store') html = decorateStore(html);
    else if (name === 'friends') html = decorateFriends(html);
    else if (name === 'apps') html = decorateMedia(html);
    else if (name === 'settings') html = decorateSettings(html);
    return html;
  };

  Views.mount = function (name, params = {}) {
    baseMount(name, params);
    const root = document.getElementById('viewRoot');
    if (!root) return;
    if (name === 'game') bindGame(root, params);
    else if (name === 'store') bindStore(root);
    else if (name === 'friends') bindFriends(root);
    else if (name === 'apps') bindMedia(root);
    else if (name === 'settings') bindSettingsExtras(root);
  };

  let audioCtx = null;

  function navRoot() {
    if (window.GameBoot && GameBoot.navRoot) { const r = GameBoot.navRoot(); if (r) return r; }
    if (window.Layer && Layer.isOpen) return document.querySelector('#layer .layer__panel');
    if (window.Router && Router.stack && Router.stack.length) return document.getElementById('viewRoot');
    return null;
  }

  function navItems(root) {
    if (!root) return [];
    const sel = 'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
    return [...root.querySelectorAll(sel)].filter(el => {
      const r = el.getBoundingClientRect();
      const cs = getComputedStyle(el);
      return r.width > 2 && r.height > 2 && cs.display !== 'none' && cs.visibility !== 'hidden' && !el.closest('[hidden]');
    });
  }

  function focusItem(el) {
    if (!el) return;
    try { el.focus({ preventScroll: true }); } catch (e) { el.focus(); }
    try { el.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } catch (e) {}
  }

  function moveFocus(root, key) {
    const items = navItems(root);
    if (!items.length) return;
    const cur = document.activeElement;
    let idx = items.indexOf(cur);
    if (idx < 0) { focusItem(items[0]); return; }
    const a = items[idx].getBoundingClientRect();
    const ax = a.left + a.width / 2;
    const ay = a.top + a.height / 2;
    let best = null;
    let bestScore = Infinity;
    items.forEach((el, i) => {
      if (i === idx) return;
      const r = el.getBoundingClientRect();
      const x = r.left + r.width / 2;
      const y = r.top + r.height / 2;
      const dx = x - ax;
      const dy = y - ay;
      let primary, secondary;
      if (key === 'ArrowLeft') { if (dx >= -4) return; primary = -dx; secondary = Math.abs(dy); }
      else if (key === 'ArrowRight') { if (dx <= 4) return; primary = dx; secondary = Math.abs(dy); }
      else if (key === 'ArrowUp') { if (dy >= -4) return; primary = -dy; secondary = Math.abs(dx); }
      else { if (dy <= 4) return; primary = dy; secondary = Math.abs(dx); }
      const score = primary + secondary * 0.65;
      if (score < bestScore) { bestScore = score; best = el; }
    });
    if (!best) {
      const order = [...items];
      const next = (key === 'ArrowLeft' || key === 'ArrowUp') ? order[order.length - 1] : order[0];
      focusItem(next);
      return;
    }
    focusItem(best);
  }

  document.addEventListener('keydown', (e) => {
    if (e.defaultPrevented) return;
    if (window.Boot && Boot.active) return;
    if (window.Lock && Lock.on) return;
    if (window.Launch && Launch.active && !(window.GameBoot && GameBoot.navRoot())) return;
    const tag = (document.activeElement && document.activeElement.tagName || '').toLowerCase();
    const typing = tag === 'input' || tag === 'textarea' || tag === 'select' || (document.activeElement && document.activeElement.isContentEditable);
    const root = navRoot();
    if (!root) return;
    if (typing) return;
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) {
      e.preventDefault();
      e.stopPropagation();
      moveFocus(root, e.key);
      if (window.Sfx) Sfx.nav();
      return;
    }
    if (e.key === 'Enter') {
      const cur = document.activeElement;
      const target = cur && root.contains(cur) && cur !== root ? cur : root.querySelector('button:not([disabled]), [tabindex="0"]');
      if (target) {
        e.preventDefault();
        e.stopPropagation();
        target.click();
      }
      return;
    }
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      if (window.Sfx) Sfx.back();
      if (window.Layer && Layer.isOpen) Layer.close();
      else if (window.Router && Router.stack.length) Router.back();
    }
  }, true);

  /* Оригинальные звуки PS: мягкие щелчки навигации, select/back, чайм PS-кнопки */
  const Sfx = {
    ctx: null,
    pad: null,
    ensure() {
      try {
        audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
        if (audioCtx.state === 'suspended') audioCtx.resume();
        this.ctx = audioCtx;
        return audioCtx;
      } catch (e) { return null; }
    },
    vol(v) {
      const master = 0.45 + Math.min(100, Math.max(0, state.settings.volume || 70)) / 100 * 0.55;
      return v * master;
    },
    blip(f0, f1, dur, v, type, delay) {
      if (!state.settings.uiSounds) return;
      const ctx = this.ensure();
      if (!ctx) return;
      try {
        const t = ctx.currentTime + (delay || 0);
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = type || 'sine';
        o.frequency.setValueAtTime(f0, t);
        if (f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(Math.max(0.0002, this.vol(v)), t + 0.007);
        g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        o.connect(g); g.connect(ctx.destination);
        o.start(t); o.stop(t + dur + 0.03);
      } catch (e) {}
    },
    /* переход по элементам — короткий мягкий тик */
    nav() { this.blip(1150, 820, 0.05, 0.026, 'sine'); },
    /* подтверждение — светлый всплеск вверх */
    select() { this.blip(640, 1040, 0.09, 0.04, 'triangle'); },
    /* отмена/назад — мягкий спад вниз */
    back() { this.blip(760, 430, 0.1, 0.036, 'sine'); },
    /* ошибка — приглушённый короткий импульс */
    error() { this.blip(320, 210, 0.12, 0.045, 'square'); },
    /* уведомление — светлый бинг вверх */
    notify() { this.blip(1046.5, 1318.5, 0.14, 0.038, 'sine'); },
    /* трофей — мелодичный восходящий, как на PS */
    trophy() {
      this.blip(659.25, 659.25, 0.15, 0.048, 'triangle', 0);
      this.blip(880, 880, 0.15, 0.044, 'triangle', 0.1);
      this.blip(1108.73, 1108.73, 0.42, 0.05, 'triangle', 0.2);
      this.blip(1318.51, 1318.51, 0.4, 0.018, 'sine', 0.2);
    },
    /* чайм PS-кнопки — двухнотный, как на консоли */
    ps() {
      if (!state.settings.uiSounds) return;
      this.blip(587.33, 587.33, 0.32, 0.045, 'sine', 0);
      this.blip(1174.66, 1174.66, 0.3, 0.014, 'sine', 0);
      this.blip(880, 880, 0.5, 0.04, 'sine', 0.13);
      this.blip(1760, 1760, 0.45, 0.012, 'sine', 0.13);
    },
    /* эмбиент-луп экрана загрузки игры */
    loadLoop(on) {
      const ctx = this.ensure();
      if (!ctx) return;
      if (on) {
        if (!state.settings.uiSounds || this.pad) return;
        try {
          const t = ctx.currentTime;
          const master = ctx.createGain();
          master.gain.setValueAtTime(0.0001, t);
          master.gain.exponentialRampToValueAtTime(Math.max(0.002, this.vol(0.05)), t + 2.5);
          const filter = ctx.createBiquadFilter();
          filter.type = 'lowpass';
          filter.frequency.value = 950;
          filter.Q.value = 0.5;
          const lfo = ctx.createOscillator();
          lfo.frequency.value = 0.06;
          const lfoGain = ctx.createGain();
          lfoGain.gain.value = 380;
          lfo.connect(lfoGain);
          lfoGain.connect(filter.frequency);
          lfo.start(t);
          const freqs = [110, 164.81, 220, 329.63]; /* A2 · E3 · A3 · E4 — эмбиент-пэд */
          const oscs = freqs.map((f, i) => {
            const o = ctx.createOscillator();
            o.type = i % 2 ? 'sine' : 'triangle';
            o.frequency.value = f;
            o.detune.value = (i - 1.5) * 5;
            const g = ctx.createGain();
            g.gain.value = i === 0 ? 0.34 : 0.22;
            o.connect(g);
            g.connect(filter);
            o.start(t);
            return o;
          });
          filter.connect(master);
          master.connect(ctx.destination);
          this.pad = { oscs, lfo, master };
        } catch (e) { this.pad = null; }
      } else if (this.pad) {
        try {
          const p = this.pad;
          this.pad = null;
          const t = ctx.currentTime;
          p.master.gain.cancelScheduledValues(t);
          p.master.gain.setValueAtTime(Math.max(0.0001, p.master.gain.value), t);
          p.master.gain.exponentialRampToValueAtTime(0.0001, t + 1.1);
          p.oscs.forEach(o => { try { o.stop(t + 1.3); } catch (e) {} });
          try { p.lfo.stop(t + 1.3); } catch (e) {}
        } catch (e) {}
      }
    }
  };
  window.Sfx = Sfx;

  document.addEventListener('click', (e) => {
    if (!e.target.closest('button, .btn, .segchip, .iconbtn, .settings__item')) return;
    if (matchMedia('(pointer:coarse)').matches && navigator.vibrate) {
      try { navigator.vibrate(8); } catch (err) {}
    }
    if (!state.settings.uiSounds) return;
    if (e.target.closest('#psBtn')) return; /* чайм играет Power.menu() */
    Sfx.select();
  }, true);

  const padPrev = {};
  let stickAt = 0;
  window.addEventListener('gamepadconnected', () => toast('Геймпад подключён', 'controller', 2200));
  window.addEventListener('gamepaddisconnected', () => toast('Геймпад отключён', 'controller', 1800));
  setInterval(() => {
    if (state.settings.gamepad === false || !navigator.getGamepads) return;
    const pads = navigator.getGamepads();
    const pad = pads && pads[0];
    if (!pad) return;
    const tag = (document.activeElement && document.activeElement.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
    const now = Date.now();
    const ax = pad.axes[0] || 0;
    const ay = pad.axes[1] || 0;
    if (now - stickAt > 240) {
      let key = null;
      if (Math.abs(ax) > 0.6 && Math.abs(ax) >= Math.abs(ay)) key = ax < 0 ? 'ArrowLeft' : 'ArrowRight';
      else if (Math.abs(ay) > 0.6) key = ay < 0 ? 'ArrowUp' : 'ArrowDown';
      if (key) {
        document.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
        stickAt = now;
      }
    }
    const map = { 12: 'ArrowUp', 13: 'ArrowDown', 14: 'ArrowLeft', 15: 'ArrowRight', 0: 'Enter', 1: 'Escape', 9: 'p', 8: 'm' };
    Object.keys(map).forEach(idx => {
      const pressed = pad.buttons[idx] && pad.buttons[idx].pressed;
      if (pressed && !padPrev[idx]) {
        document.dispatchEvent(new KeyboardEvent('keydown', { key: map[idx], bubbles: true }));
      }
      padPrev[idx] = pressed;
    });
  }, 100);

  /* свайпы от краёв экрана: снизу вверх — меню ПС-кнопки, сверху вниз — уведомления */
  let swStart = null;
  document.addEventListener('touchstart', (e) => {
    if (e.touches.length !== 1) { swStart = null; return; }
    const t = e.touches[0];
    const h = window.innerHeight;
    swStart = {
      x: t.clientX, y: t.clientY,
      zone: t.clientY > h * 0.82 ? 'bottom' : (t.clientY < h * 0.14 ? 'top' : null)
    };
  }, { passive: true });
  document.addEventListener('touchend', (e) => {
    const start = swStart;
    swStart = null;
    if (!start || !start.zone) return;
    const t = e.changedTouches[0];
    if (!t) return;
    const dx = t.clientX - start.x;
    const dy = t.clientY - start.y;
    if (Math.abs(dx) > Math.abs(dy) + 40) return;
    if (window.Boot && Boot.active) return;
    if (start.zone === 'bottom' && dy < -70) {
      if (t.clientX < window.innerWidth * 0.22) return; /* не мешать тач-джойстику */
      if (window.Layer && Layer.isOpen) return;
      if (window.Power) Power.menu();
    } else if (start.zone === 'top' && dy > 60) {
      if (window.Notify) Notify.panel();
    }
  }, { passive: true });

  /* одноразовое живое уведомление: друг зашёл в игру */
  setTimeout(() => {
    if (!window.Notify || !state.friends || !state.friends.length) return;
    const online = state.friends.filter(f => f.status === 'online');
    if (!online.length) return;
    const f = online[Math.floor(Math.random() * online.length)];
    const games = (state.gameOrder || []).map(id => (window.getGame ? getGame(id) : null)).filter(Boolean);
    if (!games.length) return;
    const g = games[Math.floor(Math.random() * games.length)];
    Notify.push({ ico: 'users', title: 'Друг зашёл в игру', text: `${f.name} запустил «${g.title}»` });
  }, 95000);

  return { applyWallpaper, openHistory, openParty, openTrophies, openTrophiesForLast };
})();

window.Extras = Extras;
