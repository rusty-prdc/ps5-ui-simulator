/* ===== Экранный джойстик для телефона (перенос touch-controls.js с grandtheftgta.com)
   Панель строит DOM сама; кнопки отправляют те же keydown-события, которые
   обрабатывает весь интерфейс (main.js / extras.js / gameboot.js). ===== */
(function () {
  const SVG = {
    cross: '<svg class="ps-symbol" viewBox="0 0 24 24" focusable="false"><path d="m6 6 12 12M18 6 6 18"/></svg>',
    select: '<svg viewBox="0 0 18 16" aria-hidden="true"><path d="M5.5 4.5h10v8h-10zM3 10.5H2v-9h11v1"/></svg>',
    start: '<svg viewBox="0 0 18 16" aria-hidden="true"><path d="M2.5 3.5h13m-13 4.5h13m-13 4.5h13"/></svg>'
  };
  const KEYMAP = {
    lb: 'ArrowLeft', rb: 'ArrowRight', lt: 'ArrowUp', rt: 'ArrowDown',
    'dpad-up': 'ArrowUp', 'dpad-down': 'ArrowDown', 'dpad-left': 'ArrowLeft', 'dpad-right': 'ArrowRight',
    y: 'p', x: 's', b: 'Escape', a: 'Enter',
    'select-button': 'm', 'start-button': 'p'
  };

  function padHtml() {
    const face = (cls, key, glyph, label) =>
      `<button class="face ${cls}" type="button" data-key="${key}" aria-label="${label}"><span>${glyph}</span></button>`;
    return `<div id="touch-pad" role="group" aria-label="Экранные контроллеры" hidden>
      <button class="trigger bumper lb" type="button" data-key="mode-prev" aria-label="L1"><span>L1</span></button>
      <button class="trigger bumper rb" type="button" data-key="mode-next" aria-label="R1"><span>R1</span></button>
      <button class="trigger lt" type="button" data-key="ArrowUp" aria-label="L2"><span>L2</span></button>
      <button class="trigger rt" type="button" data-key="ArrowDown" aria-label="R2"><span>R2</span></button>
      <div class="stick-group left-side">
        <button class="stick left-stick" type="button" aria-label="Левый стик"><span class="stick-cap">LS</span></button>
        <div class="face-buttons d-pad" role="group" aria-label="Крестовина">
          ${face('dpad-up', 'ArrowUp', '', 'Вверх')}
          ${face('dpad-left', 'ArrowLeft', '', 'Влево')}
          ${face('dpad-right', 'ArrowRight', '', 'Вправо')}
          ${face('dpad-down', 'ArrowDown', '', 'Вниз')}
        </div>
        <button class="system-button select-button" type="button" data-key="m" aria-label="Игры и медиа"><span>${SVG.select}</span></button>
      </div>
      <div class="stick-group right-side">
        <button class="stick right-stick" type="button" aria-label="Правый стик"><span class="stick-cap">RS</span></button>
        <div class="face-buttons" role="group" aria-label="Кнопки действий">
          ${face('y', 'p', '△', 'Меню PlayStation')}
          ${face('x', 's', '□', 'Поиск')}
          ${face('b', 'Escape', '○', 'Назад')}
          ${face('a', 'Enter', '✕', 'Выбрать')}
        </div>
        <button class="system-button start-button" type="button" data-key="p" aria-label="Меню PlayStation"><span>${SVG.start}</span></button>
      </div>
    </div>`;
  }

  const mount = document.createElement('div');
  mount.innerHTML = padHtml();
  const pad = mount.firstElementChild;
  document.body.appendChild(pad);

  /* --- отправка клавиш: те же события, что и с физической клавиатуры --- */
  function sendMode(dir) {
    document.dispatchEvent(new CustomEvent('ps5:mode', { detail: { dir: dir } }));
  }

  function fire(key) {
    if (!key) return;
    const el = document.activeElement;
    const isInput = el && /^(input|textarea|select)$/i.test(el.tagName || '');
    const range = isInput && el.type === 'range';
    const typing = el && ((isInput && !range) || el.isContentEditable);
    if (typing && key !== 'Escape') return;
    // диспатч на body: capture-обработчик gameboot получает событие раньше
    // bubble-слушателей main.js/extras.js на document
    (document.body || document).dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
  }

  const REPEAT_MS = 200;
  const repeats = new Map(); // pointerId → { key, timer }

  function startRepeat(id, key) {
    stopRepeat(id);
    fire(key);
    const timer = setInterval(() => fire(key), REPEAT_MS);
    repeats.set(id, { key, timer });
  }
  function stopRepeat(id) {
    const r = repeats.get(id);
    if (r) { clearInterval(r.timer); repeats.delete(id); }
  }

  /* --- визуальное поведение (как на сайте) --- */
  const touches = new Map();

  function moveStick(button, event) {
    const rect = button.getBoundingClientRect();
    const x = event.clientX - rect.left - rect.width / 2;
    const y = event.clientY - rect.top - rect.height / 2;
    const limit = (rect.width - button.firstElementChild.offsetWidth) / 2 - 2;
    const scale = Math.min(1, limit / (Math.hypot(x, y) || 1));
    button.style.setProperty('--dx', x * scale + 'px');
    button.style.setProperty('--dy', y * scale + 'px');
    // порог отклонения → направление, как у оси геймпада (>0.35)
    const nx = x / (rect.width / 2);
    const ny = y / (rect.height / 2);
    let key = null;
    if (Math.abs(nx) > 0.35 && Math.abs(nx) >= Math.abs(ny)) key = nx < 0 ? 'ArrowLeft' : 'ArrowRight';
    else if (Math.abs(ny) > 0.35) key = ny < 0 ? 'ArrowUp' : 'ArrowDown';
    const r = repeats.get(event.pointerId);
    if (key && (!r || r.key !== key)) startRepeat(event.pointerId, key);
    else if (!key && r) stopRepeat(event.pointerId);
  }

  function release(id) {
    const button = touches.get(id);
    stopRepeat(id);
    if (!button) return;
    touches.delete(id);
    button.removeAttribute('data-pressed');
    button.style.removeProperty('--dx');
    button.style.removeProperty('--dy');
    if (button.hasPointerCapture(id)) button.releasePointerCapture(id);
  }

  function reset() {
    for (const id of [...touches.keys()]) release(id);
  }

  pad.addEventListener('pointerdown', event => {
    const button = event.target.closest('button');
    if (!button || button.hasAttribute('data-pressed') || event.button !== 0) return;
    event.preventDefault();
    button.setPointerCapture(event.pointerId);
    touches.set(event.pointerId, button);
    button.setAttribute('data-pressed', '');
    if (button.classList.contains('stick')) {
      moveStick(button, event);
    } else {
      const key = button.dataset.key;
      if (key === 'mode-prev' || key === 'mode-next') { sendMode(key === 'mode-next' ? 1 : -1); return; }
      if (key === 'ArrowUp' || key === 'ArrowDown' || key === 'ArrowLeft' || key === 'ArrowRight') startRepeat(event.pointerId, key);
      else fire(key);
    }
  });
  pad.addEventListener('pointermove', event => {
    const button = touches.get(event.pointerId);
    if (button?.classList.contains('stick')) moveStick(button, event);
  });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    pad.addEventListener(type, event => release(event.pointerId));
  }
  pad.addEventListener('click', event => {
    event.stopPropagation();
    // активация с клавиатуры (detail === 0) — у кнопок нет pointerdown
    if (event.detail === 0) {
      const key = event.target.closest('button')?.dataset.key;
      if (key === 'mode-prev' || key === 'mode-next') sendMode(key === 'mode-next' ? 1 : -1);
      else fire(key);
    }
  });
  window.addEventListener('blur', reset);
  document.addEventListener('visibilitychange', () => { if (document.hidden) reset(); });
  pad.addEventListener('animationend', event => {
    if (event.animationName === 'touch-controls-enter') pad.setAttribute('data-entered', '');
  });
  new MutationObserver(() => {
    if (pad.hidden) {
      reset();
      pad.removeAttribute('data-entered');
    }
  }).observe(pad, { attributes: true, attributeFilter: ['hidden'] });
  matchMedia('(orientation: landscape)').addEventListener('change', reset);

  /* --- видимость: включаем на тач-устройствах --- */
  const coarse = matchMedia('(pointer: coarse)');
  function sync() {
    pad.hidden = !coarse.matches;
    if (pad.hidden) reset();
  }
  if (coarse.addEventListener) coarse.addEventListener('change', sync);
  else coarse.addListener(sync);
  sync();

  window.TouchPad = { fire, el: pad };
})();
