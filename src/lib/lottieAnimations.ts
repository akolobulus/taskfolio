/**
 * Self-contained Bodymovin / Lottie JSON animation definitions.
 * Note on Lottie / After Effects stack order:
 * - `layers[0]` renders TOPMOST (last in SVG DOM), `layers[last]` renders BOTTOMMOST (first in SVG DOM).
 * - Within each layer's `shapes` array, `shapes[0]` renders TOPMOST and `shapes[last]` renders BOTTOMMOST.
 */

type RGBAColor = [number, number, number, number];

interface Keyframe1D {
  t: number;
  s: [number];
  i?: { x: [number]; y: [number] };
  o?: { x: [number]; y: [number] };
}

interface KeyframeMulti {
  t: number;
  s: number[];
  i?: { x: number[]; y: number[] };
  o?: { x: number[]; y: number[] };
}

function ease1D(keyframes: Array<{ t: number; v: number }>): { a: 1; k: Keyframe1D[] } {
  return {
    a: 1,
    k: keyframes.map((kf, idx) => {
      if (idx === keyframes.length - 1) {
        return { t: kf.t, s: [kf.v] };
      }
      return {
        t: kf.t,
        s: [kf.v],
        i: { x: [0.22], y: [1] },
        o: { x: [0.36], y: [0] },
      };
    }),
  };
}

function easeMulti(keyframes: Array<{ t: number; v: number[] }>): { a: 1; k: KeyframeMulti[] } {
  return {
    a: 1,
    k: keyframes.map((kf, idx) => {
      const dims = kf.v.length;
      if (idx === keyframes.length - 1) {
        return { t: kf.t, s: kf.v };
      }
      return {
        t: kf.t,
        s: kf.v,
        i: { x: Array(dims).fill(0.22), y: Array(dims).fill(1) },
        o: { x: Array(dims).fill(0.36), y: Array(dims).fill(0) },
      };
    }),
  };
}

function makeTransform(opts?: {
  p?: [number, number] | { a: 1; k: KeyframeMulti[] };
  s?: [number, number] | { a: 1; k: KeyframeMulti[] };
  o?: number | { a: 1; k: Keyframe1D[] };
  r?: number | { a: 1; k: Keyframe1D[] };
}) {
  const p = opts?.p
    ? Array.isArray(opts.p)
      ? { a: 0, k: [opts.p[0], opts.p[1], 0] }
      : opts.p
    : { a: 0, k: [0, 0, 0] };
  const s = opts?.s
    ? Array.isArray(opts.s)
      ? { a: 0, k: [opts.s[0], opts.s[1], 100] }
      : opts.s
    : { a: 0, k: [100, 100, 100] };
  const o =
    opts?.o !== undefined
      ? typeof opts.o === 'number'
        ? { a: 0, k: opts.o }
        : opts.o
      : { a: 0, k: 100 };
  const r =
    opts?.r !== undefined
      ? typeof opts.r === 'number'
        ? { a: 0, k: opts.r }
        : opts.r
      : { a: 0, k: 0 };

  return {
    o,
    r,
    p,
    a: { a: 0, k: [0, 0, 0] },
    s,
  };
}

function makeRectShape(opts: {
  nm: string;
  w: number;
  h: number;
  r?: number;
  fill?: RGBAColor;
  stroke?: { color: RGBAColor; width: number };
}) {
  const it: Record<string, unknown>[] = [
    {
      ty: 'rc',
      d: 1,
      s: { a: 0, k: [opts.w, opts.h] },
      p: { a: 0, k: [0, 0] },
      r: { a: 0, k: opts.r ?? 0 },
      nm: 'Rect',
    },
  ];
  if (opts.stroke) {
    it.push({
      ty: 'st',
      c: { a: 0, k: opts.stroke.color },
      o: { a: 0, k: 100 },
      w: { a: 0, k: opts.stroke.width },
      lc: 2,
      lj: 2,
      nm: 'Stroke',
    });
  }
  if (opts.fill) {
    it.push({
      ty: 'fl',
      c: { a: 0, k: opts.fill },
      o: { a: 0, k: 100 },
      r: 1,
      nm: 'Fill',
    });
  }
  it.push({
    ty: 'tr',
    p: { a: 0, k: [0, 0] },
    a: { a: 0, k: [0, 0] },
    s: { a: 0, k: [100, 100] },
    r: { a: 0, k: 0 },
    o: { a: 0, k: 100 },
    nm: 'Transform',
  });
  return { ty: 'gr', nm: opts.nm, it };
}

function makeCircleShape(opts: {
  nm: string;
  d: number;
  fill?: RGBAColor;
  stroke?: { color: RGBAColor; width: number };
}) {
  const it: Record<string, unknown>[] = [
    {
      ty: 'el',
      d: 1,
      s: { a: 0, k: [opts.d, opts.d] },
      p: { a: 0, k: [0, 0] },
      nm: 'Ellipse',
    },
  ];
  if (opts.stroke) {
    it.push({
      ty: 'st',
      c: { a: 0, k: opts.stroke.color },
      o: { a: 0, k: 100 },
      w: { a: 0, k: opts.stroke.width },
      lc: 2,
      lj: 2,
      nm: 'Stroke',
    });
  }
  if (opts.fill) {
    it.push({
      ty: 'fl',
      c: { a: 0, k: opts.fill },
      o: { a: 0, k: 100 },
      r: 1,
      nm: 'Fill',
    });
  }
  it.push({
    ty: 'tr',
    p: { a: 0, k: [0, 0] },
    a: { a: 0, k: [0, 0] },
    s: { a: 0, k: [100, 100] },
    r: { a: 0, k: 0 },
    o: { a: 0, k: 100 },
    nm: 'Transform',
  });
  return { ty: 'gr', nm: opts.nm, it };
}

function makeTrimPathShape(opts: {
  nm: string;
  points: [number, number][];
  color: RGBAColor;
  width: number;
  endAnim: { a: 1; k: Keyframe1D[] } | number;
  dash?: number[];
}) {
  const zeros = opts.points.map(() => [0, 0]);
  const strokeDef: Record<string, unknown> = {
    ty: 'st',
    c: { a: 0, k: opts.color },
    o: { a: 0, k: 100 },
    w: { a: 0, k: opts.width },
    lc: 2,
    lj: 2,
    nm: 'Stroke',
  };
  if (opts.dash && opts.dash.length > 0) {
    strokeDef.d = opts.dash.map((val, idx) => ({
      n: idx % 2 === 0 ? 'd' : 'g',
      nm: idx % 2 === 0 ? 'dash' : 'gap',
      v: { a: 0, k: val },
    }));
  }

  return {
    ty: 'gr',
    nm: opts.nm,
    it: [
      {
        ty: 'sh',
        d: 1,
        ks: {
          a: 0,
          k: {
            i: zeros,
            o: zeros,
            v: opts.points,
            c: false,
          },
        },
        nm: 'Path',
      },
      strokeDef,
      {
        ty: 'tm',
        s: { a: 0, k: 0 },
        e: typeof opts.endAnim === 'number' ? { a: 0, k: opts.endAnim } : opts.endAnim,
        o: { a: 0, k: 0 },
        m: 1,
        nm: 'Trim',
      },
      {
        ty: 'tr',
        p: { a: 0, k: [0, 0] },
        a: { a: 0, k: [0, 0] },
        s: { a: 0, k: [100, 100] },
        r: { a: 0, k: 0 },
        o: { a: 0, k: 100 },
        nm: 'Transform',
      },
    ],
  };
}

function makeLayer(opts: {
  ind: number;
  nm: string;
  op: number;
  ks: ReturnType<typeof makeTransform>;
  shapes: Record<string, unknown>[];
}) {
  return {
    ddd: 0,
    ind: opts.ind,
    ty: 4,
    nm: opts.nm,
    sr: 1,
    ks: opts.ks,
    ao: 0,
    shapes: opts.shapes,
    ip: 0,
    op: opts.op,
    st: 0,
    bm: 0,
  };
}

// Palette (normalized 0..1 RGBA)
const BLUE: RGBAColor = [0.145, 0.388, 0.922, 1]; // #2563EB
const BLUE_SOFT: RGBAColor = [0.859, 0.918, 0.996, 1]; // #DBEAFE
const SLATE_900: RGBAColor = [0.059, 0.09, 0.165, 1]; // #0F172A
const SLATE_500: RGBAColor = [0.392, 0.455, 0.545, 1]; // #64748B
const SLATE_300: RGBAColor = [0.796, 0.835, 0.882, 1]; // #CBD5E1
const SLATE_200: RGBAColor = [0.886, 0.91, 0.941, 1]; // #E2E8F0
const SLATE_100: RGBAColor = [0.945, 0.961, 0.976, 1]; // #F1F5F9
const WHITE: RGBAColor = [1, 1, 1, 1];
const RED: RGBAColor = [0.863, 0.149, 0.149, 1]; // #DC2626
const RED_SOFT: RGBAColor = [0.996, 0.886, 0.886, 1]; // #FEE2E2
const GREEN: RGBAColor = [0.086, 0.639, 0.29, 1]; // #16A34A

/**
 * 1. Hero Workflow Lottie (420x280, 240 frames / 4s)
 * Depicts a workspace window where tasks appear, get checked off with a trim checkmark
 * and strike-through, and an overdue alert stays highlighted cleanly.
 * Ordered TOP-TO-BOTTOM (foreground first, WindowShell background last).
 */
export const heroWorkflowLottie = {
  v: '5.7.4',
  fr: 60,
  ip: 0,
  op: 240,
  w: 420,
  h: 280,
  nm: 'TaskfolioHeroWorkflow',
  ddd: 0,
  assets: [],
  layers: [
    // Row 3 (topmost): New task sliding in smoothly
    makeLayer({
      ind: 15,
      nm: 'Row3Text',
      op: 240,
      ks: makeTransform({
        p: easeMulti([
          { t: 0, v: [164, 224, 0] },
          { t: 105, v: [164, 224, 0] },
          { t: 130, v: [164, 214, 0] },
          { t: 215, v: [164, 214, 0] },
          { t: 238, v: [164, 224, 0] },
        ]),
        o: ease1D([
          { t: 0, v: 0 },
          { t: 105, v: 0 },
          { t: 130, v: 100 },
          { t: 215, v: 100 },
          { t: 238, v: 0 },
        ]),
      }),
      shapes: [
        makeRectShape({ nm: 'Row3Text', w: 148, h: 8, r: 4, fill: BLUE }),
      ],
    }),
    makeLayer({
      ind: 14,
      nm: 'Row3Checkbox',
      op: 240,
      ks: makeTransform({
        p: easeMulti([
          { t: 0, v: [68, 224, 0] },
          { t: 105, v: [68, 224, 0] },
          { t: 130, v: [68, 214, 0] },
          { t: 215, v: [68, 214, 0] },
          { t: 238, v: [68, 224, 0] },
        ]),
        o: ease1D([
          { t: 0, v: 0 },
          { t: 105, v: 0 },
          { t: 130, v: 100 },
          { t: 215, v: 100 },
          { t: 238, v: 0 },
        ]),
      }),
      shapes: [
        makeRectShape({
          nm: 'Box3',
          w: 18,
          h: 18,
          r: 5,
          fill: WHITE,
          stroke: { color: BLUE, width: 1.5 },
        }),
      ],
    }),
    makeLayer({
      ind: 13,
      nm: 'Row3SlideIn',
      op: 240,
      ks: makeTransform({
        p: easeMulti([
          { t: 0, v: [210, 224, 0] },
          { t: 105, v: [210, 224, 0] },
          { t: 130, v: [210, 214, 0] },
          { t: 215, v: [210, 214, 0] },
          { t: 238, v: [210, 224, 0] },
        ]),
        o: ease1D([
          { t: 0, v: 0 },
          { t: 105, v: 0 },
          { t: 130, v: 100 },
          { t: 215, v: 100 },
          { t: 238, v: 0 },
        ]),
      }),
      shapes: [
        makeRectShape({
          nm: 'Row3Bg',
          w: 332,
          h: 40,
          r: 8,
          fill: BLUE_SOFT,
          stroke: { color: BLUE, width: 1.2 },
        }),
      ],
    }),
    // Row 2: Active open task with due date tag
    makeLayer({
      ind: 12,
      nm: 'Row2DueIndicator',
      op: 240,
      ks: makeTransform({
        p: [338, 164],
        s: easeMulti([
          { t: 90, v: [100, 100, 100] },
          { t: 108, v: [108, 108, 100] },
          { t: 126, v: [100, 100, 100] },
        ]),
      }),
      shapes: [
        makeRectShape({ nm: 'DueText', w: 34, h: 5, r: 2.5, fill: RED }),
        makeRectShape({ nm: 'DueBg', w: 54, h: 18, r: 5, fill: RED_SOFT }),
      ],
    }),
    makeLayer({
      ind: 11,
      nm: 'Row2Text',
      op: 240,
      ks: makeTransform({ p: [152, 164] }),
      shapes: [
        makeRectShape({ nm: 'TextBar2', w: 124, h: 8, r: 4, fill: SLATE_900 }),
      ],
    }),
    makeLayer({
      ind: 10,
      nm: 'Row2Box',
      op: 240,
      ks: makeTransform({ p: [68, 164] }),
      shapes: [
        makeRectShape({
          nm: 'Box2',
          w: 18,
          h: 18,
          r: 5,
          fill: WHITE,
          stroke: { color: SLATE_300, width: 1.5 },
        }),
      ],
    }),
    makeLayer({
      ind: 9,
      nm: 'Row2Task',
      op: 240,
      ks: makeTransform({ p: [210, 164] }),
      shapes: [
        makeRectShape({
          nm: 'Row2Bg',
          w: 332,
          h: 40,
          r: 8,
          fill: WHITE,
          stroke: { color: SLATE_200, width: 1.2 },
        }),
      ],
    }),
    // Row 1: Animates from open -> checked off -> strike-through
    makeLayer({
      ind: 8,
      nm: 'Row1TextAndStrike',
      op: 240,
      ks: makeTransform({ p: [168, 114] }),
      shapes: [
        makeTrimPathShape({
          nm: 'Strike',
          points: [
            [-80, 0],
            [80, 0],
          ],
          color: SLATE_900,
          width: 2.2,
          endAnim: ease1D([
            { t: 52, v: 0 },
            { t: 78, v: 100 },
            { t: 215, v: 100 },
            { t: 232, v: 0 },
          ]),
        }),
        makeRectShape({ nm: 'TextBar', w: 156, h: 8, r: 4, fill: SLATE_500 }),
      ],
    }),
    makeLayer({
      ind: 7,
      nm: 'Row1Checkmark',
      op: 240,
      ks: makeTransform({
        p: [68, 114],
        o: ease1D([
          { t: 0, v: 0 },
          { t: 45, v: 0 },
          { t: 50, v: 100 },
          { t: 215, v: 100 },
          { t: 232, v: 0 },
        ]),
      }),
      shapes: [
        makeTrimPathShape({
          nm: 'Check',
          points: [
            [-4.5, 0.2],
            [-1.2, 3.5],
            [5, -3.2],
          ],
          color: WHITE,
          width: 2.2,
          endAnim: ease1D([
            { t: 46, v: 0 },
            { t: 66, v: 100 },
            { t: 215, v: 100 },
            { t: 232, v: 0 },
          ]),
        }),
      ],
    }),
    makeLayer({
      ind: 6,
      nm: 'Row1CheckboxFill',
      op: 240,
      ks: makeTransform({
        p: [68, 114],
        o: ease1D([
          { t: 0, v: 0 },
          { t: 38, v: 0 },
          { t: 48, v: 100 },
          { t: 215, v: 100 },
          { t: 235, v: 0 },
        ]),
        s: easeMulti([
          { t: 0, v: [70, 70, 100] },
          { t: 38, v: [70, 70, 100] },
          { t: 50, v: [108, 108, 100] },
          { t: 60, v: [100, 100, 100] },
        ]),
      }),
      shapes: [
        makeRectShape({ nm: 'BlueBox', w: 18, h: 18, r: 5, fill: BLUE }),
      ],
    }),
    makeLayer({
      ind: 5,
      nm: 'Row1CheckboxOutline',
      op: 240,
      ks: makeTransform({ p: [68, 114] }),
      shapes: [
        makeRectShape({
          nm: 'BoxOutline',
          w: 18,
          h: 18,
          r: 5,
          fill: WHITE,
          stroke: { color: SLATE_300, width: 1.5 },
        }),
      ],
    }),
    makeLayer({
      ind: 4,
      nm: 'Row1Container',
      op: 240,
      ks: makeTransform({
        p: [210, 114],
        o: ease1D([
          { t: 0, v: 100 },
          { t: 50, v: 100 },
          { t: 80, v: 55 },
          { t: 210, v: 55 },
          { t: 235, v: 100 },
        ]),
      }),
      shapes: [
        makeRectShape({ nm: 'Row1Bg', w: 332, h: 40, r: 8, fill: SLATE_100 }),
      ],
    }),
    // Header divider & title bar
    makeLayer({
      ind: 3,
      nm: 'HeaderDivider',
      op: 240,
      ks: makeTransform({ p: [210, 80] }),
      shapes: [
        makeRectShape({ nm: 'Divider', w: 332, h: 1.5, r: 1, fill: SLATE_200 }),
      ],
    }),
    makeLayer({
      ind: 16,
      nm: 'HeaderMetaBar',
      op: 240,
      ks: makeTransform({ p: [344, 56] }),
      shapes: [
        makeRectShape({ nm: 'CountBar', w: 48, h: 8, r: 4, fill: BLUE_SOFT }),
      ],
    }),
    makeLayer({
      ind: 2,
      nm: 'HeaderBar',
      op: 240,
      ks: makeTransform({ p: [106, 56] }),
      shapes: [
        makeRectShape({ nm: 'TitleBar', w: 120, h: 12, r: 6, fill: SLATE_900 }),
      ],
    }),
    // Card shell (bottommost)
    makeLayer({
      ind: 1,
      nm: 'WindowShell',
      op: 240,
      ks: makeTransform({ p: [210, 140] }),
      shapes: [
        makeRectShape({
          nm: 'CardBg',
          w: 368,
          h: 232,
          r: 14,
          fill: WHITE,
          stroke: { color: SLATE_200, width: 1.5 },
        }),
      ],
    }),
  ],
};

/**
 * 2. Organize Lists Lottie (360x220, 210 frames)
 * Depicts switching between named lists in a sidebar and viewing that list's open items.
 * Ordered TOP-TO-BOTTOM.
 */
export const organizeListsLottie = {
  v: '5.7.4',
  fr: 60,
  ip: 0,
  op: 210,
  w: 360,
  h: 220,
  nm: 'OrganizeLists',
  ddd: 0,
  assets: [],
  layers: [
    // Right pane items transitioning when active list changes (topmost)
    makeLayer({
      ind: 10,
      nm: 'RightItem3',
      op: 210,
      ks: makeTransform({
        p: [232, 168],
        o: ease1D([
          { t: 0, v: 100 },
          { t: 65, v: 100 },
          { t: 76, v: 20 },
          { t: 90, v: 100 },
          { t: 145, v: 100 },
          { t: 156, v: 20 },
          { t: 170, v: 100 },
        ]),
      }),
      shapes: [
        makeRectShape({ nm: 'RI3Text', w: 112, h: 6, r: 3, fill: SLATE_500 }),
        makeRectShape({
          nm: 'RI3',
          w: 166,
          h: 28,
          r: 6,
          fill: SLATE_100,
        }),
      ],
    }),
    makeLayer({
      ind: 9,
      nm: 'RightItem2',
      op: 210,
      ks: makeTransform({
        p: easeMulti([
          { t: 0, v: [232, 130, 0] },
          { t: 64, v: [232, 130, 0] },
          { t: 74, v: [238, 130, 0] },
          { t: 87, v: [232, 130, 0] },
          { t: 144, v: [232, 130, 0] },
          { t: 154, v: [238, 130, 0] },
          { t: 167, v: [232, 130, 0] },
        ]),
        o: ease1D([
          { t: 0, v: 100 },
          { t: 64, v: 100 },
          { t: 74, v: 25 },
          { t: 87, v: 100 },
          { t: 144, v: 100 },
          { t: 154, v: 25 },
          { t: 167, v: 100 },
        ]),
      }),
      shapes: [
        makeRectShape({ nm: 'RI2Text', w: 96, h: 6, r: 3, fill: BLUE }),
        makeRectShape({
          nm: 'RI2',
          w: 166,
          h: 28,
          r: 6,
          fill: BLUE_SOFT,
        }),
      ],
    }),
    makeLayer({
      ind: 8,
      nm: 'RightItem1',
      op: 210,
      ks: makeTransform({
        p: easeMulti([
          { t: 0, v: [232, 92, 0] },
          { t: 62, v: [232, 92, 0] },
          { t: 72, v: [238, 92, 0] },
          { t: 85, v: [232, 92, 0] },
          { t: 142, v: [232, 92, 0] },
          { t: 152, v: [238, 92, 0] },
          { t: 165, v: [232, 92, 0] },
        ]),
        o: ease1D([
          { t: 0, v: 100 },
          { t: 62, v: 100 },
          { t: 72, v: 25 },
          { t: 85, v: 100 },
          { t: 142, v: 100 },
          { t: 152, v: 25 },
          { t: 165, v: 100 },
        ]),
      }),
      shapes: [
        makeRectShape({ nm: 'RI1Text', w: 120, h: 6, r: 3, fill: SLATE_500 }),
        makeRectShape({
          nm: 'RI1',
          w: 166,
          h: 28,
          r: 6,
          fill: SLATE_100,
        }),
      ],
    }),
    makeLayer({
      ind: 7,
      nm: 'RightHeader',
      op: 210,
      ks: makeTransform({
        p: [218, 52],
        o: ease1D([
          { t: 0, v: 100 },
          { t: 60, v: 100 },
          { t: 70, v: 40 },
          { t: 82, v: 100 },
          { t: 140, v: 100 },
          { t: 150, v: 40 },
          { t: 162, v: 100 },
        ]),
      }),
      shapes: [makeRectShape({ nm: 'RH', w: 138, h: 10, r: 5, fill: BLUE })],
    }),
    // Sidebar list labels (above selector pill)
    makeLayer({
      ind: 6,
      nm: 'ListBar3',
      op: 210,
      ks: makeTransform({ p: [68, 146] }),
      shapes: [makeRectShape({ nm: 'L3', w: 48, h: 7, r: 3.5, fill: SLATE_500 })],
    }),
    makeLayer({
      ind: 5,
      nm: 'ListBar2',
      op: 210,
      ks: makeTransform({ p: [68, 102] }),
      shapes: [makeRectShape({ nm: 'L2', w: 62, h: 7, r: 3.5, fill: SLATE_500 })],
    }),
    makeLayer({
      ind: 4,
      nm: 'ListBar1',
      op: 210,
      ks: makeTransform({ p: [68, 58] }),
      shapes: [makeRectShape({ nm: 'L1', w: 56, h: 7, r: 3.5, fill: SLATE_900 })],
    }),
    // Moving active list selector highlight in sidebar
    makeLayer({
      ind: 3,
      nm: 'ActiveListSelector',
      op: 210,
      ks: makeTransform({
        p: easeMulti([
          { t: 0, v: [74, 58, 0] },
          { t: 55, v: [74, 58, 0] },
          { t: 75, v: [74, 102, 0] },
          { t: 135, v: [74, 102, 0] },
          { t: 155, v: [74, 146, 0] },
          { t: 190, v: [74, 146, 0] },
          { t: 208, v: [74, 58, 0] },
        ]),
      }),
      shapes: [
        makeRectShape({
          nm: 'Highlight',
          w: 94,
          h: 32,
          r: 7,
          fill: WHITE,
          stroke: { color: BLUE, width: 1.5 },
        }),
      ],
    }),
    // Sidebar background
    makeLayer({
      ind: 2,
      nm: 'SidebarBg',
      op: 210,
      ks: makeTransform({ p: [74, 110] }),
      shapes: [
        makeRectShape({ nm: 'Side', w: 112, h: 184, r: 10, fill: SLATE_100 }),
      ],
    }),
    // Outer frame (bottommost)
    makeLayer({
      ind: 1,
      nm: 'Frame',
      op: 210,
      ks: makeTransform({ p: [180, 110] }),
      shapes: [
        makeRectShape({
          nm: 'Outer',
          w: 328,
          h: 188,
          r: 12,
          fill: WHITE,
          stroke: { color: SLATE_200, width: 1.5 },
        }),
      ],
    }),
  ],
};

/**
 * 3. Check-Off & Reorder Lottie (360x220, 210 frames)
 * Depicts a task being ticked off, struck through, and moving cleanly below open work.
 * Ordered TOP-TO-BOTTOM.
 */
export const checkoffProgressLottie = {
  v: '5.7.4',
  fr: 60,
  ip: 0,
  op: 210,
  w: 360,
  h: 220,
  nm: 'CheckoffProgress',
  ddd: 0,
  assets: [],
  layers: [
    // Completing task elements (topmost)
    makeLayer({
      ind: 8,
      nm: 'CompletingTextStrike',
      op: 210,
      ks: makeTransform({
        p: easeMulti([
          { t: 0, v: [164, 66, 0] },
          { t: 75, v: [164, 66, 0] },
          { t: 105, v: [164, 158, 0] },
          { t: 185, v: [164, 158, 0] },
          { t: 208, v: [164, 66, 0] },
        ]),
      }),
      shapes: [
        makeTrimPathShape({
          nm: 'StrikeLine',
          points: [
            [-78, 0],
            [78, 0],
          ],
          color: SLATE_900,
          width: 2.2,
          endAnim: ease1D([
            { t: 45, v: 0 },
            { t: 68, v: 100 },
            { t: 185, v: 100 },
            { t: 205, v: 0 },
          ]),
        }),
        makeRectShape({ nm: 'Txt', w: 152, h: 8, r: 4, fill: SLATE_500 }),
      ],
    }),
    makeLayer({
      ind: 7,
      nm: 'CompletingCheck',
      op: 210,
      ks: makeTransform({
        p: easeMulti([
          { t: 0, v: [62, 66, 0] },
          { t: 75, v: [62, 66, 0] },
          { t: 105, v: [62, 158, 0] },
          { t: 185, v: [62, 158, 0] },
          { t: 208, v: [62, 66, 0] },
        ]),
        o: ease1D([
          { t: 0, v: 0 },
          { t: 35, v: 0 },
          { t: 40, v: 100 },
          { t: 185, v: 100 },
          { t: 205, v: 0 },
        ]),
      }),
      shapes: [
        makeTrimPathShape({
          nm: 'Tick',
          points: [
            [-4.5, 0.2],
            [-1.2, 3.5],
            [5, -3.2],
          ],
          color: WHITE,
          width: 2.2,
          endAnim: ease1D([
            { t: 36, v: 0 },
            { t: 54, v: 100 },
            { t: 185, v: 100 },
            { t: 205, v: 0 },
          ]),
        }),
      ],
    }),
    makeLayer({
      ind: 6,
      nm: 'CompletingBoxFill',
      op: 210,
      ks: makeTransform({
        p: easeMulti([
          { t: 0, v: [62, 66, 0] },
          { t: 75, v: [62, 66, 0] },
          { t: 105, v: [62, 158, 0] },
          { t: 185, v: [62, 158, 0] },
          { t: 208, v: [62, 66, 0] },
        ]),
        o: ease1D([
          { t: 0, v: 0 },
          { t: 28, v: 0 },
          { t: 38, v: 100 },
          { t: 185, v: 100 },
          { t: 205, v: 0 },
        ]),
      }),
      shapes: [
        makeRectShape({ nm: 'BlueFill', w: 18, h: 18, r: 5, fill: BLUE }),
      ],
    }),
    makeLayer({
      ind: 5,
      nm: 'CompletingBox',
      op: 210,
      ks: makeTransform({
        p: easeMulti([
          { t: 0, v: [62, 66, 0] },
          { t: 75, v: [62, 66, 0] },
          { t: 105, v: [62, 158, 0] },
          { t: 185, v: [62, 158, 0] },
          { t: 208, v: [62, 66, 0] },
        ]),
      }),
      shapes: [
        makeRectShape({
          nm: 'OutlineBox',
          w: 18,
          h: 18,
          r: 5,
          fill: WHITE,
          stroke: { color: SLATE_300, width: 1.5 },
        }),
      ],
    }),
    makeLayer({
      ind: 4,
      nm: 'CompletingRowBg',
      op: 210,
      ks: makeTransform({
        p: easeMulti([
          { t: 0, v: [180, 66, 0] },
          { t: 75, v: [180, 66, 0] },
          { t: 105, v: [180, 158, 0] },
          { t: 185, v: [180, 158, 0] },
          { t: 208, v: [180, 66, 0] },
        ]),
        o: ease1D([
          { t: 0, v: 100 },
          { t: 75, v: 100 },
          { t: 105, v: 70 },
          { t: 185, v: 70 },
          { t: 208, v: 100 },
        ]),
      }),
      shapes: [
        makeRectShape({
          nm: 'DoneCard',
          w: 284,
          h: 38,
          r: 8,
          fill: SLATE_100,
        }),
      ],
    }),
    // Lower task moving UP when top task is completed
    makeLayer({
      ind: 3,
      nm: 'SecondTaskText',
      op: 210,
      ks: makeTransform({
        p: easeMulti([
          { t: 0, v: [158, 114, 0] },
          { t: 75, v: [158, 114, 0] },
          { t: 105, v: [158, 66, 0] },
          { t: 185, v: [158, 66, 0] },
          { t: 208, v: [158, 114, 0] },
        ]),
      }),
      shapes: [
        makeRectShape({ nm: 'T2', w: 140, h: 8, r: 4, fill: SLATE_900 }),
      ],
    }),
    makeLayer({
      ind: 9,
      nm: 'SecondTaskBox',
      op: 210,
      ks: makeTransform({
        p: easeMulti([
          { t: 0, v: [62, 114, 0] },
          { t: 75, v: [62, 114, 0] },
          { t: 105, v: [62, 66, 0] },
          { t: 185, v: [62, 66, 0] },
          { t: 208, v: [62, 114, 0] },
        ]),
      }),
      shapes: [
        makeRectShape({
          nm: 'Box2',
          w: 18,
          h: 18,
          r: 5,
          fill: WHITE,
          stroke: { color: SLATE_300, width: 1.5 },
        }),
      ],
    }),
    makeLayer({
      ind: 2,
      nm: 'SecondTaskRising',
      op: 210,
      ks: makeTransform({
        p: easeMulti([
          { t: 0, v: [180, 114, 0] },
          { t: 75, v: [180, 114, 0] },
          { t: 105, v: [180, 66, 0] },
          { t: 185, v: [180, 66, 0] },
          { t: 208, v: [180, 114, 0] },
        ]),
      }),
      shapes: [
        makeRectShape({
          nm: 'OpenCard',
          w: 284,
          h: 38,
          r: 8,
          fill: WHITE,
          stroke: { color: SLATE_200, width: 1.2 },
        }),
      ],
    }),
    // Outer card container (bottommost)
    makeLayer({
      ind: 1,
      nm: 'Container',
      op: 210,
      ks: makeTransform({ p: [180, 110] }),
      shapes: [
        makeRectShape({
          nm: 'Card',
          w: 328,
          h: 188,
          r: 12,
          fill: WHITE,
          stroke: { color: SLATE_200, width: 1.5 },
        }),
      ],
    }),
  ],
};

/**
 * 4. Cloud Sync & Isolation Lottie (360x220, 180 frames)
 * Depicts a desktop screen and mobile screen staying synced via an encrypted path.
 * Ordered TOP-TO-BOTTOM.
 */
export const cloudSyncSecurityLottie = {
  v: '5.7.4',
  fr: 60,
  ip: 0,
  op: 180,
  w: 360,
  h: 220,
  nm: 'CloudSyncSecurity',
  ddd: 0,
  assets: [],
  layers: [
    // Moving packet traveling across sync path (topmost)
    makeLayer({
      ind: 8,
      nm: 'SyncPacket',
      op: 180,
      ks: makeTransform({
        p: easeMulti([
          { t: 0, v: [160, 110, 0] },
          { t: 85, v: [232, 110, 0] },
          { t: 180, v: [232, 110, 0] },
        ]),
        o: ease1D([
          { t: 0, v: 0 },
          { t: 12, v: 100 },
          { t: 75, v: 100 },
          { t: 90, v: 0 },
        ]),
      }),
      shapes: [makeCircleShape({ nm: 'Packet', d: 10, fill: BLUE })],
    }),
    // Dashed sync link
    makeLayer({
      ind: 7,
      nm: 'SyncPath',
      op: 180,
      ks: makeTransform({ p: [195, 110] }),
      shapes: [
        makeTrimPathShape({
          nm: 'Link',
          points: [
            [-36, 0],
            [36, 0],
          ],
          color: BLUE,
          width: 2,
          dash: [6, 6],
          endAnim: ease1D([
            { t: 0, v: 0 },
            { t: 85, v: 100 },
            { t: 155, v: 100 },
            { t: 178, v: 0 },
          ]),
        }),
      ],
    }),
    // Mobile phone contents (above PhoneFrame)
    makeLayer({
      ind: 9,
      nm: 'PhoneCheckTick',
      op: 180,
      ks: makeTransform({
        p: [274, 134],
        o: ease1D([
          { t: 0, v: 0 },
          { t: 95, v: 0 },
          { t: 112, v: 100 },
          { t: 165, v: 100 },
          { t: 179, v: 0 },
        ]),
      }),
      shapes: [
        makeTrimPathShape({
          nm: 'SyncTick',
          points: [
            [-4, 0.2],
            [-1, 3],
            [4.5, -3],
          ],
          color: WHITE,
          width: 2,
          endAnim: ease1D([
            { t: 98, v: 0 },
            { t: 118, v: 100 },
            { t: 165, v: 100 },
            { t: 179, v: 0 },
          ]),
        }),
      ],
    }),
    makeLayer({
      ind: 6,
      nm: 'PhoneCheckBadge',
      op: 180,
      ks: makeTransform({
        p: [274, 134],
        s: easeMulti([
          { t: 0, v: [85, 85, 100] },
          { t: 95, v: [85, 85, 100] },
          { t: 115, v: [108, 108, 100] },
          { t: 130, v: [100, 100, 100] },
        ]),
      }),
      shapes: [makeCircleShape({ nm: 'SyncDot', d: 20, fill: GREEN })],
    }),
    makeLayer({
      ind: 5,
      nm: 'PhoneSyncRow',
      op: 180,
      ks: makeTransform({
        p: [274, 102],
        o: ease1D([
          { t: 0, v: 40 },
          { t: 90, v: 40 },
          { t: 112, v: 100 },
          { t: 165, v: 100 },
          { t: 179, v: 40 },
        ]),
      }),
      shapes: [makeRectShape({ nm: 'PR1', w: 50, h: 16, r: 5, fill: BLUE_SOFT })],
    }),
    makeLayer({
      ind: 4,
      nm: 'MobileDevice',
      op: 180,
      ks: makeTransform({ p: [274, 110] }),
      shapes: [
        makeRectShape({
          nm: 'PhoneFrame',
          w: 76,
          h: 124,
          r: 12,
          fill: WHITE,
          stroke: { color: SLATE_300, width: 1.5 },
        }),
      ],
    }),
    // Desktop contents (above DesktopScreen)
    makeLayer({
      ind: 3,
      nm: 'DesktopBar2',
      op: 180,
      ks: makeTransform({ p: [94, 118] }),
      shapes: [makeRectShape({ nm: 'DB2', w: 86, h: 16, r: 5, fill: BLUE_SOFT })],
    }),
    makeLayer({
      ind: 2,
      nm: 'DesktopBars',
      op: 180,
      ks: makeTransform({ p: [94, 92] }),
      shapes: [makeRectShape({ nm: 'DB1', w: 86, h: 8, r: 4, fill: SLATE_900 })],
    }),
    makeLayer({
      ind: 1,
      nm: 'DesktopDevice',
      op: 180,
      ks: makeTransform({ p: [94, 110] }),
      shapes: [
        makeRectShape({
          nm: 'DesktopScreen',
          w: 122,
          h: 96,
          r: 10,
          fill: WHITE,
          stroke: { color: SLATE_300, width: 1.5 },
        }),
      ],
    }),
  ],
};

/**
 * 5. Empty State Lottie (180x120, 180 frames)
 * Gentle floating checklist card with a plus cue to prompt adding the first list/task.
 * Ordered TOP-TO-BOTTOM.
 */
export const emptyStateLottie = {
  v: '5.7.4',
  fr: 60,
  ip: 0,
  op: 180,
  w: 180,
  h: 120,
  nm: 'EmptyChecklistCue',
  ddd: 0,
  assets: [],
  layers: [
    makeLayer({
      ind: 4,
      nm: 'PlusBadge',
      op: 180,
      ks: makeTransform({
        p: easeMulti([
          { t: 0, v: [56, 46, 0] },
          { t: 90, v: [56, 40, 0] },
          { t: 180, v: [56, 46, 0] },
        ]),
        s: easeMulti([
          { t: 0, v: [100, 100, 100] },
          { t: 45, v: [112, 112, 100] },
          { t: 90, v: [100, 100, 100] },
        ]),
      }),
      shapes: [
        makeRectShape({ nm: 'PlusH', w: 8, h: 2, r: 1, fill: WHITE }),
        makeRectShape({ nm: 'PlusV', w: 2, h: 8, r: 1, fill: WHITE }),
        makeCircleShape({ nm: 'Dot', d: 16, fill: BLUE }),
      ],
    }),
    makeLayer({
      ind: 3,
      nm: 'Line2',
      op: 180,
      ks: makeTransform({
        p: easeMulti([
          { t: 0, v: [98, 72, 0] },
          { t: 90, v: [98, 66, 0] },
          { t: 180, v: [98, 72, 0] },
        ]),
      }),
      shapes: [makeRectShape({ nm: 'L2', w: 54, h: 7, r: 3.5, fill: BLUE_SOFT })],
    }),
    makeLayer({
      ind: 2,
      nm: 'Line1',
      op: 180,
      ks: makeTransform({
        p: easeMulti([
          { t: 0, v: [98, 46, 0] },
          { t: 90, v: [98, 40, 0] },
          { t: 180, v: [98, 46, 0] },
        ]),
      }),
      shapes: [makeRectShape({ nm: 'L1', w: 54, h: 7, r: 3.5, fill: SLATE_300 })],
    }),
    makeLayer({
      ind: 1,
      nm: 'Pad',
      op: 180,
      ks: makeTransform({
        p: easeMulti([
          { t: 0, v: [90, 62, 0] },
          { t: 90, v: [90, 56, 0] },
          { t: 180, v: [90, 62, 0] },
        ]),
      }),
      shapes: [
        makeRectShape({
          nm: 'PadCard',
          w: 112,
          h: 76,
          r: 10,
          fill: WHITE,
          stroke: { color: SLATE_200, width: 1.5 },
        }),
      ],
    }),
  ],
};
