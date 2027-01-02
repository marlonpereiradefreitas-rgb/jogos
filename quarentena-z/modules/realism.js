/* Quarentena Z — acabamento realista das imagens prontas: cor menos berrante, granulado de material,
 * luz quente vinda do alto à esquerda e sombra fria embaixo. Só composição de canvas (sem ler pixels).
 */
(function (root) {
  'use strict';
  let tmp = null, noise = null;
  function noiseTile() {
    if (noise) return noise;
    noise = document.createElement('canvas'); noise.width = noise.height = 96;
    const g = noise.getContext('2d');
    let s = 91;
    const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 1900; i++) { const v = r() < .5 ? 0 : 255; g.fillStyle = 'rgba(' + v + ',' + v + ',' + v + ',' + (.1 + r() * .24) + ')'; const d = r() < .9 ? 1 : 2; g.fillRect(Math.floor(r() * 96), Math.floor(r() * 96), d, d); }
    return noise;
  }
  /* cv: imagem pronta de uma tropa ou fera. o = {desat, grain, light} de 0 a 1 */
  function finish(cv, o) {
    o = o || {};
    const g = cv.getContext('2d'), w = cv.width, h = cv.height;
    if (!w || !h) return;
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
    const desat = o.desat === undefined ? .3 : o.desat;
    if (desat > 0) {
      if (!tmp) tmp = document.createElement('canvas');
      if (tmp.width < w || tmp.height < h) { tmp.width = Math.max(tmp.width, w); tmp.height = Math.max(tmp.height, h); }
      const t = tmp.getContext('2d');
      t.globalCompositeOperation = 'source-over'; t.clearRect(0, 0, tmp.width, tmp.height);
      t.fillStyle = '#808080'; t.fillRect(0, 0, w, h);
      t.globalCompositeOperation = 'destination-in'; t.drawImage(cv, 0, 0);
      g.globalCompositeOperation = 'saturation'; g.globalAlpha = desat;
      g.drawImage(tmp, 0, 0, w, h, 0, 0, w, h);
    }
    g.globalCompositeOperation = 'source-atop';
    g.globalAlpha = o.grain === undefined ? .55 : o.grain;
    const p = g.createPattern(noiseTile(), 'repeat'); g.fillStyle = p; g.fillRect(0, 0, w, h);
    g.globalAlpha = o.light === undefined ? 1 : o.light;
    const a = g.createLinearGradient(w * .2, h * .08, w * .82, h * .95);
    a.addColorStop(0, 'rgba(255,236,200,.2)'); a.addColorStop(.45, 'rgba(255,236,200,0)'); a.addColorStop(1, 'rgba(6,10,20,.34)');
    g.fillStyle = a; g.fillRect(0, 0, w, h);
    g.restore();
  }
  root.QZ_REAL = { finish };
})(typeof window !== 'undefined' ? window : globalThis);
