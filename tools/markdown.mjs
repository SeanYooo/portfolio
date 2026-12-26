/*
 * markdown.mjs: turns a post's Markdown into HTML. Runs in Node, never in the
 * browser, so an article is finished HTML and needs no JavaScript to read.
 *
 * It covers what the posts use and nothing else (the list is in README.md).
 * Anything it doesn't understand stops the build with the line that caused it,
 * because a formula that quietly renders wrong is worse than one that doesn't
 * render. Raw HTML is shown as text, not run.
 */
export const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
export const slugify = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const die = (msg, at) => { throw new Error(at ? `${msg}\n    in: ${String(at).trim().slice(0, 90)}` : msg); };

/* ---------- math: a small part of TeX, as MathML ---------- */
const GREEK = { alpha: 'α', beta: 'β', gamma: 'γ', delta: 'δ', epsilon: 'ε', varepsilon: 'ε', zeta: 'ζ', eta: 'η', theta: 'θ', iota: 'ι', kappa: 'κ', lambda: 'λ', mu: 'μ', nu: 'ν', xi: 'ξ', pi: 'π', rho: 'ρ', sigma: 'σ', tau: 'τ', phi: 'φ', varphi: 'φ', chi: 'χ', psi: 'ψ', omega: 'ω', Gamma: 'Γ', Delta: 'Δ', Theta: 'Θ', Lambda: 'Λ', Pi: 'Π', Sigma: 'Σ', Phi: 'Φ', Psi: 'Ψ', Omega: 'Ω', infty: '∞', ell: 'ℓ', emptyset: '∅' };
const OPS = { le: '≤', leq: '≤', ge: '≥', geq: '≥', ne: '≠', neq: '≠', approx: '≈', equiv: '≡', sim: '∼', cdot: '·', times: '×', div: '÷', pm: '±', mp: '∓', to: '→', rightarrow: '→', leftarrow: '←', implies: '⟹', iff: '⟺', mapsto: '↦', in: '∈', notin: '∉', subset: '⊂', subseteq: '⊆', cup: '∪', cap: '∩', setminus: '∖', forall: '∀', exists: '∃', neg: '¬', land: '∧', lor: '∨', mid: '∣', cdots: '⋯', ldots: '…', dots: '…', circ: '∘', partial: '∂', nabla: '∇', langle: '⟨', rangle: '⟩', lfloor: '⌊', rfloor: '⌋', lceil: '⌈', rceil: '⌉', '{': '{', '}': '}', '|': '‖' };
const BIG = { sum: '∑', prod: '∏', int: '∫', bigcup: '⋃', bigcap: '⋂' };
const NAMES = new Set(['log', 'ln', 'exp', 'sin', 'cos', 'tan', 'max', 'min', 'sup', 'inf', 'lim', 'gcd', 'det', 'deg', 'dim', 'ker', 'Pr']);
const SPACE = { ',': '0.17em', ':': '0.22em', ';': '0.28em', ' ': '0.28em', '!': '-0.17em', quad: '1em', qquad: '2em' };
const BB = { N: 'ℕ', Z: 'ℤ', Q: 'ℚ', R: 'ℝ', C: 'ℂ', P: 'ℙ', F: '𝔽', E: '𝔼' };

export function math(tex, block = false) {
  const t = tex.match(/\\[a-zA-Z]+|\\.|\d+(?:\.\d+)?|\s+|[\s\S]/gu) || [];
  let i = 0;
  const skip = () => { while (t[i] && /^\s+$/.test(t[i])) i++; };
  const raw = () => {                              // the text of a {group}, unparsed: \text{...}
    skip(); if (t[i++] !== '{') die('Math: expected {', tex);
    let out = '', depth = 1;
    while (i < t.length) { const k = t[i++]; if (k === '{') depth++; if (k === '}' && !--depth) return out; out += k; }
    return die('Math: a { is never closed', tex);
  };
  const need = () => { skip(); if (i >= t.length || t[i] === '}') die('Math: something is missing at the end', tex); return atom(); };
  function row(end) {
    const out = [];
    for (;;) {
      skip();
      if (i >= t.length) { if (end) die(`Math: missing ${end}`, tex); break; }
      if (t[i] === end) { i++; break; }
      if (t[i] === '}') die('Math: a } with no {', tex);
      // "-1 + t": a sign with nothing to subtract from sits close to its number
      const sign = /^(-|\\pm|\\mp)$/.test(t[i]) && (!out.length || /^<mo/.test(out.at(-1)) && !/>[)\]|!′}⟩⌋⌉]<\/mo>$/.test(out.at(-1)));
      let base = atom(), sub, sup; if (sign) base = base.replace('<mo>', '<mo form="prefix">');
      for (skip(); t[i] === '_' || t[i] === '^'; skip()) { const k = t[i++]; if (k === '_') sub = need(); else sup = need(); }
      const big = /^<mo largeop/.test(base), tag = big && block ? ['munder', 'mover', 'munderover'] : ['msub', 'msup', 'msubsup'];
      if (sub && sup) base = `<${tag[2]}>${base}${sub}${sup}</${tag[2]}>`;
      else if (sub) base = `<${tag[0]}>${base}${sub}</${tag[0]}>`;
      else if (sup) base = `<${tag[1]}>${base}${sup}</${tag[1]}>`;
      out.push(base);
    }
    return out.join('');
  }
  const fence = () => { skip(); const k = t[i++] || die('Math: \\left or \\right needs a bracket', tex); return k === '.' ? '' : k[0] === '\\' ? OPS[k.slice(1)] || die(`Math: unknown bracket ${k}`, tex) : k; };
  function atom() {
    skip(); const k = t[i++];
    if (k === '{') return `<mrow>${row('}')}</mrow>`;
    if (/^\d/.test(k)) return `<mn>${k}</mn>`;
    if (/^\p{L}$/u.test(k)) return `<mi>${k}</mi>`;
    if (k === '^' || k === '_') die(`Math: ${k} with nothing before it`, tex);
    if (k === '-') return '<mo>−</mo>';
    if (k === "'") return '<mo>′</mo>';
    if (k[0] !== '\\') return /[()[\]|]/.test(k) ? `<mo stretchy="false">${k}</mo>` : `<mo>${esc(k)}</mo>`;
    const c = k.slice(1);
    if (c === 'frac') return `<mfrac>${need()}${need()}</mfrac>`;
    if (c === 'binom') return `<mrow><mo>(</mo><mfrac linethickness="0">${need()}${need()}</mfrac><mo>)</mo></mrow>`;
    if (c === 'sqrt') { skip(); if (t[i] === '[') { i++; const n = row(']'); return `<mroot>${need()}<mrow>${n}</mrow></mroot>`; } return `<msqrt>${need()}</msqrt>`; }
    if (c === 'text') return `<mtext>${esc(raw())}</mtext>`;
    if (c === 'operatorname') return `<mi mathvariant="normal">${esc(raw())}</mi>`;
    if (c === 'mathbb') { const x = raw(); return `<mi mathvariant="normal">${BB[x] || die(`Math: no \\mathbb{${x}}`, tex)}</mi>`; }
    if (c === 'overline') return `<mover>${need()}<mo>¯</mo></mover>`;
    if (c === 'left') {
      const a = fence(); let body = '';
      const from = i; let depth = 1, j = i;
      for (; j < t.length; j++) { if (t[j] === '\\left') depth++; if (t[j] === '\\right' && !--depth) break; }
      if (j >= t.length) die('Math: \\left without \\right', tex);
      body = row('\\right'); void from; const z = fence();
      return `<mrow>${a ? `<mo stretchy="true">${esc(a)}</mo>` : ''}${body}${z ? `<mo stretchy="true">${esc(z)}</mo>` : ''}</mrow>`;
    }
    if (c in SPACE) return `<mspace width="${SPACE[c]}"></mspace>`;
    if (BIG[c]) return `<mo largeop="true" movablelimits="false">${BIG[c]}</mo>`;
    if (GREEK[c]) return `<mi>${GREEK[c]}</mi>`;
    if (NAMES.has(c)) return `<mi mathvariant="normal">${c}</mi>`;
    if (OPS[c]) return `<mo>${OPS[c]}</mo>`;
    return die(`Math: ${k} isn't supported. Add it to the tables in tools/markdown.mjs`, tex);
  }
  return `<math${block ? ' display="block"' : ''}>${row()}</math>`;
}

/* ---------- code: comments, strings and keywords, nothing more ---------- */
const KEYS = {
  js: 'await async break case catch class const continue default else export extends finally for from function if import in instanceof let new null of return static super switch this throw true false try typeof undefined while yield',
  python: 'and as assert async await break class continue def del elif else except False finally for from if import in is lambda None not or pass raise return True try while with yield',
  lean: 'theorem lemma def example instance structure class inductive where by have show from fun let in match with do if then else import open namespace section end variable intro exact apply rw simp ring linarith nlinarith obtain refine calc sorry at using norm_num positivity',
  bash: 'if then else elif fi for in do done while case esac function export local return',
};
const NOTE = { js: '\\/\\/[^\\n]*|\\/\\*[\\s\\S]*?\\*\\/', python: '#[^\\n]*', lean: '--[^\\n]*|\\/-[\\s\\S]*?-\\/', bash: '(?<=^|\\s)#[^\\n]*' };
const ALIAS = { javascript: 'js', mjs: 'js', py: 'python', sh: 'bash', zsh: 'bash', lean4: 'lean' };
function code(src, lang) {
  const l = ALIAS[lang] || lang;
  if (!KEYS[l]) return esc(src);
  const words = new Set(KEYS[l].split(' '));
  const re = new RegExp(`(${NOTE[l]})|("(?:\\\\.|[^"\\\\\\n])*"${l === 'lean' ? '' : "|'(?:\\\\.|[^'\\\\\\n])*'"}${l === 'js' ? '|`(?:\\\\.|[^`\\\\])*`' : ''})|([A-Za-z_][\\w']*)`, 'gm');
  let out = '', at = 0;
  for (const m of src.matchAll(re)) {
    out += esc(src.slice(at, m.index)); at = m.index + m[0].length;
    out += m[1] ? `<i>${esc(m[0])}</i>` : m[2] ? `<u>${esc(m[0])}</u>` : words.has(m[0]) ? `<b>${m[0]}</b>` : esc(m[0]);
  }
  return out + esc(src.slice(at));
}

/* ---------- the document ----------
 * markdown(text, { image, link, embed }) gives { html, headings, words }.
 *   image(src)          checks a picture and gives { src, width, height }
 *   link(href)          checks a link and gives the address to use
 *   embed(name, arg)    gives the attributes for a ::: block, or null
 *   label(name, arg)    gives the name on that block's window
 * Three ::: blocks need no hook, because they only lay things out:
 *   ::: pair            two pictures side by side
 *   ::: wide            one picture or table, across the text and the margin
 *   ::: aside name.txt  a side story, in a window of its own */
export function markdown(text, hooks) {
  const notes = {}, used = [], headings = [], ids = new Set();
  text = text.replace(/\r\n?/g, '\n');
  // Pull out the footnotes first ("[^1]: text", continued by indented lines),
  // but not from inside a code block.
  let fenced = false; const keep = []; let open = null, gap = false;
  for (const l of text.split('\n')) {
    if (/^\s*```/.test(l)) fenced = !fenced;
    const m = !fenced && l.match(/^\[\^([\w-]+)\]:\s*(.*)/);
    if (m) { if (m[1] in notes) die(`Two notes are called [^${m[1]}]`); notes[open = m[1]] = m[2]; gap = false; continue; }
    if (open && /^\s{2,}\S/.test(l)) { if (gap) die('A note is one paragraph; this line starts a second one', l); notes[open] += ' ' + l.trim(); continue; }
    if (open && !l.trim()) { gap = true; keep.push(l); continue; }
    open = null; gap = false; keep.push(l);
  }

  function inline(s, pending) {
    const bank = [], stash = (html) => `\u0000${bank.push(html) - 1}\u0000`;
    s = s.replace(/(`+)([\s\S]*?[^`])\1(?!`)/g, (_, q, c) => stash(`<code>${esc(c.replace(/^ (.*) $/, '$1'))}</code>`))
      .replace(/\\\$/g, () => stash('$'))
      // Before the other escapes, because \{ and \| mean something in math.
      // "$5 and $6" isn't math: the dollars have to hug what's between them.
      .replace(/\$(?!\s)([^$\n]+?)(?<!\s)\$(?!\d)/g, (all, m) => (m.includes('\u0000') ? die('Math: no code or \\$ inside a formula', all) : stash(math(m))))
      .replace(/\\([\\`*_{}[\]()#+\-.!~<>|])/g, (_, c) => stash(esc(c)))
      .replace(/<(https?:\/\/[^\s>]+)>/g, (_, u) => stash(`<a href="${esc(hooks.link(u))}">${esc(u.replace(/^https?:\/\//, ''))}</a>`))
      .replace(/!\[[^\]]*\]\([^)]*\)/g, (m) => die('A picture has to be on a line of its own', m))
      .replace(/\[\^([\w-]+)\]/g, (_, id) => {
        if (!(id in notes)) die(`There's no note for [^${id}]`);
        if (!pending) die(`A note can't be placed here: [^${id}]`);
        if (used.includes(id)) die(`[^${id}] is used twice; give each its own note`);
        const n = used.push(id); pending.push([n, id]);
        return stash(`<a class="ref" id="ref-${n}" href="#note-${n}" aria-label="Note ${n}">${n}</a>`);
      });
    s = s.replace(/\[((?:[^[\]]|\[[^\]]*\])+)\]\(([^()\s]*(?:\([^()\s]*\)[^()\s]*)*)(?:\s+"([^"]*)")?\)/g, (_, label, href, tip) => stash(`<a href="${esc(hooks.link(href))}"${tip ? ` title="${esc(tip)}"` : ''}>`) + label + stash('</a>'));
    s = esc(s).replace(/\*\*\*(?=\S)([^*]*?\S)\*\*\*/g, '<strong><em>$1</em></strong>')
      .replace(/\*\*(?=\S)([\s\S]*?\S)\*\*/g, '<strong>$1</strong>')
      .replace(/(?<![\w*])\*(?=\S)([^*]*?\S)\*(?![\w*])/g, '<em>$1</em>')
      .replace(/(?<!\w)_(?=\S)([^_]*?\S)_(?!\w)/g, '<em>$1</em>')
      .replace(/~~(?=\S)([\s\S]*?\S)~~/g, '<del>$1</del>')
      .replace(/ {2,}\n/g, '<br>');
    while (/\u0000\d+\u0000/.test(s)) s = s.replace(/\u0000(\d+)\u0000/g, (_, k) => bank[k]);
    return s;
  }
  const aside = (list, short) => list.map(([n, id]) => `\n<div class="note${short ? ' note--up' : ''}" role="note" id="note-${n}" aria-label="Note ${n}"><a href="#ref-${n}" aria-label="Back to the text">${n}</a> ${inline(notes[id])}</div>`).join('');

  function blocks(lines) {
    const out = []; let i = 0;
    const starts = (l) => /^(#{1,6}\s|```|:::|>|\$\$|!\[)/.test(l) || /^\s*([-*+]|\d+[.)])\s+\S/.test(l) || /^(-{3,}|\*{3,})\s*$/.test(l);
    while (i < lines.length) {
      const l = lines[i]; let m;
      if (!l.trim()) { i++; continue; }
      if ((m = l.match(/^\s*(`{3,})\s*([\w+-]*)\s*$/))) {
        const body = []; i++;
        while (i < lines.length && lines[i].trim() !== m[1]) body.push(lines[i++]);
        if (i++ >= lines.length) die('A code block is never closed', l);
        out.push(`<pre class="code" tabindex="0"${m[2] ? ` data-lang="${esc(m[2])}"` : ''}><code>${code(body.join('\n'), m[2])}</code></pre>`); continue;
      }
      if ((m = l.match(/^:::\s*([\w-]+)(?:\s+(\S.*?))?\s*$/))) {
        const body = []; i++;
        while (i < lines.length && lines[i].trim() !== ':::') body.push(lines[i++]);
        if (i++ >= lines.length) die('A ::: block is never closed', l);
        m[2] ||= '';
        const inner = () => blocks(body), frame = (cls, attrs, name) => out.push(`<div class="win ${cls}"${attrs}><div class="win__bar"><p class="win__name">${esc(name)}</p></div><div class="win__in">${inner()}</div></div>`);
        if (/^(pair|wide|aside)$/.test(m[1])) {
          if (!body.some((x) => x.trim())) die(`Put something inside ::: ${m[1]}`, l);
          if (m[1] === 'aside') { frame('aside', ' role="note"', m[2] || 'aside.txt'); continue; }
          if (m[2]) die(`::: ${m[1]} takes no name`, l);
          const html = inner(), pics = (html.match(/<figure>/g) || []).length, only = html.replace(/<figure>[\s\S]*?<\/figure>|<div class="table"[\s\S]*?<\/table><\/div>/g, '').trim();
          if (m[1] === 'pair' ? pics !== 2 || only || /class="table"/.test(html) : only) die(m[1] === 'pair' ? '::: pair holds two pictures and nothing else' : '::: wide holds pictures or tables and nothing else', l);
          out.push(`<div class="${m[1]}">${html}</div>`); continue;
        }
        const attrs = hooks.embed(m[1], m[2]); if (!attrs) die(`There's no ::: block called "${m[1]} ${m[2]}"`, l);
        if (!body.some((x) => x.trim())) die('A ::: block needs something inside for readers without JavaScript', l);
        frame('win--run embed', ' ' + attrs, hooks.label?.(m[1], m[2]) || m[2]); continue;
      }
      if (/^:::/.test(l)) die('A ::: line with nothing to close', l);
      if ((m = l.match(/^\$\$(.*)$/))) {
        const body = []; let rest = m[1]; i++;
        while (!/\$\$\s*$/.test(rest)) { body.push(rest); if (i >= lines.length) die('A $$ block is never closed', l); rest = lines[i++]; }
        body.push(rest.replace(/\$\$\s*$/, ''));
        out.push(`<div class="math" tabindex="0" role="group" aria-label="Formula">${math(body.join(' ').trim(), true)}</div>`); continue;
      }
      if ((m = l.match(/^(#{1,6})\s+(.*?)(?:\s+#+)?\s*$/))) {
        if (m[1].length < 2 || m[1].length > 3) die('Headings are ## or ### (the title is the only #)', l);
        const html = inline(m[2]), plain = html.replace(/<[^>]+>/g, ''); let id = slugify(plain) || 'part';
        while (ids.has(id)) id += '-2'; ids.add(id);
        headings.push({ id, text: plain, level: m[1].length });
        out.push(`<h${m[1].length} id="${id}">${html}</h${m[1].length}>`); i++; continue;
      }
      if (/^(-{3,}|\*{3,})\s*$/.test(l)) { out.push('<hr>'); i++; continue; }
      if ((m = l.match(/^!\[([^\]]*)\]\((\S+?)(?:\s+"(.*)")?\)\s*$/))) {
        if (!m[1].trim()) die('Describe the picture between the square brackets', l);
        const p = hooks.image(m[2]);
        out.push(`<figure><img src="${esc(p.src)}" alt="${esc(m[1])}" width="${p.width}" height="${p.height}" loading="lazy">${m[3] ? `<figcaption>${inline(m[3])}</figcaption>` : ''}</figure>`); i++; continue;
      }
      if (/^>/.test(l)) {
        const body = []; while (i < lines.length && /^>/.test(lines[i])) body.push(lines[i++].replace(/^> ?/, ''));
        out.push(`<blockquote>${blocks(body)}</blockquote>`); continue;
      }
      if ((m = l.match(/^(\s*)([-*+]|\d+[.)])\s+\S/))) {
        const pad = m[1].length, ol = /\d/.test(m[2]), items = [];
        const item = new RegExp(`^\\s{${pad}}(${ol ? '\\d+[.)]' : '[-*+]'})(\\s+)(.*)$`);
        while (i < lines.length) {
          const k = lines[i].match(item);
          if (k) { items.push([k[3]]); i++; continue; }
          const deeper = lines[i].match(/^(\s*)\S/);
          if (deeper && deeper[1].length > pad) { items.at(-1).push(lines[i++].replace(new RegExp(`^\\s{1,${pad + m[2].length + 1}}`), '')); continue; }
          const next = lines.slice(i).find((x) => x.trim());
          if (!lines[i].trim() && next && (item.test(next) || next.match(/^\s*/)[0].length > pad)) { items.at(-1).push(''); i++; continue; }
          break;
        }
        const from = ol && parseInt(m[2], 10) !== 1 ? ` start="${parseInt(m[2], 10)}"` : '';
        out.push(`<${ol ? 'ol' : 'ul'}${from}>${items.map((x) => { const h = blocks(x); const one = h.match(/^<p>([\s\S]*?)<\/p>([\s\S]*)$/); return `<li>${one && !x.includes('') ? one[1] + one[2] : h}</li>`; }).join('')}</${ol ? 'ol' : 'ul'}>`); continue;
      }
      if (/\|/.test(l) && /^\s*\|?\s*:?-+:?\s*(\|\s*:?-+:?\s*)*\|?\s*$/.test(lines[i + 1] || '') && /-/.test(lines[i + 1])) {
        const cells = (r) => r.trim().replace(/^\||\|$/g, '').split(/(?<!\\)\|/).map((c) => c.trim());
        const head = cells(l), side = cells(lines[i + 1]).map((c) => (/^:-+:$/.test(c) ? 'center' : /-:$/.test(c) ? 'right' : '')); i += 2;
        const pend = [], cell = (tag, c, k) => `<${tag}${side[k] ? ` class="${side[k]}"` : ''}${tag === 'th' ? ' scope="col"' : ''}>${inline(c, pend)}</${tag}>`; const rows = [];
        while (i < lines.length && /\|/.test(lines[i])) { const r = cells(lines[i++]); if (r.length !== head.length) die(`A table row has ${r.length} cells, not ${head.length}`, lines[i - 1]); rows.push(r); }
        out.push(`<div class="table" tabindex="0" role="group" aria-label="Table"><table><thead><tr>${head.map((c, k) => cell('th', c, k)).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c, k) => cell('td', c, k)).join('')}</tr>`).join('')}</tbody></table></div>${aside(pend)}`); continue;
      }
      const body = [l]; i++;
      // a wrapped line that happens to start "2025. " is still this paragraph; only "1. " can start a list here
      while (i < lines.length && lines[i].trim() && (!starts(lines[i]) || /^\s*(?!1[.)])\d+[.)]\s/.test(lines[i]))) body.push(lines[i++]);
      const pend = []; const p = inline(body.join('\n'), pend); out.push(`<p>${p}</p>${aside(pend, p.replace(/<[^>]+>/g, '').length < 66)}`);   // a one-line paragraph: the note starts lower
    }
    return out.join('\n');
  }
  const html = blocks(keep);
  const idle = Object.keys(notes).filter((n) => !used.includes(n)); if (idle.length) die(`This note is never used: [^${idle[0]}]`);
  const words = html.replace(/<pre[\s\S]*?<\/pre>|<math[\s\S]*?<\/math>/g, ' ').replace(/<[^>]+>/g, ' ').split(/\s+/).filter(Boolean).length;
  return { html, headings, words };
}
