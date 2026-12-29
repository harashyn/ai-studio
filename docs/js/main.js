import { html, render, useState, useEffect, useRef } from './preact-htm.js';
import { S, U, setU, emit, useStore, connect, connectClaude, loadBackup, cap, put, patch, drop, say, uid, log, allAgents, agentOf, setAgent, project, scope, code, who, ago } from './store.js';
import { FOLDERS, SWATCH, look } from './data.js';
import { Icon, Dialog, Md, CopyBtn, Avatar } from './ui.js';
import { Space, Drawer, TABS, go, syncHash, openAgent } from './space.js';
import { AgentPage } from './agent.js';
import { SPRITE } from './sprite.js';
import { Command, Numbers, PANELS, jump } from './dash.js';
import { saveAs, clip, planGoal, WHY } from './engine.js';
import { MODELS, settings, saveSettings, testKey } from './platform.js';

const close = () => setU({ dialog: null });
const field = (e) => Object.fromEntries(new FormData(e.target));

function ProjectForm({ id }) {
  const p = project(id) || {}, [c, setC] = useState(p.color || SWATCH[S.projects.length % 6]), [err, setErr] = useState('');
  const save = (e) => {
    e.preventDefault(); const f = field(e), key = f.key.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5);
    if (!key) return setErr('Use letters or digits for the task prefix.');
    if (S.projects.some((x) => x.key === key && x.id !== id)) return setErr(`The prefix ${key} is already used by another project.`);
    const d = { name: f.name.trim(), space: f.space.trim(), desc: f.desc.trim(), context: f.context.trim(), key, color: c };
    if (id) patch('projects/' + id, d).then(close, () => {});
    else { const n = 'p' + uid(); put('projects/' + n, { ...d, ts: Date.now() }).then(() => { log({ k: 'person', text: 'Created the project ' + d.name, project: n }); close(); go('Home', { pid: n }); }, () => {}); }
  };
  const del = () => setU({ dialog: { kind: 'ask', title: 'Delete this project?', text: `${p.name}, its ${scope(S.tasks, id).length} tasks and ${scope(S.files, id).length} files are deleted for good. Export a backup first if you may need them.`, yes: 'Delete Project', act: async () => { go('Home', { pid: 'all' }); for (const k of ['tasks', 'files', 'log', 'runs', 'goals']) for (const x of scope(S[k], id)) await drop(k + '/' + x.id); for (const x of S.tools.filter((x) => x.id.startsWith(id + '~'))) await drop('tools/' + x.id); await drop('projects/' + id); say('Project deleted'); } } });
  return html`<${Dialog} title=${id ? 'Edit project' : 'New project'} onClose=${close}><form class="col" style="gap:16px" onSubmit=${save}>
    <label class="lab">Name<input id="p-name" name="name" class="fld" required maxlength="80" value=${p.name || ''} /></label>
    <div class="rowx wrap" style="align-items:flex-end"><label class="lab" style="flex:1 1 200px">Client or space<input id="p-space" name="space" class="fld" maxlength="60" value=${p.space || ''} list="spaces" /></label><datalist id="spaces">${[...new Set(S.projects.map((x) => x.space))].map((x) => html`<option value=${x} />`)}</datalist><label class="lab" style="flex:0 1 110px">Task prefix<input id="p-key" name="key" class="fld" required maxlength="5" placeholder="WEB" value=${p.key || ''} /></label></div>
    <label class="lab">One-line description<input id="p-desc" name="desc" class="fld" maxlength="160" value=${p.desc || ''} /></label>
    <label class="lab">Context for agents<textarea id="p-context" name="context" class="fld" rows="5" maxlength="6000" placeholder="Audience, goals, constraints, tone. Every agent reads this before each task.">${p.context || ''}</textarea></label>
    <div class="lab">Color<div class="rowx" style="gap:8px" role="group" aria-label="Color">${SWATCH.map((x, i) => html`<button class="btn" type="button" aria-label=${'Color ' + (i + 1)} aria-pressed=${x === c ? 'true' : 'false'} onClick=${() => setC(x)} style=${`width:36px;height:36px;border-radius:8px;background:${x};box-shadow:${x === c ? '0 0 0 2px var(--card),0 0 0 4px var(--ring)' : 'none'}`}></button>`)}</div></div>
    ${err && html`<p class="danger" role="alert">${err}</p>`}<div class="dfoot">${id && html`<button class="btn b3 danger" type="button" style="margin-right:auto" onClick=${del}>Delete project</button>`}<button class="btn b2" type="button" onClick=${close}>Cancel</button><button class="btn b1" type="submit">${id ? 'Save Project' : 'Create Project'}</button></div></form><//>`;
}
function AgentForm({ id }) {
  const a = id ? agentOf(id) : {}, own = !id || a.custom;
  const save = (e) => { e.preventDefault(); const f = field(e), d = own ? { short: f.short.trim().replace(/\s+agent$/i, ''), desc: f.desc.trim(), role: f.role.trim() } : { extra: f.extra.trim() }; if (id) return setAgent(id, d).then(close, () => {}); const n = 'a' + uid(); put('agents/' + n, { ...d, custom: true, budget: 100, mode: 1, ts: Date.now() }).then(() => { setU({ agent: n, dialog: null }); if (U.pid === 'all') openAgent(n); if (U.pid === 'all') return; const p = project(U.pid); if (p.team) patch('projects/' + p.id, { team: [...p.team, n] }); }, () => {}); };
  const del = () => setU({ dialog: { kind: 'ask', title: 'Delete this agent?', text: a.name + ' is removed from every project. Its finished work stays.', yes: 'Delete Agent', act: () => { if (U.page === 'agent') go('Agents', { pid: 'all' }); drop('agents/' + id); } } });
  return html`<${Dialog} title=${id ? a.name : 'New agent'} onClose=${close}><form class="col" style="gap:16px" onSubmit=${save}>${own ? html`<label class="lab">Name<input id="a-short" name="short" class="fld" required maxlength="24" placeholder="Video" value=${a.short || ''} /></label><label class="lab">What it does, in one line<input id="a-desc" name="desc" class="fld" required maxlength="80" value=${a.desc || ''} /></label><label class="lab">Instructions<textarea id="a-role" name="role" class="fld" required rows="7" maxlength="4000" placeholder="You are a video producer. Deliver a script, a shot list and timings…">${a.role || ''}</textarea></label>` : html`<div><div class="dim" style="margin-bottom:4px">Built-in role</div><p style="line-height:22px">${a.role}</p></div><label class="lab">Your extra instructions<textarea id="a-extra" name="extra" class="fld" rows="6" maxlength="4000" placeholder="House rules, formats, what to avoid.">${a.extra || ''}</textarea></label>`}
    <div class="dfoot">${id && own && html`<button class="btn b3 danger" type="button" style="margin-right:auto" onClick=${del}>Delete agent</button>`}<button class="btn b2" type="button" onClick=${close}>Cancel</button><button class="btn b1" type="submit">${id ? 'Save Agent' : 'Create Agent'}</button></div></form><//>`;
}
function FileView({ id }) {
  const f = S.files.find((x) => x.id === id), [edit, setEdit] = useState(null); if (!f) return null;
  const save = () => patch('files/' + id, { content: clip(edit), sum: f.task ? f.sum : edit.replace(/[#*_`|>-]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 220), ts: Date.now() }).then(() => setEdit(null), () => {});
  return html`<${Dialog} title=${f.name} onClose=${() => (edit !== null && edit !== f.content ? say('Save or cancel your edits first.') : close())} width=${880}><p class="dim">${f.folder} · ${who(f)} · ${ago(f.ts)}${f.v > 1 ? ' · version ' + f.v : ''}</p>${edit === null ? html`<${Md} text=${f.content} />` : html`<textarea id="f-edit" class="fld mono" aria-label="File text" rows="22" value=${edit} onInput=${(e) => setEdit(e.target.value)}></textarea>`}
    <div class="dfoot">${edit === null ? html`<${CopyBtn} text=${f.content} />${cap.downloads && html`<button class="btn b2" type="button" onClick=${() => saveAs(f.name.replace(/[^\p{L}\d ._-]/gu, '').replace(/\.md$/i, '').slice(0, 80) + '.md', f.content)}><${Icon} n="download" />Download</button>`}<button class="btn b2" type="button" onClick=${() => setEdit(f.content || '')}><${Icon} n="pencil" />Edit</button>` : html`<button class="btn b2" type="button" onClick=${() => setEdit(null)}>Cancel</button><button class="btn b1" type="button" onClick=${save}>Save File</button>`}</div><//>`;
}
function NoteForm({ pid, folder }) {
  const save = (e) => { e.preventDefault(); const f = field(e), id = 'f' + uid(), content = clip(f.content); put('files/' + id, { name: f.name.trim(), folder: f.folder, project: f.project || pid, t: 'file-text', by: 'user:' + (S.me || 'me'), sum: content.replace(/[#*_`|>-]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 220), content, ts: Date.now(), state: 'ready', v: 1 }).then(() => { log({ k: 'person', text: 'Added a note: ' + f.name.trim(), file: id, project: f.project || pid }); setU({ dialog: null, file: id }); }, () => {}); };
  return html`<${Dialog} title="New note" onClose=${close} width=${680}><form class="col" style="gap:16px" onSubmit=${save}><label class="lab">Name<input id="nf-name" name="name" class="fld" required maxlength="90" /></label><div class="rowx wrap">${U.pid === 'all' && html`<label class="lab" style="flex:1 1 200px">Project<select id="nf-project" name="project" class="fld">${S.projects.map((p) => html`<option value=${p.id}>${p.name}</option>`)}</select></label>`}<label class="lab" style="flex:1 1 200px">Vault<select id="nf-folder" name="folder" class="fld" value=${folder}>${FOLDERS.map(([n]) => html`<option value=${n} selected=${n === folder}>${n}</option>`)}</select></label></div><label class="lab">Text<textarea id="nf-content" name="content" class="fld" required rows="12" placeholder="Paste a brief, meeting notes or research. Markdown works."></textarea></label><div class="dfoot"><button class="btn b2" type="button" onClick=${close}>Cancel</button><button class="btn b1" type="submit">Save Note</button></div></form><//>`;
}
function ClaudeForm() {
  const s = settings(), [model, setModel] = useState(s.model), [busy, setBusy] = useState(false), [err, setErr] = useState('');
  const save = async (e) => {
    e.preventDefault(); if (busy) return; const f = field(e), key = f.key.trim(); setBusy(true); setErr('');
    const bad = await testKey(key, model); setBusy(false);
    if (bad) return setErr(WHY[bad] || WHY.upstream_error);
    try { saveSettings({ key, model, keep: !!f.keep }); } catch { return setErr('This browser does not allow the site to store the key.'); }
    connectClaude(); close(); say('Claude is connected. Agents can work now.');
  };
  const off = () => { saveSettings({ key: '', model, keep: true }); connectClaude(); close(); say('The key is removed from this browser.'); };
  return html`<${Dialog} title="Claude connection" onClose=${() => !busy && close()}><form class="col" style="gap:16px" onSubmit=${save}>
    <p class="dim">Agents work through your own Claude API key, and Anthropic bills that account for each run. <a href="https://platform.claude.com/settings/keys" target="_blank" rel="noopener noreferrer">Create a key in the Claude Console</a>.</p>
    <label class="lab">API key<input id="c-key" name="key" class="fld" type="password" required autocomplete="off" spellcheck="false" placeholder="sk-ant-…" value=${s.key} /></label>
    <label class="lab">Model<select id="c-model" class="fld" value=${model} onChange=${(e) => setModel(e.target.value)}>${MODELS.map(([id, n]) => html`<option value=${id} selected=${id === model}>${n}</option>`)}</select><span class="dim sm">${MODELS.find((m) => m[0] === model)[2]}</span></label>
    <label class="rowx"><input type="checkbox" name="keep" defaultChecked=${s.keep} />Remember the key in this browser</label>
    <p class="dim sm">The key stays in this browser and is sent only to Anthropic. Do not enter it on a shared computer, and set a monthly spend limit in the Console.</p>
    ${err && html`<p class="danger" role="alert">${err}</p>`}
    <div class="dfoot">${s.key && html`<button class="btn b3 danger" type="button" style="margin-right:auto" disabled=${busy} onClick=${off}>Remove key</button>`}<button class="btn b2" type="button" disabled=${busy} onClick=${close}>Cancel</button><button class="btn b1" type="submit" disabled=${busy}>${busy ? 'Checking the key' : 'Connect Claude'}</button></div></form><//>`;
}
const importBackup = () => {
  const i = document.createElement('input'); i.type = 'file'; i.accept = '.json,application/json';
  i.onchange = async () => { const f = i.files[0]; if (!f) return; try { const n = await loadBackup(JSON.parse(await f.text())); say(n + ' records imported'); } catch (e) { say(e && e.code === 'quota_exceeded' ? 'The browser storage is full.' : 'This file is not a studio backup. Nothing was changed.'); } };
  i.click();
};
function Search() {
  const [q, setQ] = useState(''), [i, setI] = useState(0), s = q.trim().toLowerCase(), hit = (x) => x.toLowerCase().includes(s), list = useRef();
  const res = [...S.projects.filter((p) => hit(p.name + p.space)).slice(0, 4).map((p) => ['folder', p.name, 'Project', () => go('Home', { pid: p.id })]), ...S.tasks.filter((t) => hit(t.title + ' ' + code(t))).slice(0, 6).map((t) => [look(t.s).icon, t.title, code(t), () => setU({ task: t.id })]), ...S.files.filter((f) => hit(f.name + (s.length > 2 ? ' ' + (f.content || '') : ''))).slice(0, 6).map((f) => [f.t, f.name, f.folder, () => setU({ dialog: { kind: 'view', id: f.id } })]), ...allAgents().filter((a) => hit(a.name)).slice(0, 4).map((a) => ['bot', a.name, 'Agent', () => openAgent(a.id)]), ...PANELS.filter((p) => hit(p[0])).slice(0, 5).map((p) => ['chart-column', p[0], 'Command Center', () => jump(p[1])])];
  const pick = (r) => { close(); r[3](); }, key = (e) => { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); const n = Math.max(0, Math.min(res.length - 1, i + (e.key === 'ArrowDown' ? 1 : -1))); setI(n); list.current.children[n]?.scrollIntoView({ block: 'nearest' }); } if (e.key === 'Enter' && res[i]) { e.preventDefault(); pick(res[i]); } };
  return html`<${Dialog} title="Search" onClose=${close}><input id="s-q" class="fld" type="search" autofocus aria-label="Search the studio" placeholder="Tasks, files, agents, panels" value=${q} onInput=${(e) => { setQ(e.target.value); setI(0); }} onKeyDown=${key} /><div ref=${list} class="pal" style="padding:0">${res.map((r, n) => html`<button class="btn row" type="button" aria-selected=${n === i ? 'true' : 'false'} onClick=${() => pick(r)}><${Icon} n=${r[0]} /><span class="grow dash-clip">${r[1]}</span><span class="dim sm">${r[2]}</span></button>`)}${!res.length && html`<p class="dim">Nothing found.</p>`}</div><//>`;
}
function GoalForm() {
  const [busy, setBusy] = useState(false), first = U.pid === 'all' ? (S.projects[0] || {}).id : U.pid;
  const save = async (e) => { e.preventDefault(); if (busy) return; const f = field(e); setBusy(true); const pid = f.project || first, g = await planGoal({ text: f.text.trim(), pid, every: !!f.every, start: !!f.start }); setBusy(false); if (g) { setU({ dialog: null }); go('Workflow', { pid: U.pid === 'all' ? 'all' : pid, goal: g }); } };
  return html`<${Dialog} title="New goal" onClose=${() => !busy && close()}><form class="col" style="gap:16px" onSubmit=${save}>${U.pid === 'all' && html`<label class="lab">Project<select id="g-project" name="project" class="fld">${S.projects.map((p) => html`<option value=${p.id}>${p.name}</option>`)}</select></label>`}
    <label class="lab">What result do you want?<textarea id="g-text" name="text" class="fld" required rows="5" maxlength="6000" placeholder="Prepare the launch of the customer portal: page copy, email, help articles and a release checklist."></textarea></label>
    <label class="rowx"><input type="checkbox" name="every" />Approve every step, not only the final results</label><label class="rowx"><input type="checkbox" name="start" />Start running right after planning</label>
    <p class="dim">The orchestrator splits the goal into 3 to 7 linked tasks. Each run is billed to your Claude API account.</p>
    <div class="dfoot"><button class="btn b2" type="button" disabled=${busy} onClick=${close}>Cancel</button><button class="btn b1" type="submit" disabled=${busy || !first}>${busy ? 'Planning' : 'Plan Goal'}</button></div></form><//>`;
}
const Ask = ({ d }) => html`<${Dialog} title=${d.title} onClose=${close} width=${440}><p style="line-height:22px">${d.text}</p><div class="dfoot"><button class="btn b2" type="button" onClick=${close}>Cancel</button><button class="btn b1" type="button" onClick=${() => { close(); d.act(); }}>${d.yes}</button></div><//>`;

const isDemo = () => ['projects', 'tasks', 'files', 'log', 'runs', 'metrics'].some((k) => S[k].some((x) => x.demo));
async function clearDemo() {
  go('Home', { pid: 'all' });
  const ids = S.projects.filter((p) => p.demo && !S.tasks.some((t) => t.project === p.id && !t.demo) && !S.files.some((f) => f.project === p.id && !f.demo)).map((p) => p.id);
  for (const k of ['log', 'runs', 'tasks', 'files', 'metrics', 'tools', 'goals']) for (const x of S[k].filter((y) => y.demo)) await drop(k + '/' + x.id);
  for (const id of ids) await drop('projects/' + id);
  say('Demo data removed. The studio is yours.');
}
function Menu() {
  const [open, set] = useState(false), ref = useRef(); const dark = theme() === 'dark';
  useEffect(() => { const f = (e) => { if (ref.current && !ref.current.contains(e.target)) set(false); }; addEventListener('pointerdown', f); return () => removeEventListener('pointerdown', f); }, []);
  const row = (icon, label, act, cls = '') => html`<button class=${'btn row ' + cls} type="button" onClick=${() => { set(false); act(); }}><${Icon} n=${icon} />${label}</button>`;
  return html`<div ref=${ref} style="position:relative" onKeyDown=${(e) => { if (e.key === 'Escape') set(false); }}><button class="btn b2" type="button" aria-label="Settings" aria-expanded=${open ? 'true' : 'false'} onClick=${() => set(!open)} style="width:36px;padding:0"><${Icon} n="settings" /></button>${open && html`<div class="menu">${row(dark ? 'sun' : 'moon', dark ? 'Light theme' : 'Dark theme', () => { const t = dark ? 'light' : 'dark'; try { localStorage.setItem('studio-theme', t); } catch {} setU({ theme: t }); })}${row('bot', 'Claude connection', () => setU({ dialog: { kind: 'claude' } }))}${S.phase === 'ready' && row('upload', 'Import a backup', importBackup)}${cap.downloads && row('download', 'Export a backup', () => saveAs('studio-backup.json', JSON.stringify(Object.fromEntries(['projects', 'tasks', 'files', 'log', 'agents', 'tools', 'runs', 'metrics', 'goals'].map((k) => [k, S[k]])), null, 1)))}${isDemo() && row('trash', 'Clear demo data', () => setU({ dialog: { kind: 'ask', title: 'Clear demo data?', text: 'The sample projects, files, runs and business numbers are deleted. Everything you created stays.', yes: 'Clear Demo Data', act: clearDemo } }), 'danger')}</div>`}</div>`;
}
const theme = () => { if (U.theme) return U.theme; const h = document.documentElement.dataset.theme; return h === 'dark' || h === 'light' ? h : matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'; };

function Side() {
  const spaces = [...new Set(S.projects.map((p) => p.space || 'Projects'))], cur = (tab) => U.page === 'space' && U.pid === 'all' && U.tab === tab;
  const nav = (label, icon, on, act) => html`<button class="btn nav" type="button" aria-label=${label} aria-current=${on ? 'page' : 'false'} onClick=${act}><${Icon} n=${icon} s=${18} /><span class="lbl">${label}</span></button>`;
  const recent = S.tasks.slice().sort((a, b) => Math.max(b.runAt || 0, b.doneAt || 0, b.ts) - Math.max(a.runAt || 0, a.doneAt || 0, a.ts)).slice(0, 3);
  return html`<aside class=${'dark ' + (U.rail ? 'rail' : 'side') + (U.nav ? ' open' : '')}><div class="rowx" style="gap:10px;min-height:40px;padding:0 4px"><svg class="lbl" width="36" height="36" viewBox="0 0 18.7783 18.7783" aria-hidden="true" style="flex:none"><use href="#brand"></use></svg><span class="lbl" style="flex:1;font-weight:600;line-height:17px;color:var(--foreground)">Harashyn<br /><span class="dim" style="font-weight:400;font-size:12px">& Partners</span></span><button class="btn row ib" type="button" aria-label="Toggle navigation" aria-expanded=${U.rail ? 'false' : 'true'} onClick=${() => (innerWidth <= 800 ? setU({ nav: !U.nav, rail: false }) : setU({ rail: !U.rail }))}><${Icon} n="panel-left" s=${18} /></button></div>
    <nav class="links" aria-label="Studio"><div>${nav('Home', 'house', cur('Home'), () => go('Home', { pid: 'all' }))}${nav('Command Center', 'chart-column', U.page === 'command', () => { setU({ page: 'command', task: '', nav: false }); syncHash(); scrollTo(0, 0); })}${nav('Tasks', 'list-todo', cur('Tasks'), () => go('Tasks', { pid: 'all' }))}${nav('Workflow', 'workflow', cur('Workflow'), () => go('Workflow', { pid: 'all' }))}${nav('Timeline', 'calendar', cur('Timeline'), () => go('Timeline', { pid: 'all' }))}${nav('Agents', 'bot', cur('Agents') || U.page === 'agent', () => go('Agents', { pid: 'all' }))}${nav('Vaults', 'folder', cur('Vault'), () => go('Vault', { pid: 'all', folder: 'All files' }))}${nav('Integrations', 'cable', cur('Tools'), () => go('Tools', { pid: 'all' }))}${nav('Search', 'search', false, () => setU({ dialog: { kind: 'search' }, nav: false }))}</div>
      <div><div class="lbl between dim sm med" style="padding:0 2px 6px 10px">Spaces<button class="btn row ib" style="width:28px;height:28px;min-height:28px" type="button" aria-label="New project" onClick=${() => setU({ dialog: { kind: 'project' } })}><${Icon} n="plus" /></button></div>${spaces.map((s) => { const ps = S.projects.filter((p) => (p.space || 'Projects') === s); return html`<div key=${s} class="stack2"><button class="btn nav" type="button" aria-label=${s} onClick=${() => go('Home', { pid: ps[0].id })}><span aria-hidden="true" style=${`flex:none;width:18px;height:18px;border-radius:5px;background:${ps[0].color}`}></span><span class="lbl med dash-clip">${s}</span></button><div class="lbl stack2" style="margin-left:18px;padding-left:9px;border-left:1px solid var(--border)">${ps.map((p) => html`<button key=${p.id} class="btn nav" type="button" aria-current=${U.page === 'space' && U.pid === p.id ? 'page' : 'false'} onClick=${() => go('Home', { pid: p.id })}><span class="dash-clip">${p.name}</span></button>`)}</div></div>`; })}</div>
      ${recent.length > 0 && html`<div class="lbl"><div class="dim sm med" style="padding:0 10px 6px">Recent tasks</div>${recent.map((t) => html`<button key=${t.id} class="btn nav" type="button" onClick=${() => setU({ task: t.id, nav: false })}><${Icon} n=${look(t.s).icon} /><span class="dash-clip">${t.title}</span></button>`)}</div>`}</nav></aside>`;
}

function App() {
  useStore();
  const d = U.dialog, off = cap.sampleKnown && !cap.sample, t = theme();
  useEffect(() => { document.documentElement.style.background = t === 'dark' ? '#11141A' : '#F2F4F8'; }, [t]);
  const actions = html`${isDemo() && html`<span class="pill">Demo data</span>`}<${Menu} />`;
  const body = S.phase === 'loading' ? html`<main class="pad" style="padding-block:48px"><h1>Opening the studio</h1><p class="dim" style="margin-top:8px">${S.slow ? 'The workspace is taking longer than usual. Check your connection. It opens as soon as the data arrives.' : 'Loading projects, tasks and files.'}</p></main>`
    : S.phase === 'error' ? html`<main class="pad" style="padding-block:48px"><h1>The workspace did not open</h1><p class="dim" style="margin-top:8px">The data could not be reached. Reload the page to try again.</p></main>`
    : U.page === 'command' ? html`<${Command} actions=${actions} />`
    : U.page === 'agent' ? html`<${AgentPage} actions=${actions} />`
    : !S.projects.length ? html`<main class="pad" style="padding-block:48px"><div class="between wrap"><h1>Start with a project</h1><div class="rowx">${actions}</div></div><p class="dim" style="margin:8px 0 20px;max-width:60ch">A project gives agents the context they need. Name it, describe the goal, then hand over the first task.</p><button class="btn b1" type="button" onClick=${() => setU({ dialog: { kind: 'project' } })}><${Icon} n="plus" />New Project</button> <button class="btn b2" type="button" onClick=${importBackup}><${Icon} n="upload" />Import a backup</button></main>`
    : html`<${Space} actions=${actions} />`;
  return html`<div class=${'app ' + t}><${Side} /><div class="main">${S.phase === 'local' && html`<p class="note" style="margin:12px 12px 0"><${Icon} n="alert" />This browser does not let the site store data. Changes made now are lost when the page closes.</p>`}${off && S.phase === 'ready' && html`<p class="note" style="margin:12px 12px 0"><${Icon} n="alert" /><span class="grow">Connect Claude so that agents can work.</span><button class="btn b1" type="button" onClick=${() => setU({ dialog: { kind: 'claude' } })}>Connect Claude</button></p>`}${body}</div>
    <${Drawer} />
    ${d && (d.kind === 'project' ? html`<${ProjectForm} key=${'p' + d.id} id=${d.id} />` : d.kind === 'agent' ? html`<${AgentForm} key=${'a' + d.id} id=${d.id} />` : d.kind === 'view' ? html`<${FileView} key=${d.id} id=${d.id} />` : d.kind === 'file' ? html`<${NoteForm} ...${d} />` : d.kind === 'claude' ? html`<${ClaudeForm} />` : d.kind === 'goal' ? html`<${GoalForm} />` : d.kind === 'search' ? html`<${Search} />` : d.kind === 'numbers' ? html`<${Numbers} close=${close} />` : html`<${Ask} key="ask" d=${d} />`)}
    <div class="toast" role="status">${U.toast && html`<div><span>${U.toast.text}</span>${U.toast.undo && html`<button class="btn" type="button" style="min-height:32px;padding:0 10px;border-radius:8px;text-decoration:underline;text-underline-offset:3px" onClick=${() => { const f = U.toast.undo; setU({ toast: null }); f(); }}>Undo</button>`}<button class="btn ib" style="width:32px;height:32px" type="button" aria-label="Dismiss" onClick=${() => setU({ toast: null })}><${Icon} n="x" /></button></div>`}</div></div>`;
}

const route = () => { const h = location.hash.slice(1); if (h === 'command') return setU({ page: 'command' }); if (/^agent-[a-z0-9]+$/i.test(h)) return setU({ page: 'agent', agent: h.slice(6) }); const m = h.match(/^(?:p-([a-z0-9]+)-)?([a-z]+)$/i), tab = m && TABS.find((x) => x.toLowerCase() === m[2].toLowerCase()); if (tab) setU({ page: 'space', pid: m[1] || 'all', tab }); };
function start() {
  try { U.theme = localStorage.getItem('studio-theme') || ''; } catch {}
  route(); addEventListener('hashchange', route);
  addEventListener('keydown', (e) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setU({ dialog: { kind: 'search' } }); } });
  new MutationObserver(emit).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', emit);
  setInterval(() => { if (Object.keys(S.live).length) emit(); }, 1000); setInterval(emit, 60000);
  document.querySelector('body > svg').insertAdjacentHTML('beforeend', SPRITE);
  document.getElementById('root').textContent = '';
  render(html`<${App} />`, document.getElementById('root'));
  connect();
}
start();
