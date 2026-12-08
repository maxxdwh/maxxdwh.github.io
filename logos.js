// Logo soup: make every logo monochrome, trim its whitespace,
// and size it so each one carries the same visual weight.
(function () {
  const BASE_AREA = 34 * 34;   // target ink-box area in px
  const MAX_W = 104;
  const MAX_H = 34;

  function process(img) {
    return new Promise((resolve) => {
      const src = new Image();
      src.onload = () => {
        const ar = (src.naturalWidth || 300) / (src.naturalHeight || 100);
        const W = 600, H = Math.round(W / ar);
        const c = document.createElement('canvas');
        c.width = W; c.height = H;
        const ctx = c.getContext('2d', { willReadFrequently: true });
        ctx.drawImage(src, 0, 0, W, H);
        const d = ctx.getImageData(0, 0, W, H);
        const px = d.data;
        let minX = W, minY = H, maxX = -1, maxY = -1, ink = 0;
        for (let i = 0; i < px.length; i += 4) {
          const a = px[i + 3];
          const lum = (0.2126 * px[i] + 0.7152 * px[i + 1] + 0.0722 * px[i + 2]) / 255;
          // White details inside a logo become holes, everything else becomes ink
          const keep = a > 20 && lum < 0.85 ? a : 0;
          px[i] = px[i + 1] = px[i + 2] = 0;
          px[i + 3] = keep;
          if (keep) {
            const p = i / 4, x = p % W, y = (p / W) | 0;
            if (x < minX) minX = x; if (x > maxX) maxX = x;
            if (y < minY) minY = y; if (y > maxY) maxY = y;
            ink += keep / 255;
          }
        }
        if (maxX < 0) return resolve(null);
        ctx.putImageData(d, 0, 0);
        const bw = maxX - minX + 1, bh = maxY - minY + 1;
        const out = document.createElement('canvas');
        out.width = bw; out.height = bh;
        out.getContext('2d').drawImage(c, minX, minY, bw, bh, 0, 0, bw, bh);
        resolve({ url: out.toDataURL(), ar: bw / bh, density: ink / (bw * bh) });
      };
      src.onerror = () => resolve(null);
      src.src = img.src;
    });
  }

  const imgs = [...document.querySelectorAll('.logos img')];
  Promise.all(imgs.map(process)).then((results) => {
    const ok = results.filter(Boolean);
    const avgDensity = ok.reduce((s, r) => s + r.density, 0) / ok.length;
    results.forEach((r, i) => {
      const img = imgs[i];
      if (!r) return;
      // Equal area, then nudge for density so heavy marks don't shout
      const k = Math.pow(avgDensity / r.density, 0.5) ;
      const area = BASE_AREA * Math.min(Math.max(k, 0.75), 1.6);
      const nudge = parseFloat(img.dataset.scale || '1');
      let w = Math.sqrt(area * nudge * r.ar), h = Math.sqrt(area * nudge / r.ar);
      const cap = Math.sqrt(nudge);
      const fit = Math.min(1, (MAX_W * cap) / w, (MAX_H * cap) / h);
      w *= fit; h *= fit;
      const el = document.createElement('span');
      el.className = 'logo';
      el.setAttribute('role', 'img');
      el.setAttribute('aria-label', img.alt);
      el.style.width = w.toFixed(1) + 'px';
      el.style.height = h.toFixed(1) + 'px';
      el.style.webkitMaskImage = el.style.maskImage = 'url(' + r.url + ')';
      img.replaceWith(el);
    });
  });
})();
