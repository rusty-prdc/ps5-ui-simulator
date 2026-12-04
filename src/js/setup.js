/* Мастер первого запуска (OOBE) — красивая плавная настройка консоли в одном HTML.
   Шаги: приветствие → аккаунт (новый/старый) → сеть → установка.
   Ключи: ps5os_oobe_v1 (run/done), ps5os_factory_v1 (новый PS5), ps5os_state_v2_def (старый профиль). */
(function () {
  const KEY = 'ps5os_oobe_v1';
  const FACTORY = 'ps5os_factory_v1';
  const LS = 'ps5os_state_v2';
  const LS_DEF = LS + '_def';

  function shouldRun() {
    if (window.__PS5_DESKTOP__) return false; /* в exe мастер показывает Electron */
    try {
      const p = new URLSearchParams(location.search).get('ps5');
      if (p === 'fresh' || p === 'default') return false;
      const v = localStorage.getItem(KEY);
      if (v === 'done') return false;
      if (v === 'run') return true;
      return !localStorage.getItem(LS);
    } catch (e) { return false; }
  }
  if (!shouldRun()) return;
  if (document.getElementById('s5root')) return;

  try { localStorage.setItem(KEY, 'run'); } catch (e) {}
  window.__PS5_OOBE = true;

  const css = `
  #s5root{position:fixed;inset:0;z-index:2147483000;overflow-x:hidden;overflow-y:auto;-webkit-overflow-scrolling:touch;background:#04070f;color:#eaf1ff;font-family:'Segoe UI',system-ui,-apple-system,Arial,sans-serif;user-select:none}
  #s5root *{box-sizing:border-box}
  #s5bg{position:absolute;inset:0;background:radial-gradient(1100px 760px at 78% 12%,rgba(47,125,246,.30),transparent 62%),radial-gradient(900px 640px at 12% 92%,rgba(0,132,255,.20),transparent 64%),linear-gradient(135deg,#04070f 0%,#071528 55%,#040c18 100%)}
  .s5orb{position:absolute;border-radius:50%;filter:blur(60px);opacity:.55;animation:s5float 16s ease-in-out infinite}
  .s5orb.a{width:520px;height:520px;left:-140px;top:-120px;background:rgba(47,125,246,.45)}
  .s5orb.b{width:460px;height:460px;right:-120px;bottom:-160px;background:rgba(0,200,255,.25);animation-delay:-6s}
  .s5orb.c{width:320px;height:320px;left:52%;top:58%;background:rgba(120,90,255,.22);animation-delay:-11s}
  @keyframes s5float{0%,100%{transform:translate3d(0,0,0)}33%{transform:translate3d(28px,-24px,0)}66%{transform:translate3d(-22px,18px,0)}}
  #s5grid{position:absolute;inset:0;background-image:linear-gradient(rgba(255,255,255,.028) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.028) 1px,transparent 1px);background-size:64px 64px;mask-image:radial-gradient(ellipse at 50% 40%,#000 30%,transparent 78%);-webkit-mask-image:radial-gradient(ellipse at 50% 40%,#000 30%,transparent 78%)}
  #s5app{position:relative;z-index:2;min-height:100%;display:flex;flex-direction:column;padding:38px 56px 34px}
  .s5top{display:flex;align-items:center;justify-content:space-between}
  .s5brand{display:flex;align-items:center;gap:14px;font-size:13px;letter-spacing:.3em;text-transform:uppercase;color:#9dbdf3}
  .s5mark{width:34px;height:34px;border-radius:10px;background:linear-gradient(145deg,#2f7df6,#0b3ea8);box-shadow:0 0 26px rgba(47,125,246,.6);position:relative}
  .s5mark::after{content:"";position:absolute;inset:9px;border:2px solid rgba(255,255,255,.9);border-radius:3px;transform:skewX(-12deg)}
  .s5count{font-size:13px;color:rgba(190,212,248,.55);letter-spacing:.12em}
  .s5stage{flex:1;display:flex;align-items:center;justify-content:center;position:relative}
  .s5panel{position:relative;width:min(980px,92vw);min-height:500px;border-radius:28px;padding:44px 52px 40px;background:linear-gradient(160deg,rgba(12,22,40,.86),rgba(6,12,24,.92));border:1px solid rgba(120,170,255,.22);box-shadow:0 60px 140px rgba(0,0,0,.65),inset 0 1px 0 rgba(255,255,255,.06);backdrop-filter:blur(18px);overflow:hidden}
  .s5panel::before{content:"";position:absolute;inset:-40% -10% auto;height:60%;background:radial-gradient(600px 220px at 25% 0%,rgba(70,140,255,.22),transparent 70%);pointer-events:none}
  .s5steps{position:relative}
  .s5step{display:none}
  .s5step.on{display:flex;flex-direction:column;justify-content:center;min-height:400px;animation:s5in .5s cubic-bezier(.22,1,.36,1)}
  @keyframes s5in{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}
  .s5eyebrow{font-size:12px;letter-spacing:.24em;text-transform:uppercase;color:#7fa6e8;margin-bottom:16px}
  .s5h1{font-size:44px;line-height:1.05;letter-spacing:-.03em;font-weight:700;margin:0 0 14px;background:linear-gradient(180deg,#fff,#c9dcff);-webkit-background-clip:text;background-clip:text;color:transparent}
  .s5lead{font-size:17px;line-height:1.5;color:rgba(208,224,255,.72);max-width:560px;margin:0}
  .s5actions{display:flex;gap:14px;align-items:center;margin-top:30px}
  .s5btn{display:inline-flex;align-items:center;justify-content:center;appearance:none;border:0;cursor:pointer;border-radius:14px;padding:15px 26px;min-height:52px;font-size:16px;font-weight:600;color:#fff;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.16);font-family:inherit;transition:transform .25s cubic-bezier(.22,1,.36,1),background .25s,box-shadow .25s,opacity .25s}
  .s5btn:hover{background:rgba(255,255,255,.13);transform:translateY(-1px)}
  .s5btn:active{transform:translateY(0) scale(.99)}
  .s5btn.primary{background:linear-gradient(135deg,#2f7df6,#1550c8);border-color:rgba(120,170,255,.5);box-shadow:0 14px 34px rgba(47,125,246,.35)}
  .s5btn.primary:hover{box-shadow:0 18px 42px rgba(47,125,246,.5);background:linear-gradient(135deg,#3d8bff,#1a5ad8)}
  .s5btn:disabled{opacity:.45;cursor:default;transform:none;box-shadow:none}
  .s5btn.ghost{background:transparent;border-color:rgba(160,190,255,.22);color:rgba(220,232,255,.8)}
  .s5accs{display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-top:26px;max-width:760px}
  .s5acc{display:block;position:relative;text-align:left;height:auto;padding:22px 22px 20px;border-radius:18px;cursor:pointer;color:#eaf1ff;background:rgba(255,255,255,.045);border:1px solid rgba(140,180,255,.2);font-family:inherit;transition:transform .3s cubic-bezier(.22,1,.36,1),border-color .3s,background .3s,box-shadow .3s}
  .s5acc:hover{transform:translateY(-3px);background:rgba(255,255,255,.075);border-color:rgba(140,180,255,.4)}
  .s5acc.on{border-color:rgba(90,162,255,.9);background:linear-gradient(160deg,rgba(47,125,246,.22),rgba(12,24,48,.6));box-shadow:0 18px 46px rgba(47,125,246,.28)}
  .s5ico{width:44px;height:44px;border-radius:12px;display:grid;place-items:center;margin-bottom:14px;background:rgba(120,170,255,.14);border:1px solid rgba(140,180,255,.25)}
  .s5ico svg{width:22px;height:22px;fill:none;stroke:#a9c8ff;stroke-width:1.8;stroke-linecap:round}
  .s5acc b{display:block;font-size:18px;margin-bottom:6px}
  .s5acc small{display:block;font-size:13.5px;line-height:1.45;color:rgba(200,218,250,.66)}
  .s5check{position:absolute;right:16px;top:16px;width:22px;height:22px;border-radius:50%;border:1.5px solid rgba(160,190,255,.35);transition:.3s}
  .s5acc.on .s5check{border-color:#5aa2ff;background:#2f7df6;box-shadow:0 0 18px rgba(90,162,255,.9)}
  .s5acc.on .s5check::after{content:"";position:absolute;left:7px;top:4px;width:5px;height:9px;border:2px solid #fff;border-top:0;border-left:0;transform:rotate(42deg)}
  .s5net{margin-top:22px;display:flex;flex-direction:column;gap:10px;max-width:620px}
  .s5row{display:flex;align-items:center;justify-content:space-between;padding:14px 18px;border-radius:12px;background:rgba(255,255,255,.04);border:1px solid rgba(140,180,255,.14);font-size:15px}
  .s5row em{font-style:normal;color:rgba(200,218,250,.6);font-size:13px}
  .s5val{display:flex;align-items:center;gap:9px;font-size:14px;color:rgba(210,226,255,.8)}
  .s5dot{width:9px;height:9px;border-radius:50%;background:#8aa4cc;transition:.3s}
  .s5row.run .s5dot{background:#5aa2ff;animation:s5pulse 1s infinite}
  .s5row.ok .s5dot{background:#3ddc97;box-shadow:0 0 12px rgba(61,220,151,.8)}
  .s5row.bad .s5dot{background:#ff7676;box-shadow:0 0 12px rgba(255,118,118,.7)}
  @keyframes s5pulse{0%,100%{opacity:1}50%{opacity:.35}}
  .s5vlist{display:flex;flex-direction:column;gap:8px;margin-top:18px;max-height:230px;overflow:auto;max-width:720px;width:100%}
  .s5v{display:flex;justify-content:space-between;gap:12px;align-items:center;padding:12px 16px;border-radius:12px;background:rgba(255,255,255,.04);border:1px solid rgba(140,180,255,.16);cursor:pointer;color:#eaf1ff;font-family:inherit;text-align:left;transition:.25s}
  .s5v:hover{background:rgba(255,255,255,.08)}
  .s5v.on{border-color:rgba(90,162,255,.9);background:linear-gradient(160deg,rgba(47,125,246,.22),rgba(12,24,48,.6))}
  .s5v b{font-size:15px}
  .s5v small{display:block;color:rgba(200,218,250,.6);font-size:12.5px;margin-top:2px}
  .s5v__tag{font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:#9fc0ff;border:1px solid rgba(140,180,255,.3);border-radius:999px;padding:4px 10px;white-space:nowrap}
  .s5vempty{color:rgba(200,218,250,.6);font-size:14px;padding:10px 2px}
  .s5field{display:flex;flex-direction:column;gap:6px;margin-top:18px;max-width:420px;width:100%}
  .s5field span{font-size:12px;letter-spacing:.12em;text-transform:uppercase;color:#7fa6e8}
  .s5field input{appearance:none;border:1px solid rgba(140,180,255,.3);background:rgba(255,255,255,.06);border-radius:12px;padding:12px 14px;color:#eaf1ff;font:16px 'Segoe UI',sans-serif;outline:none}
  .s5field input:focus{border-color:#5aa2ff;box-shadow:0 0 0 3px rgba(47,125,246,.25)}
  .s5avs{display:flex;gap:10px;flex-wrap:wrap;margin-top:16px;max-width:620px}
  .s5av{width:54px;height:54px;border-radius:50%;padding:0;border:2px solid rgba(140,180,255,.25);background:rgba(255,255,255,.05);overflow:hidden;cursor:pointer;transition:.2s}
  .s5av img{width:100%;height:100%;object-fit:cover;display:block}
  .s5av.on{border-color:#5aa2ff;box-shadow:0 0 0 3px rgba(47,125,246,.3)}
  .s5prog{margin-top:30px;max-width:720px;width:100%}
  .s5bar{height:12px;border-radius:999px;background:rgba(255,255,255,.08);overflow:hidden;position:relative}
  .s5fill{height:100%;width:0%;border-radius:999px;background:linear-gradient(90deg,#2f7df6,#61b1ff);box-shadow:0 0 22px rgba(70,150,255,.8);transition:width .45s cubic-bezier(.22,1,.36,1);position:relative;overflow:hidden}
  .s5fill::after{content:"";position:absolute;inset:0;background:linear-gradient(90deg,transparent,rgba(255,255,255,.45),transparent);transform:translateX(-100%);animation:s5shine 1.4s linear infinite}
  @keyframes s5shine{to{transform:translateX(100%)}}
  .s5meta{display:flex;justify-content:space-between;margin-top:12px;font-size:14px;color:rgba(200,218,250,.66)}
  .s5pct{font-variant-numeric:tabular-nums;color:#cfe2ff}
  .s5done{display:flex;align-items:center;gap:14px;margin-top:26px;opacity:0;transform:translateY(10px);transition:.45s cubic-bezier(.22,1,.36,1)}
  .s5done.on{opacity:1;transform:none}
  .s5doneico{width:44px;height:44px;border-radius:50%;background:rgba(61,220,151,.16);border:1px solid rgba(61,220,151,.55);display:grid;place-items:center}
  .s5doneico svg{width:22px;height:22px;stroke:#5ff0b4;fill:none;stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round}
  .s5dots{display:flex;gap:8px;align-items:center;justify-content:center;padding:18px 0 6px}
  .s5d{width:8px;height:8px;border-radius:50%;background:rgba(160,190,255,.25);transition:.35s}
  .s5d.on{width:26px;border-radius:999px;background:linear-gradient(90deg,#2f7df6,#61b1ff);box-shadow:0 0 16px rgba(70,150,255,.7)}
  .s5d.done{background:rgba(120,170,255,.6)}
  .s5terms{margin-top:18px;max-width:720px;border-radius:14px;background:rgba(255,255,255,.035);border:1px solid rgba(140,180,255,.16)}
  .s5terms__body{max-height:132px;overflow:auto;padding:16px 18px;font-size:13.5px;line-height:1.55;color:rgba(205,220,248,.72);scrollbar-width:thin}
  .s5agree{display:flex;align-items:flex-start;gap:10px;margin-top:16px;font-size:14px;color:rgba(220,232,255,.82);cursor:pointer;max-width:720px}
  .s5agree input{appearance:auto;width:18px;height:18px;margin-top:2px;accent-color:#2f7df6;cursor:pointer;flex:0 0 auto}
  .s5agree a{color:#7fb2ff;text-decoration:none;border-bottom:1px solid rgba(127,178,255,.4)}
  .s5docs{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}
  .s5doc{appearance:none;border:1px solid rgba(140,180,255,.25);background:rgba(255,255,255,.05);color:#cfe0ff;font:13px 'Segoe UI',sans-serif;border-radius:999px;padding:7px 14px;cursor:pointer;transition:.2s}
  .s5doc:hover{background:rgba(255,255,255,.1)}
  #s5docmodal{position:fixed;inset:0;z-index:2147483600;display:none;align-items:center;justify-content:center;background:rgba(2,5,12,.72);padding:40px}
  #s5docmodal.on{display:flex}
  .s5dm{width:min(860px,92vw);max-height:80vh;display:flex;flex-direction:column;background:linear-gradient(160deg,#0b1626,#060d18);border:1px solid rgba(140,180,255,.25);border-radius:18px;padding:22px}
  .s5dm h2{font-size:20px;margin-bottom:10px;color:#eaf1ff}
  .s5dm pre{white-space:pre-wrap;font:12.5px/1.5 ui-monospace,Consolas,monospace;color:#b9c8e4;overflow:auto;max-height:56vh;background:rgba(255,255,255,.03);border:1px solid rgba(255,255,255,.08);border-radius:12px;padding:14px}
  .s5dm__actions{display:flex;justify-content:flex-end;margin-top:12px}
  .s5hint{color:rgba(190,212,248,.45);font-size:13px;margin-top:14px}
  #s5launch{position:fixed;inset:0;z-index:5;display:grid;place-items:center;background:#04070f;opacity:0;pointer-events:none;transition:opacity .5s}
  #s5launch.on{opacity:1;pointer-events:auto}
  .s5ring{width:64px;height:64px;border-radius:50%;border:3px solid rgba(90,162,255,.2);border-top-color:#5aa2ff;animation:s5spin .9s linear infinite}
  @keyframes s5spin{to{transform:rotate(360deg)}}
  .s5ltxt{font-size:15px;letter-spacing:.18em;text-transform:uppercase;color:#9dbdf3;margin-top:18px;text-align:center}
  .s5lwrap{display:flex;flex-direction:column;align-items:center}
  @media (max-width:820px){.s5accs{grid-template-columns:1fr}.s5h1{font-size:36px}.s5panel{padding:34px 30px}.s5step.on{min-height:360px}}
  /* низкий экран (iPhone в ландшафте, 390px): компактнее, а содержимое прокручивается */
  @media (max-height:640px){#s5app{padding:16px 20px 14px}.s5panel{min-height:0;padding:24px 22px 22px;border-radius:18px}.s5step.on{min-height:0}.s5h1{font-size:30px}.s5terms__body{max-height:96px}.s5actions{margin-top:20px}}
  @media (prefers-reduced-motion:reduce){#s5root *{animation:none!important;transition-duration:.01ms!important}}
  #s5root :focus-visible{outline:2px solid #6aa8ff;outline-offset:3px;border-radius:12px}
  `;

  const html = `
  <div id="s5bg"><div class="s5orb a"></div><div class="s5orb b"></div><div class="s5orb c"></div><div id="s5grid"></div></div>
  <div id="s5app">
    <header class="s5top">
      <div class="s5brand"><span class="s5mark"></span>PS5 UI SIMULATOR</div>
      <div class="s5count" id="s5count">ПЕРВАЯ НАСТРОЙКА</div>
    </header>
    <div class="s5stage">
      <section class="s5panel">
        <div class="s5steps">
          <div class="s5step on" data-s5step="welcome">
            <div class="s5eyebrow">Первый запуск</div>
            <h1 class="s5h1">Добро пожаловать</h1>
            <p class="s5lead">Перед началом примите условия использования — это займёт минуту.</p>
            <div class="s5terms">
              <div class="s5terms__body">Неофициальный фанатский симулятор интерфейса, не связан с Sony Interactive Entertainment. Исходный код — по лицензии MIT. Обложки игр, кадры и логотипы принадлежат правообладателям и используются только для демонстрации. Цены, покупки, баланс и запуск игр — имитация: никакие игры здесь не запускаются. Настройки хранятся только на вашем устройстве. 18+.</div>
            </div>
            <div class="s5docs">
              <button type="button" class="s5doc" data-s5doc="terms">Соглашение</button>
              <button type="button" class="s5doc" data-s5doc="license">Лицензия</button>
              <button type="button" class="s5doc" data-s5doc="notice">Сторонние материалы</button>
            </div>
            <label class="s5agree"><input type="checkbox" id="s5agree"><span>Я принимаю условия <a href="https://github.com/rusty-prdc/ps5-ui-simulator/blob/main/TERMS.md" target="_blank" rel="noopener">соглашения</a> и подтверждаю, что мне 18+</span></label>
            <div class="s5actions"><button class="s5btn primary" id="s5start" disabled>Принять и продолжить</button></div>
          </div>
          <div class="s5step" data-s5step="account">
            <div class="s5eyebrow">Шаг 1 · Аккаунт</div>
            <h1 class="s5h1">Выберите аккаунт</h1>
            <p class="s5lead">Можно начать с нуля или оставить профиль с играми по умолчанию.</p>
            <div class="s5accs" role="radiogroup" aria-label="Тип аккаунта">
              <button class="s5acc" data-s5acc="fresh" role="radio" aria-checked="false">
                <span class="s5check"></span>
                <span class="s5ico"><svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg></span>
                <b>Новый аккаунт</b>
                <small>Чистая библиотека и нулевой баланс. Игры добавляются из магазина.</small>
              </button>
              <button class="s5acc" data-s5acc="default" role="radio" aria-checked="false">
                <span class="s5check"></span>
                <span class="s5ico"><svg viewBox="0 0 24 24"><path d="M4 7h16M4 12h16M4 17h10"/></svg></span>
                <b>Мой старый профиль</b>
                <small>Игры по умолчанию уже в библиотеке — можно сразу запускать.</small>
              </button>
            </div>
            <div class="s5actions">
              <button class="s5btn ghost" id="s5accBack">Назад</button>
              <button class="s5btn primary" id="s5accNext" disabled>Продолжить</button>
            </div>
          </div>
          <div class="s5step" data-s5step="versions">
            <div class="s5eyebrow">Шаг 2 · Версия</div>
            <h1 class="s5h1">Выберите версию</h1>
            <p class="s5lead">Свежая сборка или предыдущая — можно откатиться на старую.</p>
            <div class="s5vlist" id="s5vlist"><div class="s5vempty">Загрузка списка сборок…</div></div>
            <div class="s5actions"><button class="s5btn ghost" id="s5verBack">Назад</button><button class="s5btn primary" id="s5verNext" disabled>Продолжить</button></div>
          </div>
          <div class="s5step" data-s5step="net">
            <div class="s5eyebrow">Шаг 3 · Сеть</div>
            <h1 class="s5h1">Подключение к интернету</h1>
            <p class="s5lead">Проверим сеть. Без интернета приложение тоже работает — каталог и игры хранятся локально.</p>
            <div class="s5net">
              <div class="s5row" id="s5netRow"><span>Сетевое подключение <em>— проверка доступа</em></span><span class="s5val"><i class="s5dot"></i><b id="s5netVal">проверка…</b></span></div>
            </div>
            <div class="s5actions">
              <button class="s5btn ghost" id="s5netBack">Назад</button>
              <button class="s5btn primary" id="s5netNext">Продолжить</button>
            </div>
          </div>
          <div class="s5step" data-s5step="profile">
            <div class="s5eyebrow">Шаг 4 · Профиль</div>
            <h1 class="s5h1">Настройте профиль</h1>
            <p class="s5lead">Имя и аватар будут видны в интерфейсе консоли.</p>
            <label class="s5field"><span>Имя пользователя</span><input id="s5name" maxlength="20" value="Player" autocomplete="off" spellcheck="false"></label>
            <div class="s5avs" id="s5avs"></div>
            <div class="s5actions"><button class="s5btn ghost" id="s5profBack">Назад</button><button class="s5btn primary" id="s5profNext">Продолжить</button></div>
          </div>
          <div class="s5step" data-s5step="install">
            <div class="s5eyebrow">Шаг 5 · Установка</div>
            <h1 class="s5h1" id="s5instTitle">Подготовка консоли</h1>
            <p class="s5lead" id="s5instLead">Устанавливаем интерфейс и собираем библиотеку.</p>
            <div class="s5prog">
              <div class="s5bar"><div class="s5fill" id="s5fill"></div></div>
              <div class="s5meta"><span id="s5stage">Подготовка…</span><span class="s5pct" id="s5pct">0%</span></div>
            </div>
            <div class="s5done" id="s5done"><span class="s5doneico"><svg viewBox="0 0 24 24"><path d="M4 12.5l5 5L20 6.5"/></svg></span><div><b>Готово</b><br><small id="s5doneInfo">Консоль настроена</small></div></div>
            <div class="s5actions" id="s5instActions" hidden><button class="s5btn primary" id="s5launchBtn">Запустить консоль</button></div>
          </div>
        </div>
      </section>
    </div>
    <div class="s5dots" id="s5dots"><span class="s5d on"></span><span class="s5d"></span><span class="s5d"></span><span class="s5d"></span><span class="s5d"></span><span class="s5d"></span></div>
  </div>
  <div id="s5launch"><div class="s5lwrap"><div class="s5ring"></div><div class="s5ltxt">Запуск консоли</div></div></div>
  <div id="s5docmodal"><div class="s5dm"><h2 id="s5dmTitle">Документ</h2><pre id="s5dmText"></pre><div class="s5dm__actions"><button class="s5btn primary" id="s5dmClose">Понятно</button></div></div></div>
  `;

  const root = document.createElement('div');
  root.id = 's5root';
  root.innerHTML = '<style>' + css + '</style>' + html;
  document.body.appendChild(root);

  const $ = (id) => document.getElementById(id);
  const steps = Array.prototype.slice.call(root.querySelectorAll('.s5step'));
  const dots = Array.prototype.slice.call(root.querySelectorAll('#s5dots .s5d'));
  const order = ['welcome', 'account', 'versions', 'net', 'profile', 'install'];
  let current = 'welcome';
  let account = null;
  let netRun = false;
  let installRun = false;

  function go(name) {
    if (order.indexOf(name) < 0 || name === current) return;
    const from = steps.find((s) => s.getAttribute('data-s5step') === current);
    const to = steps.find((s) => s.getAttribute('data-s5step') === name);
    if (from) { from.classList.remove('on'); from.classList.add('out'); }
    to.classList.remove('out');
    to.classList.add('on');
    current = name;
    const idx = order.indexOf(name);
    dots.forEach((d, i) => { d.classList.toggle('on', i === idx); d.classList.toggle('done', i < idx); });
    $('s5count').textContent = name === 'welcome' ? 'ПЕРВАЯ НАСТРОЙКА' : 'ШАГ ' + idx + ' ИЗ 5';
    if (name === 'versions') loadVersions();
    if (name === 'net') runNet();
    if (name === 'install') runInstall();
  }

  root.querySelectorAll('.s5acc').forEach((btn) => {
    btn.addEventListener('click', () => {
      root.querySelectorAll('.s5acc').forEach((b) => {
        b.classList.toggle('on', b === btn);
        b.setAttribute('aria-checked', b === btn ? 'true' : 'false');
      });
      account = btn.getAttribute('data-s5acc');
      $('s5accNext').disabled = false;
      $('s5accNext').focus({ preventScroll: true });
    });
  });

  $('s5agree').addEventListener('change', (e) => {
    $('s5start').disabled = !e.target.checked;
    if (e.target.checked) $('s5start').focus({ preventScroll: true });
  });
  $('s5start').addEventListener('click', () => { if (!$('s5agree').checked) return; go('account'); });
  $('s5accBack').addEventListener('click', () => go('welcome'));
  $('s5accNext').addEventListener('click', () => { if (account) go('versions'); });
  $('s5netBack').addEventListener('click', () => go('versions'));
  $('s5verBack').addEventListener('click', () => go('account'));
  $('s5verNext').addEventListener('click', () => { if (chosenV) go('net'); });
  $('s5profBack').addEventListener('click', () => go('net'));
  $('s5profNext').addEventListener('click', () => go('install'));
  $('s5netNext').addEventListener('click', () => go('profile'));

  const RAW = 'https://raw.githubusercontent.com/rusty-prdc/ps5-ui-simulator/';
  const KNOWN = {
    'd876297': { v: '2.1.0', title: 'Актуальные треки тем GTA VI, GTA V и San Andreas', date: '2026-12-03' },
    '6d9332b': { v: '2.0.4', title: 'Загрузка файлов сборки', date: '2026-12-03' },
    '2b641a1': { v: '2.0.3', title: 'index.html — сама игра вместо редиректа', date: '2026-12-03' },
    '3aafcb9': { v: '2.0.2', title: 'San Andreas: кадры, запуск и музыка с загрузки', date: '2026-12-03' },
    '8733519': { v: '2.0.1', title: 'Авторские темы GTA VI, GTA V и San Andreas', date: '2026-12-03' },
    '4e4f3e1': { v: '2.0.0', title: 'Новая игра: Grand Theft Auto San Andreas', date: '2026-12-03' },
    '1ba796f': { v: '1.10.0', title: 'Локальное видео заставки GTA VI без интернета', date: '2026-12-03' },
    'aa318bf': { v: '1.9.0', title: 'Шаги профиля и сети в мастере первого запуска', date: '2026-12-03' },
    'c60bf53': { v: '1.8.2', title: 'Документы в «О системе» и просмотр файлов в мастере', date: '2026-12-03' },
    '418c62e': { v: '1.8.1', title: 'Выбор версии сборки в мастере первого запуска', date: '2026-12-03' },
    '26c0e49': { v: '1.8.0', title: 'Документы, реальная установка и мастер после сброса', date: '2026-12-03' },
    '26749b9': { v: '1.7.0', title: 'Соглашение в настройках и переключение Игры/Медиа', date: '2026-12-03' },
    '5a06492': { v: '1.6.0', title: 'Мастер с соглашением и условия использования', date: '2026-12-03' },
    '1287ea7': { v: '1.5.0', title: 'Мастер первого запуска и сброс консоли', date: '2026-12-03' },
    'dbf2ced': { v: '1.4.0', title: 'Нотификации, трофеи и FPS-оверлей', date: '2026-12-03' },
    '877d0d5': { v: '1.3.0', title: 'Уникальные экраны загрузки игр', date: '2026-12-03' }
  };
  let versions = [];
  let chosenV = null;
  let versionsP = null;
  function renderVersions() {
    const list = $('s5vlist');
    if (!versions.length) { list.innerHTML = '<div class="s5vempty">Список недоступен — будет установлена текущая сборка.</div>'; chosenV = { sha: 'main', v: 'Текущая', title: 'Локальная сборка', date: '' }; $('s5verNext').disabled = false; return; }
    if (!chosenV || !versions.some(v => v.sha === chosenV.sha)) chosenV = versions[0];
    list.innerHTML = versions.map((v, i) =>
      '<button type="button" class="s5v' + (v.sha === chosenV.sha ? ' on' : '') + '" data-v="' + v.sha + '">' +
        '<span><b>' + v.v + '</b><small>' + v.title + (v.date ? ' · ' + v.date : '') + ' · ' + v.sha + '</small></span>' +
        '<span class="s5v__tag">' + (i === 0 ? 'Текущая' : 'Прошлая') + '</span>' +
      '</button>'
    ).join('');
    list.querySelectorAll('.s5v').forEach(row => row.addEventListener('click', () => {
      chosenV = versions.find(v => v.sha === row.dataset.v) || chosenV;
      list.querySelectorAll('.s5v').forEach(r => r.classList.toggle('on', r === row));
      $('s5verNext').disabled = false;
    }));
    $('s5verNext').disabled = false;
  }
  function loadVersions() {
    if (versionsP) return versionsP;
    versionsP = fetch('https://api.github.com/repos/rusty-prdc/ps5-ui-simulator/commits?per_page=8', { cache: 'no-store' })
      .then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(list => {
        versions = (Array.isArray(list) ? list : []).slice(0, 8).map(c => {
          const sha = String(c && c.sha || '').slice(0, 7);
          const k = KNOWN[sha] || {};
          return { sha, v: k.v ? k.v : sha, title: k.title || String(c && c.commit && c.commit.message || '').split('\n')[0], date: k.date || '' };
        }).filter(v => v.sha);
        if (!versions.length) throw new Error('empty');
        renderVersions();
      })
      .catch(() => {
        versions = Object.keys(KNOWN).map(sha => ({ sha, v: KNOWN[sha].v, title: KNOWN[sha].title, date: KNOWN[sha].date }));
        renderVersions();
      });
    return versionsP;
  }

  async function runNet() {
    if (netRun) return;
    netRun = true;
    const row = $('s5netRow');
    row.className = 's5row run';
    $('s5netVal').textContent = 'проверка…';
    $('s5netNext').disabled = true;
    let ok = false;
    try {
      if (navigator.onLine !== false) {
        await Promise.race([
          fetch('https://www.gstatic.com/generate_204', { mode: 'no-cors', cache: 'no-store' }),
          new Promise((_, rej) => setTimeout(rej, 4000))
        ]);
        ok = true;
      }
    } catch (e) { ok = false; }
    row.className = 's5row ' + (ok ? 'ok' : 'bad');
    $('s5netVal').textContent = ok ? 'подключено' : 'нет сети';
    $('s5netNext').disabled = false;
    $('s5netNext').textContent = ok ? 'Продолжить' : 'Продолжить без сети';
  }

  async function runInstall() {
    if (installRun) return;
    installRun = true;
    const fill = $('s5fill'), pct = $('s5pct'), stage = $('s5stage');
    const set = (n, t) => { fill.style.width = n + '%'; pct.textContent = n + '%'; stage.textContent = t; };
    const verSha = chosenV && chosenV.sha ? chosenV.sha : 'main';
    const repo = RAW + verSha + '/';
    let online = false, build = 0, loaded = 0, docs = false;

    set(2, 'Проверка компонентов…');
    try {
      if (navigator.onLine !== false) {
        await Promise.race([
          fetch('https://www.gstatic.com/generate_204', { mode: 'no-cors', cache: 'no-store' }),
          new Promise((_, rej) => setTimeout(rej, 5000))
        ]);
        online = true;
      }
    } catch (e) {}
    set(10, online ? 'Сеть подключена' : 'Сеть недоступна — локальная установка');

    if (online) {
      try {
        const head = await fetch(repo + 'ps5-os.html', { method: 'HEAD', cache: 'no-store' });
        if (head.ok) build = Number(head.headers.get('content-length')) || 0;
      } catch (e) {}
    }
    set(18, build ? 'Сборка · ' + (build / 1048576).toFixed(1) + ' МБ' : 'Локальная сборка');

    if (online) {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 25000);
      try {
        const r = await fetch(repo + 'ps5-os.html', { cache: 'no-store', signal: ctrl.signal });
        if (r.ok && r.body) {
          const total = Number(r.headers.get('content-length')) || build;
          const reader = r.body.getReader();
          while (true) {
            const step = await reader.read();
            if (step.done) break;
            loaded += step.value.length;
            if (total) set(18 + Math.round(loaded / total * 58), 'Загрузка сборки… ' + (loaded / 1048576).toFixed(1) + ' МБ');
            if (loaded > 45 * 1048576) break;
          }
          try { await reader.cancel(); } catch (e) {}
        }
      } catch (e) {}
      clearTimeout(timer);
    }

    const complete = build > 0 && loaded >= build - 65536;
    set(80, complete ? 'Сборка загружена · ' + (loaded / 1048576).toFixed(1) + ' МБ' : (loaded ? 'Загружено ' + (loaded / 1048576).toFixed(1) + ' МБ' : 'Локальная установка'));
    try {
      const r = await fetch(repo + 'TERMS.md', { cache: 'no-store' });
      docs = r.ok;
    } catch (e) {}
    set(88, docs ? 'Документы проверены' : 'Документы локальные');
    try {
      localStorage.setItem('ps5os_install_v1', JSON.stringify({ at: Date.now(), account, version: verSha, build, loaded, online, docs, complete }));
    } catch (e) {}
    set(94, 'Настройка профиля…');
    await new Promise(r => setTimeout(r, 450));
    set(100, 'Готово');
    $('s5instTitle').textContent = 'Консоль готова';
    $('s5instLead').textContent = account === 'fresh'
      ? 'Новый аккаунт создан: библиотека пустая, игры — из магазина.'
      : 'Профиль по умолчанию готов: игры уже в библиотеке.';
    $('s5doneInfo').textContent = complete
      ? 'Сборка ' + (loaded / 1048576).toFixed(1) + ' МБ · ' + (docs ? 'документы проверены' : 'документы локальные')
      : (loaded ? 'Частичная загрузка · локальная установка' : (online ? 'Локальная сборка' : 'Офлайн-установка'));
    $('s5done').classList.add('on');
    $('s5instActions').hidden = false;
    $('s5launchBtn').focus({ preventScroll: true });
  }

  let avatarSrc = null;
  (function initProfile() {
    const box = $('s5avs');
    const list = (typeof AVATARS !== 'undefined' ? AVATARS : []).slice(0, 12);
    if (!box) return;
    box.innerHTML = list.map((a, i) => {
      const src = (typeof assetUrl === 'function') ? assetUrl(a.src) : a.src;
      return '<button type="button" class="s5av' + (i === 0 ? ' on' : '') + '" data-src="' + a.src + '" aria-label="' + (a.name || a.id) + '"><img src="' + src + '" alt=""></button>';
    }).join('');
    avatarSrc = list.length ? list[0].src : null;
    box.querySelectorAll('.s5av').forEach(btn => btn.addEventListener('click', () => {
      avatarSrc = btn.dataset.src;
      box.querySelectorAll('.s5av').forEach(b => b.classList.toggle('on', b === btn));
    }));
  })();

  function finish() {
    try {
      const nm = String(($('s5name') && $('s5name').value) || '').trim().slice(0, 20) || 'Player';
      localStorage.setItem('ps5os_profile_v1', JSON.stringify({ account, name: nm, avatar: avatarSrc, at: Date.now() }));
    } catch (e) {}
    try {
      if (account === 'fresh') {
        localStorage.setItem(FACTORY, '1');
        localStorage.removeItem(LS_DEF);
      } else {
        localStorage.setItem(LS_DEF, '1');
        localStorage.removeItem(FACTORY);
      }
      localStorage.setItem(KEY, 'done');
    } catch (e) {}
    $('s5launch').classList.add('on');
    setTimeout(() => { location.reload(); }, 700);
  }

  root.querySelectorAll('[data-s5doc]').forEach(btn => btn.addEventListener('click', () => {
    const kind = btn.getAttribute('data-s5doc');
    const d = window.PS5_DOCS || {};
    const titles = { terms: 'Пользовательское соглашение', license: 'Лицензия MIT', notice: 'Сторонние материалы' };
    $('s5dmTitle').textContent = titles[kind] || 'Документ';
    $('s5dmText').textContent = String(d[kind] || 'Документ недоступен');
    $('s5docmodal').classList.add('on');
  }));
  $('s5dmClose').addEventListener('click', () => $('s5docmodal').classList.remove('on'));
  $('s5docmodal').addEventListener('click', (e) => { if (e.target === $('s5docmodal')) $('s5docmodal').classList.remove('on'); });
  $('s5launchBtn').addEventListener('click', finish);

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      const btn = root.querySelector('.s5step.on .s5btn.primary:not(:disabled)');
      if (btn) { e.preventDefault(); btn.click(); }
    }
    if (e.key === 'Escape' && current !== 'welcome' && current !== 'install') go(order[order.indexOf(current) - 1]);
    e.stopPropagation();
  }, true);

  setTimeout(() => {
    const b = $('s5start');
    if (b) b.focus({ preventScroll: true });
  }, 80);
})();
