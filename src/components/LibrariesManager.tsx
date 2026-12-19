import React, { useEffect, useState } from 'react';
import { Check, Copy, Download, FolderPlus, Keyboard, Plus, Trash2, Upload } from 'lucide-react';
import { ACCENT_SWATCHES } from '../data/defaultLibraries';
import { SaerProfile } from '../types/saer';
import { getSaerButtonVisual } from '../utils/saerIcons';
import { displayBindToCodeBind, eventToWindowsBind } from '../utils/winBinds';
import { localizeButtonLabel, localizeProfileName, SaerLang } from '../utils/i18n';

interface LibrariesManagerProps {
  profiles: SaerProfile[];
  activeProfileId: string;
  onSelectProfile: (id: string) => void;
  onAddButtonToProfile: (id: string) => void;
  onCreateProfile: (name: string, client?: string, switchBind?: string) => void;
  onUpdateProfile: (profile: SaerProfile) => void;
  onMergeProfileItems: (sourceProfileId: string) => void;
  onCopyButtonToProfile: (button: SaerProfile['items'][number], targetProfileId: string) => void;
  onTransferButtons: (
    buttonIds: string[],
    fromProfileId: string,
    toProfileId: string,
    mode: 'copy' | 'move',
    newLibraryName?: string
  ) => void;
  onDuplicateProfile: (profile: SaerProfile) => void;
  onDeleteProfile: (id: string) => void;
  onExportSaer: (profile: SaerProfile) => void;
  onImportSaerFile: (file: File) => void;
  onExportAhk: () => void;
  lang: SaerLang;
}

export function LibrariesManager({
  profiles,
  activeProfileId,
  onSelectProfile,
  onAddButtonToProfile,
  onCreateProfile,
  onUpdateProfile,
  onMergeProfileItems,
  onCopyButtonToProfile: _onCopyButtonToProfile,
  onTransferButtons,
  onDuplicateProfile,
  onDeleteProfile,
  onExportSaer,
  onImportSaerFile,
  onExportAhk,
  lang,
}: LibrariesManagerProps) {
  const isEn = lang === 'en';
  const [name, setName] = useState('');
  const [client, setClient] = useState('');
  const [newBind, setNewBind] = useState('');
  const [recordingId, setRecordingId] = useState<string | 'new' | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [pickingLibId, setPickingLibId] = useState<string | null>(null);
  const [pickedIds, setPickedIds] = useState<string[]>([]);
  const [pickTargetId, setPickTargetId] = useState<string>(activeProfileId);
  const activeLibName =
    profiles.find((p) => p.id === activeProfileId)?.name || (isEn ? 'current' : 'текущую');

  useEffect(() => {
    if (!recordingId) return;
    const onKey = (e: KeyboardEvent) => {
      const parsed = eventToWindowsBind(e);
      if (!parsed) return;
      e.preventDefault();
      e.stopPropagation();
      if (recordingId === 'new') {
        setNewBind(parsed.display);
      } else {
        const target = profiles.find((p) => p.id === recordingId);
        if (target) {
          onUpdateProfile({
            ...target,
            switchBind: parsed.display,
            switchBindCode: parsed.codeBind,
          });
        }
      }
      setRecordingId(null);
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [recordingId, profiles, onUpdateProfile]);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onCreateProfile(name.trim(), client.trim() || undefined, newBind.trim() || undefined);
    setName('');
    setClient('');
    setNewBind('');
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragActive(false);
    const file = e.dataTransfer.files?.[0];
    if (file) onImportSaerFile(file);
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Top Create / Import Row (Create Library first for clarity) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <form
          onSubmit={handleCreate}
          className="flex flex-col justify-between gap-4 rounded-xl border border-white/[0.08] bg-[#14171F] p-6 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]"
        >
          <div>
            <h2 className="font-display text-base font-semibold text-[#ECEEF2]">
              {isEn ? 'Create New Library' : 'Создать новую библиотеку'}
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-[#8E96A8]">
              {isEn
                ? 'Libraries let you group separate button sets for different projects or styles.'
                : 'Библиотека — это отдельная папка с кнопками под конкретный проект, задачу или клиента.'}
            </p>
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={isEn ? 'Library name (e.g. YouTube)' : 'Название (напр. Титры / YouTube)'}
              className="rounded-lg border border-white/[0.09] bg-[#0D1016] px-3 py-2 text-xs text-[#ECEEF2] focus:border-[#2680EB] focus:outline-none sm:col-span-2"
            />
            <div className="flex gap-1.5">
              <input
                value={newBind}
                onChange={(e) => setNewBind(e.target.value)}
                placeholder={isEn ? 'Bind (optional)' : 'Хоткей (опц.)'}
                className="w-full rounded-lg border border-white/[0.09] bg-[#0D1016] px-2.5 py-2 font-mono text-xs text-[#ECEEF2] focus:border-[#2680EB] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setRecordingId(recordingId === 'new' ? null : 'new')}
                title={isEn ? 'Press key combination' : 'Записать комбинацию клавиш'}
                className={`rounded-lg border px-2.5 py-2 text-xs cursor-pointer shrink-0 transition-colors ${
                  recordingId === 'new'
                    ? 'border-[#2680EB] bg-[#1473E6] text-white'
                    : 'border-white/[0.1] bg-[#1E222B] text-[#ECEEF2] hover:bg-[#262B36]'
                }`}
              >
                <Keyboard className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
          <div className="flex items-center justify-between gap-3">
            <input
              value={client}
              onChange={(e) => setClient(e.target.value)}
              placeholder={isEn ? 'Short description (optional)' : 'Короткая заметка (необязательно)'}
              className="flex-1 rounded-lg border border-white/[0.09] bg-[#0D1016] px-3 py-2 text-xs text-[#ECEEF2] focus:border-[#2680EB] focus:outline-none"
            />
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#1473E6] px-4 py-2 text-xs font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.2)] hover:bg-[#2680EB] cursor-pointer whitespace-nowrap transition-colors"
            >
              <FolderPlus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{isEn ? 'Create Library' : 'Создать библиотеку'}</span>
            </button>
          </div>
        </form>

        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragActive(true);
          }}
          onDragLeave={() => setDragActive(false)}
          onDrop={handleDrop}
          className={`flex flex-col justify-between gap-4 rounded-xl border border-dashed p-6 transition-colors ${
            dragActive
              ? 'border-[#2680EB] bg-[#1473E6]/10'
              : 'border-white/[0.14] bg-[#14171F] shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]'
          }`}
        >
          <div>
            <h2 className="font-display text-base font-semibold text-[#ECEEF2]">
              {isEn ? 'Load Saved Library (.saer)' : 'Загрузить готовую библиотеку (.saer)'}
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-[#8E96A8]">
              {isEn ? (
                <>
                  Drag & drop a <span className="font-mono text-[#ECEEF2]">.saer</span> file here
                  or pick from your computer.
                </>
              ) : (
                <>
                  Перетащи файл <span className="font-mono text-[#ECEEF2]">.saer</span> сюда или
                  выбери с диска, чтобы добавить чужую или сохранённую библиотеку.
                </>
              )}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex items-center gap-2 rounded-lg bg-[#1473E6] px-4 py-2 text-xs font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.2)] hover:bg-[#2680EB] cursor-pointer transition-colors">
              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{isEn ? 'Choose .saer file' : 'Выбрать .saer файл'}</span>
              <input
                type="file"
                accept=".saer,.json"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) onImportSaerFile(f);
                  e.target.value = '';
                }}
                className="hidden"
              />
            </label>
            <button
              type="button"
              onClick={onExportAhk}
              className="inline-flex items-center gap-2 rounded-lg border border-white/[0.1] bg-[#1E222B] px-3.5 py-2 text-xs font-medium text-[#ECEEF2] hover:bg-[#262B36] cursor-pointer transition-colors"
            >
              <Keyboard className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{isEn ? 'Windows .ahk script' : 'Скачать .ahk хоткеи'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Profiles Grid */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {profiles.map((profile) => {
          const isActive = profile.id === activeProfileId;
          const modCount = profile.items.filter(
            (i) => i.modifiers?.shift || i.modifiers?.alt || i.modifiers?.ctrl
          ).length;
          const hotkeyCount = profile.items.filter((i) => Boolean(i.hotkey)).length;

          return (
            <div
              key={profile.id}
              className={`flex flex-col justify-between gap-4 rounded-xl border p-5 transition-colors shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] ${
                isActive
                  ? 'border-[#2680EB]/60 bg-[#171C28]'
                  : 'border-white/[0.08] bg-[#14171F]'
              }`}
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    {profile.color && (
                      <span
                        className="h-3 w-3 shrink-0 rounded-full ring-1 ring-white/25"
                        style={{ backgroundColor: profile.color }}
                      />
                    )}
                    <h3 className="font-display text-sm font-semibold text-[#ECEEF2] truncate">
                      {localizeProfileName(profile.id, profile.name, lang)}
                    </h3>
                  </div>
                  {isActive && (
                    <span className="text-xs font-medium text-blue-400 shrink-0">
                      {isEn ? 'Active' : 'Активен'}
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] text-[#8E96A8]">
                    {isEn ? 'Color:' : 'Цвет:'}
                  </span>
                  {ACCENT_SWATCHES.map((sw) => (
                    <button
                      key={`libcol_${profile.id}_${sw.id}`}
                      type="button"
                      title={sw.label}
                      onClick={() =>
                        onUpdateProfile({ ...profile, color: sw.hex || undefined })
                      }
                      className={`h-4 w-4 rounded-full border cursor-pointer transition-transform ${
                        (profile.color || '').toLowerCase() === sw.hex.toLowerCase()
                          ? 'scale-110 border-white ring-2 ring-[#2680EB]/60'
                          : 'border-white/[0.18] hover:scale-105'
                      }`}
                      style={{ backgroundColor: sw.hex || '#26282F' }}
                    />
                  ))}
                </div>
                <div className="flex items-center gap-2 text-xs text-[#8B93A7] tabular-nums">
                  <span>
                    {profile.items.length} {isEn ? 'btns' : 'кнопок'}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {modCount} {isEn ? 'mods' : 'с модиф.'}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {hotkeyCount} {isEn ? 'binds' : 'биндов'}
                  </span>
                </div>
                <p className="text-xs leading-relaxed text-[#9CA3AF]">
                  {isEn && profile.id === 'main-library'
                    ? 'Essential everyday tools for fast After Effects motion work.'
                    : profile.description}
                </p>

                {/* Client Bind Choice */}
                <div className="rounded-lg border border-white/[0.07] bg-[#0D1016] p-2.5 space-y-2">
                  <div className="flex items-center justify-between text-[11px] text-[#8E96A8]">
                    <span>{isEn ? 'Shortcut to switch library' : 'Хоткей переключения'}</span>
                    <select
                      value={profile.bindMode || 'panel'}
                      onChange={(e) =>
                        onUpdateProfile({
                          ...profile,
                          bindMode: e.target.value as 'panel' | 'ahk',
                        })
                      }
                      className="rounded border border-white/[0.08] bg-[#14171F] px-1.5 py-0.5 text-[10px] text-[#ECEEF2]"
                    >
                      <option value="panel">{isEn ? 'In AE Panel' : 'В панели AE'}</option>
                      <option value="ahk">Windows AHK</option>
                    </select>
                  </div>
                  <div className="flex gap-1.5">
                    <input
                      value={profile.switchBind || ''}
                      onChange={(e) =>
                        onUpdateProfile({
                          ...profile,
                          switchBind: e.target.value,
                          switchBindCode: displayBindToCodeBind(e.target.value),
                        })
                      }
                      placeholder={isEn ? 'e.g. Ctrl+Shift+1' : 'Например: Ctrl+Shift+1'}
                      className="flex-1 rounded border border-white/[0.08] bg-[#14171F] px-2 py-1 font-mono text-xs text-[#ECEEF2] focus:border-[#2680EB] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setRecordingId(recordingId === profile.id ? null : profile.id)
                      }
                      className={`rounded px-2.5 py-1 text-[11px] font-medium cursor-pointer ${
                        recordingId === profile.id
                          ? 'bg-[#1473E6] text-white'
                          : 'border border-white/[0.08] bg-[#1E222B] text-[#ECEEF2] hover:bg-[#262B36]'
                      }`}
                    >
                      {recordingId === profile.id
                        ? isEn
                          ? 'Press...'
                          : 'Нажми...'
                        : isEn
                          ? 'Record'
                          : 'Записать'}
                    </button>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 border-t border-white/[0.06] pt-3">
                <button
                  type="button"
                  onClick={() => onSelectProfile(profile.id)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium cursor-pointer whitespace-nowrap transition-colors ${
                    isActive
                      ? 'bg-[#1473E6] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.2)]'
                      : 'border border-white/[0.1] bg-[#1E222B] text-[#ECEEF2] hover:bg-[#262B36]'
                  }`}
                >
                  {isActive ? (isEn ? 'Open ✓' : 'Открыта ✓') : isEn ? 'Open' : 'Открыть'}
                </button>
                <button
                  type="button"
                  onClick={() => onAddButtonToProfile(profile.id)}
                  className="inline-flex items-center gap-1 rounded-lg border border-white/[0.1] bg-[#1E222B] px-3 py-1.5 text-xs font-medium text-[#ECEEF2] hover:border-[#2680EB]/60 hover:bg-[#262B36] cursor-pointer whitespace-nowrap"
                >
                  <Plus className="h-3.5 w-3.5 text-[#4B9CF5]" aria-hidden="true" />
                  <span>{isEn ? 'Add button' : 'Добавить кнопку'}</span>
                </button>
                {profiles.length > 1 && profile.items.length > 0 && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        if (pickingLibId === profile.id) {
                          setPickingLibId(null);
                          setPickedIds([]);
                        } else {
                          const other =
                            profiles.find((x) => x.id !== profile.id && x.id === activeProfileId) ||
                            profiles.find((x) => x.id !== profile.id);
                          setPickingLibId(profile.id);
                          setPickedIds([]);
                          if (other) setPickTargetId(other.id);
                        }
                      }}
                      className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium cursor-pointer whitespace-nowrap ${
                        pickingLibId === profile.id
                          ? 'border-[#2680EB] bg-[#1473E6]/20 text-white'
                          : 'border-white/[0.1] bg-[#1E222B] text-[#ECEEF2] hover:bg-[#262B36]'
                      }`}
                    >
                      {isEn ? 'Select & Transfer' : 'Выбрать и кинуть'}
                    </button>
                    {!isActive && (
                      <button
                        type="button"
                        onClick={() => onMergeProfileItems(profile.id)}
                        title={
                          isEn
                            ? `Copy all buttons into "${activeLibName}"`
                            : `Скопировать все кнопки в «${activeLibName}»`
                        }
                        className="rounded-lg border border-white/[0.1] bg-[#1E222B] px-2.5 py-1.5 text-xs font-medium text-[#ECEEF2] hover:bg-[#262B36] cursor-pointer whitespace-nowrap"
                      >
                        {isEn ? 'Copy all' : 'Взять все'}
                      </button>
                    )}
                  </>
                )}
                <button
                  type="button"
                  onClick={() => onExportSaer(profile)}
                  title={isEn ? 'Save library to .saer file' : 'Сохранить библиотеку в файл .saer'}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.1] bg-[#1E222B] px-2.5 py-1.5 text-xs font-medium text-[#ECEEF2] hover:bg-[#262B36] cursor-pointer whitespace-nowrap"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>.saer</span>
                </button>
                <button
                  type="button"
                  onClick={() => onDuplicateProfile(profile)}
                  title={isEn ? 'Duplicate library' : 'Дублировать библиотеку'}
                  className="rounded-lg border border-white/[0.1] bg-[#1E222B] p-1.5 text-[#8B93A7] hover:text-[#ECEEF2] cursor-pointer"
                >
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                {profiles.length > 1 && (
                  <button
                    type="button"
                    onClick={() => onDeleteProfile(profile.id)}
                    title={isEn ? 'Delete profile' : 'Удалить профиль'}
                    className="ml-auto rounded-lg border border-white/[0.08] bg-[#1E222B] p-1.5 text-[#8B93A7] hover:text-rose-400 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>

              {pickingLibId === profile.id && (
                <div className="rounded-lg border border-[#2680EB]/35 bg-[#0D1016] p-3 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#8E96A8]">
                    <span>
                      {isEn ? `Selected: ${pickedIds.length}` : `Выбрано: ${pickedIds.length}`}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setPickedIds(profile.items.map((x) => x.id))}
                        className="rounded border border-white/[0.1] bg-[#181C26] px-2 py-0.5 text-[10.5px] text-[#ECEEF2] hover:border-[#2680EB] cursor-pointer"
                      >
                        {isEn ? 'All' : 'Все'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setPickedIds([])}
                        className="rounded border border-white/[0.1] bg-[#181C26] px-2 py-0.5 text-[10.5px] text-[#8E96A8] hover:text-[#ECEEF2] cursor-pointer"
                      >
                        {isEn ? 'Clear' : 'Снять'}
                      </button>
                    </div>
                  </div>
                  <div className="flex max-h-40 flex-wrap gap-1.5 overflow-y-auto">
                    {profile.items.map((btn) => {
                      const isSel = pickedIds.includes(btn.id);
                      const bv = getSaerButtonVisual(btn.type, btn.value, btn.name, 11, btn.icon, btn.accent);
                      return (
                        <button
                          key={btn.id}
                          type="button"
                          onClick={() =>
                            setPickedIds((prev) =>
                              prev.includes(btn.id)
                                ? prev.filter((x) => x !== btn.id)
                                : [...prev, btn.id]
                            )
                          }
                          className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-[11px] cursor-pointer transition-colors ${
                            isSel
                              ? 'border-[#2680EB] bg-[#1473E6]/30 text-white'
                              : 'border-white/[0.09] bg-[#181C26] text-[#ECEEF2] hover:border-[#2680EB]/60'
                          }`}
                        >
                          <span
                            className={`flex h-3.5 w-3.5 items-center justify-center rounded border ${
                              isSel
                                ? 'border-[#2680EB] bg-[#1473E6] text-white'
                                : 'border-white/[0.2] bg-black/20'
                            }`}
                          >
                            {isSel && <Check className="h-2.5 w-2.5" aria-hidden="true" />}
                          </span>
                          <span style={{ color: bv.color }}>{bv.icon}</span>
                          <span>{localizeButtonLabel(btn.id, 'base', btn.name, lang)}</span>
                        </button>
                      );
                    })}
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 border-t border-white/[0.07] pt-2">
                    <span className="text-[11px] text-[#8E96A8]">
                      {isEn ? 'To:' : 'В библиотеку:'}
                    </span>
                    <select
                      value={pickTargetId}
                      onChange={(e) => setPickTargetId(e.target.value)}
                      className="min-w-[110px] flex-1 rounded border border-white/[0.1] bg-[#14171F] px-2 py-1 text-[11px] text-[#ECEEF2]"
                    >
                      {profiles
                        .filter((t) => t.id !== profile.id)
                        .map((t) => (
                          <option key={t.id} value={t.id}>
                            {localizeProfileName(t.id, t.name, lang)}
                          </option>
                        ))}
                    </select>
                    <button
                      type="button"
                      disabled={pickedIds.length === 0}
                      onClick={() => {
                        onTransferButtons(pickedIds, profile.id, pickTargetId, 'copy');
                        setPickedIds([]);
                      }}
                      className="rounded bg-[#1473E6] px-2.5 py-1 text-[11px] font-medium text-white hover:bg-[#2680EB] disabled:opacity-40 cursor-pointer"
                    >
                      {isEn ? 'Copy →' : 'Копировать →'}
                    </button>
                    <button
                      type="button"
                      disabled={pickedIds.length === 0}
                      onClick={() => {
                        onTransferButtons(pickedIds, profile.id, pickTargetId, 'move');
                        setPickedIds([]);
                      }}
                      className="rounded border border-white/[0.12] bg-[#1E222B] px-2.5 py-1 text-[11px] font-medium text-[#ECEEF2] hover:border-[#2680EB] disabled:opacity-40 cursor-pointer"
                    >
                      {isEn ? 'Move →' : 'Перенести →'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
