// Workflow map, project timeline and the integrations hub.
import { html, useState, useEffect, useRef } from './preact-htm.js';
import { S, U, setU, patch, drop, say, put, allAgents, agentOf, setAgent, project, scope, code, stateOf, depsOf, appsOf, who, day, pad, fmtK } from './store.js';
import { look, TOOLS } from './data.js';
import { Icon, Status, Avatar, ask } from './ui.js';
import { runFlow, stopFlow, blocker } from './engine.js';
import { go, openTask, openAgent, entry } from './space.js';
import { LEADS, LEAD_ICON, MARK } from './team.js';

const NO_MARK = ['mailchimp'];
export const Mark = ({ id, s = 22 }) => (NO_MARK.includes(id) ? html`<span aria-hidden="true" style=${`width:${s}px;height:${s}px;display:grid;place-items:center;font-weight:600;font-size:${s * 0.6}px`}>M</span>` : html`<svg width=${s} height=${s} viewBox="0 0 24 24" aria-hidden="true"><use href=${'#app-' + (MARK[id] || id)}></use></svg>`);
const Head = ({ icon, children }) => html`<h3 class="h3 rowx" style="gap:10px"><${Icon} n=${icon} s=${20} style="color:var(--primary)" />${children}</h3>`;
export { Head };
const mins = (ms) => (ms < 60000 ? Math.max(1, Math.round(ms / 1000)) + ' s' : ms < 36e5 ? Math.round(ms / 60000) + ' min' : (ms / 36e5).toFixed(1) + ' h');

// ---- workflow
const W = 248, H = 116, GX = 72, GY = 20;
function layout(list) {
  const inside = new Set(list.map((t) => t.id)), deps = (t) => depsOf(t).filter((x) => inside.has(x.id)), memo = {};
  const lvl = (t, path = []) => (memo[t.id] !== undefined ? memo[t.id] : path.includes(t.id) ? 0 : (memo[t.id] = Math.max(-1, ...deps(t).map((x) => lvl(x, [...path, t.id]))) + 1));
  const cols = [];
  list.slice().sort((a, b) => a.ts - b.ts).forEach((t) => { const l = lvl(t); (cols[l] = cols[l] || []).push(t); });
  const C = Array.from(cols, (c) => c || []), tall = Math.max(1, ...C.map((c) => c.length)), h = tall * (H + GY) - GY, at = {};
  C.forEach((c, x) => {
    if (x) c.sort((a, b) => { const m = (t) => { const d = deps(t); return d.length ? d.reduce((n, y) => n + (at[y.id] ? at[y.id].y : 0), 0) / d.length : 0; }; return m(a) - m(b); });
    const top = (h - (c.length * (H + GY) - GY)) / 2;
    c.forEach((t, y) => { at[t.id] = { x: x * (W + GX), y: top + y * (H + GY), t }; });
  });
  const edges = list.flatMap((t) => deps(t).map((d) => ({ a: at[d.id], b: at[t.id], done: d.s === 'completed', live: d.s === 'completed' && !!S.live[t.id] })));
  return { at, edges, w: Math.max(W, C.length * (W + GX) - GX), h };
}
function Node({ p }) {
  const t = p.t, a = agentOf(t.a), s = stateOf(t), L = S.live[t.id], n = t.steps.length || 1, done = s === 'completed' || s === 'approval' ? n : (L && L.done) || t.done || 0;
  return html`<button class="btn tile wnode" type="button" onClick=${() => openTask(t.id)} aria-current=${U.task === t.id ? 'true' : 'false'} data-live=${L ? '1' : undefined} style=${`left:${p.x}px;top:${p.y}px;width:${W}px;height:${H}px;--s:${look(s).color}`}>
    <span class="rowx" style="gap:10px;width:100%"><${Avatar} a=${a} s=${32} r=${8} /><span class="grow"><span class="med dash-clip" style="display:block">${a.name}</span><span class="dim sm mono" style="display:block">${code(t)}</span></span></span>
    <span class="wtitle">${t.title}</span>
    <span class="rowx sm" style="gap:8px;width:100%"><${Status} s=${s} /><span class="pbar grow" style="height:4px"><span style=${`width:${(done / n) * 100}%;background:var(--s)`}></span></span><span class="mono dim">${done}/${n}</span></span></button>`;
}
function RunBars({ runs }) {
  const last = runs.slice(0, 40), byAgent = [...new Set(last.map((r) => r.a))].slice(0, 7);
  if (!last.length) return html`<p class="dim">Runs appear here after the first task starts.</p>`;
  const lo = Math.min(...last.map((r) => r.ts - r.ms)), hi = Math.max(lo + 1000, ...last.map((r) => r.ts)), span = hi - lo, long = span > 36 * 36e5;
  const lab = (x) => (long ? day(x) : new Date(x).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }));
  return html`<div class="col" style="gap:8px"><div class="wrow dim sm"><span></span><span class="between"><span>${lab(lo)}</span><span>${lab(lo + span / 2)}</span><span>${lab(hi)}</span></span></div>
    ${byAgent.map((a) => html`<div class="wrow"><span class="dash-clip">${agentOf(a).short}</span><span class="wtrack">${last.filter((r) => r.a === a).map((r) => { const l = Math.min(98, ((r.ts - r.ms - lo) / span) * 100), w = Math.max(1.2, (r.ms / span) * 100), t = S.tasks.find((x) => x.id === r.task); return html`<i title=${`${t ? t.title : r.kind}: ${mins(r.ms)}, ${r.status === 'ok' ? 'finished' : r.status}`} style=${`left:${l}%;width:${Math.min(w, 100 - l)}%;background:var(--status-${r.status === 'ok' ? 'completed' : r.status === 'failed' ? 'failed' : 'idle'})`}></i>`; })}</span></div>`)}</div>`;
}
export function Workflow() {
  const pid = U.pid, goals = scope(S.goals, pid).slice().sort((a, b) => b.ts - a.ts), g = U.goal === 'none' ? null : goals.find((x) => x.id === U.goal) || goals[0], all = scope(S.tasks, pid), box = useRef();
  const linked = (() => { const ids = new Set(); all.forEach((t) => depsOf(t).forEach((d) => { ids.add(t.id); ids.add(d.id); })); return all.filter((t) => ids.has(t.id)); })();
  const list = g ? S.tasks.filter((t) => t.goal === g.id) : linked, loose = g ? [] : all.filter((t) => !linked.includes(t) && t.s !== 'completed');
  const m = layout(list), run = g && S.flows[g.id], can = g ? list.filter((t) => t.s === 'queued' && !blocker(t)).length : 0, wait = list.filter((t) => t.s === 'approval');
  const ids = new Set(list.map((t) => t.id)), runs = S.runs.filter((r) => ids.has(r.task)), work = runs.filter((r) => r.kind === 'work'), ok = work.filter((r) => r.status === 'ok'), done = list.filter((t) => t.s === 'completed').length, scores = list.filter((t) => t.review).map((t) => t.review.score), logs = S.log.filter((e) => ids.has(e.task)).slice(0, 7);
  const start = () => ask('Run this workflow?', `Ready tasks run on your Claude API account, two at a time. The next ones start when the results they need are approved. Keep this page open.`, 'Run Workflow', () => runFlow(g.id));
  const del = () => ask('Delete this goal?', `The goal and its ${list.length} tasks are deleted. Finished results stay in the vault.`, 'Delete Goal', async () => { stopFlow(g.id); for (const t of list) await drop('tasks/' + t.id); await drop('goals/' + g.id); setU({ goal: '' }); say('Goal deleted'); });
  const stat = (label, v) => html`<div class="wstat"><span class="dim">${label}</span><b>${v}</b></div>`;
  return html`<div class="rowx wrap" style="margin-bottom:16px"><h2 class="h2">Workflow</h2>
      <select id="w-goal" class="fld" aria-label="Goal" value=${g ? g.id : 'none'} onChange=${(e) => setU({ goal: e.target.value })} style="max-width:min(420px,100%);margin-right:auto">${goals.map((x) => html`<option value=${x.id}>${x.title}</option>`)}<option value="none">All linked tasks</option></select>
      ${g && html`<button class="btn b3 danger" type="button" disabled=${!!run} onClick=${del}>Delete goal</button>`}
      ${g && (run ? html`<button class="btn b2" type="button" onClick=${() => stopFlow(g.id)}><${Icon} n="stop" />Stop</button>` : html`<button class="btn b2" type="button" disabled=${!can} onClick=${start}><${Icon} n="play" />Run workflow</button>`)}
      <button class="btn b1" type="button" onClick=${() => setU({ dialog: { kind: 'goal' } })}><${Icon} n="plus" />New Goal</button></div>
    ${g && html`<p class="dim" style="margin:-4px 0 16px;max-width:90ch;white-space:pre-line">${g.text}</p>`}
    ${wait.length > 0 && html`<div class="note" style="margin-bottom:16px;align-items:center"><${Icon} n="shield-check" style="color:var(--status-approval)" /><span class="grow">${wait.length === 1 ? `“${wait[0].title}” is waiting for your approval.` : `${wait.length} results are waiting for your approval.`}</span><button class="btn b2" type="button" onClick=${() => openTask(wait[0].id)}>Review</button></div>`}
    <section class="panel" aria-label="Workflow map" style="padding:16px"><div class="between" style="margin-bottom:12px"><${Head} icon="workflow">Workflow map<//><span class="dim">${new Set(list.map((t) => t.a)).size} agents, ${list.length} tasks</span></div>
      ${list.length ? html`<div ref=${box} class="wmap" tabindex="0" aria-label="Map, scrolls sideways"><div style=${`position:relative;margin:0 auto;width:${m.w}px;height:${m.h}px`}>
        <svg aria-hidden="true" width=${m.w} height=${m.h} style="position:absolute;inset:0;overflow:visible"><defs><marker id="w-tip" orient="auto" markerUnits="userSpaceOnUse" viewBox="0 0 7 7" markerWidth="9" markerHeight="9" refX="6" refY="3.5"><path d="M0 0L7 3.5L0 7Z" fill="context-stroke"></path></marker></defs>${m.edges.map((e) => { const x1 = e.a.x + W, y1 = e.a.y + H / 2, x2 = e.b.x - 3, y2 = e.b.y + H / 2, c = Math.max(28, (x2 - x1) / 2); return html`<path class=${e.live ? 'wlive' : ''} d=${`M${x1} ${y1}C${x1 + c} ${y1} ${x2 - c} ${y2} ${x2} ${y2}`} fill="none" stroke=${e.done ? 'var(--primary)' : 'var(--input)'} stroke-width=${e.done ? 2 : 1.5} marker-end="url(#w-tip)"></path>`; })}</svg>
        ${Object.values(m.at).map((p) => html`<${Node} key=${p.t.id} p=${p} />`)}</div></div>`
      : html`<div class="empty">No linked tasks yet. Create a goal and the orchestrator splits it into a map, or open a queued task and choose what it waits for.</div>`}</section>
    <div class="wgrid"><section class="panel" aria-label="Runs" style="padding:16px"><${Head} icon="clock">Runs<//><div style="margin-top:12px"><${RunBars} runs=${runs.filter((r) => r.kind !== 'plan')} /></div></section>
      <section class="panel" aria-label="Output log" style="padding:16px"><${Head} icon="file-text">Output log<//><div style="margin-top:6px">${logs.map((e) => { const v = entry(e); return html`<button key=${e.id} class="btn row wlog" type="button" onClick=${v.open}><${Icon} n=${v.i} s=${16} style=${'color:' + v.c} /><span class="grow"><span class="med" style="display:block">${e.text}</span><span class="dim sm">${who(e)}</span></span><span class="mono dim">${new Date(e.ts).toDateString() === new Date().toDateString() ? new Date(e.ts).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) : day(e.ts)}</span></button>`; })}${!logs.length && html`<p class="dim" style="margin-top:6px">Nothing has run yet.</p>`}</div></section>
      <section class="panel" aria-label="Performance" style="padding:16px"><${Head} icon="chart-column">Performance<//><div class="wstats">${stat('Tasks finished', `${done} of ${list.length}`)}${stat('Average run', ok.length ? mins(ok.reduce((n, r) => n + r.ms, 0) / ok.length) : 'No runs')}${stat('Successful runs', work.length ? Math.round((ok.length / work.length) * 100) + '%' : 'No runs')}${stat('Quality score', scores.length ? Math.round(scores.reduce((n, x) => n + x, 0) / scores.length) : 'Not checked')}${stat('Tokens, estimated', fmtK(runs.reduce((n, r) => n + (r.tokIn || 0) + (r.tokOut || 0), 0) / 1000))}</div></section></div>
    ${loose.length > 0 && html`<section style="margin-top:28px"><h3 class="h3">Open tasks without links</h3><p class="dim" style="margin:2px 0 12px">Open a queued one to choose what it waits for.</p><div class="panel lines">${loose.map((t) => html`<button key=${t.id} class="btn row rowx" type="button" onClick=${() => openTask(t.id)} style="width:100%"><${Avatar} a=${agentOf(t.a)} s=${28} r=${7} /><span class="grow med">${t.title}</span><${Status} s=${stateOf(t)} /></button>`)}</div></section>`}`;
}

// ---- timeline
const DAY = 864e5, at0 = (iso) => new Date(iso + 'T00:00').getTime(), add = (iso, n) => { const d = new Date(iso + 'T00:00'); d.setDate(d.getDate() + n); return pad(d); }, gap = (a, b) => Math.round((at0(b) - at0(a)) / DAY);
const datesOf = (t) => {
  let e = t.s === 'completed' && t.doneAt ? pad(new Date(t.doneAt)) : t.due, s = t.start || pad(new Date(t.ts)); const open = !e;
  if (!e) e = add(s, 2); if (e < s) s = t.start ? e : add(e, -1);
  return { s, e, open };
};
export function Timeline() {
  const [zoom, setZoom] = useState(1), [d, setD] = useState(null), box = useRef(), drag = useRef(null), DW = [18, 36, 60][zoom], today = pad(new Date());
  const rows = scope(S.tasks, U.pid).map((t) => ({ t, ...datesOf(t) })).sort((a, b) => (a.s < b.s ? -1 : a.s > b.s ? 1 : a.t.ts - b.t.ts));
  const lo = add([today, ...rows.map((r) => r.s)].sort()[0], -3), hi = add([today, ...rows.map((r) => r.e)].sort().pop(), 21), n = gap(lo, hi) + 1, X = (iso) => gap(lo, iso) * DW;
  const show = () => { if (box.current) box.current.scrollLeft = Math.max(0, X(today) - box.current.clientWidth * 0.35); };
  useEffect(show, [zoom]);
  const moved = (r, mode, k) => { if (mode === 'move') return { s: add(r.s, k), e: add(r.e, k) }; const e = add(r.e, k); return { s: r.s, e: e < r.s ? r.s : e }; };
  const save = (r, mode, k) => { if (!k) return; const x = moved(r, mode, k), old = { start: r.t.start || '', due: r.t.due || '' }; patch('tasks/' + r.t.id, { start: x.s, due: x.e }).then(() => say(`${code(r.t)} is now due ${day(at0(x.e))}`, () => patch('tasks/' + r.t.id, old)), () => {}); };
  const down = (e, r, mode) => { if (e.button || r.t.s === 'completed') return; e.stopPropagation(); e.currentTarget.setPointerCapture(e.pointerId); drag.current = { x: e.clientX, r, mode, k: 0, far: false }; };
  const move = (e) => { const g = drag.current; if (!g) return; const dx = e.clientX - g.x; if (Math.abs(dx) > 4) g.far = true; g.k = Math.round(dx / DW); setD({ id: g.r.t.id, mode: g.mode, k: g.k }); };
  const up = (e) => { const g = drag.current; if (!g) return; e.stopPropagation(); drag.current = null; setD(null); g.moved = g.far; save(g.r, g.mode, g.k); if (g.far) { box.current.dataset.skip = '1'; setTimeout(() => { if (box.current) delete box.current.dataset.skip; }, 50); } };
  const months = []; for (let i = 0; i < n; i++) { const iso = add(lo, i); if (!i || iso.endsWith('-01')) months.push([i, new Date(at0(iso)).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })]); }
  const late = rows.filter((r) => r.t.due && r.t.due < today && r.t.s !== 'completed').length, undated = rows.filter((r) => r.open).length;
  return html`<div class="rowx wrap" style="margin-bottom:16px"><div style="margin-right:auto"><h2 class="h2">Timeline</h2><p class="dim">${rows.length} tasks${late ? `, ${late} overdue` : ''}${undated ? `, ${undated} without a due date` : ''}. Drag a bar to move it, drag its right end to change the due date.</p></div>
      <div class="seg" role="group" aria-label="Zoom">${['Month', 'Weeks', 'Days'].map((x, i) => html`<button class="btn" type="button" aria-pressed=${i === zoom ? 'true' : 'false'} onClick=${() => setZoom(i)}>${x}</button>`)}</div><button class="btn b2" type="button" onClick=${show}>Today</button></div>
    ${rows.length ? html`<div ref=${box} class="panel gantt" tabindex="0" aria-label="Timeline, scrolls sideways" style=${`--dw:${DW}px`}><div style=${`width:calc(var(--gl) + ${n * DW}px)`}>
      <div class="ghead"><span class="gname med">Task</span><div style=${`position:relative;width:${n * DW}px`}>${months.map(([i, l], j) => ((months[j + 1] || [n])[0] - i) * DW > 90 && html`<span class="gmonth" style=${`left:${i * DW}px;width:${((months[j + 1] || [n])[0] - i) * DW}px`}><span class="med">${l}</span></span>`)}${Array.from({ length: n }, (_, i) => { const x = new Date(at0(add(lo, i))), show1 = zoom > 0 || x.getDay() === 1; return show1 && html`<span class="gday" data-now=${add(lo, i) === today ? '1' : undefined} style=${`left:${i * DW}px;width:${zoom ? DW : DW * 2}px`}>${zoom === 2 ? x.toLocaleDateString('en-US', { weekday: 'short' }).slice(0, 2) + ' ' : ''}${x.getDate()}</span>`; })}</div></div>
      ${rows.map((r) => { const st = stateOf(r.t), l = look(st), x = d && d.id === r.t.id ? moved(r, d.mode, d.k) : r, over = r.t.due && r.t.due < today && r.t.s !== 'completed', w = (gap(x.s, x.e) + 1) * DW; return html`<div key=${r.t.id} class="grow1"><button class="btn gname rowx" type="button" onClick=${() => openTask(r.t.id)} style="gap:10px"><${Avatar} a=${agentOf(r.t.a)} s=${28} r=${7} /><span class="grow"><span class="med dash-clip" style="display:block">${r.t.title}</span><span class="dim sm">${code(r.t)}${over ? html`<span class="danger">, overdue</span>` : ''}</span></span></button>
        <div class="gcells" style=${`width:${n * DW}px;--off:${new Date(at0(lo)).getDay()}`}><button class="btn gbar" type="button" data-open=${r.open ? '1' : undefined} data-done=${r.t.s === 'completed' ? '1' : undefined} aria-label=${`${r.t.title}, ${l.label}, ${day(at0(x.s))} to ${r.open ? 'no due date' : day(at0(x.e))}. Arrow keys move it.`} title=${`${day(at0(x.s))} – ${r.open ? 'no due date' : day(at0(x.e))}, ${l.label}`} style=${`left:${X(x.s)}px;width:${w}px;--s:${over ? 'var(--status-failed)' : l.color}`}
          onPointerDown=${(e) => down(e, r, 'move')} onPointerMove=${move} onPointerUp=${up} onPointerCancel=${() => { drag.current = null; setD(null); }} onClick=${() => { if (!box.current.dataset.skip) openTask(r.t.id); }} onKeyDown=${(e) => { const k = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (k && r.t.s !== 'completed') { e.preventDefault(); save(r, e.shiftKey ? 'end' : 'move', k); } }}>
          <${Icon} n=${l.icon} s=${14} />${w > 110 && html`<span class="dash-clip">${l.label}</span>`}${r.t.s !== 'completed' && html`<span class="gend" onPointerDown=${(e) => down(e, r, 'end')} onPointerMove=${move} onPointerUp=${up}></span>`}</button></div></div>`; })}
      <div class="gnow" aria-hidden="true" style=${`left:calc(var(--gl) + ${X(today) + DW / 2}px)`}></div></div></div>` : html`<p class="empty">No tasks yet. Describe the first one on Home.</p>`}`;
}

// ---- integrations hub
export function Hub() {
  const all = allAgents(), a = all.find((x) => x.id === U.hub) || all[0], mine = appsOf(a), lead = LEADS.map(agentOf), at = LEADS.indexOf(a.id), x = at < 0 ? 50 : (at + 0.5) * 12.5;
  const flip = (o) => { const on = mine.includes(o.id), next = on ? mine.filter((i) => i !== o.id) : [...mine, o.id]; setAgent(a.id, { apps: next }); };
  return html`<div class="rowx wrap" style="margin-bottom:16px"><div style="margin-right:auto"><h2 class="h2">Integrations</h2><p class="dim" style="max-width:76ch">Choose an agent, then the apps it prepares work for. The agent writes in the app’s format and you paste the result.</p></div>
      <label class="rowx dim" style="gap:8px">Agent<select id="h-agent" class="fld" value=${a.id} onChange=${(e) => setU({ hub: e.target.value })}>${all.map((y) => html`<option value=${y.id}>${y.name}</option>`)}</select></label></div>
    <div class="hubtop" role="group" aria-label="Lead agents">${lead.map((y) => html`<button key=${y.id} class="btn tile" type="button" aria-pressed=${y.id === a.id ? 'true' : 'false'} onClick=${() => setU({ hub: y.id })}><span class="ibox" style=${`width:36px;height:36px;${y.id === a.id ? 'background:var(--primary);color:var(--primary-foreground)' : ''}`}><${Icon} n=${LEAD_ICON[y.id]} s=${18} /></span><span class="med dash-clip">${y.short}</span></button>`)}</div>
    <div class="hubbus" aria-hidden="true"><i style="left:6.25%;right:6.25%;top:50%;height:1px"></i>${lead.map((_, i) => html`<i style=${`left:${(i + 0.5) * 12.5}%;top:0;height:50%;width:1px`}></i>`)}${at >= 0 && html`<i class="on" style=${`left:${x}%;top:0;height:50%;width:3px;margin-left:-1px`}></i><i class="on" style=${`left:${Math.min(x, 50)}%;width:${Math.abs(x - 50)}%;top:calc(50% - 1px);height:3px`}></i>`}<i class="on" style="left:50%;top:50%;bottom:0;width:3px;margin-left:-1px"></i></div>
    <button class="btn hub" type="button" onClick=${() => openAgent(a.id)}><${Avatar} a=${a} s=${56} r=${12} /><span class="grow"><span style="display:block;font-size:20px;line-height:26px;font-weight:600">${a.name}</span><span>${mine.length === 1 ? '1 app' : mine.length + ' apps'}, open the profile</span></span><${Icon} n="arrow-right" s=${20} /></button>
    <div class="hubbus short" aria-hidden="true"><i class="on" style="left:50%;top:0;bottom:0;width:3px;margin-left:-1px"></i></div>
    <div class="panel" style="padding:16px"><div class="hubapps">${TOOLS.map((o) => html`<button key=${o.id} class="btn tile" type="button" aria-pressed=${mine.includes(o.id) ? 'true' : 'false'} title=${o.desc} onClick=${() => flip(o)}><${Mark} id=${o.id} /><span class="dash-clip grow">${o.name}</span>${o.live ? html`<span class="sm" style="color:var(--status-completed)">Live</span>` : ''}</button>`)}</div></div>`;
}
