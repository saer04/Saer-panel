#!/bin/bash
printf '\033]0;Установка Saer Panel\007'

SRC="$(cd "$(dirname "$0")" && pwd)"
DST="$HOME/Library/Application Support/Adobe/CEP/extensions"
PANEL_ID="com.saer.panel"

pause_exit() {
  echo
  read -r -p "Нажмите Enter для закрытия..." _
  exit "$1"
}

if pgrep -f "After Effects.*\.app/Contents/MacOS/" >/dev/null 2>&1; then
  echo "Сначала закройте Adobe After Effects."
  pause_exit 1
fi

if [ ! -f "$SRC/$PANEL_ID/CSXS/manifest.xml" ]; then
  echo "Не найдена папка $PANEL_ID. Сначала полностью распакуйте архив."
  pause_exit 1
fi

for V in 9 10 11 12 13; do
  defaults write "com.adobe.CSXS.$V" PlayerDebugMode 1
done

mkdir -p "$DST" || {
  echo "Не удалось создать папку: $DST"
  pause_exit 1
}

rm -rf "$DST/$PANEL_ID"
cp -R "$SRC/$PANEL_ID" "$DST/$PANEL_ID" || {
  echo "Ошибка копирования $PANEL_ID"
  pause_exit 1
}

xattr -cr "$DST/$PANEL_ID" 2>/dev/null || true
echo "Установлено: $PANEL_ID"

if [ -d "$DST/$PANEL_ID.test" ]; then
  rm -rf "$DST/$PANEL_ID.test"
fi

if [ -d "/Library/Application Support/Adobe/CEP/extensions/$PANEL_ID" ]; then
  echo "ВНИМАНИЕ: есть старая копия в /Library/Application Support/Adobe/CEP/extensions/$PANEL_ID."
  echo "Удалите её, чтобы не было дубля."
fi

echo
echo "Готово. Откройте After Effects: Window -> Extensions -> Saer Panel"
pause_exit 0
