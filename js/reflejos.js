// Reflejos de la calle en los coches, solo en calidad alta: una cámara en tu coche dibuja una de las seis caras del entorno en cada imagen.
// Donde la cara queda vacía se ve el cielo de siempre; donde hay edificios, árboles o tráfico, la chapa y los cristales los reflejan.
const refU = { cubo: { value: null }, k: { value: 0 } }; let cubRT = null, cubC = null, cubI = 0, cubN = 0; const CARAS = [0, 4, 1, 5, 2, 0, 4, 1, 5, 3]; // la de abajo y la del cielo cambian poco: se refrescan menos
function espejo(m, q) { if (!ren.capabilities.isWebGL2) return m; m.onBeforeCompile = s => { s.uniforms.cuboR = refU.cubo; s.uniforms.cuboK = refU.k; s.fragmentShader = 'uniform samplerCube cuboR;uniform float cuboK;\n' + s.fragmentShader.replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>
if(cuboK>0.){float rgB=0.;
#ifdef CLEARCOAT
rgB=max(0.,material.clearcoatRoughness-.08)*6.;
#endif
vec3 rv=inverseTransformDirection(reflect(-geometry.viewDir,geometry.normal),viewMatrix);vec4 ra=textureLod(cuboR,rv,material.specularRoughness*5.),rb=textureLod(cuboR,rv,.4+rgB);radiance=mix(radiance,ra.rgb/max(ra.a,.01)*${q.toFixed(2)},ra.a*cuboK);
#ifdef CLEARCOAT
clearcoatRadiance=mix(clearcoatRadiance,rb.rgb/max(rb.a,.01)*${q.toFixed(2)},rb.a*cuboK);
#endif
}`) }; m.customProgramCacheKey = () => 'espejo' + q; return m }
function reflejos() { // antes de dibujar la imagen
  const on = CFG.q > 1 && ren.capabilities.isWebGL2 && me && !me.dead; if (!on) { refU.k.value = 0; return }
  if (!cubRT) { cubRT = new T.WebGLCubeRenderTarget(128, { type: T.HalfFloatType, format: T.RGBAFormat, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter }); cubC = new T.CubeCamera(.3, 110, cubRT); refU.cubo.value = cubRT.texture }
  if (cubN >= 6 && ++cubF % 2) { refU.k.value = 1; return }
  const L = [...W.Z.L, ...cars.map(c => c.mesh), sky, soft.o, glow.o, me.mesh, arrow, gate, palM, alaM, hojaM, quemM, ...PM].filter(o => o.visible), au = ren.shadowMap.autoUpdate, sm = scene.autoUpdate, a0 = ren.getClearAlpha(), rt = ren.getRenderTarget(); L.forEach(o => o.visible = false); ren.getClearColor(refCol); ren.setClearColor(0, 0); ren.shadowMap.autoUpdate = false;
  refU.cubo.value = null; refU.k.value = 0; cubC.position.set(me.x, me.vis + .9, me.z); cubC.updateMatrixWorld(true); const n = cubN < 6 ? 6 : 1; for (let i = 0; i < n; i++) { const f = n > 1 ? i : CARAS[cubI = (cubI + 1) % 10]; ren.setRenderTarget(cubRT, f); ren.clear(); ren.render(scene, cubC.children[f]); cubN++; scene.autoUpdate = false }
  scene.autoUpdate = sm; ren.shadowMap.autoUpdate = au; ren.setRenderTarget(rt); ren.setClearColor(refCol, a0); L.forEach(o => o.visible = true); refU.cubo.value = cubRT.texture; refU.k.value = 1;
}
const refCol = new T.Color(); let cubF = 0;
