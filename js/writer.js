// Writes scripts: with Claude when opened inside Claude, with a free Gemini key elsewhere, or by copy and paste.
import { CAST, MOODS, ACTIONS } from './cast.js'; import { SETS } from './sets.js'; import { CAMS, SFX, normalize } from './director.js';
export const prompt = (idea, seen = []) => `Write one episode of an animated comedy series made for YouTube Shorts.

THE SHOW: Dez is 20, an adult living in Ontario, Canada, where that is legal age. He is always already geeked (high) when the episode starts, and has to act normal at a family event or in public. The comedy is the gap between his calm face and his spiralling inner thoughts: paranoia, overthinking tiny things, awful small talk, time feeling slow. He usually gets away with it, or thinks he did. Everyone else is funnier and sharper than he expects.

EPISODE IDEA: ${idea || 'Pick a fresh, very specific, relatable situation.'}
${seen.length ? 'ALREADY MADE, so do something clearly different: ' + seen.slice(-25).join(' | ') : ''}

RULES
- 14 to 20 shots, 85 to 115 spoken words in total. One line per shot, 3 to 14 words. Short, spoken, conversational.
- Shot 1 is the hook: drop straight into trouble within two seconds. No greeting, no setup, no "so basically".
- Escalate, then land a twist or button on the last line that makes people rewatch. The last line should flow back into the first.
- At least 5 lines are Dez's inner thoughts (speaker "thought"). Specific beats generic: real objects, real Canadian family details (Timmies, double-double, hockey, long weekend, cottage, toque), used lightly, never as a stereotype pile.
- Dez swears naturally, mostly in his thoughts: 5 to 8 swears per episode from shit, bullshit, hell, damn, ass, dumbass, goddamn, crap, pissed. Never the f-word. Each swear must land a joke or a panic beat, not fill space. Others swear rarely, which makes it funnier when they do. Keep swears out of the title, description, tags and the first shot. No slurs, no sexual content, and nobody under 18 in the scene.
- Never show or describe using, buying, dosing or making drugs, never recommend it, no driving. Keep the word "high" out of the title.
- Original jokes only. No real people, brands as the butt of the joke, or existing memes copied word for word.

CAST (use these ids): ${Object.entries(CAST).map(([k, c]) => `${k} = ${c.name}, ${c.about}`).join('; ')}
Speakers may also be "thought" (Dez's inner voice) or "narrator" (dry documentary voice, use rarely).
SETS: ${Object.entries(SETS).map(([k, v]) => `${k} = ${v}`).join('; ')}
CAMERAS: ${CAMS.join(', ')} (slam = fast zoom on a face for a shock; close for thoughts; vary them)
MOODS: ${MOODS.join(', ')}   ACTIONS: ${ACTIONS.join(', ')}   SFX: ${SFX.join(', ')} (at most 6 shots)
Dez's eyes are drawn super bloodshot by default (mood geeked). Only a flashback or "before" shot uses mood sober, which clears them. Characters may joke about how red his eyes are.
"trip": true gives the wobbly geeked camera, use on 2 to 4 thought shots. "stare": true makes everyone look at Dez. "pause": seconds of silence after a line, up to 1.5, for awkwardness.

Return only JSON in this shape:
{"title":"under 70 characters, curiosity, no hashtags","description":"one or two sentences plus #shorts and 2 more hashtags","tags":["8 short tags"],"shots":[{"set":"dining","who":["dez","dad"],"speaker":"dad","line":"...","cam":"two","act":{"dad":"point"},"mood":{"dad":"suspicious"},"sfx":"none","trip":false,"stare":false,"pause":0}]}
"who" lists everyone visible in the shot, 1 to 4 ids, in left to right order.`;
export function parse(text) { const a = text.indexOf('{'), b = text.lastIndexOf('}'); if (a < 0 || b < a) throw new Error('No script found in that text. Paste the whole reply.'); let j; try { j = JSON.parse(text.slice(a, b + 1)); } catch { throw new Error('That script is cut off or damaged. Ask for it again and paste the whole reply.'); } return normalize(j); }
let sample; export const claudeWriter = async () => sample ??= (await self.claude?.use?.('sample')) || null;
export async function write(idea, seen, key, onText, signal) {
  const s = await claudeWriter(), p = prompt(idea, seen); if (s) { const r = await s(p, { signal, onText: ({ text }) => onText(text.length) }); return parse(r.text); } if (!key) throw new Error('Add your free Gemini key in Settings, or use "Copy prompt" below.');
  const h = { 'x-goog-api-key': key, 'Content-Type': 'application/json' }, base = 'https://generativelanguage.googleapis.com/v1beta/', l = await fetch(base + 'models?pageSize=200', { headers: h, signal }), lj = await l.json(); if (!l.ok) throw new Error('Gemini did not accept that key. ' + (lj.error?.message || ''));
  const ver = m => parseFloat(m.name.match(/gemini-(\d+(\.\d+)?)/)?.[1] || 0), list = (lj.models || []).filter(m => /^models\/gemini-[\d.]+-flash(-latest)?$/.test(m.name) && m.supportedGenerationMethods?.includes('generateContent')).sort((a, b) => ver(b) - ver(a)); if (!list.length) throw new Error('No free Gemini writing model is available on that key.');
  let last = ''; for (const m of list.slice(0, 3)) { const r = await fetch(base + m.name + ':generateContent', { method: 'POST', headers: h, signal, body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: p }] }], generationConfig: { responseMimeType: 'application/json', temperature: 1.1 } }) }), j = await r.json(); if (r.ok) return parse((j.candidates?.[0]?.content?.parts || []).map(x => x.text || '').join('')); last = j.error?.message || ''; if (![429, 503, 404].includes(r.status)) break; } throw new Error('Gemini could not write this one. ' + last); }
