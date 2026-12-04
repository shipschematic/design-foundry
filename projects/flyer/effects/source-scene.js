(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.EffectLib = root.EffectLib || {};
  root.EffectLib.sourceScene = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  function drawSourceScene(ctx, w, h) {
    ctx.clearRect(0, 0, w, h);

    // Paper
    ctx.fillStyle = '#f4efe2';
    ctx.fillRect(0, 0, w, h);

    const cx = w / 2;
    const cy = h / 2;
    const s = Math.min(w, h);

    // Big circle (deep ink)
    ctx.beginPath();
    ctx.arc(cx - s * 0.14, cy - s * 0.10, s * 0.27, 0, Math.PI * 2);
    ctx.fillStyle = '#2b2d42';
    ctx.fill();

    // Square (red)
    ctx.fillStyle = '#e63946';
    ctx.fillRect(cx + s * 0.04, cy - s * 0.24, s * 0.30, s * 0.30);

    // Triangle (blue)
    ctx.beginPath();
    ctx.moveTo(cx - s * 0.34, cy + s * 0.30);
    ctx.lineTo(cx + s * 0.04, cy + s * 0.30);
    ctx.lineTo(cx - s * 0.15, cy + s * 0.02);
    ctx.closePath();
    ctx.fillStyle = '#457b9d';
    ctx.fill();

    // Ring (teal)
    ctx.beginPath();
    ctx.arc(cx + s * 0.22, cy + s * 0.18, s * 0.155, 0, Math.PI * 2);
    ctx.lineWidth = s * 0.045;
    ctx.strokeStyle = '#2a9d8f';
    ctx.stroke();

    // Small accent dots (orange)
    ctx.fillStyle = '#f4a261';
    [[0.26, 0.22], [0.72, 0.68], [0.18, 0.74]].forEach(([x, y]) => {
      ctx.beginPath();
      ctx.arc(x * w, y * h, s * 0.038, 0, Math.PI * 2);
      ctx.fill();
    });

    // A small inner square on the big circle for overlap interest
    ctx.fillStyle = '#f1c453';
    ctx.fillRect(cx - s * 0.24, cy - s * 0.18, s * 0.10, s * 0.10);
  }

  function defaultCreateCanvas(w, h) {
    if (typeof document !== 'undefined' && document.createElement) {
      const c = document.createElement('canvas');
      c.width = w; c.height = h;
      return c;
    }
    return {
      width: w, height: h,
      getContext: () => ({
        createImageData: (cw, ch) => ({ data: new Uint8ClampedArray(cw * ch * 4) }),
        putImageData: () => {},
      }),
    };
  }

  function makeNoiseCanvas(w, h, opacity, random, createCanvas) {
    const rng = typeof random === 'function' ? random : Math.random;
    const c = (typeof createCanvas === 'function' ? createCanvas : defaultCreateCanvas)(w, h);
    c.width = w; c.height = h;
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

  const sourceScene = {
    kind: 'scene',
    draw: drawSourceScene,
  };

  return { drawSourceScene, makeNoiseCanvas, sourceScene };
});
