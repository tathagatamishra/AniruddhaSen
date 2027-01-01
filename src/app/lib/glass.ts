/**
 * Real glass for the web: every glass surface gets its own SVG filter that is used as a `backdrop-filter`.
 *
 * How it works (the same idea Apple's "Liquid Glass" and physically-based web demos use):
 *  1. The glass slab is modelled as a rounded rectangle whose edge ("bezel") is a convex, squircle-shaped lens.
 *  2. For every pixel of the bezel we know the surface height h(t) and slope, so the surface NORMAL.
 *  3. Snell's law (air n=1 -> glass n=1.5) gives how far that normal bends a ray travelling down through the glass;
 *     times the glass thickness that is a pixel DISPLACEMENT toward the centre of the slab.
 *  4. The displacements are baked into an image (R = dx, G = dy, 128 = none) and fed to <feDisplacementMap>, which
 *     re-samples what is BEHIND the element -> the background really bends at the rim and stays flat in the middle.
 *  5. Red, green and blue use slightly different displacement scales (chromatic dispersion, like real glass).
 *  6. A light-direction specular + Fresnel rim image is composited on top, and a tiny blur gives the frost.
 * Chromium supports SVG filters inside backdrop-filter; other browsers get a frosted-glass fallback in CSS.
 */
const SELECTOR = '[data-slot="card"], aside, [data-glass]';
const SVG_NS = 'http://www.w3.org/2000/svg';
const IOR = 1.5;

interface Entry { el: HTMLElement; id: string; key: string; node: SVGFilterElement; live: boolean }

let svg: SVGSVGElement | null = null;
let on = false;
let seq = 0;
const entries = new Map<HTMLElement, Entry>();
const cache = new Map<string, { disp: string; spec: string; scale: number }>();
let mo: MutationObserver | null = null;
let ro: ResizeObserver | null = null;
let io: IntersectionObserver | null = null;

export const glassSupported = () =>
  typeof CSS !== 'undefined' && !!(window as any).chrome && CSS.supports('backdrop-filter', 'url(#x)');

/* signed distance from a point to a rounded rectangle centred at the origin (negative inside) */
function sdRoundRect(px: number, py: number, hw: number, hh: number, r: number) {
  const qx = Math.abs(px) - (hw - r), qy = Math.abs(py) - (hh - r);
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r;
}

/** Build the displacement map and the specular map for a w x h slab. */
function buildMaps(w: number, h: number, radius: number, bezel: number, thickness: number) {
  const k = Math.min(1, 420 / Math.max(w, h));            // keep the bitmaps small; the filter stretches them
  const W = Math.max(8, Math.round(w * k)), H = Math.max(8, Math.round(h * k));
  const r = Math.min(radius, w / 2, h / 2), bz = Math.max(2, Math.min(bezel, r, w / 2 - 1, h / 2 - 1));
  const dispC = document.createElement('canvas'), specC = document.createElement('canvas');
  dispC.width = specC.width = W; dispC.height = specC.height = H;
  const dctx = dispC.getContext('2d')!, sctx = specC.getContext('2d')!;
  const dimg = dctx.createImageData(W, H), simg = sctx.createImageData(W, H);
  const light = [-0.62, -0.78];                           // light from the top-left
  let maxD = 0;
  const vecs = new Float32Array(W * H * 2), spec = new Float32Array(W * H);
  const eps = 0.75;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const px = (x + 0.5) / k - w / 2, py = (y + 0.5) / k - h / 2;
    const d = -sdRoundRect(px, py, w / 2, h / 2, r);      // distance inside the edge
    const i = y * W + x;
    if (d < 0 || d >= bz) { continue; }
    // outward normal of the slab outline (gradient of the SDF)
    let nx = sdRoundRect(px + eps, py, w / 2, h / 2, r) - sdRoundRect(px - eps, py, w / 2, h / 2, r);
    let ny = sdRoundRect(px, py + eps, w / 2, h / 2, r) - sdRoundRect(px, py - eps, w / 2, h / 2, r);
    const nl = Math.hypot(nx, ny) || 1; nx /= nl; ny /= nl;
    const t = d / bz;                                      // 0 at the rim, 1 where the surface goes flat
    // convex squircle height profile  y = (1-(1-t)^4)^(1/4)  and its slope
    const u = 1 - t, hgt = Math.pow(1 - Math.pow(u, 4), 0.25);
    const slope = t < 0.002 ? 40 : (Math.pow(u, 3)) / Math.pow(Math.max(1 - Math.pow(u, 4), 1e-4), 0.75);
    const tilt = Math.atan(slope * (bz * 0.5) / (bz));     // surface tilt angle
    const refr = Math.asin(Math.min(0.999, Math.sin(tilt) / IOR));
    const bend = Math.tan(tilt - refr) * thickness * (1 - 0.35 * hgt); // lateral shift after crossing the slab
    const m = Math.min(bend, bz * 1.6);
    vecs[i * 2] = -nx * m; vecs[i * 2 + 1] = -ny * m;     // sample from toward the centre (magnifying rim)
    if (m > maxD) maxD = m;
    // specular: a bright line where the surface faces the light, plus a fainter one opposite (bounce light), both fading inward
    const facing = Math.max(0, nx * light[0] + ny * light[1]), back = Math.max(0, -nx * light[0] - ny * light[1]);
    const rim = Math.pow(1 - t, 5);
    spec[i] = Math.min(1, (Math.pow(facing, 1.8) * 0.55 + Math.pow(back, 1.8) * 0.26) * rim + 0.06 * Math.pow(1 - t, 9));
  }
  const S = Math.max(1, maxD);
  for (let i = 0; i < W * H; i++) {
    const vx = vecs[i * 2] / S, vy = vecs[i * 2 + 1] / S;  // -1..1
    dimg.data[i * 4] = Math.round(128 + vx * 127); dimg.data[i * 4 + 1] = Math.round(128 + vy * 127);
    dimg.data[i * 4 + 2] = 128; dimg.data[i * 4 + 3] = 255;
    simg.data[i * 4] = simg.data[i * 4 + 1] = simg.data[i * 4 + 2] = 255;
    simg.data[i * 4 + 3] = Math.round(spec[i] * 255);
  }
  dctx.putImageData(dimg, 0, 0); sctx.putImageData(simg, 0, 0);
  return { disp: dispC.toDataURL(), spec: specC.toDataURL(), scale: S * 2 };   // feDisplacementMap moves by scale * (value - .5)
}

function makeFilter(id: string, w: number, h: number, maps: { disp: string; spec: string; scale: number }, frost: number) {
  const f = document.createElementNS(SVG_NS, 'filter');
  f.setAttribute('id', id); f.setAttribute('color-interpolation-filters', 'sRGB');
  f.setAttribute('filterUnits', 'userSpaceOnUse'); f.setAttribute('primitiveUnits', 'userSpaceOnUse');
  f.setAttribute('x', '0'); f.setAttribute('y', '0'); f.setAttribute('width', String(w)); f.setAttribute('height', String(h));
  const S = maps.scale;
  f.innerHTML = `
    <feGaussianBlur in="SourceGraphic" stdDeviation="${frost}" result="blur"/>
    <feImage href="${maps.disp}" x="0" y="0" width="${w}" height="${h}" preserveAspectRatio="none" result="map"/>
    <feDisplacementMap in="blur" in2="map" scale="${(S * 0.97).toFixed(2)}" xChannelSelector="R" yChannelSelector="G" result="dR"/>
    <feColorMatrix in="dR" type="matrix" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="r"/>
    <feDisplacementMap in="blur" in2="map" scale="${S.toFixed(2)}" xChannelSelector="R" yChannelSelector="G" result="dG"/>
    <feColorMatrix in="dG" type="matrix" values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0" result="g"/>
    <feDisplacementMap in="blur" in2="map" scale="${(S * 1.03).toFixed(2)}" xChannelSelector="R" yChannelSelector="G" result="dB"/>
    <feColorMatrix in="dB" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0" result="b"/>
    <feBlend in="r" in2="g" mode="screen" result="rg"/>
    <feBlend in="rg" in2="b" mode="screen" result="rgb"/>
    <feColorMatrix in="rgb" type="saturate" values="1.35" result="sat"/>
    <feImage href="${maps.spec}" x="0" y="0" width="${w}" height="${h}" preserveAspectRatio="none" result="spec"/>
    <feBlend in="spec" in2="sat" mode="screen"/>`;
  return f;
}

function cornerRadius(el: HTMLElement) {
  const v = parseFloat(getComputedStyle(el).borderTopLeftRadius);
  return Number.isFinite(v) ? v : 0;
}

function update(el: HTMLElement) {
  const en = entries.get(el); if (!en) return;
  const w = Math.round(el.offsetWidth), h = Math.round(el.offsetHeight);
  if (w < 8 || h < 8) return;
  const r = cornerRadius(el) || 14;
  const bezel = Math.min(Math.max(12, r * 1.35), 34), thickness = Math.min(64, 20 + r * 1.5);
  const key = `${Math.round(w / 2)}x${Math.round(h / 2)}:${Math.round(r)}`;
  if (key === en.key) return;
  let maps = cache.get(key);
  if (!maps) { maps = buildMaps(w, h, r, bezel, thickness); cache.set(key, maps); if (cache.size > 60) cache.delete(cache.keys().next().value!); }
  const nf = makeFilter(en.id, w, h, maps, 1.1);
  en.node.replaceWith(nf); en.node = nf; en.key = key;
}

function track(el: HTMLElement) {
  if (entries.has(el) || !svg) return;
  const id = `glass-${++seq}`;
  const node = document.createElementNS(SVG_NS, 'filter') as SVGFilterElement;
  svg.appendChild(node);
  node.setAttribute('id', id);
  const en: Entry = { el, id, key: '', node, live: false };
  entries.set(el, en);
  el.setAttribute('data-glass-on', '');
  el.style.setProperty('--glass-bf', `url(#${id})`);
  ro?.observe(el); io?.observe(el);
  update(el);
}

function untrack(el: HTMLElement) {
  const en = entries.get(el); if (!en) return;
  en.node.remove(); entries.delete(el);
  ro?.unobserve(el); io?.unobserve(el);
  el.removeAttribute('data-glass-on'); el.classList.remove('glass-live'); el.style.removeProperty('--glass-bf');
}

function scan() { document.querySelectorAll<HTMLElement>(SELECTOR).forEach(track); for (const el of [...entries.keys()]) if (!el.isConnected) untrack(el); }

export function enableGlass() {
  if (on) return; on = true;
  document.documentElement.classList.toggle('glass-refract', glassSupported());
  svg = document.createElementNS(SVG_NS, 'svg') as SVGSVGElement;
  svg.setAttribute('width', '0'); svg.setAttribute('height', '0'); svg.setAttribute('aria-hidden', 'true');
  svg.style.cssText = 'position:fixed;left:0;top:0;width:0;height:0;pointer-events:none';
  document.body.appendChild(svg);
  ro = new ResizeObserver((list) => list.forEach((e) => update(e.target as HTMLElement)));
  // only surfaces that are on screen (plus a margin) carry the expensive refraction filter
  io = new IntersectionObserver((list) => list.forEach((e) => {
    const en = entries.get(e.target as HTMLElement); if (!en) return;
    en.live = e.isIntersecting; en.el.classList.toggle('glass-live', e.isIntersecting);
  }), { rootMargin: '120px' });
  scan();
  mo = new MutationObserver(() => { window.clearTimeout((scan as any)._t); (scan as any)._t = window.setTimeout(scan, 120); });
  mo.observe(document.body, { childList: true, subtree: true });
}

export function disableGlass() {
  if (!on) return; on = false;
  mo?.disconnect(); ro?.disconnect(); io?.disconnect(); mo = ro = io = null;
  for (const el of [...entries.keys()]) untrack(el);
  svg?.remove(); svg = null; cache.clear();
  document.documentElement.classList.remove('glass-refract');
}
