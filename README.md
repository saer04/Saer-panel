# Saer Panel

> ⚠️ **Примечание:** проект полностью создан с помощью ИИ.

Веб-студия и генератор **CEP-панели для Adobe After Effects** (`com.saer.panel`). Позволяет настраивать библиотеки кнопок, внешний вид, модификаторы (`Shift` / `Alt` / `Ctrl`), горячие клавиши и тестировать действия в симуляторе, а затем экспортировать готовый архив `.zip` для установки в After Effects или обмениваться библиотеками `.saer`.

## Основные возможности

- **Готовый набор из 20 рабочих кнопок** — только часто используемые действия для анимации, работы со слоями, камерой и прекомпозами, с дополнительными режимами на `Shift`, `Alt` и `Ctrl`.
- **Настройка внешнего вида кнопок и библиотек**:
  - 36 иконок + режим «Авто»;
  - 8 готовых акцентных цветов, «Авто» и выбор любого HEX-цвета;
  - 3 стиля отображения: **Метка**, **Фон**, **Яркая**;
  - короткий бейдж (до 6 символов, с пресетами `★`, `FX`, `3D`, `TOP`, `NEW`);
  - живой предпросмотр кнопки и цветные метки для библиотек.
- **Удобное управление библиотеками**:
  - создание нескольких библиотек, переключение и импорт/экспорт в формате `.saer`;
  - мультивыбор кнопок для массового копирования или переноса в существующую или новую библиотеку;
  - перетаскивание (drag-and-drop) для изменения порядка, быстрый поиск, хоткеи, переключение языка `RU / EN` и компактный режим «Только иконки».
- **Конструктор кнопок**:
  - встроенные действия After Effects;
  - выражения (expressions);
  - эффекты AE;
  - пресеты `.ffx`;
  - текстовые анимации;
  - прекомпозы `.aep` (включая захват выделенного прекомпоза прямо из AE);
  - 3D-модели (`.glb`, `.gltf`, `.obj`);
  - Solid-слои;
  - скриптлеты JSX / `.jsxbin` (включая готовые шаблоны: Z-параллакс, обратный порядок слоёв, сетка 3xN, разбиение текста по словам и др.).
- **Экспорт плагина и биндов**:
  - сборка готового CEP-пакета `com.saer.panel` в `.zip` (`manifest.xml`, `index.html`, `host.jsx` под ExtendScript ES3);
  - опциональный файл `SaerPanel_WinBinds.ahk` (AutoHotkey v2) для глобальных горячих клавиш поверх таймлайна AE на Windows.
- **Интерактивный симулятор** — предпросмотр работы кнопок и модификаторов прямо в браузере.

## Стандартная библиотека «ОСНОВНАЯ» (20 кнопок)

| Кнопка | Основное действие | Shift | Alt | Ctrl |
| :--- | :--- | :--- | :--- | :--- |
| **Ease 75/75** | Сглаживание 75/75 | Snap In 85/15 | Smooth Out 15/85 | Linear |
| **Copy Ease** | Копировать кривую ключей | Paste Ease | Expo 88/12 | — |
| **Ключи ↔** | Отразить ключи (`mirrorKeys`) | Ключи на CTI (`cloneKeys`) | Pop-In 112% (`overshootPop`) | — |
| **Bounce** | Инерционный отскок | TASTY BOUNCE | Мягкий отскок | — |
| **wiggle(3, 20)** | Покачивание `(3, 20)` | `wiggle(6, 40)` | `wiggle(1, 15)` | Wiggle по X |
| **loopOut()** | Зациклить (`cycle`) | PingPong | Offset | — |
| **Anchor центр** | Якорь в центр слоя | Anchor ↑ | Anchor ↓ | Центр компа |
| **Выровнять** | По центру компа | По X | По Y | Распределить по X |
| **Stagger +4f** | Лесенка +4 кадра | +2 кадра | +8 кадров | Встык (Sequence) |
| **К курсору** | Старт слоя к CTI | Обрезать До `[` | Обрезать После `]` | — |
| **Fit Comp** | Подогнать под комп | По ширине | По высоте | — |
| **Fade In/Out** | Появление и затухание (10f) | Только In | Только Out | — |
| **Motion Tile** | 300% + Mirror Edges | 400% | 200% | — |
| **Нуль-родитель** | 3D Null по центру/длительности компа | Null по слоям | Орбита камеры | Орбита камеры |
| **Adjustment** | По выделенному слою | На весь комп | — | — |
| **3D CAM** | 30mm двухнодовая камера + CAM CTRL | + DOF | — | — |
| **Прекомпоз** | По одному | Вместе | Дубликат компа | Распаковать |
| **Плашка текста** | Адаптивная шейп-плашка | Alpha Matte | Matte Инверт | — |
| **Убрать expr** | Удалить выражения на слоях | — | — | — |
| **Кадр PNG** | Сохранить кадр (CTI) | В Render Queue | Tidy Project | — |

## Установка плагина в After Effects

Требования: **Adobe After Effects** (`AEFT 15.0+`, CSXS `9.0+`).

1. Экспортируйте архив `com.saer.panel` из веб-студии и распакуйте папку `com.saer.panel` в директорию CEP-расширений:
   - **Windows:**
     ```text
     C:\Program Files (x86)\Common Files\Adobe\CEP\extensions\com.saer.panel
     ```
   - **macOS:**
     ```text
     ~/Library/Application Support/Adobe/CEP/extensions/com.saer.panel
     ```

2. Включите режим отладки CEP-панелей:
   - **Windows (PowerShell / CMD):**
     ```bat
     reg add HKCU\Software\Adobe\CSXS.9 /v PlayerDebugMode /t REG_SZ /d 1 /f
     reg add HKCU\Software\Adobe\CSXS.10 /v PlayerDebugMode /t REG_SZ /d 1 /f
     reg add HKCU\Software\Adobe\CSXS.11 /v PlayerDebugMode /t REG_SZ /d 1 /f
     reg add HKCU\Software\Adobe\CSXS.12 /v PlayerDebugMode /t REG_SZ /d 1 /f
     ```
   - **macOS (Terminal):**
     ```bash
     defaults write com.adobe.CSXS.9 PlayerDebugMode 1
     defaults write com.adobe.CSXS.10 PlayerDebugMode 1
     defaults write com.adobe.CSXS.11 PlayerDebugMode 1
     defaults write com.adobe.CSXS.12 PlayerDebugMode 1
     ```

3. Перезапустите After Effects и откройте панель:
   ```text
   Window -> Extensions -> Saer Panel
   ```

## Локальный запуск веб-студии

Стек: React 19, Vite 8, Tailwind CSS 4, TypeScript, JSZip, Lucide Icons, Motion.

```bash
# Установка зависимостей
npm install

# Запуск dev-сервера (http://localhost:3000)
npm run dev

# Проверка типов
npm run lint

# Сборка продакшн-бандла
npm run build

# Предпросмотр собранного приложения
npm run preview
```

## Структура проекта

```text
src/
├── cep/
│   └── cepTemplates.ts       # Генераторы manifest.xml, index.html, host.jsx (ES3) и README.txt
├── components/
│   ├── AeStageSimulator.tsx  # Симулятор таймлайна и композиции AE
│   ├── ButtonEditorModal.tsx # Конструктор кнопок и настройка внешнего вида
│   ├── CepPanelDock.tsx      # Предпросмотр панели, сетка кнопок, мультивыбор
│   ├── CodeExporter.tsx      # Просмотр кода и экспорт .zip / .ahk
│   ├── LibrariesManager.tsx  # Управление библиотеками и файлами .saer
│   └── TopBar.tsx            # Верхняя панель управления студией
├── data/
│   └── defaultLibraries.ts   # 20 базовых кнопок, шаблоны скриптлетов, каталог действий и иконок
├── types/
│   └── saer.ts               # Типы данных кнопок, библиотек и модификаторов
├── utils/
│   └── saerIcons.tsx         # Рендер и каталог иконок
├── App.tsx                   # Корневой компонент приложения
├── index.css                 # Стили Tailwind CSS
└── main.tsx                  # Точка входа React
```
