{
const $ = s => document.querySelector(s), app = $('#app'), dlg = $('#dlg');
const { url, key } = window.STRUT || {}, DEMO = !url || !key;
const SHORTCUT = /^https:\/\/www\.icloud\.com\/shortcuts\/[a-z0-9]+$/i.test(window.STRUT?.shortcut || '') ? window.STRUT.shortcut : '';
const GOAL = 10000, FEE = 5, CARDS = 3, START = '2027-01-01', END = '2027-12-31', W0 = '2027-01-04', KINDS = ['Yoga', 'Pilates', 'Spin', 'Run', 'Gym', 'Swim', 'Dance', 'HIIT'];
const MONTHS = 'January February March April May June July August September October November December'.split(' ');
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const n = v => Number(v).toLocaleString('en-GB');
const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const at = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const add = (s, k) => { const d = at(s); d.setDate(d.getDate() + k); return iso(d); };
const gap = (a, b) => Math.round((at(b) - at(a)) / 864e5);
const nice = s => at(s).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
const today = () => DEMO ? '2027-03-18' : iso(new Date());
const store = { get: () => { try { return localStorage.getItem('strut-code') || ''; } catch { return mem; } }, set: v => { mem = v; try { v ? localStorage.setItem('strut-code', v) : localStorage.removeItem('strut-code'); } catch {} } };
let mem = '', S = null, tab = 'today', sel = null, month = null, busy = false;

/* Data: the live database, or a pretend one for the preview */
const call = async (fn, body) => {
  if (DEMO) return demo(fn, body);
  let r;
  try { r = await fetch(`${url}/rest/v1/rpc/${fn}`, { method: 'POST', headers: { apikey: key, 'Content-Type': 'application/json' }, body: JSON.stringify({ p_code: store.get(), ...body }) }); }
  catch { throw Error('No signal. Nothing was saved, so try again in a moment.'); }
  const j = await r.json().catch(() => null);
  if (!r.ok) throw Error(j?.message || 'Something went wrong. Try again.');
  return j;
};
const take = j => { S = { ...j, classes: j.classes || [], chat: !!j.posts, posts: j.posts || [], reacts: j.reacts || [], map: Object.fromEntries(j.days.map(d => [d.m + d.d, d])) }; sel ??= S.me; };
const act = async (fn, body, msg) => {
  if (busy) return; busy = true; let ok = false;
  try { take(await call(fn, body)); ok = true; if (fn === 'strut_post') { if (body.p_target) { replying = ''; drafts.rep = ''; } else drafts.msg = ''; } if (dlg.open) dlg.close(); render(); if (msg) toast(msg); }
  catch (e) { toast(e.message); }
  busy = false; return ok;
};
const refresh = async () => { if (!S || busy || dlg.open || document.activeElement?.matches('input,textarea')) return; try { take(await call('strut_state', {})); render(); } catch {} };

const D = { me: 'eryn', days: null };
function demo(fn, b) {
  if (!D.days) {
    D.days = []; let k = 7; const rnd = () => (k = k * 16807 % 2147483647) / 2147483647;
    const miss = { eryn: { '2027-01-16': 'paid', '2027-02-09': 'pass', '2027-03-17': null }, jasmine: { '2027-01-03': 'pass', '2027-02-20': 'pass', '2027-03-07': 'paid' }, becks: { '2027-01-22': 'pass' }, claire: { '2027-01-29': 'paid', '2027-02-14': 'paid', '2027-03-02': 'paid' } };
    for (const m in miss) for (let d = START; d < today(); d = add(d, 1)) { const x = d in miss[m]; D.days.push({ m, d, steps: x ? 4000 + Math.floor(rnd() * 5500) : 10010 + Math.floor(rnd() * 7000), source: 'health', ticked: false, settle: miss[m][d] ?? null }); }
    [['eryn', 7384], ['jasmine', 11206], ['claire', 5120], ['becks', 9240]].forEach(([m, steps]) => D.days.push({ m, d: today(), steps, source: 'health', ticked: false, settle: null, at: new Date(2027, 2, 18, 18, 5).toISOString() }));
  }
  if (!D.classes) {
    D.classes = []; const skip = { eryn: [6], jasmine: [], claire: [3, 8], becks: [1] }, k = ['Yoga', 'Spin', 'Run', 'Pilates', 'Gym'];
    Object.keys(skip).forEach((m, i) => { for (let w = 0; w < 10; w++) if (!skip[m].includes(w)) D.classes.push({ m, d: add(W0, w * 7 + (w * 2 + i) % 6), kind: k[(w + i) % 5] }); });
    D.classes.push({ m: 'jasmine', d: '2027-03-16', kind: 'Spin' });
  }
  if (!D.posts) {
    const T = (d, h, m) => new Date(2027, 2, d, h, m).toISOString();
    D.posts = [
      { id: 1, m: 'jasmine', t: null, body: 'Did laps of the kitchen at 11.40pm to hit it. The dog is concerned.', at: T(16, 23, 48) },
      { id: 2, m: 'claire', t: 'post:1', body: 'The dog did 9,000 of those', at: T(17, 7, 2) },
      { id: 3, m: 'claire', t: null, body: '@Eryn does walking to the fridge count if I do it with purpose?', at: T(18, 19, 15) },
      { id: 4, m: 'jasmine', t: 'post:3', body: 'Only if you take the scenic route', at: T(18, 19, 21) },
      { id: 5, m: 'jasmine', t: 'day:eryn:2027-03-17', body: 'We can all see you, you know', at: T(18, 9, 5) }];
    D.reacts = [['jasmine', 'post:3', '😂'], ['claire', 'post:1', '😂'], ['claire', 'day:eryn:2027-03-17', '🐌'], ['jasmine', 'day:eryn:2027-03-17', '🤥']].map(([m, t, e]) => ({ m, t, e, at: T(18, 19, 30) }));
  }
  if (fn === 'strut_post') D.posts.push({ id: D.posts.length + 100, m: D.me, t: b.p_target, body: b.p_body, at: now().toISOString() });
  if (fn === 'strut_unpost') { const k = 'post:' + b.p_id; D.posts = D.posts.filter(p => p.id !== b.p_id && p.t !== k); }
  if (fn === 'strut_react') { const h = D.reacts.findIndex(x => x.m === D.me && x.t === b.p_target && x.e === b.p_emoji); h < 0 ? D.reacts.push({ m: D.me, t: b.p_target, e: b.p_emoji, at: now().toISOString() }) : D.reacts.splice(h, 1); }
  if (fn === 'strut_class') { D.classes = D.classes.filter(c => !(c.m === D.me && c.d === b.p_day && c.kind === b.p_kind)); if (b.p_on) D.classes.push({ m: D.me, d: b.p_day, kind: b.p_kind }); b = {}; }
  let r = b.p_day && D.days.find(x => x.m === D.me && x.d === b.p_day);
  if (b.p_day && !r) D.days.push(r = { m: D.me, d: b.p_day, steps: null, source: 'hand', ticked: false, settle: null });
  if (fn === 'strut_log') { if (b.p_steps !== r.steps) r.source = 'hand'; r.steps = b.p_steps; r.ticked = b.p_ticked; if (r.ticked || r.steps >= GOAL) r.settle = null; }
  if (fn === 'strut_settle') { if (b.p_how === 'pass' && D.days.filter(x => x.m === D.me && x.settle === 'pass' && x !== r).length >= CARDS) throw Error('You’ve used all three of mum’s notes. It’s £5 in the pot.'); r.settle = b.p_how; if (b.p_how) r.ticked = false; }
  if (fn === 'strut_pot_link') D.link = b.p_link;
  return { me: D.me, potLink: D.link || null, members: [['eryn', 'Eryn'], ['jasmine', 'Jasmine'], ['claire', 'Claire'], ['becks', 'Becks']].map(([id, name]) => ({ id, name, synced: id === 'jasmine' ? new Date(2027, 2, 18, 18, 5).toISOString() : null })), days: structuredClone(D.days), classes: structuredClone(D.classes), posts: structuredClone(D.posts), reacts: structuredClone(D.reacts) };
}

/* Rules */
const now = () => DEMO ? new Date(2027, 2, 18, 20, 40) : new Date();
const rec = (m, d) => S.map[m + d];
const status = (m, d) => {
  const r = rec(m, d), t = today();
  if (r?.settle === 'paid') return 'paid';
  if (r && (r.ticked || r.steps >= GOAL)) return 'hit';
  if (r?.settle === 'pass') return 'pass';
  if (d === t) return 'today';
  return d > t || d < START ? 'future' : 'open';
};
const range = () => { const a = [], e = today() < END ? today() : END; for (let d = START; d <= e; d = add(d, 1)) a.push(d); return a; };
const sums = m => {
  const o = { hit: 0, paid: 0, pass: 0, open: 0, best: 0, streak: 0, owe: [] }; let run = 0;
  for (const d of range()) { const s = status(m, d); if (s in o) o[s]++; if (s === 'open') o.owe.unshift(d); if (s === 'hit') o.best = Math.max(o.best, ++run); else if (s !== 'today') run = 0; }
  o.streak = run; return o;
};
/* Weekly class: Monday to Sunday, 52 full weeks from Monday 4 January */
const monday = d => add(d, -((at(d).getDay() + 6) % 7));
const did = (m, w) => S.classes.filter(c => c.m === m && c.d >= w && c.d <= add(w, 6));
const WEEKS = Array.from({ length: 52 }, (_, i) => add(W0, i * 7));
const wstat = (m, w) => did(m, w).length ? 'got' : w === monday(today()) ? 'now' : w > today() ? 'future' : 'miss';
const short = s => at(s).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
const mineList = cs => cs.map(c => `<div class="did"><span><b>${esc(c.kind)}</b> ${short(c.d)}</span><button data-drop="${esc(c.kind)}" data-d="${c.d}" aria-label="Remove ${esc(c.kind)}, ${short(c.d)}">Remove</button></div>`).join('');
const name = m => esc(S.members.find(x => x.id === m)?.name);
const pic = m => `<img src="${esc(m)}.jpg?v=2" alt="">`;
const note = '<svg aria-hidden="true"><use href="#note"/></svg>', ico = k => `<svg aria-hidden="true"><use href="#i-${k}"/></svg>`, stage = (word, inner) => `<div class="stage"><span class="ghost" aria-hidden="true">${word}</span>${inner}</div>`, NOTE = 'My mum wrote me a note for today';

/* Views */
const pal = (m, line, cls, attr) => `<button class="pal ${cls}" ${attr}>${pic(m)}${name(m)}${line ? `<small>${line}</small>` : ''}</button>`;
const ring = m => {
  const p = status(m, today()) === 'hit' ? 1 : Math.min(1, (rec(m, today())?.steps || 0) / GOAL), c = 2 * Math.PI * 47;
  return `<span class="face"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="47"/>${p ? `<circle cx="50" cy="50" r="47" stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - p)}"/>` : ''}</svg>${pic(m)}</span>`;
};
const views = {
  today() {
    const t = today(), me = S.me, r = rec(me, t), st = status(me, t), pre = t < START, u = sums(me), s = r?.steps, my = S.members.find(x => x.id === me), linked = my.synced && now() - new Date(my.synced) < 3 * 864e5;
    const [a, b] = st === 'hit' ? ['Gorgeous work', '10,000 done'] : st === 'paid' ? ['Missed today', '£5 in the pot'] : st === 'pass' ? ['Feet up', 'Mum wrote a note'] : pre ? ['Practice day', 'We start on 1 January'] : s ? ['Keep going', `${n(GOAL - s)} steps to go`] : ['Ready to walk?', '10,000 steps to go'];
    const line = m => { const x = rec(m, t), y = status(m, t); return y === 'hit' ? `${x.steps >= GOAL ? n(x.steps) : 'Done'} ✓` : { paid: '£5 paid', pass: 'Mum’s note' }[y] || (x?.steps != null ? n(x.steps) : 'Not yet'); };
    return `<section><h1>${a}<span>${b}</span></h1>
      <div class="pals">${S.members.map(x => pal(x.id, line(x.id), status(x.id, t) === 'hit' ? 'got' : '', `data-go="year" data-m="${esc(x.id)}" aria-label="${name(x.id)}: ${line(x.id)}. Open calendar"`)).join('')}</div></section>
      <section><div class="feature">${stage('10K', ring(me))}<button class="round" data-day="${t}" aria-label="Change today">${ico('edit')}</button>
      <div class="num big">${s != null ? n(s) : st === 'hit' ? '10,000' : '0'}</div><p>${st === 'hit' ? r.source === 'health' && !r.ticked ? 'Straight from Apple Health' : s == null ? 'Marked done. Add your real steps' : 'Typed in by hand' : 'your steps today'}</p>
      ${linked ? '' : `<form class="mine" data-steps="${t}"><label for="mysteps">${s != null ? 'Walked more? Update your steps' : 'How many steps did you do today?'}</label><input id="mysteps" inputmode="numeric" maxlength="7" autocomplete="off" placeholder="10,000" value="${s ?? ''}"><button class="main go">${s != null ? 'Update my steps' : 'Save my steps'}</button></form>`}
      ${!my.synced ? '<button class="soft" data-health>Connect Apple Health instead</button>' : DEMO ? `<button class="${linked ? 'main go' : 'soft'}" data-demo-sync>Sync Apple Health</button>` : `<a class="btn ${linked ? 'main go' : ''}" href="shortcuts://run-shortcut?name=10K%20Sync">Sync Apple Health</a>`}</div></section>
      ${u.owe.length ? `<section id="owe"><h2>${u.owe.length === 1 ? 'One day' : u.owe.length + ' days'} to sort</h2>${u.owe.slice(0, 4).map(d => sortCard(d, u)).join('')}${u.owe.length > 4 ? '<p>Sort these and the older ones will appear.</p>' : ''}</section>` : ''}
      ${classCard(t)}${banterCard()}
      <section><h2>${pre ? 'Ready to walk?' : u.streak > 1 ? `${u.streak} days in a row` : 'This year so far'}</h2>
      ${pre ? `<p>10,000 steps, every day of 2027. Miss one and it’s £${FEE} in the pot, or use one of your ${CARDS} “${NOTE}” cards.</p>` : `<div class="stats"><div><b>${u.hit}</b><span>days done</span></div><div><b>${u.streak}</b><span>day streak</span></div><div><b>£${u.paid * FEE}</b><span>you’ve paid</span></div><div><b>${CARDS - u.pass}</b><span>mum’s notes left</span></div></div>`}</section>`;
  },
  year() {
    const t = today(); month ??= t < START ? 0 : t > END ? 11 : at(t).getMonth();
    const u = sums(sel), first = `2027-${String(month + 1).padStart(2, '0')}-01`, len = new Date(2027, month + 1, 0).getDate(), pad = (at(first).getDay() + 6) % 7;
    const mark = { hit: '✓', paid: '£5', pass: note, open: '?' };
    return `<section><div class="pals">${S.members.map(x => pal(x.id, '', '', `data-sel="${esc(x.id)}" aria-pressed="${x.id === sel}"`)).join('')}</div>
      <div class="month"><button class="round" data-mon="-1" aria-label="Previous month" ${month ? '' : 'disabled'}>‹</button><h2>${MONTHS[month]}</h2><button class="round" data-mon="1" aria-label="Next month" ${month < 11 ? '' : 'disabled'}>›</button></div>
      <div class="cal">${'MTWTFSS'.split('').map(x => `<i>${x}</i>`).join('')}${'<span></span>'.repeat(pad)}${Array.from({ length: len }, (_, i) => { const d = add(first, i), s = status(sel, d); return `<button class="${s} ${d === t ? 'today' : ''}" data-day="${d}" aria-label="${nice(d)}: ${{ hit: 'done', paid: '£5 paid', pass: NOTE, open: 'to sort', today: 'today', future: 'to come' }[s]}">${i + 1}<small>${mark[s] || ''}</small>${S.classes.some(c => c.m === sel && c.d === d) ? '<em></em>' : ''}</button>`; }).join('')}</div>
      <div class="key"><span class="hit">Done</span><span class="paid">£5 paid</span><span class="pass">Mum’s note</span><span class="open">To sort</span><span class="cls">Class</span></div></section>
      <section><div class="stats three"><div><b class="num">${u.hit}</b><span>days done</span></div><div><b class="num">${u.streak}</b><span>current streak</span></div><div><b class="num">${u.best}</b><span>best streak</span></div></div></section>
      <section><h2>${name(sel)}’s weekly classes</h2><p><b>${WEEKS.filter(w => wstat(sel, w) === 'got').length} of 52 weeks</b> done</p>
      <div class="weeks" role="list">${WEEKS.map((w, i) => { const s = wstat(sel, w), c = did(sel, w); return `<span role="listitem" class="${s}" aria-label="Week of ${short(w)}: ${c.length ? c.map(x => esc(x.kind)).join(', ') : { now: 'not yet', future: 'to come', miss: 'no class' }[s]}"><b>${i + 1}</b></span>`; }).join('')}</div>
      <div class="key"><span class="cdone">Class done</span><span class="open">No class</span><span class="nowk">This week</span></div></section>
      <section><h2>${name(sel)}’s steps in 2027</h2><div class="strip" role="img" aria-label="Every day of the year, coloured as above">${MONTHS.map((x, i) => `<div><b>${x.slice(0, 3)}</b>${Array.from({ length: 31 }, (_, j) => { const l = new Date(2027, i + 1, 0).getDate(); return j < l ? `<u class="${status(sel, `2027-${String(i + 1).padStart(2, '0')}-${String(j + 1).padStart(2, '0')}`)}"></u>` : '<u class="none"></u>'; }).join('')}</div>`).join('')}</div></section>`;
  },
  pot() {
    const all = S.members.map(x => ({ ...x, u: sums(x.id) })), tot = all.reduce((a, x) => a + x.u.paid, 0) * FEE, open = all.reduce((a, x) => a + x.u.open, 0);
    const log = S.days.filter(d => d.settle && status(d.m, d.d) === d.settle).sort((a, b) => a.d < b.d ? 1 : -1);
    const link = /^https:\/\/([a-z0-9-]+\.)*revolut\.(com|me)(\/|$)/i.test(S.potLink || '') ? S.potLink : '';
    return `<section><h1>In the Revolut pot<span>${open ? `${open} missed ${open === 1 ? 'day' : 'days'} to sort` : 'All square'}</span></h1><div class="feature">${stage('', `<div class="num pot">£${tot}</div>`)}
      ${link ? `<a class="btn main" href="${esc(link)}" target="_blank" rel="noopener">Open Revolut</a>` : ''}<button class="soft" data-link>${link ? 'Change link' : 'Add your Revolut link'}</button></div></section>
      <section><h2>Who’s paid what</h2>${all.map(x => `<div class="person"><div>${pic(x.id)}<span><strong>${name(x.id)}: £${x.u.paid * FEE}</strong><span>${CARDS - x.u.pass} of ${CARDS} mum’s notes left</span></span></div><div class="cards">${Array.from({ length: CARDS }, (_, i) => `<div class="card ${i < CARDS - x.u.pass ? '' : 'used'}">${NOTE}${i < CARDS - x.u.pass ? '' : '<b>Used</b>'}</div>`).join('')}</div></div>`).join('')}</section>
      <section><h2>History</h2>${log.length ? `<ul class="log">${log.map(d => `<li><b>${name(d.m)}</b> ${d.settle === 'paid' ? `added £${FEE}` : 'used “' + NOTE + '”'}<br>${nice(d.d)}</li>`).join('')}</ul>` : '<p>No misses yet. Keep walking.</p>'}</section>`;
  },
  you() {
    const me = S.members.find(x => x.id === S.me), c = (l, v) => `<div class="copy"><span>${l}<code>${esc(v)}</code></span><button data-copy="${esc(v)}">Copy</button></div>`;
    const auto = '<li><b>Make it automatic.</b> In Shortcuts tap <b>Automation</b>, then <b>+</b>, then <b>App</b>. Choose <b>WhatsApp</b>, <b>Is Opened</b> and <b>Run Immediately</b>, tap <b>Next</b>, then <b>10K Sync</b>. Now your steps update whenever you open WhatsApp.</li>';
    return `<section>${pic(S.me).replace('<img', '<img class="me"')}<h1>${name(S.me)}</h1>
      ${DEMO ? `<p>In the preview, you can see it as any of you:</p><div class="row">${S.members.map(x => `<button data-as="${esc(x.id)}" class="${x.id === S.me ? 'main' : ''}">${name(x.id)}</button>`).join('')}</div>` : `<p>${me.synced ? `Apple Health last synced ${esc(new Date(me.synced).toLocaleString('en-GB', { weekday: 'short', hour: '2-digit', minute: '2-digit' }))}` : 'Apple Health isn’t connected yet.'}</p>`}</section>
      <section id="health"><h2>Connect Apple Health</h2>${SHORTCUT ? `<p>Two quick bits, about two minutes.</p>
      <ol class="steps">
      <li><b>Get the shortcut.</b> Copy your code, tap the button, then <b>Add Shortcut</b>. Open it and paste your code over <b>PASTE YOUR CODE HERE</b>.${c('Your code', DEMO ? 'Your private code' : store.get())}<a class="btn main wide" style="margin-top:8px" href="${esc(SHORTCUT)}" target="_blank" rel="noopener">Add the shortcut</a></li>
      <li><b>Try it.</b> Come back here, tap this and say <b>Allow</b> to everything it asks.<a class="btn wide" style="margin-top:8px" href="shortcuts://run-shortcut?name=10K%20Sync">Sync my steps now</a></li>
      ${auto}</ol>` : `<p>One of you builds this once and shares it, so the others can add it in one tap.</p>
      <ol class="steps">
      <li>In the <b>Shortcuts</b> app tap <b>+</b>. Tap the name at the top, choose <b>Rename</b> and paste:${c('Name', '10K Sync')}</li>
      <li>Search for and add <b>Find Health Samples</b>. Set <b>Type</b> to <b>Steps</b>, <b>Start Date</b> to <b>is today</b> and <b>Group By</b> to <b>Day</b>.</li>
      <li>Search for and add <b>Calculate Statistics</b>. Change <b>Average</b> to <b>Sum</b>.</li>
      <li>Search for and add <b>Get Contents of URL</b>. Paste this over the URL:${c('Link', DEMO ? 'Appears here in the real app' : `${url}/rest/v1/rpc/strut_sync?apikey=${key}`)}</li>
      <li>Tap the small arrow on that same box. Set <b>Method</b> to <b>POST</b> and <b>Request Body</b> to <b>JSON</b>. Tap <b>Add new field</b>, then <b>Text</b>, twice:${c('Field 1: Key', 'p_code')}${c('Field 1: Text', DEMO ? 'Your private code' : store.get())}${c('Field 2: Key', 'p_steps')}For field 2’s Text, tap the box and pick <b>Statistics</b> above the keyboard.</li>
      <li>Press <b>play</b> and tap <b>Allow</b> for everything. Your steps should appear on the Today tab.</li>
      ${auto}</ol>`}
      <p>Check the number matches your Health app. Your phone has to be unlocked to sync, so if a late walk is missed, tap the pencil on the Today tab and type your steps in.</p></section>
      <section><h2>Put it on your Home Screen</h2><p>In Safari tap <b>Share</b>, then <b>Add to Home Screen</b>. Open it from there and enter your code once.</p></section>
      <section><h2>The rules</h2><p>10,000 steps, every day, 1 January to 31 December 2027. Miss a day and add £${FEE} to the pot, or use one of your ${CARDS} “${NOTE}” cards. When they’re gone, they’re gone.</p><p>Plus one exercise class a week, any kind, Monday to Sunday.</p>
      ${DEMO ? '' : '<button class="plain" data-out>Sign out on this phone</button>'}</section>`;
  }
};
const sortCard = (d, u) => { const r = rec(S.me, d); return `<div class="sort"><h3>${nice(d)}</h3><p>${r?.steps != null ? n(r.steps) + ' steps' : 'No steps recorded'}</p><div class="row"><button data-day="${d}">Enter my steps</button><button class="main" data-settle="paid" data-d="${d}">I’ve added £${FEE}</button>${u.pass < CARDS ? `<button data-settle="pass" data-d="${d}">${NOTE} (${CARDS - u.pass} left)</button>` : ''}</div></div>`; };

/* Banter: messages, plus call-outs written from the step and class records */
const EMOJI = ['😂', '👏', '💅', '🐌', '🤥', '🔥'];
const LINES = ['AYF', 'I’m telling chat', 'Proud of you. Disgusting.', 'That’s a fiver', 'Your mum denies writing that note', 'Who’s coming for a walk?', 'Carry me'];
const SAY = {
  open: ['missed 10,000 and is saying nothing.', 'missed 10,000. Awkward silence.', 'did not walk. We noticed.'],
  paid: ['put £5 in the pot. The sofa was worth it.', 'paid the £5 lazy tax.', 'is £5 lighter and no fitter.'],
  pass: ['handed in a note from mum. Handwriting looks familiar.', 'has a note from mum. We have questions.', 'got a note from mum. At this age.'],
  hit: ['is done for today. Smug.', 'has hit 10,000. Someone get the medal.', 'did the 10,000. No fiver from this one.'],
  class: ['turned up for', 'survived', 'voluntarily went to']
};
const joke = (k, id) => SAY[k][[...id].reduce((a, c) => a * 31 + c.charCodeAt(0) >>> 0, 7) % SAY[k].length];
const feed = () => {
  const t = today(), from = add(t, -21), out = S.posts.filter(p => !p.t).map(p => ({ id: 'post:' + p.id, pid: p.id, m: p.m, at: new Date(p.at), body: p.body }));
  const top = d => { const [y, m, k] = d.split('-').map(Number); return new Date(y, m - 1, k, 21); };
  for (const { id: m } of S.members) {
    let run = 0;
    for (const d of today() < START ? [t] : range()) {
      const s = status(m, d), id = `day:${m}:${d}`, x = rec(m, d); run = s === 'hit' ? run + 1 : 0;
      if (d < from) continue;
      if (s === 'open') out.push({ id, m, d, at: at(add(d, 1)), auto: joke(s, id) });
      else if (s === 'paid' || s === 'pass' || (s === 'hit' && d === t)) out.push({ id, m, d, at: x?.at ? new Date(x.at) : new Date(Math.min(top(d), now())), auto: joke(s, id) });
      if ([7, 14, 21, 30, 50, 75, 100, 150, 200, 250, 300, 365].includes(run)) out.push({ id: `streak:${m}:${d}`, m, d, at: new Date(Math.min(top(d), now())), auto: `has done ${run} days in a row. Insufferable.` });
    }
  }
  for (const c of S.classes) if (c.d >= from) { const id = `class:${c.m}:${c.d}:${c.kind}`; out.push({ id, m: c.m, d: c.d, at: c.at ? new Date(c.at) : new Date(Math.min(top(c.d), now())), auto: `${joke('class', id)} ${c.kind}.` }); }
  return out.sort((a, b) => b.at - a.at).slice(0, 50);
};
/* Tags: @Name anywhere in a message, any capitals */
const tagRe = m => new RegExp(`@${S.members.find(x => x.id === m).name}(?![a-z])`, 'i');
const tagsMe = p => p.m !== S.me && !!p.body && tagRe(S.me).test(p.body);
const words = b => S.members.reduce((s, x) => s.replace(new RegExp(tagRe(x.id), 'gi'), k => `<b class="at">${k}</b>`), esc(b));
const tagRow = f => `<div class="tags" role="group" aria-label="Tag someone">${S.members.filter(x => x.id !== S.me).map(x => `<button type="button" data-tag="${esc(x.name)}" data-f="${f}">@${esc(x.name)}</button>`).join('')}</div>`;
const ago = d => { const m = Math.max(0, Math.round((now() - d) / 6e4)), k = gap(iso(d), iso(now())); return m < 1 ? 'just now' : m < 60 ? `${m} min ago` : k === 0 ? `${Math.round(m / 60)} hr ago` : k === 1 ? 'yesterday' : d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }); };
let replying = '', seen = 0; const drafts = {};
try { seen = +localStorage.getItem('banter-seen') || 0; } catch {}
const unread = () => [...S.posts, ...S.reacts].filter(p => p.m !== S.me && +new Date(p.at) > seen).length;
const item = f => {
  const rs = S.reacts.filter(x => x.t === f.id), cs = S.posts.filter(p => p.t === f.id), who = m => m === S.me ? 'You' : name(m);
  return `<article class="msg ${f.auto ? 'auto' : ''}"><div class="from">${pic(f.m)}<div><p>${f.auto ? `<b>${name(f.m)}</b> ${esc(f.auto)}` : `<b>${name(f.m)}</b>${tagsMe(f) ? ' <span class="you">tagged you</span>' : ''}<br>${words(f.body)}`}</p><small>${f.d && f.d !== today() ? `For ${short(f.d)}` : ago(f.at)}</small></div>${f.pid && f.m === S.me ? `<button class="x" data-unpost="${f.pid}">Delete</button>` : ''}</div>
    <div class="reacts">${EMOJI.map(e => { const w = rs.filter(x => x.e === e); return `<button data-react="${e}" data-t="${esc(f.id)}" aria-pressed="${w.some(x => x.m === S.me)}" aria-label="${e} ${w.length ? w.map(x => who(x.m)).join(', ') : 'nobody yet'}">${e}${w.length ? `<b>${w.length}</b>` : ''}</button>`; }).join('')}</div>
    ${rs.length ? `<p class="whor">${EMOJI.filter(e => rs.some(x => x.e === e)).map(e => `${e} ${rs.filter(x => x.e === e).map(x => who(x.m)).join(', ')}`).join('  ')}</p>` : ''}
    ${cs.map(c => `<div class="from reply">${pic(c.m)}<div><p><b>${name(c.m)}</b>${tagsMe(c) ? ' <span class="you">tagged you</span>' : ''} ${words(c.body)}</p><small>${ago(new Date(c.at))}</small></div>${c.m === S.me ? `<button class="x" data-unpost="${c.id}">Delete</button>` : ''}</div>`).join('')}
    ${replying === f.id ? `<form class="say" data-say="${esc(f.id)}"><label for="rep">Your reply</label><input id="rep" maxlength="280" autocomplete="off" value="${esc(drafts.rep)}">${tagRow('rep')}<button class="main">Reply</button></form>` : `<button class="plain" data-reply="${esc(f.id)}">Reply</button>`}</article>`;
};
views.banter = () => {
  const f = feed();
  return `<section><h1>Banter<span>Say it to their face</span></h1><form class="tile say" data-say=""><label for="msg">Got something to say?</label><textarea id="msg" maxlength="280" rows="2" placeholder="Be nice. Or don’t.">${esc(drafts.msg)}</textarea>${tagRow('msg')}
    <div class="lines">${LINES.map(l => `<button type="button" data-line="${esc(l)}">${esc(l)}</button>`).join('')}</div><button class="main wide">Post it</button></form></section>
    <section>${f.length ? f.map(item).join('') : '<h2>Suspiciously quiet</h2><p>Post the first message, or wait for someone to miss a day.</p>'}</section>`;
};
const banterCard = () => { const tag = S.posts.filter(p => tagsMe(p) && +new Date(p.at) > seen).pop(), p = tag || (S.chat && feed()[0]); return p ? `<section><h2>${tag ? `${name(tag.m)} tagged you` : 'Latest banter'}</h2><div class="tile"><div class="from">${pic(p.m)}<div><p><b>${name(p.m)}</b>${p.auto ? ' ' + esc(p.auto) : '<br>' + words(p.body)}</p></div></div><button class="wide" data-go="banter" style="margin-top:12px">Open Banter</button></div></section>` : ''; };
const classCard = t => {
  const w = monday(t), cs = did(S.me, w);
  return `<section><h2>This week’s class</h2><p>${w < W0 ? 'One class a week. The first full week starts Monday 4 January.' : `One class, any kind, by Sunday ${at(add(w, 6)).getDate()} ${MONTHS[at(add(w, 6)).getMonth()]}`}</p>
    <div class="sort"><div class="pals">${S.members.map(x => { const c = did(x.id, w); return pal(x.id, c.length ? c.map(k => esc(k.kind)).join(', ') : 'Not yet', c.length ? 'got' : 'wait', `data-go="year" data-m="${esc(x.id)}"`); }).join('')}</div>${mineList(cs)}<button class="${cs.length ? '' : 'main'} wide" data-class="${t}">${cs.length ? 'Add another class' : 'I did a class'}</button></div></section>`;
};
const classBox = d => {
  dlg.innerHTML = `<h2>Which class?</h2><form id="classf"><div class="chips">${[...KINDS, 'Other'].map((k, i) => `<label><input type="radio" name="kind" value="${k}" ${i ? '' : 'checked'}><span>${k}</span></label>`).join('')}</div>
    <div id="otherbox" hidden><label for="other">What was it?</label><input id="other" maxlength="24"></div>
    <div><label for="cd">When?</label><input id="cd" type="date" value="${d}" min="${today() < START ? '2026-12-27' : START}" max="${today()}" required></div><button class="main">Save class</button></form><button class="plain" data-close>Close</button>`;
  dlg.showModal();
};
const welcome = err => {
  $('#top').innerHTML = ''; $('#tabs').hidden = true;
  app.innerHTML = `<section><h1>10K or pay<span>Every day of 2027</span></h1><div class="pals">${[['eryn', 'Eryn'], ['jasmine', 'Jasmine'], ['claire', 'Claire'], ['becks', 'Becks']].map(([m, l]) => `<div class="pal got">${pic(m)}<b>${l}</b></div>`).join('')}</div></section><section><div class="feature"><form id="login"><label for="code">Your private code</label><input id="code" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="ABCDE-12345" required><p role="alert">${esc(err || '')}</p><button class="main" style="width:100%">Let me in</button></form></div></section>`;
};
const render = () => {
  const t = today(), y = scrollY;
  if (tab === 'banter') { const all = [...S.posts, ...S.reacts].map(p => +new Date(p.at)); if (all.length) { seen = Math.max(seen, ...all); try { localStorage.setItem('banter-seen', seen); } catch {} } }
  const fresh = unread(), o = sums(S.me).open, T = $('#tabs'), days = gap(t, START); T.hidden = false;
  $('#top').innerHTML = `<button class="round" data-go="you" aria-label="You">${pic(S.me)}</button><div><b>10K or pay</b><span>${t < START ? `${days} ${days === 1 ? 'day' : 'days'} to go` : t > END ? '2027: done' : `Day ${gap(START, t) + 1} of 365`}</span></div><button class="round" data-bell aria-label="${o} ${o === 1 ? 'day' : 'days'} to sort">${ico('bell')}${o ? `<em>${o}</em>` : ''}</button>`;
  T.innerHTML = [['today', 'Today'], ['year', 'Year'], ['pot', 'Pot'], ...(S.chat ? [['banter', 'Banter']] : []), ['you', 'You']].map(([k, l]) => `<button data-go="${k}" ${k === tab ? 'aria-current="page"' : ''}>${ico(k)}${l}${k === 'banter' && fresh ? `<em>${fresh > 9 ? '9+' : fresh}<i class="sr"> new</i></em>` : ''}</button>`).join('');
  T.style.setProperty('--n', S.chat ? 5 : 4);
  app.innerHTML = (DEMO ? `<div class="note">Preview: made-up numbers, nothing is saved</div>` : '') + views[tab]();
  scrollTo(0, y);
};
const dayBox = d => {
  const mine = sel === S.me || tab === 'today', m = tab === 'today' ? S.me : sel, r = rec(m, d), s = status(m, d), u = sums(m);
  const say = { hit: r?.ticked && !(r.steps >= GOAL) ? 'Marked done, no step count' : 'Done', paid: `£${FEE} added to the pot`, pass: NOTE, open: 'Still to sort', today: 'Still time', future: 'Not here yet' }[s];
  const can = mine && d <= today() && (d >= START || d === today()), play = can && d >= START;
  dlg.innerHTML = `<h2>${nice(d)}</h2><p><b>${name(m)}: ${say}</b>${r?.steps != null ? `<br>${n(r.steps)} steps, ${r.source === 'health' ? 'from Apple Health' : 'typed in'}` : ''}</p>
    ${can ? `<form data-steps="${d}"><label for="st">${d === today() ? 'Your steps today' : 'Your steps that day'}</label><input id="st" inputmode="numeric" maxlength="7" value="${r?.steps ?? ''}"><button class="main">Save steps</button></form>
    ${play && s !== 'hit' ? (r?.settle ? `<button class="wide" data-settle="" data-d="${d}">Undo ${r.settle === 'paid' ? `the £${FEE}` : 'mum’s note'}</button>` : `<button class="wide" data-settle="paid" data-d="${d}">Missed it: I’ve added £${FEE}</button>${u.pass < CARDS ? `<button class="wide" data-settle="pass" data-d="${d}">${NOTE} (${CARDS - u.pass} left)</button>` : ''}`) : ''}` : ''}
    ${can ? mineList(S.classes.filter(c => c.m === m && c.d === d)) + `<button class="wide" data-class="${d}">Add a class</button>` : S.classes.filter(c => c.m === m && c.d === d).map(c => `<p><b>Class: ${esc(c.kind)}</b></p>`).join('')}
    <button class="plain" data-close>Close</button>`;
  dlg.showModal();
};
let tt; const toast = m => { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 3200); };

document.addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b) { if (e.target === dlg) dlg.close(); return; }
  const x = b.dataset;
  if ('go' in x) { tab = x.go; sel = x.m || S.me; month = null; render(); scrollTo(0, 0); }
  else if ('health' in x) { tab = 'you'; sel = S.me; render(); $('#health').scrollIntoView(); }
  else if ('bell' in x) { tab = 'today'; sel = S.me; render(); const w = $('#owe'); w ? w.scrollIntoView({ behavior: 'smooth' }) : toast('Nothing to sort. All up to date.'); }
  else if (x.sel) { sel = x.sel; render(); }
  else if (x.mon) { month += +x.mon; render(); }
  else if (x.day) dayBox(x.day);
  else if (x.class) { if (dlg.open) dlg.close(); classBox(x.class); }
  else if (x.drop) act('strut_class', { p_day: x.d, p_kind: x.drop, p_on: false }, 'Class removed');
  else if (x.react) act('strut_react', { p_target: x.t, p_emoji: x.react });
  else if (x.reply) { replying = x.reply; drafts.rep = ''; render(); $('#rep').focus(); }
  else if (x.unpost) { if (b.dataset.sure) act('strut_unpost', { p_id: +x.unpost }, 'Deleted'); else { b.dataset.sure = 1; b.textContent = 'Sure?'; } }
  else if (x.tag) { const i = $('#' + x.f), v = i.value; i.value = (v && !/\s$/.test(v) ? v + ' ' : v) + '@' + x.tag + ' '; drafts[x.f] = i.value; i.focus(); i.setSelectionRange(i.value.length, i.value.length); }
  else if (x.line) { const tags = $('#msg').value.match(/^(\s*@[a-z]+)+/i); $('#msg').value = drafts.msg = (tags ? tags[0].trim() + ' ' : '') + x.line; }
  else if ('settle' in x) act('strut_settle', { p_day: x.d, p_how: x.settle || null }, x.settle === 'paid' ? '£5 marked as paid' : x.settle ? 'Mum’s note handed in' : 'Undone');
  else if ('close' in x) dlg.close();
  else if (x.copy) { try { await navigator.clipboard.writeText(x.copy); toast('Copied'); } catch { toast('Press and hold the text to copy it'); } }
  else if ('link' in x) { dlg.innerHTML = `<h2>Revolut pot link</h2><form id="linkf"><label for="pl">Paste the link from Revolut</label><input id="pl" type="url" placeholder="https://revolut.me/…" value="${esc(S.potLink)}"><button class="main">Save for everyone</button></form><button class="plain" data-close>Close</button>`; dlg.showModal(); }
  else if ('demoSync' in x) act('strut_log', { p_day: today(), p_steps: 10248, p_ticked: false }, 'In the real app this pulls in your steps');
  else if (x.as) { D.me = sel = x.as; take(demo('strut_state', {})); render(); }
  else if ('out' in x) { store.set(''); S = sel = null; tab = 'today'; welcome(); }
});
document.addEventListener('input', e => { if (['msg', 'rep'].includes(e.target.id)) drafts[e.target.id] = e.target.value; });
document.addEventListener('change', e => { if (e.target.name === 'kind') $('#otherbox').hidden = e.target.value !== 'Other'; });
document.addEventListener('submit', async e => {
  e.preventDefault(); const f = e.target;
  if (f.id === 'login') { const b = f.querySelector('button'); b.disabled = true; store.set($('#code').value.toUpperCase().replace(/[^A-Z0-9]/g, '')); await start(); }
  else if (f.id === 'classf') { const k = f.elements.kind.value, v = k === 'Other' ? $('#other').value.trim() : k; if (!v) return toast('What was the class?'); act('strut_class', { p_day: $('#cd').value, p_kind: v, p_on: true }, `${v} saved`); }
  else if (f.id === 'linkf') act('strut_pot_link', { p_link: $('#pl').value.trim() }, 'Saved');
  else if ('say' in f.dataset) { const v = f.querySelector('input,textarea').value.trim(); if (!v) return toast('Cat got your tongue?'); if (v.length > 280) return toast('Bit long. Keep it under 280 characters.'); act('strut_post', { p_body: v, p_target: f.dataset.say || null }, 'Posted'); }
  else if (f.dataset.steps) {
    const v = f.querySelector('input').value.replace(/[,\s]/g, ''), d = f.dataset.steps;
    if (!v) return toast('Type your steps first');
    if (!/^\d{1,6}$/.test(v) || +v > 200000) return toast('That doesn’t look like a step count');
    act('strut_log', { p_day: d, p_steps: +v, p_ticked: false }, +v >= GOAL ? `${n(v)} steps. Done!` : `Saved. ${n(GOAL - v)} short of 10,000.`);
  }
});
const start = async () => {
  if (!DEMO && !store.get()) return welcome();
  try { take(await call('strut_state', {})); render(); }
  catch (e) { const bad = /code/.test(e.message); if (bad) store.set(''); if (bad) welcome(e.message); else { app.innerHTML = `<section><h2>Can’t load right now</h2><p>${esc(e.message.replace('Nothing was saved, so t', 'T'))}</p><button class="main" id="retry">Try again</button></section>`; $('#retry').onclick = start; } }
};
document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });
setInterval(() => { if (!document.hidden) refresh(); }, 60000);
start();
if (!DEMO && 'serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
}
