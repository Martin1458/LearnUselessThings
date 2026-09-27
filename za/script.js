const ALPHA = 'ZYXWVUTSRQPONMLKJIHGFEDCBA'.split('');
const MODES = ['quiz','gaps','speed','burst'];

function sw(m) {
  MODES.forEach(id => { document.getElementById('m-' + id).style.display = id === m ? '' : 'none'; });
  document.querySelectorAll('.tab').forEach((t, i) => t.classList.toggle('active', MODES[i] === m));
  if (m === 'quiz')    { document.getElementById('q-qi').focus(); }
  if (m === 'gaps')    gNew();
  if (m === 'speed')   { sRestart(); }
  if (m === 'burst')   { burstRestart(); }
}

function buildStrip(id, letters) {
  const el = document.getElementById(id);
  el.innerHTML = '';
  letters.forEach((l, i) => {
    const t = document.createElement('div');
    t.className = 'tile'; t.id = id + i; t.textContent = l;
    el.appendChild(t);
  });
}
function paintStrip(id, done, total) {
  for (let i = 0; i < total; i++) {
    const t = document.getElementById(id + i);
    if (t) t.className = 'tile' + (i < done ? ' done' : i === done ? ' lit' : '');
  }
}
function fmtT(ms) { return (ms / 1000).toFixed(2); }
function getPB(k) { return parseFloat(localStorage.getItem(k)) || null; }
function setPB(k, v) { localStorage.setItem(k, v); }

/* ── QUIZ ─────────────────────────────────────── */
let qFrom = 0, qTo = 25, qIdx = 0, qErrors = 0;
let qLetters = [];

function qPick(btn, from, to) {
  qFrom = from; qTo = to;
  document.querySelectorAll('#q-picker .seg-btn').forEach(b => b.classList.toggle('active', b === btn));
  qRestart();
}
function qRender() {
  const total = qLetters.length - 1;
  paintStrip('q-strip', qIdx, qLetters.length);
  document.getElementById('q-bar').style.width = (qIdx / total * 100) + '%';
  document.getElementById('q-cnt').textContent = qIdx + ' / ' + total;
  document.getElementById('q-letter').textContent = qLetters[qIdx] || '';
  const qi = document.getElementById('q-qi');
  qi.value = ''; qi.className = 'qi';
  document.getElementById('q-fb').textContent = '';
  document.getElementById('q-fb').className = 'fb';
  qi.focus();
}
function qRestart() {
  qLetters = ALPHA.slice(qFrom, qTo + 1);
  qIdx = 0; qErrors = 0;
  buildStrip('q-strip', qLetters);
  document.getElementById('q-card').style.display = '';
  document.getElementById('q-done').style.display = 'none';
  qRender();
}
function qFinish() {
  const total = qLetters.length - 1;
  document.getElementById('q-card').style.display = 'none';
  document.getElementById('q-done').style.display = '';
  paintStrip('q-strip', qLetters.length, qLetters.length);
  document.getElementById('q-bar').style.width = '100%';
  document.getElementById('q-cnt').textContent = total + ' / ' + total;
  const range = qLetters[0] + ' → ' + qLetters[total];
  document.getElementById('q-done-msg').textContent =
    range + (qErrors === 0 ? ' — perfect run!' : ' — ' + qErrors + ' error' + (qErrors > 1 ? 's' : ''));
}
document.getElementById('q-qi').addEventListener('input', function() {
  const v = this.value.toUpperCase(); this.value = '';
  if (!v || qIdx >= qLetters.length - 1) return;
  const exp = qLetters[qIdx + 1];
  if (v === exp) {
    this.className = 'qi ok';
    document.getElementById('q-fb').textContent = 'Correct!';
    document.getElementById('q-fb').className = 'fb ok';
    qIdx++;
    if (qIdx >= qLetters.length - 1) setTimeout(qFinish, 420); else setTimeout(qRender, 420);
  } else {
    qErrors++;
    this.className = 'qi bad';
    document.getElementById('q-fb').textContent = 'Hint: ' + exp;
    document.getElementById('q-fb').className = 'fb bad';
    setTimeout(() => { this.className = 'qi'; this.focus(); }, 650);
  }
});
qRestart();

/* ── FILL GAPS ────────────────────────────────── */
let gDone = 0, gTotal = 0;
function gNew() {
  document.getElementById('g-done').style.display = 'none';
  gDone = 0; gTotal = 10;
  const idx = Array.from({length:26},(_,i)=>i).sort(()=>Math.random()-0.5).slice(0,10);
  const blanks = new Set(idx);
  const row = document.getElementById('g-row');
  row.innerHTML = '';
  ALPHA.forEach((l, i) => {
    const tile = document.createElement('div');
    tile.className = 'gtile';
    if (blanks.has(i)) {
      const inp = document.createElement('input');
      inp.maxLength = 1; inp.autocomplete = 'off'; inp.dataset.ans = l;
      inp.addEventListener('input', gCheck);
      tile.appendChild(inp);
    } else {
      tile.textContent = l;
    }
    row.appendChild(tile);
  });
  document.getElementById('g-status').innerHTML = 'Fill the <strong>' + gTotal + '</strong> blanks';
  const first = row.querySelector('input');
  if (first) first.focus();
}
function gCheck(e) {
  const inp = e.target, v = inp.value.toUpperCase(); inp.value = v;
  if (!v) return;
  if (v === inp.dataset.ans) {
    inp.className = 'ok'; inp.disabled = true;
    gDone++;
    document.getElementById('g-status').innerHTML = '<strong>' + gDone + '</strong> / ' + gTotal + ' filled';
    const next = document.querySelector('#g-row input:not(:disabled)');
    if (next) next.focus();
    if (gDone >= gTotal) setTimeout(() => document.getElementById('g-done').style.display = '', 350);
  } else {
    inp.className = 'bad'; inp.value = '';
    setTimeout(() => { inp.className = ''; inp.focus(); }, 550);
  }
}

/* ── SPEED ───────────────────────────────────── */
// Tiles start blank and only reveal letters you've already typed
const S_PB_KEY = 'za-recite-pb';
let sIdx = 0, sStart = null, sErrors = 0, sTick = null;

function sRestart() {
  clearInterval(sTick); sIdx = 0; sErrors = 0; sStart = null;
  document.getElementById('s-card').style.display = '';
  document.getElementById('s-done').style.display = 'none';
  document.getElementById('s-timer').textContent = '0.00';
  document.getElementById('s-bar').style.width = '0%';
  document.getElementById('s-cnt').textContent = '0 / 26';
  document.getElementById('s-fb').textContent = '';
  document.getElementById('s-fb').className = 'fb';
  const qi = document.getElementById('s-qi');
  qi.value = ''; qi.className = 'qi';
  buildStrip('s-strip', ALPHA.map(() => ''));
  paintStrip('s-strip', 0, 26);
  const pb = getPB(S_PB_KEY);
  document.getElementById('s-pb').innerHTML = pb ? 'Best: <strong>' + fmtT(pb) + 's</strong>' : 'No best yet';
  qi.focus();
}
document.getElementById('s-qi').addEventListener('input', function() {
  const v = this.value.toUpperCase(); this.value = '';
  if (!v) return;
  if (!sStart) {
    sStart = performance.now();
    sTick = setInterval(() => {
      document.getElementById('s-timer').textContent = fmtT(performance.now() - sStart);
    }, 50);
  }
  if (v === ALPHA[sIdx]) {
    document.getElementById('s-strip' + sIdx).textContent = v;
    this.className = 'qi ok'; sIdx++;
    paintStrip('s-strip', sIdx, 26);
    document.getElementById('s-bar').style.width = (sIdx / 26 * 100) + '%';
    document.getElementById('s-cnt').textContent = sIdx + ' / 26';
    document.getElementById('s-fb').textContent = '';
    if (sIdx >= 26) { setTimeout(sFinish, 80); return; }
    setTimeout(() => { this.className = 'qi'; this.focus(); }, 180);
  } else {
    sErrors++;
    this.className = 'qi bad';
    document.getElementById('s-fb').textContent = 'Need: ' + ALPHA[sIdx];
    document.getElementById('s-fb').className = 'fb bad';
    setTimeout(() => { this.className = 'qi'; this.focus(); }, 450);
  }
});
function sFinish() {
  clearInterval(sTick);
  const ms = performance.now() - sStart;
  const pb = getPB(S_PB_KEY), isNew = !pb || ms < pb;
  if (isNew) setPB(S_PB_KEY, ms);
  document.getElementById('s-card').style.display = 'none';
  document.getElementById('s-done').style.display = '';
  document.getElementById('s-done-title').textContent = isNew ? 'New best!' : 'Done!';
  document.getElementById('s-done-title').style.color = isNew ? '#facc15' : '#22c55e';
  document.getElementById('s-done-time').textContent = fmtT(ms);
  document.getElementById('s-done-errs').innerHTML = sErrors === 0
    ? '<span style="color:#22c55e">No errors</span>'
    : sErrors + ' error' + (sErrors > 1 ? 's' : '');
  document.getElementById('s-done-pb').innerHTML = isNew
    ? '<span class="new-pb">New personal best!</span>'
    : 'Best: <strong>' + fmtT(pb) + 's</strong>';
  paintStrip('s-strip', 26, 26);
}

/* ── BURST ───────────────────────────────────── */
let burstRound = 0, burstCorrect = 0, burstErrors = 0;
let burstQuestions = [], burstStart = null, burstTick = null;

function burstRestart() {
  clearInterval(burstTick);
  burstRound = 0; burstCorrect = 0; burstErrors = 0; burstStart = null;
  // Pick 10 random positions from 0..24 (need ALPHA[pos+1] to exist)
  const pool = Array.from({length:25},(_,i)=>i).sort(()=>Math.random()-0.5).slice(0,10);
  burstQuestions = pool;
  document.getElementById('burst-card').style.display = '';
  document.getElementById('burst-done').style.display = 'none';
  document.getElementById('burst-timer').textContent = '0.00';
  document.getElementById('burst-score-live').textContent = '0';
  document.getElementById('burst-fb').textContent = '';
  document.getElementById('burst-fb').className = 'fb';
  const qi = document.getElementById('burst-qi');
  qi.value = ''; qi.className = 'qi';
  burstRenderRound();
  qi.focus();
}
function burstRenderRound() {
  const q = burstQuestions[burstRound];
  document.getElementById('burst-q').textContent = 'Round ' + (burstRound + 1) + ' of 10';
  document.getElementById('burst-letter').textContent = ALPHA[q];
  const qi = document.getElementById('burst-qi');
  qi.value = ''; qi.className = 'qi';
  document.getElementById('burst-fb').textContent = '';
  document.getElementById('burst-fb').className = 'fb';
  qi.focus();
}
document.getElementById('burst-qi').addEventListener('input', function() {
  const v = this.value.toUpperCase(); this.value = '';
  if (!v) return;
  if (!burstStart) {
    burstStart = performance.now();
    burstTick = setInterval(() => {
      document.getElementById('burst-timer').textContent = fmtT(performance.now() - burstStart);
    }, 50);
  }
  const q = burstQuestions[burstRound];
  const exp = ALPHA[q + 1];
  if (v === exp) {
    burstCorrect++;
    this.className = 'qi ok';
    document.getElementById('burst-fb').textContent = 'Yes!';
    document.getElementById('burst-fb').className = 'fb ok';
    document.getElementById('burst-score-live').textContent = burstCorrect;
    burstRound++;
    if (burstRound >= 10) { setTimeout(burstFinish, 400); return; }
    setTimeout(burstRenderRound, 380);
  } else {
    burstErrors++;
    this.className = 'qi bad';
    document.getElementById('burst-fb').textContent = 'Answer: ' + exp;
    document.getElementById('burst-fb').className = 'fb bad';
    burstRound++;
    if (burstRound >= 10) { setTimeout(burstFinish, 700); return; }
    setTimeout(burstRenderRound, 680);
  }
});
function burstFinish() {
  clearInterval(burstTick);
  const ms = performance.now() - burstStart;
  document.getElementById('burst-card').style.display = 'none';
  document.getElementById('burst-done').style.display = '';
  const perfect = burstCorrect === 10;
  document.getElementById('burst-done-title').textContent = perfect ? 'Perfect!' : 'Burst done!';
  document.getElementById('burst-done-title').style.color = perfect ? '#facc15' : '#22c55e';
  document.getElementById('burst-done-score').textContent = burstCorrect;
  document.getElementById('burst-done-time').textContent = fmtT(ms);
  document.getElementById('burst-done-errs').innerHTML = burstErrors === 0
    ? '<span style="color:#22c55e">No errors!</span>'
    : burstErrors + ' error' + (burstErrors > 1 ? 's' : '');
}
