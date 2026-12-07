import * as THREE from './vendor/three.module.min.js';
import { OrbitControls } from './vendor/OrbitControls.js';
import { CSS2DRenderer, CSS2DObject } from './vendor/CSS2DRenderer.js';

/* =====================================================================
   Planta 3D ilustrativa da Casa Cotovelo (feita a partir do anúncio)
   ===================================================================== */
const wrap = document.getElementById('plWrap');
const host = document.getElementById('cena');
const fail = document.getElementById('plFail');
const gate = document.getElementById('plGate');

let renderer;
try {
  renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
} catch (e) {
  fail.style.display = 'grid';
  throw e;
}
const MOBILE = Math.min(screen.width, innerWidth) < 760;
const COARSE = matchMedia('(pointer:coarse)').matches;
renderer.setPixelRatio(Math.min(devicePixelRatio, MOBILE ? 1.6 : 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
host.appendChild(renderer.domElement);

const labelRenderer = new CSS2DRenderer({ element: document.getElementById('rotulos') });

const scene = new THREE.Scene();
const SKY_DAY = new THREE.Color('#cfe0e6'), SKY_NIGHT = new THREE.Color('#0a111c');
scene.background = SKY_DAY.clone();
scene.fog = new THREE.Fog(SKY_DAY.clone(), 90, 190);

const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 500);
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true; controls.dampingFactor = 0.08;
controls.minDistance = 6; controls.maxDistance = 95;
controls.maxPolarAngle = Math.PI * 0.47;
controls.screenSpacePanning = true;
controls.enableZoom = false;

function size() {
  const w = host.clientWidth || 800, h = host.clientHeight || 600;
  renderer.setSize(w, h, false);
  renderer.domElement.style.width = '100%'; renderer.domElement.style.height = '100%';
  labelRenderer.setSize(w, h);
  camera.aspect = w / h;
  camera.fov = w / h < 0.8 ? 52 : 38;
  camera.updateProjectionMatrix();
}
new ResizeObserver(size).observe(host);
size();

/* ---------------- luzes ---------------- */
const hemi = new THREE.HemisphereLight('#eaf3ff', '#5d6b4a', 1.15);
scene.add(hemi);
const sol = new THREE.DirectionalLight('#fff3df', 2.6);
sol.position.set(-24, 38, 26);
sol.castShadow = true;
sol.shadow.mapSize.set(MOBILE ? 1024 : 2048, MOBILE ? 1024 : 2048);
Object.assign(sol.shadow.camera, { left: -34, right: 34, top: 34, bottom: -34, near: 1, far: 120 });
sol.shadow.bias = -0.0004; sol.shadow.normalBias = 0.03;
scene.add(sol);

/* ---------------- texturas desenhadas em canvas ---------------- */
const rnd = (a, b) => a + Math.random() * (b - a);
function tx(w, h, draw, rx = 1, ry = 1) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}
function noise(g, w, h, n, cols, sz = [1, 3]) { for (let i = 0; i < n; i++) { g.fillStyle = cols[(Math.random() * cols.length) | 0]; const s = rnd(sz[0], sz[1]); g.fillRect(Math.random() * w, Math.random() * h, s, s); } }
const TX = {
  grama: (rx, ry) => tx(256, 256, (g, w, h) => { g.fillStyle = '#6f8f45'; g.fillRect(0, 0, w, h); noise(g, w, h, 5000, ['#5f7f3a', '#7d9c50', '#688a40', '#86a35a', '#56763a']); }, rx, ry),
  madeira: (rx, ry) => tx(256, 256, (g, w, h) => {
    const cs = ['#9a6a43', '#8d5f3b', '#a5764c', '#91633f'];
    for (let y = 0; y < h; y += 32) { g.fillStyle = cs[(y / 32) % cs.length]; g.fillRect(0, y, w, 32);
      for (let i = 0; i < 30; i++) { g.strokeStyle = 'rgba(60,35,18,.16)'; g.beginPath(); const yy = y + rnd(2, 30); g.moveTo(0, yy); g.lineTo(w, yy + rnd(-2, 2)); g.stroke(); }
      g.fillStyle = 'rgba(40,22,10,.5)'; g.fillRect(0, y, w, 1.5); g.fillRect(((y / 32) % 2 ? 90 : 200), y, 1.5, 32); }
  }, rx, ry),
  porc: (rx, ry, base = '#ebe5d9') => tx(256, 256, (g, w, h) => { g.fillStyle = base; g.fillRect(0, 0, w, h); noise(g, w, h, 1500, ['rgba(0,0,0,.04)', 'rgba(255,255,255,.12)'], [1, 3]); g.strokeStyle = 'rgba(0,0,0,.12)'; g.lineWidth = 2; g.strokeRect(0, 0, w, h); }, rx, ry),
  pedra: (rx, ry) => tx(128, 128, (g, w, h) => { g.fillStyle = '#ddd5c5'; g.fillRect(0, 0, w, h); noise(g, w, h, 1500, ['#cfc7b5', '#ebe5d8', '#c4bba7']); g.strokeStyle = 'rgba(0,0,0,.12)'; g.strokeRect(0, 0, w, h); }, rx, ry),
  telha: (rx, ry) => tx(256, 256, (g, w, h) => { g.fillStyle = '#9c4a2c'; g.fillRect(0, 0, w, h); const tw = 32, th = 42; for (let y = 0, r = 0; y < h + th; y += th - 10, r++) for (let x = (r % 2 ? -16 : 0); x < w; x += tw) { const gr = g.createLinearGradient(x, 0, x + tw, 0); gr.addColorStop(0, '#8a3f24'); gr.addColorStop(.5, ['#c46a43', '#b85f3a', '#cf7550'][(Math.random() * 3) | 0]); gr.addColorStop(1, '#7d3820'); g.fillStyle = gr; g.beginPath(); g.roundRect(x + 1, y, tw - 2, th, [0, 0, 14, 14]); g.fill(); } }, rx, ry),
  concreto: (rx, ry) => tx(256, 256, (g, w, h) => { g.fillStyle = '#b4b1aa'; g.fillRect(0, 0, w, h); noise(g, w, h, 5000, ['#a6a39c', '#bfbcb5', '#9c998f', '#c9c6bf'], [1, 2]); g.strokeStyle = 'rgba(0,0,0,.14)'; g.lineWidth = 2; g.strokeRect(0, 0, w, h); }, rx, ry),
  pastilha: (rx, ry) => tx(128, 128, (g, w, h) => { const s = 16; for (let y = 0; y < h; y += s) for (let x = 0; x < w; x += s) { g.fillStyle = ['#1f7fb8', '#2a8fc8', '#1a6ea3', '#3a9ed4', '#2384bd'][(Math.random() * 5) | 0]; g.fillRect(x + 1, y + 1, s - 2, s - 2); } }, rx, ry),
  asfalto: (rx, ry) => tx(256, 256, (g, w, h) => { g.fillStyle = '#4a4c4f'; g.fillRect(0, 0, w, h); noise(g, w, h, 4000, ['#3f4144', '#55575a', '#5c5e61'], [1, 2]); }, rx, ry)
};
const std = o => new THREE.MeshStandardMaterial(Object.assign({ roughness: .85, metalness: 0 }, o));
const M = {
  grama: std({ map: TX.grama(18, 18) }),
  gramaL: std({ map: TX.grama(7, 4) }),
  paredeExt: std({ color: '#f3eee4' }),
  paredeInt: std({ color: '#efe9dd' }),
  muro: std({ color: '#ebe5d8' }),
  laje: std({ color: '#e9e3d8' }),
  madeira: std({ map: TX.madeira(3, 3), roughness: .5 }),
  deck: std({ map: TX.madeira(5, 3), roughness: .6 }),
  porc: std({ map: TX.porc(3, 3), roughness: .35 }),
  porcB: std({ map: TX.porc(3, 3, '#e3d6bf'), roughness: .35 }),
  porcC: std({ map: TX.porc(3, 3, '#dfe6e1'), roughness: .35 }),
  pedra: std({ map: TX.pedra(4, 4), roughness: .75 }),
  telha: std({ map: TX.telha(6, 4), roughness: .7 }),
  concreto: std({ map: TX.concreto(6, 6), roughness: .9 }),
  asfalto: std({ map: TX.asfalto(10, 2), roughness: .95 }),
  pastilha: std({ map: TX.pastilha(6, 3), roughness: .3 }),
  agua: new THREE.MeshPhysicalMaterial({ color: '#45b8e6', roughness: .05, transparent: true, opacity: .72, emissive: '#1e90c8', emissiveIntensity: .08, clearcoat: 1 }),
  vidro: new THREE.MeshPhysicalMaterial({ color: '#9fc9dc', roughness: .05, transparent: true, opacity: .55, metalness: .2 }),
  branco: std({ color: '#f7f5f0', roughness: .4 }),
  preto: std({ color: '#1c1c1e', roughness: .5 }),
  inox: std({ color: '#d5d8db', roughness: .4, metalness: .1 }),
  madMov: std({ color: '#8a5a36', roughness: .6 }),
  madClara: std({ color: '#c49a6c', roughness: .6 }),
  sofa: std({ color: '#c79b6b', roughness: .95 }),
  sofa2: std({ color: '#d8cdbd', roughness: .95 }),
  lencol: std({ color: '#f4f1ea', roughness: .95 }),
  tronco: std({ color: '#6b4a32', roughness: .95 }),
  folha: std({ color: '#3f6e2e', roughness: .9, flatShading: true }),
  folha2: std({ color: '#557f34', roughness: .9, flatShading: true }),
  folha3: std({ color: '#2f5a26', roughness: .9, flatShading: true }),
  palha: std({ color: '#7b5a35', roughness: .95, flatShading: true }),
  solar: std({ color: '#1c2f52', roughness: .25, metalness: .6 }),
  linha: std({ color: '#ffffff', roughness: .8 }),
  lamp: new THREE.MeshStandardMaterial({ color: '#fff4d6', emissive: '#ffd27a', emissiveIntensity: .0 }),
  carro1: std({ color: '#e8e8ea', roughness: .35, metalness: .1 }),
  carro2: std({ color: '#3a3d42', roughness: .35, metalness: .1 }),
  carro3: std({ color: '#8d1f1f', roughness: .35, metalness: .1 }),
  carro4: std({ color: '#a9aeb5', roughness: .35, metalness: .1 })
};

/* ---------------- helpers ---------------- */
const root = new THREE.Group(); scene.add(root);
const gL1 = new THREE.Group(); root.add(gL1);           // 1º andar
const gRoof = new THREE.Group(); root.add(gRoof);       // telhados
const gNight = new THREE.Group(); root.add(gNight);     // luzes noturnas
function box(w, h, d, mat, x, y, z, parent = root, cast = true) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z); m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
}
function rect(x1, x2, y1, y2, z1, z2, mat, parent = root, cast = true) { return box(x2 - x1, y2 - y1, z2 - z1, mat, (x1 + x2) / 2, (y1 + y2) / 2, (z1 + z2) / 2, parent, cast); }
const S0 = 0.2, FH = 3.0, S1 = S0 + FH + 0.2; // topo da laje térrea, pé-direito, topo da laje superior

const cuts = []; // paredes que "abrem" no modo planta
function wall(x1, z1, x2, z2, lvl, mat = M.paredeInt, th = 0.2, parent = null) {
  const w = Math.abs(x2 - x1) || th, d = Math.abs(z2 - z1) || th;
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, 1, d), mat);
  const y0 = lvl === 1 ? S1 : S0;
  m.position.set((x1 + x2) / 2, y0 + FH / 2, (z1 + z2) / 2); m.scale.y = FH;
  m.castShadow = true; m.receiveShadow = true;
  (parent || (lvl === 1 ? gL1 : root)).add(m);
  cuts.push({ m, y0, lvl, k: 1, t: 1 });
  return m;
}
const windows = []; // vidros nas fachadas (somem quando a parede abre)
function win(x, y, z, w, h, axis, lvl) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(axis === 'x' ? w : .08, h, axis === 'x' ? .08 : w), M.vidro);
  m.position.set(x, y, z); (lvl === 1 ? gL1 : root).add(m); windows.push({ m, lvl }); return m;
}
function floorRect(x1, x2, z1, z2, mat, lvl, tint) {
  const y = (lvl === 1 ? S1 : S0) + 0.012;
  const m = rect(x1, x2, y - 0.012, y + 0.012, z1, z2, tint ? std({ color: tint, roughness: .4 }) : mat, lvl === 1 ? gL1 : root, false);
  m.castShadow = false; return m;
}

/* ---------------- terreno ---------------- */
box(160, 0.2, 160, M.grama, 0, -0.1, 0, root, false);                       // gramado geral
box(30, 0.08, 30, M.gramaL, 0, 0.0, 0, root, false);                        // lote 30x30 = 900 m²
box(160, 0.1, 9, M.asfalto, 0, 0.0, 20.5, root, false);                     // rua
rect(-80, 80, 0, 0.1, 15.1, 16.4, M.concreto, root, false);                 // calçada
for (let i = -76; i < 80; i += 9) rect(i, i + 4, 0.05, 0.06, 20.3, 20.7, M.linha, root, false);
// muro do lote (baixo, para não esconder o interior)
const MH = 1.5;
rect(-15.1, 15.1, 0, MH, -15.1, -14.9, M.muro);
rect(-15.1, -14.9, 0, MH, -15, 15, M.muro);
rect(14.9, 15.1, 0, MH, -15, 15, M.muro);
rect(-15.1, -13, 0, MH, 14.9, 15.1, M.muro);
rect(-1, 15.1, 0, MH, 14.9, 15.1, M.muro);
box(0.12, 1.3, 0.12, M.preto, -13, 0.65, 15, root); box(0.12, 1.3, 0.12, M.preto, -1, 0.65, 15, root);
// pista de entrada da garagem
rect(-13, -1, 0.08, 0.12, 14.4, 16.4, M.concreto, root, false);

/* ---------------- casa: térreo ---------------- */
// laje base
rect(-13.2, 5.2, 0, S0, -2.2, 9.2, M.laje);
// paredes externas
wall(-13, -2, 5, -2, 0, M.paredeExt, .3); wall(-13, 9, 0, 9, 0, M.paredeExt, .3);
wall(-13, -2, -13, 9, 0, M.paredeExt, .3); wall(5, -2, 5, 4, 0, M.paredeExt, .3);
[[4.85, 8.85], [4.85, 4.15], [.15, 8.85]].forEach(([x, z]) => wall(x, z, x, z, 0, M.paredeExt, .3)); // pilares da varanda
// paredes internas
wall(-13, 4, -5, 4, 0); wall(-7, -2, -7, 4, 0); wall(-3.5, -2, -3.5, 4, 0); wall(-3.5, 4, 5, 4, 0);
wall(-5, 4, -5, 9, 0);
// pisos por ambiente
floorRect(-13, -7, -2, 4, M.madeira, 0);
floorRect(-7, -3.5, -2, 4, M.porc, 0);
floorRect(-3.5, 5, -2, 4, M.porcC, 0);
floorRect(-13, -5, 4, 9, M.porcB, 0);
floorRect(-5, 0, 4, 9, M.porc, 0);
floorRect(0, 5, 4, 9, M.pedra, 0);
// vidros da fachada (frente z=9 e lateral)
[-10.5, -7.5].forEach(x => win(x, 1.7, 9.17, 2.2, 1.7, 'x', 0));
[-3.5, -0.5].forEach(x => win(x, 1.7, 9.17, 2, 1.7, 'x', 0));
[-9, -1].forEach(x => win(x, 1.6, -2.17, 2, 1.1, 'x', 0));

/* escada (hall) */
{
  const n = 16, z0 = 3.6, z1 = -0.2, x = -5.25;
  for (let i = 0; i < n; i++) {
    const top = S0 + (i + 1) * (S1 - S0) / n, z = z0 + (z1 - z0) * (i + .5) / n;
    box(1.5, top - S0, (z0 - z1) / n + .01, M.madClara, x, S0 + (top - S0) / 2, z);
  }
}

/* mobília térreo */
function sofa(x, z, ry = 0, mat = M.sofa, parent = root, y = S0) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; parent.add(g);
  box(2.2, .4, .95, mat, 0, .2, 0, g); box(2.2, .5, .25, mat, 0, .6, -.36, g);
  box(.22, .28, .95, mat, -1.08, .52, 0, g); box(.22, .28, .95, mat, 1.08, .52, 0, g);
}
function bed(x, z, ry = 0, lvl = 0) {
  const g = new THREE.Group(); g.position.set(x, lvl === 1 ? S1 : S0, z); g.rotation.y = ry; (lvl === 1 ? gL1 : root).add(g);
  box(1.8, .3, 2.1, M.madMov, 0, .15, 0, g); box(1.7, .22, 2.0, M.lencol, 0, .4, .02, g);
  box(1.8, 1.0, .12, M.madMov, 0, .55, -1.05, g); box(.6, .14, .35, M.branco, -.4, .58, -.7, g); box(.6, .14, .35, M.branco, .4, .58, -.7, g);
  box(.5, .45, .45, M.madMov, -1.2, .22, -.8, g); box(.5, .45, .45, M.madMov, 1.2, .22, -.8, g);
}
function table(x, z, w, d, ch, lvl = 0, ry = 0) {
  const g = new THREE.Group(); g.position.set(x, lvl === 1 ? S1 : S0, z); g.rotation.y = ry; (lvl === 1 ? gL1 : root).add(g);
  box(w, .08, d, M.madMov, 0, .75, 0, g); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => box(.08, .75, .08, M.madMov, a * (w / 2 - .1), .375, b * (d / 2 - .1), g));
  for (let i = 0; i < ch; i++) { const side = i % 2 ? 1 : -1, px = -w / 2 + .5 + Math.floor(i / 2) * ((w - 1) / Math.max(1, ch / 2 - 1)); box(.42, .45, .42, M.madClara, px, .22, side * (d / 2 + .3), g); }
}
sofa(-9, 8.1, Math.PI, M.sofa); sofa(-11.8, 6.2, Math.PI / 2, M.sofa2); box(1.4, .35, 1.4, M.madClara, -9, S0 + .17, 6.3);
box(3, .02, 2.2, std({ color: '#d7c4a4' }), -9, S0 + .02, 6.6, root, false);
table(-2.5, 6.6, 2.8, 1.1, 6);
bed(-10, 0.4, 0, 0);
box(1.2, 2.2, .5, M.madMov, -12.4, S0 + 1.1, 3.6);
// cozinha
box(8, .9, .6, M.inox, .75, S0 + .45, -1.5); box(3, .9, 1.1, M.branco, .5, S0 + .45, 1.3); box(1.0, 2.0, .7, M.inox, 4.4, S0 + 1.0, -1.4);
// garagem (4 vagas cobertas)
{
  rect(-13, -1, S0 + 2.8, S0 + 3.05, 9.5, 14.4, M.concreto, gRoof);   // laje/cobertura (some na vista do térreo)
  [[-13, 9.5], [-1, 9.5], [-13, 14.4], [-1, 14.4], [-7, 14.4]].forEach(([x, z]) => box(.3, 2.8, .3, M.branco, x, S0 + 1.4, z));
  rect(-13, -1, S0 - .2, S0 + .01, 9.5, 14.4, M.concreto, root, false);
  const cols = [M.carro1, M.carro2, M.carro3, M.carro4];
  cols.forEach((mt, i) => {
    const x = -11.5 + i * 3, g = new THREE.Group(); g.position.set(x, S0, 12); root.add(g);
    box(1.7, .5, 3.9, mt, 0, .5, 0, g); box(1.5, .5, 2.0, M.vidro, 0, 1.0, -.2, g);
    [[-.8, 1.2], [.8, 1.2], [-.8, -1.2], [.8, -1.2]].forEach(([a, b]) => { const w = new THREE.Mesh(new THREE.CylinderGeometry(.3, .3, .2, 12), M.preto); w.rotation.z = Math.PI / 2; w.position.set(a, .3, b); g.add(w); });
  });
}

/* ---------------- casa: 1º andar ---------------- */
// lajes (com vão da escada e pé-direito duplo sobre a sala de estar)
[[-13.2, -6.8, -2.2, 4], [-6.8, -3.3, -2.2, -0.2], [-3.3, 5.2, -2.2, 4], [-5, 5.2, 4, 9.2]].forEach(([a, b, c, d]) => rect(a, b, S0 + FH, S1, c, d, M.laje, gL1));
wall(-13, -2, 5, -2, 1, M.paredeExt, .3); wall(-13, 9, -5, 9, 1, M.paredeExt, .3); wall(-5, 9, 0, 9, 1, M.paredeExt, .3);
wall(-13, -2, -13, 9, 1, M.paredeExt, .3); wall(5, -2, 5, 4, 1, M.paredeExt, .3);
wall(-13, 4, -5, 4, 1); wall(-7, -2, -7, 4, 1); wall(-3.5, -2, -3.5, 4, 1); wall(-3.5, 4, 5, 4, 1);
wall(0.5, -2, 0.5, 4, 1); wall(-5, 4, -5, 9, 1); wall(0, 4, 0, 9, 1);
floorRect(-13, -7, -2, 4, M.madeira, 1);
floorRect(-7, -3.5, -2, -0.2, M.porc, 1);
floorRect(-3.5, 0.5, -2, 4, M.madeira, 1);
floorRect(0.5, 5, -2, 4, M.madeira, 1);
floorRect(-5, 0, 4, 9, M.madeira, 1);
floorRect(0, 5, 4, 9, M.pedra, 1);
// guarda-corpo no vão e na varanda superior
rect(-13, -5, S1, S1 + 1.0, 8.95, 9.05, M.vidro, gL1, false);
rect(-13, -12.9, S1, S1 + 1.0, 4, 9, M.vidro, gL1, false);
rect(-5.05, -4.95, S1, S1 + 1.0, 4, 9, M.vidro, gL1, false);
rect(-13, -5, S1, S1 + 1.0, 3.95, 4.05, M.vidro, gL1, false);
rect(0, 5.2, S1, S1 + 1.0, 8.95, 9.05, M.vidro, gL1, false);
rect(5.15, 5.25, S1, S1 + 1.0, 4, 9, M.vidro, gL1, false);
// vidros da fachada superior
win(-2.5, S1 + 1.7, 9.17, 2.6, 1.5, 'x', 1); win(-9, S1 + 1.6, 9.17, 5.2, 2.2, 'x', 1);
[-10, -1.5, 3].forEach(x => win(x, S1 + 1.6, -2.17, 2, 1.1, 'x', 1));
// mobília superior
bed(-10, 0.4, 0, 1); bed(-1.6, 0.4, 0, 1); bed(2.9, 0.4, 0, 1); bed(-2.5, 6.4, Math.PI / 2, 1);
table(2.5, 6.5, 1.6, .8, 4, 1);
// luminárias pendentes no pé-direito duplo
[[-10, 5.6], [-8.5, 7.2], [-11.4, 7.6], [-7, 6.2]].forEach(([x, z], i) => {
  const h = 2 + i * .45; box(.02, h, .02, M.preto, x, S1 + 1.6 - h / 2 + .5, z, gL1, false);
  const b = new THREE.Mesh(new THREE.SphereGeometry(.22, 12, 10), M.lamp); b.position.set(x, S1 - h + 2.1, z); gL1.add(b); gNight.userData.lamps = (gNight.userData.lamps || []).concat([b]);
});

/* ---------------- telhado (modo vista geral) ---------------- */
function hip(cx, cz, w, d, y, h, mat, parent = gRoof) {
  const g = new THREE.ConeGeometry(1, h, 4, 1); g.rotateY(Math.PI / 4);
  const m = new THREE.Mesh(g, mat); m.scale.set(w / Math.SQRT2, 1, d / Math.SQRT2);
  m.position.set(cx, y + h / 2, cz); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
}
const ROOF_Y = S1 + FH;
rect(-13.8, 5.8, ROOF_Y - .12, ROOF_Y + .1, -2.8, 9.8, M.paredeExt, gRoof);
hip(-4, 3.5, 19.6, 12.6, ROOF_Y + .1, 2.1, M.telha);
// painéis solares na água frontal
[[-6.6, 7.9], [-4.0, 7.9], [-1.4, 7.9], [-6.6, 6.4], [-4.0, 6.4], [-1.4, 6.4]].forEach(([x, z]) => {
  const t = (z - 3.5), y = ROOF_Y + .1 + 2.1 * (1 - t / 6.3) + .07;
  const p = box(2.3, .06, 1.3, M.solar, x, y, z, gRoof, false); p.rotation.x = Math.atan(2.1 / 6.3);
});

/* ---------------- área de lazer anexa (2 suítes + gourmet) ---------------- */
const kA = [];
function wallA(x1, z1, x2, z2, mat = M.paredeInt, th = .2) { const m = wall(x1, z1, x2, z2, 0, mat, th); cuts[cuts.length - 1].annex = true; return m; }
rect(7, 14.2, 0, S0, -3.2, 9.4, M.laje);
wallA(7, -3, 14, -3, M.paredeExt, .3); wallA(7, -3, 7, 4, M.paredeExt, .3); wallA(14, -3, 14, 4, M.paredeExt, .3);
wallA(7, 4, 14, 4, M.paredeExt, .3); wallA(10.5, -3, 10.5, 4);
floorRect(7, 10.5, -3, 4, M.madeira, 0); floorRect(10.5, 14, -3, 4, M.madeira, 0);
floorRect(7, 14, 4.2, 9.4, M.pedra, 0);
bed(8.8, -1.6, 0, 0); bed(12.3, -1.6, 0, 0);
box(1.0, 2.1, .5, M.madMov, 7.6, S0 + 1.05, 3.5); box(1.0, 2.1, .5, M.madMov, 11.1, S0 + 1.05, 3.5);
hip(10.5, .5, 8.6, 8.6, S0 + FH, 1.5, M.telha);
gRoof.children[gRoof.children.length - 1].userData.annex = true;
// gourmet: pérgola, bancada, churrasqueira, mesa
[[7.2, 4.4], [13.8, 4.4], [7.2, 9.2], [13.8, 9.2]].forEach(([x, z]) => box(.28, 2.8, .28, M.branco, x, S0 + 1.4, z));
for (let z = 4.4; z <= 9.3; z += .75) box(7, .14, .16, M.madMov, 10.5, S0 + 2.85, z, root, true);
box(.2, .18, 5, M.madMov, 7.2, S0 + 2.95, 6.8); box(.2, .18, 5, M.madMov, 13.8, S0 + 2.95, 6.8);
box(5.2, .95, .7, M.inox, 11.2, S0 + .47, 4.8); box(1.2, 1.3, .9, M.preto, 8.1, S0 + .65, 4.9); box(.35, 1.6, .35, M.concreto, 8.1, S0 + 1.4, 4.9);
table(10.5, 7.0, 3.2, 1.2, 8);

/* ---------------- piscina, deck e gazebo ---------------- */
rect(6, 14.9, 0, 0.1, 9.6, 14.9, M.deck, root, false);
rect(6.9, 12.9, 0.1, 0.16, 10.5, 14.2, M.paredeExt, root, false);
rect(7.2, 12.6, 0.05, 0.17, 10.8, 13.9, M.pastilha, root, false);
const water = new THREE.Mesh(new THREE.BoxGeometry(5.4, .04, 3.1), M.agua); water.position.set(9.9, 0.17, 12.35); water.receiveShadow = true; root.add(water);
for (let i = 0; i < 4; i++) { const l = box(1.8, .1, .6, M.branco, 7.4 + i * 1.05, .16, 9.9 + (i % 2) * .05, root, true); l.rotation.y = 0; }
{ // gazebo redondo, de palha
  const g = new THREE.Group(); g.position.set(13.7, 0, 12.4); root.add(g);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(.14, .16, 2.6, 8), M.tronco); pole.position.y = 1.3; pole.castShadow = true; g.add(pole);
  const r = new THREE.Mesh(new THREE.ConeGeometry(1.7, 1.2, 10), M.palha); r.position.y = 3.0; r.castShadow = true; g.add(r);
}

/* ---------------- gramado esportivo ---------------- */
rect(-13.5, 13.5, 0.08, 0.1, -14.2, -4.6, std({ map: TX.grama(8, 4), color: '#cfe8b0' }), root, false);
[[-13.5, 13.5, -14.2, -14.1], [-13.5, 13.5, -4.7, -4.6], [-13.5, -13.4, -14.2, -4.6], [13.4, 13.5, -14.2, -4.6], [-.05, .05, -14.2, -4.6]].forEach(([a, b, c, d]) => rect(a, b, 0.1, 0.11, c, d, M.linha, root, false));
[-12.8, 12.8].forEach(x => { box(.1, 1.6, 3, M.linha, x, .8, -9.4, root, false); box(.1, .1, 3, M.linha, x, 1.6, -9.4, root, false); });

/* ---------------- vegetação ---------------- */
function tree(x, z, s = 1) {
  const g = new THREE.Group(); g.position.set(x, 0, z); root.add(g);
  const tr = new THREE.Mesh(new THREE.CylinderGeometry(.14 * s, .2 * s, 1.8 * s, 6), M.tronco); tr.position.y = .9 * s; tr.castShadow = true; g.add(tr);
  [[0, 2.5, 0, 1.4, M.folha], [.7, 2.1, .3, 1, M.folha2], [-.6, 2.0, -.3, 1.1, M.folha3]].forEach(([a, b, c, r, mt]) => {
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(r * s, 0), mt); m.position.set(a * s, b * s, c * s); m.castShadow = true; g.add(m);
  });
}
function palm(x, z, h = 5.5) {
  const g = new THREE.Group(); g.position.set(x, 0, z); root.add(g);
  const lean = rnd(-.08, .08);
  const tr = new THREE.Mesh(new THREE.CylinderGeometry(.13, .22, h, 7), M.tronco); tr.position.y = h / 2; tr.rotation.z = lean; tr.castShadow = true; g.add(tr);
  const top = new THREE.Group(); top.position.set(-Math.sin(lean) * h, h * Math.cos(lean), 0); g.add(top);
  for (let i = 0; i < 8; i++) {
    const p = new THREE.Group(); p.rotation.y = i * Math.PI / 4 + rnd(-.2, .2); top.add(p);
    const f = new THREE.Mesh(new THREE.ConeGeometry(.3, 2.8, 4), i % 2 ? M.folha : M.folha2); f.scale.set(1, 1, .2);
    f.position.set(1.15, .15, 0); f.rotation.z = -1.25; f.castShadow = true; p.add(f);
  }
}
[[-14, -12], [-14, -6], [-14, 0], [-14, 6], [14, -12], [14, -6], [-9, -13.5], [0, -13.5], [9, -13.5], [-4, -4], [5.8, -4.6], [-1, 12.7]].forEach(([x, z], i) => tree(x, z, .85 + (i % 3) * .2));
[[14.6, 14.6], [-14, 10.5], [-14, 13.5], [14.5, 6.2], [-14.2, -9]].forEach(([x, z]) => palm(x, z, 4.6 + ((x + z) % 3)));
for (let x = -13.5; x <= -7; x += 1.8) { const s = new THREE.Mesh(new THREE.IcosahedronGeometry(.45, 0), M.folha3); s.position.set(x, .35, 9.8); s.castShadow = true; root.add(s); }

/* postes de jardim (acendem à noite) */
const lampPosts = [[-5, 16], [3, 15.4], [5.8, 9.6], [-14.4, 3], [14.4, -3], [0, -4.4]].map(([x, z]) => {
  box(.08, 1.1, .08, M.preto, x, .55, z, root, false);
  const b = new THREE.Mesh(new THREE.SphereGeometry(.14, 10, 8), M.lamp); b.position.set(x, 1.15, z); root.add(b);
  return b;
});

/* ---------------- luzes da noite ---------------- */
const nightLights = [];
[[10, 1.6, 12.3, '#40c4ff', 22], [-7, 3.5, 6, '#ffcf8a', 20], [10.5, 3, 6.5, '#ffb866', 18], [-2, 3, 1, '#ffcf8a', 16], [-6, 5.5, 3, '#ffcf8a', 16]].forEach(([x, y, z, c, d]) => {
  const l = new THREE.PointLight(c, 0, d, 1.6); l.position.set(x, y, z); scene.add(l); nightLights.push(l);
});

/* ---------------- rótulos ---------------- */
const labels = [];
function label(txt, x, y, z, set, tour) {
  const d = document.createElement('div');
  d.className = 'lb' + (tour ? ' go' : '');
  d.innerHTML = (tour ? '<i></i>' : '') + txt;
  if (tour) d.addEventListener('click', () => window.abrirTour && window.abrirTour(tour));
  const o = new CSS2DObject(d); o.position.set(x, y, z); scene.add(o);
  labels.push({ d, set });
}
// sempre visíveis (exterior)
label('A Chegada', -7, 3.6, 15.6, 'ext', 'chegada');
label('Piscina', 9.9, 1.6, 12.3, 'ext', 'piscina');
label('Área gourmet', 10.5, 3.8, 6.8, 'ext', 'gourmet');
label('Jardim e esportes', 0, 1.6, -9.4, 'ext', 'jardim');
label('Energia solar', -4, 9.7, 6.9, 'solar');
// térreo
label('Suíte master', -10, 2.0, 1, 'terreo', 'suites');
label('Hall e escada', -5.2, 3.2, 1.6, 'terreo');
label('Cozinha e copa', 0.8, 2.2, 1.5, 'terreo');
label('Sala de estar · 3 ambientes', -9, 2.0, 6.6, 'terreo', 'sala');
label('Sala de jantar', -2.5, 2.0, 6.6, 'terreo');
label('Varanda', 2.5, 2.0, 6.5, 'terreo');
label('Garagem · 4 vagas cobertas', -7, 3.6, 12, 'terreo');
// lazer (suítes anexas)
label('Suíte 06', 8.8, 2.0, 0.8, 'lazer', 'suites');
label('Suíte 07', 12.3, 2.0, 0.8, 'lazer', 'suites');
// 1º andar
label('Suíte 02', -10, S1 + 2.0, 1, 'andar1', 'suites');
label('Suíte 03', -1.6, S1 + 2.0, 1, 'andar1', 'suites');
label('Suíte 04', 2.9, S1 + 2.0, 1, 'andar1', 'suites');
label('Suíte 05', -2.5, S1 + 2.0, 6.4, 'andar1', 'suites');
label('Pé-direito duplo', -9, S1 + 1.6, 6.6, 'andar1', 'sala');
label('Varanda superior', 2.5, S1 + 1.8, 6.5, 'andar1');

/* ---------------- modos / câmera ---------------- */
const MODES = {
  geral: { k0: 1, k1: 1, kA: 1, upper: true, roof: true, cam: [-31, 24, 35], tg: [1, 2, 3], show: ['ext', 'solar'] },
  terreo: { k0: .38, k1: .38, kA: .38, upper: false, roof: false, cam: [-6, 27, 25], tg: [0, 0, 3], show: ['ext', 'terreo', 'lazer'] },
  andar1: { k0: .38, k1: .38, kA: .38, upper: true, roof: false, cam: [-7, 31, 24], tg: [-4, 3.4, 3], show: ['ext', 'andar1'] },
  lazer: { k0: 1, k1: 1, kA: .38, upper: true, roof: true, cam: [30, 17, 27], tg: [9, 1, 6], show: ['ext', 'lazer'] }
};
let mode = 'geral', tween = null;
const ui = document.getElementById('plUi');
function setMode(name, instant) {
  const m = MODES[name]; mode = name;
  gL1.visible = m.upper; gRoof.visible = m.roof;
  cuts.forEach(c => { c.t = c.annex ? m.kA : (c.lvl === 1 ? m.k1 : m.k0); });
  gRoof.children.forEach(c => { if (c.userData.annex) c.visible = (m.kA === 1); });
  windows.forEach(w => { w.m.visible = (w.lvl === 1 ? m.k1 : m.k0) === 1; });
  labels.forEach(l => l.d.classList.toggle('off', m.show.indexOf(l.set) < 0));
  [...ui.children].forEach(b => b.classList.toggle('on', b.dataset.m === name));
  const tgt = new THREE.Vector3(...m.tg);
  const far = camera.aspect < 0.8 ? 1.55 : 1; // celular em pé: afasta a câmera para caber a casa
  const to = { p: tgt.clone().add(new THREE.Vector3(...m.cam).sub(tgt).multiplyScalar(far)), t: tgt };
  if (instant) { camera.position.copy(to.p); controls.target.copy(to.t); controls.update(); tween = null; }
  else tween = { t0: performance.now(), dur: 1300, fp: camera.position.clone(), ft: controls.target.clone(), to };
}
ui.addEventListener('click', e => { const b = e.target.closest('button'); if (b) setMode(b.dataset.m); });

/* noite / dia */
let night = 0, nightT = 0;
const btnNight = document.getElementById('plNight');
btnNight.addEventListener('click', () => { nightT = nightT ? 0 : 1; btnNight.textContent = nightT ? '☀ Dia' : '☾ Noite'; });
const tmpC = new THREE.Color();
function applyNight() {
  tmpC.copy(SKY_DAY).lerp(SKY_NIGHT, night);
  scene.background.copy(tmpC); scene.fog.color.copy(tmpC);
  hemi.intensity = 1.15 - night * .85; sol.intensity = 2.6 - night * 2.35;
  sol.color.set('#fff3df').lerp(new THREE.Color('#8fa8ff'), night);
  renderer.toneMappingExposure = 1.05 + night * .25;
  nightLights.forEach(l => { l.intensity = night * 16; });
  M.lamp.emissiveIntensity = night * 2.2; M.agua.emissiveIntensity = .08 + night * .55;
  wrap.style.background = night > .5 ? '#0a111c' : '';
}

/* zoom por botões + ativação do scroll */
const tools = wrap.querySelector('.pl-tools');
function mkBtn(t, fn) { const b = document.createElement('button'); b.textContent = t; b.addEventListener('click', fn); tools.prepend(b); return b; }
function zoom(f) {
  const off = camera.position.clone().sub(controls.target);
  const len = THREE.MathUtils.clamp(off.length() * f, controls.minDistance, controls.maxDistance);
  camera.position.copy(controls.target).add(off.setLength(len));
}
mkBtn('−', () => zoom(1.25)); mkBtn('+', () => zoom(.8));
renderer.domElement.addEventListener('pointerdown', () => { controls.enableZoom = true; });
wrap.addEventListener('mouseleave', () => { if (!COARSE) controls.enableZoom = false; });

/* no celular o 3D só captura o toque depois de "Toque para explorar" */
let exploring = !COARSE;
function setExplore(on) {
  exploring = on; controls.enabled = on;
  renderer.domElement.style.touchAction = on ? 'none' : 'pan-y';
  gate.classList.toggle('on', COARSE && !on);
  controls.enableZoom = COARSE ? on : false;
  if (exitBtn) exitBtn.style.display = (COARSE && on) ? '' : 'none';
}
const exitBtn = COARSE ? mkBtn('Sair do 3D', () => setExplore(false)) : null;
document.getElementById('plGo').addEventListener('click', () => setExplore(true));
setExplore(exploring);

/* ---------------- laço de render ---------------- */
let visible = true, running = false;
new IntersectionObserver(es => { visible = es[0].isIntersecting; if (visible && !running) loop(); }, { threshold: 0.01 }).observe(wrap);
const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
function loop() {
  if (!visible) { running = false; return; }
  running = true; requestAnimationFrame(loop);
  const now = performance.now();
  if (tween) {
    const k = Math.min(1, (now - tween.t0) / tween.dur), e = ease(k);
    camera.position.lerpVectors(tween.fp, tween.to.p, e); controls.target.lerpVectors(tween.ft, tween.to.t, e);
    if (k >= 1) tween = null;
  }
  cuts.forEach(c => {
    if (Math.abs(c.t - c.k) > .002) { c.k += (c.t - c.k) * .13; } else c.k = c.t;
    c.m.scale.y = FH * c.k; c.m.position.y = c.y0 + FH * c.k / 2;
  });
  if (Math.abs(nightT - night) > .002) { night += (nightT - night) * .06; applyNight(); } else if (night !== nightT) { night = nightT; applyNight(); }
  controls.update();
  renderer.render(scene, camera); labelRenderer.render(scene, camera);
}
setMode('geral', true);
applyNight();
window.__planta = { ready: true, setMode, scene, camera, renderer, cuts: cuts.length };
loop();
