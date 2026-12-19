import React from 'react';
import {
  Activity,
  AlignCenter,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Bookmark,
  Box,
  Camera,
  Code2,
  Contrast,
  Copy,
  Crosshair,
  Eraser,
  Eye,
  Film,
  Flame,
  FlipHorizontal2,
  FolderCheck,
  Grid2x2,
  Heart,
  ImageDown,
  Layers,
  Lock,
  Maximize2,
  Move,
  ArrowLeftRight,
  PackageOpen,
  Repeat,
  RotateCcw,
  Scissors,
  Sliders,
  Sparkles,
  Spline,
  Split,
  Square,
  Star,
  Sun,
  Terminal,
  TrendingUp,
  Type,
  Video,
  Wand2,
  Wind,
  Zap,
} from 'lucide-react';
import type { CSSProperties } from 'react';
import { SaerColorStyle, SaerItemType } from '../types/saer';

export function hexToRgba(hex: string, alpha: number): string {
  const clean = (hex || '').replace('#', '').trim();
  if (!/^[0-9a-f]{3}([0-9a-f]{3})?$/i.test(clean)) return '';
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function getButtonAccentCardStyle(
  accent?: string,
  colorStyle: SaerColorStyle = 'tint'
): CSSProperties {
  if (!accent) return {};
  if (colorStyle === 'bar') return {};
  if (colorStyle === 'fill') {
    const bg = hexToRgba(accent, 0.32);
    const borderColor = hexToRgba(accent, 0.72);
    return bg ? { backgroundColor: bg, borderColor } : {};
  }
  const bg = hexToRgba(accent, 0.15);
  const borderColor = hexToRgba(accent, 0.44);
  return bg ? { backgroundColor: bg, borderColor } : {};
}

export function renderSaerIconById(iconId: string, sizePx = 14): React.ReactNode | null {
  const props = { size: sizePx, strokeWidth: 2.1, className: 'shrink-0' };
  switch (iconId) {
    case 'sparkles':
      return <Sparkles {...props} />;
    case 'sun':
      return <Sun {...props} />;
    case 'zap':
      return <Zap {...props} />;
    case 'flame':
      return <Flame {...props} />;
    case 'star':
      return <Star {...props} />;
    case 'heart':
      return <Heart {...props} />;
    case 'spline':
      return <Spline {...props} />;
    case 'activity':
      return <Activity {...props} />;
    case 'trending':
      return <TrendingUp {...props} />;
    case 'sliders':
      return <Sliders {...props} />;
    case 'camera':
      return <Camera {...props} />;
    case 'video':
      return <Video {...props} />;
    case 'film':
      return <Film {...props} />;
    case 'layers':
      return <Layers {...props} />;
    case 'box':
      return <Box {...props} />;
    case 'move':
      return <Move {...props} />;
    case 'crosshair':
      return <Crosshair {...props} />;
    case 'maximize':
      return <Maximize2 {...props} />;
    case 'scissors':
      return <Scissors {...props} />;
    case 'copy':
      return <Copy {...props} />;
    case 'repeat':
      return <Repeat {...props} />;
    case 'rotate':
      return <RotateCcw {...props} />;
    case 'flip':
      return <FlipHorizontal2 {...props} />;
    case 'align':
      return <AlignCenter {...props} />;
    case 'grid':
      return <Grid2x2 {...props} />;
    case 'type':
      return <Type {...props} />;
    case 'square':
      return <Square {...props} />;
    case 'contrast':
      return <Contrast {...props} />;
    case 'wand':
      return <Wand2 {...props} />;
    case 'eraser':
      return <Eraser {...props} />;
    case 'image':
      return <ImageDown {...props} />;
    case 'folder':
      return <FolderCheck {...props} />;
    case 'terminal':
      return <Terminal {...props} />;
    case 'eye':
      return <Eye {...props} />;
    case 'lock':
      return <Lock {...props} />;
    case 'bookmark':
      return <Bookmark {...props} />;
    default:
      return null;
  }
}

function getAutoSaerButtonVisual(
  type: SaerItemType,
  value: string,
  name: string,
  sizePx = 14
): { icon: React.ReactNode; color: string; bg: string } {
  const cls = 'shrink-0';
  const props = { size: sizePx, strokeWidth: 2.1, className: cls };
  const valLow = (value || '').toLowerCase();
  const nameLow = (name || '').toLowerCase();

  if (type === 'solid') {
    return {
      icon: <Square {...props} fill={value || '#f472b6'} />,
      color: value === '#000000' ? '#cbd5e1' : value || '#f472b6',
      bg: 'rgba(255,255,255,0.08)',
    };
  }
  if (valLow.includes('wiggle')) {
    return { icon: <Activity {...props} />, color: '#34d399', bg: 'rgba(52,211,153,0.14)' };
  }
  if (valLow.includes('bounce') || valLow.includes('tasty')) {
    return { icon: <TrendingUp {...props} />, color: '#4ade80', bg: 'rgba(74,222,128,0.14)' };
  }
  if (valLow.startsWith('ease')) {
    return { icon: <Spline {...props} />, color: '#fbbf24', bg: 'rgba(251,191,36,0.14)' };
  }
  if (valLow.startsWith('stagger')) {
    return { icon: <Sliders {...props} />, color: '#fb923c', bg: 'rgba(251,146,60,0.14)' };
  }
  if (valLow === 'echoup' || valLow === 'echouplong') {
    return { icon: <ArrowUp {...props} />, color: '#38bdf8', bg: 'rgba(56,189,248,0.15)' };
  }
  if (valLow === 'echodown') {
    return { icon: <ArrowDown {...props} />, color: '#38bdf8', bg: 'rgba(56,189,248,0.15)' };
  }
  if (valLow === 'echoright') {
    return { icon: <ArrowRight {...props} />, color: '#38bdf8', bg: 'rgba(56,189,248,0.15)' };
  }
  if (valLow === 'echoleft') {
    return { icon: <ArrowLeft {...props} />, color: '#38bdf8', bg: 'rgba(56,189,248,0.15)' };
  }
  if (valLow.includes('flicker')) {
    return { icon: <Zap {...props} />, color: '#22d3ee', bg: 'rgba(34,211,238,0.15)' };
  }
  if (valLow.startsWith('marker')) {
    return { icon: <Bookmark {...props} />, color: '#fb7185', bg: 'rgba(251,113,133,0.15)' };
  }
  if (valLow === 'cam' || valLow === 'camdof') {
    return { icon: <Camera {...props} />, color: '#f59e0b', bg: 'rgba(245,158,11,0.15)' };
  }
  if (valLow === 'adj' || valLow === 'adjfull') {
    return { icon: <Contrast {...props} />, color: '#c084fc', bg: 'rgba(192,132,252,0.15)' };
  }
  if (valLow === 'preeach' || valLow === 'preall') {
    return { icon: <Layers {...props} />, color: '#fb923c', bg: 'rgba(251,146,60,0.15)' };
  }
  if (valLow === 'dup') {
    return { icon: <Copy {...props} />, color: '#fdba74', bg: 'rgba(253,186,116,0.14)' };
  }
  if (valLow === 'nul' || valLow === 'nulsel' || valLow === 'nulcam') {
    return { icon: <Move {...props} />, color: '#facc15', bg: 'rgba(250,204,21,0.14)' };
  }
  if (valLow === 'toggle3d' || valLow === 'switchadv3d' || valLow === 'switchclassic3d') {
    return { icon: <Box {...props} />, color: '#2dd4bf', bg: 'rgba(45,212,191,0.15)' };
  }
  if (valLow === 'resettx') {
    return { icon: <RotateCcw {...props} />, color: '#fb7185', bg: 'rgba(251,113,133,0.15)' };
  }
  if (valLow === 'workarea' || valLow === 'workareareset') {
    return { icon: <Maximize2 {...props} />, color: '#38bdf8', bg: 'rgba(56,189,248,0.15)' };
  }
  if (valLow === 'split') {
    return { icon: <Scissors {...props} />, color: '#f472b6', bg: 'rgba(244,114,182,0.15)' };
  }
  if (valLow === 'textbox') {
    return { icon: <Square {...props} />, color: '#38bdf8', bg: 'rgba(56,189,248,0.15)' };
  }
  if (valLow === 'trackmatte' || valLow === 'trackmatteinv') {
    return { icon: <Contrast {...props} />, color: '#f472b6', bg: 'rgba(244,114,182,0.15)' };
  }
  if (valLow === 'cropprecomp') {
    return { icon: <Scissors {...props} />, color: '#fb923c', bg: 'rgba(251,146,60,0.15)' };
  }
  if (valLow === 'unprecomp') {
    return { icon: <PackageOpen {...props} />, color: '#fdba74', bg: 'rgba(253,186,116,0.15)' };
  }
  if (valLow === 'addrender') {
    return { icon: <Video {...props} />, color: '#34d399', bg: 'rgba(52,211,153,0.15)' };
  }
  if (valLow === 'togglesolo') {
    return { icon: <Eye {...props} />, color: '#facc15', bg: 'rgba(250,204,21,0.15)' };
  }
  if (valLow === 'togglelock') {
    return { icon: <Lock {...props} />, color: '#94a3b8', bg: 'rgba(148,163,184,0.16)' };
  }
  if (valLow === 'reverselayer') {
    return { icon: <RotateCcw {...props} />, color: '#c084fc', bg: 'rgba(192,132,252,0.15)' };
  }
  if (valLow === 'flip' || valLow === 'flipy') {
    return { icon: <FlipHorizontal2 {...props} />, color: '#2dd4bf', bg: 'rgba(45,212,191,0.14)' };
  }
  if (valLow.startsWith('anchor')) {
    return { icon: <Crosshair {...props} />, color: '#fbbf24', bg: 'rgba(251,191,36,0.14)' };
  }
  if (valLow === 'center') {
    return { icon: <AlignCenter {...props} />, color: '#60a5fa', bg: 'rgba(96,165,250,0.14)' };
  }
  if (valLow === 'noexpr') {
    return { icon: <Eraser {...props} />, color: '#f87171', bg: 'rgba(248,113,113,0.14)' };
  }
  if (valLow.includes('posterize') || nameLow.includes('fps')) {
    return { icon: <Film {...props} />, color: '#a78bfa', bg: 'rgba(167,139,250,0.15)' };
  }
  if (valLow.includes('glow') || nameLow.includes('glow')) {
    return { icon: <Sun {...props} />, color: '#60a5fa', bg: 'rgba(96,165,250,0.16)' };
  }
  if (valLow.includes('shadow')) {
    return { icon: <Wand2 {...props} />, color: '#c084fc', bg: 'rgba(192,132,252,0.15)' };
  }
  if (valLow.includes('loopout')) {
    return { icon: <Repeat {...props} />, color: '#34d399', bg: 'rgba(52,211,153,0.15)' };
  }
  if (valLow === 'snapstart' || valLow === 'trimin' || valLow === 'trimout') {
    return { icon: <Scissors {...props} />, color: '#fb923c', bg: 'rgba(251,146,60,0.15)' };
  }
  if (valLow.startsWith('fade')) {
    return { icon: <Contrast {...props} />, color: '#38bdf8', bg: 'rgba(56,189,248,0.15)' };
  }
  if (valLow.startsWith('fit')) {
    return { icon: <Maximize2 {...props} />, color: '#60a5fa', bg: 'rgba(96,165,250,0.15)' };
  }
  if (valLow === 'togglemb') {
    return { icon: <Wind {...props} />, color: '#22d3ee', bg: 'rgba(34,211,238,0.15)' };
  }
  if (valLow === 'sepdim') {
    return { icon: <Split {...props} />, color: '#facc15', bg: 'rgba(250,204,21,0.15)' };
  }
  if (valLow === 'mirrorkeys' || valLow === 'clonekeys' || valLow === 'overshootpop') {
    return { icon: <ArrowLeftRight {...props} />, color: '#fbbf24', bg: 'rgba(251,191,36,0.15)' };
  }
  if (valLow.startsWith('motiontile')) {
    return { icon: <Grid2x2 {...props} />, color: '#a78bfa', bg: 'rgba(167,139,250,0.16)' };
  }
  if (valLow.startsWith('align') || valLow === 'distributex') {
    return { icon: <AlignCenter {...props} />, color: '#38bdf8', bg: 'rgba(56,189,248,0.15)' };
  }
  if (valLow === 'saveframe') {
    return { icon: <ImageDown {...props} />, color: '#34d399', bg: 'rgba(52,211,153,0.15)' };
  }
  if (valLow === 'tidyproject') {
    return { icon: <FolderCheck {...props} />, color: '#60a5fa', bg: 'rgba(96,165,250,0.15)' };
  }

  switch (type) {
    case 'effect':
      return { icon: <Sparkles {...props} />, color: '#a78bfa', bg: 'rgba(167,139,250,0.15)' };
    case 'expr':
      return { icon: <Code2 {...props} />, color: '#4ade80', bg: 'rgba(74,222,128,0.14)' };
    case 'preset':
      return { icon: <Sun {...props} />, color: '#60a5fa', bg: 'rgba(96,165,250,0.15)' };
    case 'textAnim':
      return { icon: <Type {...props} />, color: '#38bdf8', bg: 'rgba(56,189,248,0.15)' };
    case 'precomp':
      return { icon: <Layers {...props} />, color: '#fb923c', bg: 'rgba(251,146,60,0.15)' };
    case 'model3d':
      return { icon: <Box {...props} />, color: '#2dd4bf', bg: 'rgba(45,212,191,0.15)' };
    case 'script':
      return { icon: <Terminal {...props} />, color: '#f59e0b', bg: 'rgba(245,158,11,0.15)' };
    default:
      return { icon: <Zap {...props} />, color: '#f59e42', bg: 'rgba(245,158,66,0.15)' };
  }
}

export function getSaerButtonVisual(
  type: SaerItemType,
  value: string,
  name: string,
  sizePx = 14,
  customIcon?: string,
  customAccent?: string
): { icon: React.ReactNode; color: string; bg: string } {
  const auto = getAutoSaerButtonVisual(type, value, name, sizePx);
  const pickedIcon = customIcon ? renderSaerIconById(customIcon, sizePx) : null;
  const tintedBg = customAccent ? hexToRgba(customAccent, 0.2) : '';
  return {
    icon: pickedIcon || auto.icon,
    color: customAccent || auto.color,
    bg: tintedBg || auto.bg,
  };
}
