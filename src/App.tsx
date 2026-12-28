import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AeStageSimulator } from './components/AeStageSimulator';
import { ButtonEditor } from './components/ButtonEditorModal';
import { CepPanelDock } from './components/CepPanelDock';
import { CodeExporter } from './components/CodeExporter';
import { LibrariesManager } from './components/LibrariesManager';
import { SAER_ZIP_NAME } from './cep/version';
import { AppSection, TopBar } from './components/TopBar';
import {
  BOUNCE_EXPR_DEFAULT,
  BOUNCE_EXPR_SOFT,
  BOUNCE_EXPR_TASTY,
  DEFAULT_PROFILES,
} from './data/defaultLibraries';
import {
  ExecutionLogEntry,
  ModifierKeyName,
  SaerButton,
  SaerProfile,
  SimCompState,
} from './types/saer';
import { executeSimulatedAction, INITIAL_COMP_STATE } from './utils/aeSimulator';
import {
  downloadSaerPluginZip,
  exportProfileAsSaer,
  exportWindowsAhk,
  parseSaerFile,
} from './utils/saerIO';
import { displayBindToCodeBind, matchesWindowsBind } from './utils/winBinds';
import { SaerLang } from './utils/i18n';

const STORAGE_KEY = 'saer_studio_profiles_v4';
const ACTIVE_PROFILE_KEY = 'saer_studio_active_profile_v4';
const EXTRAS_MIGRATED_KEY = 'saer_studio_v5_extras';
const CLEAN_MIGRATED_KEY = 'saer_studio_v6_clean';
const TOOLS_V7_MIGRATED_KEY = 'saer_studio_v7_tools';
const TOOLS_V8_MIGRATED_KEY = 'saer_studio_v8_tools';
const TOOLS_V10_MIGRATED_KEY = 'saer_studio_v10_orbit';
const TOOLS_V11_CLEAN_KEY = 'saer_studio_v11_clean';
const LANG_KEY = 'saer_studio_lang_v1';

export default function App() {
  const [section, setSection] = useState<AppSection>('panel');
  const [lang, setLang] = useState<SaerLang>(() => {
    try {
      return localStorage.getItem(LANG_KEY) === 'en' ? 'en' : 'ru';
    } catch {
      return 'ru';
    }
  });
  const [profiles, setProfiles] = useState<SaerProfile[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const exprMap: Record<string, string> = {
            BOUNCE: BOUNCE_EXPR_DEFAULT,
            TASTY: BOUNCE_EXPR_TASTY,
            BOUNCE_SOFT: BOUNCE_EXPR_SOFT,
          };
          const migrated: SaerProfile[] = parsed.map((p: SaerProfile) => ({
            ...p,
            items: Array.isArray(p.items)
              ? p.items.map((it) => ({
                  ...it,
                  value: it.type === 'expr' && exprMap[it.value] ? exprMap[it.value] : it.value,
                  modifiers: it.modifiers
                    ? {
                        shift: it.modifiers.shift
                          ? {
                              ...it.modifiers.shift,
                              value: exprMap[it.modifiers.shift.value] || it.modifiers.shift.value,
                            }
                          : undefined,
                        alt: it.modifiers.alt
                          ? {
                              ...it.modifiers.alt,
                              value: exprMap[it.modifiers.alt.value] || it.modifiers.alt.value,
                            }
                          : undefined,
                        ctrl: it.modifiers.ctrl
                          ? {
                              ...it.modifiers.ctrl,
                              value: exprMap[it.modifiers.ctrl.value] || it.modifiers.ctrl.value,
                            }
                          : undefined,
                      }
                    : undefined,
                }))
              : [],
          }));
          if (!localStorage.getItem(EXTRAS_MIGRATED_KEY)) {
            const extraIds = ['m-loop', 'm-trim', 'm-fade', 'm-fit', 'm-mb', 'm-sep'];
            const defaultMain = DEFAULT_PROFILES[0];
            const extras = defaultMain.items.filter((x) => extraIds.includes(x.id));
            const target = migrated.find((p: SaerProfile) => p.id === 'main-library') || migrated[0];
            if (target) {
              const existingIds = new Set(target.items.map((it: SaerButton) => it.id));
              extras.forEach((ex) => {
                if (!existingIds.has(ex.id)) target.items.push(ex);
              });
            }
            localStorage.setItem(EXTRAS_MIGRATED_KEY, '1');
          }
          if (!localStorage.getItem(CLEAN_MIGRATED_KEY)) {
            const removeIds = new Set([
              'm-echo-up',
              'm-echo-down',
              'm-echo-right',
              'm-echo-left',
              'm-flicker',
              'm-marker-end',
              'm-deepglow',
              'm-dropshadow',
              'm-bg-black',
              'm-flip',
              'm-center',
            ]);
            const target = migrated.find((p: SaerProfile) => p.id === 'main-library') || migrated[0];
            if (target) {
              target.items = target.items
                .filter((it: SaerButton) => !removeIds.has(it.id))
                .map((it: SaerButton) =>
                  it.id === 'm-anchor-mid' && !it.modifiers?.ctrl
                    ? {
                        ...it,
                        modifiers: {
                          ...(it.modifiers || {}),
                          ctrl: { label: 'Центр компа', value: 'center' },
                        },
                      }
                    : it
                );
            }
            localStorage.setItem(CLEAN_MIGRATED_KEY, '1');
          }
          if (!localStorage.getItem(TOOLS_V7_MIGRATED_KEY)) {
            const v7Ids = ['m-split', 'm-3d', 'm-workarea', 'm-zdepth'];
            const defaultMain = DEFAULT_PROFILES[0];
            const target = migrated.find((p: SaerProfile) => p.id === 'main-library') || migrated[0];
            if (target) {
              const existingIds = new Set(target.items.map((it: SaerButton) => it.id));
              defaultMain.items.forEach((ex) => {
                if (v7Ids.includes(ex.id) && !existingIds.has(ex.id)) {
                  target.items.push(ex);
                }
              });
              target.items = target.items.map((it: SaerButton) =>
                it.id === 'm-nul' && !it.modifiers
                  ? {
                      ...it,
                      description:
                        '3D Null строго по центру и длительности компа · Shift: центр слоёв · Alt: орбита камеры',
                      modifiers: {
                        shift: { label: 'Null по слоям', value: 'nulSel' },
                        alt: { label: 'Null камеры', value: 'nulCam' },
                      },
                    }
                  : it
              );
            }
            localStorage.setItem(TOOLS_V7_MIGRATED_KEY, '1');
          }
          if (!localStorage.getItem(TOOLS_V8_MIGRATED_KEY)) {
            const v8Ids = ['m-easecopy', 'm-textbox', 'm-crop', 'm-solo'];
            const defaultMain = DEFAULT_PROFILES[0];
            const target = migrated.find((p: SaerProfile) => p.id === 'main-library') || migrated[0];
            if (target) {
              const existingIds = new Set(target.items.map((it: SaerButton) => it.id));
              defaultMain.items.forEach((ex) => {
                if (v8Ids.includes(ex.id) && !existingIds.has(ex.id)) {
                  target.items.push(ex);
                }
              });
            }
            localStorage.setItem(TOOLS_V8_MIGRATED_KEY, '1');
          }
          if (!localStorage.getItem(TOOLS_V10_MIGRATED_KEY)) {
            migrated.forEach((p: SaerProfile) => {
              p.items = (p.items || []).map((it: SaerButton) =>
                it.id === 'm-nul'
                  ? {
                      ...it,
                      description:
                        '3D Null строго по центру и длительности компа · Shift: центр слоёв · Alt / Ctrl: орбита камеры',
                      modifiers: {
                        ...(it.modifiers || {}),
                        shift: it.modifiers?.shift || { label: 'Null по слоям', value: 'nulSel' },
                        alt: it.modifiers?.alt || { label: 'Null камеры', value: 'nulCam' },
                        ctrl: it.modifiers?.ctrl || { label: 'Орбита камеры', value: 'nulCam' },
                      },
                    }
                  : it
              );
            });
            localStorage.setItem(TOOLS_V10_MIGRATED_KEY, '1');
          }
          if (!localStorage.getItem(TOOLS_V11_CLEAN_KEY)) {
            const junkIds = new Set([
              'm-mb',
              'm-solo',
              'm-3d',
              'm-sep',
              'm-workarea',
              'm-split',
              'm-crop',
              'm-dup',
              'm-zdepth',
              'm-12fps',
            ]);
            const target = migrated.find((p: SaerProfile) => p.id === 'main-library') || migrated[0];
            if (target) {
              target.items = target.items
                .filter((it: SaerButton) => !junkIds.has(it.id))
                .map((it: SaerButton) =>
                  it.id === 'm-pre-each'
                    ? {
                        ...it,
                        description:
                          'По одному · Shift: вместе · Alt: дубликат прекомпоза · Ctrl: распаковать',
                        modifiers: {
                          ...(it.modifiers || {}),
                          shift: it.modifiers?.shift || { label: 'Прекомпоз вместе', value: 'preAll' },
                          alt: it.modifiers?.alt || { label: 'Дубликат компа', value: 'dup' },
                          ctrl: it.modifiers?.ctrl || { label: 'Распаковать', value: 'unPrecomp' },
                        },
                      }
                    : it
                );
              const existingIds = new Set(target.items.map((it: SaerButton) => it.id));
              const addIds = ['m-keys', 'm-align', 'm-tile', 'm-frame'];
              DEFAULT_PROFILES[0].items.forEach((ex) => {
                if (addIds.includes(ex.id) && !existingIds.has(ex.id)) {
                  target.items.push(ex);
                }
              });
            }
            localStorage.setItem(TOOLS_V11_CLEAN_KEY, '1');
          }
          return migrated;
        }
      }
      localStorage.setItem(EXTRAS_MIGRATED_KEY, '1');
      localStorage.setItem(CLEAN_MIGRATED_KEY, '1');
      localStorage.setItem(TOOLS_V7_MIGRATED_KEY, '1');
      localStorage.setItem(TOOLS_V8_MIGRATED_KEY, '1');
      localStorage.setItem(TOOLS_V10_MIGRATED_KEY, '1');
      localStorage.setItem(TOOLS_V11_CLEAN_KEY, '1');
    } catch {
      // ignore storage errors
    }
    return DEFAULT_PROFILES;
  });

  const [activeProfileId, setActiveProfileId] = useState<string>(() => {
    try {
      const saved = localStorage.getItem(ACTIVE_PROFILE_KEY);
      if (saved) return saved;
    } catch {
      // ignore
    }
    return DEFAULT_PROFILES[0].id;
  });

  const [comp, setComp] = useState<SimCompState>(INITIAL_COMP_STATE);
  const [logs, setLogs] = useState<ExecutionLogEntry[]>([]);
  const [statusMessage, setStatusMessage] = useState('Saer Panel готов · ПКМ по пустому месту: профили');
  const [statusOk, setStatusOk] = useState(true);
  const [downloading, setDownloading] = useState(false);

  const [editingButton, setEditingButton] = useState<SaerButton | null>(null);
  const saerInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(profiles));
      localStorage.setItem(ACTIVE_PROFILE_KEY, activeProfileId);
      localStorage.setItem(LANG_KEY, lang);
    } catch {
      // ignore quota errors
    }
  }, [profiles, activeProfileId, lang]);

  const activeProfile = useMemo(
    () => profiles.find((p) => p.id === activeProfileId) || profiles[0],
    [profiles, activeProfileId]
  );

  const handleRunButton = useCallback(
    (button: SaerButton, modifier: ModifierKeyName | 'base') => {
      const res = executeSimulatedAction(comp, button, modifier, activeProfile.name);
      setComp(res.nextComp);
      setStatusMessage(res.message);
      setStatusOk(res.ok);

      const now = new Date();
      const ts = now.toTimeString().slice(0, 8);
      setLogs((prev) => [
        {
          id: `log_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
          timestamp: ts,
          buttonName:
            modifier === 'base'
              ? button.name
              : `${button.name} [${modifier.toUpperCase()}]`,
          modifierUsed: modifier,
          callCode: res.callCode,
          result: res.ok ? 'ok' : res.message,
          ok: res.ok,
        },
        ...prev.slice(0, 29),
      ]);
    },
    [comp, activeProfile.name]
  );

  // Windows layout-independent Bind Listener (for both client switch binds and button binds)
  useEffect(() => {
    if (section !== 'panel') return;
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (['Control', 'Alt', 'Shift', 'Meta', 'AltGraph'].includes(e.key)) return;

      // 1. Check client profile switch bind
      const targetProfile = profiles.find((p) =>
        matchesWindowsBind(e, p.switchBind, p.switchBindCode)
      );
      if (targetProfile) {
        e.preventDefault();
        setActiveProfileId(targetProfile.id);
        setStatusMessage(`Клиент: ${targetProfile.name} (${targetProfile.switchBind})`);
        setStatusOk(true);
        return;
      }

      // 2. Check active profile button binds
      const matchedBtn = activeProfile.items.find((it) =>
        matchesWindowsBind(e, it.hotkey, it.hotkeyCode)
      );
      if (matchedBtn) {
        e.preventDefault();
        handleRunButton(matchedBtn, 'base');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [section, profiles, activeProfile.items, handleRunButton]);

  const handleSaveButton = (btn: SaerButton, targetProfileId?: string) => {
    const destId = targetProfileId || activeProfile.id;
    const destProf = profiles.find((p) => p.id === destId) || activeProfile;
    setProfiles((prev) =>
      prev.map((p) => {
        if (p.id !== destId) return p;
        const exists = p.items.some((x) => x.id === btn.id);
        return {
          ...p,
          items: exists
            ? p.items.map((x) => (x.id === btn.id ? btn : x))
            : [btn, ...p.items],
        };
      })
    );
    if (destId !== activeProfile.id) {
      setActiveProfileId(destId);
    }
    setEditingButton(btn);
    setStatusMessage(`Сохранено «${btn.name}» в библиотеку «${destProf.name}»`);
    setStatusOk(true);
  };

  const handleDeleteButton = (buttonId: string) => {
    setProfiles((prev) =>
      prev.map((p) =>
        p.id === activeProfile.id
          ? { ...p, items: p.items.filter((x) => x.id !== buttonId) }
          : p
      )
    );
    setStatusMessage('Кнопка удалена');
    setStatusOk(true);
  };

  const handleReorderButtons = (fromIndex: number, toIndex: number) => {
    setProfiles((prev) =>
      prev.map((p) => {
        if (p.id !== activeProfile.id) return p;
        const nextItems = [...p.items];
        const [moved] = nextItems.splice(fromIndex, 1);
        nextItems.splice(toIndex, 0, moved);
        return { ...p, items: nextItems };
      })
    );
  };

  const handleCreateProfile = (name: string, client?: string, switchBind?: string) => {
    const newProf: SaerProfile = {
      id: `prof_${Date.now()}`,
      name,
      client,
      switchBind,
      switchBindCode: switchBind ? displayBindToCodeBind(switchBind) : undefined,
      bindMode: 'panel',
      description: client ? `Профиль клиента: ${client}` : 'Пользовательский профиль',
      items: [],
    };
    setProfiles((prev) => [...prev, newProf]);
    setActiveProfileId(newProf.id);
    setStatusMessage(`Создан профиль: ${name}`);
    setStatusOk(true);
  };

  const handleUpdateProfile = useCallback((updated: SaerProfile) => {
    setProfiles((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
  }, []);

  const handleMergeProfileItems = (sourceProfileId: string) => {
    const src = profiles.find((p) => p.id === sourceProfileId);
    if (!src) return;
    setProfiles((prev) =>
      prev.map((p) => {
        if (p.id !== activeProfile.id) return p;
        const cloned = src.items.map((it, idx) => ({
          ...it,
          id: `${it.id}_m_${Date.now()}_${idx}`,
        }));
        return { ...p, items: [...p.items, ...cloned] };
      })
    );
    setStatusMessage(`Добавлено ${src.items.length} кнопок из «${src.name}»`);
    setStatusOk(true);
  };

  const handleCopyButtonToProfile = (button: SaerButton, targetProfileId: string) => {
    const dest = profiles.find((p) => p.id === targetProfileId);
    if (!dest) return;
    const cloned: SaerButton = {
      ...button,
      id: `${button.id}_cp_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
    };
    setProfiles((prev) =>
      prev.map((p) => (p.id === targetProfileId ? { ...p, items: [...p.items, cloned] } : p))
    );
    setStatusMessage(`Кнопка «${button.name}» добавлена в «${dest.name}»`);
    setStatusOk(true);
  };

  const handleTransferButtons = (
    buttonIds: string[],
    fromProfileId: string,
    toProfileId: string,
    mode: 'copy' | 'move',
    newLibraryName?: string
  ) => {
    if (buttonIds.length === 0) return;
    const src = profiles.find((p) => p.id === fromProfileId);
    if (!src) return;
    const idSet = new Set(buttonIds);
    const chosen = src.items.filter((it) => idSet.has(it.id));
    if (chosen.length === 0) return;

    const clones: SaerButton[] = chosen.map((b, idx) => ({
      ...b,
      id:
        mode === 'move' && toProfileId !== fromProfileId
          ? b.id
          : `${b.id}_tr_${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 5)}`,
    }));

    let destName = '';
    if (newLibraryName && newLibraryName.trim()) {
      const cleanNm = newLibraryName.trim();
      const newProf: SaerProfile = {
        id: `prof_${Date.now()}`,
        name: cleanNm,
        bindMode: 'panel',
        description: 'Пользовательская библиотека',
        items: clones,
      };
      destName = cleanNm;
      setProfiles((prev) => [
        ...prev.map((p) =>
          mode === 'move' && p.id === fromProfileId
            ? { ...p, items: p.items.filter((it) => !idSet.has(it.id)) }
            : p
        ),
        newProf,
      ]);
    } else {
      const dest = profiles.find((p) => p.id === toProfileId);
      if (!dest || dest.id === fromProfileId) return;
      destName = dest.name;
      setProfiles((prev) =>
        prev.map((p) => {
          if (p.id === toProfileId) return { ...p, items: [...p.items, ...clones] };
          if (mode === 'move' && p.id === fromProfileId) {
            return { ...p, items: p.items.filter((it) => !idSet.has(it.id)) };
          }
          return p;
        })
      );
    }

    setStatusMessage(
      `${mode === 'move' ? 'Перенесено' : 'Скопировано'} кнопок: ${chosen.length} → «${destName}»`
    );
    setStatusOk(true);
  };

  const handleDuplicateProfile = (profile: SaerProfile) => {
    const copy: SaerProfile = {
      ...profile,
      id: `prof_${Date.now()}`,
      name: `${profile.name} (Копия)`,
      switchBind: undefined,
      switchBindCode: undefined,
      items: profile.items.map((it) => ({ ...it, id: `${it.id}_c_${Date.now()}` })),
    };
    setProfiles((prev) => [...prev, copy]);
    setActiveProfileId(copy.id);
  };

  const handleDeleteProfile = (id: string) => {
    setProfiles((prev) => {
      const filtered = prev.filter((p) => p.id !== id);
      if (activeProfileId === id && filtered.length > 0) {
        setActiveProfileId(filtered[0].id);
      }
      return filtered;
    });
  };

  const handleImportSaerFile = async (file: File) => {
    try {
      const imported = await parseSaerFile(file);
      setProfiles((prev) => [...prev, imported]);
      setActiveProfileId(imported.id);
      setStatusMessage(`Импортирован профиль: ${imported.name}`);
      setStatusOk(true);
    } catch (err) {
      setStatusMessage(err instanceof Error ? err.message : 'Ошибка импорта .saer');
      setStatusOk(false);
    }
  };

  const handleDownloadZip = async () => {
    setDownloading(true);
    try {
      await downloadSaerPluginZip(profiles);
      setStatusMessage(`Архив ${SAER_ZIP_NAME} скачан`);
      setStatusOk(true);
    } catch {
      setStatusMessage('Ошибка сборки ZIP');
      setStatusOk(false);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="studio-canvas-bg min-h-screen text-[#ECEEF2] flex flex-col">
      <TopBar
        activeSection={section}
        onSelectSection={setSection}
        onDownloadZip={handleDownloadZip}
        downloading={downloading}
        lang={lang}
        onChangeLang={setLang}
      />

      <input
        ref={saerInputRef}
        type="file"
        accept=".saer,.json"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) handleImportSaerFile(f);
          e.target.value = '';
        }}
      />

      <main className="mx-auto w-full max-w-[1440px] flex-1 px-6 py-6">
        {section === 'panel' && (
          <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
            <CepPanelDock
              profiles={profiles}
              activeProfile={activeProfile}
              onSelectProfile={(id) => {
                setActiveProfileId(id);
                const target = profiles.find((p) => p.id === id);
                if (target) setStatusMessage(`Клиент: ${target.name}`);
              }}
              onCreateProfile={(name) => handleCreateProfile(name)}
              onUpdateProfile={handleUpdateProfile}
              onMergeProfileItems={handleMergeProfileItems}
              onCopyButtonToProfile={handleCopyButtonToProfile}
              onTransferButtons={handleTransferButtons}
              onRunButton={handleRunButton}
              onSaveButton={handleSaveButton}
              onDeleteButton={handleDeleteButton}
              onReorderButtons={handleReorderButtons}
              onExportSaer={(prof) => {
                exportProfileAsSaer(prof);
                setStatusMessage(`Экспортирован ${prof.name}.saer`);
                setStatusOk(true);
              }}
              onImportSaerClick={() => saerInputRef.current?.click()}
              onExportAhk={() => {
                exportWindowsAhk(profiles);
                setStatusMessage('Скачан SaerPanel_WinBinds.ahk');
                setStatusOk(true);
              }}
              statusMessage={statusMessage}
              statusOk={statusOk}
              lang={lang}
              onChangeLang={setLang}
            />

            <AeStageSimulator
              comp={comp}
              logs={logs}
              lang={lang}
              onToggleSelectLayer={(layerId, multi) => {
                setComp((prev) => ({
                  ...prev,
                  layers: prev.layers.map((l) => {
                    if (l.id === layerId) return { ...l, selected: multi ? !l.selected : true };
                    return multi ? l : { ...l, selected: false };
                  }),
                }));
              }}
              onSetCurrentTime={(t) => setComp((prev) => ({ ...prev, currentTime: t }))}
              onAddQuickLayer={(kind) => {
                const count = comp.layers.length + 1;
                setComp((prev) => ({
                  ...prev,
                  layers: [
                    {
                      id: `layer_${Date.now()}`,
                      name: kind === 'text' ? `Титр ${count}` : `Шейп ${count}`,
                      kind,
                      selected: true,
                      threeD: false,
                      inPoint: 0,
                      outPoint: prev.duration,
                      markerEnd: kind === 'text' ? 1.2 : null,
                      anchor: [960, 540],
                      position: [960, 540],
                      scale: [100, 100],
                      opacity: 100,
                      effects: [],
                      expressions: [],
                    },
                    ...prev.layers.map((l) => ({ ...l, selected: false })),
                  ],
                }));
              }}
              onResetComp={() => {
                setComp(INITIAL_COMP_STATE);
                setStatusMessage('Тестовая композиция сброшена');
                setStatusOk(true);
              }}
              onMoveEndMarkerToPlayhead={() => {
                setComp((prev) => ({
                  ...prev,
                  layers: prev.layers.map((l) =>
                    l.selected ? { ...l, markerEnd: Number(prev.currentTime.toFixed(2)) } : l
                  ),
                }));
                setStatusMessage(`Маркер «конец» сдвинут на ${comp.currentTime.toFixed(2)}s`);
                setStatusOk(true);
              }}
            />
          </div>
        )}

        {section === 'editor' && (
          <ButtonEditor
            profile={activeProfile}
            profiles={profiles}
            onSelectProfile={(id) => {
              setActiveProfileId(id);
              setEditingButton(null);
            }}
            editingButton={editingButton}
            onSaveButton={handleSaveButton}
            onSelectButtonToEdit={setEditingButton}
            onDeleteButton={handleDeleteButton}
            lang={lang}
          />
        )}

        {section === 'libraries' && (
          <LibrariesManager
            profiles={profiles}
            activeProfileId={activeProfile.id}
            onSelectProfile={(id) => {
              setActiveProfileId(id);
              setSection('panel');
            }}
            onAddButtonToProfile={(id) => {
              setActiveProfileId(id);
              setEditingButton(null);
              setSection('editor');
            }}
            onCreateProfile={handleCreateProfile}
            onUpdateProfile={handleUpdateProfile}
            onMergeProfileItems={handleMergeProfileItems}
            onCopyButtonToProfile={handleCopyButtonToProfile}
            onTransferButtons={handleTransferButtons}
            onDuplicateProfile={handleDuplicateProfile}
            onDeleteProfile={handleDeleteProfile}
            onExportSaer={exportProfileAsSaer}
            onImportSaerFile={handleImportSaerFile}
            onExportAhk={() => exportWindowsAhk(profiles)}
            lang={lang}
          />
        )}

        {section === 'export' && (
          <CodeExporter
            profiles={profiles}
            onDownloadZip={handleDownloadZip}
            downloading={downloading}
            lang={lang}
          />
        )}
      </main>
    </div>
  );
}
