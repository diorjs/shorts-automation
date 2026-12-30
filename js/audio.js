// Voices, timing, music and sound effects. Everything is generated here, so there is nothing to license.
import { CAST } from './cast.js';
import { captionChunks } from './director.js';
const SR = 48000, NARR = { voice: 'bm_george', pitch: 1 };
// Every episode is spoken at this many words per second. PACE is only the starting guess for each voice;
// perform() measures the result and re-records any voice that misses the target.
export const WPS = 2.8;
const PACE = { am_puck: .69, am_fenrir: .65, am_michael: .72, bm_george: .88, af_bella: .81, af_heart: .78, bf_emma: .82 };
let worker, n = 0; const wait = new Map(), cache = new Map(); let onProg = () => {};
function call(m, t) { if (!worker) { worker = new Worker(new URL('./voice-worker.js', import.meta.url), { type: 'module' }); worker.onmessage = ({ data: d }) => { if (d.type === 'progress') return onProg(d.value); const w = wait.get(d.id); if (!w) return; wait.delete(d.id); d.type === 'done' ? w[0](d.audio) : w[1](new Error(d.message)); }; worker.onerror = e => { for (const w of wait.values()) w[1](new Error('The voice engine could not start. ' + (e.message || ''))); wait.clear(); worker = null; }; }
  return new Promise((a, b) => { wait.set(++n, [a, b]); worker.postMessage({ ...m, id: n }, t || []); }); }

const words = s => s.split(/\s+/).filter(Boolean).length;
async function line(text, who, adj = 1) { const v = CAST[who === 'thought' ? 'dez' : who] || NARR, sp = (PACE[v.voice] || .8) / v.pitch * adj, key = [text, v.voice, sp].join('|'); if (cache.has(key)) return cache.get(key);
  const raw = await call({ type: 'say', text, voice: v.voice, speed: sp }); let a = 0, b = raw.length - 1; while (a < b && Math.abs(raw[a]) < .012) a++; while (b > a && Math.abs(raw[b]) < .01) b--; const pcm = raw.slice(Math.max(0, a - 480), Math.min(raw.length, b + 1400));
  let q = 0, c = 0; for (const x of pcm) if (Math.abs(x) > .01) { q += x * x; c++; } const k = .15 / Math.sqrt(q / Math.max(1, c) || 1); for (let i = 0; i < pcm.length; i++) pcm[i] = Math.tanh(pcm[i] * k * 1.05); const r = { pcm, pitch: v.pitch }; cache.set(key, r); return r; }

export async function perform(ep, report, signal) {
  onProg = v => report('Loading the voices (first time only)', v * .3); report('Loading the voices', 0); await call({ type: 'load' });
  const N = ep.shots.length, stop = () => { if (signal?.aborted) throw new DOMException('Stopped', 'AbortError'); }, takes = [], adj = {}, len = r => r.pcm.length / 24000 / r.pitch, by = f => { const o = {}; ep.shots.forEach((s, i) => { if (takes[i]) { const e = o[f(s)] ??= [0, 0]; e[0] += words(s.line); e[1] += len(takes[i]); } }); return o; };
  for (const [i, s] of ep.shots.entries()) { stop(); report(`Recording line ${i + 1} of ${N}`, .3 + .45 * i / N); takes[i] = s.line ? await line(s.line, s.speaker) : null; }
  for (let pass = 0; pass < 2; pass++) { const got = by(s => s.speaker), all = by(() => 'all').all; if (!all || (Math.abs(all[0] / all[1] / WPS - 1) < .02 && Object.values(got).every(([w, d]) => Math.abs(w / d / WPS - 1) < .06))) break;
    for (const k in got) { const [w, d] = got[k], f = WPS / (w / d); if (Math.abs(f - 1) >= .02) adj[k] = Math.max(.7, Math.min(1.35, (adj[k] || 1) * f)); }
    for (const [i, s] of ep.shots.entries()) if (takes[i] && adj[s.speaker]) { stop(); report(`Matching the pace, line ${i + 1} of ${N}`, .75 + (pass + i / N) * .12); takes[i] = await line(s.line, s.speaker, adj[s.speaker]); } }
  const shots = []; let t = 0;
  for (const [i, s] of ep.shots.entries()) {
    const r = takes[i], lead = i ? .12 : .03, voice = r ? r.pcm.length / 24000 / r.pitch : 0, end = t + Math.max(.7, lead + voice + .24 + s.pause); let env = null;
    if (r) { const step = 400 * r.pitch, m = Math.ceil(r.pcm.length / step); env = new Float32Array(m); for (let j = 0; j < m; j++) { let q = 0; const a = Math.floor(j * step), b = Math.min(r.pcm.length, a + 520); for (let x = a; x < b; x++) q += r.pcm[x] ** 2; env[j] = Math.min(1, Math.sqrt(q / Math.max(1, b - a)) * 3.6); } for (let j = 1; j < m; j++) env[j] = Math.max(env[j], env[j - 1] * .72); }
    shots.push({ start: t, end, lead, voice, env, r, caps: s.line ? captionChunks(s.line, voice, lead) : [] }); t = end; }
  report('Mixing the sound', 1); const tl = { shots, length: t + .15 }; tl.audio = await mix(ep, tl); return tl;
}

async function mix(ep, tl) {
  const x = new OfflineAudioContext(2, Math.ceil(tl.length * SR), SR), out = x.createDynamicsCompressor(); out.threshold.value = -9; out.ratio.value = 8; out.attack.value = .003; const top = x.createGain(); top.gain.value = 1.5; out.connect(top).connect(x.destination);
  const nb = x.createBuffer(1, SR, SR), nd = nb.getChannelData(0); let s = 5; for (let i = 0; i < SR; i++) nd[i] = ((s = s * 16807 % 2147483647) / 1073741823) - 1;
  const music = x.createGain(); music.gain.value = .2; music.connect(out);
  const osc = (f, t, d, v, type = 'sine', to = out, f2) => { const o = x.createOscillator(), g = x.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .008); g.gain.exponentialRampToValueAtTime(.0008, t + d); o.connect(g).connect(to); o.start(t); o.stop(t + d + .02); };
  const noise = (t, d, v, f, type = 'bandpass', to = out, f2) => { const o = x.createBufferSource(), b = x.createBiquadFilter(), g = x.createGain(); o.buffer = nb; o.loop = true; b.type = type; b.frequency.setValueAtTime(f, t); if (f2) b.frequency.exponentialRampToValueAtTime(f2, t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0008, t + d); o.connect(b).connect(g).connect(to); o.start(t); o.stop(t + d + .02); };
  // music: a slow, slightly dazed groove, different key for each title
  const key = 41 + [...ep.title].reduce((a, c) => a + c.charCodeAt(0), 0) % 7, hz = m => 440 * 2 ** ((m - 69) / 12), bt = 60 / 88, ch = [[0, 3, 7, 10], [5, 8, 12, 15], [-2, 2, 5, 8], [3, 7, 10, 14]];
  const quiet = tl.shots.filter((k, i) => ep.shots[i].sfx === 'crickets' || ep.shots[i].sfx === 'scratch'), hush = t => quiet.some(k => t >= k.start - .05 && t < k.end);
  for (let b = 0; b * bt < tl.length; b++) { const t = b * bt; if (hush(t)) continue; const c = ch[(b >> 2) % 4]; if (b % 4 === 0) c.forEach((m, i) => { osc(hz(key + 24 + m), t + i * .012, bt * 3.4, .1, 'triangle', music); osc(hz(key + 24 + m) * 1.004, t + i * .012, bt * 3, .05, 'sine', music); }); if (b % 2 === 0) osc(120, t, .2, .8, 'sine', music, 42); else noise(t, .13, .32, 1900, 'bandpass', music); for (const o of [0, .56]) noise(t + o * bt, .04, .12, 8000, 'highpass', music); if (b % 4 !== 3) osc(hz(key + c[0]), t + (b % 2 ? .56 * bt : 0), bt * .7, .55, 'triangle', music); }
  tl.shots.forEach((k, i) => { const e = ep.shots[i], t = k.start;
    if (k.r) { const b = x.createBuffer(1, k.r.pcm.length, 24000); b.copyToChannel(k.r.pcm, 0); const o = x.createBufferSource(); o.buffer = b; o.playbackRate.value = k.r.pitch; const g = x.createGain(); g.gain.value = 1.15; o.connect(g); if (e.speaker === 'thought') { const f = x.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 240; g.connect(f).connect(out); const d = x.createDelay(1), fb = x.createGain(), w = x.createGain(); d.delayTime.value = .13; fb.gain.value = .38; w.gain.value = .42; f.connect(d); d.connect(fb).connect(d); d.connect(w).connect(out); } else g.connect(out); o.start(t + k.lead); }
    const S = { boom: () => { osc(95, t, .9, .9, 'sine', out, 28); noise(t, .3, .25, 300, 'lowpass'); }, ding: () => { osc(1568, t, .8, .22); osc(2093, t + .09, .9, .18); }, whoosh: () => noise(t, .32, .4, 500, 'bandpass', out, 3500), pop: () => osc(420, t, .09, .4, 'sine', out, 950), scratch: () => { noise(t, .12, .55, 900, 'bandpass', out, 3200); noise(t + .13, .2, .5, 3000, 'bandpass', out, 500); }, heartbeat: () => { for (let a = 0; a < k.end - t - .2; a += .62) { osc(62, t + a, .16, .85, 'sine', out, 38); osc(56, t + a + .17, .16, .6, 'sine', out, 36); } }, crickets: () => { for (let a = 0; a < k.end - t - .2; a += .55) for (let j = 0; j < 4; j++) osc(4300, t + a + j * .045, .035, .07); }, boing: () => { osc(170, t, .5, .35, 'triangle', out, 520); osc(520, t + .16, .4, .16, 'triangle', out, 210); } }[e.sfx]; S?.(); });
  // even loudness, then a soft ceiling so nothing distorts
  const b = await x.startRendering(), d = [b.getChannelData(0), b.getChannelData(1)]; let q = 0, c = 0; for (const v of d[0]) if (Math.abs(v) > .02) { q += v * v; c++; } const g = .17 / Math.sqrt(q / Math.max(1, c) || 1);
  for (const a of d) for (let i = 0; i < a.length; i++) { const v = a[i] * g, m = Math.abs(v); a[i] = m < .6 ? v : Math.sign(v) * (.6 + .33 * Math.tanh((m - .6) / .33)); } return b;
}
