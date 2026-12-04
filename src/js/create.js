/* ===== Панель Create: снимок, запись клипа, трансляция, музыка, галерея ===== */
const Create = (() => {

  function shot() {
    state.captures = (state.captures || 0) + 1;
    save();
    toast('Снимок сохранён в галерею', 'screenshot');
  }

  function recordToggle() {
    if (state.recording) {
      const sec = Math.max(1, Math.round((Date.now() - state.recording) / 1000));
      state.recording = 0;
      state.captures = (state.captures || 0) + 1;
      save();
      toast(`Клип сохранён · ${sec} с`, 'film');
    } else {
      state.recording = Date.now();
      save();
      toast('Запись клипа началась', 'film');
    }
  }

  function streamToggle() {
    state.streaming = !state.streaming;
    save();
    toast(state.streaming ? 'Трансляция началась' : 'Трансляция завершена', 'tv');
  }

  function musicToggle() {
    state.settings.musicPlaying = state.settings.musicPlaying === false;
    save();
    toast(state.settings.musicPlaying ? 'Музыка играет' : 'Музыка на паузе', 'music');
  }

  function openGallery() {
    Layer.close();
    setTimeout(() => {
      if (window.AppHost && typeof getApp === 'function' && getApp('gallery')) AppHost.open('gallery');
      else if (window.Router) Router.open('apps');
    }, 120);
  }

  function open() {
    const rec = state.recording ? Math.max(1, Math.round((Date.now() - state.recording) / 1000)) : 0;
    Layer.open(`<div class="create">
      <div class="create__head">
        <div><p class="eyebrow">Быстрое действие</p><h2>Create</h2></div>
        <button class="iconbtn" data-cclose aria-label="Закрыть">${icon('x')}</button>
      </div>
      <div class="create__grid">
        <button class="ccard" data-cact="shot">
          <span class="ccard__ico">${icon('screenshot')}</span>
          <b>Снимок экрана</b><small>${state.captures || 0} в галерее</small>
        </button>
        <button class="ccard ${state.recording ? 'is-on' : ''}" data-cact="rec">
          <span class="ccard__ico">${icon(state.recording ? 'stop' : 'film')}</span>
          <b>${state.recording ? 'Остановить запись' : 'Записать клип'}</b>
          <small>${state.recording ? 'запись ' + rec + ' с' : 'последние 30 секунд'}</small>
        </button>
        <button class="ccard ${state.streaming ? 'is-on' : ''}" data-cact="stream">
          <span class="ccard__ico">${icon('tv')}</span>
          <b>Трансляция</b><small>${state.streaming ? 'в эфире' : 'начать эфир'}</small>
        </button>
        <button class="ccard" data-cact="music">
          <span class="ccard__ico">${icon(state.settings.musicPlaying === false ? 'play' : 'pause')}</span>
          <b>Музыка</b><small>${state.settings.musicPlaying === false ? 'на паузе' : 'играет'}</small>
        </button>
        <button class="ccard" data-cact="gallery">
          <span class="ccard__ico">${icon('film')}</span>
          <b>Недавние снимки</b><small>открыть галерею</small>
        </button>
      </div>
    </div>`, {
      cls: 'layer--quick',
      onMount(el) {
        el.querySelector('[data-cclose]')?.addEventListener('click', () => Layer.close());
        el.querySelectorAll('[data-cact]').forEach(b => b.addEventListener('click', () => {
          const a = b.dataset.cact;
          if (a === 'shot') { shot(); Layer.close(); }
          else if (a === 'rec') { recordToggle(); Layer.close(); }
          else if (a === 'stream') { streamToggle(); Layer.close(); }
          else if (a === 'music') { musicToggle(); Layer.close(); }
          else if (a === 'gallery') openGallery();
        }));
      }
    });
  }

  return { open, shot, recordToggle };
})();
window.Create = Create;
