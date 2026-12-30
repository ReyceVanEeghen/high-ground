/* High Ground: what stays with you after a battle. The rank of the man you fight, the daily battle, your service record and medals, and an honest word on why a battle was lost.
   Nothing here can be bought and nothing runs out: a missed day costs you nothing. */
(() => {
const KEY = 'high-ground-record';
/* ---------- the daily battle: the same field, armies and twist for everybody, made from the date alone ---------- */
const hash = s => { let h = 2166136261; for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const five = v => Math.round(v / 5) * 5;
const TWIST = {
  purse: { n: 'Short purse', t: 'Part of the pay chest never arrived.', f: L => { L.supply = five(L.supply * .85); } },
  guns: { n: 'No guns', t: 'The guns are stuck on the road. Do without them.', ok: L => L.units.some(u => u === 'arty' || u === 'mortar') && L.units.length > 4, f: L => { L.units = L.units.filter(u => u !== 'arty' && u !== 'mortar'); L.supply = five(L.supply * 1.15); } },
  horse: { n: 'No horse', t: 'Sickness in the stables. Not a rider today.', ok: L => L.units.includes('cav') && L.units.length > 4, f: L => { L.units = L.units.filter(u => u !== 'cav'); } },
  small: { n: 'Small company', t: 'Fewer squads, and every one of them counts.', ok: L => L.cap >= 16, f: L => { L.cap = Math.round(L.cap * .8); L.supply = five(L.supply * .95); } },
  night: { n: 'By torchlight', t: 'The fight is at night.', ok: L => !L.night, f: L => { L.night = 1; } },
  vet: { n: 'A veteran', t: 'Their best commander has the field today.', f: L => { L.dd = 2; L.supply = five(L.supply * 1.1); } },
  early: { n: 'Early column', t: 'Your reserves have marched through the night. They come sooner.', ok: L => L.reserves && L.reserves.length, f: L => { L.reserves[0].t = Math.round(L.reserves[0].t * .5); L.supply = five(L.supply * .94); } },
  clock: { n: 'Against the clock', t: 'Less daylight than usual.', ok: L => L.mode === 'attack', f: L => { L.time = five(L.time * .86); } },
  long: { n: 'A long watch', t: 'Relief is late. Hold for longer.', ok: L => L.mode === 'defense', f: L => { L.time = five(L.time * 1.18); L.supply = five(L.supply * 1.06); } }
};
/* the wars the daily battle is drawn from. Adding to this list would change every past and coming day, so newer campaigns only join ALL_ */
const ERAS_ = ['rome', 'med', 'jp', 'nap', 'ww', 'scifi'], ALL_ = ['gk', ...ERAS_];
/** set the era first (LEVELS belongs to it): plan() says which */
const plan = date => { const r = rng(hash('high ground ' + date)); r(); const era = ERAS_[Math.floor(r() * 5)], lv = 1 + Math.floor(r() * 13); return { date, era, lv, s: Math.floor(r() * 1e9) }; };
const make = (p, LEVELS) => { const L = JSON.parse(JSON.stringify(LEVELS[p.lv])), r = rng(p.s), pool = Object.keys(TWIST).filter(k => !TWIST[k].ok || TWIST[k].ok(L)), tw = []; while (tw.length < 2 && pool.length) { const k = pool.splice(Math.floor(r() * pool.length), 1)[0]; if ((k === 'purse' && tw.includes('small')) || (k === 'small' && tw.includes('purse')) || (k === 'guns' && tw.includes('horse')) || (k === 'horse' && tw.includes('guns')) || (k === 'small' && tw.includes('vet')) || (k === 'vet' && tw.includes('small'))) continue; tw.push(k); } L.dd = 1; L.supply = five(L.supply * 1.06); /* the twists are the hard part, so the army across the field is a little smaller */ if (L.em > 1) L.em = 1 + (L.em - 1) * .8; if (L.eh > 1) L.eh = 1 + (L.eh - 1) * .8; tw.forEach(k => TWIST[k].f(L)); L.daily = p.date; L.seed = (p.s & 0xffff) + 1; L.tw = tw; delete L.nw; return L; };
const score = (r, L, b) => Math.round((r.win ? 1000 : 0) + r.frac * 500 + Math.min(400, r.kills * 12) + (r.win ? L.mode === 'attack' ? Math.max(0, 1 - r.time / L.time) * 600 : b.ever ? 0 : 300 : 0));
if (typeof module !== 'undefined') module.exports = { plan, make, score, TWIST };
if (typeof window === 'undefined') return;

/* ---------- medals: each one asks you to fight a different way ---------- */
const ARMS = b => { const s = new Set(); for (const u of b.placed) if (u.type && u.type !== 'mine') s.add(u.type); return s; }, SQ = b => b.placed.filter(u => u.type && u.type !== 'mine').length;
const MED = [
  ['first', 'First Field', 'Win a battle.', c => 1],
  ['line', 'Not One Step', 'Win a defence with four fifths of your army still standing.', c => c.L.mode === 'defense' && c.r.frac >= .8],
  ['swift', 'Forced March', 'Take a position in under half the time you are given.', c => c.L.mode === 'attack' && c.r.time < c.L.time * .5],
  ['arms', 'Combined Arms', 'Win with six different arms on the field.', c => ARMS(c.b).size >= 6],
  ['thin', 'Thin Line', 'Win with ten squads or fewer, reserves included.', c => SQ(c.b) <= 10],
  ['steel', 'Cold Steel', 'Win without a single gun, engine or mortar.', c => { const a = ARMS(c.b); return !a.has('arty') && !a.has('mortar'); }],
  ['vet', 'Old Enemy', 'Beat a veteran commander.', c => c.dif === 2],
  ['clean', 'Untouchable', 'Three stars against a veteran.', c => c.dif === 2 && c.r.stars === 3],
  ['five', 'Five Wars', 'Win a battle in five different campaigns.', c => ALL_.filter(e => (c.rec.era[e] || 0) > 0).length >= 5],
  ['camp', 'Conqueror', 'Take all fifteen objectives of a campaign.', c => !c.L.daily && !c.L.base && c.done >= 15],
  ['stars', 'Marshal', 'Forty-five stars in one campaign.', c => !c.L.daily && !c.L.base && c.stars >= 45],
  ['daily', 'Standing Orders', 'Win five daily battles. Any five days.', c => Object.values(c.rec.daily).filter(d => d.w).length >= 5]
];
const glyph = { first: 'M12 5v12M12 5l7 2.5-7 2.500', line: 'M4 14h16M6 14V8M10 14V8M14 14V8M18 14V8', swift: 'M5 7l6 5-6 5M12 7l6 5-6 5', arms: 'M12 4v16M5 8l14 8M19 8L5 16', thin: 'M5 12h2M11 12h2M17 12h2', steel: 'M6 18L18 6M6 6l12 12', vet: 'M5 15l7-7 7 7M5 19l7-7 7 7', clean: 'M12 4l7 3v5c0 4-3 6.500-7 8-4-1.500-7-4-7-8V7z', five: 'M12 4l2.300 5 5.400.600-4 3.700 1.100 5.300L12 16l-4.800 2.600 1.100-5.300-4-3.700L9.700 9z', camp: 'M5 19V8l3 3 4-6 4 6 3-3v11z', stars: 'M12 5l1.600 3.500 3.900.400-2.900 2.600.800 3.800L12 13.400l-3.400 1.900.800-3.800L6.500 8.900l3.900-.400zM6 19h12', daily: 'M6 6h12v13H6zM6 10h12M9 4v3M15 4v3' };

window.HG_CAREER = K => {
  const { $, SIM } = K, st = document.createElement('style');
  st.textContent = `.dseg{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}.dseg button{min-height:44px;padding:6px 8px;border:1px solid var(--line);border-radius:9px;background:var(--ink1);color:var(--text);font:700 14px var(--display);letter-spacing:.05em;text-transform:uppercase}.dseg button.on{background:var(--brass);color:var(--on-brass);border-color:var(--brass)}.dsay{margin:6px 0 0!important;color:var(--muted);font-size:13px}
.recg{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}.recg .tile b{font-size:22px}.reccamp{display:grid;gap:5px;margin:0;padding:0;list-style:none}.reccamp li{display:grid;grid-template-columns:104px 1fr auto;gap:10px;align-items:center;font-size:13.500px}.reccamp i{height:7px;border-radius:4px;background:var(--ink1);overflow:hidden;display:block}.reccamp i>u{display:block;height:100%;background:var(--brass)}.reccamp span:last-child{color:var(--muted);font-variant-numeric:tabular-nums}
.medals{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:8px}.medal{display:grid;grid-template-columns:44px 1fr;gap:10px;align-items:center;padding:8px 10px;border:1px solid var(--line);border-radius:10px;background:rgba(255,255,255,.02)}.medal b{display:block;font:700 15px/1.1 var(--display);letter-spacing:.04em;text-transform:uppercase}.medal span{font-size:12.500px;line-height:1.35;color:var(--muted)}.medal svg{width:44px;height:52px}.medal.no{opacity:.62}.medal.no b{color:var(--muted)}
.newmed{display:flex;flex-wrap:wrap;gap:8px;justify-content:center}.newmed .medal{animation:nmed .5s cubic-bezier(.2,1.500,.4,1) both;border-color:var(--brass);text-align:left}@keyframes nmed{from{opacity:0;transform:translateY(10px) scale(.94)}}
.twl{display:grid;gap:7px;margin:0;padding:0;list-style:none}.twl li{padding:8px 11px;border-left:3px solid var(--brass);background:rgba(255,255,255,.03)}.twl b{display:block;font:700 15px var(--display);letter-spacing:.04em;text-transform:uppercase}.twl span{font-size:13.500px;color:var(--muted)}
#mDay,#mRec{height:38px;flex:none;white-space:nowrap;font-family:var(--display);text-transform:uppercase;letter-spacing:.04em}@media (max-width:900px){.mapbar #mProg{display:none}#mDay,#mRec,.mapbar #mBase,.mapbar #mSet{padding:0 9px;font-size:13px}}@media (max-width:600px){#map .mapbar{overflow-x:auto;gap:6px;scrollbar-width:none}#map .mapbar h1{display:none}}
#recM .sheet,#dayM .sheet{max-width:760px}.mcap .vt{color:#ff9a7a;margin-left:4px}.card .ct.dear{color:#ffb06a}@media (max-width:560px){.recg{grid-template-columns:repeat(2,1fr)}.dseg button{font-size:12px}}@media (prefers-reduced-motion:reduce){.newmed .medal{animation:none}}`;
  document.head.appendChild(st);
  const blank = () => ({ v: 1, battles: 0, wins: 0, kills: 0, time: 0, vet: 0, era: {}, med: {}, daily: {} });
  const good = o => o && typeof o === 'object' && o.v === 1;
  const read = k => { try { const o = JSON.parse(localStorage.getItem(k) || 'null'); return good(o) ? o : null; } catch (e) { return null; } };
  let rec = Object.assign(blank(), read(KEY) || read(KEY + '-bak') || {}); for (const k of ['era', 'med', 'daily']) if (!rec[k] || typeof rec[k] !== 'object') rec[k] = {}; for (const k of ['battles', 'wins', 'kills', 'time', 'vet']) if (!Number.isFinite(rec[k])) rec[k] = 0;
  { const n = v => Number.isFinite(+v) && +v > 0 ? Math.round(+v) : 0, d = {}, m = {}, e = {}; for (const k in rec.daily) { const q = rec.daily[k]; if (/^\d{4}-\d\d-\d\d$/.test(k) && q && typeof q === 'object') d[k] = { s: n(q.s), w: q.w ? 1 : 0 }; } for (const q of MED) if (/^\d{4}-\d\d-\d\d$/.test(rec.med[q[0]])) m[q[0]] = rec.med[q[0]]; for (const k of ALL_) if (n(rec.era[k])) e[k] = n(rec.era[k]); rec.daily = d; rec.med = m; rec.era = e; }
  { const a = K.allProg(); if (rec.med.camp && !a.some(p => p.done >= 15)) delete rec.med.camp; }
  const save = () => { try { const o = localStorage.getItem(KEY); if (o && read(KEY)) localStorage.setItem(KEY + '-bak', o); localStorage.setItem(KEY, JSON.stringify(rec)); } catch (e) {} };
  const today = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const medal = (m, got) => '<div class="medal' + (got ? '' : ' no') + '"><svg viewBox="0 0 44 52" aria-hidden="true"><path d="M12 0h20l-5 20H17z" fill="' + (got ? '#8e2f26' : '#33434c') + '"/><path d="M19 0h6l-1.500 20h-3z" fill="' + (got ? '#e9dfc4' : '#42535d') + '"/><circle cx="22" cy="34" r="16" fill="' + (got ? '#c98a2a' : '#2b3a43') + '"/><circle cx="22" cy="33" r="14" fill="' + (got ? '#f0c25a' : '#3a4b55') + '"/><g transform="translate(12 23) scale(.84)" fill="none" stroke="' + (got ? '#5a3608' : '#6d7f89') + '" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round"><path d="' + glyph[m[0]] + '"/></g></svg><div><b>' + m[1] + '</b><span>' + m[2] + '</span></div></div>';
  /* ---------- the enemy's rank ---------- */
  const RANK = [['Recruit', 'His men are raw and break sooner. He feeds them in as they arrive, aims his guns badly and never changes his plan.'], ['Regular', 'He sees what you bring and sends the answer to it. He hits back when he gets the chance.'], ['Veteran', 'Everything strikes at once, his reserves come faster, his squads cover each other, and an army with a weak side will hear about it.']];
  const dif = () => { const d = K.cfg.dif; return d === 0 || d === 2 ? d : 1; };
  const picker = () => '<div><div class="k">Enemy commander</div><div class="dseg" role="group" aria-label="Enemy commander">' + RANK.map((r, i) => '<button data-d="' + i + '"' + (i === dif() ? ' class="on" aria-pressed="true"' : ' aria-pressed="false"') + '>' + r[0] + '</button>').join('') + '</div><p class="dsay">' + RANK[dif()][1] + ' His army starts the same size at every rank.</p></div>';
  const bind = (el, after) => el.querySelectorAll('.dseg button').forEach(b => b.onclick = () => { K.cfg.dif = +b.dataset.d; K.saveCfg(); el.querySelectorAll('.dseg button').forEach(q => { const on = q === b; q.classList.toggle('on', on); q.setAttribute('aria-pressed', on); }); el.querySelector('.dsay').textContent = RANK[dif()][1] + ' His army starts the same size at every rank.'; if (after) after(); });
  const prep = L => { SIM.SIMD.d = L.base ? 1 : L.daily ? (L.dd === undefined ? 1 : L.dd) : dif(); };
  const foe = b => { const g = b.gen === undefined ? null : SIM.GENS[b.gen]; if (!g || b.L.base) return ''; return '<div><div class="k">Their commander</div><p>' + g.n[0].toUpperCase() + g.n.slice(1) + ', a ' + RANK[SIM.SIMD.d][0].toLowerCase() + '. ' + (b.role === 'attack' ? b.gen < 2 && b.L.id < 3 ? 'This early he keeps his men in their positions.' : g.a : g.d) + '</p></div>'; };
  /* ---------- after a battle ---------- */
  let fresh = [];
  const bank = b => { const r = b && b.result, L = b && b.L; if (!r || r.rec) return; r.rec = 1; fresh = []; rec.battles++; rec.kills += r.kills || 0; rec.time += Math.round(r.time || 0); const d = L.base ? -1 : SIM.SIMD.d, e = L.era || K.era();
    if (r.win) { rec.wins++; rec.era[e] = (rec.era[e] || 0) + 1; if (d === 2) { rec.vet++; if (!L.daily && !L.base && !L.trn) K.vet(L.id); } }
    if (L.daily) { const o = rec.daily[L.daily] || { s: 0, w: 0 }, s = score(r, L, b); r.wasS = o.s; r.score = s; rec.daily[L.daily] = { s: Math.max(o.s, s), w: o.w || (r.win ? 1 : 0) }; const ks = Object.keys(rec.daily).sort(); while (ks.length > 400) delete rec.daily[ks.shift()]; }
    if (r.win && !L.base) { const p = K.tally(), c = { r, L, b, dif: d, rec, done: p.done, stars: p.stars }; for (const m of MED) if (!rec.med[m[0]] && m[3](c)) { rec.med[m[0]] = today(); fresh.push(m); } }
    save(); };
  /** the two things that most likely cost you this battle, from what really happened in it */
  const why = b => { const L = b.L, r = b.result, T = SIM.T, o = [], left = b.units.filter(u => u.alive && u.side === 'P' && u.type !== 'mine').length;
    const foes = b.units.filter(u => u.alive && u.side === 'E' && u.type !== 'mine').length, sp = Math.floor(b.supply), use = L.units.filter(u => T[u] && u !== 'mine').map(u => T[u].cost), cheap = Math.min(...use);
    if (b.ansN > 0 && b.ansK) o.push((b.ansK === 'guns' ? 'You leaned on your guns' : b.ansK === 'nest' ? 'You leaned on works that cannot move' : 'You leaned on ' + T[b.ansK].name) + ', and their commander sent the men who beat them. A mixed line gives him nothing to aim at.');
    const f = Object.entries(b.fell || {}).sort((p, q) => q[1] - p[1])[0], all = Object.values(b.fell || {}).reduce((p, q) => p + q, 0);
    if (f && f[1] >= 3 && f[1] >= all * .3) { const shot = f[0] !== 'guns' && (T[f[0]].range || 0) > 6 && f[0] !== 'cav', horse = f[0] === 'cav', ww = /^(ww|scifi)$/.test(K.era()), guns = b.units.some(u => u.side === 'E' && (u.type === 'arty' || u.type === 'mortar')), nm = f[0] === 'guns' ? (ww ? 'shells and grenades' : 'shells and stones') : (SIM.foeName ? SIM.foeName(f[0]) : T[f[0]].name.toLowerCase()); o.push('You lost ' + f[1] + ' of ' + all + ' squads to ' + nm + '. ' + (f[0] === 'guns' ? 'Spread the line out' + (guns ? ', keep it moving, and send riders at the guns.' : ' and keep it moving, so one blast does not catch two squads.') : horse ? 'Keep steady foot between the riders and your shooters, and hold a few squads back.' : shot ? 'Do not stand and trade shots with them. Close the distance quickly, or shell them first.' : 'Wear them down with shooters before they arrive, and meet them two squads to one.')); }
    if (sp >= cheap * 2.5 && r.time > 25 && !b.full()) o.push('You had ' + sp + ' supply unspent. Squads bought during the battle run in from your camp, so keep buying while there is room.');
    if (!b.nCall && L.callins && L.callins.length) o.push('You never used ' + SIM.C[L.callins[0]].name + '. It is on the right of your cards: press, aim, let go.');
    if (L.mode === 'attack' && r.time >= L.time - 1.5) o.unshift(L.bossWin ? 'The clock ran out before the target fell. Put your guns and your strongest squads on it and go round the rest.' : 'The clock ran out with ' + foes + (foes === 1 ? ' enemy squad' : ' enemy squads') + ' still standing. Press Advance sooner, so the whole army moves up together.');
    if (L.mode === 'defense' && r.time < L.time * .5) o.push('They reached your flag early. Keep a few squads and your horse close to it, not everybody in the front line.');
    if (left > 6 && L.mode === 'defense') o.push('You still had ' + left + ' squads on the field. Select the ones with nobody in front of them and send them to the flag.');
    return o.slice(0, 2); };
  const lost = b => { const w = why(b); return '<div class="try"><div class="k">' + (w.length ? 'What went wrong' : 'What to try') + '</div>' + w.map(t => '<p>' + t + '</p>').join('') + '<p>' + b.L.tip + '</p></div>'; };
  const news = () => fresh.length ? '<div><div class="k" style="text-align:center">' + (fresh.length > 1 ? 'New medals' : 'New medal') + '</div><div class="newmed">' + fresh.map(m => medal(m, 1)).join('') + '</div></div>' : '';
  const dayRes = b => { const r = b.result; return b.L.daily ? '<p class="sub">Daily battle: ' + r.score + ' points. ' + (r.wasS ? r.score > r.wasS ? 'Your best was ' + r.wasS + '.' : 'Your best is ' + r.wasS + '.' : 'Your first try.') + '</p>' : ''; };
  /* ---------- screens ---------- */
  const modal = id => { let m = $(id); if (!m) { m = document.createElement('div'); m.id = id; m.className = 'modal'; m.hidden = true; document.body.appendChild(m); } return m; };
  const NAME = { gk: 'Greek', rome: 'Roman', med: 'Knights', jp: 'Samurai', nap: 'Napoleonic', ww: 'Valdren' };
  const records = () => { /* the daily battle is put away for now, and its medal with it unless he has it */const shown = MED.filter(q => q[0] !== 'daily' || rec.med.daily), m = modal('recM'), n = Object.keys(rec.med).length, days = Object.values(rec.daily).filter(d => d.w).length, h = Math.floor(rec.time / 3600), mi = Math.floor(rec.time % 3600 / 60), t = (v, l) => '<div class="tile"><b>' + v + '</b><span>' + l + '</span></div>', pr = K.allProg();
    m.innerHTML = '<div class="sheet"><h2>Service record</h2><div class="recg">' + t(rec.wins + ' / ' + rec.battles, 'Battles won') + t(rec.kills, 'Enemy squads beaten') + t(rec.vet, 'Veterans beaten') + t((h ? h + ' h ' : '') + mi + ' min', 'In the field') + '</div><div><div class="k">Campaigns</div><ul class="reccamp">' + pr.map(p => '<li><span>' + NAME[p.e] + '</span><i><u style="width:' + (p.stars / 45 * 100).toFixed(1) + '%"></u></i><span>' + p.done + ' of 15, ' + p.stars + ' stars</span></li>').join('') + '</ul></div><div><div class="k">Medals, ' + n + ' of ' + shown.length + '</div><div class="medals">' + shown.map(q => medal(q, rec.med[q[0]])).join('') + '</div></div>' + (days ? '<p class="sub">Daily battles won: ' + days + '.</p>' : '') + '<div class="go"><button class="btn" id="recX">Close</button></div></div>'; m.hidden = false; $('recX').onclick = () => { m.hidden = true; }; $('recX').focus({ preventScroll: true }); };
  const daily = () => { const from = K.era(), p = plan(today()); if (K.era() !== p.era) K.setEra(p.era); const L = make(p, K.LEVELS), m = modal('dayM'), o = rec.daily[p.date];
    m.innerHTML = '<div class="sheet"><div><span class="pill ' + L.mode + '">' + L.mode + '</span></div><h2>Daily battle</h2><p class="sub">' + NAME[p.era] + ': ' + L.name + '. ' + L.place + '.</p><div><div class="k">Orders</div><p>' + L.goal + '</p></div><div><div class="k">Today only</div><ul class="twl">' + L.tw.map(k => '<li><b>' + TWIST[k].n + '</b><span>' + TWIST[k].t + '</span></li>').join('') + '</ul></div><p class="sub">Everyone gets the same battle today. Try it as often as you like: your best score counts.' + (o ? ' Your best so far: ' + o.s + ' points.' : '') + '</p><div class="go"><button class="btn ghost" id="dayB">Back</button><button class="btn" id="dayG">Fight</button></div></div>'; m.hidden = false; $('dayB').onclick = () => { m.hidden = true; if (from !== K.era()) K.setEra(from); }; $('dayG').onclick = () => { m.hidden = true; K.initAudio(); K.LEVELS.daily = L; K.go('daily'); }; };
  const btn = (id, t, f, before) => { const b = document.createElement('button'); b.className = 'ib'; b.id = id; b.textContent = t; b.onclick = f; before.parentNode.insertBefore(b, before); return b; };
  btn('tRec', 'Service record', records, $('tHow')); btn('mDay', 'Daily battle', daily, $('mBase') || $('mSet')); btn('mRec', 'Record', records, $('mSet'));
  return { prep, picker, bind, foe, bank, lost, news, dayRes, records, daily, get rec() { return rec; } };
};
})();
