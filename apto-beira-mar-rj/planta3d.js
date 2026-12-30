import * as THREE from './vendor/three.module.min.js';
import { OrbitControls } from './vendor/OrbitControls.js';
import { CSS2DRenderer, CSS2DObject } from './vendor/CSS2DRenderer.js';

/* Planta 3D ilustrativa (medidas e disposição aproximadas, feita a partir das filmagens da dona).
   Dois espaços independentes: A = quarto e sala (z 0 a 6,2) e B = quarto suíte (z 7,6 a 12,4).
   Eixos: x = largura, z = profundidade (0 = frente), y = altura. */

const LX = 8.4, LZ = 12.4, H = 2.55, HI = 1.15, T = 0.12;

const AMBIENTES = [
  { id: 'A',        nome: 'Quarto e sala',  c: [4.2, 3.1], k: 2.1, grupo: true },
  { id: 'B',        nome: 'Quarto suíte',   c: [3.9, 10.0], k: 1.6, grupo: true },
  { id: 'sala',     nome: 'Sala',           c: [1.7, 4.2] },
  { id: 'cozinha',  nome: 'Cozinha',        c: [2.75, 1.5] },
  { id: 'quarto',   nome: 'Quarto',         c: [5.2, 2.7] },
  { id: 'banhoA',   nome: 'Banheiro',       c: [7.5, 4.0] },
  { id: 'servico',  nome: 'Varal',          c: [7.5, 1.95] },
  { id: 'dormir',   nome: 'Cama e ar',      c: [3.0, 9.0] },
  { id: 'cafe',     nome: 'Café e frigobar', c: [2.6, 11.4] },
  { id: 'banhoB',   nome: 'Banheiro da suíte', c: [5.4, 8.9] }
];

function textura(w, h, desenho, rx = 1, ry = 1) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  desenho(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
function ladrilho(base, rejunte, n = 4) {
  return textura(256, 256, (g, w, h) => {
    g.fillStyle = rejunte; g.fillRect(0, 0, w, h);
    const s = w / n;
    const b = new THREE.Color(base);
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const k = 1 + (Math.sin(i * 12.9 + j * 78.2) * 43758.5 % 1) * 0.06 - 0.03;
      g.fillStyle = '#' + b.clone().multiplyScalar(k).getHexString();
      g.fillRect(i * s + 2, j * s + 2, s - 4, s - 4);
    }
  });
}

export function criar(host, labelsHost) {
  const celular = matchMedia('(pointer:coarse)').matches || Math.min(screen.width, screen.height) < 700;
  let renderer = null, erroGL = null;
  for (const cfg of [{ antialias: !celular, alpha: true, powerPreference: 'default' }, { antialias: false, alpha: true }, { antialias: false, alpha: false, stencil: false }]) {
    try { renderer = new THREE.WebGLRenderer(cfg); break; } catch (e) { erroGL = e; renderer = null; }
  }
  if (!renderer) throw erroGL || new Error('WebGL indisponível');
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, celular ? 1.75 : 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = celular ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
  renderer.domElement.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;touch-action:none;display:block';
  host.appendChild(renderer.domElement);

  const lr = new CSS2DRenderer();
  lr.domElement.style.cssText = 'position:absolute;inset:0;pointer-events:none;overflow:hidden';
  host.appendChild(lr.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 80);
  const centro = new THREE.Vector3(LX / 2, 0.3, LZ / 2);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true; controls.dampingFactor = 0.09;
  controls.minDistance = 3; controls.maxDistance = 48;
  controls.maxPolarAngle = 1.42;
  controls.autoRotate = true; controls.autoRotateSpeed = 0.7;
  controls.screenSpacePanning = true;
  controls.addEventListener('start', () => { controls.autoRotate = false; cartaz && cartaz(false); });

  // ----- luz -----
  scene.add(new THREE.HemisphereLight(0xf4f1ea, 0xb9a58c, 1.05));
  const sol = new THREE.DirectionalLight(0xfff1dc, 1.9);
  sol.position.set(10, 16, -6); sol.target.position.set(LX / 2, 0, LZ / 2);
  sol.castShadow = true; sol.shadow.mapSize.set(celular ? 1024 : 2048, celular ? 1024 : 2048);
  Object.assign(sol.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, near: 1, far: 50 });
  sol.shadow.bias = -0.0006; sol.shadow.normalBias = 0.02;
  scene.add(sol, sol.target);

  // ----- materiais -----
  const M = {
    parede: new THREE.MeshStandardMaterial({ color: 0xf2eee7, roughness: 0.95 }),
    paredeInt: new THREE.MeshStandardMaterial({ color: 0xf5f1ea, roughness: 0.95 }),
    divisoria: new THREE.MeshStandardMaterial({ color: 0xe0c3b3, roughness: 0.7 }),
    aluminio: new THREE.MeshStandardMaterial({ color: 0xbcc4c8, roughness: 0.35, metalness: 0.7 }),
    vidro: new THREE.MeshStandardMaterial({ color: 0xa9dbe6, roughness: 0.05, transparent: true, opacity: 0.28, depthWrite: false }),
    inox: new THREE.MeshStandardMaterial({ color: 0xc9ced1, roughness: 0.3, metalness: 0.8 }),
    preto: new THREE.MeshStandardMaterial({ color: 0x1b1d20, roughness: 0.4 }),
    forno: new THREE.MeshStandardMaterial({ color: 0x232a2e, roughness: 0.15, metalness: 0.3 }),
    branco: new THREE.MeshStandardMaterial({ color: 0xf7f7f5, roughness: 0.35 }),
    pale: new THREE.MeshStandardMaterial({ color: 0xe9ecee, roughness: 0.35, metalness: 0.1 }),
    pa: new THREE.MeshStandardMaterial({ color: 0xcfd3d6, roughness: 0.5 }),
    soleira: new THREE.MeshStandardMaterial({ color: 0xcdbfae, roughness: 0.8 })
  };
  const tudo = new THREE.Group(); scene.add(tudo);
  const exteriores = [];

  // ----- helpers -----
  function caixa(w, h, d, mat, x, y, z, pai = tudo, sombra = true) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z); m.castShadow = sombra; m.receiveShadow = true; pai.add(m); return m;
  }
  function cil(rt, rb, h, mat, x, y, z, pai = tudo, seg = 20) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
    m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; pai.add(m); return m;
  }
  function piso(x1, x2, z1, z2, mat) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(x2 - x1, 0.12, z2 - z1), mat);
    m.position.set((x1 + x2) / 2, -0.06, (z1 + z2) / 2); m.receiveShadow = true; tudo.add(m);
  }

  // eixo 'x': parede ao longo de x em z=fixo; eixo 'z': ao longo de z em x=fixo
  function parede(eixo, fixo, de, ate, alt, aberturas, mat, ext, mFrame = M.aluminio, mGlass = M.vidro) {
    const g = new THREE.Group();
    const x = eixo === 'x';
    const seg = (a, b, y0, y1) => {
      if (b - a < 0.001 || y1 - y0 < 0.001) return;
      const len = b - a, h = y1 - y0, c = (a + b) / 2;
      const m = new THREE.Mesh(x ? new THREE.BoxGeometry(len, h, T) : new THREE.BoxGeometry(T, h, len), mat);
      m.position.set(x ? c : fixo, y0 + h / 2, x ? fixo : c);
      m.castShadow = !ext; m.receiveShadow = true; g.add(m);
    };
    const ab = aberturas.slice().sort((p, q) => p.a - q.a);
    let cur = de - T / 2;
    for (const o of ab) {
      seg(cur, o.a, 0, alt);
      if (o.y0 > 0) seg(o.a, o.b, 0, o.y0);
      if (o.y1 < alt) seg(o.a, o.b, o.y1, alt);
      if (o.t === 'janela') {
        const w = o.b - o.a, h = o.y1 - o.y0, c = (o.a + o.b) / 2, yc = (o.y0 + o.y1) / 2;
        const v = new THREE.Mesh(x ? new THREE.BoxGeometry(w, h, 0.02) : new THREE.BoxGeometry(0.02, h, w), mGlass);
        v.position.set(x ? c : fixo, yc, x ? fixo : c); v.renderOrder = 2; g.add(v);
        const f = 0.045;
        const quad = (lw, lh, px, py) => {
          const m = new THREE.Mesh(x ? new THREE.BoxGeometry(lw, lh, T + 0.02) : new THREE.BoxGeometry(T + 0.02, lh, lw), mFrame);
          m.position.set(x ? px : fixo, py, x ? fixo : px); g.add(m);
        };
        quad(w, f, c, o.y0); quad(w, f, c, o.y1); quad(f, h, o.a, yc); quad(f, h, o.b, yc);
        if (w > 1.6) quad(f, h, c, yc);
      }
      cur = o.b;
    }
    seg(cur, ate + T / 2, 0, alt);
    tudo.add(g);
    return g;
  }
  function ext(eixo, fixo, de, ate, aberturas, nx, nz, cx, cz) {
    const mat = M.parede.clone(); mat.transparent = true;
    const mf = M.aluminio.clone(); mf.transparent = true;
    const mg = M.vidro.clone();
    parede(eixo, fixo, de, ate, H, aberturas, mat, true, mf, mg);
    exteriores.push({ mats: [[mat, 1], [mf, 1], [mg, 0.28]], f: 1, n: [nx, nz], c: [cx, cz] });
  }

  // ----- materiais extras -----
  const X = {
    cinza: new THREE.MeshStandardMaterial({ color: 0x8a8f94, roughness: 0.9 }),
    madeira: new THREE.MeshStandardMaterial({ color: 0x8a5a3a, roughness: 0.6 }),
    madeiraEsc: new THREE.MeshStandardMaterial({ color: 0x5a3a26, roughness: 0.55 }),
    madeiraCl: new THREE.MeshStandardMaterial({ color: 0xc9a77c, roughness: 0.65 }),
    cama: new THREE.MeshStandardMaterial({ color: 0xf6f4ef, roughness: 0.95 }),
    colcha: new THREE.MeshStandardMaterial({ color: 0xdfe3e4, roughness: 0.95 }),
    almofada: new THREE.MeshStandardMaterial({ color: 0x4a5560, roughness: 0.95 }),
    armario: new THREE.MeshStandardMaterial({ color: 0x8c6040, roughness: 0.6 }),
    armarioBr: new THREE.MeshStandardMaterial({ color: 0xf1efea, roughness: 0.6 }),
    espelho: new THREE.MeshStandardMaterial({ color: 0xc9dde3, roughness: 0.08, metalness: 0.6 }),
    granito: new THREE.MeshStandardMaterial({ color: 0x1d1f22, roughness: 0.3, metalness: 0.15 }),
    tapete: new THREE.MeshStandardMaterial({ color: 0xd8d0c0, roughness: 1 }),
    abajur: new THREE.MeshStandardMaterial({ color: 0xf0e4c8, roughness: 0.8 })
  };
  function tabuas(base, junta) {
    return textura(256, 256, (g, w, h) => {
      g.fillStyle = junta; g.fillRect(0, 0, w, h);
      const n = 6, hh = h / n, b = new THREE.Color(base);
      for (let i = 0; i < n; i++) {
        const k = 1 + (Math.sin(i * 17.3) * 43758.5 % 1) * 0.08 - 0.04;
        g.fillStyle = '#' + b.clone().multiplyScalar(k).getHexString();
        g.fillRect(0, i * hh + 1.5, w, hh - 3);
      }
    });
  }
  const pisoPorc = new THREE.MeshStandardMaterial({ map: ladrilho('#d4d3cd', '#b2b0a8', 2), roughness: 0.45 });
  pisoPorc.map.repeat.set(1.8, 1.8);
  const pisoCoz = new THREE.MeshStandardMaterial({ map: ladrilho('#cfcdc6', '#b0ada4', 3), roughness: 0.5 });
  pisoCoz.map.repeat.set(1.2, 1.2);
  const pisoServ = new THREE.MeshStandardMaterial({ map: ladrilho('#b9b6ae', '#9a978e', 3), roughness: 0.9 });
  pisoServ.map.repeat.set(1.2, 1.2);
  const pisoMad = new THREE.MeshStandardMaterial({ map: tabuas('#b98a5c', '#8f6742'), roughness: 0.55 });
  pisoMad.map.repeat.set(1.4, 1.4);
  const pisoBanh = new THREE.MeshStandardMaterial({ map: ladrilho('#f3f1ec', '#c3beb2', 6), roughness: 0.4 });
  pisoBanh.map.repeat.set(0.9, 0.9);

  // ----- pisos -----
  piso(0, 3.6, 1.2, 6.2, pisoPorc);          // A: sala
  piso(2.3, 3.6, 0, 1.2, pisoCoz);           // A: recanto do fogão
  piso(3.6, 5.2, 5.0, 6.2, pisoPorc);        // A: hall de entrada
  piso(3.6, 6.6, 1.2, 5.0, pisoMad);         // A: quarto
  piso(6.6, LX, 1.2, 2.7, pisoServ);         // A: varal
  piso(6.6, LX, 2.7, 5.0, pisoBanh);         // A: banheiro
  piso(1.6, 4.4, 7.6, 10.6, pisoMad);        // B: quarto
  piso(1.6, 3.6, 10.6, LZ, pisoMad);         // B: entrada e cantinho do café
  piso(4.4, 6.3, 7.6, 10.2, pisoBanh);       // B: banheiro

  // ----- paredes externas (somem quando a câmera está do lado de fora) -----
  const J = (a, b) => ({ a, b, y0: 0.95, y1: 2.15, t: 'janela' });
  const PT = (a, b) => ({ a, b, y0: 0, y1: 2.1, t: 'porta' });
  // A
  ext('x', 1.2, 0, 2.3, [J(0.7, 1.9)], 0, -1, 1.2, 1.2);
  ext('x', 0, 2.3, 3.6, [J(2.45, 3.45)], 0, -1, 2.95, 0);
  ext('z', 2.3, 0, 1.2, [J(0.15, 1.0)], -1, 0, 2.3, 0.6);
  ext('z', 3.6, 0, 1.2, [], 1, 0, 3.6, 0.6);
  ext('x', 1.2, 3.6, 6.6, [J(4.5, 5.8)], 0, -1, 5.1, 1.2);
  ext('x', 1.2, 6.6, LX, [J(6.8, 8.2)], 0, -1, 7.5, 1.2);
  ext('z', LX, 1.2, 5.0, [J(1.4, 2.5), { a: 3.0, b: 3.6, y0: 1.4, y1: 2.1, t: 'janela' }], 1, 0, LX, 3.1);
  ext('x', 5.0, 5.2, LX, [], 0, 1, 6.8, 5.0);
  ext('z', 5.2, 5.0, 6.2, [], 1, 0, 5.2, 5.6);
  ext('x', 6.2, 0, 5.2, [PT(3.95, 4.8)], 0, 1, 2.6, 6.2);
  ext('z', 0, 1.2, 6.2, [], -1, 0, 0, 3.7);
  // B
  ext('x', 7.6, 1.6, 6.3, [J(2.3, 3.5), { a: 5.2, b: 5.8, y0: 1.4, y1: 2.1, t: 'janela' }], 0, -1, 3.9, 7.6);
  ext('z', 6.3, 7.6, 10.2, [], 1, 0, 6.3, 8.9);
  ext('x', 10.2, 4.4, 6.3, [], 0, 1, 5.4, 10.2);
  ext('z', 4.4, 10.2, 10.6, [], 1, 0, 4.4, 10.4);
  ext('x', 10.6, 3.6, 4.4, [], 0, 1, 4.0, 10.6);
  ext('z', 3.6, 10.6, LZ, [], 1, 0, 3.6, 11.5);
  ext('x', LZ, 1.6, 3.6, [PT(2.4, 3.25)], 0, 1, 2.6, LZ);
  ext('z', 1.6, 7.6, LZ, [], -1, 0, 1.6, 10);

  // ----- paredes internas (meia altura, pra enxergar dentro) -----
  const V = (a, b) => ({ a, b, y0: 0, y1: HI, t: 'vao' });
  parede('z', 3.6, 1.2, 6.2, HI, [V(5.15, 6.05)], M.paredeInt, false);
  parede('x', 1.2, 2.3, 3.6, HI, [V(2.4, 3.35)], M.paredeInt, false);
  parede('x', 5.0, 3.6, 5.2, HI, [V(3.8, 4.65)], M.paredeInt, false);
  parede('z', 6.6, 1.2, 5.0, HI, [V(1.5, 2.3), V(2.95, 3.7)], M.paredeInt, false);
  parede('x', 2.7, 6.6, LX, HI, [], M.paredeInt, false);
  parede('x', 10.6, 1.6, 3.6, HI, [V(2.4, 3.4)], M.paredeInt, false);
  parede('z', 4.4, 7.6, 10.2, HI, [V(9.3, 10.05)], M.paredeInt, false);

  function mesaFerro(x, z, w, d, h) {
    caixa(w, 0.03, d, M.vidro, x, h, z, tudo, false);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) cil(0.015, 0.015, h, M.preto, x + sx * (w / 2 - 0.05), h / 2, z + sz * (d / 2 - 0.05), tudo, 6);
  }

  // ----- A: sala -----
  {
    // tapete claro com desenho escuro, como na sala
    const tp = new THREE.MeshStandardMaterial({ roughness: 1, map: textura(256, 256, (g, w, h) => {
      g.fillStyle = '#d9cfba'; g.fillRect(0, 0, w, h); g.strokeStyle = '#2b2c2f'; g.lineWidth = 9;
      for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const x = i * 64 + 32, y = j * 64 + 32; g.beginPath(); g.moveTo(x, y - 24); g.lineTo(x + 24, y); g.lineTo(x, y + 24); g.lineTo(x - 24, y); g.closePath(); g.stroke(); g.fillStyle = '#2b2c2f'; g.fillRect(x - 6, y - 6, 12, 12); }
    }, 1.4, 2) });
    caixa(1.35, 0.014, 2.0, tp, 1.85, 0.007, 4.3, tudo, false);
    // sofá-cama de madeira na parede da esquerda
    const s = new THREE.Group(); s.position.set(0.53, 0, 4.3); s.rotation.y = Math.PI / 2; tudo.add(s);
    caixa(1.95, 0.3, 0.84, X.madeira, 0, 0.15, 0, s);
    caixa(1.87, 0.18, 0.76, X.cama, 0, 0.39, 0, s);
    caixa(1.95, 0.55, 0.06, X.madeira, 0, 0.5, -0.4, s);
    caixa(0.06, 0.42, 0.84, X.madeira, -0.95, 0.36, 0, s); caixa(0.06, 0.42, 0.84, X.madeira, 0.95, 0.36, 0, s);
    for (const dx of [-0.6, -0.2, 0.2, 0.6]) caixa(0.36, 0.32, 0.12, X.almofada, dx, 0.62, -0.28, s);
    // mesinhas de ferro com abajur e flores
    mesaFerro(0.5, 5.8, 0.42, 0.42, 0.65);
    cil(0.05, 0.07, 0.3, X.madeiraCl, 0.5, 0.82, 5.8, tudo, 12);
    mesaFerro(2.9, 5.85, 0.42, 0.42, 0.65);
    cil(0.02, 0.02, 1.35, M.preto, 2.9, 0.68, 6.02, tudo, 8);
    cil(0.12, 0.2, 0.26, X.abajur, 2.9, 1.45, 6.02, tudo, 16);
    // mesa dobrável com duas cadeiras sob a janela
    const mx = 1.3, mz = 2.0;
    caixa(0.7, 0.04, 0.7, X.madeiraEsc, mx, 0.74, mz);
    for (const [dx, dz] of [[-0.3, -0.3], [0.3, -0.3], [-0.3, 0.3], [0.3, 0.3]]) caixa(0.04, 0.72, 0.04, X.madeiraEsc, mx + dx, 0.36, mz + dz);
    for (const l of [-1, 1]) {
      const cx = mx + l * 0.68;
      caixa(0.4, 0.04, 0.4, X.madeiraEsc, cx, 0.44, mz);
      caixa(0.04, 0.4, 0.4, X.madeiraEsc, cx + l * 0.2, 0.68, mz);
      for (const [ex, ez] of [[-0.17, -0.17], [0.17, -0.17], [-0.17, 0.17], [0.17, 0.17]]) caixa(0.03, 0.42, 0.03, X.madeiraEsc, cx + ex, 0.21, mz + ez, tudo, false);
    }
  }

  // ----- A: cozinha na parede da direita, com o fogão no recanto do arco -----
  {
    caixa(0.55, 0.84, 1.3, X.madeiraCl, 3.25, 0.42, 1.95);
    caixa(0.58, 0.04, 1.3, M.inox, 3.25, 0.86, 1.95);
    caixa(0.36, 0.02, 0.44, M.forno, 3.22, 0.885, 1.8, tudo, false);
    caixa(0.52, 0.82, 0.52, M.branco, 3.26, 0.41, 2.9);
    caixa(0.3, 0.02, 0.42, X.madeira, 3.22, 0.83, 2.9, tudo, false);
    caixa(0.17, 0.24, 0.17, M.preto, 3.26, 0.95, 2.8);
    caixa(0.34, 0.27, 0.46, M.branco, 3.36, 1.42, 2.9);
    caixa(0.6, 0.04, 0.6, X.madeira, 3.2, 0.74, 3.6);
    for (const [dx, dz] of [[-0.24, -0.24], [0.24, -0.24], [-0.24, 0.24], [0.24, 0.24]]) caixa(0.04, 0.72, 0.04, X.madeira, 3.2 + dx, 0.36, 3.6 + dz);
    cil(0.08, 0.06, 0.26, M.branco, 3.25, 0.89, 3.65, tudo, 14);
    // fogão
    caixa(0.5, 0.86, 0.52, M.inox, 3.28, 0.43, 0.55);
    caixa(0.02, 0.42, 0.42, M.forno, 3.02, 0.45, 0.55, tudo, false);
    for (const dx of [-0.12, 0.12]) for (const dz of [-0.12, 0.12]) cil(0.075, 0.075, 0.02, M.preto, 3.28 + dx, 0.875, 0.55 + dz, tudo, 16);
  }

  // ----- quartos -----
  function cama(cx, cz, comp, larg, cab, mad) {
    // comprimento ao longo de z; cab = lado da cabeceira (+1 fundos)
    const g = new THREE.Group(); g.position.set(cx, 0, cz); tudo.add(g);
    caixa(larg, 0.3, comp, mad || X.colcha, 0, 0.17, 0, g);
    caixa(larg - 0.04, 0.22, comp - 0.04, X.cama, 0, 0.42, 0, g);
    caixa(larg, 0.95, 0.12, X.colcha, 0, 0.475, cab * (comp / 2 + 0.04), g);
    for (const dx of [-0.34, 0.34]) caixa(0.52, 0.12, 0.34, M.branco, dx, 0.58, cab * (comp / 2 - 0.26), g);
  }
  // A: cama de casal com a cabeceira no fundo, armário de correr com espelho na esquerda
  cama(5.65, 3.88, 1.95, 1.45, 1);
  caixa(0.58, 2.2, 1.9, X.armario, 3.98, 1.1, 2.5);
  caixa(0.02, 1.7, 0.75, X.espelho, 4.28, 1.15, 2.95, tudo, false);
  // B: cama encostada no canto, armário branco
  cama(2.35, 8.72, 1.9, 1.38, -1, X.madeiraCl);
  caixa(0.5, 2.0, 0.6, X.armarioBr, 4.08, 1.0, 8.0);
  // B: cantinho do café
  mesaFerro(1.98, 11.25, 0.5, 0.85, 0.55);
  caixa(0.3, 0.02, 0.5, X.madeira, 1.98, 0.58, 11.25, tudo, false);
  caixa(0.17, 0.24, 0.17, M.preto, 1.98, 0.71, 11.4);
  for (const dz of [-0.12, -0.02]) cil(0.035, 0.028, 0.07, M.branco, 2.0, 0.625, 11.2 + dz, tudo, 12);

  caixa(0.5, 0.84, 0.5, M.branco, 1.95, 0.42, 12.0);  // B: frigobar

  // ----- A: varal -----
  for (const dz of [-0.45, -0.15, 0.15, 0.45]) caixa(1.3, 0.015, 0.015, M.aluminio, 7.5, 2.2, 1.95 + dz, tudo, false);

  // ----- A: porta de correr do banheiro, com papel de parede claro -----
  caixa(0.05, HI - 0.02, 0.78, new THREE.MeshStandardMaterial({ roughness: 0.9, map: textura(128, 128, (g, w, h) => {
    g.fillStyle = '#d9cec2'; g.fillRect(0, 0, w, h); g.strokeStyle = '#f3efe9'; g.lineWidth = 5;
    for (const [x, y] of [[32, 32], [96, 96], [96, 32], [32, 96]]) { g.beginPath(); g.arc(x, y, 18, 0.4, 5.2); g.stroke(); g.beginPath(); g.arc(x + 6, y - 4, 7, 2, 6); g.stroke(); }
  }, 2, 3) }), 6.5, HI / 2, 4.05);

  // ----- banheiros -----
  function banheiro(vx, vz, px, pz, bx, bz, bw, bd, abreX) {
    const vaso = new THREE.Group(); vaso.position.set(vx, 0, vz); tudo.add(vaso);
    caixa(0.38, 0.38, 0.16, M.branco, 0, 0.6, 0.14, vaso);
    cil(0.18, 0.14, 0.38, M.branco, 0, 0.2, -0.08, vaso, 20);
    caixa(0.36, 0.04, 0.44, M.branco, 0, 0.4, -0.08, vaso);
    const pia = new THREE.Group(); pia.position.set(px, 0, pz); tudo.add(pia);
    caixa(0.46, 0.1, 0.36, M.branco, 0, 0.86, 0, pia); caixa(0.1, 0.8, 0.12, M.branco, 0, 0.4, 0, pia);
    cil(0.012, 0.012, 0.14, M.inox, 0, 0.98, 0.1, pia, 8);
    caixa(bw, 0.012, bd, new THREE.MeshStandardMaterial({ color: 0xe6e2d6, roughness: 0.5 }), bx, 0.006, bz, tudo, false);
    const vd = new THREE.Mesh(abreX ? new THREE.BoxGeometry(0.02, 1.9, bd) : new THREE.BoxGeometry(bw, 1.9, 0.02), M.vidro);
    vd.position.set(abreX ? bx - bw / 2 : bx, 0.95, abreX ? bz : bz + bd / 2); vd.renderOrder = 2; tudo.add(vd);
    cil(0.09, 0.09, 0.05, M.branco, bx, 2.05, bz, tudo, 16);
  }
  banheiro(6.95, 4.62, 7.6, 4.76, 7.95, 3.45, 0.86, 1.4, true);
  caixa(0.52, 0.92, 0.52, new THREE.MeshStandardMaterial({ color: 0x5d6268, roughness: 0.4, metalness: 0.3 }), 8.08, 0.46, 4.62);  // lavadora
  cil(0.2, 0.2, 0.02, M.preto, 8.08, 0.93, 4.62, tudo, 22);
  banheiro(4.8, 9.85 - 1.1, 5.35, 10.0, 5.78, 8.35, 1.0, 1.4, true);

  // ----- ar-condicionado (sala, quarto e suíte) -----
  for (const [ax, az] of [[1.3, 1.38], [5.15, 1.38], [2.4, 7.78]]) caixa(0.85, 0.28, 0.22, M.branco, ax, 2.32, az);

  const ventiladores = [];

  // ----- rótulos -----
  const rotulos = {};
  function rotulo(txt, x, y, z, cls = '') {
    const d = document.createElement('div'); d.className = 'rot3d ' + cls; d.textContent = txt;
    const o = new CSS2DObject(d); o.position.set(x, y, z); scene.add(o); return d;
  }
  for (const a of AMBIENTES) if (!a.grupo) rotulos[a.id] = rotulo(a.nome, a.c[0], 0.05, a.c[1]);
  rotulo('Entrada', 4.4, 0.4, 6.6, 'entrada');
  rotulo('Entrada', 2.8, 0.4, 12.9, 'entrada');


  // ----- câmera -----
  let alvoPos = null, alvoCen = null, voo = 0;
  let vistaAtual = '3d';
  let cartaz = null;
  const POS3D = new THREE.Vector3(LX + 9.2, 15.8, -8.3);
  const POSPL = new THREE.Vector3(LX / 2, 24, LZ / 2 + 0.01);

  function kTela() { const w = host.clientWidth || 390, h = host.clientHeight || 800; const a = w / h; return a < 0.6 ? 1.9 : a < 0.8 ? 1.5 : a < 1.1 ? 1.2 : 1; }
  function p3() {
    const w = host.clientWidth || 390, h = host.clientHeight || 800;
    if (w / h < 0.8) { const b = new THREE.Vector3(LX / 2 + 4.0, 13.5, -5.0); return centro.clone().add(b.sub(centro).multiplyScalar(w / h < 0.6 ? 1.66 : 1.35)); }
    return esc(POS3D, centro);
  }
  function esc(pos, cen) { return cen.clone().add(pos.clone().sub(cen).multiplyScalar(kTela())); }
  function ir(pos, cen, dur = 1.1) {
    alvoPos = { de: camera.position.clone(), para: pos.clone() };
    alvoCen = { de: controls.target.clone(), para: cen.clone() };
    voo = { t: 0, dur };
  }
  function reset() {
    setVista('3d', true);
  }
  function setVista(v, voar = true) {
    vistaAtual = v;
    controls.autoRotate = false;
    host.classList.toggle('planta', v === 'planta');
    if (v === 'planta') {
      // alinha o azimute (frente da casa pra cima) antes de subir
      const off = camera.position.clone().sub(controls.target), r = off.length(), pol = Math.acos(Math.max(-1, Math.min(1, off.y / r)));
      camera.position.set(controls.target.x, controls.target.y + r * Math.cos(pol), controls.target.z + r * Math.sin(pol));
      controls.minAzimuthAngle = 0; controls.maxAzimuthAngle = 0;
      controls.enableRotate = false; controls.maxPolarAngle = 0.02; controls.minPolarAngle = 0;
      const largo = (host.clientWidth || 390) > (host.clientHeight || 800), dz = largo ? 1.6 : 0;
      ir(new THREE.Vector3(POSPL.x, largo ? 32 : 24, POSPL.z + dz), new THREE.Vector3(LX / 2, 0, LZ / 2 + dz), voar ? 1.0 : 0.01);
    } else {
      controls.minAzimuthAngle = -Infinity; controls.maxAzimuthAngle = Infinity;
      controls.enableRotate = true; controls.maxPolarAngle = 1.42; controls.minPolarAngle = 0;
      ir(p3(), centro, voar ? 1.0 : 0.01);
    }
  }
  function focar(id) {
    const a = AMBIENTES.find(x => x.id === id); if (!a) return;
    controls.autoRotate = false;
    controls.minAzimuthAngle = -Infinity; controls.maxAzimuthAngle = Infinity;
    controls.enableRotate = true; controls.maxPolarAngle = 1.42; controls.minPolarAngle = 0;
    vistaAtual = '3d';
    const c = new THREE.Vector3(a.c[0], 0.3, a.c[1]);
    host.classList.remove('planta');
    const k = a.k || 1;
    ir(esc(new THREE.Vector3(a.c[0] + 2.3 * k, 0.3 + 3.8 * k, a.c[1] + (a.c[1] > 7 ? 3.1 : -3.1) * k), c), c, 1.0);
  }

  function resize() {
    const w = host.clientWidth || 300, h = host.clientHeight || 300;
    renderer.setSize(w, h, false); lr.setSize(w, h);
    camera.aspect = w / h;
    const estreito = w / h < 0.8;
    camera.fov = estreito ? 52 : 38;
    camera.updateProjectionMatrix();
  }
  const ro = new ResizeObserver(resize); ro.observe(host);

  // ----- loop -----
  let rodando = false, rid = 0;
  const relogio = new THREE.Clock();
  const dir = new THREE.Vector3();
  function quadro() {
    if (!rodando) return;
    rid = requestAnimationFrame(quadro);
    const dt = Math.min(relogio.getDelta(), 0.05);
    if (voo && voo.t < 1) {
      voo.t = Math.min(1, voo.t + dt / voo.dur);
      const k = 1 - Math.pow(1 - voo.t, 3);
      camera.position.lerpVectors(alvoPos.de, alvoPos.para, k);
      controls.target.lerpVectors(alvoCen.de, alvoCen.para, k);
    }
    for (const r of ventiladores) r.rotation.y += dt * 2.4;
    for (const e of exteriores) {
      dir.set(camera.position.x - e.c[0], 0, camera.position.z - e.c[1]);
      const fora = dir.x * e.n[0] + dir.z * e.n[1] > 0.4 && camera.position.y < 23.2;
      const alvo = fora ? 0.06 : 1;
      e.f += (alvo - e.f) * Math.min(1, dt * 8);
      for (const [m, base] of e.mats) { m.opacity = base * e.f; if (base === 1) m.depthWrite = e.f > 0.9; }
    }
    controls.update();
    renderer.render(scene, camera);
    lr.render(scene, camera);
  }
  function abrir(cb) {
    cartaz = cb || null;
    resize();
    if (!rodando) { rodando = true; relogio.getDelta(); quadro(); }
  }
  function parar() { rodando = false; cancelAnimationFrame(rid); }
  function inicio() {
    host.classList.remove('planta');
    camera.position.copy(p3()); controls.target.copy(centro); controls.autoRotate = (host.clientWidth || 390) / (host.clientHeight || 800) >= 0.8;
    vistaAtual = '3d'; controls.minAzimuthAngle = -Infinity; controls.maxAzimuthAngle = Infinity; controls.enableRotate = true; controls.maxPolarAngle = 1.42; controls.minPolarAngle = 0; voo = 0;
    camera.lookAt(centro);
  }
  inicio();

  return { abrir, parar, resize, focar, setVista, reset, inicio, ambientes: AMBIENTES, get vista() { return vistaAtual; } };
}
