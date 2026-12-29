// Shared building blocks.
import { html, useEffect, useRef, useState } from './preact-htm.js';
import { look } from './data.js';
import { setU } from './store.js';

export const Icon = ({ n, s = 16, c = '', label, style = '' }) => html`<svg class=${'ic ' + c} width=${s} height=${s} viewBox="0 0 24 24" role=${label ? 'img' : undefined} aria-label=${label} aria-hidden=${label ? undefined : 'true'} style=${style}><use href=${'#i-' + n}></use></svg>`;
export const Status = ({ s, text }) => { const l = look(s); return html`<span class="st" style=${'color:' + l.color}><${Icon} n=${l.icon} s=${14} c=${s === 'working' || s === 'planning' ? 'spin' : ''} />${text || l.label}</span>`; };
export const Avatar = ({ a, s = 40, r }) => (a.img ? html`<img class="av" src=${a.img} alt="" loading="lazy" style=${`width:${s}px;height:${s}px;object-position:${a.big ? '72% 0%' : '54% 0%'};${r ? `border-radius:${r}px` : ''}`} />` : html`<span class="av" aria-hidden="true" style=${`width:${s}px;height:${s}px;font-size:${s * 0.36}px;background:var(--accent)`}>${a.short.slice(0, 2).toUpperCase()}</span>`);
export const Seg = ({ names, cur, pick, label, full }) => html`<div class="seg" role="group" aria-label=${label} style=${full ? 'display:flex' : ''}>${names.map((n, i) => html`<button class="btn" type="button" aria-pressed=${cur === i || cur === n ? 'true' : 'false'} onClick=${() => pick(i, n)} style=${full ? 'flex:1;padding:0 4px;text-align:center' : ''}>${n}</button>`)}</div>`;

export function Dialog({ title, children, onClose, width }) {
  const ref = useRef();
  useEffect(() => { const d = ref.current; if (!d.open) d.showModal(); }, []);
  return html`<dialog ref=${ref} aria-label=${title} style=${width ? '--dw:' + width + 'px' : ''} onCancel=${(e) => { e.preventDefault(); onClose(); }} onMouseDown=${(e) => { if (e.target === ref.current) onClose(); }}><div class="dlg">
    <div class="between"><h2 class="h2">${title}</h2><button class="btn row ib" type="button" aria-label="Close" onClick=${onClose}><${Icon} n="x" /></button></div>${children}</div></dialog>`;
}
export const ask = (title, text, yes, act) => setU({ dialog: { kind: 'ask', title, text, yes, act } });

// ---- Markdown to elements (never to HTML strings)
function inline(s) {
  const out = []; let last = 0, m;
  const re = /`([^`]+)`|\*\*([^*]+)\*\*|\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)|(?<![\w*])\*([^*\n]+)\*(?![\w*])/g;
  while ((m = re.exec(s))) {
    if (m.index > last) out.push(s.slice(last, m.index));
    out.push(m[1] ? html`<code>${m[1]}</code>` : m[2] ? html`<strong>${inline(m[2])}</strong>` : m[3] ? html`<a href=${m[4]} target="_blank" rel="noopener noreferrer">${m[3]}</a>` : html`<em>${m[5]}</em>`);
    last = re.lastIndex;
  }
  if (last < s.length) out.push(s.slice(last));
  return out;
}
export function Md({ text }) {
  const L = (text || '').replace(/\r/g, '').split('\n'), out = [];
  let i = 0;
  const cells = (l) => l.trim().replace(/^\||\|$/g, '').split(/(?<!\\)\|/).map((c) => c.trim());
  const isList = (l) => /^\s*([-*+]|\d+[.)])\s+/.test(l);
  while (i < L.length) {
    const l = L[i]; let m;
    if (!l.trim()) { i++; continue; }
    if (/^\s*```/.test(l)) { const b = []; i++; while (i < L.length && !/^\s*```/.test(L[i])) b.push(L[i++]); i++; out.push(html`<pre><code>${b.join('\n')}</code></pre>`); continue; }
    if ((m = l.match(/^(#{1,6})\s+(.*)/))) { const H = m[1].length < 2 ? 'h3' : m[1].length < 3 ? 'h4' : 'h5'; out.push(html`<${H}>${inline(m[2])}<//>`); i++; continue; }
    if (/^\s*([-*_])\s*(\1\s*){2,}$/.test(l)) { out.push(html`<hr />`); i++; continue; }
    if (l.includes('|') && /^[\s|:-]+$/.test(L[i + 1] || '') && (L[i + 1] || '').includes('-')) {
      const h = cells(l), rows = []; i += 2; while (i < L.length && L[i].includes('|') && L[i].trim()) rows.push(cells(L[i++]));
      out.push(html`<div class="tw"><table><thead><tr>${h.map((c) => html`<th scope="col">${inline(c)}</th>`)}</tr></thead><tbody>${rows.map((r) => html`<tr>${r.map((c) => html`<td>${inline(c)}</td>`)}</tr>`)}</tbody></table></div>`); continue;
    }
    if (isList(l)) {
      const T = /^\s*\d/.test(l) ? 'ol' : 'ul', start = T === 'ol' ? parseInt(l) : undefined, items = [];
      while (i < L.length && (isList(L[i]) || (/^\s{2,}\S/.test(L[i]) && items.length))) { if (isList(L[i])) { const d = L[i].match(/^\s*/)[0].length; items.push([d, L[i].replace(/^\s*([-*+]|\d+[.)])\s+/, '').replace(/^\[( |x|X)\]\s+/, (_, x) => (x === ' ' ? '☐ ' : '☑ '))]); } else items[items.length - 1][1] += ' ' + L[i].trim(); i++; }
      out.push(html`<${T} start=${start}>${items.map(([d, x]) => html`<li style=${d > 1 ? 'margin-left:18px' : ''}>${inline(x)}</li>`)}<//>`); continue;
    }
    if (/^\s*>/.test(l)) { const b = []; while (i < L.length && /^\s*>/.test(L[i])) b.push(L[i++].replace(/^\s*>\s?/, '')); out.push(html`<blockquote>${inline(b.join(' '))}</blockquote>`); continue; }
    const p = []; do p.push(L[i++]); while (i < L.length && L[i].trim() && !/^(#{1,6}\s|\s*```|\s*>)/.test(L[i]) && !isList(L[i]) && !L[i].includes('|'));
    out.push(html`<p>${inline(p.join(' '))}</p>`);
  }
  return html`<div class="md">${out}</div>`;
}

export function CopyBtn({ text, label = 'Copy' }) {
  const [ok, set] = useState('');
  return html`<button class="btn b2" type="button" onClick=${() => navigator.clipboard.writeText(text).then(() => set('Copied'), () => set('Copy blocked')).then(() => setTimeout(() => set(''), 1800))}><${Icon} n=${ok === 'Copied' ? 'check' : 'copy'} />${ok || label}</button>`;
}
