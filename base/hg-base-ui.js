/* High Ground: Base Battle screen. Resource strip, training cards, building queues, rally point, score, setup and result sheets,
   and the base buildings. The page hands over its own functions in one object (K); campaign battles never run any of this. */
(function () {
'use strict';
window.HG_BASE_UI = function (K) {
const { SIM, HGV, LEVELS, T, THREE, $, TEAM, vis, selU, snd } = K, RULES = window.HG_BASE_RULES;
if (!RULES || !window.HG_BASE) return;
const E = window.HG_BASE(SIM, RULES), { SHARED: H, ERAS, MAPS, FIELD, NATIONS } = RULES, LV = RULES.LEVELS, KINDS = ['bar', 'fac', 'dep'];
const ERANAME = { rome: 'Roman', med: 'Knights', nap: 'Napoleonic', ww: 'WWII' }, hyp = Math.hypot;
let cfg = { map: 'ridge', level: 'medium', nat: 'fr' }; try { Object.assign(cfg, JSON.parse(localStorage.getItem('high-ground-base') || '{}')); } catch (e) {}
if (!MAPS[cfg.map]) cfg.map = 'ridge'; if (!LV[cfg.level]) cfg.level = 'medium';
const keep = () => { try { localStorage.setItem('high-ground-base', JSON.stringify(cfg)); } catch (e) {} };
const on = () => !!(K.battle && K.battle.L && K.battle.L.base && K.battle.eco);
let rally = false, qSig = '', tSig = '', hT = 0, marks = null;

/* ---------- Look ---------- */
const css = document.createElement('style'); css.textContent = `
#bEco,#bScore,#bQ,#btnRally{display:none}
body.bm #bEco{display:flex}body.bm #bScore{display:block}body.bm #bQ{display:flex}body.bm #btnRally{display:block}
body.bm #cap,body.bm #resBox,body.bm #styBar,body.bm .strip .chipbox:has(#hudSupply){display:none!important}
#bEco{gap:0;min-height:40px;padding:0 4px;background:var(--panel);border:1px solid var(--line);border-radius:10px;align-items:center;pointer-events:none}
#bEco .r{display:flex;align-items:center;gap:6px;padding:0 9px;white-space:nowrap}#bEco .r+.r{border-left:1px solid var(--line)}
#bEco .num{font-size:19px;min-width:2.1ch}#bEco small{font-family:var(--display);font-weight:700;font-size:12px;color:var(--good);min-width:3.4ch}
#bEco small.neg{color:var(--red)}#bEco .full .num{color:var(--red)}#bEco .low .num{color:var(--red)}
.bi{width:13px;height:13px;flex:none;vertical-align:-2px}.bi0{color:#e8dcc0}.bi1{color:var(--steel)}.bi2{color:var(--brass)}
#bScore{align-self:center;width:min(300px,64vw);margin:6px auto 0;background:var(--panel);border:1px solid var(--line);border-radius:10px;padding:5px 10px 7px;pointer-events:none}
#bScore .t{display:flex;justify-content:space-between;gap:8px;font-family:var(--display);font-weight:700;font-size:13px;letter-spacing:.04em}
#bScore .t b{font-size:16px;line-height:1;font-variant-numeric:tabular-nums}#bScore .t b:first-child{color:var(--good)}#bScore .t b:last-child{color:var(--red)}
#bScore .bar{position:relative;height:6px;border-radius:6px;background:#0a1a23;margin-top:4px;overflow:hidden}#bScore .bar i{position:absolute;top:0;bottom:0}#bScore .bar::after{content:'';position:absolute;left:50%;top:0;bottom:0;width:2px;margin-left:-1px;background:var(--text)}
#bsA{font-size:11px;line-height:1.2;color:var(--muted);text-align:center;margin-top:4px}#bsA.lit{color:var(--brass)}
#bQ{gap:5px;flex-wrap:wrap;pointer-events:none}
.bq{display:flex;align-items:center;gap:4px;height:36px;padding:0 5px 0 10px;background:var(--panel);border:1px solid var(--line);border-radius:8px;pointer-events:auto}
.bq.hit{border-color:var(--brass)}.bq>b{font-family:var(--display);font-weight:700;font-size:13px;letter-spacing:.05em;text-transform:uppercase;margin-right:3px;white-space:nowrap}
.bq em{font-style:normal;font-size:12px;color:var(--muted);white-space:nowrap;padding-right:4px}.bq em.w{color:var(--brass)}
.bq button{position:relative;width:28px;height:28px;border-radius:6px;background:var(--ink2);display:grid;place-items:center;overflow:hidden}
.bq button svg{width:16px;height:16px}.bq button.cur{width:34px;background:#24475a}.bq button.cur i{position:absolute;left:0;bottom:0;height:4px;background:var(--good)}
.bq button.rep{color:var(--muted);font-size:15px;background:none}.bq button.rep.on{color:var(--on-brass);background:var(--brass)}
.bq .pg{width:56px;height:5px;border-radius:5px;background:#0a1a23;overflow:hidden;margin-right:5px}.bq .pg i{display:block;height:100%;background:var(--brass)}
body.bm .card .ct{display:flex;gap:6px;color:var(--text);padding-right:18px}body.bm .card .ct span{display:inline-flex;align-items:center;gap:2px}body.bm .card .ct .bi{position:static;width:10px;height:10px}
body.bm .card .ct .no{color:var(--red)}body.bm .card .ct .up{color:var(--brass)}body.bm .card{min-width:66px;padding-left:7px;padding-right:7px}body.bm #tray{gap:4px}body.bm .card .nm{font-size:12.5px;letter-spacing:.01em}body.bm .card.bld svg:not(.bi){display:none}body.bm .card.bld .ct{padding-right:0}body.bm .card .ct{gap:4px}body.bm .card.bld{background:#24333a;border-color:#4a6676}body.bm .card.bld.first{margin-left:7px}
.bsay{margin:-4px 0 2px!important;font-size:13px}
.bfrm{display:inline-flex;gap:3px}.bfrm .ord{display:inline-flex;align-items:center;gap:5px}.bfrm .cur{color:var(--brass)}.bfrm .set{background:var(--brass);color:var(--on-brass)}
#btnRally.on{background:var(--brass);color:var(--on-brass)}
.bseg{display:flex;gap:4px;flex-wrap:wrap}.bseg button{flex:1 1 auto;min-height:38px;padding:0 12px;border-radius:8px;background:var(--ink2);border:1px solid var(--line);font-family:var(--display);font-weight:700;font-size:15px;letter-spacing:.04em}
.bseg button.on{background:var(--brass);border-color:var(--brass);color:var(--on-brass)}
.btab{width:100%;border-collapse:collapse;font-size:13px}.btab td{padding:4px 0;border-top:1px solid var(--line)}.btab td:nth-child(n+2),.btab th:nth-child(n+2){text-align:right;font-variant-numeric:tabular-nums}.btab th{font-size:11px;color:var(--muted);text-align:left;padding-bottom:3px}
@media (max-width:900px){#bEco .lbl{display:none}body.bm .top{gap:4px}#bEco .r{padding:0 5px;gap:4px}#bEco .num{font-size:16px}#bEco small{font-size:11px}#bScore{width:min(230px,44vw);padding:3px 8px 5px;margin-top:4px}.bq{height:32px;padding-left:7px}.bq>b{font-size:12px}body.bm #orders .ord{min-height:32px;padding:0 9px;font-size:13px}}
@media (max-height:480px){body.bm #hint{display:none}}`;
document.head.appendChild(css);
const RI = i => '<svg class="bi bi' + i + '" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">' + (i === 0 ? '<circle cx="8" cy="4" r="3"/><path d="M2.500 15c0-5 2.500-7 5.500-7s5.500 2 5.500 7z"/>' : i === 1 ? '<path d="M4 4h8l3 9H1z"/>' : K.ERA === 'ww' ? '<path d="M8 1c3 4 5 6.500 5 9a5 5 0 0 1-10 0c0-2.500 2-5 5-9z"/>' : '<path d="M7.200 15V1h1.600v14zM8 4.500C5.500 4.500 4 3.200 4 1.200c2.500 0 4 1.300 4 3.300zm0 4C5.500 8.500 4 7.200 4 5.200c2.500 0 4 1.300 4 3.300zm0 4c-2.500 0-4-1.300-4-3.300 2.500 0 4 1.300 4 3.300zm0-8c2.500 0 4-1.300 4-3.300-2.500 0-4 1.300-4 3.300zm0 4c2.500 0 4-1.300 4-3.300-2.500 0-4 1.300-4 3.300zm0 4c2.500 0 4-1.300 4-3.300-2.500 0-4 1.300-4 3.300z"/>') + '</svg>';
const BI = { bar: '<path d="M2 11L12 4l10 7v9H2z"/><rect x="10" y="13" width="4" height="7" fill="#15262f"/>', fac: '<path d="M2 20V9l6 4V9l6 4V4h3v5l5 4v7z"/>', dep: '<rect x="3" y="11" width="8" height="8"/><rect x="13" y="11" width="8" height="8"/><rect x="8" y="3" width="8" height="7"/>', hq: '<path d="M5 2h2v20H5zM8 3h12l-3 4 3 4H8z"/>' };
const icon = k => K.svg(k);
const bsvg = k => '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">' + BI[k] + '</svg>';
const el = (tag, id, html) => { const e = document.createElement(tag); e.id = id; if (html) e.innerHTML = html; return e; };
const eco = el('div', 'bEco'), score = el('div', 'bScore', '<div class="t"><b id="bsP">0</b><span id="bsR"></span><b id="bsE">0</b></div><div class="bar"><i id="bsF"></i></div><div id="bsA" title="Keep three different kinds of troops close together: they deal 15% more damage and take 15% less"></div>'), qBar = el('div', 'bQ'), bR = el('button', 'btnRally', 'Rally'), setup = el('div', 'bSetup');
const top = document.querySelector('#hud .top'); top.insertBefore(eco, top.children[1]); top.parentNode.insertBefore(score, top.nextSibling);
const tr = document.querySelector('#hud .trayrow'); tr.parentNode.insertBefore(qBar, tr); bR.className = 'btn ghost sm'; bR.setAttribute('aria-label', 'Set where new troops gather'); document.querySelector('#hud .acts').appendChild(bR);
setup.className = 'modal'; setup.hidden = true; document.body.appendChild(setup);
const mb = el('button', 'mBase', 'Base battle'); mb.className = 'ib on'; document.querySelector('.mapbar').insertBefore(mb, $('mSet')); mb.onclick = () => openSetup();

/** a troop's name for the nation you lead (playing the British, line infantry are Redcoats) */
const tn = k => { const F = SIM.FAC, b = K.battle, s = b && b.facSide ? b.facSide('P') : 'P'; return (F && F[s] && F[s].troops && F[s].troops[k]) || T[k].name; };
/* ---------- Setup ---------- */
let from0 = null;
function openSetup() {
  if (setup.hidden) from0 = K.CAMP || K.ERA; if (K.CAMP === 'scifi') K.setEra('ww'); K.initAudio(); if (!ERANAME[K.ERA]) K.setEra('med'); /* the samurai have no base battle: open on the knights */ const era = K.ERA, row = (name, key, list, cur) => '<div><div class="k">' + name + '</div><div class="bseg" role="group" aria-label="' + name + '">' + list.map(([k, t]) => '<button data-g="' + key + '" data-v="' + k + '"' + (k === cur ? ' class="on" aria-pressed="true"' : '') + '>' + t + '</button>').join('') + '</div></div>';
  setup.innerHTML = '<div class="sheet"><h2>Base battle</h2><p class="sub">Put up buildings, train an army and take the ridge. Hold it until you lead by ' + H.score.lead + ' points, or destroy the enemy headquarters.</p>' +
    row('Era', 'era', Object.entries(ERANAME), era) + row('Ground', 'map', Object.entries(MAPS).map(([k, m]) => [k, m.name]), cfg.map) + (NATIONS[era] ? row('You lead', 'nat', Object.entries(NATIONS[era]).map(([k, n]) => [k, n.name]), NATIONS[era][cfg.nat] ? cfg.nat : Object.keys(NATIONS[era])[0]) + '<p class="sub bsay">' + (NATIONS[era][cfg.nat] || Object.values(NATIONS[era])[0]).say + '</p>' : '') + row('Enemy general', 'level', Object.entries(LV).map(([k, m]) => [k, m.name]), cfg.level) +
    '<p class="sub">At every level the enemy pays the same prices and earns the same income as you. A harder general just plays better.</p><div class="go"><button class="btn ghost" id="bsBack">Back</button><button class="btn" id="bsGo">Start battle</button></div></div>';
  setup.hidden = false;
  setup.querySelectorAll('[data-g]').forEach(b => b.onclick = () => { const g = b.dataset.g, v = b.dataset.v; if (g === 'era') K.setEra(v); else { cfg[g] = v; keep(); } openSetup(); });
  $('bsBack').onclick = () => { setup.hidden = true; if (from0 && from0 !== (K.CAMP || K.ERA)) K.setEra(from0); }; $('bsGo').onclick = () => { setup.hidden = true; LEVELS.base = E.makeLevel(K.ERA, cfg.map, cfg.level, cfg.nat); K.startLevel('base'); };
}

/* ---------- Starting and leaving ---------- */
const start0 = K.startLevel, map0 = K.showMap, result0 = K.showResult, tray0 = K.renderTray, hud0 = K.updateHud, tap0 = K.tapAt, vis0 = K.makeVis;
K.startLevel = function (i) {
  if (i !== 'base') { leave(); return start0(i); }
  if (!LEVELS.base || LEVELS.base.era !== K.ERA) LEVELS.base = E.makeLevel(K.ERA, cfg.map, cfg.level, cfg.nat);
  if (K.swapSides) K.swapSides(LEVELS.base.nat && LEVELS.base.nat.P === 'br'); /* the British wear red: your army takes their uniform and flag */
  start0(i); const L = LEVELS.base, b0 = K.battle; if (!b0 || b0.L !== L || b0.eco) return; /* still loading the art: the page calls this again when it is ready */
  const b = new E.BaseBattle(L, (Date.now() & 0xffff) + 1); b.idx = 'base'; b.general = new E.General(b, 'E', L.level); b.phase = 'battle'; b.supply = 1e9; K.battle = b;
  b.onSpawn = u => { if (u.side === 'P') { snd('place', u.x, u.z); K.ringFx(u.x, u.z, 1.8, 0x5fd07a, K.clock, .9, false); } }; b.onHorn = () => snd('charge');
  if (HGV.on && HGV.ready) for (const s of ['P', 'E']) for (const k of L.units) K.preQ.push([k, s, b]);
  document.body.classList.add('bm'); rally = false; qSig = tSig = ''; hT = 0; bR.classList.remove('on'); K.paintZone(null); placeMarks(); K.endIntro();
  $('hudMode').className = 'pill grand'; $('hudMode').textContent = LV[L.level].name; $('hudName').textContent = (b.nat.P ? b.nat.P.name + ' v ' + b.nat.E.name + ', ' : '') + L.name; K.renderTray(); tick(1, true);
  K.hint('Tap a troop card to train it. Press Rally, then tap the ground, to choose where new troops gather. Three different troops side by side fight much better than three of a kind.');
};
K.showMap = function () { leave(); map0(); };
function leave() { if (K.swapSides) K.swapSides(false); document.body.classList.remove('bm'); rally = false; setup.hidden = true; if (marks) { K.scene.remove(marks.g); marks = null; } }

/* ---------- Training cards ---------- */
const coins = (c, r, up) => c.map((v, i) => v ? '<span class="' + (r && r[i] < v ? 'no' : up ? 'up' : '') + '">' + RI(i) + v + '</span>' : '').join('');
K.renderTray = function () {
  if (!on()) return tray0();
  const b = K.battle, R = b.R, t = $('tray'), keepX = t.scrollLeft;
  t.innerHTML = Object.keys(R.units).map(k => '<button class="card" data-kind="unit" data-k="' + k + '">' + icon(k) + '<span class="nm">' + tn(k) + '</span><span class="ct"></span><span class="cdn" hidden></span></button>').join('') +
    KINDS.map((k, i) => '<button class="card bld' + (i ? '' : ' first') + '" data-kind="unit" data-b="' + k + '" data-k="' + E.BT[k] + '">' + bsvg(k) + '<span class="nm">' + R.names[k] + '</span><span class="ct"></span><span class="cdn" hidden></span></button>').join('');
  t.querySelectorAll('.card').forEach(c => c.onclick = () => { const bk = c.dataset.b, r = bk ? b.build('P', bk) : b.train('P', c.dataset.k); if (typeof r === 'string') K.toast(r + '.', 1); else { snd('place'); hT = 0; if (bk) K.logMsg('Building a ' + R.names[bk] + '.'); } });
  $('btnStart').hidden = $('btnUndo').hidden = true; t.scrollLeft = keepX; tSig = ''; K.trayCue();
};
function cards() {
  const b = K.battle, R = b.R, res = b.eco.P.res, busy = b.plotsOf('P').some(q => !q.up); let sig = '';
  const rows = [...$('tray').querySelectorAll('.card')].map(c => { const bk = c.dataset.b, k = c.dataset.k, p = bk ? b.buildPrice('P', bk) : b.price('P', k), up = !bk && b.surcharge('P', k) > 1; let no = '';
    if (bk) { if (b.plotsOf('P', bk).length >= H.max[bk]) no = 'Max'; else if (b.eco.P.plots.every(Boolean)) no = 'No plot'; } else if (R.units[k].from === 'fac' && !b.plotsOf('P', 'fac').some(q => q.up)) no = 'no';
    const s = p.join() + p.map((v, i) => res[i] < v ? 1 : 0).join('') + no + up + (bk && busy); sig += s + '|'; return [c, p, up, no, bk]; });
  if (sig === tSig) return; tSig = sig;
  for (const [c, p, up, no, bk] of rows) { c.querySelector('.ct').innerHTML = no && no !== 'no' ? no : coins(p, res, up); c.dataset.no = no || (bk && busy) ? 1 : ''; const n = bk ? R.names[bk] : tn(c.dataset.k); c.setAttribute('aria-label', (bk ? 'Build ' : 'Train ') + n + ', ' + p.map((v, i) => v ? v + ' ' + R.res[i] : '').filter(Boolean).join(', ') + (no === 'no' ? '. Needs a ' + R.names.fac : '')); c.title = bk ? n : T[c.dataset.k].blurb + (up ? ' The more you have, the more the next one costs.' : ''); }
}

/* ---------- Resource strip, score and queues ---------- */
const sgn = v => (v >= 0 ? '+' : '−') + Math.abs(Math.round(v));
function strip() {
  const b = K.battle, R = b.R, e = b.eco.P, f = b.eco.E, rg = b.points[0];
  if (!eco.firstChild || eco.dataset.era !== b.era) { eco.dataset.era = b.era; eco.innerHTML = [0, 1, 2].map(i => '<div class="r" title="' + R.res[i] + '" aria-label="' + R.res[i] + '">' + RI(i) + '<span class="num"></span><small></small></div>').join('') + '<div class="r" title="Army slots used"><span class="lbl">Army</span><span class="num"></span><small></small></div>'; }
  const c = eco.children; for (let i = 0; i < 3; i++) { c[i].children[1].textContent = Math.floor(e.res[i]); c[i].children[2].textContent = sgn(e.net[i]); c[i].children[2].className = e.net[i] < 0 ? 'neg' : ''; c[i].classList.toggle('full', e.res[i] >= e.cap[i] - .5); }
  c[3].children[1].textContent = e.used + '/' + R.pop; c[3].children[2].textContent = e.upkeep ? '−' + e.upkeep : ''; c[3].children[2].className = 'neg'; c[3].title = e.used + ' of ' + R.pop + ' army slots. The first ' + e.freeSlots + ' are free, the rest cost upkeep.';
  $('bsP').textContent = Math.floor(e.score); $('bsE').textContent = Math.floor(f.score); const left = H.score.from - b.t;
  $('bsR').textContent = rg.contested ? 'Ridge contested' : rg.owner === 'P' ? (left > 0 ? 'Yours. Scores in ' + Math.ceil(left) : 'You hold the ridge') : rg.owner === 'E' ? 'Enemy holds the ridge' : 'Ridge is open';
  const d = Math.max(-1, Math.min(1, (e.score - f.score) / H.score.lead)), s = $('bsF').style; s.left = d >= 0 ? '50%' : 50 + d * 50 + '%'; s.width = Math.abs(d) * 50 + '%'; s.background = d >= 0 ? 'var(--good)' : 'var(--red)';
}
function lineName(b, p, l) { const n = p.k === 'hq' ? b.R.names.hq : b.R.names[p.k], same = l.filter(q => q.k === p.k); return same.length > 1 ? n + ' ' + (same.indexOf(p) + 1) : n; }
function queues() {
  const b = K.battle, e = b.eco.P, l = b.producers('P').concat(b.plotsOf('P', 'dep').filter(p => !p.up)), sig = l.map(p => [p.k, p.i, p.up, p.cur && p.cur.k, p.queue.join(), p.repeat, p.wait, p.id === pick].join(':')).join('|');
  if (sig !== qSig) { qSig = sig;
    qBar.innerHTML = l.map((p, n) => { const nm = lineName(b, p, l), work = p.k !== 'hq' && !p.up; if (work) return '<div class="bq" data-n="' + n + '"><b>' + nm + '</b><div class="pg"><i></i></div></div>';
      return '<div class="bq' + (p.id && p.id === pick ? ' hit' : '') + '" data-n="' + n + '"><b>' + nm + '</b>' + (p.cur ? '<button class="cur" data-x="cur" title="Cancel, 75% back" aria-label="Training ' + tn(p.cur.k) + '. Press to cancel.">' + icon(p.cur.k) + '<i></i></button>' : '') +
        p.queue.map((k, i) => '<button data-x="' + i + '" title="Remove from the queue" aria-label="' + tn(k) + ' waiting. Press to remove.">' + icon(k) + '</button>').join('') + (p.wait ? '<em class="w">' + (p.wait === 'army limit' ? 'Army is full' : 'Needs ' + p.wait) + '</em>' : !p.cur && !p.queue.length ? '<em>Idle</em>' : '') +
        '<button class="rep' + (p.repeat ? ' on' : '') + '" data-x="rep" aria-pressed="' + !!p.repeat + '" title="Keep training the same troop" aria-label="Repeat">&#8635;</button></div>'; }).join('');
    qBar.querySelectorAll('.bq').forEach(q => { const p = l[+q.dataset.n]; q.querySelectorAll('[data-x]').forEach(x => x.onclick = () => { const v = x.dataset.x;
      if (v === 'rep') { const k = p.repeat ? null : p.cur ? p.cur.k : p.queue[0] || p.last; if (!p.repeat && !k) { K.toast('Train something here first, then press repeat.', 1); return; } b.setRepeat(p, k); } else b.cancel('P', p, v === 'cur' ? 'cur' : +v); snd('place'); hT = 0; }); });
  }
  l.forEach((p, n) => { const q = qBar.children[n], i = q && q.querySelector('i'); if (!i) return; i.style.width = (p.cur ? 1 - Math.max(0, p.cur.left) / p.cur.total : p.up ? 0 : 1 - p.left / p.total) * 100 + '%'; });
}
let pick = 0, pickT = 0;
function tick(dt, now) { hT -= dt; if (hT > 0 && !now) return; hT = .12; if (pick && (pickT -= .12) <= 0) pick = 0; strip(); cards(); queues(); owners(); }
K.updateHud = function (dt) {
  if (!on()) return hud0(dt); const b = K.battle; b.supply = 1e9; hud0(dt); $('tray').querySelectorAll('.card').forEach(c => c.classList.toggle('off', !!c.dataset.no)); tick(dt);
  badges(); forms();
  for (const u of b.units) if (u.bld && u.alive) { const v = vis.get(u.id); if (!v) continue; const p = b.eco[u.side].plots.find(q => q && q.id === u.id), k = p && !p.up ? .25 + .75 * (1 - p.left / p.total) : 1; if (v.hgk !== k) { v.hgk = k; v.body.scale.y = k; } }
};
/* a gold badge over your squads while three different troops stand together */
let badgeM = null; function badges() {
  const b = K.battle; if (!badgeM) { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); x.fillStyle = '#0f1c24'; x.beginPath(); x.arc(32, 32, 30, 0, 7); x.fill(); x.fillStyle = '#f0c56a'; for (const [px, py] of [[32, 19], [20, 41], [44, 41]]) { x.beginPath(); x.arc(px, py, 9, 0, 7); x.fill(); } badgeM = new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthTest: false, transparent: true, sizeAttenuation: false }); }
  let n = 0, all = 0; for (const u of b.units) { if (u.side !== 'P' || u.bld || !u.alive) continue; all++; if (u.arms) n++; const v = vis.get(u.id); if (!v) continue; if (u.arms && !v.badge) { v.badge = new THREE.Sprite(badgeM); v.badge.renderOrder = 12; v.g.add(v.badge); } if (v.badge) { v.badge.visible = !!u.arms; v.badge.scale.set(.02, .02, 1); v.badge.position.y = u.type === 'cav' ? 4.9 : 4; } }
  const t = $('bsA'), pc = Math.round((H.arms.dmg - 1) * 100), s = !all ? '' : n ? n + ' of ' + all + ' squads mixed: +' + pc + '% damage' : 'Mix three kinds of troops for +' + pc + '% damage'; if (t.textContent !== s) { t.textContent = s; t.classList.toggle('lit', n > 0); }
}
/* Napoleon only: with squads selected, the orders bar also offers the three drills. Nobody has to use it, squads drill themselves. */
const FI = { line: ['Line', '<rect x="1" y="6" width="22" height="5" rx="1"/>', 'Line: every musket fires'], column: ['March', '<rect x="9" y="1" width="6" height="15" rx="1"/>', 'March: fast, half firepower, easy for cannon to hit'], square: ['Square', '<path d="M5 2h14v13H5z" fill="none" stroke="currentColor" stroke-width="3.5"/>', 'Square: cavalry breaks on it, but it is slow and cannon tear it up'] };
function forms() {
  const b = K.battle, o = $('orders'); if (!b.R.forms || !selU.size) return; const us = [...selU].map(i => b.by.get(i)).filter(u => u && u.alive && u.side === 'P' && (u.type === 'rifle' || u.type === 'assault')); let f = o.querySelector('.bfrm'); if (!us.length) { if (f) f.remove(); return; }
  if (!f) { f = document.createElement('span'); f.className = 'bfrm'; f.setAttribute('role', 'group'); f.setAttribute('aria-label', 'Formation'); f.innerHTML = Object.entries(FI).map(([k, v]) => '<button class="ord cmd" data-bf="' + k + '" title="' + v[2] + '"><svg viewBox="0 0 24 17" width="20" height="14" fill="currentColor" aria-hidden="true">' + v[1] + '</svg>' + v[0] + '</button>').join(''); const d = o.querySelector('[data-c="clear"]'); o.insertBefore(f, d);
    f.querySelectorAll('button').forEach(x => x.onclick = () => { const k = x.dataset.bf, q = [...selU].map(i => b.by.get(i)).filter(u => u && u.alive && u.side === 'P' && (u.type === 'rifle' || u.type === 'assault')), off = q.every(u => u.formSet && u.form === k); for (const u of q) if (off) u.formSet = false; else { b.setForm(u, k); u.formSet = true; } snd('place'); K.logMsg(off ? 'They choose their own formation again.' : FI[k][0] + ' it is, until you press it again.'); }); }
  f.querySelectorAll('button').forEach(x => { const on = us.every(u => u.form === x.dataset.bf), set = on && us.every(u => u.formSet); x.classList.toggle('cur', on); x.classList.toggle('set', set); x.setAttribute('aria-pressed', set); });
}

/* ---------- Rally point and taps ---------- */
bR.onclick = () => { if (!on()) return; rally = !rally; bR.classList.toggle('on', rally); if (rally) K.hint('Tap the ground where new troops should gather.'); };
K.tapAt = function (p, own, cx, cy) {
  if (!on()) return tap0(p, own, cx, cy); const b = K.battle;
  if (rally) { if (p) { b.setRally('P', p.x, p.z); rally = false; bR.classList.remove('on'); placeRally(); snd('place'); K.ringFx(p.x, p.z, 2.4, 0x5fd07a, K.clock, 1.1, false); K.logMsg('New troops will gather here.'); } return; }
  if (own && own.bld) { if (!selU.size) { pick = own.id; pickT = 3; hT = 0; if (own.bld === 'dep') K.logMsg(b.R.names.dep + ': more income, storage and free army slots.'); return; } own = null; }
  tap0(p, own, cx, cy);
};
addEventListener('keydown', e => { if (!on() || K.screen !== 'game' || e.metaKey || e.ctrlKey || e.altKey) return; if (e.key === 'Escape' && rally) bR.click(); else if (e.key.toLowerCase() === 'g') bR.click(); });
const COL = { P: 0x7fb2ff, E: 0xff6b55, n: 0xe9e2cf };
/** a ring that lies on the ground, however steep it is */
function ring(x, z, r, w) { const n = 72, P = [], I = []; for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2; for (const q of [r - w, r]) { const px = x + Math.cos(a) * q, pz = z + Math.sin(a) * q; P.push(px, K.curH(px, pz) + .32, pz); } if (i < n) { const j = i * 2; I.push(j, j + 1, j + 2, j + 1, j + 3, j + 2); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); return new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: COL.n, transparent: true, opacity: .55, depthWrite: false, side: THREE.DoubleSide })); }
function pole(h) { const m = new THREE.Mesh(new THREE.CylinderGeometry(.07, .09, h, 8), K.mat(0x5a4630)); m.position.y = h / 2; m.castShadow = true; const g = new THREE.Group(); g.add(m); return g; }
function placeMarks() {
  if (marks) K.scene.remove(marks.g); const b = K.battle, g = new THREE.Group(); marks = { g, pts: [], b };
  for (const p of b.points) { const r = ring(p.x, p.z, p.r, .3), q = pole(5.2); q.position.set(p.x, K.curH(p.x, p.z), p.z); let fl = null; if (!HGV.on) { fl = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.1), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })); fl.position.set(1, 4.6, 0); q.add(fl); } g.add(r, q); marks.pts.push({ p, r, q, fl }); }
  const rg = pole(3.4), cl = new THREE.Mesh(new THREE.ConeGeometry(.5, 1.5, 4), new THREE.MeshBasicMaterial({ color: 0x5fd07a })); cl.rotation.z = -Math.PI / 2; cl.position.set(.8, 3, 0); rg.add(cl); g.add(rg); marks.rally = rg; K.scene.add(g); placeRally();
}
function placeRally() { const r = K.battle.eco.P.rally; marks.rally.position.set(r.x, K.curH(r.x, r.z), r.z); }
function owners() { if (!marks || marks.b !== K.battle) return; for (const m of marks.pts) { const o = m.p.contested ? 'n' : m.p.owner || 'n'; m.r.material.color.setHex(COL[o]); m.r.material.opacity = m.p.contested ? .3 + .4 * Math.abs(Math.sin(K.clock * 5)) : .6; if (m.fl) { m.fl.visible = !!m.p.owner; m.fl.material.color.setHex(COL[m.p.owner || 'n']); } } }
/* captured points fly the holder's real flag */
if (HGV.on && HGV.unitsBegin) { const ub = HGV.unitsBegin; HGV.unitsBegin = function () { if (on() && marks && HGV.poles) for (const m of marks.pts) if (m.p.owner) HGV.poles.push([m.p.x, m.q.position.y + 4.1, m.p.z, m.p.owner, 1.1]); return ub.apply(this, arguments); }; }

/* ---------- Buildings ---------- */
const prismG = (() => { const a = [-.5, 0, .5], b = [.5, 0, .5], c = [0, 1, .5], d = [-.5, 0, -.5], e = [.5, 0, -.5], f = [0, 1, -.5], P = [].concat(a, b, c, e, d, f, a, c, f, a, f, d, b, e, f, b, f, c), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(P.length / 3 * 2).fill(0), 2)); g.computeVertexNormals(); return g; })();
const PALB = {
  ww: { wall: 0x8c8466, roof: 0x4f5a3e, trim: 0x3a3f36, door: 0x3b3022, glass: 0x9fb4b8 }, rome: { wall: 0xd8c9a6, roof: 0xa2553a, trim: 0x7a5a3c, door: 0x4a3322, glass: 0x3a2d22 },
  med: { wall: 0xb7a98a, roof: 0x9c8346, trim: 0x5b432c, door: 0x3f2d1d, glass: 0x2d241b }, nap: { wall: 0xd9d3c3, roof: 0x515a66, trim: 0x8a7a5e, door: 0x47382a, glass: 0x6d7f88 } };
const cache = {};
function model(k, s) {
  const key = K.ERA + k + s; if (cache[key]) return cache[key]; const g = new THREE.Group(), p = PALB[K.ERA] || PALB.ww, tc = TEAM[s], ww = K.ERA === 'ww', med = K.ERA === 'med', nap = K.ERA === 'nap';
  const m = (geo, c, sx, sy, sz, x, y, z, rx, ry, rz) => { const q = new THREE.Mesh(typeof geo === 'string' ? K.G[geo] : geo, K.mat(c)); q.scale.set(sx, sy, sz); q.position.set(x, y, z); q.rotation.set(rx || 0, ry || 0, rz || 0); g.add(q); return q; };
  const roof = (c, w, h, l, x, y, z, ry) => m(prismG, c, w, h, l, x, y, z, 0, ry || 0, 0), box = (c, w, h, l, x, y, z, rx, ry, rz) => m('box', c, w, h, l, x, y, z, rx, ry, rz), cyl = (c, r, h, x, y, z, rx, rz) => m('cyl', c, r, h, r, x, y, z, rx, 0, rz);
  const crate = (x, y, z, q, ry) => { box(0x8a6a45, q, q, q, x, y + q / 2, z, 0, ry); box(0x5c4630, q * 1.03, q * .12, q * 1.03, x, y + q * .9, z, 0, ry); box(0x5c4630, q * 1.03, q * .12, q * 1.03, x, y + q * .12, z, 0, ry); };
  const banner = (x, y, z, w, h) => { box(p.trim, w + .16, .08, .08, x, y + h / 2, z); box(tc.main, w, h, .05, x, y, z); box(tc.light, w, h * .14, .06, x, y - h * .25, z); };
  const barrel = (x, z, c) => { cyl(c, .34, .9, x, .45, z); cyl(0x2b2b2b, .355, .06, x, .7, z); cyl(0x2b2b2b, .355, .06, x, .2, z); };
  if (k === 'bar') {
    if (!ww) box(0x8f887a, 6.3, .5, 3.9, 0, .25, 0); box(p.wall, 6, 1.9, 3.5, 0, ww ? .95 : 1.35, 0); const y = ww ? 1.9 : 2.3, rf = roof(p.roof, 4.5, med ? 2 : 1.3, 6.8, 0, y, 0, Math.PI / 2); rf.castShadow = true; roof(p.trim, 4.62, med ? 1.9 : 1.22, 6.5, 0, y - .07, 0, Math.PI / 2);
    for (const x of [-3, -1.5, 1.5, 3]) box(p.trim, .16, 1.9, .1, x, y - .95, 1.78); box(p.trim, 6.1, .14, .1, 0, y - .1, 1.78); box(p.door, 1.1, 1.5, .12, 0, y - 1.15, 1.78); box(p.trim, 1.35, .14, .16, 0, y - .36, 1.8);
    for (const x of [-2.25, 2.25]) { box(p.trim, .95, .8, .08, x, y - .85, 1.77); box(p.glass, .75, .6, .1, x, y - .85, 1.79); box(p.trim, .06, .6, .12, x, y - .85, 1.8); }
    for (const z of [-1, 1]) for (const d of [-1, 1]) { box(p.glass, .1, .55, .65, d * 3.02, y - .85, z); } banner(-.95, y - .75, 1.86, .42, .95); banner(.95, y - .75, 1.86, .42, .95);
    if (ww) { cyl(0x3a3f45, .13, 1.2, 2.1, 2.9, -.6); for (let i = 0; i < 6; i++) box(i % 2 ? 0xbfa977 : 0xb39a68, .72, .34, .42, -3.2 + i * .74 + (i > 2 ? 2 : 0), .17, 2.7); for (let i = 0; i < 5; i++) box(0xcdb98a, .72, .34, .42, -2.85 + i * .74 + (i > 1 ? 2.3 : 0), .5, 2.7); crate(3.3, 0, 2.2, .8, .3); }
    else if (med) { for (let i = 0; i < 7; i++) { m('cone', 0x6b4f33, .17, .5, .17, -3.6 + i * .42 + (i > 2 ? 4.5 : 0), 1.85, 2.7); cyl(0x6b4f33, .16, 1.6, -3.6 + i * .42 + (i > 2 ? 4.5 : 0), .8, 2.7); } }
    else if (nap) { box(0x9a6a52, .6, 1.5, .6, 2.1, 3.4, -.3); for (let i = 0; i < 3; i++) m('cone', 0x8a6a45, .3, 1.3, .3, -3.1 + i * .2, .65, 2.6 + i * .15); }
    else { for (const x of [-2.7, -1.2, 1.2, 2.7]) { cyl(0xe6dcc4, .14, 1.7, x, 1.35, 2.5); } roof(p.roof, 1.5, .5, 6.6, 0, 2.2, 2.2, Math.PI / 2); }
  } else if (k === 'fac') {
    if (ww || nap) {
      const w = ww ? 0x8d5f4a : 0xb9ab8f; box(w, 6.6, 2.5, 4.4, 0, 1.25, -.2); box(p.trim, 6.7, .2, 4.5, 0, 2.5, -.2); for (const x of [-3.2, -1.1, 1.1, 3.2]) box(ww ? 0x7a503e : 0xa2957b, .3, 2.5, .2, x, 1.25, 2.05);
      for (let i = -1; i < 2; i++) { roof(p.roof, 2.2, 1.15, 4.5, i * 2.2, 2.58, -.2); box(p.glass, .08, .75, 4, i * 2.2 + .56, 3.2, -.2, 0, 0, .76); }
      box(0x2a2d30, 2, 1.95, .12, 0, .98, 2.04); for (let i = 0; i < 4; i++) box(0x43484d, 2, .07, .14, 0, .4 + i * .48, 2.06); for (const x of [-2.15, 2.15]) { box(p.trim, 1.3, .95, .08, x, 1.45, 2.03); box(p.glass, 1.1, .75, .1, x, 1.45, 2.05); box(p.trim, .06, .75, .12, x, 1.45, 2.07); }
      cyl(ww ? 0x7a4a3a : 0x9a6a52, .42, 4.6, -2.6, 3.4, -1.9); cyl(0x3a2a24, .48, .25, -2.6, 5.6, -1.9); banner(0, 2.55, 2.12, 1.3, .8);
      if (ww) { crate(3.1, 0, 2.9, .85, .2); crate(2.2, 0, 3, .7, -.2); barrel(-2.8, 2.8, 0x5f6b45); barrel(-3.5, 2.5, 0x5f6b45); } else { for (const x of [-2.9, 2.9]) { cyl(0x8a6f3c, .2, 2.1, x, .75, 2.9, 1.35); for (const d of [-.5, .5]) cyl(0x5a4630, .6, .12, x + d, .6, 2.7, 0, Math.PI / 2); } for (let i = 0; i < 4; i++) m('sph', 0x24272d, .17, .17, .17, 1.3 + (i % 2) * .34, .17 + (i > 2 ? .3 : 0), 2.7 + (i >> 1) * .34); }
    } else {
      for (const x of [-3, 0, 3]) for (const z of [-1.9, 1.9]) cyl(p.trim, .17, 2.7, x, 1.35, z); box(p.wall, 6.1, 2.2, .2, 0, 1.1, -1.95); roof(p.roof, 4.9, 1.6, 7.1, 0, 2.6, 0, Math.PI / 2); roof(p.trim, 5, 1.5, 6.8, 0, 2.53, 0, Math.PI / 2);
      box(0x7a5c3a, .22, .22, 3, -1.9, .8, .3); box(0x7a5c3a, .22, .22, 3, -.8, .8, .3); box(0x7a5c3a, 1.4, .22, .22, -1.35, .9, 1.4); box(0x6b4f33, .2, 2.2, .2, -1.35, 1.7, .6, .6); for (const x of [-2.05, -.65]) for (const z of [-.8, 1.3]) cyl(0x5a4630, .55, .14, x, .55, z, 0, Math.PI / 2);
      box(0x77706a, 1.5, 1.1, 1.2, 1.8, .55, -.9); box(0xff8a3a, .8, .3, .1, 1.8, .6, -.28); box(0x77706a, .7, 3.6, .7, 1.8, 2.2, -1.4); box(0x3b3f45, .7, .25, .35, 1.6, .85, .7); cyl(0x5a4630, .25, .7, 1.6, .35, .7); for (let i = 0; i < 5; i++) cyl(0x8a6a45, .14, 2.8, 3.5, .15 + (i > 2 ? .26 : 0), .5 + (i % 3) * .3 + (i > 2 ? .15 : 0), Math.PI / 2); banner(-3, 1.6, 2.12, .6, 1.2); banner(3, 1.6, 2.12, .6, 1.2);
    }
  } else if (k === 'dep') {
    if (ww || nap) { for (const x of [-2, 2]) for (const z of [-1.5, 1.5]) cyl(p.trim, .09, 2.2, x, 1.1, z); roof(ww ? 0x68704c : 0xd5ccb2, 3.8, .85, 4.9, 0, 2.1, 0, Math.PI / 2); crate(-1.2, 0, -.5, 1, .1); crate(-.1, 0, -.6, 1, -.06); crate(-.6, 1, -.5, .9, .2); crate(1.1, 0, -.6, .9, .15); crate(-1.2, 0, .7, .8, -.2); for (const [x, z] of [[.2, .9], [.95, .8], [1.65, .9], [.55, 1.55], [1.3, 1.5]]) barrel(x, z, ww ? 0x6a4036 : 0x7a5c3a); banner(-1.4, 1.55, 1.62, .8, .6); }
    else { for (const x of [-1, 1]) for (const z of [-1, 1]) cyl(0x8f887a, .28, .8, x, .4, z); cyl(0x5b432c, 2.05, .18, 0, .88, 0); cyl(p.wall, 1.85, 1.9, 0, 1.9, 0); cyl(p.trim, 1.9, .12, 0, 1.5, 0); cyl(p.trim, 1.9, .12, 0, 2.5, 0); m('cone', p.roof, 2.5, 1.8, 2.5, 0, 3.75, 0); box(p.door, .8, 1.1, .15, 0, 1.6, 1.82); box(0x7a5c3a, .7, .1, 1.7, 0, .5, 2.6, .55); for (const [x, y, z] of [[2.2, .25, 1], [2.5, .25, .4], [2.3, .65, .7], [-2.3, .25, 1.1], [-2.5, .25, .5]]) m('sph', 0xcdb98a, .42, .3, .34, x, y, z); banner(-1.05, 1.95, 1.72, .4, .9); }
  }
  return cache[key] = K.bake(g);
}
K.makeVis = function (u) {
  const k = E.ISB[u.type]; if (!k) return vis0(u);
  const g = new THREE.Group(), body = new THREE.Group(), v = { g, body, ph: 0, type: u.type, dust: 0, kick: 0, form: false, fixed: true, rot: 0 /* doors face the player's camera on both sides */ };
  if (k !== 'hq') { const m = new THREE.Mesh(model(k, u.side), K.VM); m.castShadow = m.receiveShadow = true; body.add(m); } g.add(body); const yb = k === 'hq' ? 8 : k === 'fac' ? 6.6 : 5.2;
  const bar = c => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ color: c, depthTest: false })); s.position.y = yb; s.visible = false; g.add(s); return s; }; v.bg = bar(0x0a1a23); v.fill = bar(u.side === 'P' ? 0x5fd07a : 0xff6a5e); v.bg.renderOrder = 10; v.fill.renderOrder = 11;
  g.rotation.y = v.rot; g.scale.setScalar(K.US); g.position.set(u.x, K.curH(u.x, u.z), u.z); K.unitsG.add(g); return v;
};

/* ---------- Result: kept apart from campaign stars and progress ---------- */
K.showResult = function () {
  if (!on()) return result0(); const b = K.battle, r = b.result; if (!r) return; const p = b.eco.P, e = b.eco.E, R = b.R, made = o => Object.values(o.made).reduce((a, v) => a + v, 0), row = (n, a, c) => '<tr><td>' + n + '</td><td>' + a + '</td><td>' + c + '</td></tr>', hq = R.names.hq;
  const why = r.how === 'hq' ? (r.win ? 'You destroyed the enemy ' + hq + '.' : 'Your ' + hq + ' was destroyed.') : r.how === 'score' ? (r.win ? 'You held the ridge long enough.' : 'They held the ridge too long.') : 'Time ran out. ' + (r.win ? 'You' : 'They') + ' were ahead.';
  $('result').innerHTML = '<div class="sheet"><h2 class="big ' + (r.win ? 'win' : 'lose') + '">' + (r.win ? 'Victory' : 'Defeat') + '</h2><p>' + why + '</p><table class="btab"><tr><th></th><th>You</th><th>Enemy</th></tr>' + row('Ridge points', Math.floor(p.score), Math.floor(e.score)) + row('Enemies destroyed', p.kills, e.kills) + row('Units fielded', made(p), made(e)) + R.res.map((n, i) => row(n + ' earned', Math.round(p.earned[i]), Math.round(e.earned[i]))).join('') +
    '</table><p class="sub">' + LV[b.L.level].name + ', ' + b.L.name + '. Battle time ' + K.fmt(b.t) + '.</p><div class="go"><button class="btn ghost" id="brMap">Map</button><button class="btn ghost" id="brSet">Change setup</button><button class="btn" id="brAgain">Fight again</button></div></div>';
  $('result').hidden = false; $('brMap').onclick = () => K.showMap(); $('brSet').onclick = () => { K.showMap(); openSetup(); }; $('brAgain').onclick = () => K.startLevel('base');
};
window.__hgBase = { E, openSetup, get on() { return on(); } };
};
})();
