// Draws the big map. Buildings, roads and ground are always there in a few draw calls; trees and street lamps
// come from small pools that follow the player.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { M, G, Builder, trees } from './build.js';
import { hash, rng } from './logic.js';
import * as C from './citydata.js';
import { useOf } from './purpose.js';
import { winU, WINDOW_GLSL } from './windows.js';

const mx = new THREE.Matrix4(), q0 = new THREE.Quaternion(), v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), col = new THREE.Color(), up = new THREE.Vector3(0, 1, 0);
export const cityU = { night: { value: 0 } };

function facadeMaterial() {
  const m = new THREE.MeshStandardMaterial({ roughness: .85 });
  m.onBeforeCompile = s => {
    s.uniforms.uN = cityU.night; Object.assign(s.uniforms, winU); s.vertexShader = 'attribute vec4 aS;attribute float aU;flat varying float vU;flat varying vec2 vH;varying vec3 vV;flat varying vec4 vS;varying vec3 vL;varying vec3 vQ;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvec3 sc=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));vL=position*sc;vQ=normal;vS=aS;vU=aU;vH=sc.xz*.5;vV=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz-cameraPosition;');
    s.fragmentShader = `flat varying vec2 vH;flat varying vec4 vS;varying vec3 vL;varying vec3 vQ;uniform float uN;float gWin,gLit;
      float hh(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}\n${WINDOW_GLSL}\n` + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      { float side=step(abs(vQ.y),.5),u=abs(vQ.x)>.5?vL.z:vL.x;vec2 g=vec2(u/vS.y+64.,vL.y/vS.x),c=floor(g),f=fract(g),w=fwidth(g)+1e-4;
        vec2 a,b;if(vS.z<.5){a=vec2(.2,.26);b=vec2(.8,.82);}else if(vS.z<1.5){a=vec2(.05,.1);b=vec2(.95,.94);}else if(vS.z<2.5){a=vec2(.08,.0);b=vec2(.92,.0);}else{a=vec2(.27,.3);b=vec2(.73,.8);}
        if(c.y<.5&&vS.z<1.5&&vS.x<6.){a=vec2(.06,.05);b=vec2(.94,.8);}
        vec2 e=smoothstep(a-w,a+w,f)*(1.-smoothstep(b-w,b+w,f));float k=e.x*e.y,avg=(b.x-a.x)*(b.y-a.y);k=mix(k,avg,clamp((max(w.x,w.y)-.35)*2.,0.,1.))*side;gWin=k;
        float h=hh(c+vS.w*37.+step(.5,abs(vQ.x))*11.);gLit=step(vS.z<1.5?.56:.42,h)*(.45+.55*hh(c*1.7+vS.w));
        vec3 gl=vS.z>.5&&vS.z<1.5?mix(vec3(.09,.15,.19),diffuseColor.rgb*.55,.5):vec3(.1,.14,.17);
        if(vS.z>1.5&&vS.z<2.5)diffuseColor.rgb*=.93+.07*step(.5,fract(u*1.6));else diffuseColor.rgb*=.92+.08*hh(floor(vL.xz*2.)+floor(vL.y*2.));
        diffuseColor.rgb*=1.-.22*side*(1.-smoothstep(0.,1.2,vL.y));gRoom=vec3(0.);if(uL>.5){if(vS.z<.5||vS.z>2.5){float hw=abs(vQ.x)>.5?vH.y:vH.x,uc=abs((c.x-63.5)*vS.y);float gf=c.y<.5&&vS.z<1.5&&vS.x<6.?.49:vS.z<.5?.33:.28;k*=step(uc+vS.y*gf,hw+.02);gWin=k;}bool wk=vS.z>1.5&&vS.z<2.5;vec2 g2=g,c2=c,f2=f,w2=w;
          if(wk){g2=vec2(u/6.+64.,vL.y/6.);c2=floor(g2);f2=fract(g2);w2=fwidth(g2)+1e-4;vec2 e2=smoothstep(vec2(.12,.2)-w2,vec2(.12,.2)+w2,f2)*(1.-smoothstep(vec2(.88,.62)-w2,vec2(.88,.62)+w2,f2));k=e2.x*e2.y*side*step(c2.y,.5)*step(6.,vS.x)*step(hh(c2+vS.w),.7);k*=1.-.75*smoothstep(.42,.46,abs(fract(f2.x*4.)-.5));gWin=k;}
          if(k>.01){float use=(c2.y<.5&&vS.z<1.5&&vS.x<6.&&vU<100.)?7.:mod(vU,100.);vec4 S0=vS;float mp=max(w2.y*(wk?6.:vS.x),w2.x*(wk?6.:vS.y));vec3 N=vQ,V=normalize(vV);float lit;
            float hc=hh(c2*1.31+vS.w*3.);vec4 W=uW[int(use)];vec3 rm;
            if(mp>.1){float nb=vS.y<2.2?3.:vS.y>4.4?1.:2.;vec2 rc=vec2(floor(c2.x/nb),c2.y);float o=step(hh(rc+vS.w),W.x);lit=step(hh(rc*1.37+vS.w*2.1+3.)*.75+(1.-o)*.25,W.y);rm=vec3(.5,.43,.35)*(vec3(.34,.37,.41)*(1.-uN)*.5+mix(vec3(1.05,.78,.48),vec3(1.,.97,.9),step(.5,hh(rc.yx+vS.w)))*lit*mix(.1,.3+.45*hh(rc*2.3),uN)+.008);}
            else if(wk)rm=room(g2*vec2(1.,1.),c2,use,V,N,vS.w,0.,lit);else rm=room(g2,c2,use,V,N,vS.w,log2(max(mp,.001)*85.*float(textureSize(uA,0).x)/2048.),lit);
            // curtains and blinds hang just behind the glass
            if(use!=7.&&!wk){float shut=step(hc,W.z),fold=.8+.2*sin(f2.x*70.+hc*9.);vec3 cc=mix(mix(vec3(.86,.82,.74),vec3(.62,.7,.72),step(.4,fract(hc*7.))),vec3(.78,.52,.42),step(.8,fract(hc*7.)));float cv;
              if(use==1.||use==3.||use==4.){float dn=shut>.5?.95:fract(hc*13.)<.45?.12+.3*fract(hc*29.):0.;cv=step(b.y-(b.y-a.y)*dn,f2.y);cc=vec3(.86,.87,.85);fold=.72+.28*smoothstep(.2,.5,abs(fract(f2.y*vS.x*9.)-.5));if(mp>.05)fold=.86;}
              else{float ed=min(f2.x-a.x,b.x-f2.x)/(b.x-a.x);cv=shut>.5?1.:step(ed,.1+.1*fract(hc*17.));if(mp>.05)fold=.85;}
              vec3 back=cc*fold*(vec3(.3,.33,.36)*(1.-uN)+vec3(.95,.6,.3)*lit*uN*.34+.012);rm=mix(rm,back,cv*.94);}
            float fz=pow(1.-clamp(abs(dot(V,N)),0.,1.),4.);gRoom=rm*(1.-.85*fz)*(vS.z>.5&&vS.z<1.5?mix(vec3(1.),vec3(.8,.92,.95),.8):vec3(1.));gl=vec3(.03,.045,.05);h=.5;}}
        diffuseColor.rgb=mix(diffuseColor.rgb,gl*(.75+.5*h),k);if(vQ.y>.5)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.42,.41),vS.z>2.5?0.:.75);}`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.16,gWin);').replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor=mix(metalnessFactor,.45*(1.-uL),gWin);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=mix(vec3(1.,.74,.42),vec3(.86,.92,1.),step(.8,hh(vec2(vS.w,2.))))*gWin*gLit*uN*.95*(1.-uL)+gRoom*gWin;');
  };
  return m;
}
function instanced(geo, mat, n, cast = true) { const m = new THREE.InstancedMesh(geo, mat, n); m.castShadow = cast; m.receiveShadow = true; m.frustumCulled = false; return m; }

export function buildCity(ctx) {
  const { scene, sp } = ctx, b = new Builder(), paint = new Builder(), H = C.HZ(C.HMAX);
  // ---- ground and roads ----
  b.flat('grass', -1520, H - 21, 1580, 40, -.05);
  const road = (x0, z0, x1, z1) => b.flat('asphalt', x0, z0, x1, z1, 0), dash = (x0, z0, x1, z1) => paint.flat('linePaint', x0, z0, x1, z1, .014);
  for (let i = C.VMIN; i <= C.VMAX; i++) for (let j = 0; j <= C.HMAX; j++) {
    const x = C.VX(i), z = C.HZ(j);
    if (C.hor(i, j)) { const h = C.halfH(j), a = j === 0 && i === -2 ? [x, -82] : j === 0 && i === -1 ? null : j === 0 && i === 0 ? [92, x + 100] : [x, x + 100]; if (a) { road(a[0] - (i === -2 && !j ? 6 : a[0] === 92 ? 0 : 6), z - h, a[1] + (a[1] === -82 ? 0 : 6), z + h); for (let u = x + 14; u < x + 88; u += 10) if (u > a[0] && u + 4 < a[1]) dash(u, z - .08, u + 4, z + .08); } }
    if (C.ver(i, j) && !(i === 0 && j === 0)) { const h = C.halfV(i), z1 = C.HZ(j + 1); road(x - h, z1 - 6, x + h, z + (j ? 6 : 4)); for (let u = z1 + 14; u < z - 12; u += 10) dash(x - .08, u, x + .08, u + 4); }
  }
  // ---- blocks ----
  const T = [], Lm = [], tree = (x, z, s = 1, y = 0) => T.push([x, z, s, y]), lamp = (x, z, r) => Lm.push([x, z, r]);
  for (let i = C.VMIN; i < C.VMAX; i++) for (let j = 0; j < C.HMAX; j++) {
    const t = C.blockType(i, j), a = C.blockRect(i, j), r = rng(i * 311 + j * 53 + 77), cx = (a.x0 + a.x1) / 2, cz = (a.z0 + a.z1) / 2, W = a.x1 - a.x0, D = a.z1 - a.z0; if (t === 'old') continue;
    if (['centre', 'mid', 'industry', 'stadium', 'faith'].includes(t)) { b.box(t === 'industry' ? 'kerb' : 'paving', cx, -.05, cz, W, .17, D); sp.floor(a.x0, a.z0, a.x1, a.z1, .12); }
    else if (t === 'homes' || t === 'park') for (const [x0, z0, x1, z1] of [[a.x0, a.z0, a.x1, a.z0 + 2.6], [a.x0, a.z1 - 2.6, a.x1, a.z1], [a.x0, a.z0 + 2.6, a.x0 + 2.6, a.z1 - 2.6], [a.x1 - 2.6, a.z0 + 2.6, a.x1, a.z1 - 2.6]]) b.flat('paving', x0, z0, x1, z1, .012);
    if (t !== 'green' && t !== 'airport') { for (let u = 12; u < W; u += 32) { lamp(a.x0 + u, a.z1 - .7, 0); lamp(a.x0 + u + 12, a.z0 + .7, 2); } for (let u = 22; u < D; u += 32) { lamp(a.x0 + .7, a.z0 + u, 3); lamp(a.x1 - .7, a.z0 + u, 1); } }
    if (t === 'centre' || t === 'mid') for (let u = 6; u < W; u += 16) { if (r() < .6) tree(a.x0 + u, a.z1 - 1.9, .7, .12); if (r() < .6) tree(a.x0 + u, a.z0 + 1.9, .7, .12); }
    if (t === 'homes') for (let k = 0; k < 12; k++) tree(a.x0 + 5 + r() * (W - 10), k < 6 ? cz + (r() - .5) * 14 : r() < .5 ? a.z1 - 4.4 : a.z0 + 4.4, .7 + r() * .7);
    if (t === 'park') { for (let k = 0; k < 46; k++) { const x = a.x0 + 5 + r() * (W - 10), z = a.z0 + 5 + r() * (D - 10); if (Math.hypot(x - cx, z - cz) > 17) tree(x, z, .9 + r() * .8); } b.cyl('kerb', cx, 0, cz, 13, 13, .5, 40).cyl('stone', cx, .5, cz, 1.2, .9, 2.2, 16).cyl('kerb', cx, 2.6, cz, 1.2, 3.4, .5, 28); sp.solid(cx, 0, cz, 24, 1.4, 24, { low: 1 }); const w = new THREE.MeshStandardMaterial({ color: 0x3b8a94, roughness: .06, metalness: .2 }); w.userData.size = 0; b.cyl(w, cx, .5, cz, 12.3, 12.3, .03, 40); }
    if (t === 'green') { const n = r(); if (n > .45) for (let k = 0; k < 5; k++) b.flat(k % 2 ? 'field1' : 'field2', a.x0 + 4, a.z0 + 4 + k * (D - 8) / 5, a.x1 - 4, a.z0 + 3 + (k + 1) * (D - 8) / 5, .02); else for (let k = 0; k < 16; k++) tree(a.x0 + r() * W, a.z0 + r() * D, .9 + r()); }
  }
  for (let i = C.VMIN; i < C.VMAX; i++) if (i < -2 || i > 0) { const x0 = C.VX(i) + 6; b.box('paving', x0 + 44, -.05, 23, 100, .17, 32); sp.floor(x0 - 6, 7, x0 + 94, 39, .12); for (let u = 6; u < 88; u += 14) tree(x0 + u, 10.5, .75, .12); for (let u = 12; u < 88; u += 26) { lamp(x0 + u, 7.8, 2); lamp(x0 + u, 45.4, 0); } }
  // ---- buildings ----
  const { buildings: B, roofs: R } = C.makeBuildings(), box = new THREE.BoxGeometry(1, 1, 1); box.translate(0, .5, 0); const S = new Float32Array(B.length * 4), U = new Float32Array(B.length), bm = instanced(box, facadeMaterial(), B.length);
  B.forEach((o, i) => { bm.setMatrixAt(i, mx.compose(v1.set(o.x, o.y, o.z), q0.identity(), v2.set(o.w, o.h, o.d))); bm.setColorAt(i, col.setHex(o.color)); S.set([o.floor, o.bay, o.style, hash(i * 7) * 20], i * 4); U[i] = useOf(o, i) + (o.y < 1 ? 0 : 100); sp.solid(o.x, o.y, o.z, o.w, o.h, o.d); }); box.setAttribute('aS', new THREE.InstancedBufferAttribute(S, 4)); box.setAttribute('aU', new THREE.InstancedBufferAttribute(U, 1)); scene.add(bm);
  { const g = new THREE.CylinderGeometry(0, Math.SQRT1_2, 1, 4, 1); g.rotateY(Math.PI / 4); g.translate(0, .5, 0); const m = instanced(g, new THREE.MeshStandardMaterial({ roughness: .9, flatShading: true }), R.length); R.forEach((o, i) => { m.setMatrixAt(i, mx.compose(v1.set(o.x, o.y, o.z), q0, v2.set(o.w, o.h, o.d))); m.setColorAt(i, col.setHex(o.color)); }); scene.add(m); }
  // ---- highlands ----
  { const x0 = -1520, x1 = 1580, z0 = -2240, z1 = H - 19, nx = 248, nz = 88, g = new THREE.PlaneGeometry(x1 - x0, z1 - z0, nx, nz); g.rotateX(-Math.PI / 2); g.translate((x0 + x1) / 2, 0, (z0 + z1) / 2); const p = g.attributes.position, c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), y = C.hill(x, z) - .05; p.setY(i, y); col.setHSL(.24 - Math.min(.08, y * .0008), .26, .62 + hash(i) * .07 - Math.min(.14, y * .0016)); c.set([col.r, col.g, col.b], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.computeVertexNormals(); const uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 6, p.getZ(i) / 6);
    const m = new THREE.MeshStandardMaterial({ map: M.grass.map, normalMap: M.grass.normalMap, vertexColors: true, roughness: 1, color: 0xe8f0d0 }), h = new THREE.Mesh(g, m); h.receiveShadow = true; scene.add(h); }
  { const L = C.PASSLINE, P = [], U = [], I = [], Q = [], K = []; L.forEach((p, i) => { const a = L[Math.max(0, i - 1)], d = L[Math.min(L.length - 1, i + 1)], tx = d[0] - a[0], tz = d[1] - a[1], l = Math.hypot(tx, tz) || 1, nx = -tz / l, nz = tx / l; for (const s of [-1, -.34, .34, 1]) { const x = p[0] + nx * s * 5.2, z = p[1] + nz * s * 5.2; P.push(x, C.hill(x, z) + .22, z); U.push(x / 4, z / 4); } if (i) for (let k = 0; k < 3; k++) { const o = i * 4 + k; I.push(o - 4, o, o - 3, o - 3, o, o + 1); } if (i % 2 && i < L.length - 1) { const e = Q.length / 3; for (const [f, s] of [[0, -.08], [0, .08], [.5, -.08], [.5, .08]]) { const x = p[0] + (d[0] - p[0]) * f + nx * s, z = p[1] + (d[1] - p[1]) * f + nz * s; Q.push(x, C.hill(x, z) + .26, z); } K.push(e, e + 1, e + 2, e + 1, e + 3, e + 2); } });
    const mk = (P, I, U, mat) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); if (U) g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); const m = new THREE.Mesh(g, mat); m.receiveShadow = true; scene.add(m); return g; }; const a2 = M.asphalt; const g = mk(P, I, U, a2); if (g.attributes.normal.getY(0) < 0) { g.setIndex(I.map((_, i) => I[i - (i % 3) + 2 - (i % 3)])); g.computeVertexNormals(); } M.lineTwo = new THREE.MeshStandardMaterial({ color: 0xf0eee4, side: THREE.DoubleSide, roughness: .8 }); mk(Q, K, null, M.lineTwo); }
  const hr = rng(4242); for (let k = 0; k < 9000; k++) { const x = -1380 + hr() * 2800, z = H - 24 - hr() * 1000; if (!C.nearPass(x, z, 9) && Math.hypot(x - C.SUMMIT[0], z - C.SUMMIT[1]) > 34) tree(x, z, .9 + hr() * 1.3, C.hill(x, z) - .1); }
  scene.add(b.group({ cast: false }), paint.group());

  // ---- pools ----
  const cells = (list, size) => { const m = new Map(); for (const o of list) { const k = Math.floor(o[0] / size) * 1e4 + Math.floor(o[1] / size); if (!m.has(k)) m.set(k, []); m.get(k).push(o); } return m; }, TC = cells(T, 60), LC = cells(Lm, 60), near = (m, x, z, R) => { const out = [], n = Math.ceil(R / 60); for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) for (const o of m.get((Math.floor(x / 60) + i) * 1e4 + Math.floor(z / 60) + j) || []) { const d = (o[0] - x) ** 2 + (o[1] - z) ** 2; if (d < R * R) out.push([d, o]); } return out.sort((a, c) => a[0] - c[0]).map(o => o[1]); };
  const NT = 420, tg = trees(Array.from({ length: NT }, () => [0, -999, 1]), [[0, 3.8, 0, 1.8], [.9, 3.2, .4, 1.2], [-.9, 3.3, -.4, 1.2], [0, 5, 0, 1.15]], [[0, 0, 0, 0, 3, 0, .17, .1]], 80, .74, 12); tg.children.forEach(m => m.frustumCulled = false); scene.add(tg);
  const NL = 170, pole = new Builder(); pole.cyl('paintedMetal', 0, 0, 0, .1, .05, 5.6, 8).box('paintedMetal', 0, 5.58, .8, .07, .07, 1.7).box('paintedMetal', 0, 5.5, 1.5, .28, .09, .8).box('lampOn', 0, 5.47, 1.5, .2, .03, .66); const pg = pole.group().children.map(m => { const q = instanced(m.geometry, m.material, NL, false); scene.add(q); return q; }), hp = new THREE.PlaneGeometry(11, 11); hp.rotateX(-Math.PI / 2); const halo = instanced(hp, ctx.haloMat, NL, false); halo.renderOrder = 1; scene.add(halo);
  let street = new Set(), last = [1e9, 1e9]; ctx.treeTrunks = [];
  return { trees: T.length, buildings: B.length, list: { trees: T, lamps: Lm }, update(x, z) {
    if (Math.hypot(x - last[0], z - last[1]) < 22) return; last = [x, z]; const far = C.districtAt(x, z) === 'hills' ? 230 : 260, tr = near(TC, x, z, far).slice(0, NT), la = near(LC, x, z, 260).slice(0, NL);
    for (const s of ctx.treeTrunks) s.off = true; tr.slice(0, 40).forEach((t, i) => { let s = ctx.treeTrunks[i]; if (!s) ctx.treeTrunks.push(s = sp.solid(t[0], t[3], t[1], .5, 3, .5, { low: 1 })); else { s.y0 = t[3]; s.y1 = t[3] + 3; sp.move(s, t[0], t[1], .5, .5); } s.off = false; });
    for (const m of tg.children) { tr.forEach((t, i) => m.setMatrixAt(i, mx.compose(v1.set(t[0], t[3], t[1]), q0.setFromAxisAngle(up, hash(t[0] * 13 | 0) * 6.28), v2.setScalar(t[2])))); m.count = tr.length; m.instanceMatrix.needsUpdate = true; }
    la.forEach((l, i) => { const a = l[2] * Math.PI / 2, sx = Math.sin(a), cz = Math.cos(a); mx.compose(v1.set(l[0], .1, l[1]), q0.setFromAxisAngle(up, a), v2.setScalar(1)); for (const m of pg) m.setMatrixAt(i, mx); halo.setMatrixAt(i, mx.makeTranslation(l[0] + sx * 1.5, .16, l[1] + cz * 1.5)); }); for (const m of [...pg, halo]) { m.count = la.length; m.instanceMatrix.needsUpdate = true; }
    const fresh = la.slice(0, 24).map(l => ({ x: l[0] + Math.sin(l[2] * Math.PI / 2) * 1.5, y: 5, z: l[1] + Math.cos(l[2] * Math.PI / 2) * 1.5, power: 34, color: 0xffcf96, range: 17, on: n => n > .1 })); sp.lamps = [...sp.lamps.filter(l => !street.has(l)), ...fresh]; street = new Set(fresh); // lamps inside rooms and on the ship stay
  } };
}

/** A whole car in two draw calls: painted body with colours baked in, and its lights. */
const cache = new Map();
export function quickCar(make, color, kind, extra) {
  const key = color + '_' + kind + (extra || ''); let c = cache.get(key);
  if (!c) { const src = make(color, kind), body = [], light = []; if (extra === 'police') { const q = new Builder(); q.box('blue', -.3, 1.44, -.1, .5, .13, .26).box('red', .3, 1.44, -.1, .5, .13, .26).box('dark', 0, 1.42, -.1, 1.2, .03, .34).box('white', .93, .62, .1, .04, .3, 1.7).box('white', -.93, .62, .1, .04, .3, 1.7); src.add(...q.group().children); } if (extra === 'taxi') { const q = new Builder(); q.box('yellow', 0, 1.43, -.1, .6, .2, .22); src.add(...q.group().children); }
    for (const m of src.children) { const g = m.geometry.clone(), n = g.attributes.position.count, cc = new Float32Array(n * 3); for (let i = 0; i < n; i++) cc.set([m.material.color.r, m.material.color.g, m.material.color.b], i * 3); g.deleteAttribute('uv'); (m.material === M.lampOn || m.material === M.tail ? light : body).push((g.setAttribute('color', new THREE.BufferAttribute(cc, 3)), g)); }
    c = { body: mergeGeometries(body), light: light.length ? mergeGeometries(light) : null }; cache.set(key, c); }
  M.carBody ||= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .3, metalness: .3, envMapIntensity: 1.3 }); const g = new THREE.Group(), a = new THREE.Mesh(c.body, M.carBody); a.castShadow = a.receiveShadow = true; g.add(a); if (c.light) g.add(new THREE.Mesh(c.light, M.carLamp ||= new THREE.MeshBasicMaterial({ vertexColors: true }))); return g;
}
