// Runs the free Kokoro voice model inside the browser. Text in, 24 kHz audio out.
import * as ort from '../vendor/ort.wasm.bundle.min.mjs';
import { phonemize } from '../vendor/phonemizer.js';

const PARTS = 4, SIZE = 92361271;
const here = p => new URL('../' + p, import.meta.url);
let session, vocab; const styles = {};

async function bytes(path, onBytes) {
  const r = await fetch(here(path));
  if (!r.ok) throw new Error('Could not load ' + path + ' (' + r.status + ')');
  if (!onBytes || !r.body) return new Uint8Array(await r.arrayBuffer());
  const out = [], rd = r.body.getReader(); let n = 0;
  for (;;) { const { done, value } = await rd.read(); if (done) break; out.push(value); n += value.length; onBytes(value.length); }
  const all = new Uint8Array(n); let o = 0; for (const c of out) { all.set(c, o); o += c.length; }
  return all;
}

async function load() {
  if (session) return;
  let got = 0; const tick = n => { got += n; postMessage({ type: 'progress', value: Math.min(1, got / SIZE) }); };
  const [wasm, v, ...parts] = await Promise.all([
    bytes('vendor/ort-wasm-simd-threaded.wasm'), bytes('model/vocab.json'),
    ...Array.from({ length: PARTS }, (_, i) => bytes(`model/voice-${i}.bin`, tick))]);
  vocab = JSON.parse(new TextDecoder().decode(v));
  const model = new Uint8Array(parts.reduce((a, p) => a + p.length, 0)); let o = 0;
  for (const p of parts) { model.set(p, o); o += p.length; }
  ort.env.wasm.wasmBinary = wasm.buffer; ort.env.wasm.numThreads = self.crossOriginIsolated ? Math.min(4, navigator.hardwareConcurrency || 1) : 1;
  session = await ort.InferenceSession.create(model, { executionProviders: ['wasm'] });
}

const ones = ['zero','one','two','three','four','five','six','seven','eight','nine','ten','eleven','twelve','thirteen','fourteen','fifteen','sixteen','seventeen','eighteen','nineteen'];
function tidy(t) {
  return t.replace(/[‘’]/g, "'").replace(/[“”"]/g, '').replace(/[–—]/g, ', ').replace(/\bHOA\b/g, 'H O A').replace(/\bBBQ\b/gi, 'barbecue')
    .replace(/\$(\d+)/g, '$1 dollars').replace(/\b(1?\d)\b(?!\s*%|:)/g, (m, d) => ones[+d]).replace(/%/g, ' percent').replace(/\s+/g, ' ').trim();
}
// The voice model learned a compact sound alphabet (one symbol per diphthong), not raw eSpeak symbols.
// Without this step vowels come out slightly wrong and speech sounds robotic.
function convert(s, british) {
  s = s.replace(/[\u0361\u0303\u200d^]/g, '').replace(/ʔˌ?n\u0329?/g, 'tᵊn').replace(/ʔ/g, 't').replace(/(\S)\u0329/g, 'ᵊ$1').replace(/\u0329/g, '')
    .replace(/aɪ/g, 'I').replace(/aʊ/g, 'W').replace(/dʒ/g, 'ʤ').replace(/tʃ/g, 'ʧ').replace(/ɔɪ/g, 'Y').replace(/əl(?![a-zɑ-ʒˈˌː])/g, 'ᵊl').replace(/ʲ(?=[oə])/g, 'j').replace(/ʲ/g, '')
    .replace(/ɚ/g, 'əɹ').replace(/r/g, 'ɹ').replace(/[xç]/g, 'k').replace(/ɬ/g, 'l').replace(/ɐ/g, 'ə');
  s = british ? s.replace(/eə/g, 'ɛː').replace(/iə/g, 'ɪə').replace(/əʊ/g, 'Q') : s.replace(/oʊ/g, 'O').replace(/ɜːɹ/g, 'ɜɹ').replace(/ɜː/g, 'ɜɹ').replace(/ɪə/g, 'iə').replace(/ː/g, '').replace(/ɾ/g, 'T');
  return s.replace(/eɪ/g, 'A').replace(/e/g, 'A').replace(/o(?!ː)/g, 'ɔ');
}
async function phonemes(text, voice) {
  const lang = voice[0] === 'b' ? 'en' : 'en-us';
  const bits = tidy(text).split(/(\s*[;:,.!?…]+\s*)/); let s = '';
  for (let i = 0; i < bits.length; i++) if (bits[i]) s += i % 2 ? bits[i] : (await phonemize(bits[i], lang)).join(' ');
  return convert(s, lang === 'en').trim();
}

async function speak({ text, voice, speed }) {
  await load();
  styles[voice] ??= new Float32Array((await bytes(`model/${voice}.bin`)).buffer);
  const ids = [...await phonemes(text, voice)].map(c => vocab[c]).filter(x => x !== undefined).slice(0, 508);
  const at = 256 * Math.min(ids.length, 509);
  const { audio } = await session.run({
    tokens: new ort.Tensor('int64', BigInt64Array.from([0, ...ids, 0], BigInt), [1, ids.length + 2]),
    style: new ort.Tensor('float32', styles[voice].slice(at, at + 256), [1, 256]),
    speed: new ort.Tensor('float32', [speed], [1]) });
  return new Float32Array(audio.data);
}

let chain = Promise.resolve();
onmessage = ({ data }) => { chain = chain.then(async () => {
  try { const a = data.type === 'load' ? (await load(), new Float32Array(0)) : await speak(data); postMessage({ type: 'done', id: data.id, audio: a }, [a.buffer]); }
  catch (e) { postMessage({ type: 'error', id: data.id, message: String(e?.message || e) }); }
}); };
postMessage({ type: 'ready' });
