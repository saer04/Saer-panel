import { useEffect, useState } from 'react';
import { Box, Flag, Layers, Pause, Play, Plus, RotateCcw, Terminal, Type } from 'lucide-react';
import { ExecutionLogEntry, SimCompState } from '../types/saer';
import { SaerLang } from '../utils/i18n';

interface AeStageSimulatorProps {
  comp: SimCompState;
  logs: ExecutionLogEntry[];
  lang: SaerLang;
  onToggleSelectLayer: (layerId: string, multi: boolean) => void;
  onSetCurrentTime: (t: number) => void;
  onAddQuickLayer: (kind: 'text' | 'shape') => void;
  onResetComp: () => void;
  onMoveEndMarkerToPlayhead: () => void;
}

export function AeStageSimulator({
  comp,
  logs,
  lang,
  onToggleSelectLayer,
  onSetCurrentTime,
  onAddQuickLayer,
  onResetComp,
  onMoveEndMarkerToPlayhead,
}: AeStageSimulatorProps) {
  const isEn = lang === 'en';
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    if (!playing) return;
    let last = performance.now();
    let raf = 0;
    const step = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      const nextT = comp.currentTime + dt;
      onSetCurrentTime(nextT > comp.duration ? 0 : Number(nextT.toFixed(2)));
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [playing, comp.currentTime, comp.duration, onSetCurrentTime]);

  const bgLayer = [...comp.layers].reverse().find((l) => l.kind === 'solid');
  const textLayer = comp.layers.find((l) => l.kind === 'text');
  const model3dLayer = comp.layers.find((l) => l.kind === 'model3d');
  const precompLayer = comp.layers.find((l) => l.kind === 'comp');
  const camLayer = comp.layers.find((l) => l.kind === 'camera');

  const endMarker = textLayer?.markerEnd ?? 0.7;
  const hasWiggle = Boolean(textLayer?.expressions.some((e) => e.toLowerCase().includes('wiggle')));
  const hasBounce = Boolean(textLayer?.expressions.some((e) => e.toLowerCase().includes('bounce')));
  const hasShadow = Boolean(textLayer?.effects.some((e) => e.toLowerCase().includes('shadow')));
  const hasGlow = Boolean(textLayer?.effects.some((e) => e.toLowerCase().includes('glow')));
  const has12Fps = Boolean(textLayer?.effects.some((e) => e.toLowerCase().includes('12fps') || e.toLowerCase().includes('posterize')));

  const evalTime = has12Fps ? Math.floor(comp.currentTime * 12) / 12 : comp.currentTime;
  const wiggleX = hasWiggle ? Math.sin(evalTime * 18) * 10 : 0;
  const wiggleY = hasWiggle ? Math.cos(evalTime * 14) * 7 : 0;
  const bounceScale = hasBounce ? 1 + Math.sin(evalTime * 16) * 0.06 * Math.exp(-evalTime * 0.4) : 1;

  const isFlickerActive =
    textLayer?.textAnimation === 'flickerText' &&
    evalTime <= endMarker;
  const flickerVisible = !isFlickerActive || Math.sin(evalTime * 47) > -0.15;

  const echoDirection = textLayer?.textAnimation?.startsWith('echo')
    ? textLayer.textAnimation
    : null;
  const echoProgress = echoDirection ? Math.min(1, evalTime / Math.max(0.1, endMarker)) : 1;

  const latestLog = logs[0];

  return (
    <div className="flex flex-1 flex-col gap-4 min-w-0">
      {/* Composition Viewport Card */}
      <div className="flex flex-col rounded-xl border border-white/[0.08] bg-[#14171F] shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.07] bg-[#171B24] px-4 py-2.5">
          <div className="flex items-center gap-2 text-xs text-[#8B93A7]">
            <span className="font-display font-semibold text-[#F0F2F7]">{comp.name}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              {comp.width}×{comp.height}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{has12Fps ? '12' : comp.fps} fps</span>
            <span aria-hidden="true">·</span>
            <span
              className={`font-medium ${
                comp.renderer === 'Advanced 3D' ? 'text-teal-400' : 'text-[#8B93A7]'
              }`}
            >
              {comp.renderer}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPlaying((p) => !p)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-all duration-150 cursor-pointer whitespace-nowrap ${
                playing
                  ? 'bg-[#1473E6] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.2)]'
                  : 'border border-white/[0.09] bg-[#1C202B] text-[#ECEEF2] hover:border-white/[0.18] hover:bg-[#232836]'
              }`}
            >
              {playing ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
              <span>{playing ? (isEn ? 'Pause' : 'Пауза') : 'Play'}</span>
            </button>
            <button
              type="button"
              onClick={() => onAddQuickLayer('text')}
              className="inline-flex items-center gap-1 rounded-lg border border-white/[0.09] bg-[#1C202B] px-2.5 py-1.5 text-xs text-[#ECEEF2] transition-colors hover:border-white/[0.18] hover:bg-[#232836] cursor-pointer whitespace-nowrap"
            >
              <Plus className="h-3 w-3" aria-hidden="true" />
              <span>{isEn ? 'Text' : 'Текст'}</span>
            </button>
            <button
              type="button"
              onClick={() => onAddQuickLayer('shape')}
              className="inline-flex items-center gap-1 rounded-lg border border-white/[0.09] bg-[#1C202B] px-2.5 py-1.5 text-xs text-[#ECEEF2] transition-colors hover:border-white/[0.18] hover:bg-[#232836] cursor-pointer whitespace-nowrap"
            >
              <Plus className="h-3 w-3" aria-hidden="true" />
              <span>{isEn ? 'Shape' : 'Шейп'}</span>
            </button>
            <button
              type="button"
              onClick={onResetComp}
              title={isEn ? 'Reset test composition' : 'Сбросить тестовую композицию'}
              className="inline-flex items-center gap-1 rounded-lg border border-white/[0.09] bg-[#1C202B] px-2.5 py-1.5 text-xs text-[#8B93A7] transition-colors hover:border-white/[0.18] hover:text-[#ECEEF2] cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              <span>{isEn ? 'Reset' : 'Сброс'}</span>
            </button>
          </div>
        </div>

        {/* Simulated Composition Screen */}
        <div
          className="relative flex h-[255px] items-center justify-center overflow-hidden border-b border-white/[0.07]"
          style={{
            backgroundColor: bgLayer?.color || '#0A0C10',
            backgroundImage:
              'radial-gradient(circle at 1px 1px, rgba(255,255,255,0.055) 1px, transparent 0)',
            backgroundSize: '20px 20px',
          }}
        >
          {/* AE Safe Area / Center Crosshair Reticle */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-4 rounded border border-white/[0.04]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-1/2 h-6 w-px -translate-x-1/2 -translate-y-1/2 bg-white/[0.07]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-1/2 h-px w-6 -translate-x-1/2 -translate-y-1/2 bg-white/[0.07]"
          />

          {latestLog && (
            <div
              className={`absolute top-3 right-3 rounded-md border px-2.5 py-1 text-[11px] font-medium backdrop-blur-xs ${
                latestLog.ok
                  ? 'border-blue-500/30 bg-[#0F1219]/90 text-blue-300'
                  : 'border-amber-500/30 bg-[#0F1219]/90 text-amber-300'
              }`}
            >
              {latestLog.buttonName}:{' '}
              {latestLog.result === 'ok' ? (isEn ? 'Done' : 'Выполнено') : latestLog.result}
            </div>
          )}

          {camLayer && (
            <div className="absolute top-3 left-3 font-mono text-[11px] text-amber-300/90">
              {camLayer.name} · 3D Active
            </div>
          )}

          {model3dLayer && (
            <div className="absolute right-6 bottom-5 flex items-center gap-2 rounded-lg border border-teal-400/30 bg-[#0F1115]/85 px-3 py-2 text-xs text-teal-300">
              <Box className="h-4 w-4" aria-hidden="true" />
              <span className="font-mono">{model3dLayer.name}</span>
              <span className="text-[#8B93A7]">· Advanced 3D</span>
            </div>
          )}

          {precompLayer && (
            <div className="absolute bottom-5 left-6 flex items-center gap-2 rounded-lg border border-orange-400/30 bg-[#0F1115]/85 px-3 py-2 text-xs text-orange-300">
              <Layers className="h-4 w-4" aria-hidden="true" />
              <span>{precompLayer.name}</span>
            </div>
          )}

          {textLayer ? (
            <div className="relative flex flex-col items-center">
              {echoDirection && (
                <>
                  {[1, 2, 3].map((step) => {
                    const offset = (1 - echoProgress) * step * 14;
                    const tx =
                      echoDirection === 'echoRight'
                        ? -offset
                        : echoDirection === 'echoLeft'
                          ? offset
                          : 0;
                    const ty =
                      echoDirection === 'echoUp'
                        ? offset
                        : echoDirection === 'echoDown'
                          ? -offset
                          : 0;
                    return (
                      <div
                        key={step}
                        aria-hidden="true"
                        style={{
                          transform: `translate(${tx + wiggleX}px, ${ty + wiggleY}px)`,
                          opacity: 0.3 / step,
                        }}
                        className="pointer-events-none absolute font-display text-3xl font-bold tracking-tight text-blue-400 select-none"
                      >
                        {textLayer.name}
                      </div>
                    );
                  })}
                </>
              )}
              <div
                className="font-display text-3xl font-bold tracking-tight transition-opacity duration-75"
                style={{
                  opacity: flickerVisible ? 1 : 0.12,
                  transform: `translate(${wiggleX}px, ${wiggleY}px) scale(${(textLayer.scale[0] / 100) * bounceScale}, ${(textLayer.scale[1] / 100) * bounceScale})`,
                  color: '#F3F5F8',
                  textShadow: [
                    hasShadow ? '0 10px 20px rgba(0,0,0,0.85)' : '',
                    hasGlow ? '0 0 22px rgba(96,165,250,0.85)' : '',
                  ]
                    .filter(Boolean)
                    .join(', '),
                }}
              >
                {textLayer.name}
              </div>
              <div className="mt-2.5 flex flex-wrap items-center justify-center gap-2 font-mono text-[11px] text-[#8B93A7] tabular-nums">
                <span>
                  Anchor: [{textLayer.anchor[0]}, {textLayer.anchor[1]}]
                </span>
                {textLayer.expressions.length > 0 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-emerald-400">{textLayer.expressions.join(', ')}</span>
                  </>
                )}
              </div>
            </div>
          ) : (
            <div className="text-xs text-[#8B93A7]">
              {isEn ? 'Add a text layer to preview' : 'Добавьте текстовый слой для предпросмотра'}
            </div>
          )}
        </div>

        {/* Timeline & Marker Scrubber */}
        <div className="border-b border-white/[0.07] bg-[#11141B] px-4 py-3">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 text-xs">
              <span className="font-mono font-medium text-[#4B9CF5] tabular-nums">
                {comp.currentTime.toFixed(2)}s / {comp.duration.toFixed(1)}s
              </span>
              <button
                type="button"
                onClick={onMoveEndMarkerToPlayhead}
                className="inline-flex items-center gap-1.5 rounded-md border border-white/[0.09] bg-[#1C202B] px-2.5 py-1 text-[11px] text-[#ECEEF2] transition-colors hover:border-white/[0.18] hover:bg-[#232836] cursor-pointer whitespace-nowrap"
              >
                <Flag className="h-3 w-3 text-amber-400" aria-hidden="true" />
                <span>{isEn ? 'Set "end" marker here' : 'Поставить маркер «конец» сюда'}</span>
              </button>
            </div>
            <span className="text-[11px] text-[#8B93A7]">
              {isEn
                ? 'Click a layer to target it with Saer Panel buttons'
                : 'Клик по слою выбирает цель для кнопок Saer Panel'}
            </span>
          </div>

          <input
            type="range"
            min={0}
            max={comp.duration}
            step={0.05}
            value={comp.currentTime}
            onChange={(e) => onSetCurrentTime(Number(e.target.value))}
            aria-label="Таймлайн композиции"
            className="studio-slider mt-2.5 w-full"
          />
        </div>

        {/* Layer Stack Table */}
        <div className="max-h-[200px] overflow-y-auto divide-y divide-white/[0.05]">
          {comp.layers.map((layer, index) => (
            <button
              key={layer.id}
              type="button"
              onClick={(e) => onToggleSelectLayer(layer.id, e.shiftKey || e.ctrlKey || e.metaKey)}
              className={`flex w-full items-center justify-between gap-4 px-4 py-2 text-left text-xs transition-colors duration-100 cursor-pointer ${
                layer.selected
                  ? 'bg-[#1473E6]/18 text-[#F3F5F8]'
                  : 'text-[#C8CDD8] hover:bg-white/[0.035]'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="w-4 font-mono text-[11px] text-[#6B7280] tabular-nums">
                  {index + 1}
                </span>
                {layer.kind === 'text' ? (
                  <Type className="h-3.5 w-3.5 shrink-0 text-sky-400" aria-hidden="true" />
                ) : layer.kind === 'model3d' ? (
                  <Box className="h-3.5 w-3.5 shrink-0 text-teal-400" aria-hidden="true" />
                ) : (
                  <Layers className="h-3.5 w-3.5 shrink-0 text-[#8B93A7]" aria-hidden="true" />
                )}
                <span className="truncate font-medium">{layer.name}</span>
                {layer.parentId && (
                  <span className="text-[11px] text-[#8B93A7] shrink-0">→ Parent</span>
                )}
              </div>

              <div className="flex items-center gap-3 text-[11px] text-[#8B93A7] shrink-0">
                {layer.markerEnd !== null && (
                  <span className="font-mono text-amber-400 tabular-nums">
                    конец: {layer.markerEnd.toFixed(2)}s
                  </span>
                )}
                {layer.effects.length > 0 && (
                  <span className="max-w-[180px] truncate text-violet-300">
                    {layer.effects.join(' · ')}
                  </span>
                )}
                <span className="font-mono tabular-nums">
                  {layer.inPoint.toFixed(1)}–{layer.outPoint.toFixed(1)}s
                </span>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* ExtendScript Call Log */}
      <div className="flex flex-col rounded-xl border border-white/[0.08] bg-[#14171F] shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] overflow-hidden">
        <div className="flex items-center justify-between border-b border-white/[0.07] bg-[#171B24] px-4 py-2">
          <div className="flex items-center gap-2 text-xs font-medium text-[#ECEEF2]">
            <Terminal className="h-3.5 w-3.5 text-[#8B93A7]" aria-hidden="true" />
            <span>
              {isEn
                ? 'ExtendScript Call Log (evalScript)'
                : 'Журнал вызовов ExtendScript (evalScript)'}
            </span>
          </div>
          <span className="font-mono text-[11px] text-[#6B7280] tabular-nums">
            {logs.length} {isEn ? 'events' : 'событий'}
          </span>
        </div>
        <div className="max-h-[120px] overflow-y-auto divide-y divide-white/[0.04] font-mono text-[11px]">
          {logs.length === 0 ? (
            <div className="px-4 py-3 text-[#6B7280]">
              {isEn
                ? 'Click a button on the panel or press a Windows bind (e.g. Ctrl+Alt+1) to see host.jsx calls.'
                : 'Нажмите кнопку на панели слева или используйте Windows-бинд (например Ctrl+Alt+1), чтобы увидеть вызов host.jsx.'}
            </div>
          ) : (
            logs.map((log) => (
              <div key={log.id} className="flex items-center justify-between gap-3 px-4 py-1.5">
                <div className="min-w-0 flex-1 truncate">
                  <span className="text-[#6B7280] mr-2 tabular-nums">{log.timestamp}</span>
                  <span className="text-[#4B9CF5] mr-2">{log.buttonName}</span>
                  <span className="text-[#8B93A7]">{log.callCode}</span>
                </div>
                <span className={`shrink-0 ${log.ok ? 'text-emerald-400' : 'text-amber-400'}`}>
                  {log.result}
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
