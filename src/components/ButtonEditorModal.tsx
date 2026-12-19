import React, { useEffect, useMemo, useState } from 'react';
import { ChevronDown, Keyboard, Palette, Paperclip, Save, Search, Terminal, Trash2, Wrench, X } from 'lucide-react';
import { AE_EFFECTS_CATALOG } from '../data/aeEffectsCatalog';
import {
  ACCENT_SWATCHES,
  BADGE_PRESETS,
  BOUNCE_EXPR_DEFAULT,
  BOUNCE_EXPR_SOFT,
  BOUNCE_EXPR_TASTY,
  BUILTIN_ACTION_CATALOG,
  SAER_ICON_OPTIONS,
  SCRIPTLET_TEMPLATES,
} from '../data/defaultLibraries';
import {
  ModifierKeyName,
  ModifierVariant,
  SaerButton,
  SaerColorStyle,
  SaerItemType,
  SaerProfile,
} from '../types/saer';
import { getButtonAccentCardStyle, getSaerButtonVisual, renderSaerIconById } from '../utils/saerIcons';
import { fileToBase64 } from '../utils/saerIO';
import {
  displayBindToCodeBind,
  eventToWindowsBind,
  WINDOWS_QUICK_BINDS,
} from '../utils/winBinds';
import { localizeButtonLabel, localizeProfileName, SaerLang } from '../utils/i18n';

interface ButtonEditorProps {
  profile: SaerProfile;
  profiles?: SaerProfile[];
  onSelectProfile?: (id: string) => void;
  editingButton: SaerButton | null;
  onSaveButton: (btn: SaerButton, targetProfileId?: string) => void;
  onSelectButtonToEdit: (btn: SaerButton | null) => void;
  onDeleteButton: (id: string) => void;
  isModal?: boolean;
  onClose?: () => void;
  lang: SaerLang;
}

const TYPE_OPTIONS: {
  value: SaerItemType;
  ru: string;
  en: string;
  phRu: string;
  phEn: string;
}[] = [
  {
    value: 'effect',
    ru: 'Эффект After Effects',
    en: 'After Effects Effect',
    phRu: 'Например: ADBE Drop Shadow',
    phEn: 'e.g. ADBE Drop Shadow',
  },
  {
    value: 'expr',
    ru: 'Выражение (Expression)',
    en: 'Expression',
    phRu: 'Например: wiggle(3, 20)',
    phEn: 'e.g. wiggle(3, 20)',
  },
  {
    value: 'preset',
    ru: 'Пресет (.ffx)',
    en: 'Preset (.ffx)',
    phRu: 'Путь или прикреплённый .ffx файл',
    phEn: 'Path or attached .ffx file',
  },
  {
    value: 'textAnim',
    ru: 'Текстовая анимация',
    en: 'Text Animation',
    phRu: 'echoUp / echoDown / echoRight / echoLeft / flickerText',
    phEn: 'echoUp / echoDown / echoRight / echoLeft / flickerText',
  },
  {
    value: 'precomp',
    ru: 'Прекомпоз (.aep)',
    en: 'Precomp (.aep)',
    phRu: 'Имя или прикреплённый .aep файл',
    phEn: 'Name or attached .aep file',
  },
  {
    value: 'model3d',
    ru: '3D-модель (.glb / .gltf / .obj)',
    en: '3D Model (.glb / .gltf / .obj)',
    phRu: 'Имя или прикреплённая 3D-модель',
    phEn: 'Name or attached 3D model',
  },
  { value: 'solid', ru: 'Фон (Solid цвет)', en: 'Solid Background', phRu: '#2563eb', phEn: '#2563eb' },
  {
    value: 'act',
    ru: 'Встроенное действие',
    en: 'Built-in Action',
    phRu: 'cam / adj / nul / ease75 / snapStart',
    phEn: 'cam / adj / nul / ease75 / snapStart',
  },
  {
    value: 'script',
    ru: 'Скриптлет (Scriptlet / JSX)',
    en: 'Scriptlet (JSX / .jsxbin)',
    phRu: 'ExtendScript код (comp, layers, L[i]) или путь к .jsx / .jsxbin',
    phEn: 'ExtendScript code (comp, layers, L[i]) or path to .jsx / .jsxbin',
  },
];

export function ButtonEditor({
  profile,
  profiles,
  onSelectProfile,
  editingButton,
  onSaveButton,
  onSelectButtonToEdit,
  onDeleteButton,
  isModal = false,
  onClose,
  lang,
}: ButtonEditorProps) {
  const isEn = lang === 'en';
  const [targetProfId, setTargetProfId] = useState(profile.id);
  const [name, setName] = useState('');
  const [type, setType] = useState<SaerItemType>('effect');
  const [value, setValue] = useState('');
  const [description, setDescription] = useState('');
  const [hotkey, setHotkey] = useState('');
  const [hotkeyCode, setHotkeyCode] = useState('');
  const [recordingHotkey, setRecordingHotkey] = useState(false);
  const [assetName, setAssetName] = useState<string | undefined>(undefined);
  const [assetData, setAssetData] = useState<string | undefined>(undefined);
  const [icon, setIcon] = useState<string>('');
  const [accent, setAccent] = useState<string>('');
  const [colorStyle, setColorStyle] = useState<SaerColorStyle>('tint');
  const [badge, setBadge] = useState<string>('');
  const [shiftVar, setShiftVar] = useState<ModifierVariant>({ label: '', value: '' });
  const [altVar, setAltVar] = useState<ModifierVariant>({ label: '', value: '' });
  const [ctrlVar, setCtrlVar] = useState<ModifierVariant>({ label: '', value: '' });
  const [activeModTab, setActiveModTab] = useState<ModifierKeyName>('shift');
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [fxQuery, setFxQuery] = useState('');

  useEffect(() => {
    setTargetProfId(profile.id);
  }, [profile.id]);

  const filteredAeEffects = useMemo(() => {
    const q = fxQuery.trim().toLowerCase();
    if (!q) return AE_EFFECTS_CATALOG.slice(0, 14);
    return AE_EFFECTS_CATALOG.filter(
      (ef) =>
        ef.displayName.toLowerCase().includes(q) ||
        ef.matchName.toLowerCase().includes(q) ||
        ef.category.toLowerCase().includes(q)
    ).slice(0, 20);
  }, [fxQuery]);

  useEffect(() => {
    if (editingButton) {
      setName(editingButton.name);
      setType(editingButton.type);
      setValue(editingButton.value);
      setDescription(editingButton.description || '');
      setHotkey(editingButton.hotkey || '');
      setHotkeyCode(editingButton.hotkeyCode || '');
      setAssetName(editingButton.assetName);
      setAssetData(editingButton.assetData);
      setIcon(editingButton.icon || '');
      setAccent(editingButton.accent || '');
      setColorStyle(editingButton.colorStyle || 'tint');
      setBadge(editingButton.badge || '');
      setShiftVar(editingButton.modifiers?.shift || { label: '', value: '' });
      setAltVar(editingButton.modifiers?.alt || { label: '', value: '' });
      setCtrlVar(editingButton.modifiers?.ctrl || { label: '', value: '' });
      setShowAdvanced(
        Boolean(
          editingButton.hotkey ||
            editingButton.description ||
            editingButton.modifiers?.shift ||
            editingButton.modifiers?.alt ||
            editingButton.modifiers?.ctrl
        )
      );
    } else {
      setName('');
      setType('effect');
      setValue('');
      setDescription('');
      setHotkey('');
      setHotkeyCode('');
      setAssetName(undefined);
      setAssetData(undefined);
      setIcon('');
      setAccent('');
      setColorStyle('tint');
      setBadge('');
      setShiftVar({ label: '', value: '' });
      setAltVar({ label: '', value: '' });
      setCtrlVar({ label: '', value: '' });
      setShowAdvanced(false);
    }
  }, [editingButton]);

  useEffect(() => {
    if (!recordingHotkey) return;
    const handler = (e: KeyboardEvent) => {
      const parsed = eventToWindowsBind(e);
      if (!parsed) return;
      e.preventDefault();
      e.stopPropagation();
      setHotkey(parsed.display);
      setHotkeyCode(parsed.codeBind);
      setRecordingHotkey(false);
    };
    window.addEventListener('keydown', handler, true);
    return () => window.removeEventListener('keydown', handler, true);
  }, [recordingHotkey]);

  const conflictButton = profile.items.find(
    (b) =>
      b.id !== editingButton?.id &&
      hotkey.trim() &&
      (b.hotkey === hotkey.trim() ||
        (hotkeyCode && b.hotkeyCode === hotkeyCode))
  );

  const handleAttachFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const b64 = await fileToBase64(file);
    setAssetName(file.name);
    setAssetData(b64);
    if (!name.trim()) setName(file.name);
    if (!value.trim()) setValue(file.name);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !value.trim()) return;
    const modifiers: SaerButton['modifiers'] = {};
    if (shiftVar.value.trim())
      modifiers.shift = { ...shiftVar, label: shiftVar.label?.trim() || `${name} (Shift)` };
    if (altVar.value.trim())
      modifiers.alt = { ...altVar, label: altVar.label?.trim() || `${name} (Alt)` };
    if (ctrlVar.value.trim())
      modifiers.ctrl = { ...ctrlVar, label: ctrlVar.label?.trim() || `${name} (Ctrl)` };

    const cleanBind = hotkey.trim();
    const cleanBadge = badge.trim().slice(0, 6);
    const btn: SaerButton = {
      id: editingButton?.id || `btn_${Date.now()}`,
      name: name.trim(),
      type,
      value: value.trim(),
      description: description.trim() || undefined,
      hotkey: cleanBind || undefined,
      hotkeyCode: cleanBind ? hotkeyCode || displayBindToCodeBind(cleanBind) : undefined,
      icon: icon || undefined,
      accent: accent || undefined,
      colorStyle: accent && colorStyle !== 'tint' ? colorStyle : undefined,
      badge: cleanBadge || undefined,
      assetName,
      assetData,
      modifiers: Object.keys(modifiers).length > 0 ? modifiers : undefined,
    };
    onSaveButton(btn, targetProfId);
    if (onClose) onClose();
  };

  const previewVisual = getSaerButtonVisual(
    type,
    value,
    name || (isEn ? 'Preview' : 'Кнопка'),
    14,
    icon || undefined,
    accent || undefined
  );
  const previewCardStyle = getButtonAccentCardStyle(accent || undefined, colorStyle);

  const currentTypeMeta = TYPE_OPTIONS.find((t) => t.value === type) || TYPE_OPTIONS[0];
  const currentModState =
    activeModTab === 'shift' ? shiftVar : activeModTab === 'alt' ? altVar : ctrlVar;
  const updateModState = (patch: Partial<ModifierVariant>) => {
    if (activeModTab === 'shift') setShiftVar((prev) => ({ ...prev, ...patch }));
    else if (activeModTab === 'alt') setAltVar((prev) => ({ ...prev, ...patch }));
    else setCtrlVar((prev) => ({ ...prev, ...patch }));
  };

  const valueFieldLabel = useMemo(() => {
    switch (type) {
      case 'effect':
        return isEn ? 'AE Effect ID (matchName)' : 'ID эффекта в After Effects';
      case 'expr':
        return isEn ? 'Expression Code' : 'Код выражения (Expression)';
      case 'act':
        return isEn ? 'Built-in Action Code' : 'Выбранное действие';
      case 'script':
        return isEn ? 'Scriptlet JSX Code or File' : 'Код скриптлета (JSX) или файл';
      case 'solid':
        return isEn ? 'Background Color (Hex)' : 'Цвет фона (Hex)';
      default:
        return isEn ? 'File Path or Name' : 'Путь или имя файла';
    }
  }, [type, isEn]);

  const formContent = (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.07] pb-3">
        <div>
          <h2 className="font-display text-base font-semibold text-[#ECEEF2]">
            {editingButton
              ? isEn
                ? `Edit: ${localizeButtonLabel(editingButton.id, 'base', editingButton.name, lang)}`
                : `Правка: ${editingButton.name}`
              : isEn
                ? 'New Button'
                : 'Новая кнопка'}
          </h2>
          <p className="text-xs text-[#8B93A7]">
            {isEn
              ? '1. Pick what the button does · 2. Name it · 3. Save to a library'
              : '1. Выбери действие · 2. Назови кнопку · 3. Сохрани в нужную библиотеку'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {profiles && profiles.length > 0 && (
            <label className="flex items-center gap-1.5 text-xs text-[#8E96A8]">
              <span>{isEn ? 'Library:' : 'В библиотеку:'}</span>
              <select
                value={targetProfId}
                onChange={(e) => {
                  const id = e.target.value;
                  setTargetProfId(id);
                  if (onSelectProfile && !editingButton) onSelectProfile(id);
                }}
                className="rounded-lg border border-white/[0.1] bg-[#0D1016] px-2.5 py-1.5 text-xs font-medium text-[#ECEEF2] focus:border-[#2680EB] focus:outline-none"
              >
                {profiles.map((p) => (
                  <option key={p.id} value={p.id}>
                    {localizeProfileName(p.id, p.name, lang)}
                  </option>
                ))}
              </select>
            </label>
          )}
          {isModal && onClose && (
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1.5 text-[#8B93A7] hover:bg-white/[0.06] hover:text-[#ECEEF2] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <label className="flex flex-col gap-1.5 text-xs">
          <span className="font-medium text-[#C8CDD8]">
            {isEn ? '1. What should it do?' : '1. Что делает кнопка?'}
          </span>
          <select
            value={type}
            onChange={(e) => setType(e.target.value as SaerItemType)}
            className="rounded-lg border border-white/[0.09] bg-[#0D1016] px-3 py-2 text-xs text-[#ECEEF2] focus:border-[#2680EB] focus:outline-none"
          >
            {TYPE_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {isEn ? opt.en : opt.ru}
              </option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-1.5 text-xs">
          <span className="font-medium text-[#C8CDD8]">
            {isEn ? '2. Name on the button' : '2. Название на кнопке'}
          </span>
          <input
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={isEn ? 'e.g. Glow' : 'Например: Свечение / Glow'}
            className="rounded-lg border border-white/[0.09] bg-[#0D1016] px-3 py-2 text-xs text-[#ECEEF2] focus:border-[#2680EB] focus:outline-none"
          />
        </label>
      </div>

      <label className="flex flex-col gap-1.5 text-xs">
        <div className="flex items-center justify-between">
          <span className="font-medium text-[#C8CDD8]">
            3. {valueFieldLabel}
          </span>
          {(type === 'preset' || type === 'precomp' || type === 'model3d' || type === 'script') && (
            <label className="inline-flex items-center gap-1.5 text-blue-400 hover:text-blue-300 cursor-pointer">
              <Paperclip className="h-3.5 w-3.5" />
              <span>
                {assetName
                  ? isEn
                    ? `Attached: ${assetName}`
                    : `Вложено: ${assetName}`
                  : isEn
                    ? 'Attach file to .saer'
                    : 'Прикрепить файл'}
              </span>
              <input
                type="file"
                accept={
                  type === 'preset'
                    ? '.ffx'
                    : type === 'precomp'
                      ? '.aep'
                      : type === 'script'
                        ? '.jsx,.jsxbin'
                        : '.glb,.gltf,.obj'
                }
                onChange={handleAttachFile}
                className="hidden"
              />
            </label>
          )}
        </div>
        <div className="flex items-center gap-2">
          {type === 'solid' && (
            <input
              type="color"
              value={/^#[0-9a-f]{6}$/i.test(value) ? value : '#2563eb'}
              onChange={(e) => setValue(e.target.value)}
              className="h-9 w-11 shrink-0 cursor-pointer rounded-lg border border-white/[0.1] bg-[#0D1016] p-0.5"
            />
          )}
          <textarea
            required
            rows={type === 'script' ? 5 : type === 'expr' ? 3 : 2}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder={isEn ? currentTypeMeta.phEn : currentTypeMeta.phRu}
            className="w-full rounded-lg border border-white/[0.09] bg-[#0D1016] px-3 py-2 font-mono text-xs text-[#ECEEF2] focus:border-[#2680EB] focus:outline-none"
          />
        </div>
      </label>

      {type === 'effect' && (
        <div className="rounded-lg border border-white/[0.08] bg-[#0D1016] p-3 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-medium text-[#C8CDD8]">
              {isEn
                ? 'Quick After Effects Effect Picker (loads all installed AE plugins inside AE)'
                : 'Быстрый выбор эффекта After Effects (внутри AE подгружаются все установленные плагины)'}
            </span>
          </div>
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[#6F7789]" />
            <input
              value={fxQuery}
              onChange={(e) => setFxQuery(e.target.value)}
              placeholder={
                isEn
                  ? 'Search effect (Glow, Blur, Shadow, Curves...)'
                  : 'Найти эффект (Glow, Blur, Shadow, Curves...)'
              }
              className="w-full rounded-md border border-white/[0.08] bg-[#14171F] py-1.5 pr-3 pl-8 text-xs text-[#ECEEF2] focus:border-[#2680EB] focus:outline-none"
            />
          </div>
          <div className="flex max-h-36 flex-wrap gap-1.5 overflow-y-auto pt-1">
            {filteredAeEffects.map((ef) => (
              <button
                key={ef.matchName}
                type="button"
                onClick={() => {
                  setValue(ef.matchName);
                  if (!name.trim()) setName(ef.displayName);
                }}
                title={`${ef.category} · ${ef.matchName}`}
                className={`rounded-md border px-2 py-1 text-[11px] transition-colors cursor-pointer ${
                  value === ef.matchName
                    ? 'border-[#2680EB] bg-[#1473E6]/25 text-white'
                    : 'border-white/[0.08] bg-[#171B24] text-[#C8CDD8] hover:border-white/[0.2] hover:text-white'
                }`}
              >
                {ef.displayName}
              </button>
            ))}
          </div>
        </div>
      )}

      {type === 'expr' && (
        <div className="rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-3 space-y-2">
          <span className="text-[11px] font-medium text-emerald-300">
            {isEn
              ? 'Preset Expressions (work on any AE stopwatch & property):'
              : 'Готовые выражения (работают на любом таймере и свойстве в AE):'}
          </span>
          <div className="flex flex-wrap gap-1.5">
            {[
              ['Bounce', BOUNCE_EXPR_DEFAULT],
              ['TASTY Bounce', BOUNCE_EXPR_TASTY],
              ['Soft Bounce', BOUNCE_EXPR_SOFT],
              ['wiggle(3, 20)', 'wiggle(3, 20)'],
              ['loopOut("cycle")', 'loopOut("cycle")'],
            ].map(([lbl, code]) => (
              <button
                key={lbl}
                type="button"
                onClick={() => {
                  setValue(code);
                  if (!name.trim()) setName(lbl);
                }}
                className="rounded-md border border-white/[0.08] bg-[#161920] px-2.5 py-1 font-mono text-[11px] text-[#C8CDD8] hover:border-emerald-500/50 hover:text-emerald-300 cursor-pointer"
              >
                {lbl}
              </button>
            ))}
          </div>
        </div>
      )}

      {type === 'act' && (
        <div className="rounded-lg border border-sky-500/20 bg-sky-500/5 p-3 space-y-2">
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-sky-300">
            <Wrench className="h-3.5 w-3.5" />
            <span>
              {isEn ? 'Built-in AE Actions (click to fill):' : 'Встроенные функции Saer (выбери действие):'}
            </span>
          </div>
          <div className="flex max-h-32 flex-wrap gap-1.5 overflow-y-auto">
            {BUILTIN_ACTION_CATALOG.map((ac) => (
              <button
                key={ac.code}
                type="button"
                onClick={() => {
                  setValue(ac.code);
                  if (!name.trim() || !editingButton) setName(isEn ? ac.en : ac.ru);
                }}
                className={`rounded-md border px-2 py-1 text-[11px] transition-colors cursor-pointer ${
                  value === ac.code
                    ? 'border-[#2680EB] bg-[#1473E6]/25 text-white'
                    : 'border-white/[0.08] bg-[#161920] text-[#C8CDD8] hover:border-sky-500/50 hover:text-white'
                }`}
              >
                {isEn ? ac.en : ac.ru}
              </button>
            ))}
          </div>
        </div>
      )}

      {type === 'script' && (
        <div className="rounded-lg border border-amber-500/25 bg-amber-500/5 p-3 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-amber-300">
              <Terminal className="h-3.5 w-3.5" />
              {isEn ? 'Scriptlet Studio (custom JSX / .jsxbin)' : 'Скриптлет-студия (свой JSX код или .jsx/.jsxbin)'}
            </span>
            <span className="font-mono text-[10px] text-[#8E96A8]">
              comp · layers · layer · L[i] · time
            </span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {SCRIPTLET_TEMPLATES.map((tpl) => (
              <button
                key={tpl.id}
                type="button"
                onClick={() => {
                  setValue(tpl.code);
                  if (!name.trim() || !editingButton) setName(isEn ? tpl.labelEn : tpl.labelRu);
                }}
                className="rounded-md border border-white/[0.08] bg-[#161920] px-2.5 py-1 text-[11px] text-[#C8CDD8] hover:border-amber-500/50 hover:text-amber-200 cursor-pointer"
              >
                {isEn ? tpl.labelEn : tpl.labelRu}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="rounded-lg border border-white/[0.08] bg-[#0D1016]/75 p-3.5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#ECEEF2]">
            <Palette className="h-3.5 w-3.5 text-[#4B9CF5]" />
            <span>{isEn ? 'Appearance: Icon, Color & Badge' : 'Внешний вид: иконка, цвет и бейдж'}</span>
          </span>
          <div
            className="inline-flex items-center gap-1.5 rounded-md border border-white/[0.1] bg-[#26282F] px-2.5 py-1 text-xs font-medium text-[#ECEEF2] shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] min-w-[118px]"
            style={previewCardStyle}
          >
            {accent && (
              <span
                className="h-3.5 w-1 shrink-0 rounded-full"
                style={{ backgroundColor: accent }}
              />
            )}
            <span
              className="flex h-4 w-4 shrink-0 items-center justify-center rounded-[4px] ring-1 ring-inset ring-white/[0.1]"
              style={{ color: previewVisual.color, backgroundColor: previewVisual.bg }}
            >
              {previewVisual.icon}
            </span>
            <span className="max-w-[120px] truncate text-[11px]">
              {name.trim() || (isEn ? 'Button Preview' : 'Пример кнопки')}
            </span>
            {badge.trim() && (
              <span
                className="ml-auto rounded px-1 py-0.2 font-mono text-[9px] font-bold uppercase"
                style={{
                  backgroundColor: accent ? `${accent}33` : 'rgba(255,255,255,0.12)',
                  color: accent || '#e2e8f0',
                }}
              >
                {badge.trim().slice(0, 6)}
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] text-[#8E96A8] mr-1">
              {isEn ? 'Color:' : 'Цвет:'}
            </span>
            {ACCENT_SWATCHES.map((sw) => (
              <button
                key={sw.id}
                type="button"
                onClick={() => setAccent(sw.hex)}
                title={sw.label}
                className={`h-5 w-5 rounded-md border transition-transform cursor-pointer ${
                  accent.toLowerCase() === sw.hex.toLowerCase()
                    ? 'scale-110 border-white ring-2 ring-[#2680EB]/70'
                    : 'border-white/[0.15] hover:scale-105'
                }`}
                style={{ backgroundColor: sw.hex || '#26282F' }}
              >
                {!sw.hex && <span className="block text-center text-[10px] leading-4 text-[#8E96A8]">×</span>}
              </button>
            ))}
            <label
              title={isEn ? 'Pick any custom color' : 'Выбрать свой цвет'}
              className="inline-flex items-center gap-1 rounded-md border border-white/[0.12] bg-[#171B24] px-1.5 py-0.5 text-[10px] text-[#C8CDD8] hover:border-white/[0.25] cursor-pointer"
            >
              <input
                type="color"
                value={/^#[0-9a-f]{6}$/i.test(accent) ? accent : '#2680eb'}
                onChange={(e) => setAccent(e.target.value)}
                className="h-4 w-4 cursor-pointer border-0 bg-transparent p-0"
              />
              <span>{isEn ? 'Custom' : 'Свой'}</span>
            </label>
          </div>

          {accent && (
            <div className="flex items-center rounded-md border border-white/[0.08] bg-[#14171F] p-0.5 text-[10.5px]">
              {(
                [
                  ['bar', isEn ? 'Stripe' : 'Метка'],
                  ['tint', isEn ? 'Tint' : 'Подсветка'],
                  ['fill', isEn ? 'Bright' : 'Яркая'],
                ] as [SaerColorStyle, string][]
              ).map(([st, lbl]) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setColorStyle(st)}
                  className={`rounded px-2 py-0.5 cursor-pointer transition-colors ${
                    colorStyle === st
                      ? 'bg-[#1473E6] text-white'
                      : 'text-[#8E96A8] hover:text-[#ECEEF2]'
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2 text-[11px]">
            <span className="text-[#8E96A8]">{isEn ? 'Icon:' : 'Иконка:'}</span>
            {icon && (
              <button
                type="button"
                onClick={() => setIcon('')}
                className="text-[10.5px] text-[#4B9CF5] hover:underline cursor-pointer"
              >
                {isEn ? 'Reset to Auto' : 'Сбросить на Авто'}
              </button>
            )}
          </div>
          <div className="grid grid-cols-9 sm:grid-cols-12 gap-1 max-h-24 overflow-y-auto pr-0.5">
            {SAER_ICON_OPTIONS.map((opt) => {
              const isOn = icon === opt.id;
              return (
                <button
                  key={opt.id || 'auto'}
                  type="button"
                  title={isEn ? opt.en : opt.ru}
                  onClick={() => setIcon(opt.id)}
                  className={`flex h-7 items-center justify-center rounded-md border text-[10px] font-medium cursor-pointer transition-colors ${
                    isOn
                      ? 'border-[#2680EB] bg-[#1473E6]/30 text-white ring-1 ring-[#2680EB]/60'
                      : 'border-white/[0.08] bg-[#161922] text-[#C8CDD8] hover:border-white/[0.2] hover:text-white'
                  }`}
                >
                  {opt.id ? (
                    renderSaerIconById(opt.id, 13)
                  ) : (
                    <span className="text-[9.5px] font-semibold">{isEn ? 'Auto' : 'Авто'}</span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-0.5">
          <span className="text-[11px] text-[#8E96A8]">{isEn ? 'Badge:' : 'Бейдж:'}</span>
          <input
            value={badge}
            maxLength={6}
            onChange={(e) => setBadge(e.target.value)}
            placeholder={isEn ? 'e.g. FX, ★' : 'FX, 3D, ★'}
            className="w-24 rounded-md border border-white/[0.09] bg-[#14171F] px-2 py-1 font-mono text-[11px] text-[#ECEEF2] focus:border-[#2680EB] focus:outline-none"
          />
          <div className="flex flex-wrap items-center gap-1">
            {BADGE_PRESETS.map((bp) => (
              <button
                key={bp}
                type="button"
                onClick={() => setBadge((prev) => (prev === bp ? '' : bp))}
                className={`rounded border px-1.5 py-0.5 font-mono text-[10px] cursor-pointer transition-colors ${
                  badge === bp
                    ? 'border-[#2680EB] bg-[#1473E6]/30 text-white'
                    : 'border-white/[0.08] bg-[#161922] text-[#8E96A8] hover:text-white'
                }`}
              >
                {bp}
              </button>
            ))}
            {badge && (
              <button
                type="button"
                onClick={() => setBadge('')}
                className="rounded border border-white/[0.08] bg-[#161922] px-1.5 py-0.5 text-[10px] text-[#8E96A8] hover:text-rose-300 cursor-pointer"
              >
                ×
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="rounded-lg border border-white/[0.08] bg-[#0D1016]/60">
        <button
          type="button"
          onClick={() => setShowAdvanced((v) => !v)}
          className="flex w-full items-center justify-between px-3.5 py-2.5 text-xs font-medium text-[#C8CDD8] hover:text-white cursor-pointer"
        >
          <span>
            {isEn
              ? 'Advanced: Shortcut, Shift/Alt/Ctrl actions & hint'
              : 'Дополнительно: горячая клавиша, Shift/Alt/Ctrl и подсказка'}
          </span>
          <ChevronDown
            className={`h-4 w-4 text-[#8E96A8] transition-transform duration-150 ${
              showAdvanced ? 'rotate-180' : ''
            }`}
          />
        </button>

        {showAdvanced && (
          <div className="space-y-4 border-t border-white/[0.07] p-3.5">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <label className="flex flex-col gap-1.5 text-xs">
                <span className="font-medium text-[#C8CDD8]">
                  {isEn ? 'Hint on hover' : 'Подсказка при наведении'}
                </span>
                <input
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder={
                    isEn
                      ? 'Short description of what this button does'
                      : 'Краткое описание эффекта или действия'
                  }
                  className="rounded-lg border border-white/[0.09] bg-[#0D1016] px-3 py-2 text-xs text-[#ECEEF2] focus:border-[#2680EB] focus:outline-none"
                />
              </label>

              <div className="flex flex-col gap-1.5 text-xs">
                <span className="font-medium text-[#C8CDD8]">
                  {isEn ? 'Keyboard shortcut' : 'Горячая клавиша'}
                </span>
                <div className="flex gap-2">
                  <input
                    value={hotkey}
                    onChange={(e) => {
                      setHotkey(e.target.value);
                      setHotkeyCode(displayBindToCodeBind(e.target.value));
                    }}
                    placeholder="Ctrl+Alt+1"
                    className="flex-1 rounded-lg border border-white/[0.09] bg-[#0D1016] px-3 py-2 font-mono text-xs text-[#ECEEF2] focus:border-[#2680EB] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setRecordingHotkey((r) => !r)}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium cursor-pointer whitespace-nowrap transition-colors ${
                      recordingHotkey
                        ? 'border-[#2680EB] bg-[#1473E6] text-white'
                        : 'border-white/[0.1] bg-[#1E222B] text-[#ECEEF2] hover:bg-[#262B36]'
                    }`}
                  >
                    <Keyboard className="h-3.5 w-3.5" />
                    <span>
                      {recordingHotkey
                        ? isEn
                          ? 'Press keys...'
                          : 'Нажми клавиши...'
                        : isEn
                          ? 'Record'
                          : 'Записать'}
                    </span>
                  </button>
                </div>
                {conflictButton && (
                  <span className="text-[11px] text-amber-400">
                    {isEn
                      ? `Conflict: already assigned to "${conflictButton.name}"`
                      : `Конфликт: уже занята кнопкой «${conflictButton.name}»`}
                  </span>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] text-[#8E96A8] mr-1">
                {isEn ? 'Presets:' : 'Готовые клавиши:'}
              </span>
              {WINDOWS_QUICK_BINDS.slice(0, 10).map((qb) => (
                <button
                  key={qb}
                  type="button"
                  onClick={() => {
                    setHotkey(qb);
                    setHotkeyCode(displayBindToCodeBind(qb));
                  }}
                  className={`rounded-md border px-2 py-0.5 font-mono text-[11px] cursor-pointer transition-colors ${
                    hotkey === qb
                      ? 'border-[#2680EB] bg-[#1473E6] text-white'
                      : 'border-white/[0.08] bg-[#0D1016] text-[#8E96A8] hover:text-[#ECEEF2]'
                  }`}
                >
                  {qb}
                </button>
              ))}
            </div>

            <div className="rounded-lg border border-white/[0.08] bg-[#14171F] p-3">
              <div className="mb-2.5 flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[#ECEEF2]">
                  {isEn
                    ? 'Extra click actions (hold Shift / Alt / Ctrl)'
                    : 'Доп. действия (если зажать Shift / Alt / Ctrl при клике)'}
                </span>
                <div className="flex gap-1">
                  {(['shift', 'alt', 'ctrl'] as ModifierKeyName[]).map((mod) => {
                    const hasVal =
                      mod === 'shift'
                        ? Boolean(shiftVar.value)
                        : mod === 'alt'
                          ? Boolean(altVar.value)
                          : Boolean(ctrlVar.value);
                    return (
                      <button
                        key={mod}
                        type="button"
                        onClick={() => setActiveModTab(mod)}
                        className={`rounded-md px-2.5 py-1 font-mono text-[11px] cursor-pointer transition-colors ${
                          activeModTab === mod
                            ? 'bg-[#1473E6] text-white'
                            : hasVal
                              ? 'bg-[#222836] text-[#7CB7FF]'
                              : 'bg-[#171B24] text-[#8E96A8]'
                        }`}
                      >
                        {mod === 'shift' ? 'Shift' : mod === 'alt' ? 'Alt' : 'Ctrl'}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                <select
                  value={currentModState.type || ''}
                  onChange={(e) =>
                    updateModState({
                      type: (e.target.value || undefined) as SaerItemType | undefined,
                    })
                  }
                  className="rounded-lg border border-white/[0.08] bg-[#0D1016] px-2.5 py-1.5 text-xs text-[#ECEEF2] focus:border-[#2680EB] focus:outline-none"
                >
                  <option value="">{isEn ? 'Type: Same as button' : 'Тип: как у кнопки'}</option>
                  {TYPE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {isEn ? opt.en : opt.ru}
                    </option>
                  ))}
                </select>
                <input
                  value={currentModState.label || ''}
                  onChange={(e) => updateModState({ label: e.target.value })}
                  placeholder={
                    isEn
                      ? `Label on ${activeModTab.toUpperCase()}`
                      : `Название при ${activeModTab.toUpperCase()}`
                  }
                  className="rounded-lg border border-white/[0.08] bg-[#0D1016] px-3 py-1.5 text-xs text-[#ECEEF2] focus:border-[#2680EB] focus:outline-none"
                />
                <input
                  value={currentModState.value}
                  onChange={(e) => updateModState({ value: e.target.value })}
                  placeholder={
                    isEn
                      ? `Value / code on ${activeModTab.toUpperCase()}`
                      : `Значение при ${activeModTab.toUpperCase()}`
                  }
                  className="rounded-lg border border-white/[0.08] bg-[#0D1016] px-3 py-1.5 font-mono text-xs text-[#ECEEF2] focus:border-[#2680EB] focus:outline-none"
                />
              </div>
            </div>

          </div>
        )}
      </div>

      <div className="flex items-center justify-end gap-2 pt-2">
        {editingButton && (
          <button
            type="button"
            onClick={() => {
              onDeleteButton(editingButton.id);
              onSelectButtonToEdit(null);
              if (onClose) onClose();
            }}
            className="mr-auto inline-flex items-center gap-1.5 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs font-medium text-rose-300 hover:bg-rose-500/20 cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>{isEn ? 'Delete' : 'Удалить'}</span>
          </button>
        )}
        {editingButton && !isModal && (
          <button
            type="button"
            onClick={() => onSelectButtonToEdit(null)}
            className="rounded-lg border border-white/[0.08] bg-[#1E222B] px-3.5 py-2 text-xs font-medium text-[#ECEEF2] hover:bg-[#262B36] cursor-pointer"
          >
            {isEn ? 'Create new instead' : 'Создать новую вместо правки'}
          </button>
        )}
        {isModal && onClose && (
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-white/[0.08] bg-[#1E222B] px-3.5 py-2 text-xs font-medium text-[#ECEEF2] hover:bg-[#262B36] cursor-pointer"
          >
            {isEn ? 'Cancel' : 'Отмена'}
          </button>
        )}
        <button
          type="submit"
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#1473E6] px-4 py-2 text-xs font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.2)] hover:bg-[#2680EB] cursor-pointer transition-colors"
        >
          <Save className="h-3.5 w-3.5" />
          <span>
            {editingButton
              ? isEn
                ? 'Save Changes'
                : 'Сохранить изменения'
              : isEn
                ? 'Add to Panel'
                : 'Добавить на панель'}
          </span>
        </button>
      </div>
    </form>
  );

  if (isModal) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
        <div className="w-full max-w-2xl rounded-xl border border-white/[0.12] bg-[#14171F] p-5 shadow-[0_24px_60px_rgba(0,0,0,0.6),inset_0_1px_0_rgba(255,255,255,0.05)]">
          {formContent}
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <div className="lg:col-span-4 rounded-xl border border-white/[0.08] bg-[#14171F] shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] overflow-hidden flex flex-col max-h-[660px]">
        <div className="flex items-center justify-between gap-2 border-b border-white/[0.07] bg-[#171B24] px-3.5 py-2.5">
          {profiles && onSelectProfile ? (
            <select
              value={profile.id}
              onChange={(e) => onSelectProfile(e.target.value)}
              className="min-w-0 flex-1 rounded-md border border-white/[0.1] bg-[#0D1016] px-2 py-1 text-xs font-semibold text-[#ECEEF2] focus:border-[#2680EB] focus:outline-none"
            >
              {profiles.map((p) => (
                <option key={p.id} value={p.id}>
                  {localizeProfileName(p.id, p.name, lang)} ({p.items.length})
                </option>
              ))}
            </select>
          ) : (
            <span className="font-display text-sm font-semibold text-[#ECEEF2]">
              {isEn ? `Buttons (${profile.items.length})` : `Кнопки (${profile.items.length})`}
            </span>
          )}
          <button
            type="button"
            onClick={() => onSelectButtonToEdit(null)}
            className="rounded-md bg-[#1473E6] px-2.5 py-1 text-xs font-medium text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.2)] hover:bg-[#2680EB] cursor-pointer transition-colors shrink-0"
          >
            {isEn ? '+ New' : '+ Новая'}
          </button>
        </div>
        <div className="flex-1 overflow-y-auto divide-y divide-white/[0.05]">
          {profile.items.map((item) => {
            const active = editingButton?.id === item.id;
            const itemVis = getSaerButtonVisual(
              item.type,
              item.value,
              item.name,
              13,
              item.icon,
              item.accent
            );
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectButtonToEdit(item)}
                className={`flex w-full items-center justify-between gap-2.5 px-3.5 py-2 text-left text-xs transition-colors cursor-pointer ${
                  active ? 'bg-[#1473E6]/20 text-[#ECEEF2]' : 'text-[#C8CDD8] hover:bg-white/[0.03]'
                }`}
              >
                <span
                  className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md ring-1 ring-inset ring-white/[0.08]"
                  style={{ color: itemVis.color, backgroundColor: itemVis.bg }}
                >
                  {itemVis.icon}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className="truncate font-medium">
                      {localizeButtonLabel(item.id, 'base', item.name, lang)}
                    </span>
                    {item.badge && (
                      <span
                        className="rounded px-1 font-mono text-[9px] font-bold uppercase shrink-0"
                        style={{
                          backgroundColor: item.accent ? `${item.accent}33` : 'rgba(255,255,255,0.12)',
                          color: item.accent || '#cbd5e1',
                        }}
                      >
                        {item.badge}
                      </span>
                    )}
                  </div>
                  <div className="mt-0.5 truncate font-mono text-[10.5px] text-[#8E96A8]">
                    {item.type} · {item.value}
                  </div>
                </div>
                {item.hotkey && (
                  <span className="font-mono text-[10px] text-[#4B9CF5] shrink-0">
                    {item.hotkey}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      <div className="lg:col-span-8 rounded-xl border border-white/[0.08] bg-[#14171F] shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] p-6">
        {formContent}
      </div>
    </div>
  );
}
