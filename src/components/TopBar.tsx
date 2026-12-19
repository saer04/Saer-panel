import { Download, Globe } from 'lucide-react';
import { SaerLang } from '../utils/i18n';

export type AppSection = 'panel' | 'editor' | 'libraries' | 'export';

interface TopBarProps {
  activeSection: AppSection;
  onSelectSection: (section: AppSection) => void;
  onDownloadZip: () => void;
  downloading: boolean;
  lang: SaerLang;
  onChangeLang: (lang: SaerLang) => void;
}

const NAV_ITEMS: { id: AppSection; ru: string; en: string }[] = [
  { id: 'panel', ru: 'Панель', en: 'Panel' },
  { id: 'editor', ru: 'Конструктор кнопок', en: 'Button Builder' },
  { id: 'libraries', ru: 'Библиотеки', en: 'Libraries' },
  { id: 'export', ru: 'Установка в AE', en: 'Install in AE' },
];

export function TopBar({
  activeSection,
  onSelectSection,
  onDownloadZip,
  downloading,
  lang,
  onChangeLang,
}: TopBarProps) {
  const isEn = lang === 'en';
  return (
    <header className="sticky top-0 z-30 border-b border-white/[0.08] bg-[#0C0E13]/88 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-8 px-6 py-3.5">
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            onSelectSection('panel');
          }}
          className="font-display text-lg font-semibold tracking-tight text-[#F3F5F8] transition-opacity hover:opacity-85 whitespace-nowrap shrink-0"
        >
          Saer Panel
        </a>

        <nav
          aria-label={isEn ? 'Sections' : 'Разделы'}
          className="flex items-center gap-7 overflow-x-auto no-scrollbar"
        >
          {NAV_ITEMS.map((item) => {
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectSection(item.id)}
                className={`relative py-1 text-sm font-medium transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2680EB] rounded ${
                  active ? 'text-[#F3F5F8]' : 'text-[#8B93A7] hover:text-[#ECEEF2]'
                }`}
              >
                {isEn ? item.en : item.ru}
                <span
                  aria-hidden="true"
                  className={`absolute right-0 -bottom-[15px] left-0 h-[2px] rounded-full bg-[#2680EB] transition-opacity duration-150 ${
                    active ? 'opacity-100' : 'opacity-0'
                  }`}
                />
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => onChangeLang(isEn ? 'ru' : 'en')}
            title={isEn ? 'Switch to Russian' : 'Переключить на English'}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.09] bg-[#14171F] px-3 py-2 text-xs font-mono font-semibold text-[#D6DCE8] transition-colors hover:border-white/[0.18] hover:bg-[#1B1F2A] hover:text-white cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2680EB]"
          >
            <Globe className="h-3.5 w-3.5 text-[#4B9CF5]" aria-hidden="true" />
            <span>{isEn ? 'EN' : 'RU'}</span>
          </button>

          <button
            type="button"
            onClick={onDownloadZip}
            disabled={downloading}
            className="inline-flex items-center gap-2 rounded-lg bg-[#1473E6] px-4 py-2 text-xs font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.2),0_2px_10px_rgba(20,115,230,0.3)] transition-all duration-150 hover:bg-[#2680EB] active:scale-[0.985] disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4B9CF5]"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              {downloading
                ? isEn
                  ? 'Building...'
                  : 'Сборка...'
                : isEn
                  ? 'Download Saer Panel .zip'
                  : 'Скачать Saer Panel .zip'}
            </span>
          </button>
        </div>
      </div>
    </header>
  );
}
