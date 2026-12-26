// Mando, vibración y ajuste automático de los gráficos.

/* ---- vibración ---- */
let buzzT = 0;
function buzz(ms, k = .5) { // móvil y mando
  if (!CFG.vib) return; const t = performance.now(); if (t < buzzT) return; buzzT = t + ms * .7; if (navigator.vibrate && matchMedia('(pointer:coarse)').matches) navigator.vibrate(ms); const p = pad(); if (PAD.used && p && p.vibrationActuator && p.vibrationActuator.playEffect) p.vibrationActuator.playEffect('dual-rumble', { duration: ms * 1.6, strongMagnitude: clamp(k, 0, 1), weakMagnitude: clamp(k * .7, 0, 1) }).catch(() => { }) }

/* ---- mando ---- */
const PAD = { th: 0, st: 0, hb: false, used: false, was: [], navT: 0 }, pad = () => { try { return [...navigator.getGamepads()].find(p => p && p.connected && p.mapping === 'standard') || [...navigator.getGamepads()].find(p => p && p.connected) || null } catch (e) { return null } };
function padNav(dx, dy) { // salta al control más cercano en esa dirección
  const L = [...$(screenId).querySelectorAll('button,select,input,a')].filter(e => e.offsetParent && !e.disabled), a = document.activeElement; if (!L.includes(a)) { L[0] && L[0].focus(); return }
  if (dx && a.type === 'range') { dx > 0 ? a.stepUp() : a.stepDown(); a.dispatchEvent(new Event('input')); return } if (dx && a.tagName === 'SELECT') { a.selectedIndex = clamp(a.selectedIndex + dx, 0, a.options.length - 1); a.dispatchEvent(new Event('change')); return }
  const r = a.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2; let b = null, bd = 1e9; for (const e of L) { if (e === a) continue; const q = e.getBoundingClientRect(), u = q.left + q.width / 2 - x, v = q.top + q.height / 2 - y, f = u * dx + v * dy, s = abs(u * dy) + abs(v * dx); if (f < 6) continue; const d = f + s * 2; if (d < bd) { bd = d; b = e } } if (b) { b.focus(); b.scrollIntoView({ block: 'nearest' }) }
}
function padBack() { dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape' })) }
function pollPad() {
  const p = pad(); if (!p) { if (PAD.used) { PAD.used = false; PAD.th = PAD.st = 0; PAD.hb = PAD.fire = false; if (S.mode === 'play') pause() } return } const B = p.buttons.map(b => b.pressed || b.value > .5), hit1 = i => B[i] && !PAD.was[i], ax = p.axes[0] || 0, ay = p.axes[1] || 0, dz = v => abs(v) < .14 ? 0 : (abs(v) - .14) / .86 * Math.sign(v); if (!PAD.used && (B.some(Boolean) || abs(ax) > .5)) PAD.used = true; if (!PAD.used) { PAD.was = B; return }
  if (!screenId) { PAD.st = clamp(-dz(ax) * (.55 + .45 * abs(ax)) + (B[14] ? 1 : 0) - (B[15] ? 1 : 0), -1, 1); PAD.th = clamp((p.buttons[7] ? p.buttons[7].value : 0) - (p.buttons[6] ? p.buttons[6].value : 0), -1, 1); PAD.hb = !!(B[0] || B[5]); PAD.fire = !!(B[12] || B[11]); if (S.mode === 'replay') { if (hit1(0) || hit1(1) || hit1(9)) endReplay() } else { if (hit1(9)) pause(); if (hit1(1)) useNitro(); if (hit1(2)) repair(); if (hit1(3)) { camMode = (camMode + 1) % 3; snapCam = true } if (hit1(4)) recover(); if (hit1(12) || hit1(11)) usaArma(); if (hit1(13)) cambiaArma() } }
  else { PAD.th = PAD.st = 0; PAD.hb = PAD.fire = false; const t = performance.now(), dx = B[15] || ax > .6 ? 1 : B[14] || ax < -.6 ? -1 : 0, dy = B[13] || ay > .6 ? 1 : B[12] || ay < -.6 ? -1 : 0; if (!dx && !dy) PAD.navT = 0; else if (t > PAD.navT) { PAD.navT = t + (PAD.navT ? 160 : 380); dy ? padNav(0, dy) : padNav(dx, 0) } if (hit1(0)) { const a = document.activeElement; if (a && a !== document.body) a.click(); else padNav(0, 1) } if (hit1(1)) padBack(); if (hit1(9) && screenId === 'pausa') pause() }
  PAD.was = B;
}
addEventListener('gamepadconnected', () => { if (!screenId) say('Mando conectado', '', 1) });

/* ---- gráficos automáticos: baja un escalón si la partida va a tirones ---- */
let RS = 1, autoN = 0, autoT = 0, autoWait = 4;
function autoQuality(ms) {
  if (!CFG.auto || S.mode !== 'play' || document.hidden) { autoN = autoT = 0; return } if (autoWait > 0) { autoWait -= ms / 1000; return } if (ms > 260) return; autoN++; autoT += ms; if (autoT < 3000) return; const m = autoT / autoN; autoN = autoT = 0; if (m < 25) return;
  if (ruU.plK.value > 0) espS.no = true; else if (aoPass && AO) AO = false; else if (RS > .72) RS = RS > .9 ? .85 : .7; else if (CFG.q > 0) { CFG.q--; RS = 1; save() } else return; autoWait = 3; setQuality();
}
