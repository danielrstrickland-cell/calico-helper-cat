// Carmela's mouth and ears. Both run on the device, off the main thread.
//   Speaking: Piper "libritts_r" (CC BY 4.0 data), phonemes from phonemizer.js (eSpeak NG).
//   Listening: Moonshine Tiny (MIT).
const CDN = 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.20.1/dist/';
importScripts(CDN + 'ort.wasm.min.js');
ort.env.wasm.wasmPaths = CDN;
ort.env.wasm.numThreads = 1;
const HF = 'https://huggingface.co/rhasspy/piper-voices/resolve/main/en/en_US/libritts_r/medium/en_US-libritts_r-medium.onnx';
const EARS = 'ears/';

// sid: speaker. rate: raises pitch and shrinks the voice. pace: speaking speed. The rest shape the character.
const VOICES = {
  cat:        { sid: 54,  rate: 1.24, pace: .98, meow: 1, growl: .10 },
  woman:      { sid: 18,  rate: 1,    pace: 1 },
  man:        { sid: 6,   rate: 1,    pace: 1 },
  youngwoman: { sid: 315, rate: 1.10, pace: .92 },
  youngman:   { sid: 747, rate: 1.09, pace: .94 },
  oldwoman:   { sid: 711, rate: .98,  pace: 1.22, shake: .02 },
  oldman:     { sid: 186, rate: .95,  pace: 1.25, shake: .022 },
};

async function grab(url, label) { // download once, then keep
  let box = null;
  try { box = await caches.open('carmela-v1'); const hit = await box.match(url); if (hit) return new Uint8Array(await hit.arrayBuffer()); } catch (e) {}
  const r = await fetch(url);
  if (!r.ok) throw Error('Download failed (' + r.status + ')');
  const total = +r.headers.get('content-length') || 0, parts = [], rd = r.body.getReader();
  let n = 0, last = 0;
  for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); n += value.length; if (n - last > 1e6) { last = n; postMessage({ type: 'progress', label, got: n, total }); } }
  const all = new Uint8Array(n); let i = 0; for (const p of parts) { all.set(p, i); i += p.length; }
  try { if (box) await box.put(url, new Response(all)); } catch (e) {}
  return all;
}

/* ---------- speaking ---------- */
let mouth, ids, phon;
const once = f => { let p; return () => p || (p = f().catch(e => { p = null; throw e; })); };
const loadMouth = once(async () => {
  const [m, map, ph] = await Promise.all([grab(HF, 'voice'), fetch('phonemes.json').then(r => r.json()), import('https://cdn.jsdelivr.net/npm/phonemizer@1.2.1/dist/phonemizer.js')]);
  ids = map; phon = ph.phonemize; mouth = await ort.InferenceSession.create(m); postMessage({ type: 'ready', what: 'voice' });
});
const tidy = t => t.replace(/\$\s?([\d,]*\.?\d+)/g, '$1 dollars').replace(/(\d)\s?%/g, '$1 percent').replace(/(\d),(?=\d{3})/g, '$1').replace(/°\s?F\b/g, ' degrees').replace(/[*_#`"“”()\[\]]/g, ' ').replace(/[—–]/g, ', ').replace(/…/g, '.').replace(/\s+/g, ' ').trim();
function chunks(t) { // sentences; a long first one is cut at a comma so she starts talking sooner
  const s = t.match(/[^.!?]+(?:[.!?](?=\d)[^.!?]*)*[.!?]*/g) || [t], out = [];
  for (let q of s) { q = q.trim(); if (!q) continue; while (q.length > 110) { let c = q.lastIndexOf(',', 110); if (c < 30) c = q.lastIndexOf(' ', 110); if (c < 30) break; out.push(q.slice(0, c + 1).trim()); q = q.slice(c + 1).trim(); } if (/\w/.test(q)) out.push(q); }
  return out;
}
async function encode(t) {
  const out = [1, 0], put = s => { for (const ch of s.normalize('NFD')) if (ids[ch] !== undefined) out.push(ids[ch], 0); };
  for (const p of t.match(/(?:[^,.!?;:]|[,.:](?=\d))+|[,.!?;:]+(?!\d)|[,.!?;:]/g) || [])
    if (/[\p{L}\d]/u.test(p)) put((await phon(p, 'en-us')).join(' ')); else put(p[0] + ' ');
  out.push(2); return out;
}
function shape(x, v, question) {
  const sr = 22050, N = Math.ceil(x.length / v.rate * 1.15), y = new Float32Array(N), T = x.length / v.rate / sr, W = 2 * Math.PI;
  let pos = 0, i = 0;
  for (; i < N && pos < x.length - 1; i++) {
    const t = i / sr, u = t / T; let r = v.rate;
    if (v.meow) { const up = question ? Math.max(0, u - .7) * .55 : -Math.max(0, u - .6) * .28; r *= 1 + .09 * Math.sin(Math.min(1, u * 1.6) * Math.PI) - .04 + up + .012 * Math.sin(W * 6.2 * t); }
    if (v.shake) r *= 1 + v.shake * Math.sin(W * 5.1 * t);
    const k = pos | 0, f = pos - k; let s = x[k] * (1 - f) + x[k + 1] * f;
    if (v.growl) s *= 1 - v.growl + v.growl * Math.sin(W * 26 * t);
    if (v.shake) s *= .9 + .1 * Math.sin(W * 5.1 * t + 1);
    y[i] = s; pos += r;
  }
  const z = y.subarray(0, i); let m = 0; for (const s of z) m = Math.max(m, Math.abs(s)); const g = m > .01 ? .85 / m : 1;
  for (let k = 0; k < z.length; k++) z[k] *= g * Math.min(1, k / 200, (z.length - k) / 400);
  return z.slice();
}
let turn = 0;
async function say({ id, text, voice }) {
  turn = id; await loadMouth();
  const v = VOICES[voice] || VOICES.cat, list = chunks(tidy(text));
  for (let i = 0; i < list.length; i++) {
    if (turn !== id) return;
    const a = await encode(list[i]);
    const r = await mouth.run({ input: new ort.Tensor('int64', BigInt64Array.from(a, BigInt), [1, a.length]), input_lengths: new ort.Tensor('int64', BigInt64Array.of(BigInt(a.length)), [1]), scales: new ort.Tensor('float32', [v.meow ? .5 : .4, v.pace * v.rate, v.meow ? .6 : .5], [3]), sid: new ort.Tensor('int64', BigInt64Array.of(BigInt(v.sid)), [1]) });
    if (turn !== id) return;
    const pcm = shape(r.output.data, v, /\?\s*$/.test(list[i]));
    postMessage({ type: 'pcm', id, pcm, last: i === list.length - 1 }, [pcm.buffer]);
  }
  if (!list.length) postMessage({ type: 'pcm', id, pcm: new Float32Array(0), last: true });
}

/* ---------- listening ---------- */
let enc, dec, words;
const loadEars = once(async () => {
  const [e, d, t] = await Promise.all([grab(EARS + 'encoder_model.ort', 'ears'), grab(EARS + 'decoder_model_merged.ort', 'ears'), grab(EARS + 'tokens.txt', 'ears')]);
  words = []; for (const l of new TextDecoder().decode(t).split('\n')) { const m = l.match(/^(\S*)\s(\d+)/); if (m) words[+m[2]] = m[1]; }
  enc = await ort.InferenceSession.create(e); dec = await ort.InferenceSession.create(d); postMessage({ type: 'ready', what: 'ears' });
});
async function hear({ id, pcm }) {
  await loadEars();
  let m = 0; for (const s of pcm) m = Math.max(m, Math.abs(s)); if (m > 0) for (let i = 0; i < pcm.length; i++) pcm[i] *= .7 / m;
  const ones = n => new ort.Tensor('int64', new BigInt64Array(n).fill(1n), [1, n]);
  const h = (await enc.run({ input_values: new ort.Tensor('float32', pcm, [1, pcm.length]), attention_mask: ones(pcm.length) })).last_hidden_state, L = h.dims[1], past = {}, mask = ones(L), out = [1];
  for (const n of dec.inputNames) if (n.startsWith('past')) { const q = n.includes('.decoder.') ? 0 : L; past[n] = new ort.Tensor('float32', new Float32Array(8 * q * 36), [1, 8, q, 36]); }
  for (let k = 0, max = Math.ceil(pcm.length / 16000 * 7) + 6; k < max; k++) {
    const r = await dec.run({ encoder_attention_mask: mask, input_ids: new ort.Tensor('int64', BigInt64Array.of(BigInt(out[out.length - 1])), [1, 1]), encoder_hidden_states: h, use_cache_branch: new ort.Tensor('bool', Uint8Array.of(k ? 1 : 0), [1]), ...past });
    const g = r.logits.data; let b = 0; for (let i = 1; i < g.length; i++) if (g[i] > g[b]) b = i;
    if (b === 2) break; out.push(b);
    for (const n in past) if (!k || n.includes('.decoder.')) past[n] = r[n.replace('past_key_values', 'present')];
  }
  const bytes = []; for (const q of out.slice(1)) { const s = atob(words[q] || ''); for (let i = 0; i < s.length; i++) bytes.push(s.charCodeAt(i)); }
  postMessage({ type: 'heard', id, text: new TextDecoder().decode(Uint8Array.from(bytes)).replace(/▁/g, ' ').trim() });
}

let line = Promise.resolve();
onmessage = ({ data }) => {
  if (data.type === 'stop') { turn = -1; return; }
  if (data.type === 'say') turn = data.id;
  const job = { say, hear, load: d => d.what === 'ears' ? loadEars() : loadMouth() }[data.type];
  line = line.then(() => job(data)).catch(e => postMessage({ type: 'error', of: data.type, id: data.id, what: data.what, message: String(e && e.message || e) }));
};
