(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.EffectLib = root.EffectLib || {};
  root.EffectLib.effects = root.EffectLib.effects || {};
  root.EffectLib.effects.risograph = api;
  if (root.EffectLib.core && root.EffectLib.core.EffectRegistry) {
    root.EffectLib.core.EffectRegistry.register(api.definition);
  } else if (root.EffectRegistry && typeof root.EffectRegistry.register === 'function') {
    root.EffectRegistry.register(api.definition);
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const RISO_PAPER = '#f4eee0';

  const INK_PALETTE = {
    'fluorescent-pink': { label: 'Fluorescent pink', rgb: [255, 72, 176] },
    'fluorescent-orange': { label: 'Fluorescent orange', rgb: [255, 105, 0] },
    'fluorescent-yellow': { label: 'Fluorescent yellow', rgb: [252, 238, 0] },
    'fluorescent-blue': { label: 'Fluorescent blue', rgb: [0, 169, 255] },
    'bright-red': { label: 'Bright red', rgb: [238, 45, 110] },
    'blue': { label: 'Blue', rgb: [31, 63, 191] },
    'teal': { label: 'Teal', rgb: [0, 131, 138] },
    'green': { label: 'Green', rgb: [0, 169, 92] },
    'black': { label: 'Black', rgb: [35, 31, 32] },
  };

  const INK_OPTIONS = Object.keys(INK_PALETTE).map(value => ({
    value,
    label: INK_PALETTE[value].label,
  }));

  const BAYER = [
    [0, 8, 2, 10],
    [12, 4, 14, 6],
    [3, 11, 1, 9],
    [15, 7, 13, 5],
  ];

  function defaultCreateCanvas(w, h) {
    if (typeof document !== 'undefined' && document.createElement) {
      const c = document.createElement('canvas');
      c.width = w; c.height = h;
      return c;
    }
    return {
      width: w,
      height: h,
      getContext: () => ({
        canvas: { width: w, height: h },
        fillStyle: '', strokeStyle: '', lineWidth: 1, globalAlpha: 1, globalCompositeOperation: 'source-over',
        clearRect: () => {}, fillRect: () => {}, beginPath: () => {}, closePath: () => {},
        moveTo: () => {}, lineTo: () => {}, arc: () => {}, fill: () => {}, stroke: () => {},
        drawImage: () => {}, getImageData: () => ({ data: new Uint8ClampedArray(w * h * 4) }),
        putImageData: () => {}, createImageData: (cw, ch) => ({ data: new Uint8ClampedArray(cw * ch * 4) }),
        createRadialGradient: () => ({ addColorStop: () => {} }),
      }),
    };
  }

  function clamp(v, min, max) {
    return Math.min(max, Math.max(min, v));
  }

  function resolveInk(id, fallback) {
    return INK_PALETTE[id] ? id : fallback;
  }

  function inkAlpha(base, inkLook) {
    return inkLook === 'wet' ? Math.min(1, base + 0.06) : base;
  }

  function makeNoiseCanvasLocal(w, h, opacity, random, createCanvas) {
    const rng = typeof random === 'function' ? random : Math.random;
    const createC = typeof createCanvas === 'function' ? createCanvas : defaultCreateCanvas;
    const c = createC(w, h);
    const cx = c.getContext('2d');
    const id = cx.createImageData(w, h);
    const d = id.data;
    for (let i = 0; i < d.length; i += 4) {
      const v = 128 + (rng() - 0.5) * 220;
      d[i] = d[i + 1] = d[i + 2] = v;
      d[i + 3] = rng() * 255 * opacity;
    }
    cx.putImageData(id, 0, 0);
    return c;
  }

  function makeMottleCanvas(w, h, amount, random, createCanvas) {
    const rng = typeof random === 'function' ? random : Math.random;
    const createC = typeof createCanvas === 'function' ? createCanvas : defaultCreateCanvas;
    const c = createC(w, h);
    const cx = c.getContext('2d');
    const id = cx.createImageData(w, h);
    const d = id.data;
    const blotches = Math.max(6, Math.round(10 + amount * 18));
    const centers = [];
    for (let i = 0; i < blotches; i++) {
      centers.push({
        x: rng() * w,
        y: rng() * h,
        r: (0.08 + rng() * 0.22) * Math.min(w, h),
        a: (rng() - 0.5) * 0.55 * amount,
      });
    }
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        let v = 128;
        for (let b = 0; b < centers.length; b++) {
          const c0 = centers[b];
          const dx = x - c0.x;
          const dy = y - c0.y;
          const dist2 = dx * dx + dy * dy;
          const r2 = c0.r * c0.r;
          if (dist2 < r2) {
            const t = 1 - dist2 / r2;
            v += c0.a * t * 255;
          }
        }
        const i = (y * w + x) * 4;
        const vv = clamp(v, 0, 255);
        d[i] = d[i + 1] = d[i + 2] = vv;
        d[i + 3] = Math.round(255 * clamp(0.12 + amount * 0.28, 0, 0.55));
      }
    }
    cx.putImageData(id, 0, 0);
    return c;
  }

  // Build one risograph ink plate from the source pixels (no demo shapes).
  // Each ink uses a distinct colour channel and an ordered-dither screen so
  // the plate follows the actual artwork, then gets ink grain and mottle.
  function sourcePlate(src, w, h, plateIndex, rgb, alpha, mottle, random, createCanvas) {
    const createC = typeof createCanvas === 'function' ? createCanvas : defaultCreateCanvas;
    const rng = typeof random === 'function' ? random : Math.random;
    const plate = createC(w, h);
    plate.width = w; plate.height = h;
    const pctx = plate.getContext('2d');
    const out = pctx.createImageData(w, h);
    const od = out.data;
    const sd = src.data;
    const channel = plateIndex % 3;
    const lift = 0.7 + mottle * 0.25;

    for (let y = 0; y < h; y++) {
      const row = BAYER[y & 3];
      for (let x = 0; x < w; x++) {
        const si = (y * w + x) * 4;
        const r = sd[si], g = sd[si + 1], b = sd[si + 2];
        const channelValue = channel === 0 ? r : (channel === 1 ? g : b);
        const lum = 0.299 * r + 0.587 * g + 0.114 * b;
        const darkness = clamp(1 - (channelValue * 0.65 + lum * 0.35) / 255, 0, 1);
        const threshold = (row[x & 3] + 0.5) / 16;
        const covered = darkness > threshold ? 1 : 0;
        const jitter = 0.82 + rng() * 0.18;
        const oi = si;
        od[oi] = rgb[0];
        od[oi + 1] = rgb[1];
        od[oi + 2] = rgb[2];
        od[oi + 3] = Math.round(255 * clamp(alpha * lift * covered * jitter, 0, 1));
      }
    }
    pctx.putImageData(out, 0, 0);

    const grain = makeNoiseCanvasLocal(w, h, 0.10 + mottle * 0.18, rng, createC);
    pctx.globalCompositeOperation = 'destination-in';
    pctx.drawImage(grain, 0, 0);
    pctx.globalCompositeOperation = 'source-atop';
    pctx.globalAlpha = 0.35 + mottle * 0.25;
    pctx.drawImage(grain, 0, 0);
    if (mottle > 0.01) {
      pctx.globalAlpha = 0.2 + mottle * 0.4;
      pctx.drawImage(makeMottleCanvas(w, h, mottle, rng, createC), 0, 0);
    }
    pctx.globalAlpha = 1;
    pctx.globalCompositeOperation = 'source-over';
    return plate;
  }

  function plateOffset(index, off) {
    const dirs = [[1, -1], [-1, 1], [1, 1], [-1, -1]];
    const d = dirs[index % dirs.length];
    return { x: d[0] * off, y: d[1] * off };
  }

  function drawRegistrationMarks(ctx, w, h, off, shifted) {
    const m = Math.max(8, Math.round(Math.min(w, h) * 0.03));
    const inset = Math.max(10, Math.round(Math.min(w, h) * 0.05));
    const s = shifted ? off : 0;
    const marks = [
      [inset + s, inset - s],
      [w - inset - s, inset + s],
      [inset - s, h - inset + s],
      [w - inset + s, h - inset - s],
    ];

    ctx.strokeStyle = 'rgba(35,31,32,0.55)';
    ctx.lineWidth = 1;
    marks.forEach(([x, y]) => {
      ctx.beginPath();
      ctx.moveTo(x - m, y);
      ctx.lineTo(x + m, y);
      ctx.moveTo(x, y - m);
      ctx.lineTo(x, y + m);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(x, y, Math.max(3, m * 0.45), 0, Math.PI * 2);
      ctx.stroke();
    });

    const edges = [
      [w / 2 + s, inset - s],
      [w / 2 - s, h - inset + s],
      [inset + s, h / 2 + s],
      [w - inset - s, h / 2 - s],
    ];
    edges.forEach(([x, y]) => {
      ctx.beginPath();
      ctx.moveTo(x - m * 0.7, y);
      ctx.lineTo(x + m * 0.7, y);
      ctx.moveTo(x, y - m * 0.7);
      ctx.lineTo(x, y + m * 0.7);
      ctx.stroke();
    });
  }

  const definition = {
    id: 'risograph',
    name: 'Risograph',
    family: 'print',
    badge: { text: 'Riso', tone: 'riso' },
    description: 'Risograph-style overprint applied to the supplied artwork: fluorescent inks, 2-4 ink stacking, registration marks, mottle, and wet/dry ink look.',
    controls: [
      { id: 'offset', type: 'range', label: 'Misregistration', min: 0, max: 0.02, step: 0.001, default: 0.006 },
      { id: 'inkCount', type: 'range', label: 'Ink count', min: 2, max: 4, step: 1, default: 3 },
      { id: 'ink1', type: 'enum', label: 'Ink 1', options: INK_OPTIONS, default: 'fluorescent-pink' },
      { id: 'ink2', type: 'enum', label: 'Ink 2', options: INK_OPTIONS, default: 'blue' },
      { id: 'ink3', type: 'enum', label: 'Ink 3', options: INK_OPTIONS, default: 'fluorescent-yellow' },
      { id: 'ink4', type: 'enum', label: 'Ink 4', options: INK_OPTIONS, default: 'fluorescent-orange' },
      { id: 'showRegistrationMarks', type: 'toggle', label: 'Registration marks', default: false },
      { id: 'shiftMarks', type: 'toggle', label: 'Shift marks', default: true },
      { id: 'mottle', type: 'range', label: 'Ink mottle', min: 0, max: 1, step: 0.01, default: 0.35 },
      { id: 'inkLook', type: 'enum', label: 'Ink look', options: [{ value: 'matte', label: 'Dry matte' }, { value: 'wet', label: 'Soy wet' }], default: 'matte' },
    ],
    defaults: {
      offset: 0.006,
      inkCount: 3,
      ink1: 'fluorescent-pink',
      ink2: 'blue',
      ink3: 'fluorescent-yellow',
      ink4: 'fluorescent-orange',
      showRegistrationMarks: true,
      shiftMarks: true,
      mottle: 0.35,
      inkLook: 'matte',
    },
    render(input) {
      const canvas = input.canvas;
      const ctx = input.ctx || canvas.getContext('2d');
      const width = input.width || canvas.width;
      const height = input.height || canvas.height;
      const random = input.random;
      const createCanvas = input.createCanvas || defaultCreateCanvas;
      const params = input.params || {};
      const def = definition;

      const offset = typeof params.offset === 'number' ? params.offset : def.defaults.offset;
      const inkCount = clamp(Math.round(typeof params.inkCount === 'number' ? params.inkCount : def.defaults.inkCount), 2, 4);
      const mottle = clamp(typeof params.mottle === 'number' ? params.mottle : def.defaults.mottle, 0, 1);
      const inkLook = params.inkLook === 'wet' ? 'wet' : 'matte';
      const showRegistrationMarks = Boolean(params.showRegistrationMarks);
      const shiftMarks = params.shiftMarks !== false;

      const base = createCanvas(width, height);
      base.width = width; base.height = height;
      const bctx = base.getContext('2d');
      if (input.source && typeof input.source.draw === 'function') {
        input.source.draw(bctx, width, height);
      }

      let src = null;
      try { src = bctx.getImageData(0, 0, width, height); } catch (e) { src = null; }

      ctx.fillStyle = RISO_PAPER;
      ctx.fillRect(0, 0, width, height);
      ctx.globalAlpha = 0.55;
      ctx.drawImage(base, 0, 0);
      ctx.globalAlpha = 1;

      const inks = [
        resolveInk(params.ink1, def.defaults.ink1),
        resolveInk(params.ink2, def.defaults.ink2),
        resolveInk(params.ink3, def.defaults.ink3),
        resolveInk(params.ink4, def.defaults.ink4),
      ].slice(0, inkCount);

      const off = Math.max(2, Math.round(width * offset));
      const plateAlphaBase = inkLook === 'wet' ? 0.95 : 0.9;

      if (src) {
        ctx.globalCompositeOperation = 'multiply';
        for (let i = 0; i < inks.length; i++) {
          const rgb = (INK_PALETTE[inks[i]] || INK_PALETTE['bright-red']).rgb;
          const alpha = inkAlpha(plateAlphaBase - i * 0.01, inkLook);
          const plate = sourcePlate(src, width, height, i, rgb, alpha, mottle, random, createCanvas);
          const po = plateOffset(i, off);
          ctx.drawImage(plate, po.x, po.y);
        }
        ctx.globalCompositeOperation = 'source-over';
      }

      if (showRegistrationMarks) {
        drawRegistrationMarks(ctx, width, height, off, shiftMarks);
      }

      if (mottle > 0.01) {
        ctx.globalAlpha = 0.03 + mottle * 0.08;
        ctx.drawImage(makeMottleCanvas(width, height, mottle, random, createCanvas), 0, 0);
        ctx.globalAlpha = 1;
      }

      ctx.globalAlpha = inkLook === 'wet' ? 0.04 : 0.06;
      ctx.drawImage(makeNoiseCanvasLocal(width, height, 1, random, createCanvas), 0, 0);
      ctx.globalAlpha = 1;

      const grad = ctx.createRadialGradient(width / 2, height / 2, width * 0.2, width / 2, height / 2, width * 0.75);
      grad.addColorStop(0, 'rgba(0,0,0,0)');
      grad.addColorStop(1, inkLook === 'wet' ? 'rgba(40,30,10,0.08)' : 'rgba(40,30,10,0.10)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);
    },
  };

  return { definition };
});
