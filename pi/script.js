// First 500 decimal digits of π, prefixed with '3' → 501 chars total
const PI_ALL =
  "3" +
  "14159265358979323846264338327950288419716939937510" +
  "58209749445923078164062862089986280348253421170679" +
  "82148086513282306647093844609550582231725359408128" +
  "48111745028410270193852110555964462294895493038196" +
  "44288109756659334461284756482337867831652712019091" +
  "45648566923460348610454326648213393607260249141273" +
  "72458700660631558817488152092096282925409171536436" +
  "78925903600113305305488204665213841469519415116094" +
  "33057270365759591953092186117381932611793105118548" +
  "07446237996274956735188575272489122793818301194912";

const MODES = ['learn','gaps','speed','burst'];
let currentMode = 'learn';
let N = 100;
let digits = [];

function initCount() {
  let saved = parseInt(localStorage.getItem('pi-count') || '100');
  saved = Math.round(Math.max(100, Math.min(500, saved)) / 10) * 10;
  N = saved;
  document.getElementById('digit-slider').value = N;
  applyCount();
}

function updateCount(v) {
  N = parseInt(v);
  localStorage.setItem('pi-count', N);
  applyCount();
  initMode(currentMode);
}

function applyCount() {
  digits = PI_ALL.slice(0, N).split('');
  document.getElementById('count-display').textContent = N;
  document.getElementById('learn-total').textContent = N;
  document.getElementById('speed-total').textContent = N;
}

function sw(m) {
  currentMode = m;
  MODES.forEach(id => document.getElementById('m-' + id).style.display = id === m ? '' : 'none');
  document.querySelectorAll('.tab').forEach((t, i) => t.classList.toggle('active', MODES[i] === m));
  initMode(m);
}

function initMode(m) {
  if (m === 'learn')  learnRestart();
  if (m === 'gaps')   gNew();
  if (m === 'speed')  speedRestart();
  if (m === 'burst')  burstRestart();
}

function fmtT(ms)    { return (ms / 1000).toFixed(2); }
function getPB(k)    { return parseFloat(localStorage.getItem(k)) || null; }
function setPB(k, v) { localStorage.setItem(k, v); }

/* ── Shared grid helpers ── */
function buildGrid(id, digs, currentIdx) {
  const el = document.getElementById(id);
  el.innerHTML = '';
  digs.forEach((d, i) => {
    const t = document.createElement('div');
    t.className = 'dg ' + gridClass(i, currentIdx);
    t.id = id + '_' + i;
    t.textContent = d;
    el.appendChild(t);
  });
  gridScrollTo(id, currentIdx);
}

function gridClass(i, cur) {
  return i < cur ? 'done' : i === cur ? 'current' : 'future';
}

function advanceGrid(id, newIdx) {
  if (newIdx > 0) {
    const prev = document.getElementById(id + '_' + (newIdx - 1));
    if (prev) prev.className = 'dg done';
  }
  const cur = document.getElementById(id + '_' + newIdx);
  if (cur) { cur.className = 'dg current'; gridScrollTo(id, newIdx); }
}

function gridScrollTo(id, idx) {
  const el = document.getElementById(id + '_' + idx);
  if (el) el.scrollIntoView({ block: 'nearest' });
}

function markAllDone(id) {
  for (let i = 0; i < N; i++) {
    const t = document.getElementById(id + '_' + i);
    if (t) t.className = 'dg done';
  }
}

function buildCtxRow(id, idx, count = 8) {
  const el = document.getElementById(id);
  el.innerHTML = '';
  // show the `count` digits before idx as context chips
  const start = Math.max(0, idx - count);
  const label = document.createElement('span');
  label.className = 'ctx-pi-label';
  label.textContent = start === 0 ? 'π =' : '…';
  el.appendChild(label);
  const dot = document.createElement('span');
  dot.className = 'ctx-dot'; dot.textContent = '·';
  for (let i = start; i < idx; i++) {
    if (i === 1) { // decimal point goes after '3'
      el.appendChild(dot.cloneNode(true));
    }
    const d = document.createElement('div');
    d.className = 'ctx-d'; d.textContent = digits[i];
    el.appendChild(d);
  }
}

/* ── LEARN ── */
let learnIdx = 0, learnErrors = 0;

function learnRestart() {
  learnIdx = 0; learnErrors = 0;
  document.getElementById('learn-card').style.display = '';
  document.getElementById('learn-done').style.display = 'none';
  buildGrid('learn-grid', digits, 0);
  learnRender();
}

function learnRender() {
  advanceGrid('learn-grid', learnIdx);
  document.getElementById('learn-bar').style.width = (learnIdx / N * 100) + '%';
  document.getElementById('learn-cnt').textContent = learnIdx + ' / ' + N;
  document.getElementById('learn-pos').textContent = learnIdx + 1;
  buildCtxRow('learn-ctx', learnIdx);
  const qi = document.getElementById('learn-qi');
  qi.value = ''; qi.className = 'qi';
  document.getElementById('learn-fb').textContent = '';
  document.getElementById('learn-fb').className = 'fb';
  qi.focus();
}

function learnFinish() {
  markAllDone('learn-grid');
  document.getElementById('learn-bar').style.width = '100%';
  document.getElementById('learn-cnt').textContent = N + ' / ' + N;
  document.getElementById('learn-card').style.display = 'none';
  document.getElementById('learn-done').style.display = '';
  document.getElementById('learn-done-msg').textContent = 'You typed all ' + N + ' digits of π!';
  document.getElementById('learn-done-errs').innerHTML = learnErrors === 0
    ? '<span style="color:#a78bfa">Perfect — no hints needed!</span>'
    : learnErrors + ' hint' + (learnErrors !== 1 ? 's' : '') + ' used';
}

document.getElementById('learn-qi').addEventListener('input', function() {
  const v = this.value; this.value = '';
  if (!v) return;
  const exp = digits[learnIdx];
  if (v === exp) {
    this.className = 'qi ok';
    document.getElementById('learn-fb').textContent = 'Correct!';
    document.getElementById('learn-fb').className = 'fb ok';
    learnIdx++;
    if (learnIdx >= N) setTimeout(learnFinish, 420);
    else setTimeout(learnRender, 340);
  } else {
    learnErrors++;
    this.className = 'qi bad';
    document.getElementById('learn-fb').textContent = 'Hint: ' + exp;
    document.getElementById('learn-fb').className = 'fb bad';
    setTimeout(() => { this.className = 'qi'; this.focus(); }, 660);
  }
});

/* ── FILL GAPS ── */
let gDone = 0, gTotal = 0;

function gNew() {
  document.getElementById('g-done').style.display = 'none';
  gDone = 0;
  const numBlanks = Math.max(5, Math.min(40, Math.round(N * 0.15)));
  gTotal = numBlanks;
  const blanks = new Set(
    Array.from({length: N}, (_, i) => i).sort(() => Math.random() - 0.5).slice(0, numBlanks)
  );
  const grid = document.getElementById('g-grid');
  grid.innerHTML = '';
  digits.forEach((d, i) => {
    const t = document.createElement('div');
    if (blanks.has(i)) {
      t.className = 'dg blank';
      const inp = document.createElement('input');
      inp.maxLength = 1; inp.inputMode = 'numeric'; inp.autocomplete = 'off';
      inp.dataset.ans = d;
      inp.addEventListener('input', gCheck);
      t.appendChild(inp);
    } else {
      t.className = 'dg shown';
      t.textContent = d;
    }
    grid.appendChild(t);
  });
  document.getElementById('g-status').innerHTML = 'Fill <strong>' + numBlanks + '</strong> blanks';
  const first = grid.querySelector('input');
  if (first) first.focus();
}

function gCheck(e) {
  const inp = e.target, v = inp.value; inp.value = '';
  if (!v) return;
  if (v === inp.dataset.ans) {
    const tile = inp.parentElement;
    tile.innerHTML = '';
    tile.className = 'dg gok';
    tile.textContent = v;
    gDone++;
    document.getElementById('g-status').innerHTML = '<strong>' + gDone + '</strong> / ' + gTotal + ' filled';
    const next = document.querySelector('#g-grid input');
    if (next) next.focus();
    if (gDone >= gTotal) setTimeout(() => document.getElementById('g-done').style.display = '', 350);
  } else {
    inp.parentElement.className = 'dg gbad';
    setTimeout(() => { inp.parentElement.className = 'dg blank'; inp.focus(); }, 500);
  }
}

/* ── SPEED ── */
let speedIdx = 0, speedStart = null, speedErrors = 0, speedTick = null;

function speedRestart() {
  clearInterval(speedTick);
  speedIdx = 0; speedErrors = 0; speedStart = null;
  document.getElementById('speed-card').style.display = '';
  document.getElementById('speed-done').style.display = 'none';
  document.getElementById('speed-bar').style.width = '0%';
  document.getElementById('speed-cnt').textContent = '0 / ' + N;
  document.getElementById('speed-timer').textContent = '0.00';
  document.getElementById('speed-fb').textContent = '';
  document.getElementById('speed-fb').className = 'fb';
  const qi = document.getElementById('speed-qi');
  qi.value = ''; qi.className = 'qi';
  buildSpeedTape(0);
  const pb = getPB('pi-recite-pb-' + N);
  document.getElementById('speed-pb').innerHTML = pb ? 'Best: <strong>' + fmtT(pb) + 's</strong>' : 'No best yet';
  qi.focus();
}

// Only shows digits already typed — the current slot is a blank
function buildSpeedTape(idx) {
  const tape = document.getElementById('speed-tape');
  tape.innerHTML = '';
  const start = Math.max(0, idx - 12);
  for (let i = start; i <= Math.min(idx, N - 1); i++) {
    const d = document.createElement('div');
    d.className = 'tape-d ' + (i < idx ? 'past' : 'current');
    d.textContent = i < idx ? digits[i] : '?';
    tape.appendChild(d);
  }
}

document.getElementById('speed-qi').addEventListener('input', function() {
  const v = this.value; this.value = '';
  if (!v) return;
  if (!speedStart) {
    speedStart = performance.now();
    speedTick = setInterval(() => {
      document.getElementById('speed-timer').textContent = fmtT(performance.now() - speedStart);
    }, 50);
  }
  if (v === digits[speedIdx]) {
    this.className = 'qi ok'; speedIdx++;
    document.getElementById('speed-bar').style.width = (speedIdx / N * 100) + '%';
    document.getElementById('speed-cnt').textContent = speedIdx + ' / ' + N;
    document.getElementById('speed-fb').textContent = '';
    buildSpeedTape(speedIdx);
    if (speedIdx >= N) { setTimeout(speedFinish, 80); return; }
    setTimeout(() => { this.className = 'qi'; this.focus(); }, 120);
  } else {
    speedErrors++;
    this.className = 'qi bad';
    document.getElementById('speed-fb').textContent = 'Need: ' + digits[speedIdx];
    document.getElementById('speed-fb').className = 'fb bad';
    setTimeout(() => { this.className = 'qi'; this.focus(); }, 450);
  }
});

function speedFinish() {
  clearInterval(speedTick);
  const ms = performance.now() - speedStart;
  const key = 'pi-recite-pb-' + N;
  const pb = getPB(key), isNew = !pb || ms < pb;
  if (isNew) setPB(key, ms);
  document.getElementById('speed-card').style.display = 'none';
  document.getElementById('speed-done').style.display = '';
  document.getElementById('speed-done-title').textContent = isNew ? 'New best!' : 'Done!';
  document.getElementById('speed-done-title').style.color = isNew ? '#facc15' : '#a78bfa';
  document.getElementById('speed-done-time').textContent = fmtT(ms);
  document.getElementById('speed-done-errs').innerHTML = speedErrors === 0
    ? '<span style="color:#a78bfa">No errors!</span>'
    : speedErrors + ' error' + (speedErrors !== 1 ? 's' : '');
  document.getElementById('speed-done-pb').innerHTML = isNew
    ? '<span class="new-pb">New personal best!</span>'
    : 'Best: <strong>' + fmtT(pb) + 's</strong>';
}

/* ── BURST ── */
const BURST_CTX = 6;
let burstRound = 0, burstCorrect = 0, burstErrors = 0;
let burstQuestions = [], burstStart = null, burstTick = null;

function burstRestart() {
  clearInterval(burstTick);
  burstRound = 0; burstCorrect = 0; burstErrors = 0; burstStart = null;
  // Positions 6..N-1, so every question has 6 digits of context before it
  burstQuestions = Array.from({length: N - BURST_CTX}, (_, i) => i + BURST_CTX)
    .sort(() => Math.random() - 0.5)
    .slice(0, 10);
  document.getElementById('burst-card').style.display = '';
  document.getElementById('burst-done').style.display = 'none';
  document.getElementById('burst-timer').textContent = '0.00';
  document.getElementById('burst-score-live').textContent = '0';
  const qi = document.getElementById('burst-qi');
  qi.value = ''; qi.className = 'qi';
  document.getElementById('burst-fb').textContent = '';
  document.getElementById('burst-fb').className = 'fb';
  burstRenderRound();
  qi.focus();
}

function burstRenderRound() {
  const pos = burstQuestions[burstRound];
  document.getElementById('burst-r').textContent = burstRound + 1;
  buildCtxRow('burst-ctx', pos, BURST_CTX);
  const qi = document.getElementById('burst-qi');
  qi.value = ''; qi.className = 'qi';
  document.getElementById('burst-fb').textContent = '';
  document.getElementById('burst-fb').className = 'fb';
  qi.focus();
}

document.getElementById('burst-qi').addEventListener('input', function() {
  const v = this.value; this.value = '';
  if (!v) return;
  if (!burstStart) {
    burstStart = performance.now();
    burstTick = setInterval(() => {
      document.getElementById('burst-timer').textContent = fmtT(performance.now() - burstStart);
    }, 50);
  }
  const pos = burstQuestions[burstRound];
  const exp = digits[pos];
  if (v === exp) {
    burstCorrect++;
    this.className = 'qi ok';
    document.getElementById('burst-fb').textContent = 'Yes!';
    document.getElementById('burst-fb').className = 'fb ok';
    document.getElementById('burst-score-live').textContent = burstCorrect;
  } else {
    burstErrors++;
    this.className = 'qi bad';
    document.getElementById('burst-fb').textContent = 'Answer: ' + exp;
    document.getElementById('burst-fb').className = 'fb bad';
  }
  burstRound++;
  if (burstRound >= 10) { setTimeout(burstFinish, v === exp ? 400 : 700); return; }
  setTimeout(burstRenderRound, v === exp ? 380 : 680);
});

function burstFinish() {
  clearInterval(burstTick);
  const ms = performance.now() - burstStart;
  document.getElementById('burst-card').style.display = 'none';
  document.getElementById('burst-done').style.display = '';
  const perfect = burstCorrect === 10;
  document.getElementById('burst-done-title').textContent = perfect ? 'Perfect!' : 'Burst done!';
  document.getElementById('burst-done-title').style.color = perfect ? '#facc15' : '#a78bfa';
  document.getElementById('burst-done-score').textContent = burstCorrect;
  document.getElementById('burst-done-time').textContent = fmtT(ms);
  document.getElementById('burst-done-errs').innerHTML = burstErrors === 0
    ? '<span style="color:#a78bfa">No errors!</span>'
    : burstErrors + ' miss' + (burstErrors !== 1 ? 'es' : '');
}

/* ── INIT ── */
initCount();
learnRestart();
