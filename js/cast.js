// The cast: clay-style 3D characters built from simple shapes, with a small rig.
import * as T from '../vendor/three.module.js';

export const CAST = {
  dez:     { name: 'Dez',         about: '20, the lead, from Ontario. Geeked, trying very hard to act normal, overthinks everything, swears a lot, mostly in his head', voice: 'am_puck', pitch: 1, skin: '#c98d63', hair: '#2a1c1a', style: 'shag', belly: -.02, h: 1, top: '#3f9d5a', low: '#2f3542', sleeves: 1, hood: 1, shoe: '#f4f1ea', eye: '#6b4a2c', red: 1 },
  dad:     { name: 'Dad',         about: 'suspicious of everything, thinks he is subtle', voice: 'am_fenrir', pitch: .93, skin: '#d79a70', hair: '#5a4336', style: 'ring', stache: 1, belly: .115, h: 1, top: '#d8432f', low: '#c9ad7c', shorts: 1, shoe: '#f4f1ea', polo: 1, eye: '#4f7fa8' },
  linda:   { name: 'Aunt Linda',  about: 'asks invasive questions at close range', voice: 'af_bella', pitch: 1, skin: '#f0b996', hair: '#f0c453', style: 'bob', belly: .02, h: .97, top: '#0f9d94', low: '#0b6f73', sleeves: 1, lips: '#c2283f', female: 1, shoe: '#ffffff', eye: '#2f8f7a' },
  ray:     { name: 'Uncle Ray',   about: 'runs the grill, knows exactly what is going on', voice: 'am_michael', pitch: .94, skin: '#8a5636', hair: '#221814', style: 'short', beard: 1, belly: .04, h: 1.05, top: '#f2b01e', low: '#31456e', shoe: '#7a4a2a', apron: 1, eye: '#5a3720' },
  nana:    { name: 'Nana',        about: 'sweet, misses nothing, funniest person there', voice: 'bf_emma', pitch: 1, skin: '#dca57f', hair: '#eceaf2', style: 'bun', glasses: '#d12e63', belly: .05, h: .84, top: '#ef86a8', low: '#6a4fa0', skirt: 1, sleeves: 1, lips: '#b8324f', female: 1, shoe: '#6a4fa0', eye: '#5a7fc0' },
  kyle:    { name: 'Cousin Kyle', about: '30, loud, always blows the cover', voice: 'am_michael', pitch: 1.06, skin: '#dd9670', hair: '#a5552a', style: 'mullet', stubble: 1, belly: .06, h: 1.02, top: '#2f7fd6', low: '#4a4f57', shorts: 1, floral: 1, shoe: '#3b3b3b', eye: '#4f8f5d' },
  cashier: { name: 'Cashier',     about: 'store worker, bored, has seen it all', voice: 'af_heart', pitch: 1, skin: '#b9794f', hair: '#3a1f2b', style: 'bob', belly: .02, h: .96, top: '#e4572e', low: '#2b2d3a', sleeves: 1, lips: '#8f3148', female: 1, shoe: '#222', apron: 1, eye: '#4a2f1c' },
  officer: { name: 'Officer Dale', about: 'friendly cop who only ever wants small talk', voice: 'am_fenrir', pitch: 1.03, skin: '#e8a982', hair: '#7a5a3a', style: 'short', stache: 1, belly: .07, h: 1.06, top: '#2c4a86', low: '#1f2c4d', shoe: '#1b1b1f', badge: 1, eye: '#5b7a45' }
};
export const MOODS = ['neutral','angry','happy','shocked','smug','sad','tired','suspicious','geeked','sober'];
export const ACTIONS = ['idle','point','shrug','fists','crossed','hips','phone','cup','plate','wave','facepalm','thumb','chin','beg','shiver','sleep','tool','walk'];

const clayBump = (() => { let t; return () => { if (t) return t;
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#808080'; g.fillRect(0, 0, 128, 128);
  let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 500; i++) { const v = 100 + r() * 60 | 0; g.fillStyle = `rgba(${v},${v},${v},.35)`; g.beginPath(); g.ellipse(r() * 128, r() * 128, 1 + r() * 7, 1 + r() * 3, r() * 3, 0, 7); g.fill(); }
  t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(2, 2); return t; }; })();
export const clay = (color, o = {}) => new T.MeshPhysicalMaterial({ color, roughness: .52, clearcoat: .12, clearcoatRoughness: .5, bumpMap: clayBump(), bumpScale: .35, ...o });
const mesh = (g, m, p, x = 0, y = 0, z = 0) => { const k = new T.Mesh(g, m); k.position.set(x, y, z); k.castShadow = k.receiveShadow = true; p.add(k); return k; };
const ball = (r, m, p, x, y, z, sx = 1, sy = 1, sz = 1) => { const k = mesh(new T.SphereGeometry(r, 32, 24), m, p, x, y, z); k.scale.set(sx, sy, sz); return k; };
const cap = (r, l, m, p, x, y, z) => mesh(new T.CapsuleGeometry(r, l, 8, 20), m, p, x, y, z);
const UP = new T.Vector3(0, 1, 0);

// Bloodshot eyeball: pink whites with forked red veins running in toward the iris.
let redEye; function bloodshot() { if (redEye) return redEye; const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const g = c.getContext('2d'); g.fillStyle = '#f7a59c'; g.fillRect(0, 0, 1024, 512); const r = g.createRadialGradient(256, 256, 80, 256, 256, 250); r.addColorStop(0, '#ffc9bf'); r.addColorStop(.45, '#f79a90'); r.addColorStop(1, '#dd463f'); g.fillStyle = r; g.fillRect(0, 0, 560, 512);
  let s = 11; const R = () => (s = s * 16807 % 2147483647) / 2147483647; g.lineCap = 'round'; const vein = (a, d, w, end) => { let x = 256 + Math.cos(a) * d, y = 256 + Math.sin(a) * d; while (d > end) { a += (R() - .5) * .2; d -= 13; const X = 256 + Math.cos(a) * d, Y = 256 + Math.sin(a) * d; g.strokeStyle = `rgba(${185 + R() * 25 | 0},${14 + R() * 22 | 0},28,.92)`; g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.lineTo(X, Y); g.stroke(); x = X; y = Y; w *= .9; if (w > 2.2 && R() < .3) vein(a + (R() - .5) * .3, d, w * .7, end + R() * 40); } };
  for (let i = 0; i < 26; i++) vein(i / 26 * 6.283 + R() * .15, 235, 9 + R() * 6, 98 + R() * 45); redEye = new T.CanvasTexture(c); redEye.colorSpace = T.SRGBColorSpace; redEye.anisotropy = 8; return redEye; }

function floral(base) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.fillStyle = base; g.fillRect(0, 0, 256, 256);
  [[40, 50], [170, 30], [105, 130], [220, 150], [40, 200], [160, 225]].forEach(([x, y], i) => { g.fillStyle = ['#ffd23f', '#ff7a59', '#fff'][i % 3];
    for (let a = 0; a < 5; a++) { g.beginPath(); g.ellipse(x + Math.cos(a * 1.257) * 15, y + Math.sin(a * 1.257) * 15, 14, 9, a * 1.257, 0, 7); g.fill(); } g.fillStyle = '#c23b22'; g.beginPath(); g.arc(x, y, 6, 0, 7); g.fill(); });
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(3, 2); return t;
}

function limb(p, r1, r2, len, m) { const g = new T.CylinderGeometry(r2, r1, len, 20, 1); const k = mesh(g, m, p); ball(r2, m, k, 0, len / 2, 0); ball(r1, m, k, 0, -len / 2, 0); return k; }

function hand(skin) {
  const h = new T.Group(); ball(.056, skin, h, 0, .035, 0, 1, 1.12, .62); h.fingers = [];
  for (let i = 0; i < 4; i++) { const f = new T.Group(); f.position.set((i - 1.5) * .027, .082, 0); const a = cap(.0155, .03, skin, f, 0, .02, 0); const j = new T.Group(); j.position.y = .042; cap(.0145, .026, skin, j, 0, .016, 0); f.add(j); f.j = j; f.a = a; h.add(f); h.fingers.push(f); }
  const th = new T.Group(); th.position.set(.05, .03, .012); cap(.0175, .04, skin, th, 0, .025, 0); h.add(th); h.thumb = th; return h;
}
function poseHand(h, pose, side) {
  const curl = { open: [.12, .12, .15, .2], fist: [1.5, 1.5, 1.5, 1.5], point: [0, 1.5, 1.5, 1.5], grip: [1.1, 1.1, 1.1, 1.1], thumb: [1.5, 1.5, 1.5, 1.5], relax: [.35, .4, .45, .5] }[pose] || [.3, .3, .3, .3];
  h.fingers.forEach((f, i) => { const k = side < 0 ? 3 - i : i; f.rotation.x = curl[k]; f.j.rotation.x = curl[k] * 1.05; f.rotation.z = pose === 'open' ? -(i - 1.5) * .14 : 0; });
  h.thumb.position.x = .05 * -side; h.thumb.rotation.z = side * (pose === 'thumb' ? .1 : pose === 'open' ? .75 : .35); h.thumb.rotation.x = pose === 'fist' || pose === 'point' ? .8 : .1;
}

export class Actor {
  constructor(id) {
    const c = this.c = CAST[id]; this.id = id; const g = this.root = new T.Group(); g.scale.setScalar(c.h);
    const skin = clay(c.skin), hair = clay(c.hair, { roughness: .7, bumpScale: 1 }), low = clay(c.low), shoe = clay(c.shoe), dark = clay('#1d1a1c');
    if (c.skirt) low.side = T.DoubleSide;
    const top = c.floral ? clay('#ffffff', { map: floral(c.top) }) : clay(c.top);
    // legs
    this.legs = [-1, 1].map(s => { const l = new T.Group(); l.position.set(s * .105, .82, 0); g.add(l);
      if (!c.skirt) { limb(l, c.shorts ? .1 : .078, .115, c.shorts ? .32 : .72, low).position.y = c.shorts ? -.17 : -.37; if (c.shorts) limb(l, .05, .058, .5, skin).position.y = -.48; }
      else limb(l, .045, .05, .4, skin).position.y = -.55;
      if (c.shorts) limb(l, .057, .06, .14, clay('#ffffff')).position.y = -.66;
      const f = ball(.1, shoe, l, 0, -.765, .055, .82, .52, 1.45); f.castShadow = true; mesh(new T.CylinderGeometry(.088, .09, .03, 24), clay('#f7f4ee'), l, 0, -.803, .055).scale.set(.86, 1, 1.5); return l; });
    if (c.skirt) mesh(new T.LatheGeometry([[.0, .5], [.17, .5], [.2, .3], [.24, 0], [.25, -.2], [.23, -.2]].map(([x, y]) => new T.Vector2(x, y)), 40), low, g, 0, .5, 0);
    ball(.2, low, g, 0, .86, 0, 1, .62, .82);
    // upper body
    const b = this.body = new T.Group(); b.position.y = .85; g.add(b);
    const w = c.female ? .175 : .2, B = c.belly;
    const prof = [[.0, -.07], [.17 + B * .5, -.07], [.195 + B * .75, .02], [.19 + B * .8, .13], [w + B * .4, .26], [w + .012, .37], [w - .015, .45], [.12, .51], [.07, .535], [0, .535]].map(([x, y]) => new T.Vector2(x, y));
    const torso = mesh(new T.LatheGeometry(new T.SplineCurve(prof).getPoints(44), 48), top, b); torso.scale.z = .8; const pa = torso.geometry.attributes.position;
    for (let i = 0; i < pa.count; i++) { const y = pa.getY(i), z = pa.getZ(i); if (z > 0) pa.setZ(i, z * (1 + Math.max(0, B) * 4 * Math.exp(-((y - .09) ** 2) / .025))); } torso.geometry.computeVertexNormals();
    if (c.polo) { for (const s of [-1, 1]) { const k = mesh(new T.BoxGeometry(.105, .022, .07), clay('#b93322'), b, s * .062, .515, .085); k.rotation.set(.75, s * .35, s * -.42); } const pl = cap(.012, .1, clay('#b93322'), b, 0, .43, .168); pl.rotation.x = -.25; for (const y of [.46, .41]) ball(.009, clay('#fff'), b, 0, y, .182 + (.46 - y) * .25); mesh(new T.TorusGeometry(.215 + B * .5, .02, 10, 48), clay('#5b3a22'), b, 0, -.055, 0).rotation.x = Math.PI / 2; }
    if (c.sleeves && !c.skirt) { cap(.006, .4, clay('#f1f1f1', { roughness: .3 }), b, 0, .22, w * .8 + .012).rotation.x = -.02; mesh(new T.TorusGeometry(.083, .027, 12, 32), top, b, 0, .525, 0).rotation.x = Math.PI / 2; }
    if (c.skirt) for (let i = 0; i < 4; i++) ball(.012, clay('#fff'), b, 0, .06 + i * .1, .178 + (i < 2 ? .022 : 0));
    if (c.hood) { ball(.15, top, b, 0, .49, -.1, 1.15, .65, .75); for (const s of [-1, 1]) cap(.007, .12, clay('#fff'), b, s * .045, .4, .172).rotation.x = -.12; }
    if (c.badge) { ball(.026, clay('#f2c230', { metalness: .6, roughness: .3 }), b, .09, .4, .155, 1, 1.15, .35); mesh(new T.TorusGeometry(.222, .022, 10, 48), clay('#17181c'), b, 0, -.05, 0).rotation.x = Math.PI / 2; for (const s of [-1, 1]) mesh(new T.BoxGeometry(.105, .022, .07), clay('#22396a'), b, s * .062, .515, .085).rotation.set(.75, s * .35, s * -.42); }
    if (c.apron) { const ap = mesh(new T.CylinderGeometry(.232, .252, .42, 32, 1, true, -.85, 1.7), clay(id === 'cashier' ? '#7d1f2f' : '#26324f', { side: T.DoubleSide }), b, 0, .14, 0); ap.scale.z = .92; }
    mesh(new T.CylinderGeometry(.062, .072, .14, 24), skin, b, 0, .57, 0);
    // arms
    this.arms = [-1, 1].map(s => { const a = { s, S: new T.Vector3(s * (w + .02), .42, 0) }; a.up = limb(b, .058, .066, .27, top); a.fo = limb(b, .042, .05, .25, c.sleeves ? top : skin); a.h = hand(skin); b.add(a.h);
      if (c.sleeves) a.cuff = mesh(new T.TorusGeometry(.042, .014, 10, 24), top, a.h, 0, -.02, 0); if (a.cuff) a.cuff.rotation.x = Math.PI / 2; else { a.hem = mesh(new T.CylinderGeometry(.071, .073, .1, 24), top, a.up, 0, -.08, 0); } return a; });
    this.buildHead(c, skin, hair, dark); this.buildProps();
    this.seed = id.length * 1.7 + id.charCodeAt(0) * .31;
  }

  buildHead(c, skin, hair, dark) {
    const h = this.head = new T.Group(); h.position.y = .6; this.body.add(h);
    const R = this.R = c.female ? [.188, .232, .195] : [.19, .255, .2], Y = this.Y = R[1] - .02;
    const front = (x, y, k = 1) => R[2] * k * Math.sqrt(Math.max(0, 1 - (x / R[0]) ** 2 - (y / R[1]) ** 2));
    const shell = (k, m, ps, pl, ts, tl, seg = 40) => { const s = mesh(new T.SphereGeometry(1, seg, seg, ps, pl, ts, tl), m, h, 0, Y, 0); s.scale.set(R[0] * k, R[1] * k, R[2] * k); m.side = T.DoubleSide; return s; };
    ball(1, skin, h, 0, Y, 0, ...R);
    for (const s of [-1, 1]) { const e = ball(.045, skin, h, s * (R[0] + .008), Y - .015, -.01, .5, 1.05, .8); ball(.024, clay(new T.Color(c.skin).multiplyScalar(.72)), e, s * .025, 0, .015, .5, 1.1, .8); }
    // eyes
    this.eyes = [-1, 1].map(s => { const x = s * .067, y = .045, e = new T.Group(); e.position.set(x, Y + y, front(x, y) - .017); h.add(e);
      const wm = new T.MeshPhysicalMaterial({ color: c.red ? '#ffffff' : '#fdfcf7', map: c.red ? bloodshot() : null, roughness: .18, clearcoat: 1 }); ball(.053, wm, e); const gz = new T.Group(); e.add(gz);
      ball(.029, new T.MeshPhysicalMaterial({ color: c.eye, roughness: .2, clearcoat: 1 }), gz, 0, 0, .037, 1, 1, .62);
      ball(.0155, new T.MeshBasicMaterial({ color: '#0d0b0c' }), gz, 0, 0, .049, 1, 1, .5); ball(.006, new T.MeshBasicMaterial({ color: '#fff' }), gz, .009, .011, .0555);
      const lidM = clay(new T.Color(c.skin).multiplyScalar(.93), { side: T.DoubleSide });
      const up = mesh(new T.SphereGeometry(.0575, 28, 14, 0, 6.2832, 0, 1.5708), lidM, e), lo = mesh(new T.SphereGeometry(.0572, 28, 14, 0, 6.2832, 1.5708, 1.5708), lidM, e);
      if (c.female) { const la = mesh(new T.TorusGeometry(.057, .0042, 8, 28, Math.PI), dark, up); la.rotation.x = Math.PI / 2; }
      const br = new T.Group(); br.position.set(x * 1.06, Y + .122, front(x, .122) + .012); h.add(br); const bm = cap(c.female ? .0085 : .0155, .068, c.style === 'bun' ? clay('#c9c4d2') : hair, br); bm.rotation.z = Math.PI / 2;
      return { s, wm, gz, up, lo, br, by: br.position.y }; });
    // nose
    const nm = clay(new T.Color(c.skin).lerp(new T.Color('#d8604a'), .2)); if (c.female) ball(.03, nm, h, 0, Y - .035, front(0, -.035) + .012, .85, 1, 1); else { ball(.041, nm, h, 0, Y - .035, front(0, -.035) + .026, .95, 1.1, 1.05); const nb = cap(.022, .06, skin, h, 0, Y + .012, front(0, .0) + .006); nb.rotation.x = -.25; }
    if (c.beard || c.stubble) { const m = c.beard ? hair : clay(new T.Color(c.skin).lerp(new T.Color(c.hair), .16)); shell(c.beard ? 1.075 : 1.008, m, -.25, Math.PI + .5, c.beard ? 1.92 : 1.8, c.beard ? 1.22 : 1.34); if (c.beard) { for (const s of [-1, 1]) { cap(.026, .07, hair, h, s * .045, Y - .083, front(s * .045, -.083) + .012).rotation.set(0, s * .3, s * 1.25); shell(1.05, m, s < 0 ? -.25 : Math.PI - .12, .37, 1.35, .6); } } }
    // mouth: painted on a patch that hugs the face
    const cv = this.mc = document.createElement('canvas'); cv.width = 320; cv.height = 224; this.mt = new T.CanvasTexture(cv); this.mt.colorSpace = T.SRGBColorSpace;
    const mk = c.beard ? 1.088 : 1.014, mp = mesh(new T.SphereGeometry(1, 32, 24, 1.5708 - .66, 1.32, 1.64, .8), new T.MeshPhysicalMaterial({ map: this.mt, transparent: true, roughness: .4, polygonOffset: true, polygonOffsetFactor: -2 }), h, 0, Y, 0); mp.scale.set(R[0] * mk, R[1] * mk, R[2] * mk); mp.castShadow = false;
    if (c.stache) for (const s of [-1, 1]) { const k = cap(.024, .062, hair, h, s * .043, Y - .088, front(s * .043, -.088) + .016); k.rotation.set(0, s * .3, s * 1.18); }
    // hair
    const tuft = (x, y, z, r, sx = 1, sy = 1, sz = 1, rz = 0, rx = 0) => { const k = ball(r, hair, h, x, Y + y, z, sx, sy, sz); k.rotation.set(rx, 0, rz); return k; };
    if (c.style === 'ring') { shell(1.07, hair, Math.PI - .28, Math.PI + .56, 1.0, .95); for (const s of [-1, 1]) tuft(s * .193, .045, -.03, .05, .55, 1.15, 1); for (let i = 0; i < 3; i++) { const k = mesh(new T.TorusGeometry(.262, .005, 8, 30, 1.15), hair, h, 0, Y - .003, -.05 + i * .035); k.rotation.z = 1.0; k.scale.x = .9; } }
    if (c.style === 'short') { shell(1.065, hair, 0, 6.2832, 0, 1.0).rotation.x = -.2; shell(1.05, hair, Math.PI - .2, Math.PI + .4, .7, 1.1); }
    if (c.style === 'bob') { shell(1.13, hair, 0, 6.2832, 0, 1.02).rotation.x = -.28; shell(1.15, hair, Math.PI - .32, Math.PI + .64, .6, 1.55); for (const s of [-1, 1]) { const k = tuft(s * .185, -.075, .035, .085, .52, 1.75, 1.05, s * .1); } const f = tuft(.075, .19, .125, .1, 1.3, .5, .75, -.45); }
    if (c.style === 'shag') { shell(1.1, hair, 0, 6.2832, 0, 1.15).rotation.x = -.3; shell(1.12, hair, Math.PI - .2, Math.PI + .4, .7, 1.2); for (let i = 0; i < 9; i++) { const a = (i - 4) / 4; tuft(a * .165, .205 - Math.abs(a) * .06, .14 - a * a * .1, .058, .75, 1.05, .7, -a * .5 + .35, .25); } for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28; tuft(Math.cos(a) * .12, .225, Math.sin(a) * .11 - .02, .06, 1, .8, 1, a); } }
    if (c.style === 'bun') { shell(1.075, hair, 0, 6.2832, 0, .98).rotation.x = -.3; shell(1.09, hair, Math.PI - .25, Math.PI + .5, .6, 1.25); ball(.085, hair, h, 0, Y + .265, -.06); for (let i = 0; i < 7; i++) tuft((i - 3) * .052, .19 - Math.abs(i - 3) * .021, .125 - Math.abs(i - 3) * .018, .042); }
    if (c.style === 'mullet') { shell(1.09, hair, 0, 6.2832, 0, 1.0).rotation.x = -.25; shell(1.1, hair, Math.PI - .15, Math.PI + .3, .6, 1.3); for (let i = 0; i < 6; i++) tuft((i - 2.5) * .06, -.19 - (i % 2) * .03, -.15, .058, .8, 1.9, .7); for (let i = 0; i < 5; i++) tuft((i - 2) * .055, .235, .07, .05, .9, 1.1, 1, (i - 2) * -.2); }
    if (c.visor) { const vm = clay(c.visor); const band = mesh(new T.TorusGeometry(1, .09, 10, 48), vm, h, 0, Y + .125, -.01); band.scale.set(R[0] * 1.06, R[2] * 1.1, .19); band.rotation.x = Math.PI / 2 - .1; const br = mesh(new T.CylinderGeometry(.2, .22, .014, 40, 1, false, -1.15, 2.3), clay('#0f9d94'), h, 0, Y + .122, .085); br.rotation.x = .16; }
    if (c.glasses) { const gm = clay(c.glasses, { roughness: .25 }); for (const s of [-1, 1]) { const r = mesh(new T.TorusGeometry(.066, .009, 10, 36), gm, h, s * .073, Y + .04, front(.067, .045) + .036); r.rotation.y = s * .2; } const br = cap(.007, .012, gm, h, 0, Y + .045, front(0, .045) + .044); br.rotation.z = Math.PI / 2; }
    if (c.phones) { const pm = clay('#e94f37', { roughness: .3 }); const a = mesh(new T.TorusGeometry(.225, .014, 10, 40, Math.PI), pm, h, 0, Y + .03, -.02); a.scale.y = 1.22; for (const s of [-1, 1]) { const k = mesh(new T.CylinderGeometry(.06, .06, .045, 28), pm, h, s * .222, Y, -.02); k.rotation.z = Math.PI / 2; } }
  }

  buildProps() {
    const P = this.props = {}, add = (n, side, f) => { const g = new T.Group(); f(g); g.visible = false; this.arms[side < 0 ? 0 : 1].h.add(g); P[n] = g; };
    add('cup', -1, g => { g.position.set(0, .09, .075); g.rotation.x = -1.35; mesh(new T.CylinderGeometry(.052, .036, .13, 32), clay('#d62f2f', { roughness: .3 }), g); mesh(new T.CylinderGeometry(.05, .05, .006, 32), clay('#ffffff'), g, 0, .064, 0); });
    add('phone', -1, g => { g.position.set(0, .11, .05); mesh(new T.BoxGeometry(.082, .165, .012), clay('#16161a', { roughness: .25 }), g); mesh(new T.PlaneGeometry(.072, .15), new T.MeshBasicMaterial({ color: '#8fd0ff' }), g, 0, 0, .0068); });
    add('plate', 1, g => { g.position.set(0, .07, -.05); g.rotation.x = -1.5708; mesh(new T.CylinderGeometry(.12, .08, .018, 40), clay('#ffffff'), g); ball(.045, clay('#8a4b25'), g, -.035, .03, .01, 1.2, .6, 1); ball(.04, clay('#f3e2b0'), g, .045, .025, .03, 1, .7, 1); ball(.026, clay('#4f9a45'), g, .03, .025, -.05); });
    add('tool', -1, g => { g.position.set(0, .08, .05); g.rotation.x = 1.15; const o = clay('#f2701d'), k = clay('#26282c'); mesh(new T.CapsuleGeometry(.075, .1, 8, 24), o, g, 0, -.03, 0).rotation.z = Math.PI / 2; mesh(new T.TorusGeometry(.06, .016, 10, 24, 3.5), k, g, 0, .05, 0); const n = mesh(new T.CylinderGeometry(.03, .05, .5, 24), k, g, 0, -.05, .3); n.rotation.x = -Math.PI / 2; });
  }

  mouth(open, smile, wide) {
    const g = this.mc.getContext('2d'), W = 320, H = 224, cx = W / 2, cy = 100, hw = 62 * wide, k = smile * 26, o = 4 + open * 74; g.clearRect(0, 0, W, H);
    const lip = this.c.lips || '#' + new T.Color(this.c.skin).multiplyScalar(.55).getHexString();
    const P = new Path2D(); P.moveTo(cx - hw, cy - k); P.quadraticCurveTo(cx, cy + k * .9 - open * 12, cx + hw, cy - k); P.bezierCurveTo(cx + hw * .95, cy + o * .9, cx + hw * .5, cy + o * 1.25 + k, cx, cy + o * 1.25 + k); P.bezierCurveTo(cx - hw * .5, cy + o * 1.25 + k, cx - hw * .95, cy + o * .9, cx - hw, cy - k); P.closePath();
    g.lineJoin = g.lineCap = 'round';
    if (open < .06) { g.beginPath(); g.moveTo(cx - hw, cy - k); g.quadraticCurveTo(cx, cy + k * 1.2, cx + hw, cy - k); g.strokeStyle = this.c.lips || (this.c.beard ? '#c98a78' : lip); g.lineWidth = this.c.lips ? 15 : 10; g.stroke(); }
    else { g.fillStyle = '#3a0d12'; g.fill(P); g.save(); g.clip(P); g.fillStyle = '#d9606a'; g.beginPath(); g.ellipse(cx, cy + o * 1.25 + k, hw * .62, o * .5, 0, 0, 7); g.fill(); g.fillStyle = '#fffdf6'; g.beginPath(); g.ellipse(cx, cy + k * .5 - open * 9, hw * .86, 9 + open * 11, 0, 0, 7); g.fill(); g.restore(); g.strokeStyle = this.c.lips || (this.c.beard ? '#b87a68' : lip); g.lineWidth = this.c.lips ? 12 : 7; g.stroke(P); }
    this.mt.needsUpdate = true;
  }

  // t: seconds since the shot began; amp: 0..1 loudness of this character's voice now; look: -1..1 toward screen left/right
  pose({ t, action = 'idle', mood = 'neutral', amp = 0, look = 0, talking = false }) {
    const q = t + this.seed, S = Math.sin, e = Math.min(1, t / .28), ease = 1 + 1.7 * (e - 1) ** 3 + .7 * (e - 1) ** 2, B = Math.max(0, this.c.belly);
    const rest = s => [s * (.27 + B * .6), .0, .07, 'relax']; let L = rest(1), Rr = rest(-1), lean = 0, pitch = 0, yaw = look * .45, roll = 0, bob = 0, walk = 0, eyeY = 0, prop = null;
    const g = talking ? S(q * 6.5) * .022 + S(q * 3.1) * .02 : S(q * 1.6) * .006, zc = .2 + B * .9;
    switch (action) {
      case 'point': Rr = [-.12, .37 + g, .56, 'point']; L = [.25, .02, .1, 'fist']; lean = .1; break;
      case 'shrug': Rr = [-.42, .27 + g, .24, 'open']; L = [.42, .27 + g, .24, 'open']; roll = .1; bob = .02; break;
      case 'fists': Rr = [-.17, .34 + g + S(q * 9) * .02, .34, 'fist']; L = [.17, .3 - g - S(q * 9) * .02, .36, 'fist']; lean = .08; bob = Math.abs(S(q * 9)) * .015; break;
      case 'crossed': Rr = [.13, .24, zc + .05, 'relax']; L = [-.13, .28, zc + .1, 'relax']; lean = -.04; break;
      case 'hips': Rr = [-.25 - B * .5, .03, .06, 'fist']; L = [.25 + B * .5, .03, .06, 'fist']; lean = -.03; break;
      case 'phone': Rr = [-.1, .33, .36, 'grip']; prop = 'phone'; pitch = .22; eyeY = -.25; break;
      case 'cup': Rr = [-.16, .3 + (S(q * .9) > .75 && !talking ? .1 : 0), .32, 'grip']; prop = 'cup'; break;
      case 'wave': Rr = [-.42 + S(q * 9) * .06, .72, .12, 'open']; break;
      case 'facepalm': Rr = [-.02, .84, .27, 'open']; pitch = .22; break;
      case 'thumb': Rr = [-.45, .42 + g, .06, 'thumb']; lean = .03; break;
      case 'chin': Rr = [-.05, .55, .27, 'fist']; L = [-.06, .24, zc + .06, 'relax']; pitch = .04; roll = .08; break;
      case 'beg': Rr = [-.035, .33 + S(q * 8) * .015, .36, 'open']; L = [.035, .33 + S(q * 8) * .015, .36, 'open']; lean = .12; pitch = -.08; break;
      case 'shiver': Rr = [.13 + S(q * 42) * .008, .3, zc + .04, 'fist']; L = [-.13, .33, zc + .08, 'fist']; roll = S(q * 40) * .018; bob = -.02; break;
      case 'tool': Rr = [-.24, .1 + S(q * 31) * .006, .28, 'grip']; prop = 'tool'; yaw += S(q * 1.5) * .15; break;
      case 'walk': walk = 1; Rr = [-.27, .02, .07 + S(q * 8) * .2, 'relax']; L = [.27, .02, .07 - S(q * 8) * .2, 'relax']; bob = Math.abs(S(q * 8)) * .03; break;
      case 'sleep': Rr = [-.12, .2, zc + .06, 'relax']; L = [.12, .17, zc + .07, 'relax']; break;
      default: if (talking) { Rr = [-.22, .2 + g * 2, .28, 'open']; }
    }
    this.props.plate.visible = action === 'plate'; if (action === 'plate') { L = [.12, .2, .32, 'grip']; if (talking) Rr = [-.22, .25 + g * 2, .28, 'open']; }
    for (const n of ['cup', 'phone', 'tool']) this.props[n].visible = prop === n;
    if (mood === 'tired' || mood === 'sad') { pitch += .12; lean += .04; } if (mood === 'shocked') { pitch -= .08; lean -= .06; }
    this.body.position.y = .85 + bob + S(q * 2) * .003; this.body.rotation.set(lean * ease, S(q * .8) * .02, roll * .3 + S(q * 1.1) * .008);
    this.legs[0].rotation.x = walk * S(q * 8) * .5; this.legs[1].rotation.x = -walk * S(q * 8) * .5;
    [Rr, L].forEach((tg, i) => { const a = this.arms[i], r = rest(a.s); this.reach(a, r[0] + (tg[0] - r[0]) * ease, r[1] + (tg[1] - r[1]) * ease, r[2] + (tg[2] - r[2]) * ease, tg[3], action); });
    this.head.rotation.set(pitch + (talking ? S(q * 7) * .03 - amp * .09 : S(q * 1.3) * .015) - lean * .6, yaw + S(q * .7) * .03, roll + S(q * .9) * .015 + (talking ? S(q * 4.3) * .025 : 0));
    const M = { neutral: [0, 0, .62, .1, 0], angry: [.42, -.022, .36, .3, -.75], happy: [-.12, .012, .55, .32, .95], shocked: [-.22, .04, 1.0, 0, -.25], scup: [.1, .006, .16, .3, .7], sad: [-.42, .008, .32, .12, -.8], tired: [-.15, -.004, -.05, .1, -.4], geeked: [-.2, .02, .2, .12, .45], sober: [0, 0, .72, .1, .15], suspicious: [.25, -.016, .06, .42, -.3] }[mood] || [0, 0, .6, .1, 0];
    const bl = (q * .37) % 1, blink = action === 'sleep' ? 1 : bl < .035 ? 1 : 0;
    if (this.c.red && this.sober !== (mood === 'sober')) { this.sober = mood === 'sober'; for (const y of this.eyes) { y.wm.map = this.sober ? null : bloodshot(); y.wm.color.set(this.sober ? '#fdfcf7' : '#ffffff'); y.wm.needsUpdate = true; } }
    for (const y of this.eyes) { const up = blink ? -.95 : M[2] + (mood === 'smug' && y.s > 0 ? .25 : 0); y.up.rotation.x = -up * .95; y.up.rotation.z = -y.s * M[0] * .55; y.lo.rotation.x = blink ? .0 : .75 - M[3] * 1.3; if (y.lo.rotation.x < 0) y.lo.rotation.x = 0; y.lo.rotation.x *= 1;
      y.gz.rotation.set(-eyeY + S(q * .6) * .04, look * .42 + S(q * .45) * .06, 0); y.br.position.y = y.by + M[1] + (talking ? S(q * 5) * .004 : 0) + (mood === 'smug' && y.s > 0 ? .022 : 0) + (mood === 'suspicious' && y.s > 0 ? .024 : 0); y.br.rotation.z = y.s * M[0]; }
    const o = action === 'sleep' ? .16 + S(q * 1.5) * .1 : talking ? Math.min(1, amp * 1.25) : mood === 'shocked' ? .55 : mood === 'happy' ? .22 : 0;
    this.mouth(o, M[4] * (talking ? .7 : 1), mood === 'shocked' ? .68 : 1 - o * .16);
  }

  reach(a, x, y, z, pose, action) {
    const S = a.S, Tt = new T.Vector3(x, y, z), d = Tt.clone().sub(S), l1 = .27, l2 = .26; let D = Math.min(d.length(), l1 + l2 - .004); d.normalize(); Tt.copy(S).addScaledVector(d, D);
    const k = (l1 * l1 - l2 * l2 + D * D) / (2 * D), h = Math.sqrt(Math.max(0, l1 * l1 - k * k)); const pole = new T.Vector3(a.s * (action === 'hips' ? 2 : .75), -.7, action === 'hips' ? -.5 : -.55); pole.addScaledVector(d, -pole.dot(d)).normalize();
    const E = S.clone().addScaledVector(d, k).addScaledVector(pole, h); const set = (m, A, Bb) => { m.position.copy(A).add(Bb).multiplyScalar(.5); m.quaternion.setFromUnitVectors(UP, A.clone().sub(Bb).normalize()); };
    set(a.up, S, E); set(a.fo, E, Tt); const f = Tt.clone().sub(E).normalize(); a.h.position.copy(Tt); 
    const palm = { shrug: [0, .9, .5], wave: [0, 0, 1], beg: [-a.s, 0, 0], phone: [0, .1, -1], cup: [-a.s * .4, 0, 1] }[action] || [-a.s, -.15, -.1]; const zc = new T.Vector3(...palm); if (['phone', 'cup', 'tool'].includes(action) && a.s < 0) f.set(0, 1, .12).normalize(), zc.set(0, 0, 1); if (action === 'tool' && a.s < 0) f.set(0, -.3, 1).normalize(), zc.set(0, 1, 0); if (action === 'point' && a.s < 0) f.set(.1, .05, 1).normalize(), zc.set(0, -1, 0); if (action === 'thumb' && a.s < 0) f.set(-.3, .1, 1).normalize(), zc.set(.9, 0, .2); if (action === 'wave' && a.s < 0) f.set(-.15, 1, 0).normalize(); if (action === 'facepalm' && a.s < 0) f.set(.25, 1, 0).normalize(), zc.set(0, 0, -1);
    if (action === 'plate' && a.s > 0) f.set(-.3, 0, 1).normalize(), zc.set(0, -1, 0); if (action === 'shrug') f.set(a.s * .9, .15, .5).normalize(); zc.addScaledVector(f, -zc.dot(f)).normalize(); const xc = new T.Vector3().crossVectors(f, zc); a.h.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(xc, f, zc)); poseHand(a.h, pose, a.s);
  }
}
