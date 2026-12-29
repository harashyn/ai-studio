// One in-memory copy of the workspace, kept in step with the browser database.
import { useState, useEffect } from './preact-htm.js';
import { AGENTS, TOOLS } from './data.js';
import { PROFILES } from './profiles.js';
import { SHORT } from './team.js';
import { openDb, makeSample, downloads } from './platform.js';

export const S = { phase: 'loading', slow: false, saved: true, projects: [], tasks: [], files: [], log: [], agents: [], tools: [], runs: [], metrics: [], goals: [], me: null, names: {}, live: {}, flows: {} };
export const U = { pid: 'all', tab: 'Home', page: 'space', task: '', draft: '', toAgent: 'auto', folder: 'All files', file: '', agent: 'design', view: 'board', goal: '', hub: 'design', period: 30, toast: null, dialog: null, queue: null, rail: false, nav: false, theme: '' };
export const cap = {};
const subs = new Set();
let queued = false;
export const emit = () => { if (queued) return; queued = true; queueMicrotask(() => { queued = false; subs.forEach((f) => f()); }); };
export const setU = (o) => { Object.assign(U, o); emit(); };
export const useStore = () => { const [, f] = useState(0); useEffect(() => { const g = () => f((n) => n + 1); subs.add(g); g(); return () => subs.delete(g); }, []); };
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const clean = (o) => JSON.parse(JSON.stringify(o));

const COLL = ['projects', 'tasks', 'files', 'log', 'agents', 'tools', 'runs', 'metrics', 'goals'];
const LIMIT = { log: 400, runs: 1000 };
let db = null;
const got = new Set();

const chains = new Map();
const chain = (path, fn) => { const p = (chains.get(path) || Promise.resolve()).catch(() => {}).then(fn); chains.set(path, p); return p; };
const local = (path, fn) => { const [c, id] = path.split('/'); const list = S[c].filter((x) => x.id !== id); const next = fn(S[c].find((x) => x.id === id)); S[c] = next ? [...list, { ...next, id }] : list; sort(c); emit(); };
const sort = (c) => { if (LIMIT[c]) S[c].sort((a, b) => b.ts - a.ts); };
const writeFail = (e) => { say(e && e.code === 'quota_exceeded' ? 'The workspace storage is full. Delete old files, then try again.' : 'That change was not saved. The browser refused to store it.'); throw e; };

export const put = (path, data) => { data = clean(data); delete data.id; if (!db) { local(path, () => data); return Promise.resolve(); } return chain(path, () => db.doc(path).set(data)).catch(writeFail); };
export const patch = (path, data) => { data = clean(data); if (!db) { local(path, (x) => ({ ...x, ...data })); return Promise.resolve(); } return chain(path, () => db.doc(path).update(data)).catch(writeFail); };
export const drop = (path) => { if (!db) { local(path, () => null); return Promise.resolve(); } return chain(path, () => db.doc(path).delete()).catch(writeFail); };

let toastT;
export const say = (text, undo) => { clearTimeout(toastT); setU({ toast: { text, undo } }); toastT = setTimeout(() => setU({ toast: null }), undo ? 9000 : 6000); };
export const log = (e) => { const id = uid(); return put('log/' + id, { ts: Date.now(), by: 'user:' + (S.me || 'me'), ...e }).then(() => id); };

export const connectClaude = () => { cap.sample = makeSample(); cap.sampleKnown = true; cap.web = !!cap.sample; emit(); };
export const loadBackup = (data) => (db ? db.load(data) : Promise.reject({ code: 'no_storage' }));
export async function connect() {
  connectClaude(); cap.downloads = downloads; S.me = 'me';
  const timer = setTimeout(() => { S.slow = true; emit(); }, 10000);
  db = await openDb().catch((e) => { console.error(e); return null; });
  if (!db) { clearTimeout(timer); S.phase = 'local'; emit(); return; }
  for (const c of COLL) {
    let q = db.collection(c);
    if (LIMIT[c]) q = q.orderBy('ts', 'desc').limit(LIMIT[c]);
    q.onSnapshot((snap) => {
      S[c] = snap.docs.map((d) => ({ ...d.data(), id: d.id })); sort(c);
      if (!snap.metadata.fromCache || snap.docs.length) got.add(c);
      if (got.size === COLL.length) { clearTimeout(timer); S.phase = 'ready'; S.slow = false; }
      if (c === 'log') names();
      emit();
    }, (e) => { clearTimeout(timer); S.phase = S.phase === 'ready' ? 'ready' : 'error'; S.slow = true; console.error(c, e.code, e.message); emit(); });
  }
}
async function names() {
  const ids = [...new Set(S.log.map((e) => e.by || '').filter((b) => b.startsWith('user:')).map((b) => b.slice(5)))].filter((i) => i !== S.me && i !== 'me' && !(i in S.names));
  if (!ids.length || !cap.user) return;
  const ps = await cap.user.profiles(ids).catch(() => ({}));
  ids.forEach((i) => { S.names[i] = (ps[i] && ps[i].name) || ''; }); emit();
}

// ---- derived reads
export const allAgents = () => {
  const over = Object.fromEntries(S.agents.map((a) => [a.id, a]));
  const base = AGENTS.map((a) => ({ ...a, ...over[a.id] }));
  const own = S.agents.filter((a) => a.custom);
  return [...base, ...own].map((a) => ({ ...a, name: a.short + ' Agent' }));
};
export const agentOf = (id) => allAgents().find((a) => a.id === id) || { id, short: 'Removed', name: 'Removed agent', desc: '', budget: 0, mode: 1, role: '' };
export const setAgent = (id, o) => (S.agents.some((a) => a.id === id) ? patch('agents/' + id, o) : put('agents/' + id, o));
export const project = (id) => S.projects.find((p) => p.id === id);
export const scope = (list, pid) => (pid === 'all' ? list : list.filter((x) => x.project === pid));
export const code = (t) => ((project(t.project) || {}).key || 'T') + '-' + t.n;
export const nextN = (pid) => 1 + Math.max(0, ...S.tasks.filter((t) => t.project === pid).map((t) => t.n || 0));
// a task may wait for one task (a string) or several (a list)
export const depsOf = (t) => [].concat(t.after || []).map((id) => S.tasks.find((x) => x.id === id)).filter(Boolean);
export const needsYou = (t, a) => !t.free && (t.ask || a.mode === 1);
export const appsOf = (a) => a.apps || (PROFILES[a.id] || SHORT[a.id] || {}).apps || [];
export const pad = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const stateOf = (t) => (t.s === 'working' || t.s === 'evaluating' || t.s === 'planning') && !S.live[t.id] && Date.now() - (t.runAt || 0) > 360000 ? 'paused' : t.s;
export const isLate = (t) => stateOf(t) !== t.s;
export const agentState = (a, pid = 'all') => { if (a.paused) return 'paused'; const mine = scope(S.tasks, pid).filter((t) => t.a === a.id).map(stateOf); return ['working', 'evaluating', 'approval'].find((s) => mine.includes(s)) || 'idle'; };
export const monthStart = () => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1).getTime(); };
export const usedK = (id) => S.runs.filter((r) => r.a === id && r.ts >= monthStart()).reduce((n, r) => n + (r.tokIn || 0) + (r.tokOut || 0), 0) / 1000;
export const toolsFor = (pid) => TOOLS.map((t) => ({ ...t, on: 0, mode: 1, ...S.tools.find((x) => x.id === pid + '~' + t.id), id: t.id }));
export const who = (e) => { const b = e.by || ''; const [k, v] = [b.slice(0, b.indexOf(':')), b.slice(b.indexOf(':') + 1)]; if (k === 'agent') return agentOf(v).name; if (k === 'user') return v === S.me || v === 'me' ? 'You' : S.names[v] || 'Someone'; return v || 'System'; };
export const fmtK = (k) => (k >= 1000 ? (k / 1000).toFixed(1) + 'M' : k === 0 ? '0' : k >= 10 ? Math.round(k) + 'K' : k.toFixed(1) + 'K');
export const ago = (ts) => { const m = Math.round((Date.now() - ts) / 60000); if (m < 1) return 'just now'; if (m < 60) return m + ' min ago'; const h = Math.round(m / 60); if (h < 24) return h + ' h ago'; return day(ts); };
export const day = (ts) => new Date(ts).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
export const dueText = (d) => { if (!d) return ''; const x = new Date(d + 'T00:00'); const t = new Date(); t.setHours(0, 0, 0, 0); const n = Math.round((x - t) / 864e5); return n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : n === -1 ? 'Yesterday' : day(x.getTime()); };
