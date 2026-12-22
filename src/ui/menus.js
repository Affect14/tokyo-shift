import { $ } from '../core/dom.js'
import { floor, format, round } from '../core/math.js'
import { opts } from '../core/options.js'
import { write } from '../core/storage.js'
import { isChill, isSprint, modes, records, session } from '../game/session.js'
import { controls } from '../input/state.js'
import { resize } from '../render/renderer.js'
import { cameraName } from './camera.js'
import { recording } from './recording.js'
import { viewing } from '../vehicles/selection.js'

function syncTraffic() {
  for (const id of ['menuTraffic', 'roadTraffic']) {
    const b = $(id)
    b.setAttribute('aria-checked', String(session.chillTraffic))
    b.title =
      (session.chillTraffic ? 'Выключить' : 'Включить') +
      ' трафик' +
      (id === 'roadTraffic' ? ' · T' : '')
  }
}
const setHidden = (id, v) => ($(id).hidden = v),
  btn = (id, text, main = false) =>
    '<button data-id="' + id + '" ' + (main ? 'class="primary"' : '') + '>' + text + '</button>',
  row = (...items) => '<div class="row">' + items.join('') + '</div>',
  lineItem = (s, t) => '<div class="line"><span>' + s + '</span><b>' + t + '</b></div>',
  titleBlock = (s, k = 'TOKYO SHIFT   /   湾岸') =>
    '<div class="micro cyan">' + k + '</div><h2>' + s + '</h2>'
function ui() {
  let home = session.state === 'home',
    play = session.state === 'play'
  for (let id of ['shade', 'home', 'tag', 'help']) setHidden(id, !home || !!session.sub)
  setHidden('garage', !home)
  setHidden('showroom', !viewing())
  setHidden('race', !play || session.hidden)
  setHidden('touch', !play || !controls.touch)
  setHidden('bar', (!home && !play) || !!session.sub || (session.hidden && !controls.touch))
  setHidden('pause', home)
  setHidden('camera', !play)
  setHidden('music', !play)
  setHidden('settings', !home)
  for (const id of modes) {
    $(id).classList.toggle('active', session.mode === id)
    $(id).setAttribute('aria-pressed', String(session.mode === id))
  }
  syncTraffic()
  setHidden('roadTraffic', !isChill() || !play)
  setHidden('meta', isChill())
  $('label').textContent = session.training
    ? 'Тренировка'
    : isChill()
      ? 'Чилл'
      : isSprint()
        ? 'Спринт  /  2,5 км'
        : 'Бесконечный'
  $('track').hidden = !isSprint()
  panel()
}
function panel() {
  let el = $('panel'),
    p = session.player,
    statePanel = session.state === 'pause' || session.state === 'finish',
    s = '',
    back = row(btn('back', 'Назад', true)),
    saveVideo = recording.replayURL
      ? row(btn('save', '↓  Сохранить видео · ' + recording.recType.toUpperCase()))
      : ''
  $('dialog').hidden = viewing() || (!session.sub && !statePanel)
  if ($('dialog').hidden) return
  if (session.sub === 'controls') {
    s =
      titleBlock('Управление') +
      lineItem('Газ', 'W  /  ↑') +
      lineItem('Тормоз и задний ход', 'S  /  ↓') +
      lineItem('Руль', 'A  D  /  ←  →') +
      lineItem('Ручник', 'Пробел') +
      lineItem('Обзор', 'Тянуть мышью') +
      lineItem('Дворники / камера', 'E  /  C') +
      lineItem('Музыка', 'N') +
      lineItem('Звук / во весь экран', 'M  /  F') +
      lineItem('Трафик в режиме «Чилл»', 'T') +
      lineItem('Интерфейс / запись', 'H  /  V') +
      lineItem('Эффекты оптики', 'B') +
      lineItem('Пауза / рестарт', 'Esc  /  R') +
      '<p>В режиме «Чилл» можно ехать сколько угодно. Удары не завершают поездку. Переключатель под пробегом включает и выключает трафик.</p><p>В тренировке шоссе пустое, число попыток не ограничено и рекорды не записываются.</p><p>Кнопка камеры рядом с паузой и клавиша C переключают салон, вид сзади и капот. Для разворота со старта зажмите W и D примерно на 1,7 секунды. Перед выравниванием отпустите руль.</p><p>Для заноса поверните руль и коротко зажмите ручник. Отпустите его и выровняйте машину встречным движением руля.</p><p>В бесконечном режиме цель — проехать как можно дальше. В спринте каждый удар добавляет 2 секунды. Время идёт с первого нажатия педали.</p>' +
      back
  } else if (session.sub === 'board') {
    s = titleBlock('Рекорды', 'НА ЭТОМ УСТРОЙСТВЕ')
    for (let m of ['sprint', 'free']) {
      s += '<h3>' + (m === 'free' ? 'Бесконечный' : 'Спринт · 2,5 км') + '</h3>'
      s += records[m].length
        ? records[m]
            .map((v, i) =>
              lineItem('0' + (i + 1) + '　 ' + v.date, m === 'free' ? v.value + ' м' : format(v.value)),
            )
            .join('')
        : '<p>Пока нет заездов</p>'
    }
    s += back
  } else if (session.sub === 'settings') {
    let toggle = (key, name) => lineItem(name, btn('opt-' + key, opts[key] ? 'Вкл' : 'Выкл')),
      slider = (key, name, low, high, step) =>
        '<div class="line"><span>' +
        name +
        '</span><input aria-label="' +
        name +
        '" type="range" min="' +
        low +
        '" max="' +
        high +
        '" step="' +
        step +
        '" value="' +
        opts[key] +
        '" data-key="' +
        key +
        '"></div>'
    const level = (key, name) => {
      const percent = round(opts[key] * 100) + '%'
      return (
        '<label class="line level"><span>' +
        name +
        '</span><input aria-label="' +
        name +
        '" type="range" min="0" max="1" step=".01" value="' +
        opts[key] +
        '" data-key="' +
        key +
        '" aria-valuetext="' +
        percent +
        '"><output>' +
        percent +
        '</output></label>'
      )
    }
    s =
      titleBlock('Настройки') +
      '<div class="optionsScroll"><h3>Звук</h3>' +
      level('vol', 'Общий звук') +
      level('musicVol', 'Музыка') +
      level('engineVol', 'Двигатель') +
      level('ambientVol', 'Окружающий шум') +
      toggle('music', 'Kavinsky — Nightcall') +
      '<h3>Игра</h3>' +
      lineItem(
        'Разрешение',
        '<select id="q">' +
          [
            ['auto', 'Авто'],
            [1920, 'Full HD'],
            [1280, '720p'],
            [960, '540p'],
          ]
            .map(
              ([a, b]) =>
                '<option value="' +
                a +
                '" ' +
                (a == opts.quality ? 'selected' : '') +
                '>' +
                b +
                '</option>',
            )
            .join('') +
          '</select>',
      ) +
      lineItem('Камера', btn('camera', cameraName())) +
      toggle('mirror', 'Зеркала') +
      toggle('reflections', 'Отражения на дороге') +
      toggle('optics', 'Эффекты оптики') +
      toggle('rain', 'Дождь') +
      toggle('assist', 'Контроль заноса') +
      toggle('auto', 'Автогаз') +
      slider('steer', 'Чувствительность', 0.62, 1.52, 0.05) +
      slider('fov', 'Угол обзора', 62, 104, 1) +
      slider('seat', 'Высота посадки', -0.21, 0.34, 0.01) +
      slider('shake', 'Тряска', 0, 1, 0.05) +
      '</div>' +
      back
  } else if (session.state === 'pause') {
    s =
      titleBlock(
        'Пауза',
        session.training
          ? 'ТРЕНИРОВКА'
          : isChill()
            ? 'ЧИЛЛ'
            : isSprint()
              ? 'СПРИНТ  /  2,5 КМ'
              : 'БЕСКОНЕЧНЫЙ',
      ) +
      row(btn('resume', 'Продолжить', true)) +
      (isChill() ? lineItem('Трафик', btn('roadTraffic', session.chillTraffic ? 'Вкл' : 'Выкл')) : '') +
      row(btn('restart', 'На старт'), btn('menu', 'Главное меню')) +
      row(btn('settings', 'Настройки'), btn('controls', 'Управление')) +
      row(
        btn('video', recording.rec ? 'Остановить запись' : 'Записать заезд'),
        btn('wiper', 'Дворники'),
      ) +
      saveVideo
  } else if (session.state === 'finish') {
    s =
      titleBlock(
        isSprint() ? 'Финиш' : 'Заезд окончен',
        session.latest ? '★  НОВЫЙ РЕКОРД' : 'TOKYO SHIFT',
      ) +
      '<div class="big">' +
      (isSprint() ? format(p.time + p.penalty) : floor(session.high) + ' м') +
      '</div>'
    if (isSprint())
      s += lineItem('Время на трассе', format(p.time)) + lineItem('Штраф', '+' + p.penalty + ' с')
    s +=
      lineItem('Макс. скорость', round(p.top) + ' км/ч') +
      lineItem('Обгоны', p.pass) +
      lineItem('Вплотную', p.near) +
      lineItem(
        'Личный рекорд',
        isSprint() ? format(records.sprint[0].value) : records.free[0].value + ' м',
      ) +
      row(btn('restart', 'Ещё заезд', true), btn('menu', 'Меню')) +
      row(btn('board', 'Рекорды')) +
      saveVideo
  }
  const scroll = el.querySelector('.optionsScroll')?.scrollTop ?? el.scrollTop
  el.innerHTML = s
  const scroller = el.querySelector('.optionsScroll') || el
  scroller.scrollTop = scroll
  if ($('q'))
    $('q').onchange = (e) => {
      opts.quality = e.target.value
      resize()
      write('options', opts)
    }
}

export { panel, syncTraffic, ui }
