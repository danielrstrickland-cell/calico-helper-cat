// Conversation: microphone, turn-taking, sounds, and working out what to say back.
// BRAIN_URL is the address of the small server in brain/. Empty means she only knows her built-in tricks.
const BRAIN_URL = '';

window.Carmela = (() => {
  const NAMES = [['cat', 'Cat-like'], ['woman', 'Woman'], ['man', 'Man'], ['youngwoman', 'Young woman'], ['youngman', 'Young man'], ['oldwoman', 'Older woman'], ['oldman', 'Older man']];
  const keep = { get(k, d) { try { return JSON.parse(localStorage.getItem('carmela-' + k)) ?? d; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem('carmela-' + k, JSON.stringify(v)); } catch (e) {} } };
  const preview = window.top !== window, C = { NAMES, voice: keep.get('voice', 'cat'), state: 'idle', ready: { voice: false, ears: false }, on: {}, act: {}, preview };
  let ctx, out, an, buf, pan, purrGain, wk, turn = 0, playing = null, chat = keep.get('chat', []), session = 0;
  const emit = (n, ...a) => C.on[n] && C.on[n](...a), set = s => { if (C.state !== s) { C.state = s; emit('state', s); } };
  const wait = {};

  /* ---------- sounds made from scratch ---------- */
  const noise = (n, f) => { const b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0); f(d, ctx.sampleRate); return b; };
  function meowBuffer(kind) { // a voiced buzz through two moving throat resonances: m, ee, ow
    const K = { meow: [.62, 480, 760, 420], mrrp: [.26, 380, 640, 700], mew: [.3, 640, 880, 620] }[kind], T = K[0];
    return noise(Math.ceil(T * ctx.sampleRate), (d, sr) => {
      let ph = 0; const z = [[0, 0], [0, 0], [0, 0]], w = 2 * Math.PI / sr, mix = (a, b, u) => a + (b - a) * u;
      for (let i = 0; i < d.length; i++) {
        const u = i / d.length, up = u < .35, k = up ? u / .35 : (u - .35) / .65, f0 = (up ? mix(K[1], K[2], Math.sin(k * Math.PI / 2)) : mix(K[2], K[3], k * k)) * (1 + .012 * Math.sin(w * 6 * i));
        ph = (ph + f0 / sr) % 1; let src = (1 - 2 * ph) * .6 + (Math.random() - .5) * .12; if (kind === 'mrrp') src *= .55 + .45 * Math.sin(w * 28 * i);
        const F = up ? [mix(350, 900, k), mix(2300, 1900, k), 3400] : [mix(900, 480, k), mix(1900, 950, k), 3100]; let y = 0;
        F.forEach((f, j) => { const bw = [110, 170, 260][j], r = Math.exp(-Math.PI * bw / sr), o = src * (1 - r) * 2 + 2 * r * Math.cos(w * f) * z[j][0] - r * r * z[j][1]; z[j][1] = z[j][0]; z[j][0] = o; y += o * [1, .75, .3][j]; });
        d[i] = y * Math.min(1, u * 14) * Math.min(1, (1 - u) * 5);
      }
      let m = 0; for (const s of d) m = Math.max(m, Math.abs(s)); for (let i = 0; i < d.length; i++) d[i] *= .5 / m;
    });
  }
  function purrBuffer() { return noise(ctx.sampleRate * 3, (d, sr) => { let lp = 0, lp2 = 0; for (let i = 0; i < d.length; i++) { const t = i / sr, inn = (t % 1.5) < .8, f = inn ? 26 : 23, p = (t * f) % 1, e = Math.exp(-p * 7) * (inn ? 1 : .75) * (.75 + .25 * Math.sin((t % 1.5) / 1.5 * 2 * Math.PI)); lp += ((Math.random() - .5) * e * 2 + Math.sin(2 * Math.PI * 62 * t) * e * .5 - lp) * .11; lp2 += (lp - lp2) * .2; d[i] = lp2 * 2.6; } }); }
  function audio() {
    if (!ctx) {
      ctx = new (window.AudioContext || window.webkitAudioContext)(); out = ctx.createGain(); an = ctx.createAnalyser(); an.fftSize = 512; buf = new Float32Array(512);
      pan = ctx.createPanner(); pan.panningModel = 'HRTF'; pan.distanceModel = 'inverse'; pan.refDistance = 1.2; pan.rolloffFactor = .7;
      out.connect(an); an.connect(pan); pan.connect(ctx.destination);
      const p = ctx.createBufferSource(); p.buffer = purrBuffer(); p.loop = true; purrGain = ctx.createGain(); purrGain.gain.value = 0; p.connect(purrGain); purrGain.connect(pan); p.start();
    }
    if (ctx.state === 'suspended') ctx.resume(); return ctx;
  }
  C.chirp = kind => { audio(); const s = ctx.createBufferSource(); s.buffer = meowBuffer(kind); s.playbackRate.value = .94 + Math.random() * .12; s.connect(out); s.start(); };
  C.purring = v => { if (purrGain) purrGain.gain.setTargetAtTime(v ? .8 : 0, ctx.currentTime, .25); };
  C.level = () => { if (!an || !playing) return 0; an.getFloatTimeDomainData(buf); let s = 0; for (const v of buf) s += v * v; return Math.min(1, Math.sqrt(s / buf.length) * 5.5); };
  C.place = (cat, head, fwd) => { // metres; null puts her straight ahead
    if (!ctx) return; const P = (o, n, v) => { if (o[n]) o[n].value = v; }, L = ctx.listener;
    if (!cat) { P(pan, 'positionX', 0); P(pan, 'positionY', 0); P(pan, 'positionZ', -1); P(L, 'positionX', 0); P(L, 'positionY', 0); P(L, 'positionZ', 0); P(L, 'forwardX', 0); P(L, 'forwardY', 0); P(L, 'forwardZ', -1); return; }
    ['X', 'Y', 'Z'].forEach((a, i) => { P(pan, 'position' + a, cat[i]); P(L, 'position' + a, head[i]); P(L, 'forward' + a, fwd[i]); });
  };

  /* ---------- the worker that speaks and listens ---------- */
  function worker() {
    if (wk) return wk; wk = new Worker('voice-worker.js');
    wk.onerror = () => { emit('note', 'Her voice could not load. Check the connection and refresh.'); fail(); };
    wk.onmessage = ({ data: m }) => {
      if (m.type === 'progress') emit('load', m.label, m.total ? m.got / m.total : 0, m.got);
      else if (m.type === 'ready') { C.ready[m.what] = true; emit('ready', m.what); }
      else if (m.type === 'heard' && wait[m.id]) { wait[m.id](m.text); delete wait[m.id]; }
      else if (m.type === 'pcm' && playing && playing.id === m.id) queue(m);
      else if (m.type === 'error') { console.error(m.of, m.message); if (m.of === 'hear' && wait[m.id]) { wait[m.id](null); delete wait[m.id]; } if (m.of === 'say' && playing && playing.id === m.id) end(playing); if (m.of !== 'hear') emit('note', 'Her voice could not load: ' + m.message); }
    };
    return wk;
  }
  const fail = () => { for (const k in wait) { wait[k](null); delete wait[k]; } if (playing) end(playing); };
  C.load = what => { if (!preview) worker().postMessage({ type: 'load', what }); };
  function queue(m) {
    const p = playing; if (m.pcm.length) { const b = ctx.createBuffer(1, m.pcm.length, 22050); b.copyToChannel(m.pcm, 0); const s = ctx.createBufferSource(); s.buffer = b; s.connect(out); p.at = Math.max(p.at, ctx.currentTime + .03); s.start(p.at); p.at += b.duration + .09; p.nodes.push(s); if (!p.begun) { p.begun = true; emit('speak', true); } }
    if (m.last) p.timer = setTimeout(() => end(p), Math.max(0, p.at - ctx.currentTime) * 1000 + 60);
  }
  function end(p) { if (playing === p) { playing = null; emit('speak', false); } p.done(); }
  C.hush = () => { const p = playing; if (!p) return; wk.postMessage({ type: 'stop' }); clearTimeout(p.timer); p.nodes.forEach(s => { try { s.stop(); } catch (e) {} }); end(p); };
  C.speak = text => new Promise(done => { if (preview) return done(); audio(); C.hush(); playing = { id: ++turn, nodes: [], at: 0, done, begun: false }; worker().postMessage({ type: 'say', id: turn, text, voice: C.voice }); });
  C.pick = v => { C.voice = v; keep.set('voice', v); emit('voice', v); };

  /* ---------- microphone: starts on speech, stops on a pause ---------- */
  let mic, tap, sink = null;
  const TAP = 'registerProcessor("tap",class extends AudioWorkletProcessor{constructor(){super();this.b=new Float32Array(2048);this.n=0}process(i){const x=i[0][0];if(x)for(const s of x){this.b[this.n++]=s;if(this.n===2048){this.port.postMessage(this.b.slice());this.n=0}}return true}})';
  C.openMic = async () => { audio(); if (mic && mic.active) return; mic = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }); const u = URL.createObjectURL(new Blob([TAP], { type: 'text/javascript' })); if (!tap) await ctx.audioWorklet.addModule(u); tap = new AudioWorkletNode(ctx, 'tap'); tap.port.onmessage = e => sink && sink(e.data); ctx.createMediaStreamSource(mic).connect(tap); const z = ctx.createGain(); z.gain.value = 0; tap.connect(z); z.connect(ctx.destination); };
  C.closeMic = () => { if (mic) mic.getTracks().forEach(t => t.stop()); if (tap) { tap.port.onmessage = null; tap.disconnect(); } mic = null; };
  const record = (mine, patience) => new Promise(done => {
    const sr = ctx.sampleRate, sec = 2048 / sr, all = []; let floor = .004, heard = 0, quiet = 0, t = 0, from = 0;
    sink = x => {
      if (mine !== session) { sink = null; return done(null); }
      let e = 0; for (const s of x) e += s * s; e = Math.sqrt(e / x.length); t += sec; all.push(x.slice());
      const loud = e > Math.max(.01, floor * 3.2); if (!heard) floor = floor * .92 + Math.min(e, .03) * .08; emit('mic', Math.min(1, e * 9));
      if (loud) { if (!heard) from = Math.max(0, all.length - 9); heard += sec; quiet = 0; } else quiet += sec;
      if (!heard && t > patience) { sink = null; return done(null); }
      if (heard && heard < .12 && quiet > .5) { heard = 0; return; }
      if ((heard && quiet > .85) || t > 16) { sink = null; const a = all.slice(from), n = a.length * 2048, k = sr / 16000, y = new Float32Array(Math.floor(n / k)), at = i => a[i >> 11] ? a[i >> 11][i & 2047] : 0; for (let i = 0; i < y.length; i++) { let s = 0, c = 0; for (let j = Math.floor(i * k); j < (i + 1) * k; j++) { s += at(j); c++; } y[i] = s / c; } done(y); }
    };
  });
  const hear = pcm => new Promise(ok => { const id = 'h' + ++turn; wait[id] = ok; worker().postMessage({ type: 'hear', id, pcm }, [pcm.buffer]); });

  /* ---------- a whole conversation: listen, think, answer, listen again ---------- */
  C.talk = async () => {
    if (preview) return emit('note', 'Talking works at the github.io link, not in this preview.');
    audio(); C.hush();
    if (C.state !== 'idle') { C.stop(); return; }
    const mine = ++session, live = () => mine === session; C.chirp('mrrp'); C.load('voice');
    try { await C.openMic(); } catch (e) { emit('say', 'I cannot hear you. Allow the microphone for this page, then try again.'); set('idle'); return; }
    let patience = 9, misses = 0;
    while (live()) {
      set('listening'); const pcm = await record(mine, patience); if (!live()) return; if (!pcm) break;
      set('thinking'); const text = await hear(pcm); if (!live()) return;
      if (text === null) { emit('note', 'Her hearing could not load. Check the connection and refresh.'); break; }
      if (!/[a-z0-9]{2}/i.test(text)) { if (++misses > 1) break; continue; }
      misses = 0; emit('you', text); const r = await answer(text); if (!live()) return;
      set('speaking'); emit('say', r.text, true); const spoke = C.speak(r.text); if (r.act && C.act[r.act]) C.act[r.act](); await spoke; if (!live()) return;
      if (r.bye) break; patience = 7;
    }
    if (live()) { session++; set('idle'); C.closeMic(); }
  };
  C.stop = () => { session++; sink = null; C.hush(); C.closeMic(); set('idle'); };

  /* ---------- what to say: quick tricks first, then the brain ---------- */
  const pickOne = a => a[Math.floor(Math.random() * a.length)];
  const NUM = { zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90, hundred: 100, half: .5 };
  function digits(s) { return s.replace(/\b(twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety)[- ](one|two|three|four|five|six|seven|eight|nine)\b/g, (m, a, b) => NUM[a] + NUM[b]).replace(/\b[a-z]+\b/g, w => w in NUM ? NUM[w] : w).replace(/(\d+) 100\b/g, (m, a) => a * 100); }
  const show = n => String(+n.toFixed(2));
  C.quick = q => {
    const s = digits(q.toLowerCase().replace(/(\d),(?=\d{3})/g, '$1').replace(/[^a-z0-9.%$+*/' -]/g, ' ').replace(/\s+/g, ' ').trim()); let m; const short = s.split(' ').length < 9;
    if (/^(good ?bye|bye|bye bye|stop listening|that's all|that is all|never ?mind|go away|see you)\b/.test(s)) return { text: pickOne(['Bye. I will be here. Obviously.', 'Fine. I had naps to do.']), bye: true };
    if (/\bforget (everything|what i said|our chat|all of (it|that))\b/.test(s)) { chat = []; keep.set('chat', chat); return { text: 'Forgotten. All of it. We have never met.' }; }
    if (short) {
      if (/\b(jump|get|go|hop|sit)\b.*\b(bench|table|desk|counter)\b/.test(s)) return C.act.bench ? { text: 'Up I go.', act: 'bench' } : { text: 'I do not see a bench here.' };
      if (/\b(jump|get|go|hop|sit)\b.*\b(couch|sofa)\b/.test(s)) return { text: 'My couch. Obviously.', act: 'couch' };
      if (/\b(come here|come over|come to me|come on over|here kitty)\b/.test(s)) return { text: pickOne(['Coming. Slowly.', 'Since you asked.']), act: 'come' };
      if (/^(please )?(sit|sit down|stay)\b/.test(s)) return { text: 'Sitting. You are welcome.', act: 'sit' };
      if (/^(please )?(go to sleep|sleep|nap|take a nap|lie down|lay down|go lie down)\b/.test(s)) return { text: 'Finally. A good idea.', act: 'nap', bye: true };
      if (/^(please )?(walk|go for a walk|walk around|wake up|get up|go explore)\b/.test(s)) return { text: 'Patrol time.', act: 'walk' };
    }
    if (/\bwhat('s| is)? ?(the )?time\b|\btime is it\b/.test(s)) return { text: 'It is ' + new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) + '.' };
    if (/\bwhat('s| is)? ?(the |today's )?(date|day)( is it)?( today)?$|\bwhat day is\b/.test(s)) return { text: 'It is ' + new Date().toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' }) + '.' };
    if (m = s.match(/([\d.]+) ?(?:%|percent) (?:of|off) \$?([\d.]+)/)) { const p = m[1] / 100 * m[2], off = / off /.test(s); return { text: off ? `${show(p)} off, so ${show(m[2] - p)}.` : `${show(p)}.` }; }
    if (m = s.match(/(-?[\d.]+) ?(plus|\+|minus|-|times|x|\*|multiplied by|divided by|over|\/) ?(-?[\d.]+)/)) { const a = +m[1], b = +m[3], o = m[2], v = /plus|\+/.test(o) ? a + b : /minus|-/.test(o) ? a - b : /times|x|\*|mult/.test(o) ? a * b : a / b; if (isFinite(v)) return { text: `${show(v)}. I did not even use my paws.` }; if (b === 0) return { text: 'Nobody divides by zero. Not even cats.' }; }
    if (m = s.match(/\b(?:set|start)?\s*(?:a |an )?(?:timer )?(?:for |in )?([\d.]+) (second|minute|hour)s?\b.*?(timer)?/)) if (/timer|remind/.test(s)) { const n = +m[1], ms = n * { second: 1e3, minute: 6e4, hour: 36e5 }[m[2]]; if (ms > 0 && ms < 864e5) { setTimeout(() => { C.chirp('meow'); setTimeout(() => { const t = `Your ${show(n)} ${m[2]} timer is done.`; emit('say', t, true); C.speak(t); }, 700); }, ms); return { text: `${show(n)} ${m[2]}${n === 1 ? '' : 's'}. I will yell when it is done.` }; } }
    if (/\bflip (a |the )?coin|heads or tails\b/.test(s)) return { text: pickOne(['Heads.', 'Tails.']) };
    if (/\broll (a |the )?(die|dice)\b/.test(s)) return { text: `You rolled a ${1 + Math.floor(Math.random() * 6)}. Then I knocked it off the table.` };
    if (/\b(what's|what is|who's|who) (are you|your name|you)\b|\byour name\b/.test(s)) return { text: 'I am Carmela. I run this place.' };
    if (short && /\b(meow|say meow|speak kitty)\b/.test(s)) { C.chirp('meow'); return { text: 'Meow. Happy now?' }; }
    if (/\bcat fact\b/.test(s)) return { text: pickOne(['Cats sleep most of the day. I consider it research.', 'Cats cannot taste sweetness. So keep your cake. I want the tuna.', 'A group of cats is called a clowder.', 'Cats can rotate each ear on its own. I heard you open that snack.']) };
    if (/\b(tell me a |another )?joke\b/.test(s)) return { text: pickOne(['Why did the cat sit on the computer? To keep an eye on the mouse.', 'What is a cat\'s favorite color? Purr-ple.', 'I would tell you a joke about dogs, but it is too ruff.']) };
    return null;
  };
  C.setBrain = (url, code) => { keep.set('brain', { url: url.trim().replace(/\/+$/, ''), code: code.trim() }); };
  C.brain = () => { const b = keep.get('brain', {}); return { url: b.url || BRAIN_URL, code: b.code || '' }; };
  async function answer(text) {
    const q = C.quick(text); if (q) return q;
    const b = C.brain(), log = (r, c) => { chat.push({ role: r, content: c }); chat = chat.slice(-16); while (chat.length && chat[0].role !== 'user') chat.shift(); keep.set('chat', chat); };
    if (!b.url) { if (/^(hi|hello|hey|good (morning|evening|afternoon))\b/i.test(text)) return { text: 'Hello. You may speak to me.' }; if (/thank/i.test(text)) return { text: 'You are welcome. Treats are accepted.' }; return { text: `I heard you say: ${text.replace(/[.?!]+$/, '')}. My big brain is not hooked up yet, so I only know my small tricks. Try the time, a timer, some math, or a joke.` }; }
    if (!b.code) return { text: 'I need my passcode first. Type it on the page, under brain setup.' };
    try {
      const stop = new AbortController(), t = setTimeout(() => stop.abort(), 30000), r = await fetch(b.url, { method: 'POST', signal: stop.signal, headers: { 'content-type': 'application/json', 'x-passcode': b.code }, body: JSON.stringify({ messages: [...chat, { role: 'user', content: text }], now: new Date().toString() }) }); clearTimeout(t);
      const d = await r.json().catch(() => ({})); if (!r.ok || !d.text) return { text: r.status === 401 ? 'That passcode is wrong. Check it on the page.' : r.status === 429 ? 'Too many questions. Give me a minute.' : 'My brain is not answering. Try me again in a bit.' };
      log('user', text); log('assistant', d.text); return { text: d.text, act: d.act };
    } catch (e) { console.error(e); return { text: 'I could not reach my brain. Check the internet.' }; }
  }
  C.answer = answer; C.hear = hear; C.worker = worker; return C;
})();
