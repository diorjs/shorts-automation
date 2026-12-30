// Turns an episode script plus its recorded lines into frames.
import * as T from '../vendor/three.module.js';
import { RoomEnvironment } from '../vendor/RoomEnvironment.js';
import { Actor, CAST, MOODS, ACTIONS } from './cast.js';
import { makeSet, SETS } from './sets.js';

export const W = 1080, H = 1920, FPS = 24;
export const CAMS = ['wide', 'two', 'close', 'low', 'slam', 'high'], SFX = ['none', 'boom', 'ding', 'whoosh', 'pop', 'scratch', 'heartbeat', 'crickets', 'boing'];
const pick = (v, list, d) => list.includes(v) ? v : d, clean = (s, n) => String(s ?? '').replace(/<\/?[a-z][^>]*>/gi, '').replace(/[<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, n);

// Whatever writes the script, only valid shots reach the renderer.
export function normalize(e) {
  if (!e || !Array.isArray(e.shots)) throw new Error('That script has no shots in it.');
  const ids = Object.keys(CAST); let set = 'living';
  const shots = e.shots.slice(0, 40).map(s => { set = pick(s.set, Object.keys(SETS), set); let sp = clean(s.speaker, 20).toLowerCase(); if (['inner', 'dez_inner', 'thought'].includes(sp)) sp = 'thought'; else if (!ids.includes(sp)) sp = 'narrator';
    let who = [...new Set((Array.isArray(s.who) ? s.who : []).filter(x => ids.includes(x)))]; const need = sp === 'thought' ? 'dez' : ids.includes(sp) ? sp : null; if (need && !who.includes(need)) who.unshift(need); if (!who.length) who = ['dez']; who = who.slice(0, 4); if (need && !who.includes(need)) who[0] = need;
    const map = (o, l) => Object.fromEntries(Object.entries(o && typeof o === 'object' ? o : {}).filter(([k, v]) => who.includes(k) && l.includes(v)));
    return { set, who, speaker: sp, line: clean(s.line, 240), cam: pick(s.cam, CAMS, who.length > 2 ? 'wide' : 'two'), focus: who.includes(s.focus) ? s.focus : need || who[0], act: map(s.act, ACTIONS), mood: map(s.mood, MOODS), sfx: pick(s.sfx, SFX, 'none'), trip: !!s.trip, stare: !!s.stare, pause: Math.max(0, Math.min(3, +s.pause || 0)) }; }).filter(s => s.line || s.pause);
  if (!shots.length) throw new Error('That script has no lines in it.');
  return { title: clean(e.title, 90) || 'Untitled episode', description: String(e.description ?? '').replace(/[<>]/g, '').slice(0, 1500), tags: (Array.isArray(e.tags) ? e.tags : []).map(t => clean(t, 30)).filter(Boolean).slice(0, 12), shots };
}

export function captionChunks(line, dur, lead = 0) {
  const words = line.split(' ').filter(Boolean), out = []; let cur = [];
  const wt = w => w.replace(/[^a-z0-9]/gi, '').length + 1.6 + (/[.!?…]$/.test(w) ? 4.5 : /[,;:]$/.test(w) ? 2.2 : 0), total = words.reduce((a, w) => a + wt(w), 0) || 1; let t = 0;
  for (const w of words) { const d = wt(w) / total * dur; cur.push({ w, a: lead + t, b: lead + (t += d) }); if (cur.length === 3 || cur.map(x => x.w).join(' ').length > 13 || /[.!?,…;:]$/.test(w)) { out.push(cur); cur = []; } } if (cur.length) out.push(cur); return out;
}

export class Director {
  constructor(canvas) {
    this.out = canvas; this.g = canvas.getContext('2d', { alpha: false }); this.gl = document.createElement('canvas');
    const r = this.r = new T.WebGLRenderer({ canvas: this.gl, antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' }); r.setPixelRatio(1); r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap; r.toneMapping = T.NeutralToneMapping; r.toneMappingExposure = 1.02;
    const s = this.scene = new T.Scene(); s.environment = new T.PMREMGenerator(r).fromScene(new RoomEnvironment(), .04).texture; s.environmentIntensity = .38;
    const k = this.key = new T.DirectionalLight('#fff', 2); k.position.set(-2.6, 4.8, 5.4); k.castShadow = true; k.shadow.mapSize.set(2048, 2048); k.shadow.radius = 6; k.shadow.bias = -.0004; k.shadow.normalBias = .02; Object.assign(k.shadow.camera, { left: -4, right: 4, top: 4.4, bottom: -2.5, near: .5, far: 18 }); s.add(k);
    this.rim = new T.DirectionalLight('#bfe0ff', 1.1); this.rim.position.set(3.5, 3, -2.5); s.add(this.rim); this.hemi = new T.HemisphereLight('#fff', '#8a6a4a', 1); s.add(this.hemi);
    this.cam = new T.PerspectiveCamera(36, W / H, .1, 60); this.sets = {}; this.actors = {}; this.size(540, 960);
  }
  size(w, h) { this.out.width = w; this.out.height = h; this.r.setSize(w, h, false); }
  load(ep, tl) { this.ep = ep; this.tl = tl; }
  at(t) { let i = this.tl.shots.findIndex(s => t < s.end); return i < 0 ? this.tl.shots.length - 1 : i; }

  render(t) {
    const i = this.at(t), s = this.ep.shots[i], k = this.tl.shots[i], u = Math.max(0, t - k.start), D = k.end - k.start, sc = this.scene, set = this.sets[s.set] ??= makeSet(s.set);
    if (this.cur !== set) { if (this.cur) sc.remove(this.cur); sc.add(this.cur = set); const d = set.userData; sc.background = new T.Color(d.bg); this.key.color.set(d.key); this.key.intensity = d.keyI; this.hemi.color.set(d.hemi); this.hemi.intensity = d.hemiI; }
    for (const id in this.actors) this.actors[id].root.visible = false;
    const n = s.who.length, slots = [[[0, .05]], [[-.44, 0], [.44, 0]], [[-.78, .05], [0, -.4], [.78, .05]], [[-.92, .08], [-.32, -.45], [.34, -.45], [.94, .08]]][n - 1], inner = s.speaker === 'thought', live = CAST[s.speaker] ? s.speaker : null, X = {};
    s.who.forEach((id, j) => X[id] = slots[j][0]);
    const target = live || (inner ? 'dez' : s.focus);
    s.who.forEach((id, j) => { const a = this.actors[id] ??= (() => { const z = new Actor(id); sc.add(z.root); return z; })(); a.root.visible = true; const [x, z] = slots[j], me = id === target; a.root.position.set(x, 0, z);
      const others = s.who.filter(o => o !== id), toX = me ? (others.length ? X[others[0]] : x) : X[target]; let dir = Math.sign(toX - x) || 0; if (n === 1 || (inner && me) || (s.stare && id === 'dez')) dir = 0; else if (s.stare && X.dez !== undefined) dir = Math.sign(X.dez - x); a.root.rotation.y = dir * (n === 2 ? .5 : .38) + (inner && me ? 0 : 0);
      const talking = id === live, amp = talking ? this.amp(k, t) : 0, act = s.act[id] || 'idle';
      a.pose({ t: u, action: act, mood: s.mood[id] || (id === 'dez' ? 'geeked' : 'neutral'), amp, talking: talking && u > k.lead - .05 && u < k.lead + k.voice, look: s.stare && id !== 'dez' ? dir : dir * .55 }); });
    this.shoot(s, u, D, X, slots, target); this.r.render(sc, this.cam); this.compose(s, k, u, t, inner);
  }
  amp(k, t) { const e = k.env; if (!e) return 0; const x = (t - k.start - k.lead) * 60, i = Math.floor(x); return i < 0 || i >= e.length ? 0 : e[i]; }

  shoot(s, u, D, X, slots, target) {
    const c = this.cam, f = s.cam === 'close' || s.cam === 'slam' || s.cam === 'low' || s.cam === 'high', id = f ? s.focus : target, h = CAST[id].h, x = f ? X[id] : 0, z = f ? slots[s.who.indexOf(id)][1] : 0; let d, y, ty, cx = x, roll = 0; const p = Math.min(1, u / Math.max(D, 1));
    const spread = s.who.length > 2 ? 7.1 : s.who.length === 2 ? 5.3 : 4.2;
    if (s.cam === 'close') { d = 2.75; y = 1.55 * h; ty = 1.44 * h; } else if (s.cam === 'slam') { const e = 1 - (1 - Math.min(1, u / .22)) ** 3; d = 4.6 - 2.5 * e; y = 1.58 * h; ty = (1.2 + .3 * e) * h; roll = -.05 * e; } else if (s.cam === 'low') { d = 2.9; y = .95; ty = 1.4 * h; cx = x + .35; roll = .06; } else if (s.cam === 'high') { d = 3.1; y = 2.75; ty = 1.36 * h; } else { d = s.cam === 'wide' ? Math.max(6.4, spread) : spread; y = 1.55; ty = s.cam === 'wide' ? 1.12 : 1.22; }
    d *= 1.03 - .07 * p; c.fov = 36; if (s.trip) { roll += Math.sin(u * 1.7) * .09; c.fov = 38 + Math.sin(u * 2.3) * 5; d *= 1 + Math.sin(u * 1.3) * .05; cx += Math.sin(u * 1.1) * .12; }
    c.position.set(cx + Math.sin(u * .9) * .012, y + Math.sin(u * 1.2) * .008, z + d); c.up.set(Math.sin(roll), Math.cos(roll), 0); c.lookAt(x, ty, z); c.updateProjectionMatrix();
  }

  compose(s, k, u, t, inner) {
    const g = this.g, w = this.out.width, h = this.out.height, q = w / 1080; g.globalAlpha = 1; g.filter = 'none'; g.drawImage(this.gl, 0, 0, w, h);
    if (s.trip) { const o = Math.sin(u * 2.1) * 16 * q, z = 1.035; g.globalCompositeOperation = 'screen'; g.globalAlpha = .2; g.drawImage(this.gl, -o - w * (z - 1) / 2, -h * (z - 1) / 2, w * z, h * z); g.globalCompositeOperation = 'soft-light'; g.globalAlpha = .42; const l = g.createLinearGradient(0, 0, w, h), a = Math.sin(u * 1.8) * 30; l.addColorStop(0, `hsl(${265 + a} 85% 55%)`); l.addColorStop(.5, `hsl(${345 + a * .5} 80% 58%)`); l.addColorStop(1, `hsl(${300 - a} 85% 55%)`); g.fillStyle = l; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'source-over'; }
    if (s.set === 'street') { g.fillStyle = 'rgba(255,255,255,.9)'; for (let i = 0; i < 70; i++) { const d = .5 + (i % 5) / 4, x = ((i * 173.3 + Math.sin(t * .8 + i) * 26) % 1080) * q, y = ((i * 311.7 + t * 190 * d) % 1960 - 20) * q; g.beginPath(); g.arc(x, y, (2.5 + d * 4) * q, 0, 7); g.fill(); } }
    if (inner) { const v = g.createRadialGradient(w / 2, h * .4, w * .35, w / 2, h * .45, w * 1.05); v.addColorStop(0, 'rgba(16,8,40,0)'); v.addColorStop(1, 'rgba(16,8,40,.78)'); g.globalAlpha = 1; g.fillStyle = v; g.fillRect(0, 0, w, h); }
    g.globalAlpha = 1; const ch = k.caps.find(c => u < c[c.length - 1].b + .12 && u >= c[0].a - .04); if (!ch) return;
    const words = ch.map(c => c.w.toUpperCase()); let fs = 92 * q; g.font = `${fs}px "Lilita One"`; g.textAlign = 'left'; g.textBaseline = 'middle'; g.lineJoin = 'round'; const sp = 24 * q, m = () => words.reduce((a, x) => a + g.measureText(x).width, 0) + sp * (words.length - 1), max = 830 * q; let tw = m(); if (tw > max) { fs *= max / tw; g.font = `${fs}px "Lilita One"`; tw = m(); }
    const pop = Math.min(1, (u - ch[0].a + .06) / .1), sc = .8 + .2 * pop * (2 - pop), y = h * .635; g.save(); g.translate(w / 2 - 25 * q, y); g.scale(sc, sc); if (inner) g.transform(1, 0, -.14, 1, 0, 0); let x = -tw / 2;
    words.forEach((wd, i) => { const on = u >= ch[i].a - .03 && u < (ch[i + 1]?.a ?? 1e9) - .03; g.lineWidth = 22 * q; g.strokeStyle = inner ? '#1c0f45' : '#12100f'; g.strokeText(wd, x, 0); g.fillStyle = on ? (inner ? '#7ff0ff' : '#ffd91f') : '#ffffff'; g.fillText(wd, x, 0); x += g.measureText(wd).width + sp; }); g.restore();
  }
}
