import { useMemo, useState } from 'react';
import { Check, Copy, Download } from 'lucide-react';
import {
  generateCepIndexHtml,
  generateHostJsx,
  generateManifestXml,
  generateWindowsAhkScript,
} from '../cep/cepTemplates';
import { SAER_DISPLAY_VERSION, SAER_HOST_VER, SAER_ZIP_NAME } from '../cep/version';
import { SaerProfile } from '../types/saer';
import { SaerLang } from '../utils/i18n';

interface CodeExporterProps {
  profiles: SaerProfile[];
  onDownloadZip: () => void;
  downloading: boolean;
  lang: SaerLang;
}

type CodeTab = 'host' | 'html' | 'manifest' | 'ahk';

export function CodeExporter({ profiles, onDownloadZip, downloading, lang }: CodeExporterProps) {
  const isEn = lang === 'en';
  const [tab, setTab] = useState<CodeTab>('host');
  const [copied, setCopied] = useState(false);

  const code = useMemo(() => {
    if (tab === 'host') return generateHostJsx();
    if (tab === 'manifest') return generateManifestXml();
    if (tab === 'ahk') return generateWindowsAhkScript(profiles);
    return generateCepIndexHtml(profiles);
  }, [tab, profiles]);

  const fileName =
    tab === 'host'
      ? 'host.jsx'
      : tab === 'manifest'
        ? 'CSXS/manifest.xml'
        : tab === 'ahk'
          ? 'SaerPanel_WinBinds.ahk'
          : 'index.html';

  const handleCopy = async () => {
    await navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Install Guide */}
      <div className="lg:col-span-4 flex flex-col gap-4">
        <div className="rounded-xl border border-white/[0.08] bg-[#14171F] p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-base font-semibold text-[#F0F2F7]">
              {isEn
                ? 'Ready-to-use Saer Panel for Windows'
                : 'Готовый плагин Saer Panel для Windows'}
            </h2>
            <span className="shrink-0 font-mono text-[11px] text-[#4B9CF5]">
              {SAER_DISPLAY_VERSION} · #{SAER_HOST_VER}
            </span>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-[#9CA3AF]">
            {isEn ? (
              <>
                Archive includes <span className="font-mono text-[#ECEEF2]">host.jsx</span>,{' '}
                <span className="font-mono text-[#ECEEF2]">index.html</span> (with built-in button
                builder, RU/EN language switcher & unfocused Shift/Alt/Ctrl detection),{' '}
                <span className="font-mono text-[#ECEEF2]">CSXS/manifest.xml</span>,{' '}
                <span className="font-mono text-[#ECEEF2]">SaerPanel_WinBinds.ahk</span> and{' '}
                <span className="font-mono text-[#ECEEF2]">libraries/*.saer</span>.
              </>
            ) : (
              <>
                Архив включает <span className="font-mono text-[#ECEEF2]">host.jsx</span>,{' '}
                <span className="font-mono text-[#ECEEF2]">index.html</span> (со встроенным
                конструктором кнопок, RU/EN и Shift/Alt/Ctrl без фокуса панели),{' '}
                <span className="font-mono text-[#ECEEF2]">CSXS/manifest.xml</span>, скрипт{' '}
                <span className="font-mono text-[#ECEEF2]">SaerPanel_WinBinds.ahk</span> и папку{' '}
                <span className="font-mono text-[#ECEEF2]">libraries/*.saer</span>.
              </>
            )}
          </p>

          <button
            type="button"
            onClick={onDownloadZip}
            disabled={downloading}
            className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#1473E6] px-4 py-2.5 text-xs font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.2),0_2px_10px_rgba(20,115,230,0.28)] transition-all duration-150 hover:bg-[#2680EB] active:scale-[0.985] disabled:opacity-60 cursor-pointer"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>
              {downloading
                ? isEn
                  ? 'Building archive...'
                  : 'Сборка архива...'
                : isEn
                  ? `Download ${SAER_ZIP_NAME}`
                  : `Скачать ${SAER_ZIP_NAME}`}
            </span>
          </button>
        </div>

        <div className="rounded-xl border border-white/[0.08] bg-[#14171F] p-5 text-xs text-[#9CA3AF] shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] space-y-3">
          <h3 className="font-display text-sm font-semibold text-[#F0F2F7]">
            {isEn
              ? 'Install in After Effects (Windows)'
              : 'Установка в After Effects (Windows)'}
          </h3>
          <div>
            <div className="font-medium text-[#ECEEF2]">
              {isEn ? '01. Copy com.saer.panel folder to:' : '01. Скопируйте папку com.saer.panel в:'}
            </div>
            <div className="mt-1 rounded-md border border-white/[0.07] bg-[#0D1016] p-2.5 font-mono text-[11px] text-[#C8CDD8] break-all">
              C:\Program Files (x86)\Common Files\Adobe\CEP\extensions\com.saer.panel
            </div>
          </div>
          <div>
            <div className="font-medium text-[#ECEEF2]">
              {isEn
                ? '02. Enable PlayerDebugMode (PowerShell):'
                : '02. Включите PlayerDebugMode (PowerShell):'}
            </div>
            <div className="mt-1 rounded-md border border-white/[0.07] bg-[#0D1016] p-2.5 font-mono text-[10.5px] text-[#C8CDD8] break-all">
              reg add HKCU\Software\Adobe\CSXS.11 /v PlayerDebugMode /t REG_SZ /d 1 /f
            </div>
          </div>
          <div>
            <div className="font-medium text-[#ECEEF2]">
              {isEn ? '03. Open in After Effects:' : '03. Откройте в After Effects:'}
            </div>
            <div className="mt-1 font-mono text-[11px] text-[#4B9CF5]">
              Window → Extensions → Saer Panel
            </div>
          </div>
          <div>
            <div className="font-medium text-[#ECEEF2]">
              {isEn ? '04. Windows features:' : '04. Оптимизация под Windows:'}
            </div>
            <ul className="mt-1 list-disc space-y-1 pl-4">
              <li>
                {isEn
                  ? 'Shift / Alt / Ctrl modifier clicks work directly via AE keyboardState without focusing the panel first'
                  : 'Клик с Shift / Alt / Ctrl срабатывает сразу без выделения панели (через AE keyboardState)'}
              </li>
              <li>
                {isEn
                  ? 'Layout-independent keybinds (work on any keyboard layout)'
                  : 'Бинды по физическому коду клавиш (работают на RU и EN раскладке)'}
              </li>
              <li>
                {isEn
                  ? 'RU / EN switcher inside panel settings'
                  : 'Переключение языка RU / EN прямо в настройках панели'}
              </li>
            </ul>
          </div>
        </div>
      </div>

      {/* Code Viewer */}
      <div className="lg:col-span-8 flex flex-col rounded-xl border border-white/[0.08] bg-[#14171F] shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] overflow-hidden h-[660px]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.07] bg-[#171B24] px-4 py-2.5">
          <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
            {(
              [
                ['host', 'host.jsx'],
                ['html', 'index.html'],
                ['manifest', 'CSXS/manifest.xml'],
                ['ahk', 'SaerPanel_WinBinds.ahk'],
              ] as [CodeTab, string][]
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={`rounded-md px-3 py-1 font-mono text-xs transition-colors cursor-pointer whitespace-nowrap ${
                  tab === id
                    ? 'bg-[#232938] text-[#F3F5F8]'
                    : 'text-[#8B93A7] hover:text-[#ECEEF2]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.09] bg-[#1C202B] px-3 py-1.5 text-xs font-medium text-[#ECEEF2] transition-colors hover:border-white/[0.18] hover:bg-[#232836] cursor-pointer whitespace-nowrap"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                <span>{isEn ? 'Copied' : 'Скопировано'}</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{isEn ? `Copy ${fileName}` : `Копировать ${fileName}`}</span>
              </>
            )}
          </button>
        </div>

        <pre className="flex-1 overflow-auto bg-[#0D1016]/60 p-4 font-mono text-[11.5px] leading-relaxed text-[#C8CDD8]">
          <code>{code}</code>
        </pre>
      </div>
    </div>
  );
}
