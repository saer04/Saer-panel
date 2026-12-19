/**
 * Windows-optimized keyboard binding utilities.
 * Uses KeyboardEvent.code so hotkeys work identically on EN and RU Windows layouts.
 */

const CODE_DISPLAY_MAP: Record<string, string> = {
  Backquote: '`',
  Minus: '-',
  Equal: '=',
  BracketLeft: '[',
  BracketRight: ']',
  Backslash: '\\',
  Semicolon: ';',
  Quote: "'",
  Comma: ',',
  Period: '.',
  Slash: '/',
  Space: 'Space',
  ArrowUp: 'Up',
  ArrowDown: 'Down',
  ArrowLeft: 'Left',
  ArrowRight: 'Right',
  Enter: 'Enter',
  Backspace: 'Backspace',
  Delete: 'Del',
  Tab: 'Tab',
};

export function codeToDisplayKey(code: string): string {
  if (code.startsWith('Key')) return code.slice(3);
  if (code.startsWith('Digit')) return code.slice(5);
  if (code.startsWith('Numpad')) return 'Num' + code.slice(6);
  return CODE_DISPLAY_MAP[code] || code;
}

export function eventToWindowsBind(e: KeyboardEvent): { display: string; codeBind: string } | null {
  if (['Control', 'Alt', 'Shift', 'Meta', 'AltGraph'].includes(e.key)) {
    return null;
  }
  const mods: string[] = [];
  // On Windows, AltGr triggers both ctrlKey and altKey; treat normal Ctrl+Alt cleanly
  if (e.ctrlKey || e.metaKey) mods.push('Ctrl');
  if (e.altKey) mods.push('Alt');
  if (e.shiftKey) mods.push('Shift');

  const keyCode = e.code || e.key;
  const displayKey = codeToDisplayKey(keyCode);

  return {
    display: [...mods, displayKey].join('+'),
    codeBind: [...mods, keyCode].join('+'),
  };
}

export function displayBindToCodeBind(displayBind: string): string {
  if (!displayBind) return '';
  const parts = displayBind.split('+').map((p) => p.trim());
  const key = parts.pop() || '';
  let code = key;
  if (/^[A-Z]$/.test(key)) code = `Key${key}`;
  else if (/^[0-9]$/.test(key)) code = `Digit${key}`;
  else if (key === 'Up' || key === 'Down' || key === 'Left' || key === 'Right') code = `Arrow${key}`;
  else if (key.startsWith('Num')) code = `Numpad${key.slice(3)}`;
  return [...parts, code].join('+');
}

export function matchesWindowsBind(
  e: KeyboardEvent,
  hotkey?: string,
  hotkeyCode?: string
): boolean {
  const ev = eventToWindowsBind(e);
  if (!ev) return false;
  if (hotkeyCode && ev.codeBind === hotkeyCode) return true;
  if (hotkey) {
    const normalized = displayBindToCodeBind(hotkey);
    if (ev.codeBind === normalized || ev.display === hotkey) return true;
  }
  return false;
}

export const WINDOWS_QUICK_BINDS: string[] = [
  'Ctrl+Alt+1',
  'Ctrl+Alt+2',
  'Ctrl+Alt+3',
  'Ctrl+Alt+4',
  'Ctrl+Alt+Q',
  'Ctrl+Alt+W',
  'Ctrl+Alt+E',
  'Ctrl+Shift+1',
  'Ctrl+Shift+2',
  'Ctrl+Shift+3',
  'Alt+Q',
  'Alt+W',
  'Alt+E',
  'Shift+M',
  'Shift+F9',
  'F2',
  'F3',
  'F4',
  'Num1',
  'Num2',
];
