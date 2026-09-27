const WD      = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
const WD_FULL = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
const MONTHS  = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const MON     = MONTHS.map(m => m.slice(0, 3));
const YEARS   = [1600, 2399];  // both methods work for any Gregorian date; this covers all 4 century values

// Doomsday: century anchors by (century % 4) — 1600s Tue, 1700s Sun, 1800s Fri, 1900s Wed
const DD_ANCHOR = [2, 0, 5, 3];
// Doomsday date in each month (common year; Jan/Feb are +1 in leap years)
const DD_MONTH  = [3, 28, 14, 4, 9, 6, 11, 8, 5, 10, 7, 12];
const DD_NOTE   = ['', '(last day of Feb)', '(Pi Day)', '(4/4)', '(9-to-5 at the 7-11)', '(6/6)', '(9-to-5 at the 7-11)',
                   '(8/8)', '(9-to-5 at the 7-11)', '(10/10)', '(9-to-5 at the 7-11)', '(12/12)'];
// Month codes: month code by month, century code by (century % 4)
const MC = [0, 3, 3, 6, 1, 4, 6, 2, 5, 0, 3, 5];
const CC = [6, 4, 2, 0];

const $ = id => document.getElementById(id);
const mod = (a, n) => ((a % n) + n) % n;
const rand = n => Math.floor(Math.random() * n);
const pad2 = n => String(n).padStart(2, '0');
const plural = (n, word) => n + ' ' + word + (n === 1 ? '' : 's');

/* ── Date maths ── */
function isLeap(y)     { return y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0); }
function daysIn(y, m)  { return new Date(Date.UTC(y, m + 1, 0)).getUTCDate(); }
function truth(dt)     { return new Date(Date.UTC(dt.y, dt.m, dt.d)).getUTCDay(); }
function fmtDate(dt)   { return dt.d + ' ' + MONTHS[dt.m] + ' ' + dt.y; }

function ddAnchor(y)   { return DD_ANCHOR[Math.floor(y / 100) % 4]; }
function twelves(yy)   { const b = yy % 12; return { a: Math.floor(yy / 12), b, c: Math.floor(b / 4) }; }
function ddYear(y)     { const t = twelves(y % 100); return mod(ddAnchor(y) + t.a + t.b + t.c, 7); }
function ddMonth(y, m) { return DD_MONTH[m] + (m < 2 && isLeap(y) ? 1 : 0); }
function ddWeekday(dt) { return mod(ddYear(dt.y) + dt.d - ddMonth(dt.y, dt.m), 7); }
function ddTip(y, m)   { return MONTHS[m] + ' ' + ddMonth(y, m) + (m === 0 ? (isLeap(y) ? ' (leap year)' : ' (common year)') : ' ' + DD_NOTE[m]); }

function yearCode(yy)  { return (yy + Math.floor(yy / 4)) % 7; }
function centCode(y)   { return CC[Math.floor(y / 100) % 4]; }
function leapAdj(y, m) { return m < 2 && isLeap(y) ? -1 : 0; }
function codesSum(dt)  { return dt.d + yearCode(dt.y % 100) + MC[dt.m] + centCode(dt.y) + leapAdj(dt.y, dt.m); }
function codesWeekday(dt) { return mod(codesSum(dt), 7); }

function centuries() { const out = []; for (let c = YEARS[0] / 100; c <= Math.floor(YEARS[1] / 100); c++) out.push(c); return out; }
function randYear()  { return YEARS[0] + rand(YEARS[1] - YEARS[0] + 1); }
function randDate()  { const y = randYear(), m = rand(12); return { y, m, d: 1 + rand(daysIn(y, m)) }; }

function twelvesText(y) {
  const yy = y % 100, t = twelves(yy);
  return `'${pad2(yy)}: ${plural(t.a, 'twelve')} + ${t.b} left + ${plural(t.c, 'four')} = ${t.a + t.b + t.c} → ${WD[ddAnchor(y)]} + ${t.a + t.b + t.c} = ${WD[ddYear(y)]}`;
}
function yearCodeText(yy) {
  const q = Math.floor(yy / 4);
  return `${yy} + ${q} = ${yy + q} → mod 7 = ${yearCode(yy)}`;
}
function offsetText(from, to) {
  const diff = to - from;
  return (diff >= 0 ? '+' : '−') + Math.abs(diff) + ' day' + (Math.abs(diff) === 1 ? '' : 's');
}
// One-line explanation of a full date, in the chosen method
function breakdown(dt) {
  const ans = truth(dt);
  if (method === 'doomsday') {
    const md = ddMonth(dt.y, dt.m);
    return `${Math.floor(dt.y / 100)}00s ${WD[ddAnchor(dt.y)]} · ${dt.y} doomsday ${WD[ddYear(dt.y)]} · ${MON[dt.m]} ${md} → ${dt.d}: ${offsetText(md, dt.d)} → ${WD[ans]}`;
  }
  const adj = leapAdj(dt.y, dt.m);
  return `${dt.d} + ${yearCode(dt.y % 100)} yr + ${MC[dt.m]} mo + ${centCode(dt.y)} cent${adj ? ' − 1 leap' : ''} = ${codesSum(dt)} → mod 7 = ${ans} → ${WD[ans]}`;
}

/* ── Settings ── */
let method = localStorage.getItem('wd-method') === 'codes' ? 'codes' : 'doomsday';

function setMethod(v) { method = v; localStorage.setItem('wd-method', v); applySettings(); initMode(currentMode); }

function paintPicker(id, v) {
  document.querySelectorAll('#' + id + ' .seg-btn').forEach(b => b.classList.toggle('active', b.dataset.v === v));
}
function applySettings() {
  paintPicker('method-picker', method);
  renderHowto();
}

function chips(items) {
  return '<div class="chips">' + items.map(([k, v]) => `<div class="chip">${k} <b>${v}</b></div>`).join('') + '</div>';
}
function renderHowto() {
  const cents = centuries();
  const wdNums = '<p>Weekdays are numbered <b>Sun 0, Mon 1 … Sat 6</b>.</p>';
  if (method === 'doomsday') {
    $('howto-body').innerHTML = `
      <p>1. In any year, these dates all fall on the same weekday — that year's <b>doomsday</b>:</p>
      ${chips(MON.map((m, i) => [m, i === 0 ? '3/4' : i === 1 ? '28/29' : DD_MONTH[i]]))}
      <p>Jan and Feb use the second number in leap years. Easy ones: 4/4, 6/6, 8/8, 10/10, 12/12. The rest: "9-to-5 at the 7-11" (May 9, Sep 5, Jul 11, Nov 7), plus Pi Day (Mar 14).</p>
      <p>2. <b>Century anchor</b> — the doomsday of the century's year 00:</p>
      ${chips(cents.map(c => [c + '00s', WD[DD_ANCHOR[c % 4]]]))}
      <p>3. <b>Year's doomsday</b> = anchor + ⌊yy/12⌋ + (yy mod 12) + ⌊(yy mod 12)/4⌋, counted round the week.</p>
      <p>4. Count from the nearest doomsday in your month to your date.</p>
      ${wdNums}
      <p class="ex">25 December 1987: 1900s → Wed. '87 = 7 twelves + 3 left + 0 fours = 10 → Wed + 10 = Sat. Dec 12 is a Sat, 25 is +13 days → <b>Fri</b>.</p>`;
  } else {
    $('howto-body').innerHTML = `
      <p><b>weekday = (day + year code + month code + century code − leap) mod 7</b></p>
      <p><b>Year code</b> (last two digits yy) = (yy + ⌊yy/4⌋) mod 7</p>
      <p><b>Month codes</b> — remember as 033 614 625 035:</p>
      ${chips(MON.map((m, i) => [m, MC[i]]))}
      <p><b>Century codes:</b></p>
      ${chips(cents.map(c => [c + '00s', CC[c % 4]]))}
      <p><b>Leap:</b> subtract 1 for January or February of a leap year.</p>
      ${wdNums}
      <p class="ex">25 December 1987: 25 + 3 (87 + 21 = 108 → 3) + 5 (Dec) + 0 (1900s) = 33 → 33 mod 7 = 5 → <b>Fri</b>.</p>`;
  }
}

/* ── Tabs ── */
const MODES = ['learn', 'drill', 'steps', 'burst'];
let currentMode = 'learn';

function sw(m) {
  currentMode = m;
  MODES.forEach(id => $('m-' + id).hidden = id !== m);
  document.querySelectorAll('.tab').forEach((t, i) => t.classList.toggle('active', MODES[i] === m));
  initMode(m);
}
function initMode(m) {
  if (m === 'learn') learnRestart();
  if (m === 'drill') drillNext();
  if (m === 'steps') stepsRestart();
  if (m === 'burst') burstRestart();
}

function fmtT(ms)    { return (ms / 1000).toFixed(2); }
function getPB(k)    { return parseFloat(localStorage.getItem(k)) || null; }
function setPB(k, v) { localStorage.setItem(k, v); }

/* ── Answer inputs ── */
const OPTS = {
  wd:   WD.map((l, i) => ({ label: l, sub: i, value: i, keys: [String(i)] })),
  code: [0, 1, 2, 3, 4, 5, 6].map(i => ({ label: String(i), value: i, keys: [String(i)] })),
  adj:  [{ label: '0', sub: 'none', value: 0, keys: ['0'] }, { label: '−1', sub: 'leap Jan/Feb', value: -1, keys: ['1', '-'] }],
  yn:   [{ label: 'Leap', sub: 1, value: true, keys: ['1', 'y', 'l'] }, { label: 'Not leap', sub: 0, value: false, keys: ['0', 'n'] }],
};
function answerLabel(kind, v) {
  if (kind === 'wd')  return WD_FULL[v] + ' (' + v + ')';
  if (kind === 'adj') return v ? '−1' : '0';
  return String(v);
}

// A row of answer buttons; digit keys press them too (see keydown handler)
function renderChoices(el, opts, onPick) {
  el.innerHTML = '';
  el.hidden = false;
  el.style.gridTemplateColumns = 'repeat(' + opts.length + ', 1fr)';
  el.style.maxWidth = opts.length < 4 ? '260px' : '';
  el._keys = {};
  el._btns = opts.map(o => {
    const b = document.createElement('button');
    b.className = 'ch';
    b.innerHTML = '<span class="ch-l">' + o.label + '</span>' + (o.sub != null ? '<span class="ch-s">' + o.sub + '</span>' : '');
    b.onclick = () => { b.blur(); onPick(o.value, b); };
    o.keys.forEach(k => el._keys[k] = b);
    el.appendChild(b);
    return b;
  });
  if (document.activeElement && document.activeElement.tagName === 'INPUT') document.activeElement.blur();
}

// Ask one question in card `p` (learn: 'l', drill: 'd'). Wrong answers show a hint and you retry;
// onDone(value, missed) fires once it's answered correctly.
const askSeq = {};
function askQ(p, q, onDone) {
  const seq = askSeq[p] = (askSeq[p] || 0) + 1;
  const ch = $(p + '-choices'), wrap = $(p + '-numwrap'), num = $(p + '-num'), fb = $(p + '-fb');
  fb.textContent = ''; fb.className = 'fb';
  let missed = false, locked = false;
  const answer = (v, mark) => {
    if (locked) return;
    if (q.check ? q.check(v) : v === q.ans) {
      locked = true; mark('ok');
      fb.textContent = 'Correct!'; fb.className = 'fb ok';
      setTimeout(() => { if (askSeq[p] === seq) onDone(v, missed); }, 450);
    } else {
      missed = true; mark('bad');
      fb.textContent = typeof q.miss === 'function' ? q.miss() : q.miss; fb.className = 'fb bad';
    }
  };
  if (q.kind === 'num') {
    ch.hidden = true; wrap.hidden = false;
    num.value = ''; num.className = 'qi';
    wrap._submit = () => {
      const v = parseInt(num.value, 10);
      if (isNaN(v)) return;
      answer(v, cls => {
        num.className = 'qi ' + cls;
        if (cls === 'bad') setTimeout(() => { num.className = 'qi'; num.value = ''; num.focus(); }, 500);
      });
    };
    num.focus();
  } else {
    wrap.hidden = true;
    renderChoices(ch, OPTS[q.kind], (v, btn) => answer(v, cls => {
      btn.classList.add(cls);
      if (cls === 'bad') setTimeout(() => btn.classList.remove('bad'), 500);
    }));
  }
}

['l', 'd', 's'].forEach(p => {
  const num = $(p + '-num'), submit = () => $(p + '-numwrap')._submit && $(p + '-numwrap')._submit();
  num.addEventListener('input', () => { num.value = num.value.replace(/\D/g, ''); });
  num.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); submit(); } });
  $(p + '-ok').addEventListener('click', submit);
});

// After a mouse click, drop focus so Enter/digit keys reach the shortcuts below
// (keyboard-activated clicks have detail 0 and keep focus)
document.addEventListener('click', e => {
  const b = e.target.closest('button');
  if (b && e.detail > 0) b.blur();
});

document.addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey || e.target.tagName === 'INPUT') return;
  const mode = $('m-' + currentMode);
  if (e.key === 'Enter') {
    if (e.target.tagName === 'BUTTON') return;
    const b = [...mode.querySelectorAll('[data-enter]')].find(b => b.offsetParent !== null);
    if (b) { e.preventDefault(); b.click(); }
    return;
  }
  const ch = [...mode.querySelectorAll('.choices')].find(c => c.offsetParent !== null);
  if (ch && ch._keys && ch._keys[e.key]) { e.preventDefault(); ch._keys[e.key].click(); }
});

/* ── LEARN ── */
let lDate, lSteps, lStep, lErrors, lNum;

function learnSteps(dt) {
  const { y, m, d } = dt, c = Math.floor(y / 100), yy = y % 100, ans = truth(dt);
  if (method === 'doomsday') {
    const anc = ddAnchor(y), yd = ddYear(y), md = ddMonth(y, m);
    return [
      { name: 'Century', kind: 'wd', ans: anc, q: `Anchor day of the ${c}00s?`,
        miss: `Answer: ${answerLabel('wd', anc)}`,
        why: () => `${c}00s anchor is ${WD[anc]}` },
      { name: 'Year', kind: 'wd', ans: yd, q: `Doomsday of ${y}?`,
        miss: `Answer: ${answerLabel('wd', yd)} — ${twelvesText(y)}`,
        why: () => twelvesText(y) },
      { name: 'Month', kind: 'num', ans: md, q: `A doomsday date in ${MONTHS[m]}?`,
        check: v => v >= 1 && v <= daysIn(y, m) && mod(v - md, 7) === 0,
        miss: `Not a doomsday — try ${ddTip(y, m)}`,
        why: v => `${MONTHS[m]} ${v} is a ${WD[yd]}` },
      { name: 'Day', kind: 'wd', ans, q: `So what weekday is ${d} ${MONTHS[m]}?`,
        miss: () => `Answer: ${answerLabel('wd', ans)} — ${MON[m]} ${lNum} is ${WD[yd]}, ${d} is ${offsetText(lNum, d)}`,
        why: () => `${MON[m]} ${lNum} → ${d}: ${offsetText(lNum, d)} → ${WD[ans]}` },
    ];
  }
  const yc = yearCode(yy), mc = MC[m], cc = centCode(y), adj = leapAdj(y, m), sum = codesSum(dt);
  return [
    { name: 'Year', kind: 'code', ans: yc, q: `Year code for '${pad2(yy)}?`,
      miss: `Answer: ${yc} — ${yearCodeText(yy)}`,
      why: () => `'${pad2(yy)}: ${yearCodeText(yy)}` },
    { name: 'Month', kind: 'code', ans: mc, q: `Month code for ${MONTHS[m]}?`,
      miss: `Answer: ${mc} — codes run 033 614 625 035`,
      why: () => `${MONTHS[m]} → ${mc}` },
    { name: 'Century', kind: 'code', ans: cc, q: `Century code for the ${c}00s?`,
      miss: `Answer: ${cc}`,
      why: () => `${c}00s → ${cc}` },
    { name: 'Leap', kind: 'adj', ans: adj, q: `Leap-year adjustment?`,
      miss: `Answer: ${adj ? '−1' : '0'} — ${y} is ${isLeap(y) ? 'a leap year' : 'not a leap year'}${isLeap(y) ? (m < 2 ? ' and it\'s Jan/Feb' : ', but it\'s after February') : ''}`,
      why: () => adj ? `${y} is leap, ${MONTHS[m]} → −1` : `none → 0` },
    { name: 'Day', kind: 'wd', ans, q: `Add it all up: what weekday?`,
      miss: `Answer: ${answerLabel('wd', ans)} — ${d} + ${yc} + ${mc} + ${cc}${adj ? ' − 1' : ''} = ${sum} → mod 7 = ${ans}`,
      why: () => `${d} + ${yc} + ${mc} + ${cc}${adj ? ' − 1' : ''} = ${sum} → ${WD[ans]}` },
  ];
}

function learnRestart() {
  lDate = randDate(); lSteps = learnSteps(lDate); lStep = 0; lErrors = 0; lNum = null;
  $('l-date').textContent = fmtDate(lDate);
  $('l-work').innerHTML = '';
  $('l-next').hidden = true;
  learnAsk();
}

function learnAsk() {
  const s = lSteps[lStep];
  $('l-step').textContent = 'Step ' + (lStep + 1) + ' of ' + lSteps.length;
  $('l-q').textContent = s.q;
  askQ('l', s, (v, missed) => {
    if (missed) lErrors++;
    if (s.kind === 'num') lNum = v;
    const li = document.createElement('li');
    if (missed) li.className = 'miss';
    li.innerHTML = '<span class="wk-k">' + s.name + '</span><span>' + s.why(v) + '</span>';
    $('l-work').appendChild(li);
    lStep++;
    if (lStep < lSteps.length) learnAsk(); else learnFinish();
  });
}

function learnFinish() {
  $('l-step').textContent = 'Solved';
  $('l-q').innerHTML = fmtDate(lDate) + ' is a <strong>' + WD_FULL[truth(lDate)] + '</strong>';
  $('l-choices').hidden = true;
  $('l-numwrap').hidden = true;
  $('l-fb').className = lErrors === 0 ? 'fb ok' : 'fb';
  $('l-fb').textContent = lErrors === 0 ? 'Perfect — no hints needed!' : lErrors + ' hint' + (lErrors !== 1 ? 's' : '') + ' used';
  $('l-next').hidden = false;
}

/* ── DRILL ── */
let drillKind = 'months', drillOk = 0, drillTotal = 0, drillStreak = 0, drillLast = '';

function drillPick(v) {
  drillKind = v;
  paintPicker('drill-picker', v);
  drillOk = drillTotal = drillStreak = 0;
  drillNext();
}

function drillQuestion() {
  if (method === 'doomsday') {
    if (drillKind === 'months') {
      const m = rand(12), y = m < 2 && Math.random() < 0.5 ? 2000 : 2001, md = ddMonth(y, m);
      return { label: 'Doomsday date in the month', text: MONTHS[m], sub: m < 2 ? (isLeap(y) ? 'leap year' : 'common year') : '',
               kind: 'num', ans: md, check: v => v >= 1 && v <= daysIn(y, m) && mod(v - md, 7) === 0,
               miss: `Try ${ddTip(y, m)}` };
    }
    if (drillKind === 'centuries') {
      const cs = centuries(), c = cs[rand(cs.length)], a = DD_ANCHOR[c % 4];
      return { label: 'Century anchor day', text: c + '00s', kind: 'wd', ans: a, miss: `Answer: ${answerLabel('wd', a)}` };
    }
    const y = randYear();
    return { label: "Year's doomsday", text: String(y), kind: 'wd', ans: ddYear(y),
             miss: `Answer: ${answerLabel('wd', ddYear(y))} — ${twelvesText(y)}` };
  }
  if (drillKind === 'months') {
    const m = rand(12);
    return { label: 'Month code', text: MONTHS[m], kind: 'code', ans: MC[m], miss: `Answer: ${MC[m]} — codes run 033 614 625 035` };
  }
  if (drillKind === 'centuries') {
    const cs = centuries(), c = cs[rand(cs.length)];
    return { label: 'Century code', text: c + '00s', kind: 'code', ans: CC[c % 4], miss: `Answer: ${CC[c % 4]}` };
  }
  const yy = rand(100);
  return { label: 'Year code', text: "'" + pad2(yy), kind: 'code', ans: yearCode(yy), miss: `Answer: ${yearCode(yy)} — ${yearCodeText(yy)}` };
}

function drillCounter() {
  $('d-cnt').innerHTML = drillTotal
    ? 'First try: <strong>' + drillOk + '</strong> / ' + drillTotal + ' · Streak: <strong>' + drillStreak + '</strong>'
    : '';
}

function drillNext() {
  let q;
  do { q = drillQuestion(); } while (q.text + q.sub === drillLast);
  drillLast = q.text + q.sub;
  $('d-label').textContent = q.label;
  $('d-q').textContent = q.text;
  $('d-sub').textContent = q.sub || '';
  $('d-sub').hidden = !q.sub;
  drillCounter();
  askQ('d', q, (v, missed) => {
    drillTotal++;
    if (missed) drillStreak = 0; else { drillOk++; drillStreak++; }
    drillNext();
  });
}

/* ── STEPS ── */
// Practise the individual moves of each method. An exercise is one or more parts asked in turn.
const STEP_KINDS = {
  doomsday: [['twelves', 'Twelves'], ['counton', 'Count on'], ['fromdd', 'From doomsday'], ['leap', 'Leap years']],
  codes:    [['yearcode', 'Year code'], ['addup', 'Add up'], ['leap', 'Leap years']],
};
let stepKind = null, sOk = 0, sTotal = 0, sStreak = 0, sLast = '', sSeq = 0;

function leapReason(y) {
  if (y % 400 === 0) return 'divisible by 400';
  if (y % 100 === 0) return 'a century year not divisible by 400';
  if (y % 4 === 0)   return 'divisible by 4';
  return 'not divisible by 4';
}

function stepExercise() {
  if (stepKind === 'twelves') {
    const yy = rand(100), { a, b, c } = twelves(yy), s = a + b + c;
    return { label: 'Year → days past the century anchor', text: "'" + pad2(yy), parts: [
      { name: '12s', kind: 'num', ans: a, ask: `How many 12s fit in ${yy}?`,
        miss: `Answer: ${a} — 12 × ${a} = ${12 * a}`, why: () => `${plural(a, 'twelve')} (${12 * a})` },
      { name: 'Left', kind: 'num', ans: b, ask: `What's left over?`,
        miss: `Answer: ${b} — ${yy} − ${12 * a} = ${b}`, why: () => `${yy} − ${12 * a} = ${b}` },
      { name: '4s', kind: 'num', ans: c, ask: `How many 4s fit in ${b}?`,
        miss: `Answer: ${c}`, why: () => `${plural(c, 'four')} in ${b}` },
      { name: 'Total', kind: 'code', ans: s % 7, ask: `Add them up, mod 7?`,
        miss: `Answer: ${s % 7} — ${a} + ${b} + ${c} = ${s} → mod 7 = ${s % 7}`,
        why: () => `${a} + ${b} + ${c} = ${s} → anchor + ${s % 7}` },
    ]};
  }
  if (stepKind === 'counton') {
    const w = rand(7), n = Math.random() < 0.3 ? -(1 + rand(20)) : 1 + rand(35), r = mod(w + n, 7), k = Math.abs(n) % 7;
    return { label: 'Count round the week', text: `${WD_FULL[w]} ${n > 0 ? '+' : '−'} ${Math.abs(n)}`, parts: [
      { kind: 'wd', ans: r, ask: 'Which weekday?',
        miss: `Answer: ${WD_FULL[r]} — ` + (k === 0
          ? `${Math.abs(n)} days is whole weeks, so it's still ${WD[w]}`
          : `drop whole weeks: ${Math.abs(n)} → ${k}, so ${k} ${n > 0 ? 'forward' : 'back'} from ${WD[w]}`) },
    ]};
  }
  if (stepKind === 'fromdd') {
    const y = randYear(), m = rand(12), d = 1 + rand(daysIn(y, m)), yd = ddYear(y), md = ddMonth(y, m), r = mod(yd + d - md, 7);
    let near = d - mod(d - md, 7);  // nearest doomsday on or before d
    if (near < 1) near += 7;
    return { label: 'Month doomsday → your date', text: `${d} ${MONTHS[m]}`,
      sub: `this year's doomsday is ${WD_FULL[yd]}` + (m < 2 ? (isLeap(y) ? ' · leap year' : ' · common year') : ''), parts: [
      { kind: 'wd', ans: r, ask: 'Which weekday?',
        miss: `Answer: ${WD_FULL[r]} — ${MON[m]} ${near} is a doomsday (${WD[yd]}), ${d} is ${offsetText(near, d)}` },
    ]};
  }
  if (stepKind === 'leap') {
    // Lean on century years — they're the tricky ones
    const y = Math.random() < 0.4 ? 100 * centuries()[rand(centuries().length)] : randYear(), leap = isLeap(y);
    return { label: 'Leap year?', text: String(y),
      sub: method === 'codes' ? 'decides the −1 for Jan/Feb' : 'decides Jan 3/4 and Feb 28/29', parts: [
      { kind: 'yn', ans: leap, ask: `Is ${y} a leap year?`,
        miss: `${y} is ${leap ? '' : 'not '}a leap year — it's ${leapReason(y)}` },
    ]};
  }
  if (stepKind === 'yearcode') {
    const yy = rand(100), q = Math.floor(yy / 4), s = yy + q, r = s % 7;
    return { label: 'Year code, step by step', text: "'" + pad2(yy), parts: [
      { name: '÷4', kind: 'num', ans: q, ask: `How many 4s fit in ${yy}?`,
        miss: `Answer: ${q} — 4 × ${q} = ${4 * q}`, why: () => `⌊${yy}/4⌋ = ${q}` },
      { name: 'Sum', kind: 'num', ans: s, ask: `${yy} + ${q} = ?`,
        miss: `Answer: ${s}`, why: () => `${yy} + ${q} = ${s}` },
      { name: 'mod 7', kind: 'code', ans: r, ask: `${s} mod 7?`,
        miss: `Answer: ${r} — 7 × ${Math.floor(s / 7)} = ${7 * Math.floor(s / 7)}, ${s} − ${7 * Math.floor(s / 7)} = ${r}`,
        why: () => `${s} mod 7 = ${r}` },
    ]};
  }
  // addup: all the codes are given, just combine them
  const dt = randDate(), yc = yearCode(dt.y % 100), mc = MC[dt.m], cc = centCode(dt.y), adj = leapAdj(dt.y, dt.m), sum = codesSum(dt), r = mod(sum, 7);
  return { label: 'Add the codes, mod 7', text: fmtDate(dt),
    sub: `day ${dt.d} · year ${yc} · month ${mc} · century ${cc}${adj ? ' · leap −1' : ''}`, parts: [
    { kind: 'wd', ans: r, ask: 'Which weekday?',
      miss: `Answer: ${WD_FULL[r]} — ${dt.d} + ${yc} + ${mc} + ${cc}${adj ? ' − 1' : ''} = ${sum} → mod 7 = ${r}` },
  ]};
}

function stepsPick(v) {
  stepKind = v;
  paintPicker('steps-picker', v);
  sOk = sTotal = sStreak = 0;
  stepsNext();
}

function stepsRestart() {
  const kinds = STEP_KINDS[method];
  if (!kinds.some(k => k[0] === stepKind)) stepKind = kinds[0][0];
  $('steps-picker').innerHTML = kinds.map(([v, l]) =>
    `<button class="seg-btn" data-v="${v}" onclick="stepsPick('${v}')">${l}</button>`).join('');
  paintPicker('steps-picker', stepKind);
  sOk = sTotal = sStreak = 0;
  stepsNext();
}

function stepsNext() {
  const seq = ++sSeq;
  let ex;
  do { ex = stepExercise(); } while (ex.text + ex.sub === sLast);
  sLast = ex.text + ex.sub;
  $('s-label').textContent = ex.label;
  $('s-q').textContent = ex.text;
  $('s-sub').textContent = ex.sub || '';
  $('s-sub').hidden = !ex.sub;
  $('s-work').innerHTML = '';
  $('s-cnt').innerHTML = sTotal
    ? 'First try: <strong>' + sOk + '</strong> / ' + sTotal + ' · Streak: <strong>' + sStreak + '</strong>'
    : '';
  let i = 0, missedAny = false;
  const ask = () => {
    const part = ex.parts[i];
    $('s-ask').textContent = part.ask;
    askQ('s', part, (v, missed) => {
      missedAny = missedAny || missed;
      if (part.why) {
        const li = document.createElement('li');
        if (missed) li.className = 'miss';
        li.innerHTML = '<span class="wk-k">' + part.name + '</span><span>' + part.why(v) + '</span>';
        $('s-work').appendChild(li);
      }
      if (++i < ex.parts.length) return ask();
      sTotal++;
      if (missedAny) sStreak = 0; else { sOk++; sStreak++; }
      // Multi-part exercises pause so you can read the finished working
      if (ex.parts.length > 1) {
        $('s-ask').textContent = ''; $('s-choices').hidden = true; $('s-numwrap').hidden = true;
        setTimeout(() => { if (seq === sSeq) stepsNext(); }, 1300);
      } else stepsNext();
    });
  };
  ask();
}

/* ── BURST ── */
let bDates = [], bRound = 0, bCorrect = 0, bMisses = [], bStart = null, bTick = null, bSeq = 0;

function burstPbKey() { return 'wd-burst-pb'; }

function burstRestart() {
  clearInterval(bTick); bSeq++;
  $('b-intro').hidden = false; $('b-card').hidden = true; $('b-done').hidden = true;
  const pb = getPB(burstPbKey());
  $('b-pb').innerHTML = pb ? 'Best 10/10 run: <strong>' + fmtT(pb) + 's</strong>' : 'Get 10/10 to set a best time';
}

function burstStart() {
  clearInterval(bTick); bSeq++;
  bDates = Array.from({ length: 10 }, randDate);
  bRound = 0; bCorrect = 0; bMisses = [];
  $('b-intro').hidden = true; $('b-done').hidden = true; $('b-card').hidden = false;
  $('b-score').textContent = '0';
  $('b-timer').textContent = '0.00';
  bStart = performance.now();
  bTick = setInterval(() => { $('b-timer').textContent = fmtT(performance.now() - bStart); }, 50);
  burstRender();
}

function burstRender() {
  const dt = bDates[bRound], ans = truth(dt), seq = bSeq, ch = $('b-choices');
  let locked = false;
  $('b-round').textContent = 'Round ' + (bRound + 1) + ' of 10';
  $('b-date').textContent = fmtDate(dt);
  $('b-fb').textContent = ''; $('b-fb').className = 'fb';
  renderChoices(ch, OPTS.wd, (v, btn) => {
    if (locked) return;
    locked = true;
    if (v === ans) {
      bCorrect++;
      btn.classList.add('ok');
      $('b-fb').textContent = 'Yes!'; $('b-fb').className = 'fb ok';
      $('b-score').textContent = bCorrect;
    } else {
      btn.classList.add('bad');
      ch._btns[ans].classList.add('ok');
      $('b-fb').textContent = 'It was ' + WD_FULL[ans]; $('b-fb').className = 'fb bad';
      bMisses.push(dt);
    }
    bRound++;
    setTimeout(() => { if (seq === bSeq) (bRound >= 10 ? burstFinish : burstRender)(); }, v === ans ? 350 : 1000);
  });
}

function burstFinish() {
  clearInterval(bTick);
  const ms = performance.now() - bStart;
  const key = burstPbKey(), pb = getPB(key), perfect = bCorrect === 10;
  const isNew = perfect && (!pb || ms < pb);
  if (isNew) setPB(key, ms);
  $('b-card').hidden = true; $('b-done').hidden = false;
  $('b-done-title').textContent = isNew ? 'New best!' : perfect ? 'Perfect!' : 'Burst done!';
  $('b-done-title').style.color = perfect ? '#facc15' : '#fdba74';
  $('b-done-score').textContent = bCorrect;
  $('b-done-time').textContent = fmtT(ms);
  $('b-done-pb').innerHTML = isNew ? '<span class="new-pb">New personal best!</span>'
    : pb ? 'Best 10/10 run: <strong>' + fmtT(pb) + 's</strong>' : '';
  $('b-misses').innerHTML = bMisses.map(dt =>
    '<li><b>' + fmtDate(dt) + '</b> — ' + WD_FULL[truth(dt)] + '<br><span>' + breakdown(dt) + '</span></li>').join('');
}

/* ── INIT ── */
applySettings();
learnRestart();
