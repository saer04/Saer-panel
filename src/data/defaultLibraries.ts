import { SaerProfile } from '../types/saer';

export const BOUNCE_EXPR_DEFAULT = `// Saer Bounce
amp = 0.05;
freq = 3.0;
decay = 5.0;
n = 0;
if (numKeys > 0) {
  n = nearestKey(time).index;
  if (key(n).time > time) n--;
}
if (n > 0) {
  t = time - key(n).time;
  if (t > 0 && t < 10) {
    v = velocityAtTime(key(n).time - thisComp.frameDuration / 10);
    value + v * amp * Math.sin(freq * t * 2 * Math.PI) / Math.exp(decay * t);
  } else { value; }
} else { value; }`;

export const BOUNCE_EXPR_TASTY = `// Saer TASTY Bounce
amp = 0.09;
freq = 2.5;
decay = 4.0;
n = 0;
if (numKeys > 0) {
  n = nearestKey(time).index;
  if (key(n).time > time) n--;
}
if (n > 0) {
  t = time - key(n).time;
  if (t > 0 && t < 10) {
    v = velocityAtTime(key(n).time - thisComp.frameDuration / 10);
    value + v * amp * Math.sin(freq * t * 2 * Math.PI) / Math.exp(decay * t);
  } else { value; }
} else { value; }`;

export const BOUNCE_EXPR_SOFT = `// Saer Soft Bounce
amp = 0.03;
freq = 2.0;
decay = 6.0;
n = 0;
if (numKeys > 0) {
  n = nearestKey(time).index;
  if (key(n).time > time) n--;
}
if (n > 0) {
  t = time - key(n).time;
  if (t > 0 && t < 10) {
    v = velocityAtTime(key(n).time - thisComp.frameDuration / 10);
    value + v * amp * Math.sin(freq * t * 2 * Math.PI) / Math.exp(decay * t);
  } else { value; }
} else { value; }`;

export interface ScriptletTemplate {
  id: string;
  labelRu: string;
  labelEn: string;
  code: string;
}

export const SCRIPTLET_TEMPLATES: ScriptletTemplate[] = [
  {
    id: 'sc-zdepth',
    labelRu: 'Z-Параллакс (+200px)',
    labelEn: 'Z-Depth Spread (+200px)',
    code: `// Сделать 3D и разнести слои по оси Z
var step = 200;
for (var k = 0; k < layers.length; k++) {
  layers[k].threeDLayer = true;
  var p = layers[k].property("ADBE Transform Group").property("ADBE Position");
  var v = p.value;
  p.setValue([v[0], v[1], k * step]);
}`,
  },
  {
    id: 'sc-reverse',
    labelRu: 'Обратить порядок слоёв',
    labelEn: 'Reverse Layer Order',
    code: `// Перевернуть порядок выделенных слоёв на таймлайне
if (layers.length > 1) {
  for (var k = layers.length - 1; k >= 0; k--) {
    layers[k].moveToBeginning();
  }
}`,
  },
  {
    id: 'sc-sel-text',
    labelRu: 'Выделить все тексты',
    labelEn: 'Select All Text Layers',
    code: `// Выделить все текстовые слои в композиции
for (var j = 1; j <= comp.numLayers; j++) {
  var lyr = comp.layer(j);
  lyr.selected = (lyr instanceof TextLayer);
}`,
  },
  {
    id: 'sc-solo',
    labelRu: 'Solo переключатель',
    labelEn: 'Toggle Solo',
    code: `// Вкл/Выкл Solo на выделенном слое
L[i].solo = !L[i].solo;`,
  },
  {
    id: 'sc-rename',
    labelRu: 'Переименовать с индексом',
    labelEn: 'Batch Rename (#)',
    code: `// Переименовать выделенные слои по порядку
for (var k = 0; k < layers.length; k++) {
  layers[k].name = "Layer_" + (k + 1);
}`,
  },
  {
    id: 'sc-guide-null',
    labelRu: 'Камера + Контроль Null',
    labelEn: 'Camera + Control Null',
    code: `// Быстрая связка существующей камеры с Null в центре компа
var n = comp.layers.addNull();
n.name = "CAM_RIG";
n.threeDLayer = true;
n.inPoint = 0; n.outPoint = comp.duration;
n.property("ADBE Transform Group").property("ADBE Anchor Point").setValue([50, 50, 0]);
n.property("ADBE Transform Group").property("ADBE Position").setValue([comp.width/2, comp.height/2, 0]);
if (comp.activeCamera) comp.activeCamera.setParentWithJump(n);`,
  },
  {
    id: 'sc-grid-align',
    labelRu: 'Сетка 3 колонки',
    labelEn: 'Grid 3-Column Layout',
    code: `// Выстроить выделенные слои аккуратной сеткой 3xN
var cols = 3, padX = 460, padY = 300;
var startX = comp.width / 2 - padX;
var startY = comp.height / 2 - padY * 0.5;
for (var k = 0; k < layers.length; k++) {
  var cIdx = k % cols, rIdx = Math.floor(k / cols);
  var p = layers[k].property("ADBE Transform Group").property("ADBE Position");
  var v = p.value;
  p.setValue(layers[k].threeDLayer ? [startX + cIdx * padX, startY + rIdx * padY, v[2]] : [startX + cIdx * padX, startY + rIdx * padY]);
}`,
  },
  {
    id: 'sc-split-words',
    labelRu: 'Разбить текст по словам',
    labelEn: 'Split Text by Words',
    code: `// Создать отдельный текстовый слой для каждого слова
if (layer && layer instanceof TextLayer) {
  var txt = layer.property("ADBE Text Properties").property("ADBE Text Document").value.text;
  var words = txt.replace(/^\\s+|\\s+$/g, "").split(/\\s+/);
  for (var w = words.length - 1; w >= 0; w--) {
    var nl = layer.duplicate();
    nl.name = words[w];
    var doc = nl.property("ADBE Text Properties").property("ADBE Text Document");
    var tv = doc.value; tv.text = words[w]; doc.setValue(tv);
  }
  layer.enabled = false;
}`,
  },
];

export interface ActionCatalogItem {
  code: string;
  ru: string;
  en: string;
}

export const BUILTIN_ACTION_CATALOG: ActionCatalogItem[] = [
  { code: 'cam', ru: '3D Камера 30mm + Null', en: '3D Camera 30mm + Null' },
  { code: 'nul', ru: 'Нуль по центру компа', en: 'Comp-Fitted Null CTRL' },
  { code: 'nulCam', ru: 'Нуль орбиты для камеры', en: 'Camera Orbit Null' },
  { code: 'adj', ru: 'Adjustment по слою', en: 'Adjustment to Selection' },
  { code: 'textBox', ru: 'Плашка под текст', en: 'Auto Text Box' },
  { code: 'trackMatte', ru: 'Alpha Track Matte', en: 'Alpha Track Matte' },
  { code: 'ease75', ru: 'Ease 75/75', en: 'Ease 75/75' },
  { code: 'easeExpo', ru: 'Ease Expo (88/12)', en: 'Ease Expo (88/12)' },
  { code: 'easeCopy', ru: 'Копировать Ease', en: 'Copy Ease Curve' },
  { code: 'easePaste', ru: 'Вставить Ease', en: 'Paste Ease Curve' },
  { code: 'mirrorKeys', ru: 'Отразить ключи (Mirror)', en: 'Mirror Keyframes' },
  { code: 'cloneKeys', ru: 'Копировать ключи на CTI', en: 'Clone Keys to CTI' },
  { code: 'overshootPop', ru: 'Pop-In Overshoot (Scale)', en: 'Pop-In Overshoot (Scale)' },
  { code: 'motionTile300', ru: 'Motion Tile 300% + Mirror', en: 'Motion Tile 300% + Mirror' },
  { code: 'alignCenter', ru: 'Выровнять по центру', en: 'Align Center to Comp' },
  { code: 'alignX', ru: 'Выровнять по горизонтали', en: 'Align Horizontal' },
  { code: 'alignY', ru: 'Выровнять по вертикали', en: 'Align Vertical' },
  { code: 'distributeX', ru: 'Распределить по X', en: 'Distribute Horizontally' },
  { code: 'saveFrame', ru: 'Сохранить кадр PNG', en: 'Save Frame as PNG' },
  { code: 'tidyProject', ru: 'Навести порядок в проекте', en: 'Tidy Project Folders' },
  { code: 'stagger4', ru: 'Лесенка +4f', en: 'Stagger +4f' },
  { code: 'split', ru: 'Разрезать слой (CTI)', en: 'Split Layer at CTI' },
  { code: 'toggle3d', ru: 'Вкл/Выкл 3D слой', en: 'Toggle 3D Layer' },
  { code: 'resetTx', ru: 'Сбросить Transform', en: 'Reset Transform' },
  { code: 'workArea', ru: 'Work Area по слоям', en: 'Work Area to Selection' },
  { code: 'cropPrecomp', ru: 'Crop Precomp (обрезать)', en: 'Crop Precomp Bounds' },
  { code: 'unPrecomp', ru: 'Распаковать прекомпоз', en: 'Un-Precompose Layers' },
  { code: 'addRender', ru: 'Добавить в Render Queue', en: 'Add to Render Queue' },
  { code: 'toggleSolo', ru: 'Solo Вкл/Выкл', en: 'Toggle Solo' },
  { code: 'toggleLock', ru: 'Lock Вкл/Выкл', en: 'Toggle Lock' },
  { code: 'reverseLayer', ru: 'Реверс слоя (Time)', en: 'Time-Reverse Layer' },
  { code: 'anchorMid', ru: 'Якорь в центр', en: 'Center Anchor' },
  { code: 'snapStart', ru: 'Старт к курсору', en: 'Snap Start to CTI' },
  { code: 'fadeInOut', ru: 'Fade In/Out (10f)', en: 'Fade In/Out (10f)' },
  { code: 'fitComp', ru: 'Подогнать под комп', en: 'Fit to Comp' },
  { code: 'preEach', ru: 'Прекомпоз по одному', en: 'Pre-compose Each' },
  { code: 'dup', ru: 'Дубликат прекомпоза', en: 'True Duplicate Comp' },
  { code: 'sepDim', ru: 'Разделить X/Y/Z', en: 'Separate Dimensions' },
  { code: 'toggleMB', ru: 'Motion Blur Вкл/Выкл', en: 'Toggle Motion Blur' },
  { code: 'noexpr', ru: 'Удалить выражения', en: 'Remove Expressions' },
];

export const ACCENT_SWATCHES: { id: string; hex: string; label: string }[] = [
  { id: 'none', hex: '', label: 'Авто' },
  { id: 'blue', hex: '#2680eb', label: 'Синий' },
  { id: 'purple', hex: '#a855f7', label: 'Фиолетовый' },
  { id: 'pink', hex: '#ec4899', label: 'Розовый' },
  { id: 'rose', hex: '#f43f5e', label: 'Красный' },
  { id: 'orange', hex: '#f97316', label: 'Оранжевый' },
  { id: 'amber', hex: '#f59e0b', label: 'Жёлтый' },
  { id: 'emerald', hex: '#22c55e', label: 'Зелёный' },
  { id: 'cyan', hex: '#06b6d4', label: 'Голубой' },
];

export const BADGE_PRESETS: string[] = ['★', 'FX', '3D', 'TOP', 'NEW'];

export const SAER_ICON_OPTIONS: { id: string; ru: string; en: string }[] = [
  { id: '', ru: 'Авто', en: 'Auto' },
  { id: 'sparkles', ru: 'Эффект', en: 'Sparkles' },
  { id: 'sun', ru: 'Свечение', en: 'Glow / Sun' },
  { id: 'zap', ru: 'Молния', en: 'Zap' },
  { id: 'flame', ru: 'Огонь / Топ', en: 'Flame' },
  { id: 'star', ru: 'Звезда', en: 'Star' },
  { id: 'heart', ru: 'Избранное', en: 'Heart' },
  { id: 'spline', ru: 'Кривые', en: 'Spline' },
  { id: 'activity', ru: 'Волна / Wiggle', en: 'Activity' },
  { id: 'trending', ru: 'Импульс / Bounce', en: 'Trending' },
  { id: 'sliders', ru: 'Настройки', en: 'Sliders' },
  { id: 'camera', ru: 'Камера', en: 'Camera' },
  { id: 'video', ru: 'Видео / Рендер', en: 'Video' },
  { id: 'film', ru: 'Плёнка / FPS', en: 'Film' },
  { id: 'layers', ru: 'Слои / Прекомпоз', en: 'Layers' },
  { id: 'box', ru: '3D Куб', en: '3D Box' },
  { id: 'move', ru: 'Нуль / Сдвиг', en: 'Move' },
  { id: 'crosshair', ru: 'Якорь / Цель', en: 'Crosshair' },
  { id: 'maximize', ru: 'Масштаб / Fit', en: 'Maximize' },
  { id: 'scissors', ru: 'Ножницы / Обрезка', en: 'Scissors' },
  { id: 'copy', ru: 'Копия', en: 'Copy' },
  { id: 'repeat', ru: 'Цикл / Loop', en: 'Repeat' },
  { id: 'rotate', ru: 'Сброс / Поворот', en: 'Rotate' },
  { id: 'flip', ru: 'Отразить', en: 'Flip' },
  { id: 'align', ru: 'Выровнять', en: 'Align' },
  { id: 'grid', ru: 'Сетка / Тайл', en: 'Grid' },
  { id: 'type', ru: 'Текст', en: 'Text' },
  { id: 'square', ru: 'Плашка / Фон', en: 'Square' },
  { id: 'contrast', ru: 'Контраст / Fade', en: 'Contrast' },
  { id: 'wand', ru: 'Волшебство', en: 'Wand' },
  { id: 'eraser', ru: 'Ластик', en: 'Eraser' },
  { id: 'image', ru: 'Кадр / PNG', en: 'Image' },
  { id: 'folder', ru: 'Папка', en: 'Folder' },
  { id: 'terminal', ru: 'Код / Скрипт', en: 'Terminal' },
  { id: 'eye', ru: 'Глаз / Solo', en: 'Eye' },
  { id: 'lock', ru: 'Замок', en: 'Lock' },
  { id: 'bookmark', ru: 'Маркер', en: 'Bookmark' },
];

export const ZDEPTH_SCRIPTLET_CODE = SCRIPTLET_TEMPLATES[0].code;

export const DEFAULT_PROFILES: SaerProfile[] = [
  {
    id: 'main-library',
    name: 'ОСНОВНАЯ',
    client: 'Рабочая панель',
    bindMode: 'panel',
    description: 'Только нужные кнопки для быстрого монтажа в After Effects.',
    items: [
      {
        id: 'm-ease',
        name: 'Ease 75/75',
        type: 'act',
        value: 'ease75',
        description: 'Сгладить ключи 75% · Shift: Snap In · Alt: Smooth Out · Ctrl: Linear',
        modifiers: {
          shift: { label: 'Snap In 85/15', value: 'easeSnapIn' },
          alt: { label: 'Smooth Out 15/85', value: 'easeSmoothOut' },
          ctrl: { label: 'Linear', value: 'easeLinear' },
        },
      },
      {
        id: 'm-easecopy',
        name: 'Copy Ease',
        type: 'act',
        value: 'easeCopy',
        description: 'Скопировать кривую ключей · Shift: Вставить Ease · Alt: Expo 88/12',
        modifiers: {
          shift: { label: 'Paste Ease', value: 'easePaste' },
          alt: { label: 'Expo 88/12', value: 'easeExpo' },
        },
      },
      {
        id: 'm-keys',
        name: 'Ключи ↔',
        type: 'act',
        value: 'mirrorKeys',
        description: 'Отразить выделенные ключи · Shift: скопировать на курсор · Alt: Pop-In 112%',
        modifiers: {
          shift: { label: 'Ключи на CTI', value: 'cloneKeys' },
          alt: { label: 'Pop-In 112%', value: 'overshootPop' },
        },
      },
      {
        id: 'm-bounce',
        name: 'Bounce',
        type: 'expr',
        value: BOUNCE_EXPR_DEFAULT,
        description: 'Инерционный отскок на любой таймер · Shift: TASTY · Alt: мягкий',
        modifiers: {
          shift: { label: 'TASTY BOUNCE', value: BOUNCE_EXPR_TASTY },
          alt: { label: 'Мягкий отскок', value: BOUNCE_EXPR_SOFT },
        },
      },
      {
        id: 'm-wiggle',
        name: 'wiggle(3, 20)',
        type: 'expr',
        value: 'wiggle(3, 20)',
        description: 'Покачивание · Shift: быстро (6, 40) · Alt: плавно (1, 15) · Ctrl: по X',
        pinned: true,
        modifiers: {
          shift: { label: 'wiggle(6, 40)', value: 'wiggle(6, 40)' },
          alt: { label: 'wiggle(1, 15)', value: 'wiggle(1, 15)' },
          ctrl: { label: 'wiggle по X', value: 'w = wiggle(3, 25); [w[0], value[1]]' },
        },
      },
      {
        id: 'm-loop',
        name: 'loopOut()',
        type: 'expr',
        value: 'loopOut("cycle")',
        description: 'Зациклить ключи · Shift: PingPong · Alt: Offset',
        modifiers: {
          shift: { label: 'PingPong', value: 'loopOut("pingpong")' },
          alt: { label: 'Offset', value: 'loopOut("offset")' },
        },
      },
      {
        id: 'm-anchor-mid',
        name: 'Anchor центр',
        type: 'act',
        value: 'anchorMid',
        description: 'Якорь в центр · Shift: вверх · Alt: вниз · Ctrl: в центр компа',
        modifiers: {
          shift: { label: 'Anchor ↑', value: 'anchorUp' },
          alt: { label: 'Anchor ↓', value: 'anchorDown' },
          ctrl: { label: 'Центр компа', value: 'center' },
        },
      },
      {
        id: 'm-align',
        name: 'Выровнять',
        type: 'act',
        value: 'alignCenter',
        description: 'По центру компа · Shift: по X · Alt: по Y · Ctrl: распределить по X',
        modifiers: {
          shift: { label: 'Центр по X', value: 'alignX' },
          alt: { label: 'Центр по Y', value: 'alignY' },
          ctrl: { label: 'Распред. X', value: 'distributeX' },
        },
      },
      {
        id: 'm-stagger',
        name: 'Stagger +4f',
        type: 'act',
        value: 'stagger4',
        description: 'Лесенка слоёв +4f · Shift: +2f · Alt: +8f · Ctrl: встык',
        modifiers: {
          shift: { label: 'Stagger +2f', value: 'stagger2' },
          alt: { label: 'Stagger +8f', value: 'stagger8' },
          ctrl: { label: 'Стык (Sequence)', value: 'staggerSeq' },
        },
      },
      {
        id: 'm-trim',
        name: 'К курсору',
        type: 'act',
        value: 'snapStart',
        description: 'Старт слоя к курсору · Shift: обрезать До · Alt: обрезать После',
        modifiers: {
          shift: { label: 'Обрезать До [', value: 'trimIn' },
          alt: { label: 'Обрезать После ]', value: 'trimOut' },
        },
      },
      {
        id: 'm-fit',
        name: 'Fit Comp',
        type: 'act',
        value: 'fitComp',
        description: 'Подогнать слой под размер компа · Shift: по ширине · Alt: по высоте',
        modifiers: {
          shift: { label: 'Fit Ширина', value: 'fitWidth' },
          alt: { label: 'Fit Высота', value: 'fitHeight' },
        },
      },
      {
        id: 'm-fade',
        name: 'Fade In/Out',
        type: 'act',
        value: 'fadeInOut',
        description: 'Плавное появление и затухание 10f · Shift: только In · Alt: только Out',
        modifiers: {
          shift: { label: 'Fade In', value: 'fadeIn' },
          alt: { label: 'Fade Out', value: 'fadeOut' },
        },
      },
      {
        id: 'm-tile',
        name: 'Motion Tile',
        type: 'act',
        value: 'motionTile300',
        description: 'Motion Tile 300% + Mirror Edges (под зумы и шейки) · Shift: 400% · Alt: 200%',
        modifiers: {
          shift: { label: 'Tile 400%', value: 'motionTile400' },
          alt: { label: 'Tile 200%', value: 'motionTile200' },
        },
      },
      {
        id: 'm-nul',
        name: 'Нуль-родитель',
        type: 'act',
        value: 'nul',
        description:
          '3D Null строго по центру и длительности компа · Shift: центр слоёв · Alt / Ctrl: орбита камеры',
        modifiers: {
          shift: { label: 'Null по слоям', value: 'nulSel' },
          alt: { label: 'Null камеры', value: 'nulCam' },
          ctrl: { label: 'Орбита камеры', value: 'nulCam' },
        },
      },
      {
        id: 'm-adj',
        name: 'Adjustment',
        type: 'act',
        value: 'adj',
        description: 'Корректирующий слой по слою · Shift: на весь комп',
        modifiers: {
          shift: { label: 'Adj весь комп', value: 'adjFull' },
        },
      },
      {
        id: 'm-cam',
        name: '3D CAM',
        type: 'act',
        value: 'cam',
        description: '30mm двухнодовая камера ровно по центру + CAM CTRL · Shift: + DOF',
        modifiers: {
          shift: { label: '3D CAM + DOF', value: 'camDof' },
        },
      },
      {
        id: 'm-pre-each',
        name: 'Прекомпоз',
        type: 'act',
        value: 'preEach',
        description: 'По одному · Shift: вместе · Alt: дубликат прекомпоза · Ctrl: распаковать',
        modifiers: {
          shift: { label: 'Прекомпоз вместе', value: 'preAll' },
          alt: { label: 'Дубликат компа', value: 'dup' },
          ctrl: { label: 'Распаковать', value: 'unPrecomp' },
        },
      },
      {
        id: 'm-textbox',
        name: 'Плашка текста',
        type: 'act',
        value: 'textBox',
        description: 'Адаптивная шейп-плашка под текст · Shift: Alpha Matte · Alt: Matte Инверт',
        modifiers: {
          shift: { label: 'Track Matte', value: 'trackMatte' },
          alt: { label: 'Matte Инверт', value: 'trackMatteInv' },
        },
      },
      {
        id: 'm-noexpr',
        name: 'Убрать expr',
        type: 'act',
        value: 'noexpr',
        description: 'Удалить все выражения на выделенных слоях',
      },
      {
        id: 'm-frame',
        name: 'Кадр PNG',
        type: 'act',
        value: 'saveFrame',
        description: 'Сохранить кадр (CTI) в PNG · Shift: в Render Queue · Alt: порядок в проекте',
        modifiers: {
          shift: { label: 'В рендер', value: 'addRender' },
          alt: { label: 'Tidy Project', value: 'tidyProject' },
        },
      },
    ],
  },
];
