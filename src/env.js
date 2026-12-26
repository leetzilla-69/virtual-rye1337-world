// Sky, sun and moon, sea, rain, wet streets, lamp pool. Driven only by game time and weather.
import * as THREE from 'three';
import { M, canvasTex, windU } from './build.js';
import { minuteOf, hash } from './logic.js';
import { ISLANDS } from './seasim.js';

const lerp = (a, b, k) => a + (b - a) * k, sat = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), C = h => new THREE.Color(h);
// [sun height, zenith, horizon, sunlight, sun power, ambient sky, ambient ground, ambient power]
const KEYS = [
  [-.35, C(0x070d1f), C(0x16233d), C(0x8fa9e0), .35, C(0x4d66a0), C(0x2a2f42), 1.05],
  [-.1, C(0x16244a), C(0x5b4a68), C(0x9aa6d8), .3, C(0x6a76ac), C(0x3a3448), 1.1],
  [.02, C(0x33548c), C(0xf09a62), C(0xff9a55), 1.2, C(0xb3a6c4), C(0x6a5856), 1.25],
  [.16, C(0x3f78b8), C(0xf3cfa2), C(0xffc78c), 2.7, C(0xb9c6da), C(0x7b6c58), 1.0],
  [.5, C(0x2f74bd), C(0xb8d8e8), C(0xfff0d8), 3.7, C(0xc4dcf0), C(0x8c8268), 1.05],
  [1, C(0x2a6cb8), C(0xacd2e6), C(0xfff8ec), 4.0, C(0xc9e0f4), C(0x948a70), 1.05]];

export class Environment {
  constructor(scene, renderer) {
    this.scene = scene; this.renderer = renderer; this.sunDir = new THREE.Vector3(); this.night = 0; this.wet = 0; this.flash = 0; this.envAt = -1e9; this.last = null;
    scene.fog = new THREE.FogExp2(0xbcd6e2, .003);
    this.hemi = new THREE.HemisphereLight(0xffffff, 0x888888, 1); scene.add(this.hemi);
    const s = this.sun = new THREE.DirectionalLight(0xffffff, 3); s.castShadow = true; s.shadow.mapSize.set(2048, 2048); const c = s.shadow.camera; c.left = c.bottom = -34; c.right = c.top = 34; c.near = 10; c.far = 190; s.shadow.bias = -.0004; s.shadow.normalBias = .035; scene.add(s, s.target);
    this.u = { sun: { value: this.sunDir }, top: { value: C(0) }, hor: { value: C(0) }, glow: { value: C(0) }, cloud: { value: .3 }, t: { value: 0 }, night: { value: 0 }, lit: { value: C(0) }, flash: { value: 0 } };
    const sky = new THREE.ShaderMaterial({ uniforms: this.u, side: THREE.BackSide, depthWrite: false, depthTest: true, fog: false, vertexShader: 'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position=p.xyww;}', fragmentShader: `
      varying vec3 d;uniform vec3 sun,top,hor,glow,lit;uniform float cloud,t,night,flash;
      float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
      float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
      float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n(p);p=p*2.03+vec2(17.1,9.2);a*=.5;}return s;}
      void main(){vec3 v=normalize(d);float y=max(v.y,0.),sd=max(dot(v,sun),0.);
        vec3 c=mix(hor,top,pow(y,.48));c+=glow*(pow(sd,7.)*.32+pow(sd,60.)*.5)*(1.-cloud*.75);
        float disc=smoothstep(.99955,.9998,dot(v,sun));c+=glow*disc*22.*(1.-cloud)*(1.-night);
        if(night>.02&&v.y>0.){vec2 q=v.xz/(v.y+.35)*70.;float s=h(floor(q));vec2 f=fract(q)-.5;float st=step(.985,s)*smoothstep(.22,.0,length(f))*(.5+.5*sin(t*2.+s*900.));c+=vec3(.8,.88,1.)*st*night*(1.-cloud)*smoothstep(.02,.3,v.y);
          vec3 md=normalize(vec3(-.45,.55,.7));float m=dot(v,md);float moon=smoothstep(.9991,.99925,m);c=mix(c,vec3(.95,.93,.85)*(.82+.25*n(v.xy*90.)),moon*night*(1.-cloud*.8));c+=vec3(.25,.32,.5)*pow(max(m,0.),180.)*.6*night*(1.-cloud);}
        if(v.y>.0){vec2 p=v.xz/(v.y+.12)*1.15+vec2(t*.006,t*.002);float f=fb(p),e=1.-cloud;float k=smoothstep(e*.82,e*.82+.34,f);float sh=fb(p+sun.xz*.12);vec3 cc=mix(lit*.52,lit,smoothstep(-.1,.18,f-sh+.05));cc=mix(cc,hor*.95,.25);c=mix(c,cc,k*smoothstep(.0,.16,v.y)*.93);}
        c+=vec3(.7,.75,1.)*flash*.8;c=mix(c,hor,smoothstep(.05,-.02,v.y));gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 24), sky); this.sky.scale.setScalar(500); this.sky.frustumCulled = false; this.sky.renderOrder = -1; scene.add(this.sky);
    this.pm = new THREE.PMREMGenerator(renderer); this.envScene = new THREE.Scene(); const s2 = new THREE.Mesh(this.sky.geometry, sky.clone()); s2.material.uniforms = this.u; s2.scale.setScalar(50); s2.frustumCulled = false; this.envScene.add(s2);
    const gd = new THREE.Mesh(new THREE.CircleGeometry(60, 24), new THREE.MeshBasicMaterial({ color: 0x6b6a62 })); gd.rotation.x = -Math.PI / 2; gd.position.y = -3; this.envScene.add(gd); this.gd = gd;
    this.makeSea(); this.makeRain();
    this.pool = Array.from({ length: 5 }, () => { const l = new THREE.PointLight(0xffd6a0, 0, 13, 1.7); scene.add(l); return l; });
  }
  makeSea() {
    const N = 128, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'), im = g.createImageData(N, N), W = [[1, 2, 1], [3, 1, .7], [-2, 3, .6], [5, -3, .35], [4, 6, .3], [-7, 5, .22], [9, 2, .18]];
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let a = 0, b = 0; W.forEach(([u, v, k], i) => { const p = Math.cos((x * u + y * v) / N * Math.PI * 2 + i * 1.7) * k; a += p * u * .12; b += p * v * .12; }); const l = 1 / Math.hypot(a, b, 1); im.data.set([(a * l * .5 + .5) * 255, (b * l * .5 + .5) * 255, (l * .5 + .5) * 255, 255], (y * N + x) * 4); }
    g.putImageData(im, 0, 0); const t = this.seaN = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(420, 90); t.anisotropy = 8;
    const m = this.seaM = new THREE.MeshStandardMaterial({ color: 0x1d6f80, roughness: .12, metalness: .15, normalMap: t, normalScale: new THREE.Vector2(.34, .34), transparent: true, opacity: .93, envMapIntensity: 1.15 });
    const uT = this.seaT = { value: 0 }; m.onBeforeCompile = s => { s.uniforms.uT = uT; s.vertexShader = 'varying vec3 vW;\n' + s.vertexShader.replace('#include <fog_vertex>', '#include <fog_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;'); s.fragmentShader = 'varying vec3 vW;uniform float uT;\n' + s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      float sh=vW.z-54.2-sin(vW.x*.13+uT*.25)*.7-sin(vW.x*.41)*.35-sin(uT*.7)*.9;${ISLANDS.map(i => `{vec2 q=vW.xz-vec2(${i.x.toFixed(1)},${i.z.toFixed(1)});float l=length(q);if(l<${(i.r + 60).toFixed(1)}){float a=atan(q.y,q.x);float R=${i.r.toFixed(1)}*(1.+.09*sin(3.*a+${i.p.toFixed(3)})+.05*sin(5.*a+${(i.p * 2.3).toFixed(3)}));float m=l-R;${i.bay ? `m=max(m,${i.bay[2].toFixed(1)}-length(vW.xz-vec2(${i.bay[0].toFixed(1)},${i.bay[1].toFixed(1)})));` : ''}sh=min(sh,m-3.6-sin(a*9.+uT*.4)*.6-sin(uT*.7)*.8);}}`).join('')}float w1=smoothstep(1.3,.0,abs(sh-.4))*(.6+.4*sin(vW.x*3.1+sin(vW.x*.7)*4.));float w2=smoothstep(.7,.0,abs(sh-6.-sin(uT*.5+vW.x*.05)*1.6))*.45;
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.25,.68,.66),smoothstep(26.,0.,sh)*.7);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.95),clamp(w1+w2,0.,.85));diffuseColor.a=mix(diffuseColor.a,.55,smoothstep(9.,0.,sh));if(sh<-.4&&vW.z<60.)discard;`); };
    const sea = new THREE.Mesh(new THREE.PlaneGeometry(4200, 900), m); sea.rotation.x = -Math.PI / 2; sea.position.set(30, -.22, 502); sea.renderOrder = 1; this.scene.add(sea);
  }
  makeRain() {
    const n = 2600, P = new Float32Array(n * 6), S = new Float32Array(n * 2); for (let i = 0; i < n; i++) { const x = hash(i) * 36 - 18, y = hash(i + 9999) * 16, z = hash(i + 55555) * 36 - 18; P.set([x, y, z, x, y, z], i * 6); S[i * 2] = 0; S[i * 2 + 1] = 1; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('e', new THREE.BufferAttribute(S, 1));
    this.rainU = { t: { value: 0 }, o: { value: new THREE.Vector3() }, a: { value: 0 }, c: { value: C(0xffffff) } };
    const m = new THREE.ShaderMaterial({ uniforms: this.rainU, transparent: true, depthWrite: false, vertexShader: `attribute float e;uniform float t;uniform vec3 o;varying float f;void main(){vec3 p=position;p.y=mod(p.y-t*15.,16.);p.x=mod(p.x-o.x+18.,36.)-18.+o.x;p.z=mod(p.z-o.z+18.,36.)-18.+o.z;p.y+=o.y-4.+e*.55;p.x+=e*.05;f=e;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`, fragmentShader: 'uniform float a;uniform vec3 c;varying float f;void main(){gl_FragColor=vec4(c,a*f*.55);}' });
    this.rain = new THREE.LineSegments(g, m); this.rain.frustumCulled = false; this.rain.visible = false; this.rain.renderOrder = 5; this.scene.add(this.rain);
  }
  /** lamps: [{x,y,z,power,color,range,on()}] */
  update(dt, t, w, eye, indoors, lamps) {
    const h = minuteOf(t) / 60, a = (h - 6.4) / 24 * Math.PI * 2, el = Math.sin(a) * .95, day = sat((el + .06) / .2);
    this.sunDir.set(Math.cos(a) * .85, el, .42 - Math.abs(el) * .1).normalize(); const s = this.sunDir.y;
    let i = 1; while (i < KEYS.length - 1 && KEYS[i][0] < s) i++; const A = KEYS[i - 1], B = KEYS[i], k = sat((s - A[0]) / (B[0] - A[0])), mix = n => new THREE.Color().copy(A[n]).lerp(B[n], k), num = n => lerp(A[n], B[n], k);
    this.night = 1 - sat((s + .12) / .2); const grey = sat((w.cloud - .35) / .6), top = mix(1), hor = mix(2), g1 = top.getHSL({}).l, gc = v => new THREE.Color(v * .92, v * .97, v * 1.04);
    const lum = hor.r * .3 + hor.g * .55 + hor.b * .15; top.lerp(gc(lum * .62 * w.dim + .01), grey * .92); hor.lerp(gc(lum * lerp(1, .42, 1 - w.dim)), grey * .85);
    this.flash = Math.max(0, this.flash - dt * 3.5); if (w.rain > .85 && Math.random() < dt * .06) { this.flash = 1; this.onThunder?.(); }
    const U = this.u; U.top.value.copy(top); U.hor.value.copy(hor); U.glow.value.copy(mix(3)); U.cloud.value = w.cloud; U.t.value += dt; U.night.value = this.night; U.flash.value = this.flash; U.lit.value.copy(mix(3)).lerp(C(0xffffff), day * .6).multiplyScalar(lerp(.14, 1.05, day) * lerp(1, .5, grey)).lerp(hor, .3);
    this.scene.fog.color.copy(hor); this.scene.fog.density = w.fog * (indoors ? .6 : 1);
    const moon = s < .0, dir = moon ? _v.set(-.45, .55, .7).normalize() : _v.copy(this.sunDir); if (!moon && dir.y < .07) dir.y = .07;
    this.sun.color.copy(mix(3)); this.sun.intensity = num(4) * lerp(1, .06, grey) * (moon ? sat(-s / .08) : sat(s / .05 + .15)) + this.flash * 2; const q = 68 / 2048 * 4, tx = Math.round(eye.x / q) * q, tz = Math.round(eye.z / q) * q; this.sun.target.position.set(tx, 0, tz); this.sun.position.set(tx, 0, tz).addScaledVector(dir, 95);
    this.hemi.color.copy(mix(5)); this.hemi.groundColor.copy(mix(6)); this.hemi.intensity = num(7) * lerp(1, .78, grey) * (indoors ? .62 : .8) + this.flash;
    // env map refresh: only when the light has moved enough
    const key = s * 6 + w.cloud * 3; this.envAge = (this.envAge || 99) + dt; if (this.envKey === undefined || (Math.abs(key - this.envKey) > .22 && this.envAge > 3)) { this.envKey = key; this.envAge = 0; this.gd.material.color.copy(hor).multiplyScalar(.38); const rt = this.pm.fromScene(this.envScene, .02, .1, 100); this.scene.environment = rt.texture; this.last?.dispose(); this.last = rt; }
    this.scene.environmentIntensity = (indoors ? .3 : .42) * lerp(1, .9, grey);
    // wet ground
    this.wet += ((w.rain > .05 ? sat(w.rain * 1.6) : 0) - this.wet) * Math.min(1, dt * (w.rain > .05 ? .12 : .03)); const wt = this.wet;
    M.asphalt.roughness = lerp(.92, .2, wt); M.asphalt.color.setScalar(lerp(1, .5, wt)); M.asphalt.envMapIntensity = lerp(1, 2.1, wt); M.asphalt.normalScale.setScalar(lerp(1, .3, wt)); M.paving.roughness = lerp(.88, .32, wt); M.paving.color.setScalar(lerp(1, .66, wt)); M.deck.color.setScalar(lerp(1, .72, wt)); M.sand.color.setScalar(lerp(1, .82, wt));
    M.lampOn.emissiveIntensity = this.night * 2.6; const hr = h < 5 ? h + 24 : h, on = (x, y) => this.night * sat((hr - x) * 4) * sat((y - hr) * 4) * 1.15; M.winA.emissiveIntensity = on(18.6, 23.2); M.winB.emissiveIntensity = on(19.4, 24.6); M.winC.emissiveIntensity = on(20.2, 22);
    // rain
    this.rain.visible = w.rain > .02 && !indoors; if (this.rain.visible) { this.rainU.t.value += dt; this.rainU.o.value.copy(eye); this.rainU.a.value = w.rain * .8; this.rainU.c.value.copy(hor).lerp(C(0xffffff), .35); this.rain.geometry.setDrawRange(0, Math.floor(2600 * sat(w.rain + .15)) * 2); }
    // sea
    this.seaT.value += dt; this.seaN.offset.set(this.seaT.value * .012, this.seaT.value * -.02); this.seaM.color.setHex(0x1d6f80).multiplyScalar(lerp(.25, 1, day) * lerp(1, .7, grey)); windU.t.value += dt; windU.w.value = w.wind;
    // five real lights, given to the lamps nearest the viewer
    const near = lamps.filter(l => l.on(this.night)).map(l => [l, (l.x - eye.x) ** 2 + ((l.y - eye.y) * 2.2) ** 2 + (l.z - eye.z) ** 2]).sort((p, r) => p[1] - r[1]);
    this.pool.forEach((p, j) => { const l = near[j]?.[0]; if (!l || near[j][1] > 900) { p.intensity = 0; return; } p.position.set(l.x, l.y, l.z); p.color.setHex(l.color); p.distance = l.range; p.intensity = l.power * (l.inside ? lerp(.5, 1, this.night) : this.night) * sat((900 - near[j][1]) / 300); });
    return { night: this.night, day };
  }
}
const _v = new THREE.Vector3();
