// Modos de juego, carácter de los rivales y policía.

/* ---- frases ---- */
const TALK = {
  limpia: { ini: ['A ver quién aprende hoy.', 'Con educación, pero os gano.'], pega: ['¡Uy, perdona! No.', 'Eso te pasa por acercarte.'], duele: ['¡Mi pintura! ¡Animal!', '¿Esto lo paga tu seguro?'], pasa: ['Con permiso.', 'Mira y aprende.'], pasado: ['Disfrútalo, dura poco.', 'Ya te cogeré.'], fin: ['Llamad a mi mecánico…'] },
  bruto: { ini: ['¡Hoy desayuno chapa!', '¿Dónde está el del casco rojo?'], pega: ['¡Toma torniquete!', '¡Crujiente!', '¡Otra, que esta era de prueba!'], duele: ['¡Ja! Ni cosquillas.', '¡Eso, pégame, valiente!'], pasa: ['¡Aparta, lata!'], pasado: ['¡Vuelve aquí!', '¡Que no he acabado contigo!'], fin: ['Ha… valido… la pena.'] },
  loco: { ini: ['¡Frenar es de cobardes!', '¿Curvas? ¿Qué curvas?'], pega: ['¡Ups, no te vi!', '¡Yupiii!'], duele: ['¡Más fuerte, que me duermo!', '¡Qué subidón!'], pasa: ['¡Yeeepa!', '¡Mira, sin manos!'], pasado: ['¡Eh, espera, que ahora voy!'], fin: ['¡Ha sido precioso!'] },
  rencor: { ini: ['Yo perdono, pero no olvido.', 'Lo tengo todo apuntado.'], pega: ['Penitencia.', 'Esta por la de antes.'], duele: ['Apuntado.', 'Te vas a arrepentir, hijo.', 'Ya son dos. O tres.'], pasa: ['Reza por mi rebufo.'], pasado: ['Te veo. Siempre te veo.'], fin: ['Nos veremos… en la próxima.'], vuelve: ['Me acuerdo de ti. Vaya si me acuerdo.'] },
  muro: { ini: ['Por aquí no pasa nadie.', 'Carretera cortada.'], pega: ['Has chocado con un señor.', 'Ni me he enterado.'], duele: ['¿Ha sido una mosca?', 'Eso se pule.'], pasa: ['Despacio, pero llego.'], pasado: ['¿Por dónde te has colado?'], fin: ['Se me ha gripado el alma.'] },
  poli: { ini: ['Al coche rojo: deténgase.'], pega: ['¡Alto a la policía!', '¡Papeles del coche!'], duele: ['¡Eso es atentado a la autoridad!', '¡Pido refuerzos!'], pasa: ['Le tengo a tiro.'], pasado: ['¡Se escapa, se escapa!'], fin: ['Central… necesito otro coche.'] } };
const VUELVE = ['Te debo una de la última carrera.', 'Hoy vengo a cobrar.'];
let talkT = 0;
function talk(c, ev, force) { // bocadillo con lo que suelta un rival
  if (!c || !c.d.st || S.mode !== 'play' && S.mode !== 'count' || !force && (S.el < (S.talkAt || 0) || Math.random() < .35)) return; const L = TALK[c.d.st][ev] || (ev === 'vuelve' ? VUELVE : null); if (!L) return; let f = pick(L); if (L.length > 1 && f === c.said) f = L[(L.indexOf(f) + 1) % L.length]; c.said = f; S.talkAt = S.el + 5; talkT = 2.8;
  const e = $('frase'); e.innerHTML = '<b></b><span></span>'; e.firstChild.textContent = c.d.name; e.lastChild.textContent = f; e.style.borderColor = '#' + c.d.color.toString(16).padStart(6, '0'); e.classList.add('on');
}
function talkStep(dt) { if (talkT > 0 && (talkT -= dt) <= 0) $('frase').classList.remove('on') }
const grudge = c => c.ri === undefined ? 0 : SAVE.gr[c.ri] || 0;
function settle() { // lo que cada rival se lleva a la próxima carrera
  if (S.game !== 'carrera' && S.game !== 'superv') return; RIVALS.forEach((_, i) => { SAVE.gr[i] = S.wreckedBy && S.wreckedBy.has(i) ? min(3, (SAVE.gr[i] || 0) + 1) : max(0, (SAVE.gr[i] || 0) - 1) }) }

/* ---- maneras de conducir ---- */
function manners(c, dt) { // ajusta el carril y los errores según el carácter
  const st = c.d.st, gap = me.prog - c.prog, p = routeAt(me.s), off = (me.x - p.x) * cos(p.h) - (me.z - p.z) * sin(p.h), ln = max(1, p.w - 2.2); if (c.lane0 === undefined) c.lane0 = c.lane; let to = c.lane0;
  if (st === 'muro' && gap < -4 && gap > -26 && me.offR < 10) to = clamp(off / .7, -ln, ln); else if (st === 'limpia' && abs(gap) < 12) to = off > 0 ? -ln : ln; c.lane += (to - c.lane) * min(1, dt * 1.6);
  if (st === 'loco') { c.oopsT = (c.oopsT ?? rnd(9, 18)) - dt; if (c.oopsT < 0) { c.oopsT = rnd(12, 24); c.oops = .45; c.oopsD = Math.random() < .5 ? 1 : -1 } if (c.oops > 0) { c.oops -= dt; if (c.vf > 14) return { th: 1, st: c.oopsD, hb: true } } } return null;
}

/* ---- altas y bajas de coches durante la partida ---- */
function mkRival(d, s, o, extra = {}) {
  const p = routeAt(s), c = mkCar({ ...d, top: d.top * D.rs, eng: d.eng * D.rs, arm: d.arm * D.ra }, p.x + cos(p.h) * o, p.z - sin(p.h) * o, p.h); if (d.cop) copLights(c);
  return Object.assign(c, { ai: true, s: ((s % W.len) + W.len) % W.len, prog: s - W.start, rb: 1, pace: D.pace * ({ loco: 1.05, muro: .98 }[d.st] || 1), hunt: false, wild: false, lane: o, stuck: 0, rev: 0, angry: 0, cool: 0, path: null, pt: rnd(1) }, extra);
}
function arrive(d, extra) { // entra un coche por detrás o por delante, fuera de la vista
  for (const g of Math.random() < .5 ? [-70, 100, -110, 130, -55, 160] : [100, -70, 135, -110, 165, -55]) { const s = me.s + g, p = routeAt(s); if (cars.some(c => hypot(c.x - p.x, c.z - p.z) < 9) || hypot(p.x - me.x, p.z - me.z) < 45) continue; const c = mkRival(d, s, 0, { hunt: true, wild: true, ...extra }); c.prog = me.prog + g; if (g > 0) c.h = wrapA(c.h + PI); carBody(c); if (g < 0) { const v = max(16, min(34, me.vf)); c.vx = sin(c.h) * v; c.vz = cos(c.h) * v } cars.push(c); return c } return null }
function sweepWrecks() { // retira la chatarra lejana para dejar sitio a los refuerzos
  for (const c of cars.slice()) if (c.ai && c.dead) { c.deadT = (c.deadT || 0) + .5; if (c.deadT > 9 && hypot(c.x - me.x, c.z - me.z) > 35 && !S.rep) { freeBody(c); freeCar(c.mesh); cars.splice(cars.indexOf(c), 1) } } }
function revive() { // la gente vuelve a la calle lejos del jugador
  for (let i = 0; i < NZ; i++) { const z = zs[i]; if (z.st !== 2 || hypot(z.x - me.x, z.z - me.z) < 70) continue; const [x, zz] = freeSpot(1.5, (a, b) => hypot(a - me.x, b - me.z) > 60); Object.assign(z, { x, z: zz, y: ground(x, zz), st: 0, rx: 0, rz: 0, parts: null, gone: false, still: false, h: rnd(6), t: rnd(5) }); for (let k = 7; k < 10; k++) PM[k].setMatrixAt(i, HIDE); return } }

/* ---- reglas de cada modo ---- */
const BUSTS = [5, 4, 3.4, 3], COPS = 16;
function modeStep(dt) {
  S.modT = (S.modT || 0) - dt; const beat5 = S.modT < 0; if (beat5) S.modT = .5; for (const c of cars) if (c.ai && !c.dead) c.rb = 1 + clamp((hypot(c.x - me.x, c.z - me.z) - 12) / 140, 0, c.cop ? .4 : .25); // los perseguidores aprietan si te alejas
  if (S.game === 'superv') {
    const w = 1 + floor(S.el / 40); if (w !== S.wave) { S.wave = w; if (w > 1) { say('Oleada ' + w, 'Vienen más y el reloj corre más deprisa', 1.8); blip(300, 180, .4) } } S.time -= dt * min(2.4, .27 * (w - 1)); if (!beat5) return; sweepWrecks(); revive(); revive();
    const live = cars.filter(c => c.ai && !c.dead); if (live.length < min(5, 2 + w) && (S.nextC = (S.nextC ?? 3) - .5) <= 0) { S.nextC = 6; const free = RIVALS.map((_, i) => i).filter(i => !live.some(c => c.ri === i)), i = pick(free), c = i === undefined ? null : arrive({ ...RIVALS[i], arm: RIVALS[i].arm / (1 + .12 * (w - 1)) }, { ri: i }); if (c) talk(c, 'ini') } }
  else if (S.game === 'poli') {
    const near = cars.some(c => c.cop && !c.dead && hypot(c.x - me.x, c.z - me.z) < 9), slow = hypot(me.vx, me.vz) < 3.5; S.bust = clamp(S.bust + (near && slow ? dt : -dt * 1.5), 0, 99); if (S.bust > 1 && near && slow && msgT < .3) say('¡Muévete!', 'Te están deteniendo', .5); if (S.bust >= BUSTS[SAVE.diff]) { finish(false, 'Detenido', 'Te han rodeado y se acabó el paseo.'); return } if (!beat5) return; sweepWrecks(); revive();
    const live = cars.filter(c => c.cop && !c.dead); if (live.length < min(5, 2 + floor(S.passed / 5) + (SAVE.diff > 1 ? 1 : 0)) && (S.nextC = (S.nextC ?? 2) - .5) <= 0) { S.nextC = 7 - SAVE.diff; const c = arrive(POLI, { cop: true }); if (c) talk(c, 'ini') } }
}
const secs = n => n === 1 ? '1 segundo' : n + ' segundos';
function modeResult() { // lo que se apunta y se cobra al acabar en los modos especiales
  const t = S.el, id = W.id; if (S.game === 'crono' && S.win) { const b = SAVE.crono[id], rec = !b || t < b.t; if (rec) SAVE.crono[id] = { t, sp: S.splits }; ghostSave(t); const lim = W.city.extra.find(m => m.lim); if (lim && t <= lim.lim) count('crono'); return { prize: rec ? 4000 : 1500, rec: rec ? 'Es tu mejor tiempo en ' + W.city.name + '.' : 'Tu mejor tiempo es ' + lapFmt(b.t) + '.' } }
  if (S.game === 'superv') { const n = floor(t), b = SAVE.surv[id] || 0, rec = n > b; if (rec) SAVE.surv[id] = n; count('surv', n, true); return { prize: floor(n * 22 * D.pts), rec: rec ? 'Es tu mejor marca en ' + W.city.name + '.' : 'Tu mejor marca es de ' + secs(b) + '.' } }
  if (S.game === 'poli' && S.win) { count('poli'); return { prize: floor(5000 * D.pts), rec: '' } } return { prize: 0, rec: '' };
}

/* ---- luces y sirena de la policía ---- */
function copLights(c) {
  if (c.mesh.userData.M) { // el modelo ya trae el puente de luces: se encienden sus dos mitades
    const k = c.mesh.userData.k3; c.cop = true; c.lb = [[-.24, 0xff2010], [.24, 0x1c50ff]].map(([x, h]) => { const m = new T.Mesh(box(.42, .1, .15), new T.MeshStandardMaterial({ color: lin(h), emissive: lin(h), emissiveIntensity: 1, transparent: true, opacity: .8 })); m.position.set(x * k, 1.385 * k, -.445 * k); c.mesh.add(m); return m }); return;
  }
  const P = c.mesh.userData.parts, w = c.d.w, l = c.d.l; let y = 1; for (const m of P) { const a = m.userData.p0; for (let i = 0; i < a.length; i += 3) if (abs(a[i]) < .3 && a[i + 2] < 0 && a[i + 2] > -.25 * l && a[i + 1] > y) y = a[i + 1] } c.cop = true; const mk = (x, h) => { const m = new T.Mesh(box(.42, .14, .26), new T.MeshStandardMaterial({ color: lin(h), emissive: lin(h), emissiveIntensity: 1 })); m.position.set(x, y + .06, -.1 * l); c.mesh.add(m); return m }; const b = new T.Mesh(box(1.1, .05, .3), new T.MeshStandardMaterial({ color: 0x101012 })); b.position.set(0, y, -.1 * l); c.mesh.add(b);
  for (const s of [-1, 1]) { const q = new T.Mesh(box(.02, .16, l * .5), new T.MeshStandardMaterial({ color: lin(0x1c4fb4), roughness: .4 })); q.position.set(s * w * .5, .62, -.02 * l); c.mesh.add(q) } c.lb = [mk(-.3, 0xff2010), mk(.3, 0x1c50ff)];
}
let sirS = null;
function copStep(dt) {
  let d = 1e9; for (const c of cars) if (c.lb) { const on = !c.dead && S.mode !== 'menu', k = floor(S.el * 7 + c.pt * 9) % 2; c.lb[0].material.emissiveIntensity = on && k ? 9 : .1; c.lb[1].material.emissiveIntensity = on && !k ? 12 : .1; if (on) d = min(d, hypot(c.x - me.x, c.z - me.z)) }
  if (!ac) return; if (!sirS && d < 1e8) { const o = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain(); o.type = 'sawtooth'; f.type = 'bandpass'; f.frequency.value = 1100; f.Q.value = 1.2; g.gain.value = 0; o.connect(f); f.connect(g); g.connect(busF); o.start(); sirS = { o, g } }
  if (sirS) { const t = ac.currentTime; sirS.o.frequency.setTargetAtTime(floor(S.el / .55) % 2 ? 660 : 880, t, .02); sirS.g.gain.setTargetAtTime(S.mode === 'play' && d < 90 ? .085 * (1 - d / 90) : 0, t, .15) }
}
