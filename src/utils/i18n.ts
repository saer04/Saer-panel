export type SaerLang = 'ru' | 'en';

export const BTN_EN_NAMES: Record<
  string,
  {
    name?: string;
    desc?: string;
    shift?: string;
    alt?: string;
    ctrl?: string;
  }
> = {
  'm-wiggle': {
    name: 'wiggle(3, 20)',
    desc: 'Wiggle · Shift: fast (6, 40) · Alt: smooth (1, 15) · Ctrl: X only',
    shift: 'wiggle(6, 40)',
    alt: 'wiggle(1, 15)',
    ctrl: 'wiggle X',
  },
  'm-bounce': {
    name: 'Bounce',
    desc: 'Inertial bounce on any stopwatch · Shift: TASTY · Alt: soft',
    shift: 'TASTY BOUNCE',
    alt: 'Soft Bounce',
  },
  'm-loop': {
    name: 'loopOut()',
    desc: 'Loop keyframes · Shift: PingPong · Alt: Offset',
    shift: 'PingPong',
    alt: 'Offset',
  },
  'm-ease': {
    name: 'Ease 75/75',
    desc: 'Ease keys 75% · Shift: Snap In · Alt: Smooth Out · Ctrl: Linear',
    shift: 'Snap In 85/15',
    alt: 'Smooth Out 15/85',
    ctrl: 'Linear',
  },
  'm-stagger': {
    name: 'Stagger +4f',
    desc: 'Stagger layers +4f · Shift: +2f · Alt: +8f · Ctrl: Sequence',
    shift: 'Stagger +2f',
    alt: 'Stagger +8f',
    ctrl: 'Sequence',
  },
  'm-anchor-mid': {
    name: 'Center Anchor',
    desc: 'Center anchor · Shift: Top · Alt: Bottom · Ctrl: Center in Comp',
    shift: 'Anchor ↑',
    alt: 'Anchor ↓',
    ctrl: 'Center Comp',
  },
  'm-trim': {
    name: 'Snap to CTI',
    desc: 'Move start to CTI · Shift: Trim In · Alt: Trim Out',
    shift: 'Trim In [',
    alt: 'Trim Out ]',
  },
  'm-split': {
    name: 'Split CTI',
    desc: 'Split selected layers at CTI',
  },
  'm-fade': {
    name: 'Fade In/Out',
    desc: '10f Opacity fade · Shift: Fade In · Alt: Fade Out',
    shift: 'Fade In',
    alt: 'Fade Out',
  },
  'm-fit': {
    name: 'Fit Comp',
    desc: 'Fit layer to comp · Shift: Fit Width · Alt: Fit Height',
    shift: 'Fit Width',
    alt: 'Fit Height',
  },
  'm-pre-each': {
    name: 'Pre-compose',
    desc: 'Pre-compose each · Shift: together · Alt: duplicate comp · Ctrl: un-precompose',
    shift: 'Pre-compose All',
    alt: 'Duplicate Comp',
    ctrl: 'Un-Precompose',
  },
  'm-dup': {
    name: 'Duplicate',
    desc: 'True comp duplicate',
  },
  'm-nul': {
    name: 'Parent Null',
    desc: '3D Null fitted to comp center & duration · Shift: selection center · Alt / Ctrl: camera orbit',
    shift: 'Selection Null',
    alt: 'Camera Orbit Null',
    ctrl: 'Camera Orbit Null',
  },
  'm-adj': {
    name: 'Adjustment',
    desc: 'Adjustment layer to layer duration · Shift: full comp',
    shift: 'Adj Full Comp',
  },
  'm-cam': {
    name: '3D CAM',
    desc: '30mm two-node centered camera + CAM CTRL · Shift: + DOF',
    shift: '3D CAM + DOF',
  },
  'm-3d': {
    name: '3D Layer',
    desc: 'Toggle 3D layer · Shift: Advanced 3D · Alt: Reset Transform',
    shift: 'Advanced 3D',
    alt: 'Reset Trans.',
  },
  'm-workarea': {
    name: 'Work Area',
    desc: 'Fit comp Work Area to selected layers · Shift: full comp',
    shift: 'Full Comp',
  },
  'm-sep': {
    name: 'Separate XY',
    desc: 'Toggle Separate Dimensions on Position',
  },
  'm-mb': {
    name: 'Motion Blur',
    desc: 'Toggle Motion Blur on layers and composition',
  },
  'm-12fps': {
    name: '12FPS',
    desc: 'Posterize Time 12fps · Shift: 8fps · Alt: 6fps',
    shift: '8FPS',
    alt: '6FPS',
  },
  'm-easecopy': {
    name: 'Copy Ease',
    desc: 'Copy keyframe ease curve · Shift: Paste Ease · Alt: Expo 88/12',
    shift: 'Paste Ease',
    alt: 'Expo 88/12',
  },
  'm-keys': {
    name: 'Keys ↔',
    desc: 'Mirror selected keyframes · Shift: clone to CTI · Alt: Pop-In 112%',
    shift: 'Clone to CTI',
    alt: 'Pop-In 112%',
  },
  'm-align': {
    name: 'Align',
    desc: 'Center in comp · Shift: center X · Alt: center Y · Ctrl: distribute X',
    shift: 'Align X',
    alt: 'Align Y',
    ctrl: 'Distribute X',
  },
  'm-tile': {
    name: 'Motion Tile',
    desc: 'Motion Tile 300% + Mirror Edges · Shift: 400% · Alt: 200%',
    shift: 'Tile 400%',
    alt: 'Tile 200%',
  },
  'm-frame': {
    name: 'Save PNG',
    desc: 'Save current frame as PNG · Shift: Render Queue · Alt: Tidy Project',
    shift: 'Render Queue',
    alt: 'Tidy Project',
  },
  'm-textbox': {
    name: 'Text Box',
    desc: 'Auto shape box under text (sourceRectAtTime) · Shift: Alpha Matte · Alt: Inverted Matte',
    shift: 'Track Matte',
    alt: 'Invert Matte',
  },
  'm-crop': {
    name: 'Crop Precomp',
    desc: 'Crop precomp duration to inner layers · Shift: Un-Precompose · Alt: Add to Render',
    shift: 'Un-Precompose',
    alt: 'Add to Render',
  },
  'm-solo': {
    name: 'Solo / Lock',
    desc: 'Toggle Solo · Shift: Lock layers · Alt: Time-Reverse layer',
    shift: 'Lock Layers',
    alt: 'Reverse Time',
  },
  'm-zdepth': {
    name: 'Z-Parallax',
    desc: 'Scriptlet: make 3D and spread layers in Z (+200px)',
  },
  'm-noexpr': {
    name: 'Remove Expr',
    desc: 'Remove all expressions on selected layers',
  },
};

export function localizeButtonLabel(
  id: string,
  mod: 'base' | 'shift' | 'alt' | 'ctrl',
  fallback: string,
  lang: SaerLang
): string {
  if (lang !== 'en') return fallback;
  const entry = BTN_EN_NAMES[id];
  if (!entry) return fallback;
  if (mod === 'base') return entry.name || fallback;
  return entry[mod] || fallback;
}

export function localizeProfileName(id: string, fallback: string, lang: SaerLang): string {
  if (lang === 'en' && id === 'main-library' && fallback === 'ОСНОВНАЯ') {
    return 'MAIN';
  }
  return fallback;
}
