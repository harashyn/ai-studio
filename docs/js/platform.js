// What the studio needs from the outside: storage in this browser and Claude through the owner's own API key.
import Anthropic from './vendor/anthropic.js';

// ---- database: IndexedDB with live queries, kept in step between open tabs
const COLLS = ['projects', 'tasks', 'files', 'log', 'agents', 'tools', 'runs', 'metrics', 'goals'];
const wrap = (r) => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
export async function openDb() {
  if (!globalThis.indexedDB) return null;
  const idb = await new Promise((ok, no) => {
    const r = indexedDB.open('ai-studio', 1);
    r.onupgradeneeded = () => COLLS.forEach((c) => r.result.createObjectStore(c));
    r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error);
  });
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  const listeners = new Map(COLLS.map((c) => [c, new Set()]));
  const wire = globalThis.BroadcastChannel ? new BroadcastChannel('ai-studio') : null;
  const refresh = (c) => (listeners.get(c) || []).forEach((f) => f());
  if (wire) wire.onmessage = (e) => refresh(e.data);
  const done = (tx) => new Promise((ok, no) => { tx.oncomplete = ok; tx.onabort = tx.onerror = () => no(tx.error && tx.error.name === 'QuotaExceededError' ? { code: 'quota_exceeded' } : tx.error); });
  const change = async (c, work) => { const tx = idb.transaction(c, 'readwrite'), end = done(tx); work(tx.objectStore(c)); await end; refresh(c); if (wire) wire.postMessage(c); };
  const query = (c, order, max) => ({
    orderBy: (field, dir) => query(c, [field, dir], max),
    limit: (n) => query(c, order, n),
    onSnapshot(next, fail) {
      let turn = 0;
      const read = async () => {
        const mine = ++turn;
        try {
          const st = idb.transaction(c).objectStore(c), [keys, vals] = await Promise.all([wrap(st.getAllKeys()), wrap(st.getAll())]);
          if (mine !== turn) return;
          let rows = keys.map((id, i) => ({ id, v: vals[i] }));
          if (order) rows.sort((a, b) => ((a.v[order[0]] || 0) - (b.v[order[0]] || 0)) * (order[1] === 'desc' ? -1 : 1));
          if (max) rows = rows.slice(0, max);
          next({ docs: rows.map((r) => ({ id: r.id, data: () => r.v })), metadata: { fromCache: false } });
        } catch (e) { fail(e); }
      };
      listeners.get(c).add(read); read();
      return () => listeners.get(c).delete(read);
    }
  });
  return {
    collection: (c) => query(c),
    doc: (path) => {
      const at = path.indexOf('/'), c = path.slice(0, at), id = path.slice(at + 1);
      return {
        set: (v) => change(c, (s) => s.put(v, id)),
        update: (v) => change(c, (s) => { const r = s.get(id); r.onsuccess = () => { if (r.result) s.put({ ...r.result, ...v }, id); }; }),
        delete: () => change(c, (s) => s.delete(id))
      };
    },
    // Adds or replaces every document of a backup; what is not in the backup stays.
    async load(data) {
      const rows = [];
      for (const c of COLLS) for (const x of Array.isArray(data && data[c]) ? data[c] : []) {
        if (!x || typeof x !== 'object' || !/^[\w~-]{1,120}$/.test(x.id)) throw { code: 'bad_backup' };
        const { id, ...v } = x; rows.push([c, id, v]);
      }
      if (!rows.length) throw { code: 'bad_backup' };
      const tx = idb.transaction(COLLS, 'readwrite'), end = done(tx);
      rows.forEach(([c, id, v]) => tx.objectStore(c).put(v, id));
      await end; COLLS.forEach((c) => { refresh(c); if (wire) wire.postMessage(c); });
      return rows.length;
    }
  };
}

// ---- Claude
export const MODELS = [['claude-opus-5-6', 'Claude Opus 5.6', 'Best quality. $4 in, $20 out per million tokens.'], ['claude-sonnet-5-6', 'Claude Sonnet 5.6', 'Half the price. $2 in, $10 out per million tokens.'], ['claude-haiku-5-5', 'Claude Haiku 5.5', 'Cheapest, for simple tasks. From $0.10 in, $0.50 out per million tokens.']];
const KEY = 'studio-claude';
export const settings = () => {
  let s = {}; try { s = JSON.parse(localStorage.getItem(KEY) || sessionStorage.getItem(KEY) || '{}') || {}; } catch {}
  return { key: s.key || '', model: MODELS.some((m) => m[0] === s.model) ? s.model : MODELS[0][0], keep: s.keep !== false };
};
export function saveSettings(s) {
  try { localStorage.removeItem(KEY); sessionStorage.removeItem(KEY); (s.keep ? localStorage : sessionStorage).setItem(KEY, JSON.stringify(s)); } catch { throw { code: 'no_storage' }; }
}
const client = (key) => new Anthropic({ apiKey: key, dangerouslyAllowBrowser: true });

export function codeOf(e) {
  if (e && e.code && !(e instanceof Anthropic.APIError)) return e.code;
  if (e instanceof Anthropic.APIUserAbortError) return 'cancelled';
  if (e instanceof Anthropic.AuthenticationError || e instanceof Anthropic.PermissionDeniedError) return 'bad_key';
  if (e instanceof Anthropic.RateLimitError) return 'rate_limited';
  if (e instanceof Anthropic.APIError) {
    if (e.status === 402 || e.type === 'billing_error' || /credit balance/i.test(e.message)) return 'no_credit';
    if (e.status === 413) return 'prompt_too_large';
    if (e.status === 404) return 'no_model';
    if (e.status === 400) return 'bad_request';
  }
  return 'upstream_error';
}
export async function testKey(key, model) { try { await client(key).models.retrieve(model); return ''; } catch (e) { return codeOf(e); } }

const spent = new WeakMap();
export const usageOf = (r) => (r && typeof r === 'object' && spent.get(r)) || null;

export function makeSample() {
  const { key, model } = settings();
  if (!key) return null;
  const api = client(key);
  const sample = async (prompt, { signal, onText, webSearch } = {}) => {
    const messages = [{ role: 'user', content: prompt }], use = { tokIn: 0, tokOut: 0 }, cited = new Map(), found = new Map();
    let text = '', last;
    try {
      for (let turn = 0; turn < 6; turn++) {
        const stream = api.beta.messages.stream({
          model, max_tokens: 64000, output_config: { effort: 'medium' }, messages,
          // when a safety check declines a request, the API retries it on another model
          ...(model.includes('haiku') ? {} : { betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' }),
          ...(webSearch ? { tools: [{ type: 'web_search_20260318', name: 'web_search', max_uses: 8 }] } : {})
        }, { signal });
        stream.on('text', (d) => { text += d; if (onText) onText({ text }); });
        last = await stream.finalMessage();
        use.tokIn += (last.usage.input_tokens || 0) + (last.usage.cache_creation_input_tokens || 0) + (last.usage.cache_read_input_tokens || 0); use.tokOut += last.usage.output_tokens || 0;
        for (const b of last.content) {
          if (b.type === 'text') (b.citations || []).forEach((c) => c.url && cited.set(c.url, c.title || ''));
          if (b.type === 'web_search_tool_result' && Array.isArray(b.content)) b.content.forEach((x) => x.url && found.set(x.url, x.title || ''));
        }
        if (last.stop_reason !== 'pause_turn') break;
        messages.push({ role: 'assistant', content: last.content });
      }
    } catch (e) { const code = codeOf(e); if (code === 'upstream_error' || code === 'bad_request') console.error(e); throw { code, text, message: (e && e.message) || '' }; }
    if (last.stop_reason === 'refusal') throw { code: 'refused', text };
    if (!text.trim()) throw { code: 'empty_completion', text };
    const res = { text, truncated: last.stop_reason !== 'end_turn', sources: [...(cited.size ? cited : found)].map(([url, title]) => ({ url, title })) };
    spent.set(res, use);
    return res;
  };
  sample.json = async (prompt, o) => {
    const r = await sample(prompt, o), a = r.text.indexOf('{'), b = r.text.lastIndexOf('}');
    let v; try { v = JSON.parse(r.text.slice(a, b + 1)); } catch { throw { code: 'invalid_json', text: r.text }; }
    spent.set(v, usageOf(r));
    return v;
  };
  return sample;
}

// ---- downloads
export const downloads = { save({ filename, data }) {
  const a = document.createElement('a'), url = URL.createObjectURL(new Blob([data], { type: /\.json$/.test(filename) ? 'application/json' : 'text/plain;charset=utf-8' }));
  a.href = url; a.download = filename; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 10000);
  return Promise.resolve();
} };
