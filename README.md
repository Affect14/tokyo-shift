# Tokyo Shift

[Игра на GitHub Pages](https://affect14.github.io/tokyo-shift/)

Игра работает на Three.js и нативных ES-модулях. Браузер загружает `index.html`, стили, модули из `src/` и локальные ресурсы. GitHub Pages раздаёт файлы из корня репозитория. Все пути относительные.

## Запуск

В корне проекта выполните команды с Node.js 22 и npm.

```sh
npm ci
npm run dev
```

Откройте [локальную игру](http://127.0.0.1:8080/). После правок в исходниках достаточно обновить страницу. Для прямого открытия с диска выполните `npm run build` и откройте `dist/Tokyo-Shift.html`. В него входят код, стили, шрифты, текстуры и музыка. Эта копия пересоздаётся при сборке.

## Как устроен заезд

1. [src/main.js](src/main.js) загружает ресурсы, создаёт сцену, камеры и автомобили, подключает обработчики ввода и запускает цикл.
2. [input/events.js](src/input/events.js) связывает кнопки, клавиши и касания с действиями. [game/actions.js](src/game/actions.js) отвечает за старт, паузу, продолжение и выход в меню.
3. [game/loop.js](src/game/loop.js) получает время кадра. [game/simulation.js](src/game/simulation.js) обновляет физику с шагом 1/120 секунды. За один кадр может пройти несколько шагов.
4. [game/traffic.js](src/game/traffic.js) создаёт и удаляет машины потока. Модули в [physics](src/physics) считают движение и столкновения. Реакции на удар передаются в расчёт как функции. [game/rules.js](src/game/rules.js) применяет штрафы, учитывает жизни, сохраняет результаты и промежуточное время.
5. [camera/motion.js](src/camera/motion.js) интерполирует положение между шагами. [render/renderer.js](src/render/renderer.js) рисует мир, машину и салон. Звук и интерфейс обновляются из текущего состояния заезда.

## Где вносить изменения

| Задача | Файлы |
| --- | --- |
| Характеристики R32 и RX-7 | [vehicles/handling.js](src/vehicles/handling.js), [physics/driving.js](src/physics/driving.js) |
| Реакция машин на удар, торможение и разгон потока | [physics/collisions.js](src/physics/collisions.js), [physics/traffic.js](src/physics/traffic.js) |
| Кузов и колёса | [vehicles/factory.js](src/vehicles/factory.js), [vehicles/catalog.js](src/vehicles/catalog.js), [vehicles/shell.js](src/vehicles/shell.js), [vehicles/rx7](src/vehicles/rx7) |
| Выбор и окраска машины | [ui/garage.js](src/ui/garage.js), [vehicles/selection.js](src/vehicles/selection.js), [vehicles/garage.js](src/vehicles/garage.js) |
| Салон и приборы | [cockpit/assemble.js](src/cockpit/assemble.js), [cockpit/r32.js](src/cockpit/r32.js), [cockpit/rx7.js](src/cockpit/rx7.js), [cockpit/gauges.js](src/cockpit/gauges.js) |
| Дорога и развилки | [world/routes.js](src/world/routes.js), [world/chunks.js](src/world/chunks.js), [world/forks.js](src/world/forks.js) |
| Районы города и здания | [world/district.js](src/world/district.js), [world/landmarks.js](src/world/landmarks.js) |
| Отражения, свет, брызги и обработка кадра | [render/road.js](src/render/road.js), [vehicles/lighting.js](src/vehicles/lighting.js), [render/spray.js](src/render/spray.js), [render/film.js](src/render/film.js) |
| Музыка и звуковые эффекты | [audio/mixer.js](src/audio/mixer.js), [core/options.js](src/core/options.js), `track.mp3` |
| Меню, индикаторы и запись видео | [index.html](index.html), [styles](styles), [ui](src/ui) |

## Двигатели

В гараже кнопка «Послушать» проигрывает короткую перегазовку выбранной машины. Повторное нажатие её останавливает. В игре и в гараже действует регулятор «Двигатель».

Характеристики и опорные обороты звуковых фрагментов находятся в [vehicles/powertrain.js](src/vehicles/powertrain.js). В [audio/engine.js](src/audio/engine.js) Web Audio меняет скорость воспроизведения и смешивает слои по оборотам. Нагрузка, переключения и положение камеры меняют тембр. Для обеих машин [audio/sample-player.js](src/audio/sample-player.js) смешивает шесть слоёв под нагрузкой и три на сбросе газа. Звуки сброса давления и хлопков запускаются отдельно. В гараже проигрывается перегазовка из исходной записи.

Источник звуков Nissan — переданная видеозапись «Ultimate Nissan Skyline GT-R Sound Compilation (R32)». За основу взяты перегазовки около 3:13 и 4:20 и разгоны около 0:42, 2:15 и 4:58. Для холостого хода замедлен фрагмент на низких оборотах. В виде из салона на разгоне подмешивается запись из машины около 5:11. Отдельно обработаны переключение и сброс давления около 5:10 и 5:14.

Источник звуков Mazda — [Lars Mars Cars, Mazda RX-7 Turbo Rotary Engine Sound (Accelerations)](https://www.youtube.com/watch?v=ocRE_aaJbjc). Для обработки использованы фрагменты переданного MP4 с двухроторными машинами. Холостой ход взят на 1:51, разгон на 1:58, 2:12 и 2:55, сброс оборотов на 0:08 и 1:47, переключения и выхлоп на 1:47, 2:42, 3:37 и 3:45. Фрагменты для циклов выровнены по частоте и фазе импульсов выхлопа.

Обозначения AWD и RWD описывают заводские машины. Механика управления задаётся отдельно в модулях физики.

## Состояние и зависимости

- [game/session.js](src/game/session.js) хранит режим, состояние заезда, игрока и трафик. В координатах дороги `s` означает продольную позицию в метрах, `x` задаёт поперечное смещение. Мировая ось движения направлена вдоль −Z.
- [core/storage.js](src/core/storage.js) сохраняет прежний префикс `tsR32` в localStorage. Настройки, гараж, режим, трафик и рекорды доступны по прежнему адресу игры. У локального сервера и GitHub Pages разные хранилища.
- [render/context.js](src/render/context.js) хранит объекты сцены. [vehicles/active.js](src/vehicles/active.js) содержит ссылки на кузов и детали выбранной машины. Ввод хранится в [input/state.js](src/input/state.js).
- Импорты между модулями явные. Сборка проверяет граф зависимостей на циклы. При обновлении Three.js синхронно обновите версию в npm и файлы в `vendor/`. Карта импортов для браузера находится в `index.html`, соответствия для автономной сборки в [scripts/build.js](scripts/build.js).

## Проверка

`npm test` выполняет тесты физики, геометрии RX-7 и браузерные сценарии. Для последних нужен установленный Google Chrome с WebGL 2. Переменная окружения `CHROME_PATH` позволяет указать путь к браузеру.

- [tests/physics.js](tests/physics.js) проверяет развилки, поведение без подруливания, поворот, удар сзади и постепенный разгон трафика.
- [tests/rx7.js](tests/rx7.js) проверяет швы кузова и перекрытие колёсных арок.
- [tests/game.js](tests/game.js) проверяет запуск, гараж, сохранение настроек, режимы, клавиши, смену камеры, звук и паузу в отдельном профиле браузера.

Для проверки опубликованной версии выполните `node tests/game.js https://affect14.github.io/tokyo-shift/`. Для проверки автономной копии передайте этому скрипту её полный URL с протоколом `file:///`.
