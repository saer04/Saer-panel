import { ModifierKeyName, SaerButton, SaerItemType, SimCompState, SimLayer } from '../types/saer';

export const INITIAL_COMP_STATE: SimCompState = {
  name: 'Main Comp',
  width: 1920,
  height: 1080,
  fps: 24,
  duration: 6.0,
  currentTime: 0.75,
  renderer: 'Classic 3D',
  layers: [
    {
      id: 'layer-title',
      name: 'Заголовок Saer',
      kind: 'text',
      selected: true,
      threeD: false,
      inPoint: 0,
      outPoint: 6.0,
      markerEnd: 1.4,
      anchor: [960, 540],
      position: [960, 480],
      scale: [100, 100],
      opacity: 100,
      effects: [],
      expressions: [],
      textAnimation: null,
      color: '#38bdf8',
    },
    {
      id: 'layer-card',
      name: 'Плашка титра',
      kind: 'shape',
      selected: false,
      threeD: false,
      inPoint: 0.2,
      outPoint: 5.5,
      markerEnd: null,
      anchor: [960, 540],
      position: [960, 620],
      scale: [100, 100],
      opacity: 100,
      effects: [],
      expressions: [],
      color: '#3b82f6',
    },
  ],
};

export function executeSimulatedAction(
  comp: SimCompState,
  button: SaerButton,
  modifier: ModifierKeyName | 'base',
  profileName: string
): { nextComp: SimCompState; message: string; callCode: string; ok: boolean } {
  const variant =
    modifier === 'shift'
      ? button.modifiers?.shift
      : modifier === 'alt'
        ? button.modifiers?.alt
        : modifier === 'ctrl'
          ? button.modifiers?.ctrl
          : undefined;

  const type: SaerItemType = variant?.type || button.type;
  const value = variant?.value || button.value;
  const label = variant?.label || button.name;

  const callCode = `saerRun("${type}", "${value.replace(/"/g, '\\"')}", "${button.assetData ? '[base64]' : ''}", "${profileName}")`;

  let next: SimCompState = {
    ...comp,
    layers: comp.layers.map((l) => ({
      ...l,
      effects: [...l.effects],
      expressions: [...l.expressions],
    })),
  };

  const selected = next.layers.filter((l) => l.selected);

  if (type === 'solid') {
    const newLayer: SimLayer = {
      id: `l_${Date.now()}`,
      name: `BG (${value})`,
      kind: 'solid',
      selected: false,
      threeD: false,
      inPoint: 0,
      outPoint: next.duration,
      markerEnd: null,
      anchor: [960, 540],
      position: [960, 540],
      scale: [100, 100],
      opacity: 100,
      effects: [],
      expressions: [],
      color: value,
    };
    next.layers.push(newLayer);
    return { nextComp: next, message: `Добавлен фон ${value} в конец композиции`, callCode, ok: true };
  }

  if (type === 'precomp') {
    const cleanName = (button.assetName || value).replace(/\.aep$/i, '');
    const newLayer: SimLayer = {
      id: `l_${Date.now()}`,
      name: cleanName,
      kind: 'comp',
      selected: true,
      threeD: false,
      inPoint: next.currentTime,
      outPoint: Math.min(next.duration, next.currentTime + 3.0),
      markerEnd: null,
      anchor: [960, 540],
      position: [960, 540],
      scale: [100, 100],
      opacity: 100,
      effects: [],
      expressions: [],
      color: '#fb923c',
    };
    next.layers = [newLayer, ...next.layers.map((l) => ({ ...l, selected: false }))];
    return {
      nextComp: next,
      message: `Прекомпоз «${cleanName}» вставлен на ${next.currentTime.toFixed(2)}s (Saer_Assets)`,
      callCode,
      ok: true,
    };
  }

  if (type === 'model3d') {
    const withCam = value.includes('|withCam');
    const cleanName = (button.assetName || value).replace('|withCam', '');
    next.renderer = 'Advanced 3D';
    const modelLayer: SimLayer = {
      id: `l_${Date.now()}`,
      name: cleanName,
      kind: 'model3d',
      selected: true,
      threeD: true,
      inPoint: 0,
      outPoint: next.duration,
      markerEnd: null,
      anchor: [960, 540],
      position: [960, 540],
      scale: [100, 100],
      opacity: 100,
      effects: ['Advanced 3D Mesh'],
      expressions: [],
      color: '#2dd4bf',
    };
    const added: SimLayer[] = [modelLayer];
    if (withCam) {
      const camId = `cam_${Date.now()}`;
      const nullId = `null_${Date.now()}`;
      added.unshift(
        {
          id: nullId,
          name: 'CAM CTRL',
          kind: 'null',
          selected: false,
          threeD: true,
          inPoint: 0,
          outPoint: next.duration,
          markerEnd: null,
          anchor: [960, 540],
          position: [960, 540],
          scale: [100, 100],
          opacity: 100,
          effects: [],
          expressions: [],
        },
        {
          id: camId,
          name: 'Camera',
          kind: 'camera',
          selected: false,
          threeD: true,
          inPoint: 0,
          outPoint: next.duration,
          markerEnd: null,
          anchor: [960, 540],
          position: [960, 540],
          scale: [100, 100],
          opacity: 100,
          parentId: nullId,
          effects: [],
          expressions: [],
        }
      );
    }
    next.layers = [...added, ...next.layers.map((l) => ({ ...l, selected: false }))];
    return {
      nextComp: next,
      message: `3D-модель «${cleanName}» добавлена · Рендер переключён на Advanced 3D`,
      callCode,
      ok: true,
    };
  }

  if (type === 'act') {
    if (value === 'cam' || value === 'camDof') {
      const nullId = `null_${Date.now()}`;
      const camLayer: SimLayer = {
        id: `cam_${Date.now()}`,
        name: value === 'camDof' ? 'Camera (DOF 35mm)' : 'Camera',
        kind: 'camera',
        selected: false,
        threeD: true,
        inPoint: 0,
        outPoint: next.duration,
        markerEnd: null,
        anchor: [960, 540],
        position: [960, 540],
        scale: [100, 100],
        opacity: 100,
        parentId: nullId,
        effects: [],
        expressions: [],
      };
      const ctrlLayer: SimLayer = {
        id: nullId,
        name: 'CAM CTRL',
        kind: 'null',
        selected: true,
        threeD: true,
        inPoint: 0,
        outPoint: next.duration,
        markerEnd: null,
        anchor: [960, 540],
        position: [960, 540],
        scale: [100, 100],
        opacity: 100,
        effects: [],
        expressions: [],
      };
      next.layers = [ctrlLayer, camLayer, ...next.layers.map((l) => ({ ...l, selected: false }))];
      return { nextComp: next, message: 'Создана 3D-камера и контроллер CAM CTRL', callCode, ok: true };
    }
    if (value === 'adj' || value === 'adjFull') {
      const ref = selected[0];
      const adjLayer: SimLayer = {
        id: `adj_${Date.now()}`,
        name: 'Adjustment',
        kind: 'adjustment',
        selected: true,
        threeD: false,
        inPoint: ref && value !== 'adjFull' ? ref.inPoint : 0,
        outPoint: ref && value !== 'adjFull' ? ref.outPoint : next.duration,
        markerEnd: null,
        anchor: [960, 540],
        position: [960, 540],
        scale: [100, 100],
        opacity: 100,
        effects: [],
        expressions: [],
      };
      next.layers = [adjLayer, ...next.layers.map((l) => ({ ...l, selected: false }))];
      return { nextComp: next, message: 'Adjustment Layer добавлен над выделением', callCode, ok: true };
    }
    if (value === 'nul' || value === 'nulSel' || value === 'nulCam') {
      const cx = next.width / 2;
      const cy = next.height / 2;
      let posX = cx;
      let posY = cy;
      if (value === 'nulSel' && selected.length > 0) {
        posX = Math.round(selected.reduce((acc, s) => acc + s.position[0], 0) / selected.length);
        posY = Math.round(selected.reduce((acc, s) => acc + s.position[1], 0) / selected.length);
      }
      const nullId = `null_${Date.now()}`;
      const nullName =
        value === 'nulCam' ? 'CAM ORBIT NULL' : value === 'nulSel' ? 'Null Selection' : 'Null CTRL';
      const nullLayer: SimLayer = {
        id: nullId,
        name: nullName,
        kind: 'null',
        selected: value === 'nulCam' || selected.length === 0,
        threeD: true,
        inPoint:
          value === 'nulSel' && selected.length > 0
            ? Math.min(...selected.map((s) => s.inPoint))
            : 0,
        outPoint:
          value === 'nulSel' && selected.length > 0
            ? Math.max(...selected.map((s) => s.outPoint))
            : next.duration,
        markerEnd: null,
        anchor: [cx, cy],
        position: [posX, posY],
        scale: [100, 100],
        opacity: 100,
        effects: [],
        expressions: [],
      };

      if (value === 'nulCam') {
        const cam =
          selected.find((l) => l.kind === 'camera') || next.layers.find((l) => l.kind === 'camera');
        next.layers = next.layers.map((l) =>
          cam && l.id === cam.id
            ? { ...l, parentId: nullId, selected: false }
            : { ...l, selected: false }
        );
        next.layers.unshift(nullLayer);
        return {
          nextComp: next,
          message: cam
            ? `Создан 3D Null по центру ${next.width}×${next.height} и привязан к камере «${cam.name}»`
            : `Создан 3D Null орбиты по центру ${next.width}×${next.height} (готов для камеры)`,
          callCode,
          ok: true,
        };
      }

      if (selected.length > 0) {
        next.layers = next.layers.map((l) => (l.selected ? { ...l, parentId: nullId } : l));
      }
      next.layers.unshift(nullLayer);
      return {
        nextComp: next,
        message:
          value === 'nulSel'
            ? `3D Null по центру выделения (${selected.length} сл.)`
            : `3D Null подогнан под ${next.width}×${next.height} (0–${next.duration}s)${selected.length > 0 ? `, привязано слоёв: ${selected.length}` : ''}`,
        callCode,
        ok: true,
      };
    }
    if (value === 'switchAdv3d' || value === 'switchClassic3d') {
      next.renderer = value === 'switchAdv3d' ? 'Advanced 3D' : 'Classic 3D';
      return {
        nextComp: next,
        message: `Рендерер композиции переключён на ${next.renderer}`,
        callCode,
        ok: true,
      };
    }
    if (value === 'workArea' || value === 'workAreaReset') {
      if (value === 'workAreaReset' || selected.length === 0) {
        return {
          nextComp: next,
          message: `Work Area сброшена на весь комп (0.00s – ${next.duration.toFixed(2)}s)`,
          callCode,
          ok: true,
        };
      }
      const minIn = Math.min(...selected.map((s) => s.inPoint));
      const maxOut = Math.max(...selected.map((s) => s.outPoint));
      return {
        nextComp: next,
        message: `Work Area подогнана под слои: ${minIn.toFixed(2)}s – ${maxOut.toFixed(2)}s`,
        callCode,
        ok: true,
      };
    }
    if (value === 'addRender') {
      return { nextComp: next, message: `Композиция «${next.name}» добавлена в Render Queue`, callCode, ok: true };
    }
    if (value === 'saveFrame') {
      return { nextComp: next, message: `Кадр на ${next.currentTime.toFixed(2)}s сохранён в PNG`, callCode, ok: true };
    }
    if (value === 'tidyProject') {
      return { nextComp: next, message: 'Проект отсортирован по папкам (_Precomps, _Footage, _Audio, _Solids)', callCode, ok: true };
    }
    if (value === 'mirrorKeys') {
      return { nextComp: next, message: 'Выделенные ключи отражены (Mirror Keyframes)', callCode, ok: true };
    }
    if (value === 'cloneKeys') {
      return { nextComp: next, message: `Выделенные ключи скопированы на курсор ${next.currentTime.toFixed(2)}s`, callCode, ok: true };
    }
  }

  if (type === 'script') {
    if (value.includes('Advanced 3D')) {
      next.renderer = 'Advanced 3D';
      return { nextComp: next, message: 'Рендерер композиции переключён на Advanced 3D', callCode, ok: true };
    }
    if (value.includes('TextLayer')) {
      next.layers = next.layers.map((l) => ({ ...l, selected: l.kind === 'text' }));
      return { nextComp: next, message: 'Скриптлет: выделены все текстовые слои', callCode, ok: true };
    }
    if (value.includes('CAM_RIG')) {
      const cx = next.width / 2;
      const cy = next.height / 2;
      const nullId = `null_${Date.now()}`;
      const rigNull: SimLayer = {
        id: nullId,
        name: 'CAM_RIG',
        kind: 'null',
        selected: true,
        threeD: true,
        inPoint: 0,
        outPoint: next.duration,
        markerEnd: null,
        anchor: [cx, cy],
        position: [cx, cy],
        scale: [100, 100],
        opacity: 100,
        effects: [],
        expressions: [],
      };
      next.layers = [rigNull, ...next.layers.map((l) => (l.kind === 'camera' ? { ...l, parentId: nullId, selected: false } : { ...l, selected: false }))];
      return { nextComp: next, message: 'Скриптлет: создан CAM_RIG Null по центру композиции', callCode, ok: true };
    }
    if (value.includes('L[i]') && selected.length === 0) {
      return { nextComp: next, message: 'Ошибка: выбери слой для скриптлета', callCode, ok: false };
    }
    if (value.includes('threeDLayer = true')) {
      if (selected.length === 0) {
        return { nextComp: next, message: 'Ошибка: выбери слои для Z-Параллакса', callCode, ok: false };
      }
      next.layers = next.layers.map((l) =>
        l.selected
          ? {
              ...l,
              threeD: true,
              effects: l.effects.includes('Z-Параллакс') ? l.effects : [...l.effects, 'Z-Параллакс'],
            }
          : l
      );
      return { nextComp: next, message: `Скриптлет: слои в 3D + разнесены по оси Z (+200px)`, callCode, ok: true };
    }
    if (value.includes('padX = 460')) {
      return { nextComp: next, message: `Скриптлет: слои выстроены сеткой 3×N`, callCode, ok: true };
    }
    if (value.includes('split(/\\s+/)')) {
      const txtL = selected.find((s) => s.kind === 'text');
      if (!txtL) return { nextComp: next, message: 'Выдели текстовый слой', callCode, ok: false };
      const words = txtL.name.split(/\s+/).filter(Boolean);
      const wordLayers: SimLayer[] = words.map((w, wi) => ({
        ...txtL,
        id: `${txtL.id}_w_${Date.now()}_${wi}`,
        name: w,
        selected: true,
        effects: [...txtL.effects],
        expressions: [...txtL.expressions],
      }));
      next.layers = [...wordLayers, ...next.layers.filter((l) => l.id !== txtL.id)];
      return { nextComp: next, message: `Текст разбит по словам (${words.length} сл.)`, callCode, ok: true };
    }
    return { nextComp: next, message: `Скриптлет «${label}» выполнен`, callCode, ok: true };
  }

  if (selected.length === 0) {
    return { nextComp: next, message: 'Ошибка: выбери слой на таймлайне', callCode, ok: false };
  }

  if (type === 'textAnim') {
    const textLayers = selected.filter((l) => l.kind === 'text');
    if (textLayers.length === 0) {
      return { nextComp: next, message: 'Ошибка: выбери текстовый слой', callCode, ok: false };
    }
    const animMap: Record<string, SimLayer['textAnimation']> = {
      echoUp: 'echoUp',
      echoUpLong: 'echoUp',
      echoDown: 'echoDown',
      echoRight: 'echoRight',
      echoLeft: 'echoLeft',
      flickerText: 'flickerText',
      flickerFast: 'flickerText',
      flickerOut: 'flickerText',
    };
    const chosenAnim = animMap[value] || 'echoUp';
    next.layers = next.layers.map((l) =>
      l.selected && l.kind === 'text'
        ? {
            ...l,
            textAnimation: chosenAnim,
            effects: l.effects.includes(label) ? l.effects : [...l.effects, label],
          }
        : l
    );
    const endMark = textLayers[0].markerEnd;
    return {
      nextComp: next,
      message: `${label} применён${endMark !== null ? ` (до маркера «конец» ${endMark.toFixed(2)}s)` : ' (0.7s по умолчанию)'}`,
      callCode,
      ok: true,
    };
  }

  if (type === 'act') {
    if (value === 'markerEnd') {
      next.layers = next.layers.map((l) =>
        l.selected ? { ...l, markerEnd: Number(next.currentTime.toFixed(2)) } : l
      );
      return {
        nextComp: next,
        message: `Маркер «конец» установлен на ${next.currentTime.toFixed(2)}s`,
        callCode,
        ok: true,
      };
    }
    if (value === 'markerClear') {
      next.layers = next.layers.map((l) => (l.selected ? { ...l, markerEnd: null } : l));
      return { nextComp: next, message: 'Маркер «конец» удалён', callCode, ok: true };
    }
    if (value === 'flip' || value === 'flipY') {
      next.layers = next.layers.map((l) =>
        l.selected
          ? {
              ...l,
              scale:
                value === 'flipY'
                  ? [l.scale[0], -l.scale[1]]
                  : [-l.scale[0], l.scale[1]],
            }
          : l
      );
      return { nextComp: next, message: `Слой отражён (${value === 'flipY' ? 'верт.' : 'гориз.'})`, callCode, ok: true };
    }
    if (value === 'center') {
      next.layers = next.layers.map((l) =>
        l.selected ? { ...l, anchor: [960, 540], position: [960, 540] } : l
      );
      return { nextComp: next, message: 'Якорь и позиция выровнены по центру 1920×1080', callCode, ok: true };
    }
    if (value === 'anchorUp' || value === 'anchorMid' || value === 'anchorDown') {
      const yVal = value === 'anchorUp' ? 420 : value === 'anchorDown' ? 660 : 540;
      next.layers = next.layers.map((l) => (l.selected ? { ...l, anchor: [960, yVal] } : l));
      return { nextComp: next, message: `Anchor Point обновлён (${label})`, callCode, ok: true };
    }
    if (value === 'noexpr') {
      next.layers = next.layers.map((l) => (l.selected ? { ...l, expressions: [] } : l));
      return { nextComp: next, message: 'Все выражения очищены с выделенных слоёв', callCode, ok: true };
    }
    if (value === 'letters') {
      next.layers = next.layers.map((l) =>
        l.selected && l.kind === 'text' ? { ...l, textAnimation: 'letters' } : l
      );
      return { nextComp: next, message: 'Аниматор появления текста по буквам добавлен', callCode, ok: true };
    }
    if (value === 'split') {
      const cti = Number(next.currentTime.toFixed(2));
      let splitCount = 0;
      const expanded: SimLayer[] = [];
      next.layers.forEach((l) => {
        if (l.selected && cti > l.inPoint + 0.05 && cti < l.outPoint - 0.05) {
          splitCount++;
          const upperHalf: SimLayer = {
            ...l,
            id: `${l.id}_split_${Date.now()}_${splitCount}`,
            inPoint: cti,
            selected: true,
            effects: [...l.effects],
            expressions: [...l.expressions],
          };
          const lowerHalf: SimLayer = {
            ...l,
            outPoint: cti,
            selected: false,
          };
          expanded.push(upperHalf, lowerHalf);
        } else {
          expanded.push(l);
        }
      });
      next.layers = expanded;
      return {
        nextComp: next,
        message:
          splitCount > 0
            ? `Разрезано слоёв по курсору (${cti}s): ${splitCount}`
            : `Поставь курсор внутрь выделенного слоя для разреза`,
        callCode,
        ok: splitCount > 0,
      };
    }
    if (value === 'toggle3d') {
      const target3d = !selected[0].threeD;
      next.layers = next.layers.map((l) => (l.selected ? { ...l, threeD: target3d } : l));
      return {
        nextComp: next,
        message: `3D-режим ${target3d ? 'включён' : 'выключен'} на ${selected.length} сл.`,
        callCode,
        ok: true,
      };
    }
    if (value === 'resetTx') {
      next.layers = next.layers.map((l) =>
        l.selected
          ? {
              ...l,
              anchor: [next.width / 2, next.height / 2],
              position: [next.width / 2, next.height / 2],
              scale: [100, 100],
              opacity: 100,
            }
          : l
      );
      return { nextComp: next, message: 'Transform сброшен по центру композиции', callCode, ok: true };
    }
    if (value === 'textBox') {
      const target = selected[0];
      const boxLayer: SimLayer = {
        id: `box_${Date.now()}`,
        name: `${target.name} Box`,
        kind: 'shape',
        selected: false,
        threeD: target.threeD,
        inPoint: target.inPoint,
        outPoint: target.outPoint,
        markerEnd: null,
        anchor: target.anchor,
        position: target.position,
        scale: [100, 100],
        opacity: 100,
        parentId: target.id,
        effects: ['sourceRectAtTime Auto-Box'],
        expressions: ['Auto Box Size & Pos'],
        color: '#2680EB',
      };
      const idx = next.layers.findIndex((l) => l.id === target.id);
      const copy = [...next.layers];
      copy.splice(idx + 1, 0, boxLayer);
      next.layers = copy;
      return { nextComp: next, message: `Авто-плашка создана под «${target.name}» (sourceRectAtTime)`, callCode, ok: true };
    }
    if (value === 'trackMatte' || value === 'trackMatteInv') {
      const modeName = value === 'trackMatteInv' ? 'Alpha Inverted Matte' : 'Alpha Track Matte';
      next.layers = next.layers.map((l) =>
        l.selected && !l.effects.includes(modeName) ? { ...l, effects: [...l.effects, modeName] } : l
      );
      return { nextComp: next, message: `Назначен ${modeName} от слоя выше`, callCode, ok: true };
    }
    if (value === 'easeCopy') {
      return { nextComp: next, message: 'Кривая ключей (Ease) скопирована в буфер Saer', callCode, ok: true };
    }
    if (value === 'easePaste') {
      next.layers = next.layers.map((l) =>
        l.selected && !l.effects.includes('Pasted Ease') ? { ...l, effects: [...l.effects, 'Pasted Ease'] } : l
      );
      return { nextComp: next, message: 'Скопированный Ease применён на выделенные ключи', callCode, ok: true };
    }
    if (value === 'cropPrecomp') {
      const compL = selected.find((s) => s.kind === 'comp');
      if (!compL) return { nextComp: next, message: 'Выдели слой-прекомпоз для Crop', callCode, ok: false };
      return { nextComp: next, message: `Прекомпоз «${compL.name}» обрезан строго по слоям внутри`, callCode, ok: true };
    }
    if (value === 'unPrecomp') {
      const compL = selected.find((s) => s.kind === 'comp');
      if (!compL) return { nextComp: next, message: 'Выдели прекомпоз для распаковки', callCode, ok: false };
      const extracted: SimLayer = {
        ...compL,
        id: `unp_${Date.now()}`,
        kind: 'shape',
        name: `${compL.name} [Unpacked]`,
        selected: true,
      };
      next.layers = [extracted, ...next.layers.filter((l) => l.id !== compL.id)];
      return { nextComp: next, message: `Слои из «${compL.name}» распакованы в основной таймлайн`, callCode, ok: true };
    }
    if (value === 'addRender') {
      return { nextComp: next, message: `Композиция «${next.name}» добавлена в Render Queue`, callCode, ok: true };
    }
    if (value === 'toggleSolo' || value === 'toggleLock' || value === 'reverseLayer') {
      const tag = value === 'toggleSolo' ? 'Solo' : value === 'toggleLock' ? 'Locked' : 'Time-Reversed';
      next.layers = next.layers.map((l) =>
        l.selected && !l.effects.includes(tag) ? { ...l, effects: [...l.effects, tag] } : l
      );
      return { nextComp: next, message: `${tag} переключён на ${selected.length} сл.`, callCode, ok: true };
    }
    if (value.startsWith('stagger')) {
      if (value === 'staggerSeq') {
        let cursor = selected[0].inPoint;
        next.layers = next.layers.map((l) => {
          if (!l.selected) return l;
          const dur = l.outPoint - l.inPoint;
          const updated = {
            ...l,
            inPoint: Number(cursor.toFixed(2)),
            outPoint: Number(Math.min(next.duration, cursor + dur).toFixed(2)),
          };
          cursor = updated.outPoint;
          return updated;
        });
        return { nextComp: next, message: 'Слои выстроены встык (Sequence)', callCode, ok: true };
      }
      const frames = value === 'stagger2' ? 2 : value === 'stagger8' ? 8 : 4;
      const dt = frames / next.fps;
      let idx = 0;
      next.layers = next.layers.map((l) => {
        if (!l.selected) return l;
        const shift = idx * dt;
        idx++;
        return {
          ...l,
          inPoint: Number((l.inPoint + shift).toFixed(2)),
          outPoint: Number(Math.min(next.duration, l.outPoint + shift).toFixed(2)),
        };
      });
      return { nextComp: next, message: `Слои сдвинуты лесенкой по +${frames} кадров`, callCode, ok: true };
    }
    if (value === 'snapStart' || value === 'trimIn' || value === 'trimOut') {
      const cti = next.currentTime;
      next.layers = next.layers.map((l) => {
        if (!l.selected) return l;
        if (value === 'snapStart') {
          const dur = l.outPoint - l.inPoint;
          return {
            ...l,
            inPoint: Number(cti.toFixed(2)),
            outPoint: Number(Math.min(next.duration, cti + dur).toFixed(2)),
          };
        }
        if (value === 'trimIn') {
          return { ...l, inPoint: Number(Math.min(l.outPoint - 0.1, cti).toFixed(2)) };
        }
        return { ...l, outPoint: Number(Math.max(l.inPoint + 0.1, cti).toFixed(2)) };
      });
      return {
        nextComp: next,
        message:
          value === 'snapStart'
            ? `Старт слоя перенесён на ${cti.toFixed(2)}s`
            : value === 'trimIn'
              ? `Начало обрезано по ${cti.toFixed(2)}s`
              : `Конец обрезан по ${cti.toFixed(2)}s`,
        callCode,
        ok: true,
      };
    }
    if (value.startsWith('fade')) {
      next.layers = next.layers.map((l) =>
        l.selected && !l.effects.includes(label) ? { ...l, effects: [...l.effects, label] } : l
      );
      return { nextComp: next, message: `Плавное затухание ${label} добавлено (10f)`, callCode, ok: true };
    }
    if (value.startsWith('fit')) {
      next.layers = next.layers.map((l) =>
        l.selected ? { ...l, scale: [100, 100], position: [next.width / 2, next.height / 2] } : l
      );
      return { nextComp: next, message: `Слой подогнан под композицию (${label})`, callCode, ok: true };
    }
    if (value === 'toggleMB') {
      next.layers = next.layers.map((l) =>
        l.selected && !l.effects.includes('Motion Blur')
          ? { ...l, effects: [...l.effects, 'Motion Blur'] }
          : l
      );
      return { nextComp: next, message: 'Motion Blur переключён на слоях и в композиции', callCode, ok: true };
    }
    if (value === 'sepDim') {
      next.layers = next.layers.map((l) =>
        l.selected && !l.effects.includes('X/Y Split')
          ? { ...l, effects: [...l.effects, 'X/Y Split'] }
          : l
      );
      return { nextComp: next, message: 'Position разделён на X / Y / Z', callCode, ok: true };
    }
    if (value === 'preEach' || value === 'preAll') {
      if (value === 'preAll') {
        const compLayer: SimLayer = {
          id: `comp_${Date.now()}`,
          name: `Precomp ${selected.length} layers`,
          kind: 'comp',
          selected: true,
          threeD: false,
          inPoint: Math.min(...selected.map((s) => s.inPoint)),
          outPoint: Math.max(...selected.map((s) => s.outPoint)),
          markerEnd: null,
          anchor: [960, 540],
          position: [960, 540],
          scale: [100, 100],
          opacity: 100,
          effects: [],
          expressions: [],
        };
        next.layers = [compLayer, ...next.layers.filter((l) => !l.selected)];
        return { nextComp: next, message: 'Выделенные слои объединены в прекомпоз', callCode, ok: true };
      } else {
        next.layers = next.layers.map((l) =>
          l.selected ? { ...l, kind: 'comp', name: `${l.name} comp` } : l
        );
        return { nextComp: next, message: 'Каждый выделенный слой переведён в прекомпоз', callCode, ok: true };
      }
    }
    if (value === 'dup') {
      const firstComp = selected.find((s) => s.kind === 'comp');
      if (!firstComp) {
        return { nextComp: next, message: 'Выдели прекомпоз для дублирования источника', callCode, ok: false };
      }
      next.layers = next.layers.map((l) =>
        l.id === firstComp.id ? { ...l, name: `${l.name} Copy` } : l
      );
      return { nextComp: next, message: `Создан независимый дубликат источника «${firstComp.name}»`, callCode, ok: true };
    }
    if (value === 'unPrecomp') {
      return { nextComp: next, message: 'Прекомпоз распакован на текущий таймлайн', callCode, ok: true };
    }
    if (value === 'overshootPop') {
      next.layers = next.layers.map((l) =>
        l.selected && !l.effects.includes('Pop-In 112%') ? { ...l, effects: [...l.effects, 'Pop-In 112%'] } : l
      );
      return { nextComp: next, message: `Pop-In Overshoot (0→112%→100%) создан на ${next.currentTime.toFixed(2)}s`, callCode, ok: true };
    }
    if (value.startsWith('motionTile')) {
      const pct = value === 'motionTile400' ? '400%' : value === 'motionTile200' ? '200%' : '300%';
      const tag = `Motion Tile ${pct}`;
      next.layers = next.layers.map((l) =>
        l.selected && !l.effects.includes(tag) ? { ...l, effects: [...l.effects, tag] } : l
      );
      return { nextComp: next, message: `${tag} + Mirror Edges применён (${selected.length} сл.)`, callCode, ok: true };
    }
    if (value === 'alignCenter' || value === 'alignX' || value === 'alignY' || value === 'distributeX') {
      const cx = Math.round(next.width / 2);
      const cy = Math.round(next.height / 2);
      if (value === 'distributeX' && selected.length >= 2) {
        const sorted = [...selected].sort((a, b) => a.position[0] - b.position[0]);
        const minX = sorted[0].position[0];
        const maxX = sorted[sorted.length - 1].position[0];
        const span = maxX - minX || 600;
        const startX = maxX === minX ? cx - 300 : minX;
        const mapX = new Map<string, number>();
        sorted.forEach((s, idx) => mapX.set(s.id, Math.round(startX + (idx * span) / (sorted.length - 1))));
        next.layers = next.layers.map((l) =>
          mapX.has(l.id) ? { ...l, position: [mapX.get(l.id)!, l.position[1]] } : l
        );
        return { nextComp: next, message: `Слои равномерно распределены по X (${sorted.length} сл.)`, callCode, ok: true };
      }
      next.layers = next.layers.map((l) => {
        if (!l.selected) return l;
        return {
          ...l,
          position: [
            value === 'alignY' ? l.position[0] : cx,
            value === 'alignX' ? l.position[1] : cy,
          ],
        };
      });
      return { nextComp: next, message: `Выравнивание выполнено (${label})`, callCode, ok: true };
    }
    if (value.startsWith('ease')) {
      next.layers = next.layers.map((l) =>
        l.selected && !l.effects.includes(label) ? { ...l, effects: [...l.effects, label] } : l
      );
      return { nextComp: next, message: `Кривая ключей ${label} применена`, callCode, ok: true };
    }
  }

  if (type === 'expr') {
    next.layers = next.layers.map((l) =>
      l.selected && !l.expressions.includes(label)
        ? { ...l, expressions: [...l.expressions, label] }
        : l
    );
    return { nextComp: next, message: `Выражение «${label}» назначено`, callCode, ok: true };
  }

  if (type === 'effect' || type === 'preset') {
    next.layers = next.layers.map((l) =>
      l.selected && !l.effects.includes(label)
        ? { ...l, effects: [...l.effects, label] }
        : l
    );
    return { nextComp: next, message: `${type === 'preset' ? 'Пресет' : 'Эффект'} «${label}» применён`, callCode, ok: true };
  }

  return { nextComp: next, message: `Готово: ${label}`, callCode, ok: true };
}
