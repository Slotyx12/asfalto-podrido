// Datos del juego: coches, rivales, dificultades, ciudades y misiones. Aquí se ajusta el equilibrio.
const CARS = [
  { name: 'La Parca', txt: 'Equilibrado', color: 0xb3150d, trim: 0x15131a, w: 2, l: 4.5, h: .62, cab: -.35, top: 46, eng: 24, grip: 5.2, mass: 1, arm: 1, shape: 'coupe' },
  { name: 'Avispón', txt: 'Rápido y frágil', color: 0xf0b010, trim: 0x15131a, mod: 'exterminator', w: 1.92, l: 4.7, h: .52, cab: -.45, top: 55, eng: 30, grip: 5.8, mass: .75, arm: 1.4, shape: 'coupe' },
  { name: 'El Yunque', txt: 'Lento, pero aplasta', color: 0x3c4c55, trim: 0xc9681f, mod: 'rancher50', w: 2.08, l: 5.13, h: .95, cab: .25, top: 40, eng: 21, grip: 4.8, mass: 1.9, arm: .6, shape: 'truck' },
  // de pago
  { name: 'La Fantasma', txt: 'Furgoneta dura de pelar', color: 0xd9d6cc, trim: 0x7a1510, mod: 'shvan', w: 2.05, l: 5.14, h: .95, cab: .75, top: 43, eng: 23, grip: 5, mass: 1.6, arm: .62, atk: 1.1, shape: 'van', price: 25000 },
  { name: 'Tramuntana', txt: 'La más rápida de la calle', color: 0x1557b8, trim: 0xe8e4da, w: 2.05, l: 4.6, h: .46, cab: -.2, top: 63, eng: 34, grip: 6.6, mass: .95, arm: 1.15, shape: 'coupe', price: 60000 },
  { name: 'El Drac', txt: 'Muerde más de lo que ladra', color: 0x1f6b35, trim: 0xe0a51c, mod: 'phoenix71', w: 2.06, l: 5.05, h: .68, cab: -.4, top: 54, eng: 31, grip: 6, mass: 1.35, arm: .75, atk: 1.45, shape: 'muscle', price: 90000 },
  { name: 'La Bèstia', txt: 'Ruedas gigantes, cero modales', color: 0x2a2a30, trim: 0xd8261c, mod: 'rancher80', pin: true, w: 2.2, l: 5.42, h: 1, cab: .2, top: 50, eng: 29, grip: 5.8, mass: 2.6, arm: .42, atk: 1.6, shape: 'truck', wr: 1.36, lift: .3, price: 150000 },
  // premio del campeonato
  { name: 'La Mortaja', txt: 'El coche de Don Cárter', color: 0x14141a, trim: 0xd9a21b, mod: 'duke', pin: true, w: 1.95, l: 5.2, h: .66, cab: -.4, top: 59, eng: 33, grip: 6.4, mass: 1.5, arm: .62, atk: 1.5, shape: 'muscle', cup: true }];
// Mejoras de la tienda: tres niveles por coche
const UPCOST = [4000, 10000, 20000];
const UPS = [
  { k: 'motor', name: 'Motor', txt: 'Más velocidad punta y aceleración' }, { k: 'ruedas', name: 'Ruedas', txt: 'Más agarre y mejor frenada' }, { k: 'cond', name: 'Conducción', txt: 'Volante más vivo y menos trompos' },
  { k: 'blind', name: 'Blindaje', txt: 'Recibes menos daño' }, { k: 'armas', name: 'Armas', txt: 'Pinchos, pala y cuchillas: haces más daño' }, { k: 'nitro', name: 'Nitro', txt: 'Una carga más por carrera' }];
const PRIZE = [6000, 3500, 2000, 1000, 500, 250]; // puntos por puesto en meta
const RIVALS = [
  { name: 'Doña Bujía', st: 'limpia', color: 0x5b2a86, trim: 0xe8e0d0, mod: 'lolita', w: 1.95, l: 4.33, h: .6, cab: -.3, top: 36, eng: 19, grip: 5.4, mass: 1, arm: .95, shape: 'coupe' },
  { name: 'El Tuercas', st: 'bruto', color: 0x127a75, trim: 0x15131a, mod: 'doutrive', pin: true, w: 1.85, l: 4.84, h: .85, cab: .2, top: 34, eng: 18, grip: 5.2, mass: 1.4, arm: .92, shape: 'truck' },
  { name: 'Radial Ramírez', st: 'loco', color: 0xd8590f, trim: 0x15131a, mod: 'hotrod', w: 1.9, l: 4.4, h: .55, cab: -.5, top: 38, eng: 21, grip: 5.6, mass: .85, arm: 1.05, shape: 'coupe' },
  { name: 'Sor Biela', st: 'rencor', color: 0xe6e0d2, trim: 0xb3150d, mod: 'hazer', w: 1.96, l: 4.44, h: .65, cab: -.2, top: 37, eng: 20, grip: 5.4, mass: 1.1, arm: .9, shape: 'muscle' },
  { name: 'Gasóleo Gómez', st: 'muro', color: 0x35491f, trim: 0xc9681f, mod: 'md84', pin: true, w: 2.12, l: 5.44, h: 1, cab: .3, top: 32, eng: 17, grip: 5, mass: 1.9, arm: .88, shape: 'truck' }];
const POLI = { name: 'Patrulla', st: 'poli', cop: true, color: 0xf0f2f4, trim: 0x1c4fb4, mod: 'phoenix93', w: 1.88, l: 4.9, h: .62, cab: -.3, top: 40, eng: 24, grip: 5.8, mass: 1.25, arm: 1, shape: 'coupe' };
const MODES = [
  { id: 'carrera', name: 'Carrera', txt: 'Tres vueltas contra cinco rivales. Es el modo que cuenta para abrir ciudades.' },
  { id: 'crono', name: 'Contrarreloj', txt: 'Tres vueltas a solas contra tu mejor tiempo, sin rivales ni objetos, en seco y sin viento.' },
  { id: 'superv', name: 'Supervivencia', txt: 'No hay meta. Los rivales llegan en oleadas y el reloj corre cada vez más deprisa: aguanta todo lo que puedas.' },
  { id: 'poli', name: 'Persecución', txt: 'La policía quiere pararte. Pasa por 16 controles sin que te rodeen. Si te quedas quieto junto a una patrulla, te detienen.' }];
// time: segundos iniciales · cp: segundos por control · kill: segundos por atropello · rs: velocidad rival · pace: alegría de los rivales en las curvas · ra: daño que reciben · dmg: daño que recibes · hunt: cazadores
const DIFFS = [
  { id: 'facil', name: 'Fácil', txt: 'Tiempo de sobra y rivales tranquilos.', time: 100, cp: 10, kill: 2, rs: .94, pace: .92, ra: 1.35, dmg: .4, hunt: 1, pts: 1 },
  { id: 'normal', name: 'Normal', txt: 'La carrera tal y como se pensó.', time: 70, cp: 6.5, kill: 1.5, rs: 1.08, pace: 1.04, ra: 1, dmg: .6, hunt: 2, pts: 1.5 },
  { id: 'dificil', name: 'Difícil', txt: 'El reloj aprieta, tres rivales van a por ti y hay minas en la calzada.', minas: 14, time: 55, cp: 5.5, kill: 1.2, rs: 1.2, pace: 1.14, ra: .85, dmg: .85, hunt: 3, pts: 2 },
  { id: 'nightmare', name: 'Nightmare', txt: 'Noche cerrada, muchas minas, peatones en vez de zombis y mucha más sangre. Contenido violento, solo para adultos.', minas: 24, time: 50, cp: 4.8, kill: 1, rs: 1.28, pace: 1.2, ra: .75, dmg: 1.05, hunt: 4, pts: 3, gore: true }];
// Cada misión lee un contador guardado por ciudad. Con 2 de las 3 primeras se abre la siguiente ciudad; las de «extra» dan puntos (p).
const NEED = 2;
const CITIES = [
  { id: 'barcelona', name: 'Barcelona', txt: 'El Eixample alrededor de la Sagrada Família, al anochecer.', sky: 'ocaso', styles: [3, 0, 3, 3], tints: [0xf0e2c4, 0xe4cda2, 0xd6b68e, 0xe9e4da, 0xc9a98c], hills: 'suave', panot: true,
    missions: [{ k: 'cars', n: 3, t: 'Destroza 3 coches rivales' }, { k: 'kills', n: 40, t: 'Atropella a 40' }, { k: 'wins', n: 1, t: 'Gana una carrera' }],
    extra: [{ k: 'sweeps', n: 10, t: 'Atropella a 10 derrapando', p: 4000 }, { k: 'mini3', n: 5, t: 'Suelta 5 turbos de derrape a carga completa', p: 3000 }, { k: 'surv', n: 120, t: 'Aguanta 120 segundos en supervivencia', p: 5000 }] },
  { id: 'lleida', name: 'Lleida', txt: 'El Eix Comercial y Blondel, con niebla y la Seu Vella vigilando.', sky: 'niebla', styles: [0, 1, 0, 3], tints: [0xe9dcc2, 0xd8b48a, 0xc99a7a, 0xe0dcd2, 0xb8a78e], hills: null,
    missions: [{ k: 'cars', n: 6, t: 'Destroza 6 coches rivales' }, { k: 'kills', n: 90, t: 'Atropella a 90' }, { k: 'combo', n: 5, t: 'Encadena 5 atropellos seguidos' }],
    extra: [{ k: 'jump', n: 25, t: 'Haz un salto de 25 metros', p: 4000 }, { k: 'clean', n: 1, t: 'Gana sin bajar del 70 % de chapa', p: 8000 }, { k: 'poli', n: 1, t: 'Escapa de la policía', p: 8000 }] },
  { id: 'granollers', name: 'Granollers', txt: 'El casco antiguo y la Porxada, por la que se puede cruzar con el coche.', sky: 'tarde', styles: [0, 2, 1, 0], tints: [0xf0d9b0, 0xe2b98a, 0xd89a72, 0xeee6d6, 0xc7b9a0], hills: 'suave',
    missions: [{ k: 'cars', n: 10, t: 'Destroza 10 coches rivales' }, { k: 'kills', n: 150, t: 'Atropella a 150' }, { k: 'hard', n: 1, t: 'Gana en Difícil o Nightmare' }],
    extra: [{ k: 'sweeps', n: 40, t: 'Atropella a 40 derrapando', p: 8000 }, { k: 'surv', n: 180, t: 'Aguanta 180 segundos en supervivencia', p: 10000 }, { k: 'crono', n: 1, lim: 190, t: 'Baja de 3:10 en contrarreloj', p: 10000 }] },
  { id: 'castellbisbal', name: 'Castellbisbal', txt: 'Calles de pueblo entre la iglesia de Sant Vicenç y la autovía.', sky: 'dia', styles: [2, 1, 1, 2], tints: [0xf2e3c6, 0xe8c79a, 0xd9a878, 0xf6f0e2, 0xc98f6a], hills: 'montserrat',
    missions: [{ k: 'cars', n: 15, t: 'Destroza 15 coches rivales' }, { k: 'kills', n: 250, t: 'Atropella a 250' }, { k: 'night', n: 1, t: 'Gana en Nightmare' }],
    extra: [{ k: 'jump', n: 35, t: 'Haz un salto de 35 metros', p: 8000 }, { k: 'clean', n: 2, t: 'Gana 2 veces sin bajar del 70 % de chapa', p: 12000 }, { k: 'poli', n: 3, t: 'Escapa 3 veces de la policía', p: 15000 }] }];
const LAPS = 3, NZ = 120, REPAIR = 600, NCP = 8;

/* ---- progreso y configuración, guardados en este navegador ---- */
const CFG_DEF = { q: 1, music: 60, fx: 80, cam: 0, steer: 100, shake: true, blur: true, gore: true, fps: false, auto: true, vib: true, replay: true };
const SAVE = { cfg: { ...CFG_DEF }, prog: {}, best: {}, city: 'barcelona', open: [], diff: 1, car: 0, money: 0, own: [0, 1, 2], up: {}, game: 'carrera', hora: 'ciudad', clima: 'sorpresa', tyres: ['serie'], tyre: 'serie', crono: {}, fan: 'yo', surv: {}, gr: {}, nick: '', uid: '', champ: null, cups: {} };
// antes el orden era Castellbisbal, Granollers, Lleida y Barcelona: quien ya jugaba conserva las ciudades que tenía abiertas
function oldOpen(p) { const L = ['castellbisbal'], n = (c, m) => m.filter(([k, v]) => ((p[c] || {})[k] || 0) >= v).length; if (n('castellbisbal', [['cars', 3], ['kills', 40], ['wins', 1]]) < NEED) return L; L.push('granollers'); if (n('granollers', [['cars', 6], ['kills', 90], ['combo', 5]]) < NEED) return L; L.push('lleida'); if (n('lleida', [['cars', 10], ['kills', 150], ['hard', 1]]) >= NEED) L.push('barcelona'); return L }
try { const s = JSON.parse(localStorage.getItem('asfalto-podrido') || '{}'); Object.assign(SAVE, s); if (Object.keys(s).length && !Array.isArray(s.open)) SAVE.open = oldOpen(s.prog || {}); SAVE.cfg = { ...CFG_DEF, ...s.cfg } } catch (e) { }
const CFG = SAVE.cfg;
let EV = null, RED = null; const CUR = () => RED || EV || SAVE; // en el campeonato manda la prueba; en lo demás, lo elegido en el menú
const save = () => { try { localStorage.setItem('asfalto-podrido', JSON.stringify(SAVE)) } catch (e) { } };
const prog = id => SAVE.prog[id] || (SAVE.prog[id] = { cars: 0, kills: 0, wins: 0, combo: 0, hard: 0, night: 0 });
const missionDone = (c, m) => (prog(c.id)[m.k] || 0) >= m.n;
const doneCount = c => c.missions.filter(m => missionDone(c, m)).length;
const allM = c => [...c.missions, ...c.extra];
const unlocked = i => i === 0 || SAVE.open.includes(CITIES[i].id) || (unlocked(i - 1) && doneCount(CITIES[i - 1]) >= NEED);
{ // una partida guardada no puede dejar seleccionada una ciudad bloqueada
  const i = CITIES.findIndex(c => c.id === SAVE.city); if (i < 0 || !unlocked(i)) SAVE.city = CITIES[0].id;
  if (!DIFFS[SAVE.diff]) SAVE.diff = 1; if (!MODES.some(m => m.id === SAVE.game)) SAVE.game = 'carrera'; if (!CARS[SAVE.car] || !SAVE.own.includes(SAVE.car)) SAVE.car = 0; if (SAVE.champ && !(Array.isArray(SAVE.champ.cal) && CARS[SAVE.champ.car] && DIFFS[SAVE.champ.diff])) SAVE.champ = null;
}

const upsOf = i => ({ motor: 0, ruedas: 0, cond: 0, blind: 0, armas: 0, nitro: 0, ...(RED ? {} : SAVE.up[i]) }); // en línea corren todos sin mejoras
// características del coche con sus mejoras aplicadas
function specOf(i) { const c = CARS[i], u = upsOf(i); return { ...c, up: u, top: c.top * (1 + .05 * u.motor), eng: c.eng * (1 + .1 * u.motor), grip: c.grip * (1 + .09 * u.ruedas), brk: 1 + .12 * u.ruedas, resp: 1 + .18 * u.cond, stab: 1 - .2 * u.cond, arm: c.arm * (1 - .15 * u.blind), atk: (c.atk || 1) * (1 + .25 * u.armas), reach: u.armas > 2 ? .4 : 0, nitro: u.nitro } }
const bank = p => { SAVE.money = floor((SAVE.money || 0) + max(0, p)); save() };
