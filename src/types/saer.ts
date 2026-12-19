export type SaerItemType =
  | 'act'
  | 'effect'
  | 'expr'
  | 'preset'
  | 'textAnim'
  | 'precomp'
  | 'model3d'
  | 'solid'
  | 'script';

export type ModifierKeyName = 'shift' | 'alt' | 'ctrl';

export interface ModifierVariant {
  label?: string;
  type?: SaerItemType;
  value: string;
  description?: string;
  assetName?: string;
  assetData?: string;
}

export type SaerColorStyle = 'bar' | 'tint' | 'fill';

export interface SaerButton {
  id: string;
  name: string;
  type: SaerItemType;
  value: string;
  description?: string;
  hotkey?: string; // e.g. "Ctrl+Alt+1"
  hotkeyCode?: string; // Windows layout-independent e.g. "Ctrl+Alt+Digit1"
  icon?: string;
  accent?: string;
  colorStyle?: SaerColorStyle;
  badge?: string;
  pinned?: boolean;
  assetName?: string;
  assetData?: string;
  modifiers?: {
    shift?: ModifierVariant;
    alt?: ModifierVariant;
    ctrl?: ModifierVariant;
  };
}

export interface SaerProfile {
  id: string;
  name: string;
  client?: string;
  description: string;
  color?: string;
  switchBind?: string; // Windows bind to switch directly to this client profile
  switchBindCode?: string; // Layout-independent code e.g. "Ctrl+Shift+Digit1"
  bindMode?: 'panel' | 'ahk'; // User choice: inside AE panel or Windows AHK global bridge
  items: SaerButton[];
}

export interface SaerPackFile {
  format: 'saer-pack-v2';
  version: string;
  exportedAt: string;
  profile: SaerProfile;
}

export interface SimLayer {
  id: string;
  name: string;
  kind: 'text' | 'shape' | 'comp' | 'model3d' | 'solid' | 'null' | 'camera' | 'adjustment';
  selected: boolean;
  threeD: boolean;
  inPoint: number;
  outPoint: number;
  markerEnd: number | null; // Маркер "конец" в секундах
  anchor: [number, number];
  position: [number, number];
  scale: [number, number];
  opacity: number;
  parentId?: string;
  effects: string[];
  expressions: string[];
  textAnimation?: 'echoUp' | 'echoDown' | 'echoRight' | 'echoLeft' | 'flickerText' | 'letters' | null;
  color?: string;
}

export interface SimCompState {
  name: string;
  width: number;
  height: number;
  fps: number;
  duration: number;
  currentTime: number;
  renderer: 'Classic 3D' | 'Advanced 3D';
  layers: SimLayer[];
}

export interface ExecutionLogEntry {
  id: string;
  timestamp: string;
  buttonName: string;
  modifierUsed: ModifierKeyName | 'base';
  callCode: string;
  result: string;
  ok: boolean;
}
