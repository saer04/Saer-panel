import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  CheckSquare,
  ChevronDown,
  Edit3,
  FolderPlus,
  Keyboard,
  Layers,
  Palette,
  Plus,
  Search,
  Settings,
  Sparkles,
  Terminal,
  Trash2,
  Upload,
  Wrench,
  X,
} from 'lucide-react';
import { AE_EFFECTS_CATALOG } from '../data/aeEffectsCatalog';
import {
  ACCENT_SWATCHES,
  BADGE_PRESETS,
  BOUNCE_EXPR_DEFAULT,
  BOUNCE_EXPR_TASTY,
  BUILTIN_ACTION_CATALOG,
  SAER_ICON_OPTIONS,
  SCRIPTLET_TEMPLATES,
} from '../data/defaultLibraries';
import {
  ModifierKeyName,
  SaerButton,
  SaerColorStyle,
  SaerItemType,
  SaerProfile,
} from '../types/saer';
import {
  getButtonAccentCardStyle,
  getSaerButtonVisual,
  renderSaerIconById,
} from '../utils/saerIcons';
import {
  displayBindToCodeBind,
  eventToWindowsBind,
  WINDOWS_QUICK_BINDS,
} from '../utils/winBinds';
import { localizeButtonLabel, localizeProfileName, SaerLang } from '../utils/i18n';

interface CepPanelDockProps {
  profiles: SaerProfile[];
  activeProfile: SaerProfile;
  onSelectProfile: (profileId: string) => void;
  onCreateProfile: (name: string) => void;
  onUpdateProfile: (profile: SaerProfile) => void;
  onMergeProfileItems: (sourceProfileId: string) => void;
  onCopyButtonToProfile: (button: SaerButton, targetProfileId: string) => void;
  onTransferButtons: (
    buttonIds: string[],
    fromProfileId: string,
    toProfileId: string,
    mode: 'copy' | 'move',
    newLibraryName?: string
  ) => void;
  onRunButton: (button: SaerButton, modifier: ModifierKeyName | 'base') => void;
  onSaveButton: (button: SaerButton, targetProfileId?: string) => void;
  onDeleteButton: (buttonId: string) => void;
  onReorderButtons: (fromIndex: number, toIndex: number) => void;
  onExportSaer: (profile: SaerProfile) => void;
  onImportSaerClick: () => void;
  onExportAhk: () => void;
  statusMessage: string;
  statusOk: boolean;
  lang: SaerLang;
  onChangeLang: (lang: SaerLang) => void;
}

type DockView = 'panel' | 'editor' | 'libs';

const SECTION_DEFS: { id: string; ru: string; en: string; types: SaerItemType[] }[] = [
  { id: 'effect', ru: 'Эффекты', en: 'Effects', types: ['effect'] },
  { id: 'act', ru: 'Действия', en: 'Actions', types: ['act', 'script'] },
  { id: 'expr', ru: 'Выражения', en: 'Expressions', types: ['expr'] },
  { id: 'textAnim', ru: 'Текст', en: 'Text', types: ['textAnim'] },
  { id: 'preset', ru: 'Пресеты', en: 'Presets', types: ['preset'] },
  { id: 'precomp', ru: 'Прекомпозы', en: 'Precomps', types: ['precomp'] },
  { id: 'model3d', ru: '3D', en: '3D', types: ['model3d'] },
  { id: 'solid', ru: 'Фоны', en: 'Solids', types: ['solid'] },
];

function getSectionIdForType(t: SaerItemType): string {
  return t === 'script' ? 'act' : t;
}

export function CepPanelDock({
  profiles,
  activeProfile,
  onSelectProfile,
  onCreateProfile,
  onUpdateProfile,
  onMergeProfileItems,
  onCopyButtonToProfile,
  onTransferButtons,
  onRunButton,
  onSaveButton,
  onDeleteButton,
  onReorderButtons,
  onExportSaer,
  onImportSaerClick,
  onExportAhk,
  statusMessage,
  statusOk,
  lang,
  onChangeLang,
}: CepPanelDockProps) {
  const isEn = lang === 'en';
  const [dockView, setDockView] = useState<DockView>('panel');
  const [cleanMode, setCleanMode] = useState(false);
  const [iconOnly, setIconOnly] = useState(false);
  const [groupSections, setGroupSections] = useState(false);
  const [showLibsTab, setShowLibsTab] = useState(true);
  const [activeSection, setActiveSection] = useState<string>('all');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [btnScale, setBtnScale] = useState(100);
  const [sizePopoverOpen, setSizePopoverOpen] = useState(false);
  const [pickingFromLibId, setPickingFromLibId] = useState<string | null>(null);
  const [dragState, setDragState] = useState<{ fromIdx: number; overIdx: number | null } | null>(
    null
  );
  const dragRef = useRef<{
    idx: number;
    startX: number;
    startY: number;
    active: boolean;
    overIdx: number | null;
  } | null>(null);
  const skipNextClickRef = useRef(false);
  const [search, setSearch] = useState('');
  const [panelWidth, setPanelWidth] = useState<'compact' | 'standard'>('standard');
  const [lockedMod, setLockedMod] = useState<ModifierKeyName | null>(null);
  const [heldMods, setHeldMods] = useState<{ shift: boolean; alt: boolean; ctrl: boolean }>({
    shift: false,
    alt: false,
    ctrl: false,
  });
  const [contextMenu, setContextMenu] = useState<{
    x: number;
    y: number;
    button: SaerButton | null;
    index?: number;
  } | null>(null);
  const [creatingProfile, setCreatingProfile] = useState(false);
  const [newProfileName, setNewProfileName] = useState('');
  const [selectMode, setSelectMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [selDestId, setSelDestId] = useState('');
  const [selNewLib, setSelNewLib] = useState(false);
  const [selNewLibName, setSelNewLibName] = useState('');
  const [dockPickIds, setDockPickIds] = useState<string[]>([]);
  const [dockPickDestId, setDockPickDestId] = useState('');

  // Embedded Editor state (inside AE Saer Panel)
  const [editingId, setEditingId] = useState<string | null>(null);
  const [edTargetProfId, setEdTargetProfId] = useState(activeProfile.id);
  const [edType, setEdType] = useState<SaerItemType>('effect');
  const [edName, setEdName] = useState('');
  const [edVal, setEdVal] = useState('');
  const [edHotkey, setEdHotkey] = useState('');
  const [edHotkeyCode, setEdHotkeyCode] = useState('');
  const [edShift, setEdShift] = useState('');
  const [edAlt, setEdAlt] = useState('');
  const [edCtrl, setEdCtrl] = useState('');
  const [edIcon, setEdIcon] = useState('');
  const [edAccent, setEdAccent] = useState('');
  const [edColorStyle, setEdColorStyle] = useState<SaerColorStyle>('tint');
  const [edBadge, setEdBadge] = useState('');
  const [edShowIcons, setEdShowIcons] = useState(false);
  const [edShowAdv, setEdShowAdv] = useState(false);
  const [edFxSearch, setEdFxSearch] = useState('');
  const [recordingFor, setRecordingFor] = useState<'button' | string | null>(null);

  const panelRef = useRef<HTMLDivElement>(null);

  const filteredAeEffects = useMemo(() => {
    const q = edFxSearch.trim().toLowerCase();
    if (!q) return AE_EFFECTS_CATALOG.slice(0, 12);
    return AE_EFFECTS_CATALOG.filter(
      (fx) =>
        fx.displayName.toLowerCase().includes(q) ||
        fx.matchName.toLowerCase().includes(q) ||
        fx.category.toLowerCase().includes(q)
    ).slice(0, 20);
  }, [edFxSearch]);

  const activeModifier: ModifierKeyName | 'base' = useMemo(() => {
    if (lockedMod) return lockedMod;
    if (heldMods.shift) return 'shift';
    if (heldMods.alt) return 'alt';
    if (heldMods.ctrl) return 'ctrl';
    return 'base';
  }, [lockedMod, heldMods]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      setHeldMods({
        shift: e.shiftKey,
        alt: e.altKey,
        ctrl: e.ctrlKey || e.metaKey,
      });

      if (recordingFor) {
        const parsed = eventToWindowsBind(e);
        if (parsed) {
          e.preventDefault();
          e.stopPropagation();
          if (recordingFor === 'button') {
            setEdHotkey(parsed.display);
            setEdHotkeyCode(parsed.codeBind);
          } else {
            const target = profiles.find((p) => p.id === recordingFor);
            if (target) {
              onUpdateProfile({
                ...target,
                switchBind: parsed.display,
                switchBindCode: parsed.codeBind,
              });
            }
          }
          setRecordingFor(null);
        }
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      setHeldMods({
        shift: e.shiftKey,
        alt: e.altKey,
        ctrl: e.ctrlKey || e.metaKey,
      });
    };
    const onMouseMods = (e: MouseEvent) => {
      setHeldMods((prev) =>
        prev.shift === e.shiftKey &&
        prev.alt === e.altKey &&
        prev.ctrl === (e.ctrlKey || e.metaKey)
          ? prev
          : { shift: e.shiftKey, alt: e.altKey, ctrl: e.ctrlKey || e.metaKey }
      );
    };
    const closeMenu = () => setContextMenu(null);
    window.addEventListener('keydown', onKeyDown, true);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('mousemove', onMouseMods);
    window.addEventListener('click', closeMenu);
    return () => {
      window.removeEventListener('keydown', onKeyDown, true);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('mousemove', onMouseMods);
      window.removeEventListener('click', closeMenu);
    };
  }, [recordingFor, profiles, onUpdateProfile]);

  const availableSections = useMemo(() => {
    const present = new Set(activeProfile.items.map((it) => getSectionIdForType(it.type)));
    return SECTION_DEFS.filter((s) => present.has(s.id));
  }, [activeProfile.items]);

  useEffect(() => {
    setSelectedIds([]);
  }, [activeProfile.id]);

  useEffect(() => {
    const firstOther = profiles.find((p) => p.id !== activeProfile.id);
    if (!selDestId || selDestId === activeProfile.id || !profiles.some((p) => p.id === selDestId)) {
      setSelDestId(firstOther ? firstOther.id : '');
    }
  }, [profiles, activeProfile.id, selDestId]);

  const filteredItems = useMemo(() => {
    const q = cleanMode ? '' : search.trim().toLowerCase();
    return activeProfile.items.filter((item) => {
      if (groupSections && activeSection !== 'all' && getSectionIdForType(item.type) !== activeSection) {
        return false;
      }
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        (item.hotkey && item.hotkey.toLowerCase().includes(q)) ||
        (item.description && item.description.toLowerCase().includes(q))
      );
    });
  }, [activeProfile.items, cleanMode, search, groupSections, activeSection]);

  const handlePanelContextMenu = (
    e: React.MouseEvent,
    btn: SaerButton | null = null,
    index?: number
  ) => {
    e.preventDefault();
    e.stopPropagation();
    const rect = panelRef.current?.getBoundingClientRect();
    const x = rect ? Math.min(e.clientX - rect.left, Math.max(8, rect.width - 230)) : 16;
    const y = rect ? Math.min(e.clientY - rect.top, Math.max(8, rect.height - 260)) : 48;
    setContextMenu({ x: Math.max(8, x), y: Math.max(8, y), button: btn, index });
  };

  const openEmbeddedEditor = (btn: SaerButton | null, targetProfIdOverride?: string) => {
    setEdTargetProfId(targetProfIdOverride || activeProfile.id);
    if (btn) {
      setEditingId(btn.id);
      setEdType(btn.type);
      setEdName(btn.name);
      setEdVal(btn.value);
      setEdHotkey(btn.hotkey || '');
      setEdHotkeyCode(btn.hotkeyCode || '');
      setEdShift(btn.modifiers?.shift?.value || '');
      setEdAlt(btn.modifiers?.alt?.value || '');
      setEdCtrl(btn.modifiers?.ctrl?.value || '');
      setEdIcon(btn.icon || '');
      setEdAccent(btn.accent || '');
      setEdColorStyle(btn.colorStyle || 'tint');
      setEdBadge(btn.badge || '');
      setEdShowIcons(false);
      setEdShowAdv(
        Boolean(btn.hotkey || btn.modifiers?.shift || btn.modifiers?.alt || btn.modifiers?.ctrl)
      );
    } else {
      setEditingId(null);
      setEdType('effect');
      setEdName('');
      setEdVal('');
      setEdHotkey('');
      setEdHotkeyCode('');
      setEdShift('');
      setEdAlt('');
      setEdCtrl('');
      setEdIcon('');
      setEdAccent('');
      setEdColorStyle('tint');
      setEdBadge('');
      setEdShowIcons(false);
      setEdShowAdv(false);
    }
    setEdFxSearch('');
    setDockView('editor');
  };

  const submitEmbeddedEditor = (e: React.FormEvent) => {
    e.preventDefault();
    if (!edName.trim() || !edVal.trim()) return;
    const mods: SaerButton['modifiers'] = {};
    if (edShift.trim()) mods.shift = { label: `${edName.trim()} (Shift)`, value: edShift.trim() };
    if (edAlt.trim()) mods.alt = { label: `${edName.trim()} (Alt)`, value: edAlt.trim() };
    if (edCtrl.trim()) mods.ctrl = { label: `${edName.trim()} (Ctrl)`, value: edCtrl.trim() };
    const cleanBadge = edBadge.trim().slice(0, 6);

    onSaveButton(
      {
        id: editingId || `btn_${Date.now()}`,
        name: edName.trim(),
        type: edType,
        value: edVal.trim(),
        icon: edIcon || undefined,
        accent: edAccent || undefined,
        colorStyle: edAccent && edColorStyle !== 'tint' ? edColorStyle : undefined,
        badge: cleanBadge || undefined,
        hotkey: edHotkey.trim() || undefined,
        hotkeyCode: edHotkeyCode || displayBindToCodeBind(edHotkey.trim()) || undefined,
        modifiers: Object.keys(mods).length > 0 ? mods : undefined,
      },
      edTargetProfId
    );
    setDockView('panel');
  };

  const toggleModLock = (mod: ModifierKeyName) => {
    setLockedMod((prev) => (prev === mod ? null : mod));
  };

  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      const d = dragRef.current;
      if (!d) return;
      if (!d.active) {
        if (Math.hypot(e.clientX - d.startX, e.clientY - d.startY) > 9) {
          d.active = true;
          setDragState({ fromIdx: d.idx, overIdx: d.idx });
        } else {
          return;
        }
      }
      const el = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-btn-idx]') as
        | HTMLElement
        | null;
      const over = el ? Number(el.dataset.btnIdx) : d.overIdx;
      if (typeof over === 'number' && !Number.isNaN(over) && over !== d.overIdx) {
        d.overIdx = over;
        setDragState({ fromIdx: d.idx, overIdx: over });
      }
    };
    const onUp = () => {
      const d = dragRef.current;
      if (!d) return;
      if (d.active) {
        skipNextClickRef.current = true;
        setTimeout(() => {
          skipNextClickRef.current = false;
        }, 60);
        if (typeof d.overIdx === 'number' && d.overIdx !== d.idx) {
          onReorderButtons(d.idx, d.overIdx);
        }
      }
      dragRef.current = null;
      setDragState(null);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
  }, [onReorderButtons]);

  const scaleFactor = btnScale / 100;
  const gridMinW = iconOnly ? Math.round(36 * scaleFactor) : Math.round(100 * scaleFactor);
  const scaledBtnW = gridMinW;
  const scaledBtnH = Math.round(30 * scaleFactor);
  const dynamicFontPx = Math.max(9, Math.round(11 * (0.35 + 0.65 * scaleFactor)));
  const dynamicIcoPx = Math.max(12, Math.round((iconOnly ? 20 : 16) * scaleFactor));
  const dynamicGlyphPx = Math.max(10, Math.round(dynamicIcoPx * 0.72));
  const scaledPadX = iconOnly ? Math.max(3, Math.round(5 * scaleFactor)) : Math.max(4, Math.round(7 * scaleFactor));
  const scaledGap = Math.max(3, Math.round(5 * scaleFactor));

  const renderButtonCard = (item: SaerButton) => {
    const originalIdx = activeProfile.items.findIndex((x) => x.id === item.id);
    const activeVar =
      activeModifier === 'shift'
        ? item.modifiers?.shift
        : activeModifier === 'alt'
          ? item.modifiers?.alt
          : activeModifier === 'ctrl'
            ? item.modifiers?.ctrl
            : undefined;

    const displayType = activeVar?.type || item.type;
    const rawDispName = activeVar?.label || item.name;
    const displayName = localizeButtonLabel(
      item.id,
      activeVar ? (activeModifier as 'shift' | 'alt' | 'ctrl') : 'base',
      rawDispName,
      lang
    );
    const visual = getSaerButtonVisual(
      displayType,
      activeVar?.value || item.value,
      displayName,
      dynamicGlyphPx,
      item.icon,
      item.accent
    );
    const isSelected = selectMode && selectedIds.includes(item.id);
    const cardColorStyle =
      !isSelected && !activeVar ? getButtonAccentCardStyle(item.accent, item.colorStyle) : {};
    const isDragged = dragState?.fromIdx === originalIdx;
    const isDropTarget =
      dragState !== null &&
      dragState.overIdx === originalIdx &&
      dragState.fromIdx !== originalIdx;

    const hasMods = Boolean(
      item.modifiers && (item.modifiers.shift || item.modifiers.alt || item.modifiers.ctrl)
    );

    return (
      <button
        key={item.id}
        type="button"
        data-btn-idx={originalIdx}
        onMouseDown={(e) => {
          if (selectMode || e.button !== 0 || search.trim()) return;
          dragRef.current = {
            idx: originalIdx,
            startX: e.clientX,
            startY: e.clientY,
            active: false,
            overIdx: originalIdx,
          };
        }}
        onClick={(e) => {
          if (skipNextClickRef.current) {
            e.preventDefault();
            return;
          }
          if (selectMode) {
            setSelectedIds((prev) =>
              prev.includes(item.id) ? prev.filter((x) => x !== item.id) : [...prev, item.id]
            );
            return;
          }
          const mod: ModifierKeyName | 'base' = e.shiftKey
            ? 'shift'
            : e.altKey
              ? 'alt'
              : e.ctrlKey || e.metaKey
                ? 'ctrl'
                : activeModifier;
          onRunButton(item, mod);
        }}
        onContextMenu={(e) => handlePanelContextMenu(e, item, originalIdx)}
        title={`${displayName}${item.hotkey ? ` [${item.hotkey}]` : ''}`}
        style={{
          minHeight: `${scaledBtnH}px`,
          padding: `3px ${scaledPadX}px`,
          gap: iconOnly ? '0px' : `${scaledGap}px`,
          ...cardColorStyle,
        }}
        className={`relative group flex items-center ${iconOnly ? 'justify-center' : ''} rounded-md border text-left transition-all duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] cursor-pointer active:translate-y-0 active:scale-[0.985] min-w-0 ${
          isDragged ? 'opacity-45 scale-95' : ''
        } ${isDropTarget ? 'ring-2 ring-[#2680EB] border-[#2680EB]' : ''} ${
          isSelected
            ? 'border-[#2680EB] bg-[#1473E6]/30 text-white ring-1 ring-[#2680EB]'
            : activeVar
              ? 'border-[#2680EB] bg-[#1473E6]/22 text-[#F3F5F8] shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_0_0_1px_rgba(38,128,235,0.25)]'
              : 'border-white/[0.09] bg-[#26282F] text-[#E6E9EF] shadow-[inset_0_1px_0_rgba(255,255,255,0.06),0_1px_2px_rgba(0,0,0,0.28)] hover:-translate-y-[0.5px] hover:border-white/[0.18] hover:bg-[#2F323B]'
        }`}
      >
        {isSelected && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -top-1 -right-1 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-[#1473E6] text-white shadow"
          >
            <Check className="h-2.5 w-2.5" strokeWidth={3} />
          </span>
        )}
        {hasMods && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-[3px] right-[4px] h-[2px] w-[6px] rounded-full bg-[#4B9CF5]/55"
          />
        )}
        {item.accent && (
          <span
            aria-hidden="true"
            className={`shrink-0 rounded-full ${
              iconOnly ? 'absolute top-1 left-1 h-1.5 w-1.5' : 'h-3.5 w-1'
            }`}
            style={{ backgroundColor: item.accent }}
          />
        )}
        <span
          className="flex shrink-0 items-center justify-center rounded-[5px] ring-1 ring-inset ring-white/[0.1] transition-transform duration-150 group-hover:scale-105"
          style={{
            color: visual.color,
            backgroundColor: visual.bg,
            width: `${dynamicIcoPx}px`,
            height: `${dynamicIcoPx}px`,
          }}
          aria-hidden="true"
        >
          {visual.icon}
        </span>
        {!iconOnly && (
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1 min-w-0">
              <div
                className="truncate font-medium leading-tight flex-1 min-w-0"
                style={{ fontSize: `${dynamicFontPx}px` }}
              >
                {displayName}
              </div>
              {item.badge && (
                <span
                  className="shrink-0 rounded px-1 font-mono text-[8.5px] font-bold uppercase leading-tight"
                  style={{
                    backgroundColor: item.accent ? `${item.accent}33` : 'rgba(255,255,255,0.12)',
                    color: item.accent || '#e2e8f0',
                  }}
                >
                  {item.badge}
                </span>
              )}
            </div>
            {!cleanMode && item.hotkey && (
              <div className="mt-0.5 truncate font-mono text-[10px] text-[#8E96A8]">
                {item.hotkey}
              </div>
            )}
          </div>
        )}
      </button>
    );
  };

  return (
    <div
      ref={panelRef}
      onContextMenu={(e) => handlePanelContextMenu(e, null)}
      className={`relative flex flex-col rounded-xl border border-white/[0.11] bg-[#1A1B1E] shadow-[0_20px_50px_rgba(0,0,0,0.48),inset_0_1px_0_rgba(255,255,255,0.05)] transition-[width] duration-200 ${
        panelWidth === 'compact' ? 'w-full lg:w-[320px]' : 'w-full lg:w-[410px]'
      } shrink-0 h-[690px]`}
    >
      {/* Panel Header: Always clear library switcher, tabs, + Button, and View settings */}
      <div
        className={`flex flex-wrap items-center gap-1.5 px-2.5 ${
          cleanMode && dockView === 'panel'
            ? 'justify-between pt-2 pb-1'
            : 'justify-between border-b border-white/[0.08] bg-[#202228] py-2 rounded-t-xl shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]'
        }`}
      >
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            const r = e.currentTarget.getBoundingClientRect();
            const pRect = panelRef.current?.getBoundingClientRect();
            setContextMenu({
              x: pRect ? r.left - pRect.left : 12,
              y: pRect ? r.bottom - pRect.top + 6 : 44,
              button: null,
            });
          }}
          title={
            isEn
              ? 'Switch or create a library'
              : 'Выбрать или создать библиотеку'
          }
          className="flex min-w-[76px] max-w-[130px] flex-1 items-center justify-between gap-1 rounded-md border border-white/[0.09] bg-[#272A31] px-2 py-1 text-left shadow-[inset_0_1px_0_rgba(255,255,255,0.05)] transition-colors hover:bg-[#31353E] cursor-pointer"
        >
          <span className="flex items-center gap-1.5 min-w-0">
            {activeProfile.color && (
              <span
                className="h-2 w-2 shrink-0 rounded-full"
                style={{ backgroundColor: activeProfile.color }}
              />
            )}
            <span className="truncate font-display text-[11px] font-semibold text-[#ECEEF2]">
              {localizeProfileName(activeProfile.id, activeProfile.name, lang)}
            </span>
          </span>
          <ChevronDown className="h-3 w-3 shrink-0 text-[#8E96A8]" aria-hidden="true" />
        </button>

        {(!cleanMode || dockView !== 'panel') && (
          <div className="flex items-center rounded-md border border-white/[0.09] bg-[#111319] p-0.5 shrink-0">
            {(
              [
                ['panel', isEn ? 'Buttons' : 'Кнопки'],
                ...(showLibsTab ? [['libs', isEn ? 'Libraries' : 'Библиотеки']] : []),
              ] as [DockView, string][]
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setDockView(id)}
                className={`rounded-[5px] px-2 py-1 text-[11px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  dockView === id
                    ? 'bg-[#1473E6] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.2)]'
                    : 'text-[#8E96A8] hover:text-[#ECEEF2]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        )}

        <button
          type="button"
          onClick={() => openEmbeddedEditor(null)}
          title={isEn ? 'Create a new button' : 'Создать новую кнопку'}
          className={`inline-flex items-center justify-center rounded-md cursor-pointer shrink-0 transition-all duration-150 ${
            cleanMode && dockView === 'panel'
              ? 'border border-white/[0.1] bg-[#24262C] px-2 py-1 gap-1 text-[11px] font-medium text-[#D8DEE9] shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] hover:border-[#2680EB] hover:bg-[#1473E6] hover:text-white'
              : 'gap-1 bg-[#1473E6] px-2.5 py-1 text-[11px] font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.2)] hover:bg-[#2680EB]'
          }`}
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{isEn ? 'Button' : 'Кнопка'}</span>
        </button>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setSizePopoverOpen(false);
            setSettingsOpen((o) => !o);
          }}
          title={isEn ? 'View & panel settings' : 'Настройки вида и размера'}
          className={`rounded-md border p-1 cursor-pointer shrink-0 transition-all duration-150 ${
            settingsOpen
              ? 'border-[#2680EB] bg-[#1473E6] text-white'
              : 'border-white/[0.1] bg-[#24262C] text-[#D8DEE9] shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] hover:bg-[#31353E]'
          }`}
        >
          <Settings className="h-3.5 w-3.5" aria-hidden="true" />
        </button>

        {(!cleanMode || dockView !== 'panel') && (
          <button
            type="button"
            onClick={() => setPanelWidth((w) => (w === 'standard' ? 'compact' : 'standard'))}
            title={isEn ? 'Panel width (320px / 410px)' : 'Ширина панели AE (320px / 410px)'}
            className="hidden sm:inline-flex rounded-md border border-white/[0.09] bg-[#272A31] px-2 py-1 font-mono text-[10px] text-[#8E96A8] shadow-[inset_0_1px_0_rgba(255,255,255,0.05)] hover:text-[#ECEEF2] cursor-pointer shrink-0"
          >
            {panelWidth === 'compact' ? '320' : '410'}
          </button>
        )}
      </div>

      {sizePopoverOpen && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="border-b border-white/[0.09] bg-[#16181E] px-3 py-2.5 space-y-2"
        >
          <div className="flex items-center justify-between text-[11px]">
            <span className="text-[#8E96A8]">
              {isEn ? 'Button size' : 'Размер кнопок (в минус / в плюс)'}
            </span>
            <div className="flex items-center gap-1.5">
              <span className="font-mono font-semibold text-[#ECEEF2] tabular-nums">
                {btnScale}%
              </span>
              <button
                type="button"
                onClick={() => setBtnScale(100)}
                className="rounded-md border border-white/[0.1] bg-[#242730] px-1.5 py-0.5 font-mono text-[10px] text-[#4B9CF5] hover:bg-[#2F333E] cursor-pointer"
              >
                100%
              </button>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setBtnScale((s) => Math.max(60, s - 10))}
              title={isEn ? 'Smaller' : 'Уменьшить'}
              className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-white/[0.1] bg-[#242730] text-xs font-bold text-[#ECEEF2] hover:bg-[#2F333E] cursor-pointer"
            >
              −
            </button>
            <input
              type="range"
              min={60}
              max={200}
              step={5}
              value={btnScale}
              onChange={(e) => setBtnScale(Number(e.target.value))}
              className="studio-slider w-full cursor-pointer"
            />
            <button
              type="button"
              onClick={() => setBtnScale((s) => Math.min(200, s + 10))}
              title={isEn ? 'Larger' : 'Увеличить'}
              className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-white/[0.1] bg-[#242730] text-xs font-bold text-[#ECEEF2] hover:bg-[#2F333E] cursor-pointer"
            >
              +
            </button>
          </div>
        </div>
      )}

      {settingsOpen && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="border-b border-white/[0.09] bg-[#16181E] px-3 py-2.5 space-y-2.5"
        >
          <div className="flex items-center justify-between text-[11px]">
            <span className="font-semibold text-[#ECEEF2]">
              {isEn ? 'Panel View Settings' : 'Настройки вида панели'}
            </span>
            <button
              type="button"
              onClick={() => setSettingsOpen(false)}
              className="rounded bg-[#1473E6] px-2 py-0.5 text-[10.5px] font-semibold text-white hover:bg-[#2680eb] cursor-pointer"
            >
              {isEn ? 'Done' : 'Готово'}
            </button>
          </div>

          <div className="space-y-1.5 border-t border-white/[0.07] pt-2">
            <div className="flex items-center justify-between text-[10.5px] text-[#8E96A8]">
              <span>{isEn ? 'Button size' : 'Размер кнопок'}</span>
              <div className="flex items-center gap-1.5">
                <span className="font-mono text-[#ECEEF2] tabular-nums">{btnScale}%</span>
                {btnScale !== 100 && (
                  <button
                    type="button"
                    onClick={() => setBtnScale(100)}
                    className="text-[10px] text-[#4B9CF5] hover:underline cursor-pointer"
                  >
                    100%
                  </button>
                )}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setBtnScale((s) => Math.max(60, s - 10))}
                className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md border border-white/[0.1] bg-[#242730] text-[11px] text-[#ECEEF2] hover:bg-[#2F333E] cursor-pointer"
              >
                −
              </button>
              <input
                type="range"
                min={60}
                max={200}
                step={5}
                value={btnScale}
                onChange={(e) => setBtnScale(Number(e.target.value))}
                className="studio-slider w-full cursor-pointer"
              />
              <button
                type="button"
                onClick={() => setBtnScale((s) => Math.min(200, s + 10))}
                className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md border border-white/[0.1] bg-[#242730] text-[11px] text-[#ECEEF2] hover:bg-[#2F333E] cursor-pointer"
              >
                +
              </button>
            </div>
          </div>

          <div className="space-y-1.5 border-t border-white/[0.07] pt-2 text-[11px] text-[#cccccc]">
            <label className="flex items-center justify-between gap-2 cursor-pointer">
              <span>{isEn ? 'Group buttons by category' : 'Разбить кнопки по разделам'}</span>
              <input
                type="checkbox"
                checked={groupSections}
                onChange={(e) => {
                  setGroupSections(e.target.checked);
                  setActiveSection('all');
                }}
                className="h-3.5 w-3.5 accent-[#1473e6] cursor-pointer"
              />
            </label>
            <label className="flex items-center justify-between gap-2 cursor-pointer">
              <span>{isEn ? 'Icons only (hide text)' : 'Только иконки (без текста)'}</span>
              <input
                type="checkbox"
                checked={iconOnly}
                onChange={(e) => setIconOnly(e.target.checked)}
                className="h-3.5 w-3.5 accent-[#1473e6] cursor-pointer"
              />
            </label>
            <label className="flex items-center justify-between gap-2 cursor-pointer">
              <span>{isEn ? 'Compact mode (hide search & tabs)' : 'Компактный вид (скрыть поиск и вкладки)'}</span>
              <input
                type="checkbox"
                checked={cleanMode}
                onChange={(e) => {
                  setCleanMode(e.target.checked);
                  if (e.target.checked) setDockView('panel');
                }}
                className="h-3.5 w-3.5 accent-[#1473e6] cursor-pointer"
              />
            </label>
          </div>

          <div className="flex items-center justify-between gap-2 border-t border-white/[0.07] pt-2 text-[11px]">
            <span className="text-[#8e8e8e]">{isEn ? 'Language' : 'Язык интерфейса'}</span>
            <div className="flex gap-1">
              {(['ru', 'en'] as SaerLang[]).map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => onChangeLang(code)}
                  className={`rounded border px-2 py-0.5 font-mono text-[10.5px] font-semibold uppercase cursor-pointer ${
                    lang === code
                      ? 'border-[#2680eb] bg-[#1473e6] text-white'
                      : 'border-white/[0.09] bg-[#2a2a2a] text-[#cccccc] hover:bg-[#333333]'
                  }`}
                >
                  {code}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* DOCK VIEW 1: PANEL */}
      {dockView === 'panel' && (
        <>
          {!cleanMode && (
            <div className="flex flex-col gap-2 px-3 pt-2.5 pb-1.5">
              <div className="flex items-center gap-1.5">
                <div className="relative flex-1 min-w-0">
                  <Search
                    className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[#6F7789]"
                    aria-hidden="true"
                  />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder={isEn ? 'Search buttons & binds...' : 'Поиск кнопок и биндов...'}
                    className="w-full rounded-md border border-white/[0.09] bg-[#0D1016] py-1.5 pr-3 pl-8 text-xs text-[#ECEEF2] placeholder-[#6F7789] focus:border-[#2680EB] focus:outline-none"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSelectMode((v) => !v);
                    setSelectedIds([]);
                    setSelNewLib(false);
                  }}
                  title={
                    isEn
                      ? 'Select multiple buttons to copy or move to another library'
                      : 'Выбрать несколько кнопок и кинуть в другую библиотеку'
                  }
                  className={`inline-flex items-center gap-1 rounded-md border px-2 py-1.5 text-[11px] font-medium cursor-pointer shrink-0 transition-colors ${
                    selectMode
                      ? 'border-[#2680EB] bg-[#1473E6] text-white'
                      : 'border-white/[0.09] bg-[#242730] text-[#D8DEE9] hover:border-[#2680EB]/60 hover:text-white'
                  }`}
                >
                  <CheckSquare className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{isEn ? 'Pick' : 'Выбрать'}</span>
                </button>
              </div>

              {selectMode ? (
                <div className="rounded-lg border border-[#2680EB]/45 bg-[#121824] p-2 space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="font-semibold text-[#93C5FD]">
                      {isEn ? `Selected: ${selectedIds.length}` : `Выбрано: ${selectedIds.length}`}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setSelectedIds(filteredItems.map((x) => x.id))}
                        className="rounded border border-white/[0.1] bg-[#1E222B] px-1.5 py-0.5 text-[10px] text-[#ECEEF2] hover:border-[#2680EB] cursor-pointer"
                      >
                        {isEn ? 'All' : 'Все'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setSelectedIds([])}
                        className="rounded border border-white/[0.1] bg-[#1E222B] px-1.5 py-0.5 text-[10px] text-[#8E96A8] hover:text-[#ECEEF2] cursor-pointer"
                      >
                        {isEn ? 'None' : 'Снять'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectMode(false);
                          setSelectedIds([]);
                          setSelNewLib(false);
                        }}
                        className="rounded p-0.5 text-[#8E96A8] hover:text-white cursor-pointer"
                      >
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-1">
                    {selNewLib ? (
                      <input
                        value={selNewLibName}
                        onChange={(e) => setSelNewLibName(e.target.value)}
                        placeholder={isEn ? 'New library name...' : 'Имя новой библиотеки...'}
                        className="min-w-[100px] flex-1 rounded border border-[#2680EB]/60 bg-[#0D1016] px-2 py-1 text-[11px] text-[#ECEEF2] focus:outline-none"
                      />
                    ) : (
                      <select
                        value={selDestId}
                        onChange={(e) => setSelDestId(e.target.value)}
                        className="min-w-[90px] flex-1 rounded border border-white/[0.1] bg-[#0D1016] px-2 py-1 text-[11px] text-[#ECEEF2] focus:border-[#2680EB] focus:outline-none"
                      >
                        {profiles.filter((p) => p.id !== activeProfile.id).length === 0 ? (
                          <option value="">
                            {isEn ? 'Create new library →' : 'Нажми + Новая →'}
                          </option>
                        ) : (
                          profiles
                            .filter((p) => p.id !== activeProfile.id)
                            .map((p) => (
                              <option key={p.id} value={p.id}>
                                {isEn ? 'To: ' : 'В: '}
                                {localizeProfileName(p.id, p.name, lang)}
                              </option>
                            ))
                        )}
                      </select>
                    )}
                    <button
                      type="button"
                      onClick={() => setSelNewLib((v) => !v)}
                      title={isEn ? 'Transfer into a new library' : 'Кинуть в новую библиотеку'}
                      className={`rounded border px-1.5 py-1 text-[10.5px] cursor-pointer ${
                        selNewLib
                          ? 'border-[#2680EB] bg-[#1473E6]/30 text-white'
                          : 'border-white/[0.1] bg-[#1E222B] text-[#8E96A8] hover:text-white'
                      }`}
                    >
                      {selNewLib ? (isEn ? 'List' : 'Список') : '+ Новая'}
                    </button>
                  </div>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      disabled={
                        selectedIds.length === 0 ||
                        (selNewLib ? !selNewLibName.trim() : !selDestId)
                      }
                      onClick={() => {
                        onTransferButtons(
                          selectedIds,
                          activeProfile.id,
                          selDestId,
                          'copy',
                          selNewLib ? selNewLibName.trim() : undefined
                        );
                        setSelectedIds([]);
                        setSelNewLibName('');
                        setSelNewLib(false);
                        setSelectMode(false);
                      }}
                      className="flex-1 rounded bg-[#1473E6] px-2 py-1 text-[11px] font-medium text-white hover:bg-[#2680EB] disabled:opacity-40 cursor-pointer"
                    >
                      {isEn ? 'Copy →' : 'Копировать →'}
                    </button>
                    <button
                      type="button"
                      disabled={
                        selectedIds.length === 0 ||
                        (selNewLib ? !selNewLibName.trim() : !selDestId)
                      }
                      onClick={() => {
                        onTransferButtons(
                          selectedIds,
                          activeProfile.id,
                          selDestId,
                          'move',
                          selNewLib ? selNewLibName.trim() : undefined
                        );
                        setSelectedIds([]);
                        setSelNewLibName('');
                        setSelNewLib(false);
                        setSelectMode(false);
                      }}
                      className="flex-1 rounded border border-white/[0.14] bg-[#242730] px-2 py-1 text-[11px] font-medium text-[#ECEEF2] hover:border-[#2680EB] disabled:opacity-40 cursor-pointer"
                    >
                      {isEn ? 'Move →' : 'Перенести →'}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-between gap-2 text-[11px] text-[#8E96A8]">
                  <span className="truncate">
                    {activeModifier === 'base'
                      ? isEn
                        ? `Client bind: ${activeProfile.switchBind || 'none'}`
                        : `Бинд клиента: ${activeProfile.switchBind || 'не задан'}`
                      : `${isEn ? 'Modifier' : 'Модификатор'}: ${activeModifier.toUpperCase()}`}
                  </span>
                  <div className="flex items-center gap-1 shrink-0">
                    {(['shift', 'alt', 'ctrl'] as ModifierKeyName[]).map((mod) => {
                      const isActive = activeModifier === mod;
                      const label = mod === 'shift' ? 'Shift' : mod === 'alt' ? 'Alt' : 'Ctrl';
                      return (
                        <button
                          key={mod}
                          type="button"
                          onClick={() => toggleModLock(mod)}
                          className={`rounded-md border px-1.5 py-0.5 font-mono text-[10px] transition-colors cursor-pointer ${
                            isActive
                              ? 'border-[#2680EB] bg-[#1473E6] text-white'
                              : 'border-white/[0.09] bg-[#242730] text-[#8E96A8] hover:text-[#ECEEF2]'
                          }`}
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {groupSections && (
            <div className="no-scrollbar flex items-center gap-1 overflow-x-auto border-b border-white/[0.07] bg-[#1E2026] px-2.5 py-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setActiveSection('all')}
                className={`rounded-md px-2 py-0.5 text-[10.5px] font-medium whitespace-nowrap cursor-pointer transition-colors ${
                  activeSection === 'all'
                    ? 'bg-[#1473E6] text-white'
                    : 'bg-[#272A31] text-[#8E96A8] hover:text-[#ECEEF2]'
                }`}
              >
                {isEn ? 'All' : 'Все'}
              </button>
              {availableSections.map((sec) => (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => setActiveSection(sec.id)}
                  className={`rounded-md px-2 py-0.5 text-[10.5px] font-medium whitespace-nowrap cursor-pointer transition-colors ${
                    activeSection === sec.id
                      ? 'bg-[#1473E6] text-white'
                      : 'bg-[#272A31] text-[#8E96A8] hover:text-[#ECEEF2]'
                  }`}
                >
                  {isEn ? sec.en : sec.ru}
                </button>
              ))}
            </div>
          )}

          <div
            className={`no-scrollbar flex-1 overflow-y-auto ${cleanMode ? 'px-2 pb-2 pt-1' : 'px-3 pt-1.5 pb-3'}`}
          >
            {filteredItems.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center gap-2 text-center text-xs text-[#8e8e8e]">
                <p>{isEn ? 'No buttons.' : 'Нет кнопок.'}</p>
                <button
                  type="button"
                  onClick={() => openEmbeddedEditor(null)}
                  className="rounded border border-white/[0.09] bg-[#2a2a2a] px-3 py-1.5 text-xs font-medium text-[#e0e0e0] hover:bg-[#333333] cursor-pointer"
                >
                  {isEn ? 'Create button' : 'Создать кнопку'}
                </button>
              </div>
            ) : groupSections && activeSection === 'all' ? (
              <div className="space-y-3">
                {availableSections.map((sec) => {
                  const secItems = filteredItems.filter(
                    (it) => getSectionIdForType(it.type) === sec.id
                  );
                  if (secItems.length === 0) return null;
                  return (
                    <div key={sec.id} className="space-y-1.5">
                      <div className="flex items-center justify-between px-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#8e8e8e]">
                        <span>{isEn ? sec.en : sec.ru}</span>
                        <span className="font-mono text-[#6e6e6e] tabular-nums">
                          {secItems.length}
                        </span>
                      </div>
                      <div
                        className="grid gap-1.5"
                        style={{
                          gridTemplateColumns: `repeat(auto-fill, minmax(${scaledBtnW}px, 1fr))`,
                        }}
                      >
                        {secItems.map(renderButtonCard)}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div
                className="grid gap-1.5"
                style={{
                  gridTemplateColumns: `repeat(auto-fill, minmax(${scaledBtnW}px, 1fr))`,
                }}
              >
                {filteredItems.map(renderButtonCard)}
              </div>
            )}
          </div>
        </>
      )}

      {/* DOCK VIEW 2: EMBEDDED BUTTON BUILDER */}
      {dockView === 'editor' && (
        <form onSubmit={submitEmbeddedEditor} className="flex-1 overflow-y-auto p-3 space-y-2.5">
          <div className="flex items-center justify-between gap-2 border-b border-white/[0.07] pb-2">
            <button
              type="button"
              onClick={() => setDockView('panel')}
              className="rounded-md border border-white/[0.09] bg-[#242730] px-2 py-1 text-[11px] text-[#ECEEF2] hover:bg-[#2F333E] cursor-pointer"
            >
              {isEn ? '← Back' : '← Кнопки'}
            </button>
            <span className="font-display text-xs font-semibold text-[#ECEEF2] truncate">
              {editingId
                ? isEn
                  ? 'Edit Button'
                  : 'Редактирование'
                : isEn
                  ? 'New Button'
                  : 'Новая кнопка'}
            </span>
            {editingId ? (
              <button
                type="button"
                onClick={() => openEmbeddedEditor(null, edTargetProfId)}
                className="text-[11px] text-[#6CB1FF] hover:underline cursor-pointer shrink-0"
              >
                {isEn ? '+ New' : '+ Новая'}
              </button>
            ) : (
              <span className="w-8" />
            )}
          </div>

          <div className="flex items-center justify-between gap-2 rounded-md border border-white/[0.08] bg-[#14171F] px-2.5 py-1.5">
            <span className="text-[11px] text-[#8E96A8] shrink-0">
              {isEn ? 'Save to library:' : 'В библиотеку:'}
            </span>
            <select
              value={edTargetProfId}
              onChange={(e) => setEdTargetProfId(e.target.value)}
              className="min-w-0 flex-1 rounded border border-white/[0.1] bg-[#0D1016] px-2 py-1 text-[11px] font-medium text-[#ECEEF2] focus:border-[#2680EB] focus:outline-none"
            >
              {profiles.map((p) => (
                <option key={p.id} value={p.id}>
                  {localizeProfileName(p.id, p.name, lang)}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <span className="block text-[11px] font-medium text-[#C8CDD8]">
              {isEn ? '1. What should the button do?' : '1. Что делает кнопка?'}
            </span>
            <select
              value={edType}
              onChange={(e) => setEdType(e.target.value as SaerItemType)}
              className="w-full rounded-md border border-white/[0.09] bg-[#0D1016] px-2.5 py-1.5 text-xs text-[#ECEEF2] focus:border-[#2680EB] focus:outline-none"
            >
              <option value="effect">{isEn ? 'After Effects Effect' : 'Эффект After Effects'}</option>
              <option value="act">{isEn ? 'Built-in Action' : 'Встроенное действие'}</option>
              <option value="expr">{isEn ? 'Expression' : 'Выражение (Expression)'}</option>
              <option value="script">{isEn ? 'Scriptlet (JSX)' : 'Скриптлет (свой скрипт JSX)'}</option>
              <option value="preset">{isEn ? 'Preset (.ffx)' : 'Пресет (.ffx)'}</option>
              <option value="textAnim">
                {isEn ? 'Text Animation' : 'Текстовая анимация'}
              </option>
              <option value="precomp">{isEn ? 'Precomp (.aep)' : 'Прекомпоз (.aep)'}</option>
              <option value="model3d">
                {isEn ? '3D Model' : '3D-модель'}
              </option>
              <option value="solid">{isEn ? 'Solid Background' : 'Фон (Solid цвет)'}</option>
            </select>
          </div>

          {edType === 'effect' && (
            <div className="space-y-1.5 rounded-lg border border-purple-500/25 bg-purple-500/5 p-2">
              <div className="flex items-center justify-between gap-1 text-[11px] text-purple-200">
                <span className="inline-flex items-center gap-1 font-medium">
                  <Sparkles className="h-3 w-3 text-purple-400" />
                  {isEn ? 'Pick AE Effect' : 'Выбор эффекта AE'}
                </span>
                <span className="text-[10px] text-[#8E96A8]">
                  {isEn ? 'from AE catalog' : 'из базы After Effects'}
                </span>
              </div>
              <input
                value={edFxSearch}
                onChange={(e) => setEdFxSearch(e.target.value)}
                placeholder={
                  isEn
                    ? 'Search effect (Glow, Blur, Optics...)'
                    : 'Поиск эффекта (Glow, Blur, Optics...)'
                }
                className="w-full rounded-md border border-white/[0.09] bg-[#0D1016] px-2 py-1 text-xs text-[#ECEEF2] focus:border-[#2680EB] focus:outline-none"
              />
              <div className="max-h-28 overflow-y-auto space-y-1 pr-0.5">
                {filteredAeEffects.map((fx) => (
                  <button
                    key={fx.matchName}
                    type="button"
                    onClick={() => {
                      setEdVal(fx.matchName);
                      if (!edName.trim() || !editingId) setEdName(fx.displayName);
                    }}
                    className={`flex w-full items-center justify-between gap-2 rounded-md px-2 py-1 text-left text-[11px] transition-colors cursor-pointer ${
                      edVal === fx.matchName
                        ? 'bg-[#1473E6]/30 text-white border border-[#2680EB]/60'
                        : 'bg-[#242730] text-[#ECEEF2] hover:bg-[#2F333E]'
                    }`}
                  >
                    <span className="truncate font-medium">{fx.displayName}</span>
                    <span className="truncate font-mono text-[9.5px] text-[#8E96A8]">
                      {fx.category}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {edType === 'expr' && (
            <div className="space-y-1.5 rounded-lg border border-emerald-500/25 bg-emerald-500/5 p-2">
              <div className="text-[11px] font-medium text-emerald-300">
                {isEn
                  ? 'Preset expressions (any stopwatch/property):'
                  : 'Готовые выражения (на любой таймер/свойство):'}
              </div>
              <div className="flex flex-wrap gap-1">
                {[
                  ['Bounce', BOUNCE_EXPR_DEFAULT],
                  ['TASTY Bounce', BOUNCE_EXPR_TASTY],
                  ['wiggle(3, 20)', 'wiggle(3, 20)'],
                  ['loopOut()', 'loopOut("cycle")'],
                ].map(([label, code]) => (
                  <button
                    key={label}
                    type="button"
                    onClick={() => {
                      setEdVal(code);
                      if (!edName.trim() || !editingId) setEdName(label);
                    }}
                    className="rounded-md border border-white/[0.09] bg-[#242730] px-2 py-1 font-mono text-[10px] text-[#ECEEF2] hover:border-emerald-500/50 hover:text-emerald-300 cursor-pointer"
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {edType === 'act' && (
            <div className="space-y-1.5 rounded-lg border border-sky-500/25 bg-sky-500/5 p-2">
              <div className="flex items-center gap-1 text-[11px] font-medium text-sky-300">
                <Wrench className="h-3 w-3" />
                <span>{isEn ? 'Built-in AE Actions:' : 'Встроенные функции:'}</span>
              </div>
              <div className="flex max-h-28 flex-wrap gap-1 overflow-y-auto">
                {BUILTIN_ACTION_CATALOG.map((ac) => (
                  <button
                    key={ac.code}
                    type="button"
                    onClick={() => {
                      setEdVal(ac.code);
                      if (!edName.trim() || !editingId) setEdName(isEn ? ac.en : ac.ru);
                    }}
                    className={`rounded-md border px-2 py-1 text-[10px] transition-colors cursor-pointer ${
                      edVal === ac.code
                        ? 'border-[#2680EB] bg-[#1473E6]/30 text-white'
                        : 'border-white/[0.09] bg-[#242730] text-[#ECEEF2] hover:border-sky-500/50'
                    }`}
                  >
                    {isEn ? ac.en : ac.ru}
                  </button>
                ))}
              </div>
            </div>
          )}

          {edType === 'script' && (
            <div className="space-y-1.5 rounded-lg border border-amber-500/25 bg-amber-500/5 p-2">
              <div className="flex items-center justify-between gap-1 text-[11px]">
                <span className="inline-flex items-center gap-1 font-medium text-amber-300">
                  <Terminal className="h-3 w-3" />
                  {isEn ? 'Scriptlet Templates' : 'Скриптлет (шаблоны)'}
                </span>
                <span className="font-mono text-[9.5px] text-[#8E96A8]">comp, layers, L[i]</span>
              </div>
              <div className="flex flex-wrap gap-1">
                {SCRIPTLET_TEMPLATES.map((tpl) => (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => {
                      setEdVal(tpl.code);
                      if (!edName.trim() || !editingId) setEdName(isEn ? tpl.labelEn : tpl.labelRu);
                    }}
                    className="rounded-md border border-white/[0.09] bg-[#242730] px-2 py-1 text-[10px] text-[#ECEEF2] hover:border-amber-500/50 hover:text-amber-200 cursor-pointer"
                  >
                    {isEn ? tpl.labelEn : tpl.labelRu}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="space-y-1">
            <span className="block text-[11px] font-medium text-[#C8CDD8]">
              {isEn ? '2. Name on the button' : '2. Название кнопки'}
            </span>
            <input
              required
              value={edName}
              onChange={(e) => setEdName(e.target.value)}
              placeholder={isEn ? 'e.g. Glow' : 'Например: Свечение / Glow'}
              className="w-full rounded-md border border-white/[0.09] bg-[#0D1016] px-2.5 py-1.5 text-xs text-[#ECEEF2] focus:border-[#2680EB] focus:outline-none"
            />
          </div>

          <div className="space-y-1">
            <span className="block text-[11px] font-medium text-[#C8CDD8]">
              {edType === 'effect'
                ? isEn
                  ? '3. AE Effect ID (auto-filled when picked above)'
                  : '3. ID эффекта (подставится сам при выборе выше)'
                : edType === 'expr'
                  ? isEn
                    ? '3. Expression Code'
                    : '3. Код выражения'
                  : edType === 'act'
                    ? isEn
                      ? '3. Action Code'
                      : '3. Код действия'
                    : edType === 'script'
                      ? isEn
                        ? '3. Scriptlet JSX Code or File'
                        : '3. Код скриптлета (JSX)'
                      : edType === 'solid'
                        ? isEn
                          ? '3. Solid Color'
                          : '3. Цвет фона'
                        : isEn
                          ? '3. Value or File Path'
                          : '3. Значение или путь к файлу'}
            </span>
            <div className="flex items-center gap-1.5">
              {edType === 'solid' && (
                <input
                  type="color"
                  value={/^#[0-9a-f]{6}$/i.test(edVal) ? edVal : '#2563eb'}
                  onChange={(e) => setEdVal(e.target.value)}
                  className="h-8 w-9 shrink-0 cursor-pointer rounded border border-white/[0.1] bg-[#0D1016] p-0.5"
                />
              )}
              <textarea
                required
                rows={edType === 'script' ? 4 : 2}
                value={edVal}
                onChange={(e) => setEdVal(e.target.value)}
                placeholder={
                  edType === 'effect'
                    ? 'ADBE Drop Shadow'
                    : edType === 'script'
                      ? isEn
                        ? 'ExtendScript code or .jsx path'
                        : 'ExtendScript код или путь к .jsx'
                      : isEn
                        ? 'Value or code'
                        : 'Значение или код'
                }
                className="w-full rounded-md border border-white/[0.09] bg-[#0D1016] px-2.5 py-1.5 font-mono text-xs text-[#ECEEF2] focus:border-[#2680EB] focus:outline-none"
              />
            </div>
          </div>

          <div className="rounded-lg border border-white/[0.08] bg-[#14171F] p-2.5 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#ECEEF2]">
                <Palette className="h-3 w-3 text-[#4B9CF5]" />
                <span>{isEn ? 'Icon, Color & Badge' : 'Иконка, цвет и бейдж'}</span>
              </span>
              {(() => {
                const pv = getSaerButtonVisual(
                  edType,
                  edVal,
                  edName || (isEn ? 'Preview' : 'Кнопка'),
                  12,
                  edIcon || undefined,
                  edAccent || undefined
                );
                return (
                  <div
                    className="inline-flex items-center gap-1 rounded border border-white/[0.1] bg-[#26282F] px-2 py-0.5 text-[10.5px] text-[#ECEEF2]"
                    style={getButtonAccentCardStyle(edAccent || undefined, edColorStyle)}
                  >
                    {edAccent && (
                      <span
                        className="h-2.5 w-0.5 rounded-full"
                        style={{ backgroundColor: edAccent }}
                      />
                    )}
                    <span
                      className="flex h-3.5 w-3.5 items-center justify-center rounded-[3px]"
                      style={{ color: pv.color, backgroundColor: pv.bg }}
                    >
                      {pv.icon}
                    </span>
                    <span className="max-w-[78px] truncate">{edName.trim() || (isEn ? 'Preview' : 'Кнопка')}</span>
                    {edBadge.trim() && (
                      <span
                        className="rounded px-1 font-mono text-[8.5px] font-bold uppercase"
                        style={{
                          backgroundColor: edAccent ? `${edAccent}33` : 'rgba(255,255,255,0.12)',
                          color: edAccent || '#e2e8f0',
                        }}
                      >
                        {edBadge.trim().slice(0, 6)}
                      </span>
                    )}
                  </div>
                );
              })()}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-1.5">
              <div className="flex flex-wrap items-center gap-1">
                {ACCENT_SWATCHES.map((sw) => (
                  <button
                    key={sw.id}
                    type="button"
                    onClick={() => setEdAccent(sw.hex)}
                    title={sw.label}
                    className={`h-4 w-4 rounded border cursor-pointer ${
                      edAccent.toLowerCase() === sw.hex.toLowerCase()
                        ? 'border-white ring-1 ring-[#2680EB]'
                        : 'border-white/[0.15]'
                    }`}
                    style={{ backgroundColor: sw.hex || '#26282F' }}
                  >
                    {!sw.hex && (
                      <span className="block text-center text-[9px] leading-3 text-[#8E96A8]">×</span>
                    )}
                  </button>
                ))}
                <input
                  type="color"
                  title={isEn ? 'Custom color' : 'Свой цвет'}
                  value={/^#[0-9a-f]{6}$/i.test(edAccent) ? edAccent : '#2680eb'}
                  onChange={(e) => setEdAccent(e.target.value)}
                  className="h-4 w-5 cursor-pointer rounded border border-white/[0.15] bg-transparent p-0"
                />
              </div>

              {edAccent && (
                <div className="flex items-center rounded border border-white/[0.08] bg-[#0D1016] p-0.5 text-[10px]">
                  {(
                    [
                      ['bar', isEn ? 'Bar' : 'Метка'],
                      ['tint', isEn ? 'Tint' : 'Фон'],
                      ['fill', isEn ? 'Bright' : 'Яркая'],
                    ] as [SaerColorStyle, string][]
                  ).map(([st, lbl]) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setEdColorStyle(st)}
                      className={`rounded px-1.5 py-0.5 cursor-pointer ${
                        edColorStyle === st ? 'bg-[#1473E6] text-white' : 'text-[#8E96A8]'
                      }`}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between gap-2 text-[10.5px]">
                <button
                  type="button"
                  onClick={() => setEdShowIcons((v) => !v)}
                  className="inline-flex items-center gap-1 text-[#93C5FD] hover:underline cursor-pointer"
                >
                  <span>
                    {edShowIcons
                      ? isEn
                        ? '▾ Hide icons'
                        : '▾ Скрыть иконки'
                      : isEn
                        ? '▸ Pick icon'
                        : '▸ Выбрать иконку'}
                  </span>
                  {edIcon && <span className="text-[#8E96A8]">({edIcon})</span>}
                </button>
                <div className="flex items-center gap-1">
                  <input
                    value={edBadge}
                    maxLength={6}
                    onChange={(e) => setEdBadge(e.target.value)}
                    placeholder={isEn ? 'Badge' : 'Бейдж'}
                    className="w-16 rounded border border-white/[0.09] bg-[#0D1016] px-1.5 py-0.5 font-mono text-[10px] text-[#ECEEF2]"
                  />
                  {BADGE_PRESETS.slice(0, 3).map((bp) => (
                    <button
                      key={bp}
                      type="button"
                      onClick={() => setEdBadge((prev) => (prev === bp ? '' : bp))}
                      className={`rounded border px-1 py-0.5 font-mono text-[9.5px] cursor-pointer ${
                        edBadge === bp
                          ? 'border-[#2680EB] bg-[#1473E6]/30 text-white'
                          : 'border-white/[0.08] bg-[#0D1016] text-[#8E96A8]'
                      }`}
                    >
                      {bp}
                    </button>
                  ))}
                </div>
              </div>

              {edShowIcons && (
                <div className="grid grid-cols-9 gap-1 max-h-24 overflow-y-auto pt-1">
                  {SAER_ICON_OPTIONS.map((opt) => (
                    <button
                      key={opt.id || 'auto'}
                      type="button"
                      title={isEn ? opt.en : opt.ru}
                      onClick={() => setEdIcon(opt.id)}
                      className={`flex h-6 items-center justify-center rounded border text-[9px] cursor-pointer ${
                        edIcon === opt.id
                          ? 'border-[#2680EB] bg-[#1473E6]/35 text-white'
                          : 'border-white/[0.08] bg-[#0D1016] text-[#C8CDD8] hover:border-white/[0.2]'
                      }`}
                    >
                      {opt.id ? renderSaerIconById(opt.id, 12) : isEn ? 'Auto' : 'Авто'}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="rounded-lg border border-white/[0.08] bg-[#14171F]">
            <button
              type="button"
              onClick={() => setEdShowAdv((v) => !v)}
              className="flex w-full items-center justify-between px-2.5 py-2 text-[11px] font-medium text-[#C8CDD8] hover:text-white cursor-pointer"
            >
              <span>
                {isEn
                  ? 'More: Shortcut & Shift/Alt/Ctrl actions'
                  : 'Дополнительно: хоткей и Shift/Alt/Ctrl'}
              </span>
              <ChevronDown
                className={`h-3.5 w-3.5 text-[#8E96A8] transition-transform ${
                  edShowAdv ? 'rotate-180' : ''
                }`}
              />
            </button>

            {edShowAdv && (
              <div className="space-y-2.5 border-t border-white/[0.07] p-2.5">
                <div className="space-y-1.5">
                  <div className="text-[11px] text-[#8E96A8]">
                    {isEn ? 'Keyboard shortcut:' : 'Горячая клавиша:'}
                  </div>
                  <div className="flex gap-1.5">
                    <input
                      value={edHotkey}
                      onChange={(e) => {
                        setEdHotkey(e.target.value);
                        setEdHotkeyCode(displayBindToCodeBind(e.target.value));
                      }}
                      placeholder="Ctrl+Alt+1"
                      className="flex-1 rounded-md border border-white/[0.09] bg-[#0D1016] px-2 py-1 font-mono text-xs text-[#ECEEF2] focus:border-[#2680EB] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setRecordingFor(recordingFor === 'button' ? null : 'button')}
                      className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-medium cursor-pointer ${
                        recordingFor === 'button'
                          ? 'bg-[#1473E6] text-white'
                          : 'bg-[#242730] text-[#ECEEF2] border border-white/[0.09] hover:bg-[#2F333E]'
                      }`}
                    >
                      <Keyboard className="h-3 w-3" />
                      <span>
                        {recordingFor === 'button'
                          ? isEn
                            ? 'Press...'
                            : 'Нажми...'
                          : isEn
                            ? 'Record'
                            : 'Запись'}
                      </span>
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {WINDOWS_QUICK_BINDS.slice(0, 8).map((qb) => (
                      <button
                        key={qb}
                        type="button"
                        onClick={() => {
                          setEdHotkey(qb);
                          setEdHotkeyCode(displayBindToCodeBind(qb));
                        }}
                        className="rounded border border-white/[0.09] bg-[#0D1016] px-1.5 py-0.5 font-mono text-[10px] text-[#8E96A8] hover:text-[#ECEEF2] cursor-pointer"
                      >
                        {qb}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="text-[11px] text-[#8E96A8]">
                    {isEn ? 'Extra actions (hold Shift / Alt / Ctrl):' : 'Доп. действия (Shift / Alt / Ctrl + клик):'}
                  </div>
                  <input
                    value={edShift}
                    onChange={(e) => setEdShift(e.target.value)}
                    placeholder={isEn ? 'Shift + click (value)' : 'Shift + клик (значение)'}
                    className="w-full rounded-md border border-white/[0.09] bg-[#0D1016] px-2 py-1 font-mono text-[11px] text-[#ECEEF2] focus:border-[#2680EB] focus:outline-none"
                  />
                  <input
                    value={edAlt}
                    onChange={(e) => setEdAlt(e.target.value)}
                    placeholder={isEn ? 'Alt + click (value)' : 'Alt + клик (значение)'}
                    className="w-full rounded-md border border-white/[0.09] bg-[#0D1016] px-2 py-1 font-mono text-[11px] text-[#ECEEF2] focus:border-[#2680EB] focus:outline-none"
                  />
                  <input
                    value={edCtrl}
                    onChange={(e) => setEdCtrl(e.target.value)}
                    placeholder={isEn ? 'Ctrl + click (value)' : 'Ctrl + клик (значение)'}
                    className="w-full rounded-md border border-white/[0.09] bg-[#0D1016] px-2 py-1 font-mono text-[11px] text-[#ECEEF2] focus:border-[#2680EB] focus:outline-none"
                  />
                </div>

              </div>
            )}
          </div>

          <div className="flex gap-2 pt-1">
            {editingId && (
              <button
                type="button"
                onClick={() => {
                  onDeleteButton(editingId);
                  setDockView('panel');
                }}
                className="rounded-md border border-rose-500/30 bg-rose-500/10 px-3 py-1.5 text-xs text-rose-300 cursor-pointer"
              >
                {isEn ? 'Delete' : 'Удалить'}
              </button>
            )}
            <button
              type="submit"
              className="flex-1 rounded-md bg-[#1473E6] px-3 py-1.5 text-xs font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.2)] hover:bg-[#2680EB] cursor-pointer transition-colors"
            >
              {isEn ? 'Save Button' : 'Сохранить кнопку'}
            </button>
          </div>
        </form>
      )}

      {/* DOCK VIEW 3: EMBEDDED LIBRARIES */}
      {dockView === 'libs' && (
        <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="font-display text-xs font-semibold text-[#ECEEF2]">
              {isEn ? 'My Libraries' : 'Мои библиотеки'}
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={onImportSaerClick}
                className="inline-flex items-center gap-1 rounded-md border border-white/[0.09] bg-[#242730] px-2 py-1 text-[11px] text-[#ECEEF2] hover:bg-[#2F333E] cursor-pointer"
              >
                <Upload className="h-3 w-3" />
                <span>.saer</span>
              </button>
              <button
                type="button"
                onClick={onExportAhk}
                title={isEn ? 'Download Windows binds (.ahk)' : 'Скачать глобальные Windows-бинды (.ahk)'}
                className="rounded-md border border-white/[0.09] bg-[#242730] px-2 py-1 font-mono text-[10px] text-[#ECEEF2] hover:bg-[#2F333E] cursor-pointer"
              >
                AHK
              </button>
            </div>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!newProfileName.trim()) return;
              onCreateProfile(newProfileName.trim());
              setNewProfileName('');
            }}
            className="flex gap-1.5"
          >
            <input
              value={newProfileName}
              onChange={(e) => setNewProfileName(e.target.value)}
              placeholder={
                isEn ? 'New library name (e.g. Titles)' : 'Название новой библиотеки...'
              }
              className="flex-1 rounded-md border border-white/[0.09] bg-[#0D1016] px-2.5 py-1.5 text-xs text-[#ECEEF2] focus:border-[#2680EB] focus:outline-none"
            />
            <button
              type="submit"
              className="rounded-md bg-[#1473E6] px-3 py-1.5 text-xs font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.2)] hover:bg-[#2680EB] cursor-pointer"
            >
              {isEn ? 'Create' : 'Создать'}
            </button>
          </form>

          <div className="space-y-2">
            {profiles.map((p) => {
              const isOn = p.id === activeProfile.id;
              return (
                <div
                  key={p.id}
                  className={`rounded-lg border p-2.5 space-y-2 ${
                    isOn
                      ? 'border-[#2680EB]/70 bg-[#1473E6]/12'
                      : 'border-white/[0.08] bg-[#14171F]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 min-w-0 text-xs font-semibold text-[#ECEEF2]">
                      {p.color && (
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-full"
                          style={{ backgroundColor: p.color }}
                        />
                      )}
                      <span className="truncate">
                        {localizeProfileName(p.id, p.name, lang)}
                      </span>
                    </span>
                    <span className="font-mono text-[10px] text-[#8E96A8] tabular-nums shrink-0">
                      {p.items.length} {isEn ? 'btns' : 'кн.'}
                    </span>
                  </div>
                  <div className="flex items-center gap-1">
                    <span className="text-[10px] text-[#8E96A8] mr-0.5">
                      {isEn ? 'Color:' : 'Цвет:'}
                    </span>
                    {ACCENT_SWATCHES.map((sw) => (
                      <button
                        key={`lp_${p.id}_${sw.id}`}
                        type="button"
                        title={sw.label}
                        onClick={() => onUpdateProfile({ ...p, color: sw.hex || undefined })}
                        className={`h-3.5 w-3.5 rounded-full border cursor-pointer ${
                          (p.color || '').toLowerCase() === sw.hex.toLowerCase()
                            ? 'border-white ring-1 ring-[#2680EB]'
                            : 'border-white/[0.18]'
                        }`}
                        style={{ backgroundColor: sw.hex || '#26282F' }}
                      />
                    ))}
                  </div>

                  <div className="flex items-center gap-1.5">
                    <input
                      value={p.switchBind || ''}
                      onChange={(e) =>
                        onUpdateProfile({
                          ...p,
                          switchBind: e.target.value,
                          switchBindCode: displayBindToCodeBind(e.target.value),
                        })
                      }
                      placeholder={
                        isEn
                          ? 'Shortcut to open (e.g. Ctrl+Shift+1)'
                          : 'Хоткей переключения (опц.)'
                      }
                      className="flex-1 rounded-md border border-white/[0.09] bg-[#0D1016] px-2 py-1 font-mono text-[11px] text-[#ECEEF2] focus:border-[#2680EB] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setRecordingFor(recordingFor === p.id ? null : p.id)}
                      className={`rounded-md px-2 py-1 text-[10px] font-medium cursor-pointer ${
                        recordingFor === p.id
                          ? 'bg-[#1473E6] text-white'
                          : 'border border-white/[0.09] bg-[#242730] text-[#ECEEF2] hover:bg-[#2F333E]'
                      }`}
                    >
                      {recordingFor === p.id
                        ? isEn
                          ? 'Wait...'
                          : 'Жду...'
                        : isEn
                          ? 'Bind'
                          : 'Хоткей'}
                    </button>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        onSelectProfile(p.id);
                        setDockView('panel');
                      }}
                      className={`rounded-md px-2.5 py-1 text-[11px] font-medium cursor-pointer ${
                        isOn
                          ? 'bg-[#1473E6] text-white'
                          : 'border border-white/[0.09] bg-[#242730] text-[#ECEEF2] hover:bg-[#2F333E]'
                      }`}
                    >
                      {isOn ? (isEn ? 'Open ✓' : 'Открыта ✓') : isEn ? 'Open' : 'Открыть'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onSelectProfile(p.id);
                        openEmbeddedEditor(null, p.id);
                      }}
                      className="rounded-md border border-white/[0.09] bg-[#242730] px-2 py-1 text-[11px] text-[#ECEEF2] hover:border-[#2680EB]/60 hover:bg-[#2F333E] cursor-pointer"
                    >
                      {isEn ? '+ Button' : '+ Кнопка'}
                    </button>
                    {profiles.length > 1 && p.items.length > 0 && (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            if (pickingFromLibId === p.id) {
                              setPickingFromLibId(null);
                              setDockPickIds([]);
                            } else {
                              const other =
                                profiles.find((x) => x.id !== p.id && x.id === activeProfile.id) ||
                                profiles.find((x) => x.id !== p.id);
                              setPickingFromLibId(p.id);
                              setDockPickIds([]);
                              if (other) setDockPickDestId(other.id);
                            }
                          }}
                          className={`rounded-md border px-2 py-1 text-[11px] cursor-pointer ${
                            pickingFromLibId === p.id
                              ? 'border-[#2680EB] bg-[#1473E6]/25 text-white'
                              : 'border-white/[0.09] bg-[#242730] text-[#ECEEF2] hover:bg-[#2F333E]'
                          }`}
                        >
                          {isEn ? 'Pick' : 'Выбрать'}
                        </button>
                        {!isOn && (
                          <button
                            type="button"
                            onClick={() => onMergeProfileItems(p.id)}
                            title={
                              isEn
                                ? 'Copy all buttons from this library into the open one'
                                : 'Скопировать все кнопки из этой библиотеки в открытую'
                            }
                            className="rounded-md border border-white/[0.09] bg-[#242730] px-2 py-1 text-[11px] text-[#ECEEF2] hover:bg-[#2F333E] cursor-pointer"
                          >
                            {isEn ? 'Copy all' : 'Взять все'}
                          </button>
                        )}
                      </>
                    )}
                    <button
                      type="button"
                      onClick={() => onExportSaer(p)}
                      title={isEn ? 'Download .saer file' : 'Скачать файл .saer'}
                      className="rounded-md border border-white/[0.09] bg-[#242730] px-2 py-1 text-[11px] text-[#ECEEF2] hover:bg-[#2F333E] cursor-pointer"
                    >
                      .saer
                    </button>
                  </div>

                  {pickingFromLibId === p.id && (
                    <div className="rounded-md border border-[#2680EB]/35 bg-[#0D1016] p-2 space-y-1.5">
                      <div className="flex items-center justify-between text-[10.5px] text-[#8E96A8]">
                        <span>
                          {isEn ? `Selected: ${dockPickIds.length}` : `Выбрано: ${dockPickIds.length}`}
                        </span>
                        <div className="flex gap-1">
                          <button
                            type="button"
                            onClick={() => setDockPickIds(p.items.map((x) => x.id))}
                            className="rounded border border-white/[0.1] bg-[#1D202A] px-1.5 py-0.5 text-[10px] text-[#ECEEF2] cursor-pointer"
                          >
                            {isEn ? 'All' : 'Все'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setDockPickIds([])}
                            className="rounded border border-white/[0.1] bg-[#1D202A] px-1.5 py-0.5 text-[10px] text-[#8E96A8] cursor-pointer"
                          >
                            {isEn ? 'Clear' : 'Снять'}
                          </button>
                        </div>
                      </div>
                      <div className="flex max-h-32 flex-wrap gap-1 overflow-y-auto">
                        {p.items.map((btn) => {
                          const isSel = dockPickIds.includes(btn.id);
                          return (
                            <button
                              key={btn.id}
                              type="button"
                              onClick={() =>
                                setDockPickIds((prev) =>
                                  prev.includes(btn.id)
                                    ? prev.filter((x) => x !== btn.id)
                                    : [...prev, btn.id]
                                )
                              }
                              className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-[10.5px] cursor-pointer ${
                                isSel
                                  ? 'border-[#2680EB] bg-[#1473E6]/30 text-white'
                                  : 'border-white/[0.09] bg-[#1D202A] text-[#ECEEF2] hover:border-[#2680EB]'
                              }`}
                            >
                              {isSel ? (
                                <Check className="h-2.5 w-2.5 text-[#93C5FD]" aria-hidden="true" />
                              ) : (
                                <Plus className="h-2.5 w-2.5 text-[#4B9CF5]" aria-hidden="true" />
                              )}
                              <span>{localizeButtonLabel(btn.id, 'base', btn.name, lang)}</span>
                            </button>
                          );
                        })}
                      </div>
                      <div className="flex flex-wrap items-center gap-1 pt-1 border-t border-white/[0.07]">
                        <select
                          value={dockPickDestId}
                          onChange={(e) => setDockPickDestId(e.target.value)}
                          className="min-w-[85px] flex-1 rounded border border-white/[0.1] bg-[#14171F] px-1.5 py-0.5 text-[10.5px] text-[#ECEEF2]"
                        >
                          {profiles
                            .filter((t) => t.id !== p.id)
                            .map((t) => (
                              <option key={t.id} value={t.id}>
                                → {localizeProfileName(t.id, t.name, lang)}
                              </option>
                            ))}
                        </select>
                        <button
                          type="button"
                          disabled={dockPickIds.length === 0}
                          onClick={() => {
                            onTransferButtons(dockPickIds, p.id, dockPickDestId, 'copy');
                            setDockPickIds([]);
                          }}
                          className="rounded bg-[#1473E6] px-2 py-0.5 text-[10.5px] font-medium text-white disabled:opacity-40 cursor-pointer"
                        >
                          {isEn ? 'Copy' : 'Копировать'}
                        </button>
                        <button
                          type="button"
                          disabled={dockPickIds.length === 0}
                          onClick={() => {
                            onTransferButtons(dockPickIds, p.id, dockPickDestId, 'move');
                            setDockPickIds([]);
                          }}
                          className="rounded border border-white/[0.12] bg-[#242730] px-2 py-0.5 text-[10.5px] text-[#ECEEF2] disabled:opacity-40 cursor-pointer"
                        >
                          {isEn ? 'Move' : 'Перенести'}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Panel Footer (hidden in Clean buttons mode unless an error occurs) */}
      {!cleanMode || dockView !== 'panel' ? (
        <div className="flex items-center justify-between gap-2 border-t border-white/[0.08] bg-[#202228] px-3 py-2 text-[11px] rounded-b-xl">
          <span className={`truncate ${statusOk ? 'text-[#8E96A8]' : 'text-amber-400'}`}>
            {statusMessage}
          </span>
          <span className="font-mono text-[#737B8C] tabular-nums shrink-0">
            {filteredItems.length}/{activeProfile.items.length}
          </span>
        </div>
      ) : !statusOk ? (
        <div className="border-t border-amber-500/20 bg-amber-500/10 px-2.5 py-1 text-[10.5px] text-amber-300 truncate rounded-b-xl">
          {statusMessage}
        </div>
      ) : null}

      {/* Right-Click Context Menu */}
      {contextMenu && (
        <div
          onClick={(e) => e.stopPropagation()}
          style={{ left: contextMenu.x, top: contextMenu.y }}
          className="absolute z-40 w-56 max-h-[calc(100%-16px)] overflow-y-auto rounded-lg border border-white/[0.12] bg-[#1D2028]/95 backdrop-blur-md p-1.5 shadow-2xl"
        >
          {contextMenu.button ? (
            <>
              <div className="px-2.5 py-1 text-[11px] font-medium text-[#8e8e8e] truncate">
                {localizeButtonLabel(
                  contextMenu.button.id,
                  'base',
                  contextMenu.button.name,
                  lang
                )}
              </div>
              <button
                type="button"
                onClick={() => {
                  openEmbeddedEditor(contextMenu.button!);
                  setContextMenu(null);
                }}
                className="flex w-full items-center gap-2 rounded px-2.5 py-1.5 text-xs text-[#e0e0e0] hover:bg-[#1473e6] hover:text-white cursor-pointer"
              >
                <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{isEn ? 'Edit modifiers & bind' : 'Настроить модификаторы и бинд'}</span>
              </button>
              {typeof contextMenu.index === 'number' && contextMenu.index > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    onReorderButtons(contextMenu.index!, contextMenu.index! - 1);
                    setContextMenu(null);
                  }}
                  className="flex w-full items-center gap-2 rounded px-2.5 py-1.5 text-xs text-[#e0e0e0] hover:bg-white/[0.08] cursor-pointer"
                >
                  <span>{isEn ? 'Move earlier' : 'Поднять раньше'}</span>
                </button>
              )}
              {typeof contextMenu.index === 'number' &&
                contextMenu.index < activeProfile.items.length - 1 && (
                  <button
                    type="button"
                    onClick={() => {
                      onReorderButtons(contextMenu.index!, contextMenu.index! + 1);
                      setContextMenu(null);
                    }}
                    className="flex w-full items-center gap-2 rounded px-2.5 py-1.5 text-xs text-[#e0e0e0] hover:bg-white/[0.08] cursor-pointer"
                  >
                    <span>{isEn ? 'Move later' : 'Опустить позже'}</span>
                  </button>
                )}
              <button
                type="button"
                onClick={() => {
                  setCleanMode(false);
                  setDockView('panel');
                  setSelectMode(true);
                  setSelectedIds([contextMenu.button!.id]);
                  setContextMenu(null);
                }}
                className="flex w-full items-center gap-2 rounded px-2.5 py-1.5 text-xs text-[#93C5FD] hover:bg-[#1473e6] hover:text-white cursor-pointer"
              >
                <CheckSquare className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{isEn ? 'Select multiple...' : 'Выбрать несколько...'}</span>
              </button>
              {profiles.length > 1 && (
                <>
                  <div className="my-1 border-t border-white/[0.08]" />
                  <div className="px-2.5 py-0.5 text-[10px] text-[#8e8e8e]">
                    {isEn ? 'Copy to library:' : 'Скопировать в библиотеку:'}
                  </div>
                  <div className="max-h-36 overflow-y-auto">
                    {profiles
                      .filter((p) => p.id !== activeProfile.id)
                      .map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => {
                            onCopyButtonToProfile(contextMenu.button!, p.id);
                            setContextMenu(null);
                          }}
                          className="flex w-full items-center justify-between gap-2 rounded px-2.5 py-1 text-xs text-[#e0e0e0] hover:bg-[#1473e6] hover:text-white cursor-pointer"
                        >
                          <span className="truncate">
                            → {localizeProfileName(p.id, p.name, lang)}
                          </span>
                        </button>
                      ))}
                  </div>
                  <div className="px-2.5 py-0.5 pt-1 text-[10px] text-[#8e8e8e]">
                    {isEn ? 'Move to library:' : 'Перенести в библиотеку:'}
                  </div>
                  <div className="max-h-36 overflow-y-auto">
                    {profiles
                      .filter((p) => p.id !== activeProfile.id)
                      .map((p) => (
                        <button
                          key={`mv_${p.id}`}
                          type="button"
                          onClick={() => {
                            onTransferButtons(
                              [contextMenu.button!.id],
                              activeProfile.id,
                              p.id,
                              'move'
                            );
                            setContextMenu(null);
                          }}
                          className="flex w-full items-center justify-between gap-2 rounded px-2.5 py-1 text-xs text-[#e0e0e0] hover:bg-[#1473e6] hover:text-white cursor-pointer"
                        >
                          <span className="truncate">
                            ↪ {localizeProfileName(p.id, p.name, lang)}
                          </span>
                        </button>
                      ))}
                  </div>
                </>
              )}
              <div className="my-1 border-t border-white/[0.08]" />
              <button
                type="button"
                onClick={() => {
                  onDeleteButton(contextMenu.button!.id);
                  setContextMenu(null);
                }}
                className="flex w-full items-center gap-2 rounded px-2.5 py-1.5 text-xs text-rose-300 hover:bg-rose-600/80 hover:text-white cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{isEn ? 'Delete button' : 'Удалить кнопку'}</span>
              </button>
            </>
          ) : (
            <>
              <div className="px-2.5 py-1 text-[11px] text-[#8e8e8e]">
                {isEn ? 'Switch Library' : 'Выбрать библиотеку'}
              </div>
              <div className="max-h-44 overflow-y-auto">
                {profiles.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      onSelectProfile(p.id);
                      setContextMenu(null);
                    }}
                    className={`flex w-full items-center justify-between gap-2 rounded px-2.5 py-1.5 text-xs cursor-pointer ${
                      p.id === activeProfile.id
                        ? 'bg-[#1473e6] text-white font-medium'
                        : 'text-[#e0e0e0] hover:bg-white/[0.08]'
                    }`}
                  >
                    <span className="flex items-center gap-1.5 min-w-0">
                      {p.color && (
                        <span
                          className="h-2 w-2 shrink-0 rounded-full"
                          style={{ backgroundColor: p.color }}
                        />
                      )}
                      <span className="truncate">{localizeProfileName(p.id, p.name, lang)}</span>
                    </span>
                    <span className="font-mono text-[10px] opacity-75 shrink-0">
                      {p.switchBind || `${p.items.length}`}
                    </span>
                  </button>
                ))}
              </div>
              <div className="my-1 border-t border-white/[0.08]" />
              {creatingProfile ? (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (newProfileName.trim()) {
                      onCreateProfile(newProfileName.trim());
                      setNewProfileName('');
                      setCreatingProfile(false);
                      setContextMenu(null);
                    }
                  }}
                  className="flex gap-1 p-1"
                >
                  <input
                    autoFocus
                    value={newProfileName}
                    onChange={(e) => setNewProfileName(e.target.value)}
                    placeholder={isEn ? 'Library name...' : 'Название...'}
                    className="w-full rounded border border-white/[0.12] bg-[#161616] px-2 py-1 text-xs text-[#e0e0e0] focus:border-[#1473e6] focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="rounded bg-[#1473e6] px-2 py-1 text-xs font-medium text-white cursor-pointer"
                  >
                    OK
                  </button>
                </form>
              ) : (
                <button
                  type="button"
                  onClick={() => setCreatingProfile(true)}
                  className="flex w-full items-center gap-2 rounded px-2.5 py-1.5 text-xs text-[#e0e0e0] hover:bg-white/[0.08] cursor-pointer"
                >
                  <FolderPlus className="h-3.5 w-3.5 text-[#4b9cf5]" aria-hidden="true" />
                  <span>{isEn ? '+ New library' : '+ Новая библиотека'}</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setDockView('libs');
                  setContextMenu(null);
                }}
                className="flex w-full items-center gap-2 rounded px-2.5 py-1.5 text-xs text-[#e0e0e0] hover:bg-white/[0.08] cursor-pointer"
              >
                <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{isEn ? 'Manage libraries (.saer)' : 'Управление библиотеками'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  openEmbeddedEditor(null);
                  setContextMenu(null);
                }}
                className="flex w-full items-center gap-2 rounded px-2.5 py-1.5 text-xs text-[#e0e0e0] hover:bg-white/[0.08] cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{isEn ? '+ Add button' : '+ Добавить кнопку'}</span>
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
