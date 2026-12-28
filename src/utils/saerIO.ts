import JSZip from 'jszip';
import {
  generateCepIndexHtml,
  generateHostJsx,
  generateInstallBat,
  generateInstallMacCommand,
  generateManifestXml,
  generateReadmeTxt,
  generateWindowsAhkScript,
} from '../cep/cepTemplates';
import { SAER_VERSION, SAER_ZIP_NAME } from '../cep/version';
import { SaerPackFile, SaerProfile } from '../types/saer';

export function exportProfileAsSaer(profile: SaerProfile): void {
  const bundle: SaerPackFile = {
    format: 'saer-pack-v2',
    version: SAER_VERSION,
    exportedAt: new Date().toISOString(),
    profile,
  };
  const blob = new Blob([JSON.stringify(bundle, null, 2)], {
    type: 'application/json;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  const safeName = profile.name.replace(/[^\w\u0400-\u04FF-]+/g, '_');
  a.download = `${safeName}.saer`;
  a.click();
  URL.revokeObjectURL(url);
}

export function exportWindowsAhk(profiles: SaerProfile[]): void {
  const ahk = generateWindowsAhkScript(profiles);
  const blob = new Blob([ahk], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'SaerPanel_WinBinds.ahk';
  a.click();
  URL.revokeObjectURL(url);
}

export async function parseSaerFile(file: File): Promise<SaerProfile> {
  const text = await file.text();
  const parsed = JSON.parse(text);
  if (parsed && parsed.profile && parsed.format === 'saer-pack-v2') {
    return {
      ...parsed.profile,
      id: `imp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    };
  }
  if (Array.isArray(parsed)) {
    return {
      id: `imp_${Date.now()}`,
      name: file.name.replace(/\.(saer|json)$/i, ''),
      client: 'Импортированный набор',
      description: 'Импортированный набор кнопок для Saer Panel',
      items: parsed.map((item, idx) => ({
        id: `v1_${idx}_${Date.now()}`,
        name: item.n || item.name || 'Кнопка',
        type: item.t || item.type || 'act',
        value: item.v || item.value || '',
      })),
    };
  }
  throw new Error('Неподдерживаемый формат .saer файла');
}

export async function downloadSaerPluginZip(profiles: SaerProfile[]): Promise<void> {
  const zip = new JSZip();
  zip.file('install.bat', generateInstallBat());
  zip.file('install_mac.command', generateInstallMacCommand(), {
    unixPermissions: '755',
  });
  const root = zip.folder('com.saer.panel');
  if (!root) throw new Error('Ошибка создания архива');

  const csxs = root.folder('CSXS');
  csxs?.file('manifest.xml', generateManifestXml());
  root.file('index.html', generateCepIndexHtml(profiles));
  root.file('host.jsx', generateHostJsx());
  root.file('SaerPanel_WinBinds.ahk', generateWindowsAhkScript(profiles));
  root.file('README_Windows.txt', generateReadmeTxt());

  const packsFolder = root.folder('libraries');
  profiles.forEach((p) => {
    const safeName = p.name.replace(/[^\w\u0400-\u04FF-]+/g, '_');
    const pack: SaerPackFile = {
      format: 'saer-pack-v2',
      version: SAER_VERSION,
      exportedAt: new Date().toISOString(),
      profile: p,
    };
    packsFolder?.file(`${safeName}.saer`, JSON.stringify(pack, null, 2));
  });

  const blob = await zip.generateAsync({
    type: 'blob',
    compression: 'DEFLATE',
    platform: 'UNIX',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = SAER_ZIP_NAME;
  a.click();
  URL.revokeObjectURL(url);
}

export function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const idx = result.indexOf(',');
      resolve(idx >= 0 ? result.slice(idx + 1) : result);
    };
    reader.onerror = () => reject(new Error('Не удалось прочитать файл'));
    reader.readAsDataURL(file);
  });
}
