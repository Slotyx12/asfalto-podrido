// Óptica: reflejo del suelo mojado, niebla con volumen, enfoque y desenfoque por movimiento. Todo menos el reflejo se apoya en la profundidad
// de la imagen, así que va y viene con la oclusión de pantalla (AO): es lo primero que se apaga si el equipo no llega.

/* ---- reflejo plano: la calle vista desde debajo del suelo, para charcos, hielo y asfalto mojado. Solo en calidad alta ---- */
Object.assign(ruU, { plT: { value: null }, plM: { value: new T.Matrix4() }, plK: { value: 0 } });
const espS = { rt: null, cam: new T.PerspectiveCamera(), W: null, L: [], M: [], R: 120, d: 2, n: 0, no: false, px: 0, pz: 0 }, espP = new T.Plane(), espV = new T.Vector4(), espQ = new T.Vector4(), ESP_Y = .02;
const PLANO = k => ['#include <lights_fragment_maps>', `#include <lights_fragment_maps>
if(plK>.01){vec3 en=inverseTransformDirection(normal,viewMatrix);vec4 ep=plM*vec4(ruP,1.);vec2 eu=ep.xy/ep.w+en.xz*vec2(.09,.05);float er=material.specularRoughness;
if(ep.w>0.&&eu.x>0.&&eu.x<1.&&eu.y>0.&&eu.y<1.){vec3 ec=min(textureLod(plT,eu,er*7.).rgb,vec3(3.));radiance=mix(radiance,ec*${k},plK*(1.-smoothstep(.42,.75,er))*smoothstep(0.,.04,min(min(eu.x,1.-eu.x),min(eu.y,1.-eu.y))));}}`];
function reflejoSuelo() { // antes de dibujar la imagen
  const e = espS, w = CW.snow > .4 ? pudM.visible ? 1 : 0 : clamp((CW.wet - .2) / .3, 0, 1), on = CFG.q > 1 && !e.no && comp && ren.capabilities.isWebGL2 && W && w > 0 && cam.position.y > .3; ruU.plK.value = on ? w : 0; if (!on) { e.n = 0; return }
  if (e.n++ % 2 && e.W === W && hypot(cam.position.x - e.px, cam.position.z - e.pz) < 3) return; e.px = cam.position.x; e.pz = cam.position.z; // en imágenes alternas: la anterior conserva su matriz y encaja igual
  const r = ren.getDrawingBufferSize(new T.Vector2()), X = max(64, r.x / espS.d | 0), Y = max(64, r.y / espS.d | 0); if (!e.rt) e.rt = new T.WebGLRenderTarget(X, Y, { type: T.HalfFloatType, format: T.RGBAFormat, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter }); else e.rt.setSize(X, Y);
  if (e.W !== W) { const M = mats(), S = new Set([M.road, M.walk, M.panot, M.grass, M.water, M.paint, M.pool]); e.W = W; e.L = []; e.M = []; W.g.traverse(o => { if (!o.isMesh) return; if (S.has(o.material)) e.L.push(o); else if (!o.isInstancedMesh && o.frustumCulled) { if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); const b = o.geometry.boundingSphere, p = o.getWorldPosition(new T.Vector3()).add(b.center); e.M.push([o, p.x, p.z, b.radius]) } }) } const lejos = e.M.filter(([, x, z, k]) => hypot(x - cam.position.x, z - cam.position.z) > e.R + k).map(q => q[0]); // lo lejano no se refleja: a esa distancia lo tapa el brillo del cielo
  const L = [...e.L, ...lejos, pudM, skidM, trackM, ...splats, quemM, arrow, hojaM, impM].filter(o => o.visible), au = ren.shadowMap.autoUpdate, c = e.cam; L.forEach(o => o.visible = false);
  cam.updateMatrixWorld(); const m = cam.matrixWorld.elements; c.position.set(m[12], 2 * ESP_Y - m[13], m[14]); c.up.set(m[4], -m[5], m[6]); c.lookAt(m[12] - m[8], 2 * ESP_Y - m[13] + m[9], m[14] - m[10]); c.projectionMatrix.copy(cam.projectionMatrix); c.updateMatrixWorld(); c.matrixWorldInverse.copy(c.matrixWorld).invert();
  ruU.plM.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
  espP.set(vT.set(0, 1, 0), -.17).applyMatrix4(c.matrixWorldInverse); espV.set(espP.normal.x, espP.normal.y, espP.normal.z, espP.constant); const p = c.projectionMatrix.elements; espQ.set((Math.sign(espV.x) + p[8]) / p[0], (Math.sign(espV.y) + p[9]) / p[5], -1, (1 + p[10]) / p[14]); espV.multiplyScalar(2 / espV.dot(espQ)); p[2] = espV.x; p[6] = espV.y; p[10] = espV.z + 1; p[14] = espV.w; // lo que queda bajo el suelo no se dibuja
  c.projectionMatrixInverse.copy(c.projectionMatrix).invert(); ren.shadowMap.autoUpdate = false; const rt = ren.getRenderTarget(); ruU.plT.value = null; ren.setRenderTarget(e.rt); ren.clear(); ren.render(scene, c); ren.setRenderTarget(rt); ren.shadowMap.autoUpdate = au; L.forEach(o => o.visible = true); ruU.plT.value = e.rt.texture;
}

/* ---- piezas comunes de los pases de pantalla ---- */
const OPT_V = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', OPT_Z = () => `uniform sampler2D dep;float Z(vec2 p){float d=texture2D(dep,p).x;return ${(cam.near * cam.far).toFixed(3)}/(${cam.far.toFixed(1)}-d*(${(cam.far - cam.near).toFixed(3)}));}`;
const optM = (uniforms, fragmentShader, o = {}) => new T.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms, vertexShader: OPT_V, fragmentShader, ...o }), optRT = () => new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, format: T.RGBAFormat, minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: false });

/* ---- niebla con volumen: se avanza por cada rayo y se suma la luz que el aire devuelve del sol (menos donde hay sombra), farolas, faros y fogonazos ---- */
class Bruma extends T.Pass {
  constructor(N) {
    super(); this.needsSwap = false; this.a = optRT(); this.b = optRT(); this.z = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, format: T.RedFormat, minFilter: T.NearestFilter, magFilter: T.NearestFilter, depthBuffer: false }); this.c = optM({ dep: { value: null } }, `varying vec2 u;${OPT_Z()}void main(){gl_FragColor=vec4(Z(u),0.,0.,1.);}`); /* distancia aparte: no se puede leer la profundidad del destino en el que se escribe */ const U = () => ({ value: 0 }), V = () => ({ value: new T.Vector3() });
    this.v = optM({ dep: { value: null }, sm: { value: null }, smM: { value: new T.Matrix4() }, cw: { value: new T.Matrix4() }, f: { value: new T.Vector2() }, den: U(), ext: U(), sS: U(), sC: { value: new T.Color() }, aC: { value: new T.Color() }, sD: skyU.sunD, bP: V(), bD: V(), bI: U(), eP: V(), eI: U(), ruM: ruU.ruM, ruV: ruU.ruV, giB: ruU.giB, giK: ruU.giK, giL: ruU.giL }, `varying vec2 u;uniform sampler2D sm,ruM;uniform highp sampler3D giB;uniform mat4 smM,cw;uniform vec2 f,ruV;uniform float den,ext,sS,giK,bI,eI;uniform vec3 sC,aC,sD,bP,bD,eP,giL;${OPT_Z()}
#include <packing>
void main(){float z=min(Z(u),85.);vec3 o=cw[3].xyz,d=(cw*vec4((u*2.-1.)*f,-1.,0.)).xyz,s=vec3(0.);float l=length(d),j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))),T=1.,a=0.,m=dot(d/l,sD),ph=.05+.3*pow(max(0.,.5+.5*m),6.);
for(int i=0;i<${N};i++){float b=z*pow((float(i)+j+.02)/${N}.,1.5),h=(b-a)*l;a=b;vec3 q=o+d*b;float n=texture2D(ruM,q.xz*.0113+ruV*4.+q.y*.021).r,D=den*(exp(-max(q.y,0.)*.17)*(.3+1.4*n)+.04);
vec3 c=aC;if(sS>.5){vec4 w=smM*vec4(q,1.);float g=1.;if(max(abs(w.x-.5),abs(w.y-.5))<.5)g=step(w.z-.002,unpackRGBAToDepth(texture2D(sm,w.xy)));c+=sC*ph*g;}
if(giK>0.){vec2 e=q.xz*giK+.5;if(min(e.x,e.y)>0.&&max(e.x,e.y)<1.)c+=giL*.11*texture(giB,vec3(e,(log2(1.+max(q.y,0.)*.25)+.5)*.25)).a;}
if(bI>0.){vec3 e=q-bP;float r=dot(e,e);c+=vec3(1.,.9,.72)*bI*smoothstep(.86,.97,dot(e,bD)/sqrt(r+.01))/(3.+r*.22);}
if(eI>0.){vec3 e=q-eP;c+=vec3(1.,.55,.2)*eI/(2.+dot(e,e)*.5);}
s+=c*T*D*h;T*=exp(-D*h*ext);}gl_FragColor=vec4(s,T);}`);
    this.s = optM({ dep: { value: null }, src: { value: null }, dir: { value: new T.Vector2() } }, `varying vec2 u;uniform sampler2D src;uniform vec2 dir;${OPT_Z()}
void main(){float z=Z(u),w=0.;vec4 s=vec4(0.);for(int i=-2;i<=2;i++){vec2 q=u+dir*float(i);float e=1./(.3+z*.03+abs(Z(q)-z));s+=texture2D(src,q)*e;w+=e;}gl_FragColor=s/w;}`);
    this.m = optM({ ...this.s.uniforms, dep: { value: this.z.texture } }, this.s.fragmentShader.replace(OPT_Z(), 'uniform sampler2D dep;float Z(vec2 p){return texture2D(dep,p).r;}'), { transparent: true, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.OneFactor, blendDst: T.SrcAlphaFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor }); this.q = new T.FullScreenQuad(null);
  }
  setSize(w, h) { this.w = max(1, w >> 2); this.h = max(1, h >> 2); this.a.setSize(this.w, this.h); this.b.setSize(this.w, this.h); this.z.setSize(w, h) }
  dispose() { this.a.dispose(); this.b.dispose(); this.z.dispose() }
  go(r, m, to) { this.q.material = m; r.setRenderTarget(to); this.q.render(r) }
  render(r, wb, rb) {
    if (!W || !SKYB) return; const U = this.v.uniforms, t = Math.tan(cam.fov * PI / 360), n = SKYB.night, bajo = 1 - smooth(.3, .6, skyU.sunD.value.y), ac = r.autoClear, sh = sun.shadow.map && ren.shadowMap.enabled; r.autoClear = false;
    U.dep.value = this.s.uniforms.dep.value = this.c.uniforms.dep.value = rb.depthTexture; this.go(r, this.c, this.z); U.f.value.set(t * cam.aspect, t); U.cw.value.copy(cam.matrixWorld); U.sS.value = sh ? 1 : 0; if (sh) { U.sm.value = sun.shadow.map.texture; U.smM.value.copy(sun.shadow.matrix) }
    U.den.value = BRU.base + BRU.bajo * bajo * (1 - CW.o * .6) + (n ? BRU.noche : 0) + BRU.niebla * CW.fog + BRU.lluvia * CW.rain + BRU.nieve * CW.snow; U.ext.value = mix(.35, .6, CW.fog); U.sC.value.copy(sun.color).multiplyScalar(sun.intensity * BRU.sol * (n ? .5 : 1)); U.aC.value.copy(hemi.color).multiplyScalar(hemi.intensity * BRU.cielo * (.3 + CW.fog));
    U.bP.value.copy(beam.position); U.bD.value.copy(beam.target.position).sub(beam.position).normalize(); U.bI.value = beam.visible ? beam.intensity * BRU.faro : 0; U.eP.value.copy(boomL.position); U.eI.value = boomL.intensity * BRU.fogonazo;
    this.go(r, this.v, this.a); const B = this.s.uniforms; B.src.value = this.a.texture; B.dir.value.set(1 / this.w, 0); this.go(r, this.s, this.b); B.src.value = this.b.texture; B.dir.value.set(0, 1 / this.h); this.go(r, this.m, rb); r.autoClear = ac }
}
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t) }, BRU = { base: .003, bajo: .009, noche: .009, niebla: .05, lluvia: .012, nieve: .008, sol: 1, cielo: .16, faro: .5, fogonazo: .5 };

/* ---- enfoque: copia desenfocada a media resolución que FINAL mezcla según la distancia. En carrera solo ablanda el fondo; en menús y repeticiones enfoca el coche ---- */
const foco = { k: 0, a: 1e3, b: 2e3, n: 0 }; class Enfoque extends T.Pass {
  constructor(N) {
    super(); this.needsSwap = false; this.a = optRT(); this.q = new T.FullScreenQuad(this.m = optM({ dep: { value: null }, src: { value: null }, fo: { value: new T.Vector4() }, px: { value: new T.Vector2() } }, `varying vec2 u;uniform sampler2D src;uniform vec4 fo;uniform vec2 px;${OPT_Z()}
float C(float z){return max(fo.x*smoothstep(fo.y,fo.z,z),fo.w>0.?smoothstep(fo.w,fo.w*.4,z):0.);}
void main(){float z=Z(u),c=C(z),w=1.;vec3 s=min(texture2D(src,u).rgb,vec3(12.));if(c>.01){float j=6.2832*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));for(int i=0;i<${N};i++){float r=sqrt((float(i)+.5)/${N}.),h=j+float(i)*2.39996;vec2 q=u+vec2(cos(h),sin(h))*r*c*px;float y=Z(q),e=y>z-1.?max(.04,C(y)):C(y);s+=min(texture2D(src,q).rgb,vec3(12.))*e;w+=e;}}gl_FragColor=vec4(s/w,c);}`)) }
  setSize(w, h) { w = max(1, w >> 1); h = max(1, h >> 1); this.a.setSize(w, h); this.w = w; this.h = h }
  dispose() { this.a.dispose() }
  render(r, wb, rb) {
    const F = finalPass.uniforms, menu = S.mode === 'menu' || S.mode === 'over' && !$('fin').hidden, o = rep ? rep.c.mesh.position : null, d = o ? cam.position.distanceTo(o) : me ? hypot(cam.position.x - me.x, cam.position.y - me.vis, cam.position.z - me.z) : 9; F.dep.value = rb.depthTexture;
    if (!CFG.blur || camMode === 2 && !rep && !menu) foco.k = foco.n = 0; else if (rep || menu) { foco.k = 1; foco.a = d + 2.6; foco.b = d + 26; foco.n = d * .5 } else { foco.k = .3; foco.a = 75; foco.b = 240; foco.n = 0 }
    F.dofK.value = foco.k > 0 ? 1 : 0; if (!foco.k) return; const U = this.m.uniforms, R = 7 * this.h / 450; U.dep.value = rb.depthTexture; U.src.value = rb.texture; U.fo.value.set(foco.k, foco.a, foco.b, foco.n); U.px.value.set(R / this.w, R / this.h); r.setRenderTarget(this.a); this.q.render(r); F.dofT.value = this.a.texture; F.dofP.value.set(.9 / this.w, .9 / this.h) }
}

/* ---- desenfoque por movimiento: cada píxel se estira según lo que se ha movido desde la imagen anterior; los coches, según su propia marcha ---- */
const movA = new T.Matrix4(), movP = new T.Vector3(); let movT = 0, movOk = false;
function movimiento() { // prepara FINAL antes de dibujar y guarda la cámara para la imagen siguiente
  if (!finalPass) return; const U = finalPass.uniforms; if (!U.pv) return; const t = performance.now(), dt = clamp((t - movT) / 1000, .004, .1), v = (S.mode === 'play' || S.mode === 'count' || rep) && CFG.blur && !calm; cam.updateMatrixWorld(); const f = Math.tan(cam.fov * PI / 360); U.f.value.set(f * cam.aspect, f); U.cw.value.copy(cam.matrixWorld);
  U.mb.value = v && movOk && cam.position.distanceTo(movP) < 9 ? min(1.4, .016 / dt) : 0; U.pv.value.copy(movA); const L = rep ? [] : cars; for (let i = 0; i < 6; i++) { const c = L[i]; if (c && !c.fuera) { U.cP.value[i].set(c.x, c.vis + .6, c.z, c.d.l * .5 + .35); const l = c.mbA; if (l && hypot(c.x - l[0], c.z - l[2]) < 5) U.cV.value[i].set(c.x - l[0], c.vis - l[1], c.z - l[2]); else U.cV.value[i].set(0, 0, 0); c.mbA = [c.x, c.vis, c.z] } else U.cP.value[i].set(0, -999, 0, 0) }
  movA.copy(cam.projectionMatrix).multiply(cam.matrixWorldInverse.copy(cam.matrixWorld).invert()); movP.copy(cam.position); movT = t; movOk = true;
}

/* ---- imagen final ---- */
let bruma = null, enfoque = null;
// el brillo sale sobre todo de lo que emite luz (ventanas, faros, rótulos, fuego), que llega marcado con alfa negativo; lo demás solo si es muy claro
function brilloEmisor(b) { const m = b.materialHighPassFilter; m.fragmentShader = 'uniform sampler2D tDiffuse;uniform float luminosityThreshold;varying vec2 vUv;void main(){vec4 t=texture2D(tDiffuse,vUv);vec3 c=min(t.rgb,vec3(14.));float v=dot(c,vec3(.3,.6,.1));gl_FragColor=vec4(c*max(.75*smoothstep(luminosityThreshold,luminosityThreshold+.5,v),1.5*clamp(-t.a,0.,1.)),1.);}'; m.needsUpdate = true }
function lentes(q) { // pases que usan la profundidad; los llama setQuality
  if (bruma) { bruma.dispose(); enfoque.dispose(); bruma = enfoque = null } movOk = false; if (!aoPass) return; comp.addPass(bruma = new Bruma(q > 1 ? 18 : 11)); enfoque = new Enfoque(q > 1 ? 18 : 10) /* se añade detrás del brillo */ }
