// Averías: una rueda tocada tira del volante y se bambolea; un motor dañado corre menos y echa humo. Se arreglan con Reparar o con el Botiquín.
const RUEDAS = ['delantera izquierda', 'delantera derecha', 'trasera izquierda', 'trasera derecha'];
const ruedaI = (c, w) => (w.front ? 0 : 2) + (w.o.position.x > 0 ? 0 : 1);
function arregla(c) { c.av = null; c.mot = 0 }
function averia(c, amt, wx, wz) { // reparte el golpe según dónde ha dado
  if (amt < 5 || c.dead || S.game === 'crono') return; const dx = wx - c.x, dz = wz - c.z, s = sin(c.h), k = cos(c.h), lx = (dx * k - dz * s) / c.d.w, lz = (dx * s + dz * k) / c.d.l; if (!Number.isFinite(lx)) return;
  if (abs(lx) > .22) danaRueda(c, (lz > 0 ? 0 : 2) + (lx > 0 ? 0 : 1), amt * .026 * rnd(.5, 1.4)); if (lz > .22) { const a = c.mot || 0; c.mot = min(1, a + amt * .016); if (c.me && a < .5 && c.mot >= .5) avisa('Motor tocado', 'Corres menos hasta que repares') }
}
function danaRueda(c, i, v) { c.av = c.av || [0, 0, 0, 0]; const a = c.av[i]; c.av[i] = min(1, a + v); if (c.me && a < .45 && c.av[i] >= .45) avisa('Rueda tocada', 'La ' + RUEDAS[i] + ' tira del volante') }
const avisa = (a, b) => { if (msgT < .4) say(a, b, 1.6) };
// tirón del volante (+ izquierda), y lo que queda de motor
const tiron = c => c.av ? clamp((c.av[0] - c.av[1]) * .17 + (c.av[2] - c.av[3]) * .07, -.2, .2) * clamp(abs(c.vf) / 12, 0, 1) : 0;
const fuerza = c => 1 - .26 * (c.mot || 0);
const agarreAv = c => c.av ? 1 - .07 * (c.av[0] + c.av[1] + c.av[2] + c.av[3]) : 1;
function averiasStep(dt) {
  for (const c of cars) { if (c.dead) continue; if (c.mot > .5 && Math.random() < dt * 14 * c.mot) smoke(c.x + sin(c.h) * c.d.l * .34, c.y + 1, c.z + cos(c.h) * c.d.l * .34, 1, COL.smoke, { v: .4, up: 2.2, s: .8, life: 1.1, a: .4, vx: c.vx * .5, vz: c.vz * .5 });
    if (c.av && c.wheels > 1 && abs(c.vf) > 9) for (const w of c.mesh.userData.wh) if (c.av[ruedaI(c, w)] > .7 && Math.random() < dt * 22) { const p = w.o.position, s = sin(c.h), k = cos(c.h); sparks(c.x + p.x * k + p.z * s, c.y + .1, c.z - p.x * s + p.z * k, 1, c.vx, c.vz, 2) } }
}
const averiasTxt = c => [...(c.av && max(...c.av) >= .45 ? ['Rueda tocada'] : []), ...(c.mot >= .5 ? ['Motor tocado'] : [])];
