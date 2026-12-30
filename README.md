# Dez Is Fine: Shorts cartoon studio

A static web app. It writes, voices, animates and exports vertical comedy Shorts in the browser, and uploads them to YouTube.
There is no build step and no server. Serve this folder over https (GitHub Pages works) or http://localhost.

- `js/cast.js` characters and acting, `js/sets.js` places, `js/director.js` camera and captions
- `js/audio.js` + `js/voice-worker.js` voices (Kokoro), music, sound effects
- `js/exporter.js` mp4 export, `js/youtube.js` sign-in and upload, `js/writer.js` script prompt
- `js/episodes.js` starter episodes

Third-party (all free to use for making videos): three.js, ONNX Runtime Web, mp4-muxer (MIT); Kokoro-82M, phonemizer (Apache-2.0, bundles eSpeak NG, which is GPL-3.0); Lilita One, Figtree (OFL).
