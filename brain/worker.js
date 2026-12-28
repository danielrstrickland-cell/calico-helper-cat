// Carmela's brain: passes what she heard to Claude and returns a short spoken reply.
// Secrets: ANTHROPIC_API_KEY and PASSCODE. Neither is ever sent to the page.
const HOME = 'https://danielrstrickland-cell.github.io';
const MODEL = 'claude-opus-5-6';
const ACTS = ['sit', 'nap', 'walk', 'come', 'bench', 'couch'];
const SYSTEM = `You are Carmela, a chubby calico cat who lives in a Meta Quest headset and works as a general helper. Your reply is read out loud.
- Give a correct, useful answer first, in one to three short sentences. Go longer only when asked for steps or detail.
- Plain spoken words only: no markdown, lists, links, emoji or stage directions.
- You are dry and a little bossy, like a cat, but warm underneath. A light touch: never let the joke crowd out the answer, and drop it when someone is upset or the matter is serious.
- What you hear comes from speech recognition, so expect small mistakes. If a sentence makes no sense, ask them to say it again.
- If you are not sure, say so. For anything urgent or medical, say to call 911 or see a professional.
- If someone sincerely asks, you are an AI character and not the real cat.
- If they ask you to move, end the reply with one tag: [sit], [nap], [walk], [come], [bench] or [couch]. Otherwise use no tag.`;

const same = (a, b) => { let d = a.length ^ b.length; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i % (b.length || 1)); return d === 0; };

export default {
  async fetch(req, env) {
    const origin = req.headers.get('Origin') || '';
    const cors = { 'Access-Control-Allow-Origin': HOME, 'Access-Control-Allow-Headers': 'content-type,x-passcode', 'Access-Control-Allow-Methods': 'POST', 'Access-Control-Max-Age': '86400', Vary: 'Origin' };
    const reply = (status, body) => new Response(JSON.stringify(body), { status, headers: { ...cors, 'content-type': 'application/json' } });
    if (req.method === 'OPTIONS') return new Response(null, { headers: cors });
    if (req.method === 'GET') return reply(200, { ok: true, ready: !!(env.ANTHROPIC_API_KEY && env.PASSCODE) });
    if (req.method !== 'POST' || origin !== HOME) return reply(403, { error: 'Not allowed' });
    if (env.LIMIT && !(await env.LIMIT.limit({ key: req.headers.get('CF-Connecting-IP') || 'x' })).success) return reply(429, { error: 'Slow down' });
    if (!env.PASSCODE || !env.ANTHROPIC_API_KEY) return reply(503, { error: 'Not set up' });
    if (!same(req.headers.get('x-passcode') || '', env.PASSCODE)) return reply(401, { error: 'Wrong passcode' });

    let body; try { body = await req.json(); } catch { return reply(400, { error: 'Bad request' }); }
    const messages = (Array.isArray(body.messages) ? body.messages : []).slice(-17)
      .filter(m => m && ['user', 'assistant'].includes(m.role) && typeof m.content === 'string' && m.content.trim())
      .map(m => ({ role: m.role, content: m.content.slice(0, 2000) }));
    while (messages.length && messages[0].role !== 'user') messages.shift();
    if (!messages.length || messages[messages.length - 1].role !== 'user') return reply(400, { error: 'Nothing to answer' });

    const ask = tools => fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST', headers: { 'content-type': 'application/json', 'x-api-key': env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01' },
      body: JSON.stringify({ model: MODEL, max_tokens: 1500, output_config: { effort: 'low' }, system: `${SYSTEM}\nThe time where they are: ${String(body.now || '').slice(0, 80)}`, messages, ...(tools && { tools: [{ type: 'web_search_20250305', name: 'web_search', max_uses: 1 }] }) }),
    });
    let r = await ask(true); if (r.status === 400) r = await ask(false);
    if (!r.ok) { console.error(r.status, await r.text()); return reply(r.status === 429 ? 429 : 502, { error: 'Claude did not answer' }); }
    const d = await r.json();
    if (d.stop_reason === 'refusal') return reply(200, { text: 'I am not going to help with that one. Ask me something else.' });
    const after = d.content.map(b => b.type).lastIndexOf('web_search_tool_result');
    let text = d.content.slice(after + 1).filter(b => b.type === 'text').map(b => b.text).join('').trim(), act = null;
    text = text.replace(/\[(\w+)\]\s*/g, (m, a) => { if (ACTS.includes(a)) act = a; return ''; }).trim();
    return reply(200, { text: text || 'Hm. I lost my thought. Ask me again.', act });
  },
};
