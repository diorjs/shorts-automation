// Draws every frame and packs picture + sound into an .mp4, on the viewer's own machine.
import { Muxer, ArrayBufferTarget } from '../vendor/mp4-muxer.mjs';
import { W, H, FPS } from './director.js';
const first = async (list, ok) => { for (const c of list) { try { if (await ok(c)) return c; } catch {} } return null; };
const breathe = () => new Promise(r => { const c = new MessageChannel(); c.port1.onmessage = r; c.port2.postMessage(0); });

export async function exportVideo(dir, tl, report, signal, max = Infinity) {
  if (!self.VideoEncoder || !self.AudioEncoder) throw new Error('This browser cannot make video files. Use Chrome or Edge on a computer.');
  const vb = { width: W, height: H, bitrate: 9e6, framerate: FPS }, vc = await first(['avc1.640028', 'avc1.4d0028', 'avc1.42E028', 'vp09.00.40.08'], async c => (await VideoEncoder.isConfigSupported({ ...vb, codec: c })).supported);
  const ab = { sampleRate: 48000, numberOfChannels: 2, bitrate: 160000 }, ac = await first(['mp4a.40.2', 'opus'], async c => (await AudioEncoder.isConfigSupported({ ...ab, codec: c })).supported);
  if (!vc || !ac) throw new Error('This browser cannot make video files. Use Chrome or Edge on a computer.');
  const target = new ArrayBufferTarget(), mux = new Muxer({ target, fastStart: 'in-memory', video: { codec: vc[0] === 'a' ? 'avc' : 'vp9', width: W, height: H, frameRate: FPS }, audio: { codec: ac === 'opus' ? 'opus' : 'aac', sampleRate: 48000, numberOfChannels: 2 } });
  let bad; const error = e => bad = e, ve = new VideoEncoder({ output: (c, m) => mux.addVideoChunk(c, m), error }), ae = new AudioEncoder({ output: (c, m) => mux.addAudioChunk(c, m), error }); ve.configure({ ...vb, codec: vc }); ae.configure({ ...ab, codec: ac });
  const N = Math.min(max, Math.ceil(tl.length * FPS)), t0 = performance.now(); dir.size(W, H);
  try {
    for (let i = 0; i < N; i++) { if (bad) throw bad; if (signal?.aborted) throw new DOMException('Stopped', 'AbortError'); dir.render(i / FPS); const f = new VideoFrame(dir.out, { timestamp: Math.round(i * 1e6 / FPS), duration: Math.round(1e6 / FPS) }); ve.encode(f, { keyFrame: i % (FPS * 2) === 0 }); f.close();
      if (i % 4 === 0) { const left = (performance.now() - t0) / (i + 1) * (N - i - 1) / 1000; report(`Filming, about ${left > 90 ? Math.round(left / 60) + ' min' : Math.max(1, Math.round(left)) + ' sec'} left`, i / N); await breathe(); } while (ve.encodeQueueSize > 6 && !bad) await new Promise(r => setTimeout(r, 4)); }
    const L = tl.audio.getChannelData(0), R = tl.audio.getChannelData(1), len = Math.min(L.length, Math.ceil(N / FPS * 48000)); for (let a = 0; a < len; a += 4800) { const m = Math.min(4800, len - a), d = new Float32Array(m * 2); d.set(L.subarray(a, a + m), 0); d.set(R.subarray(a, a + m), m); const x = new AudioData({ format: 'f32-planar', sampleRate: 48000, numberOfFrames: m, numberOfChannels: 2, timestamp: Math.round(a / .048), data: d }); ae.encode(x); x.close(); }
    await ve.flush(); await ae.flush(); if (bad) throw bad; mux.finalize(); return new Blob([target.buffer], { type: 'video/mp4' });
  } finally { for (const e of [ve, ae]) if (e.state !== 'closed') e.close(); }
}
