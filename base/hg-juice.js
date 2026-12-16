/* High Ground: feedback, sound and living maps. Hit flashes, dust, small shakes, visible morale, the headquarters collapse,
   era horns and drums, and the animated campaign map. Battle effects run only in Base Battle. Every sound is synthesised here: no files. */
(function () {
'use strict';
window.HG_JUICE = function (K, U) {
const { THREE, $, HGV, TEAM, vis, SND, GAP, SG, nz, tn, nzS, hornN, ticks, crack, metal, roar, hooves } = K, { E, on } = U, hyp = Math.hypot, rnd = Math.random, calm = K.reduced;
const snd = (k, x, z) => K.snd(k, x, z), kick = v => { if (!calm) K.shake = Math.max(K.shake, v); };

/* ---------- Sounds. [room echo, builder]. Names starting bb_ are ours; GAP is the shortest time between two, SG the loudness. ---------- */
const era = () => K.ERA, low = (t, v) => { tn(t, .38, 'sine', 98, 44, v); tn(t, .1, 'triangle', 190, 90, v * .3); nz(t, .08, 'lowpass', 520, .7, v * .6); };
const snare = (t, v) => { nz(t, .075, 'bandpass', 1800, .9, v); tn(t, .06, 'sine', 190, 125, v * .7); nz(t, .03, 'highpass', 4200, .7, v * .35); }, roll = (t, n, gap, v) => { for (let i = 0; i < n; i++) snare(t + i * gap, v * (.45 + .55 * i / n)); };
const call = (t, notes, v) => { for (const [at, f, d] of notes) hornN(t + at, d, f, v); }, pea = (t, d, v) => { for (let i = 0; i < d / .035; i++) tn(t + i * .035, .04, 'square', 2250 + (i % 2) * 190, 2200, v); nzS(t, d, 'bandpass', 4200, 4000, 5, v * .9, .02); };
const hammer = (t, v) => { metal(t, v * .5, 620 + rnd() * 80); tn(t, .07, 'sine', 210, 95, v * 1.3); nz(t, .035, 'lowpass', 1300, .8, v); }, boots = (t, n, v) => { for (let i = 0; i < n; i++) { nz(t + i * .19, .06, 'lowpass', 480, .8, v); tn(t + i * .19, .05, 'sine', 110, 60, v * .8); } };
const siren = (t, v) => { for (const [a, b, s] of [[230, 520, 0], [520, 230, .8], [230, 520, 1.6]]) { tn(t + s, .82, 'sawtooth', a, b, v, .08); tn(t + s, .82, 'triangle', a * 1.01, b * 1.01, v * 1.2, .08); } };
const add = (k, gap, vol, echo, f) => { SND[k] = [echo, f]; GAP[k] = gap; SG[k] = vol; };
add('bb_tap', .04, 2.2, 0, t => { tn(t, .05, 'triangle', 420, 300, .12); nz(t, .018, 'highpass', 3200, .7, .04); });
add('bb_deny', .15, 1.7, 0, t => { tn(t, .09, 'square', 150, 128, .05); tn(t + .1, .12, 'square', 122, 98, .05); });
add('bb_open', .2, 1.4, .1, t => { nzS(t, .28, 'bandpass', 700, 2600, 1.2, .12, .04); tn(t + .05, .16, 'triangle', 196, 247, .08, .02); });
add('bb_queue', .06, 1.7, .05, t => { if (era() === 'ww') { tn(t, .03, 'square', 900, 620, .05); nz(t, .03, 'bandpass', 2400, 2, .16); tn(t + .05, .05, 'sine', 240, 150, .16); } else { tn(t, .06, 'sine', 260, 130, .22); nz(t, .04, 'lowpass', 1100, .8, .16); tn(t + .06, .05, 'triangle', 390, 330, .06); } });
add('bb_cancel', .08, 1.5, .05, t => { tn(t, .1, 'triangle', 330, 190, .12); nz(t, .05, 'lowpass', 900, .7, .1); });
add('bb_rally', .2, 1.1, .3, t => { nzS(t, .22, 'bandpass', 900, 2200, 1.4, .14, .03); if (era() === 'ww') pea(t + .12, .28, .012); else if (era() === 'nap') roll(t + .1, 5, .07, .16); else hornN(t + .1, .42, 196, .1); });
add('bb_build', .3, 1.3, .25, t => { for (let i = 0; i < 4; i++) hammer(t + i * .21 + rnd() * .03, .13); nz(t, .5, 'lowpass', 380, .7, .14); });
add('bb_built', .3, 1.1, .35, t => { hammer(t, .16); low(t + .16, .4); const e = era(), v = .085; call(t + .2, e === 'ww' ? [[0, 262, .16], [.15, 330, .16], [.3, 392, .5]] : e === 'nap' ? [[0, 294, .14], [.14, 370, .14], [.28, 440, .5]] : e === 'rome' ? [[0, 147, .28], [.26, 220, .6]] : [[0, 165, .28], [.26, 247, .6]], v); });
add('bb_train', .5, 1.05, .2, t => { const e = era(); if (e === 'ww') { boots(t, 4, .2); tn(t + .62, .05, 'square', 1150, 900, .02); nz(t + .62, .05, 'bandpass', 2500, 2, .12); } else if (e === 'nap') { for (const i of [0, .16, .24, .32, .48]) snare(t + i, .2); boots(t + .1, 3, .12); } else if (e === 'rome') { boots(t, 4, .2); for (let i = 0; i < 4; i++) metal(t + .05 + i * .19, .03, 900 + rnd() * 200); } else { ticks(t, t + .6, 9, 2200, 5200, .09); boots(t, 3, .18); metal(t + .3, .035, 760); } });
/* battle opens */
add('bb_start', 2, .95, .6, t => { const e = era();
  if (e === 'ww') { for (const s of [0, .55, .95]) { tn(t + s, .9, 'sine', 70, 26, .5); nz(t + s, 1, 'lowpass', 190, .7, .3); } pea(t + 1.3, .55, .014); call(t + 1.9, [[0, 196, .5], [.45, 262, .9]], .09); }
  else if (e === 'nap') { roll(t, 12, .075, .26); call(t + .95, [[0, 392, .13], [.15, 392, .13], [.3, 523, .28], [.58, 659, .2], [.78, 784, .7]], .085); for (const s of [.95, 1.25, 1.55, 1.85]) low(t + s, .3); }
  else if (e === 'rome') { for (const s of [0, .5, 1, 1.25, 1.5]) low(t + s, .5); call(t + .2, [[0, 98, .7], [.6, 147, .6], [1.15, 196, 1.3]], .16); hornN(t + 1.35, 1.1, 294, .05); }
  else { call(t, [[0, 110, .9], [.8, 165, 1.5]], .17); hornN(t + .95, 1.35, 220, .06); for (const s of [.1, .8, 1.5]) low(t + s, .45); metal(t + 2.1, .05, 520); } });
/* the enemy general calls his attack */
add('bb_horn', 6, 1, .75, t => { const e = era();
  if (e === 'ww') { siren(t, .035); for (const s of [.4, 1.2]) tn(t + s, .9, 'sine', 64, 25, .4); }
  else if (e === 'nap') { for (let b = 0; b < 4; b++) { low(t + b * .42, .34); snare(t + b * .42 + .21, .24); snare(t + b * .42 + .315, .16); } call(t + .5, [[0, 294, .3], [.42, 294, .14], [.56, 349, .3], [.9, 440, .8]], .07); }
  else if (e === 'rome') { for (let b = 0; b < 6; b++) low(t + b * .3, b % 2 ? .34 : .55); call(t + .15, [[0, 82, 1], [.8, 110, 1.3]], .2); roar(t + 1, 1.1, .05); }
  else { call(t, [[0, 87, .8], [.65, 131, 1.6]], .2); hornN(t + .7, 1.5, 133, .12); hooves(t + .9, 1.3, .2); } });
/* ridge and supply points change hands */
add('bb_banner', .5, 1.5, .3, t => { for (let i = 0; i < 5; i++) nzS(t + i * .11 + rnd() * .03, .13, 'bandpass', 500 + i * 60, 1500, 1.1, .16 - i * .02, .03); tn(t, .12, 'sine', 180, 90, .2); tn(t + .06, .08, 'triangle', 520, 420, .05); });
add('bb_take', 1.2, 1, .55, t => { const e = era(); low(t, .5); call(t + .06, e === 'ww' ? [[0, 262, .18], [.17, 349, .18], [.34, 440, .75]] : e === 'nap' ? [[0, 392, .12], [.12, 523, .12], [.24, 659, .65]] : e === 'rome' ? [[0, 147, .25], [.24, 196, .25], [.48, 294, .9]] : [[0, 165, .3], [.28, 247, .95]], .12); roar(t + .35, 1, .05); });
add('bb_lose', 1.2, 1, .55, t => { const e = era(); low(t, .55); low(t + .34, .45); call(t + .05, e === 'ww' || e === 'nap' ? [[0, 262, .3], [.28, 208, .85]] : [[0, 131, .45], [.4, 98, 1.1]], .13); });
add('bb_rout', 1.5, 1.3, .5, t => { for (let i = 0; i < 5; i++) { const f = 210 + rnd() * 120, s = t + rnd() * .4, d = .4 + rnd() * .3; tn(s, d, 'sawtooth', f, f * .62, .022, .06); tn(s, d, 'triangle', f * 2, f * 1.2, .012, .06); } for (let i = 0; i < 7; i++) nz(t + .2 + i * .09 + rnd() * .03, .05, 'lowpass', 420, .8, .12); });
add('bb_slam', .35, 1.15, .45, t => { tn(t, .32, 'sine', 120, 34, .8); nz(t, .2, 'lowpass', 900, .7, .5); if (era() !== 'ww') metal(t + .02, .05, 480 + rnd() * 120); ticks(t + .04, t + .35, 5, 900, 2800, .08); });
add('bb_fall', .6, 1, .7, t => { crack(t, .4, 1400); tn(t, .9, 'sine', 85, 24, .9); for (let i = 0; i < 9; i++) { const s = t + .12 + rnd() * .9; nz(s, .14, 'lowpass', 500 + rnd() * 600, .8, .22); tn(s, .12, 'sine', 160 + rnd() * 80, 60, .14); } ticks(t + .1, t + 1.5, 16, 700, 3600, .08); nzS(t + .1, 1.8, 'lowpass', 700, 180, .7, .26, .1); });
add('bb_hq', 4, 1, .9, t => { tn(t, .5, 'sine', 40, 90, .25, .4); for (const s of [.35, .95, 1.4]) { crack(t + s, .5, 1300); tn(t + s, 1.3, 'sine', 78, 20, .95); nz(t + s, 1, 'lowpass', 460, .7, .7); } nz(t + .4, 3.4, 'lowpass', 130, .7, .6); for (let i = 0; i < 16; i++) { const s = t + .8 + rnd() * 2; nz(s, .16, 'lowpass', 400 + rnd() * 700, .8, .2); } ticks(t + .6, t + 3, 26, 600, 3800, .07); });
add('bb_win', 4, 1, .75, t => { const e = era(); if (e === 'nap') roll(t, 8, .07, .24); else for (const s of [0, .3, .6]) low(t + s, .5); const s = t + (e === 'nap' ? .6 : .25);
  call(s, e === 'ww' ? [[0, 262, .2], [.2, 330, .2], [.4, 392, .2], [.6, 523, 1.5]] : e === 'nap' ? [[0, 392, .14], [.14, 392, .14], [.28, 523, .3], [.6, 659, .3], [.92, 784, 1.5]] : e === 'rome' ? [[0, 147, .4], [.38, 196, .4], [.76, 294, 1.7]] : [[0, 165, .4], [.38, 220, .4], [.76, 330, 1.7]], .13); call(s + .6, [[0, e === 'ww' || e === 'nap' ? 330 : 147, 1.4]], .07); roar(s + .6, 2, .09); });
add('bb_fail', 4, 1, .75, t => { const e = era(); for (const s of [0, .8, 1.6]) low(t + s, .55); call(t + .1, e === 'ww' || e === 'nap' ? [[0, 262, .6], [.6, 233, .6], [1.2, 196, 1.6]] : [[0, 131, .8], [.75, 117, .8], [1.5, 87, 1.8]], .13); });
add('bb_near', 8, 1, .5, t => { for (let i = 0; i < 6; i++) low(t + i * .22, .25 + i * .07); });
add('bb_page', .4, 1.3, .15, t => { nzS(t, .3, 'bandpass', 1200, 3600, .9, .1, .06); nzS(t + .12, .24, 'bandpass', 2600, 900, .9, .07, .05); tn(t + .26, .06, 'sine', 170, 90, .12); });
add('bb_pin', .1, 1.6, .1, t => { tn(t, .05, 'sine', 320, 130, .2); nz(t, .03, 'bandpass', 2100, 1.5, .1); });

/* ---------- Callout ribbon ---------- */
const css = document.createElement('style'); css.textContent = `
#bCall{position:fixed;left:50%;top:24%;transform:translate(-50%,0);pointer-events:none;display:none;min-width:min(420px,80vw);text-align:center;padding:9px 46px 10px;font-family:var(--display);font-weight:700;text-transform:uppercase;letter-spacing:.06em;font-size:clamp(22px,3.4vw,38px);line-height:1;color:#fff;background:linear-gradient(90deg,transparent,var(--c,#2f5a9b) 14%,var(--c,#2f5a9b) 86%,transparent);text-shadow:0 2px 0 rgba(0,0,0,.45)}
#bCall small{display:block;font-size:clamp(12px,1.5vw,16px);letter-spacing:.08em;margin-top:5px;color:#fff;opacity:.92}#bCall::before,#bCall::after{content:'';position:absolute;left:8%;right:8%;height:2px;background:var(--brass)}#bCall::before{top:0}#bCall::after{bottom:0}
#bCall.go{display:block;animation:bcall 2.5s cubic-bezier(.2,.9,.25,1) both}@keyframes bcall{0%{opacity:0;transform:translate(-50%,0) scaleX(.3)}9%{opacity:1;transform:translate(-50%,0) scaleX(1.05)}14%{transform:translate(-50%,0) scaleX(1)}82%{opacity:1;transform:translate(-50%,0)}100%{opacity:0;transform:translate(-50%,-14px)}}
body.bm .card.pop{animation:bpop .26s ease-out}@keyframes bpop{35%{transform:translateY(-5px) scale(1.06)}}body.bm .card.nope{animation:bnope .26s linear}@keyframes bnope{25%{transform:translateX(-4px)}75%{transform:translateX(4px)}}
#bEco .num{display:inline-block}#bEco .num.up{animation:bup .34s ease-out}#bEco .num.dn{animation:bdn .34s ease-out}@keyframes bup{30%{transform:scale(1.28);color:var(--good)}}@keyframes bdn{30%{transform:scale(.84);color:var(--brass)}}.bq.done{animation:bdone .5s ease-out}@keyframes bdone{30%{background:var(--good)}}
#mLife{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}.mflag{display:none}
#map .mn{width:clamp(28px,4cqw,42px);height:clamp(28px,4cqw,42px);border-width:3px;font-size:clamp(13px,2cqw,19px);box-shadow:0 4px 0 var(--shade),0 6px 10px rgba(0,0,0,.35)}#map .mn:active{transform:translate(-50%,-42%);box-shadow:0 1px 0 var(--shade)}
#map .mcap{font-size:clamp(9px,1.3cqw,13px);padding:2px 7px;border-radius:4px;background:rgba(10,20,27,.92)}#map .mcap .stars:not(:has(b)){display:none}
.bmaps{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}.bmaps button{padding:0;overflow:hidden;border-radius:9px;border:2px solid var(--line);background:var(--ink2);display:block;text-align:center}.bmaps button.on{border-color:var(--brass);background:var(--brass);color:var(--on-brass)}.bmaps canvas{display:block;width:100%;aspect-ratio:8/5}.bmaps span{display:block;font-family:var(--display);font-weight:700;font-size:14px;letter-spacing:.03em;padding:4px 2px 5px}
@media (prefers-reduced-motion:reduce){#bCall.go{animation:bcf 2.5s both}@keyframes bcf{0%,100%{opacity:0}8%,90%{opacity:1}}body.bm .card.pop,body.bm .card.nope,#bEco .num.up,#bEco .num.dn,.bq.done{animation:none}}`;
document.head.appendChild(css);
const callEl = document.createElement('div'); callEl.id = 'bCall'; callEl.setAttribute('role', 'status'); document.body.appendChild(callEl); const hex = c => '#' + c.toString(16).padStart(6, '0');
function callout(a, b, side) { callEl.innerHTML = a + (b ? '<small>' + b + '</small>' : ''); callEl.style.setProperty('--c', side === 'E' ? '#8f2f22' : side === 'P' ? hex(TEAM.P.dark) : '#24333a'); callEl.classList.remove('go'); void callEl.offsetWidth; callEl.classList.add('go'); }
const pop = (el, c) => { if (!el) return; el.classList.remove(c); void el.offsetWidth; el.classList.add(c); };

/* ---------- Battle feedback ---------- */
let B = null, S = null; const ROOM = k => K.fx.length < K.FXCAP * k, FXT = { hqz: U.FIELD.hqz };
function reset(b) { B = b; S = { hp: new Map(), rout: new Map(), smoke: 0, dust: 0, near: {}, owner: b.points.map(p => p.owner), birds: birds(), burn: [], res: null, min: false }; }
const ground = () => K.nc(K.ERA === 'nap' ? 0xc2a570 : 0xb7a478);
/** a ring of dust kicked outward along the ground */
function skirt(x, z, r, n, s) { const y = K.curH(x, z) + .3; for (let i = 0; i < n; i++) { const a = i / n * 6.283 + rnd() * .4; K.smokeS(x + Math.cos(a) * r * .4, y, z + Math.sin(a) * r * .4, s, 1.5 + rnd() * .6, ground(), Math.cos(a) * r, .35, Math.sin(a) * r, .72, undefined, 2, true); } }
let hotM = null; const hot = () => hotM || (hotM = (() => { const m = K.VM.clone(); m.onBeforeCompile = K.VM.onBeforeCompile; if (m.emissive) { m.emissive = new THREE.Color(0xfff0d8); m.emissiveIntensity = .75; } return m; })());
function units(dt) {
  const b = B; for (const u of b.units) {
    const v = vis.get(u.id); if (!v || v.gone) continue; let h = S.hp.get(u.id); if (!h) { h = { hp: u.hp, slow: u.hp, t: 9, f: 9, ph: rnd() * 6 }; S.hp.set(u.id, h); }
    const d = h.hp - u.hp; h.hp = u.hp; h.t += dt; h.f += dt; if (d > 0) h.acc = (h.acc || 0) + d; else if (d < 0) h.slow = Math.min(h.slow, Math.max(u.hp, h.slow));
    const big = u.bld ? 14 : u.max * .035; if (h.acc >= big && h.t > .28 && u.alive) { const k = Math.min(1, h.acc / (big * 4)); h.acc = 0; h.t = 0; h.f = 0; if (ROOM(.7)) { K.flash(u.x + (rnd() - .5) * 1.6, K.curH(u.x, u.z) + (u.bld ? 2.2 : 1.2), u.z + (rnd() - .5) * 1.6, (u.bld ? 4 : 2) + 1.6 * k, .1, 0xffffff); if (u.bld) K.sparks(u.x + (rnd() - .5) * 3, K.curH(u.x, u.z) + 2, u.z + 1, 4, 6, 0xffc070, .4, 0, 0, 2, undefined, 1.2); } if (u.bld === 'hq') kick(.12); }
    /* the part just lost stays white for a moment, then drains */
    if (v.fill && v.bg) { if (!v.chip) { const m = new THREE.SpriteMaterial({ color: 0xfff3d6, depthTest: false }); v.chip = new THREE.Sprite(m); v.chip.position.y = v.fill.position.y; v.chip.renderOrder = 10.5; v.g.add(v.chip); v.fc = v.fill.material.color.getHex(); }
      if (h.f > .3) h.slow += (u.hp - h.slow) * Math.min(1, dt * 5); h.slow = Math.max(u.hp, Math.min(u.max, h.slow)); const f = Math.max(.02, Math.min(1, h.slow / u.max)), s = K.hgBar(v); v.chip.visible = v.bg.visible && h.slow - u.hp > u.max * .01; v.chip.scale.set(2.5 * f * s, .22 * s, 1); v.chip.center.set(.5 / f, .5); v.fill.material.color.setHex(h.f < .09 ? 0xffffff : u.rout && Math.sin(K.clock * 14) > 0 ? 0xffffff : v.fc); }
    if (u.bld && v.body && v.body.children[0] && u.bld !== 'hq') { const m = v.body.children[0], want = h.f < .09 ? hot() : K.VM; if (!v.wreck && m.material !== want) m.material = want; if (u.alive && v.grow !== undefined) { v.grow += dt; const q = Math.min(1, v.grow / .4), e = 1 + Math.sin(q * 3.14) * .14; v.body.scale.set(e, q < 1 ? e : 1, e); if (q >= 1) { v.body.scale.set(1, 1, 1); v.grow = undefined; } } }
    /* rout */
    const r = S.rout.get(u.id); if (u.rout && !r) { S.rout.set(u.id, 1); skirt(u.x, u.z, 3, 5, .7); snd('bb_rout', u.x, u.z); } else if (!u.rout && r) S.rout.delete(u.id);
  }
}
function ambient(dt) {
  const b = B, live = b.phase === 'battle'; S.dust -= dt; S.smoke -= dt;
  if (S.dust <= 0) { S.dust = .11; if (ROOM(.55)) for (const u of b.units) { if (!u.alive || !u.moving) continue; if (u.type === 'cav' && (u.run || 0) > 5 || u.type === 'tank' || u.type === 'acar') { const c = Math.sin(u.face), s = Math.cos(u.face), o = (rnd() - .5) * 2.4; K.smokeS(u.x - c * 1.8 + s * o, K.curH(u.x, u.z) + .35, u.z - s * 1.8 - c * o, .6 + rnd() * .35, 1.5 + rnd() * .7, ground(), -c * 1.3, .55, -s * 1.3, u.ch || u.focus ? .75 : .5, undefined, 2.3, true); } } }
  if (S.smoke <= 0) { S.smoke = .42; if (ROOM(.5)) for (const u of b.units) { if (!u.bld || !u.alive || u.raising) continue; const y = K.curH(u.x, u.z), f = u.hp / u.max, e = K.ERA, q = K.US, ch = e === 'ww' || e === 'nap' ? [-2.6, 5.9, -1.9] : [1.8, 4.2, -1.4];
    if (u.bld === 'fac' && live) { const p = b.eco[u.side].plots.find(k => k && k.id === u.id); K.smokeS(u.x + ch[0] * q, y + ch[1] * q, u.z + ch[2] * q, .5, 3.6, K.nc(p && p.cur ? 0x6f6a64 : 0xd9d4ca), .35, 1.7, .1, p && p.cur ? .75 : .4, undefined, 2.6); }
    else if (u.bld === 'hq' && f > .5 && rnd() < .6) K.smokeS(u.x + 4.6, y + .5, u.z + 2.5, .34, 3, K.nc(0xe6e0d4), .2, 1.2, 0, .45, undefined, 2.6);
    if (f < .55) { const ox = (rnd() - .5) * 3.4, oz = (rnd() - .5) * 2; K.smokeS(u.x + ox, y + 2.6, u.z + oz, .8, 3.4, K.nc(0x2f2a26), .4, 2.1, .1, .85 * (1 - f), undefined, 2.6); if (f < .32) K.fireS(u.x + ox, y + 1.8, u.z + oz, .9, .55); } }
    for (const w of S.burn) if (K.clock < w.t) { K.smokeS(w.x + (rnd() - .5) * 2, w.y + .6, w.z + (rnd() - .5) * 2, w.r, 4.4, K.nc(0x27231f), .5, 2.4, .1, .8, undefined, 2.8); if (rnd() < .6) K.fireS(w.x + (rnd() - .5) * 3, w.y + .4, w.z + (rnd() - .5) * 3, .9, .6); } }
  birdsTick(dt);
}
/* birds over the field: two loose flocks that bank away on wide circles */
function birds() { const g = new THREE.Group(), m = new THREE.MeshBasicMaterial({ color: 0x1b2127, side: THREE.DoubleSide }), wing = s => { const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, .32, 0, 0, -.3, s * 1.15, 0, -.22, s * 1.15, 0, -.22, s * .62, 0, .12, 0, 0, .32], 3)); return q; }, L = wing(-1), R = wing(1), list = [];
  for (let f = 0; f < 2; f++) for (let i = 0; i < 6; i++) { const b = new THREE.Group(), l = new THREE.Mesh(L, m), r = new THREE.Mesh(R, m), bd = new THREE.Mesh(R, m); bd.scale.set(.18, 1, 1.9); b.add(l, r, bd); g.add(b); list.push({ b, l, r, f, i, a: rnd() * 6 }); } K.scene.add(g); return { g, list, t: rnd() * 40 }; }
function birdsTick(dt) { const q = S.birds; if (calm) { q.g.visible = false; return; } q.t += dt; for (const w of q.list) { const k = Math.ceil(w.i / 2) * (w.i % 2 ? 1 : -1), a = q.t * (w.f ? -.085 : .07) + w.f * 2.4 - Math.abs(k) * .045, R = (w.f ? 46 : 62) + k * 2.1, x = Math.cos(a) * R + (w.f ? 12 : -8), z = Math.sin(a) * R * .62, d = w.f ? -1 : 1; w.b.position.set(x, 17 + w.f * 5 + Math.sin(q.t * .7 + w.a) * .6, z); w.b.rotation.set(0, Math.atan2(-Math.sin(a) * d, Math.cos(a) * .62 * d), -.22 * d); const fl = Math.sin(q.t * 9 + w.a) * (Math.sin(q.t * .6 + w.a) > -.2 ? .75 : .12) + .12; w.l.rotation.z = -fl; w.r.rotation.z = fl; w.b.scale.setScalar(1.15); } }
function clearBattle() { if (S) K.scene.remove(S.birds.g); B = S = null; callEl.classList.remove('go'); }

/* what the engine reports, seen just before the page draws it */
function seen() {
  const b = B; for (const e of b.ev) {
    if (e.k === 'bstart') { if (e.side === 'P') snd('bb_build'); }
    else if (e.k === 'raised') { const u = b.by.get(e.id); if (!u) continue; const v = vis.get(u.id); if (v) v.grow = 0; skirt(u.x, u.z, 5, 10, 1); K.shock(u.x, u.z, 7, .5, 0xf0c56a); if (e.side === 'P') snd('bb_built', u.x, u.z); }
    else if (e.k === 'trained') { const u = b.by.get(e.id); if (u && e.side === 'P') { skirt(u.x, u.z, 2.4, 5, .6); snd('bb_train', u.x, u.z); } }
    else if (e.k === 'taken') { const mine = e.side === 'P'; snd('bb_banner', e.x, e.z); K.shock(e.x, e.z, e.ridge ? 12 : 9, .8, mine ? 0x8fc0ff : 0xff7a60); skirt(e.x, e.z, 5, 8, .8); if (e.ridge) { callout(mine ? 'The ridge is yours' : 'They took the ridge', mine ? 'Hold it to score' : 'New troops train faster while you fight for it', e.side); snd(mine ? 'bb_take' : 'bb_lose'); } }
    else if (e.k === 'horn' && e.side === 'E') { callout('They are coming', 'The enemy is marching on your base', 'E'); snd('bb_horn'); }
    else if (e.k === 'hit' || e.k === 'impact') { const cav = e.k === 'hit', k = cav ? (e.flank ? 1.3 : 1) : .5; if (ROOM(.7)) { skirt(e.x, e.z, 2.6 * k + 1, cav ? 7 : 3, .7 * k + .2); K.shock(e.x, e.z, 3.6 * k, .32, 0xe9dcb8); if (cav) for (let i = 0; i < 5; i++) K.dirt(e.x, e.z, k); } if (cav) { snd('bb_slam', e.x, e.z); kick(near(e.x, e.z) * (e.flank ? .5 : .34)); } }
    else if (e.k === 'boom' && e.r === 5) { const x = e.x, z = e.z; skirt(x, z, 8, 14, 1.5); K.shock(x, z, 13, .7, 0xffc070); snd('bb_fall', x, z); kick(.75); S.burn.push({ x, z, y: K.curH(x, z), t: K.clock + 16, r: 1.1 }); }
  }
}
const near = (x, z) => Math.max(.25, 1 - hyp(x - K.cs.tx, z - K.cs.tz) / (K.cs.dist * 1.2 + 10));

/* ---------- The headquarters falls: slow motion, a chain of blasts, the camp burns down, then the fanfare ---------- */
function collapse(b) {
  const lost = b.result.win ? 'E' : 'P', z = U.FIELD.hqz * (lost === 'P' ? 1 : -1), y = K.curH(0, z), mine = !!b.result.win; b._show = 3400; snd('bb_hq', 0, z); setTimeout(() => { if (K.battle === b) snd(mine ? 'bb_win' : 'bb_fail'); }, 2100);
  if (!calm) { Object.assign(K.cam, { tx: 0, tz: z + (lost === 'P' ? -2 : 2), dist: 38, pitch: .46, yaw: Math.round(K.cam.yaw / 6.2832) * 6.2832 + .22 }); K.speed = .45; setTimeout(() => { if (K.battle === b) K.speed = 1; }, 1900); }
  callout(mine ? 'Enemy ' + b.R.names.hq + ' destroyed' : 'Your ' + b.R.names.hq + ' has fallen', '', mine ? 'P' : 'E');
  const V = K.hqVis[lost]; [0, 260, 520, 900, 1250, 1700].forEach((ms, i) => setTimeout(() => { if (K.battle !== b) return; const x = i === 5 ? 0 : (rnd() - .5) * 8, q = i === 5 ? z : z + (rnd() - .5) * 6, r = i === 5 ? 7.5 : 3 + rnd() * 2; K.boom(x, q, r, K.clock); skirt(x, q, r * 1.8, i === 5 ? 18 : 8, i === 5 ? 2 : 1.2); K.flashLight(x, y + 3, q, 0xffa040, 5, .4); kick(i === 5 ? 1 : .5);
    if (i === 5) { K.shock(0, z, 30, 1, 0xffe2a8); K.shock(0, z, 18, .7, 0xffffff); if (V && V.ring) { V.ring.visible = false; V.pole = null; if (V.flag) V.flag.visible = false; const g = V.ring.parent, dark = K.VM.clone(); dark.onBeforeCompile = K.VM.onBeforeCompile; dark.color = new THREE.Color(0x2a2420); g.traverse(o => { if (o.isMesh && o.material === K.VM) o.material = dark; }); g.rotation.set(.05, 0, -.1); g.scale.y = .42; } for (let j = 0; j < 4; j++) S && S.burn.push({ x: (rnd() - .5) * 6, z: z + (rnd() - .5) * 5, y, t: K.clock + 60, r: 1.5 }); } }, ms));
}
const result1 = K.showResult; K.showResult = function () { const b = K.battle; if (!on() || !b.result) return result1(); if (!b._seen) { b._seen = 1; if (b.result.how === 'hq') { setTimeout(() => { if (K.battle === b) result1(); }, 2600); return; } } result1(); };

const ev0 = K.handleEvents0; K.handleEvents0 = function () { if (on() && B === K.battle && S) seen(); ev0(); };
const hud1 = K.updateHud; let lastT = 0;
K.updateHud = function (dt) {
  hud1(dt); if (K.screen === 'map') { mapTick(dt); if (B) clearBattle(); return; } if (!on()) { if (B) clearBattle(); return; }
  const b = K.battle; if (b !== B) { if (B) clearBattle(); reset(b); setTimeout(() => { if (K.battle === b) snd('bb_start'); }, 250); }
  const step = K.paused ? 0 : dt; if (step) { units(step); ambient(step); } score();
  if (b.phase === 'over' && !b._end) { b._end = 1; if (b.result.how === 'hq') collapse(b); else { callout(b.result.win ? 'Victory' : 'Defeat', b.result.how === 'score' ? (b.result.win ? 'You held the ridge' : 'They held the ridge') : 'Time is up', b.result.win ? 'P' : 'E'); snd(b.result.win ? 'bb_win' : 'bb_fail'); } }
};
function score() { const b = B, H = U.H, e = b.eco.P, r = e.res, n = document.querySelectorAll('#bEco .num'); if (S.res) for (let i = 0; i < 3; i++) { const d = r[i] - S.res[i]; if (d > 3) pop(n[i], 'up'); else if (d < -3) pop(n[i], 'dn'); } S.res = r.slice(); const d = e.score - b.eco.E.score; for (const s of ['P', 'E']) { const l = s === 'P' ? d : -d; if (l >= H.score.lead - 30 && !S.near[s]) { S.near[s] = 1; callout(s === 'P' ? 'Almost there' : 'They are close to winning', '30 points to go', s); snd('bb_near'); } else if (l < H.score.lead - 45) S.near[s] = 0; } if (!S.min && b.t > H.score.clock - 60 && b.phase === 'battle') { S.min = true; callout('One minute left', d >= 0 ? 'You are ahead. Hold on' : 'You are behind. Take the ridge', ''); snd('bb_near'); } }

/* ---------- Living campaign map ---------- */
const FIL = { ww: 'saturate(1.45) contrast(1.07) brightness(1.06)', rome: 'sepia(.16) saturate(1.85) contrast(1.12) brightness(1.07)', med: 'sepia(.06) saturate(1.75) contrast(1.1) brightness(1.06)', nap: 'sepia(.06) saturate(1.7) contrast(1.1) brightness(1.07)' };
for (const k in FIL) if (K.ERAUI[k]) K.ERAUI[k].f = FIL[k]; document.querySelectorAll('#world .th').forEach(p => { const i = p.querySelector(':scope > img'); if (i && FIL[p.dataset.e]) i.style.filter = FIL[p.dataset.e]; }); if (FIL[K.ERA]) $('mImg').style.filter = FIL[K.ERA];
const life = document.createElement('canvas'); life.id = 'mLife'; life.setAttribute('aria-hidden', 'true'); $('mOcc').after(life); const masks = {}; let mT = 0, mA = 0, mW = 0, mk = '', puffs = [], mEra = '';
/** which parts of the painted map are sea: bluer than they are red */
function mask(e) { if (masks[e] !== undefined) return masks[e]; const im = $('mImg'); if (!im.complete || !im.naturalWidth) return null; const w = 211, h = 98, c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); let d; try { x.drawImage(im, 0, 0, w, h); d = x.getImageData(0, 0, w, h).data; } catch (_) { return masks[e] = { wave: [], coast: [] }; }
  const sea = new Uint8Array(w * h); for (let i = 0; i < w * h; i++) sea[i] = d[i * 4 + 2] > d[i * 4] + 5 ? 1 : 0; const wave = [], coast = []; let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let j = 5; j < h - 5; j++) for (let i = 5; i < w - 5; i++) { if (!sea[j * w + i]) continue; let land = 0, all = 0; for (let b = -4; b <= 4; b++) for (let a = -4; a <= 4; a++) { all++; if (!sea[(j + b) * w + i + a]) { land++; } } if (!land && r() < .03) wave.push([i * 4, j * 4, r() * 6.3, .7 + r() * .7]); else if (land > 22 && land < 60 && r() < .34) coast.push([i * 4, j * 4, r() * 6.3]); } return masks[e] = { wave, coast }; }
function flag(x, px, py, s, a, b, t, ph) { x.strokeStyle = '#1a1410'; x.lineWidth = 3.2 * s; x.lineCap = 'round'; x.beginPath(); x.moveTo(px, py); x.lineTo(px, py - 24 * s); x.stroke(); x.strokeStyle = '#e9dcc0'; x.lineWidth = 1.5 * s; x.stroke();
  const W = 17 * s, H = 10.5 * s, y0 = py - 24 * s, w = k => Math.sin(t * 5.5 + ph - k * 4.2) * 1.9 * s * k, path = (h0, h1) => { x.beginPath(); for (let i = 0; i <= 6; i++) { const k = i / 6; x[i ? 'lineTo' : 'moveTo'](px + W * k, y0 + h0 + w(k)); } for (let i = 6; i >= 0; i--) { const k = i / 6; x.lineTo(px + W * k, y0 + h1 + w(k)); } x.closePath(); }; path(0, H); x.fillStyle = a; x.fill(); path(H * .36, H * .64); x.fillStyle = b; x.fill(); path(0, H); x.strokeStyle = '#1a1410'; x.lineWidth = 1.3 * s; x.lineJoin = 'round'; x.stroke(); }
function mapTick(dt) {
  if ($('map').hidden || !$('title').hidden && !$('title').classList.contains('out') || document.hidden) return; mT += dt; mA -= dt; if (mA > 0) return; mA = calm ? 1 : .045; const r = life.clientWidth; if (!r) return; const dp = Math.min(2, window.devicePixelRatio || 1), W = Math.round(r * dp); if (W !== mW) { mW = W; life.width = W; life.height = Math.round(W * 390 / 844); }
  const x = life.getContext('2d'), k = W / 844, e = K.ERA, t = calm ? 1.7 : mT; if (mEra !== e) { mEra = e; puffs = []; } x.setTransform(k, 0, 0, k, 0, 0); x.clearRect(0, 0, 844, 390); const M = mask(e), L = K.LEVELS, MN = K.MN, done = K.wonK();
  if (M) { x.lineCap = 'round'; x.lineWidth = 1.7; for (const [a, b, p, s] of M.wave) { const q = Math.sin(t * 1.15 + p); if (q < .05) continue; const dx = ((t * 3 + p * 9) % 14) - 7; x.strokeStyle = 'rgba(236,248,255,' + (q * .62).toFixed(2) + ')'; x.beginPath(); x.moveTo(a + dx - 5 * s, b); x.quadraticCurveTo(a + dx - 2.5 * s, b - 2.8 * s, a + dx, b); x.quadraticCurveTo(a + dx + 2.5 * s, b - 2.8 * s, a + dx + 5 * s, b); x.stroke(); } for (const [a, b, p] of M.coast) { const q = (t * .42 + p / 6.3) % 1; x.fillStyle = 'rgba(240,250,255,' + (Math.sin(q * 3.14) * .42).toFixed(2) + ')'; x.beginPath(); x.ellipse(a, b, 1.2 + q * 2.6, .8 + q * 1.1, 0, 0, 6.3); x.fill(); } }
  /* smoke where the fighting is: the next battle, the stronghold and the front */
  const hotN = [Math.min(done, L.length - 1), L.length - 1]; if (puffs.length < 60 && !calm) { const i = hotN[rnd() < .6 ? 0 : 1], far = rnd() < .45; const p = far ? [MN[i][0] + (rnd() - .5) * 60, MN[i][1] + (rnd() - .5) * 60] : [MN[i][0] + 13, MN[i][1] - 4]; if (rnd() < .4) puffs.push({ x: p[0], y: p[1], t, r: 2.4 + rnd() * 2.2, d: 2.6 + rnd() * 1.6, f: far && rnd() < .5 }); }
  puffs = puffs.filter(p => t - p.t < p.d && t >= p.t); for (const p of puffs) { const q = (t - p.t) / p.d, R = p.r * (1 + q * 2.1), a = (1 - q) * .8, px = p.x + q * 11, py = p.y - q * 22; if (p.f && q < .09) { x.fillStyle = '#ffd27a'; x.beginPath(); x.arc(p.x, p.y, 5, 0, 6.3); x.fill(); } x.fillStyle = 'rgba(38,34,32,' + a.toFixed(2) + ')'; x.beginPath(); x.arc(px, py, R + .9, 0, 6.3); x.fill(); x.fillStyle = 'rgba(' + (p.f ? '150,140,130,' : '196,188,176,') + a.toFixed(2) + ')'; x.beginPath(); x.arc(px - .5, py - .7, R, 0, 6.3); x.fill(); }
  MN.forEach((m, i) => { if (!L[i]) return; const own = L[i].id <= done, boss = !!L[i].boss; if (!own && i > done && !boss) return; const T = own ? TEAM.P : TEAM.E, light = hex(own && K.ERA === 'ww' ? 0xf0c56a : T.light); flag(x, m[0] + (own ? 0 : 9), m[1] - 11, boss ? 1.22 : 1, own && K.ERA === 'ww' ? '#5f7a3a' : hex(T.main), light, t, i * 1.3); });
  /* birds */
  if (!calm) for (let f = 0; f < 3; f++) { const sp = 17 + f * 5, L0 = 1100, q = ((t * sp + f * 390) % L0) - 120, y = 70 + f * 105 + Math.sin(t * .3 + f * 2) * 16, dir = f === 1 ? -1 : 1; for (let i = 0; i < 5 + f; i++) { const w = Math.ceil(i / 2) * (i % 2 ? 1 : -1), bx = (dir > 0 ? q : 844 - q) - Math.abs(w) * 9 * dir, by = y + w * 7, fl = Math.sin(t * 8 + i * 1.7 + f) * 3.4; for (const [ox, oy, c] of [[7, 13, 'rgba(0,0,0,.2)'], [0, 0, '#12181c']]) { x.strokeStyle = c; x.lineWidth = 2.3; x.lineJoin = 'round'; x.beginPath(); x.moveTo(bx + ox - 6, by + oy - fl); x.quadraticCurveTo(bx + ox - 2.5, by + oy - fl * .3 - 1.5, bx + ox, by + oy); x.quadraticCurveTo(bx + ox + 2.5, by + oy - fl * .3 - 1.5, bx + ox + 6, by + oy - fl); x.stroke(); } } }
}
document.querySelector('#eraBar').addEventListener('click', e => { if (e.target.closest('button')) { K.initAudio(); snd('bb_page'); } }); for (const i of ['wPrev', 'wNext']) $(i).addEventListener('click', () => { K.initAudio(); snd('bb_page'); }); $('mNodes').addEventListener('click', e => { if (e.target.closest('.mn')) { K.initAudio(); snd('bb_pin'); } });

/* ---------- Little painted pictures of the three grounds, drawn from the real height map ---------- */
function thumb(c, map) {
  const w = c.width = 240, h = c.height = 150, x = c.getContext('2d'), L = E.makeLevel(K.ERA, map, 'x'), f = K.SIM.heightFn(L), im = x.createImageData(w, h), nap = K.ERA === 'nap', lo = nap ? [176, 150, 66] : [104, 148, 58], hi = nap ? [226, 196, 108] : [186, 190, 92], Z = U.FIELD.fz, FX = K.SIM.FX;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const a = (i / w - .5) * 2 * FX, b = (j / h - .5) * 2 * Z, y = f(a, b), s = (f(a + 1.4, b + 1.4) - f(a - 1.4, b - 1.4)) * .2, q = Math.max(0, Math.min(1, Math.floor(y / 8 * 5) / 5)), l = Math.max(.55, Math.min(1.35, 1.02 - s)), o = (j * w + i) * 4; for (let v = 0; v < 3; v++) im.data[o + v] = (lo[v] + (hi[v] - lo[v]) * q) * l; im.data[o + 3] = 255; } x.putImageData(im, 0, 0);
  const P = (a, b) => [(a / FX / 2 + .5) * w, (b / Z / 2 + .5) * h]; x.lineCap = x.lineJoin = 'round'; for (const [c2, lw] of [['rgba(70,52,30,.5)', 9], ['#cdb483', 6]]) { x.strokeStyle = c2; x.lineWidth = lw; x.beginPath(); L.roads[0].forEach((p, i) => x[i ? 'lineTo' : 'moveTo'](...P(...p))); x.stroke(); }
  for (const o of L.woods) for (let i = 0; i < 9; i++) { const a = i * 2.4, r = Math.sqrt(i / 9) * o.r, [px, py] = P(o.x + Math.cos(a) * r, o.z + Math.sin(a) * r); x.fillStyle = 'rgba(0,0,0,.28)'; x.beginPath(); x.arc(px + 2, py + 3, 6, 0, 6.3); x.fill(); x.fillStyle = nap ? '#a5642a' : '#2f6a34'; x.beginPath(); x.arc(px, py, 6, 0, 6.3); x.fill(); x.fillStyle = nap ? '#cf8a3a' : '#4f9145'; x.beginPath(); x.arc(px - 1.6, py - 1.9, 3.2, 0, 6.3); x.fill(); }
  U.FIELD.points.forEach((p, i) => { const [a, b] = P(...p); x.strokeStyle = '#1a1410'; x.lineWidth = 5; x.beginPath(); x.ellipse(a, b, i ? 11 : 17, i ? 8 : 12, 0, 0, 6.3); x.stroke(); x.strokeStyle = '#fff3d0'; x.lineWidth = 2.6; x.stroke(); }); for (const s of ['P', 'E']) { const [a, b] = P(0, U.FIELD.hqz * (s === 'P' ? 1 : -1)); flag(x, a - 8, b + 16, 1.35, hex(TEAM[s].main), hex(TEAM[s].light), 1.2, 0); }
}
return { thumb, callout, pop, clearBattle, names: Object.keys(SND).filter(k => k.startsWith('bb_')) };
};
})();
