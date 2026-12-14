import * as THREE from './vendor/three.module.min.js';
import { OrbitControls } from './vendor/OrbitControls.js';
import { CSS2DRenderer, CSS2DObject } from './vendor/CSS2DRenderer.js';

/* Planta 3D ilustrativa do apartamento (medidas aproximadas, feita a partir das fotos e da descrição do anúncio).
   Eixos: x = largura (0 a 7,8 m), z = profundidade (0 = fachada da frente, 8,8 = fundos), y = altura. */

const LX = 7.8, LZ = 8.8, H = 2.55, HI = 1.15, T = 0.12;

const AMBIENTES = [
  { id: 'sacada',  nome: 'Sacada',            c: [2.6, 0.85] },
  { id: 'sala',    nome: 'Sala',              c: [2.0, 3.35] },
  { id: 'copa',    nome: 'Copa',              c: [1.9, 5.85] },
  { id: 'cozinha', nome: 'Cozinha',           c: [2.0, 7.75] },
  { id: 'quarto1', nome: 'Quarto 1 (suíte)',  c: [5.75, 3.05] },
  { id: 'banho1',  nome: 'Banho da suíte',    c: [7.0, 3.35] },
  { id: 'banho2',  nome: 'Banheiro',          c: [6.2, 4.7] },
  { id: 'quarto2', nome: 'Quarto 2',          c: [5.7, 7.5] }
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
  controls.minDistance = 3; controls.maxDistance = 26;
  controls.maxPolarAngle = 1.42;
  controls.autoRotate = true; controls.autoRotateSpeed = 0.7;
  controls.screenSpacePanning = true;
  controls.addEventListener('start', () => { controls.autoRotate = false; cartaz && cartaz(false); });

  // ----- luz -----
  scene.add(new THREE.HemisphereLight(0xf4f1ea, 0xb9a58c, 1.05));
  const sol = new THREE.DirectionalLight(0xfff1dc, 1.9);
  sol.position.set(9, 14, -5); sol.target.position.set(LX / 2, 0, LZ / 2);
  sol.castShadow = true; sol.shadow.mapSize.set(celular ? 1024 : 2048, celular ? 1024 : 2048);
  Object.assign(sol.shadow.camera, { left: -9.5, right: 9.5, top: 9.5, bottom: -9.5, near: 1, far: 36 });
  sol.shadow.bias = -0.0006; sol.shadow.normalBias = 0.02;
  scene.add(sol, sol.target);

  // ----- materiais -----
  const M = {
    parede: new THREE.MeshStandardMaterial({ color: 0xf2eee7, roughness: 0.95 }),
    paredeInt: new THREE.MeshStandardMaterial({ color: 0xf5f1ea, roughness: 0.95 }),
    aluminio: new THREE.MeshStandardMaterial({ color: 0xbcc4c8, roughness: 0.35, metalness: 0.7 }),
    vidro: new THREE.MeshStandardMaterial({ color: 0xa9dbe6, roughness: 0.05, transparent: true, opacity: 0.28, depthWrite: false }),
    vidroFume: new THREE.MeshStandardMaterial({ color: 0x6f7f86, roughness: 0.05, transparent: true, opacity: 0.4, depthWrite: false }),
    inox: new THREE.MeshStandardMaterial({ color: 0xc9ced1, roughness: 0.3, metalness: 0.8 }),
    preto: new THREE.MeshStandardMaterial({ color: 0x1b1d20, roughness: 0.4 }),
    forno: new THREE.MeshStandardMaterial({ color: 0x232a2e, roughness: 0.15, metalness: 0.3 }),
    branco: new THREE.MeshStandardMaterial({ color: 0xf7f7f5, roughness: 0.35 }),
    pa: new THREE.MeshStandardMaterial({ color: 0xcfd3d6, roughness: 0.5 })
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
  function esfera(r, mat, x, y, z) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 12), mat);
    m.position.set(x, y, z); m.castShadow = true; tudo.add(m); return m;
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
        const v = new THREE.Mesh(x ? new THREE.BoxGeometry(w, h, 0.02) : new THREE.BoxGeometry(0.02, h, w), o.fume ? M.vidroFume : mGlass);
        v.position.set(x ? c : fixo, yc, x ? fixo : c); v.renderOrder = 2; g.add(v);
        const f = 0.045;
        const quad = (lw, lh, px, py) => {
          const m = new THREE.Mesh(x ? new THREE.BoxGeometry(lw, lh, T + 0.02) : new THREE.BoxGeometry(T + 0.02, lh, lw), mFrame);
          m.position.set(x ? px : fixo, py, x ? fixo : px); g.add(m);
        };
        quad(w, f, c, o.y0); quad(w, f, c, o.y1); quad(f, h, o.a, yc); quad(f, h, o.b, yc);
        if (w > 1.6) { const n = Math.floor(w / 1.1); for (let i = 1; i <= n; i++) quad(f, h, o.a + (w * i) / (n + 1), yc); }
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
    madeira: new THREE.MeshStandardMaterial({ color: 0x6b4a33, roughness: 0.6 }),
    madeiraClara: new THREE.MeshStandardMaterial({ color: 0xc9a47a, roughness: 0.6 }),
    madeiraEsc: new THREE.MeshStandardMaterial({ color: 0x3a281d, roughness: 0.55 }),
    cama: new THREE.MeshStandardMaterial({ color: 0xf3f1ec, roughness: 0.95 }),
    rosa: new THREE.MeshStandardMaterial({ color: 0xe0b1a6, roughness: 0.95 }),
    verde: new THREE.MeshStandardMaterial({ color: 0x9fd3b4, roughness: 0.95 }),
    armario: new THREE.MeshStandardMaterial({ color: 0xf0ece4, roughness: 0.7 }),
    puxador: new THREE.MeshStandardMaterial({ color: 0xc9a45a, roughness: 0.3, metalness: 0.7 }),
    armCoz: new THREE.MeshStandardMaterial({ color: 0x7f8b97, roughness: 0.6 }),
    granito: new THREE.MeshStandardMaterial({ color: 0x1d1f22, roughness: 0.3, metalness: 0.15 }),
    tapete: new THREE.MeshStandardMaterial({ color: 0xc9c2b4, roughness: 1 }),
    planta: new THREE.MeshStandardMaterial({ color: 0x4f7f58, roughness: 0.9 }),
    vaso: new THREE.MeshStandardMaterial({ color: 0xb98d6b, roughness: 0.8 }),
    azul: new THREE.MeshStandardMaterial({ color: 0x2f5f8c, roughness: 0.55 }),
    pano: new THREE.MeshStandardMaterial({ color: 0x4a78a8, roughness: 1 }),
    estofado: new THREE.MeshStandardMaterial({ color: 0xd8c7a8, roughness: 0.95 }),
    tampa: new THREE.MeshStandardMaterial({ color: 0xdfe8ea, roughness: 0.08, transparent: true, opacity: 0.6 }),
    reboco: new THREE.MeshStandardMaterial({ color: 0xeeebe4, roughness: 0.95 }),
    brasa: new THREE.MeshStandardMaterial({ color: 0x2a2220, roughness: 0.9 }),
    verniz: new THREE.MeshStandardMaterial({ color: 0x20484f, roughness: 0.55 })
  };
  const pisoClaro = new THREE.MeshStandardMaterial({ map: ladrilho('#e4dccd', '#c9bfac', 4), roughness: 0.55 });
  pisoClaro.map.repeat.set(2, 2);
  const pisoQuarto = new THREE.MeshStandardMaterial({ map: ladrilho('#ddd3c2', '#c2b7a2', 4), roughness: 0.55 });
  pisoQuarto.map.repeat.set(1.6, 1.6);
  const pisoCozinha = new THREE.MeshStandardMaterial({ map: ladrilho('#ece6da', '#cfc6b3', 6), roughness: 0.5 });
  pisoCozinha.map.repeat.set(1.2, 1.2);
  const pisoBanh = new THREE.MeshStandardMaterial({ map: ladrilho('#f1efe9', '#b9b4a8', 8), roughness: 0.45 });
  pisoBanh.map.repeat.set(1, 1);
  const pisoSacada = new THREE.MeshStandardMaterial({ map: ladrilho('#bdb8ae', '#9d988d', 3), roughness: 0.9 });
  pisoSacada.map.repeat.set(1.6, 1.6);

  // ----- pisos (sem sobreposição) -----
  piso(0, 5.0, 0, 1.7, pisoSacada);          // sacada
  piso(0, 4.0, 1.7, 5.0, pisoClaro);         // sala
  piso(4.0, 5.0, 1.7, LZ, pisoClaro);        // corredor
  piso(0, 4.0, 5.0, 6.6, pisoClaro);         // copa
  piso(0, 4.0, 6.6, LZ, pisoCozinha);        // cozinha
  piso(5.0, LX, 0, 2.6, pisoQuarto);         // quarto 1
  piso(5.0, 6.3, 2.6, 4.0, pisoQuarto);      // quarto 1 (canto)
  piso(6.3, LX, 2.6, 4.0, pisoBanh);         // banho da suíte
  piso(5.0, LX, 4.0, 5.4, pisoBanh);         // banheiro
  piso(5.0, LX, 5.4, LZ, pisoQuarto);        // quarto 2
  caixa(LX + T * 2, 0.02, LZ + T * 2, new THREE.MeshStandardMaterial({ color: 0xd9d3c8, roughness: 1 }), LX / 2, -0.13, LZ / 2, tudo, false);

  // ----- paredes externas (somem quando a câmera está do lado de fora) -----
  ext('x', 0, 0, LX, [
    { a: 0.25, b: 4.75, y0: 0.95, y1: 2.35, t: 'janela', fume: true },   // sacada com blindex fumê
    { a: 5.5, b: 7.3, y0: 0.9, y1: 2.15, t: 'janela' }
  ], 0, -1, LX / 2, 0);
  ext('x', LZ, 0, LX, [
    { a: 1.3, b: 2.5, y0: 1.05, y1: 2.0, t: 'janela' },
    { a: 4.1, b: 4.9, y0: 0, y1: 2.1, t: 'porta' }
  ], 0, 1, LX / 2, LZ);
  ext('z', 0, 0, LZ, [
    { a: 2.0, b: 2.8, y0: 0.9, y1: 2.15, t: 'janela' },
    { a: 5.3, b: 6.3, y0: 1.0, y1: 2.1, t: 'janela' }
  ], -1, 0, 0, LZ / 2);
  ext('z', LX, 0, LZ, [
    { a: 0.7, b: 2.1, y0: 0.9, y1: 2.15, t: 'janela' },
    { a: 3.0, b: 3.6, y0: 1.4, y1: 2.0, t: 'janela' },
    { a: 4.4, b: 5.0, y0: 1.4, y1: 2.0, t: 'janela' },
    { a: 6.3, b: 7.9, y0: 0.9, y1: 2.15, t: 'janela' }
  ], 1, 0, LX, LZ / 2);

  // ----- paredes internas (meia altura, pra enxergar dentro) -----
  parede('x', 1.7, 0, 5.0, HI, [{ a: 1.5, b: 3.5, y0: 0, y1: HI, t: 'vao' }], M.paredeInt, false);          // sacada | sala
  parede('z', 4.0, 1.7, LZ, HI, [
    { a: 4.1, b: 4.9, y0: 0, y1: HI, t: 'vao' },
    { a: 5.3, b: 6.3, y0: 0, y1: HI, t: 'vao' },
    { a: 7.2, b: 8.2, y0: 0, y1: HI, t: 'vao' }
  ], M.paredeInt, false);                                                                                    // corredor
  parede('z', 5.0, 0, LZ, HI, [
    { a: 2.0, b: 2.9, y0: 0, y1: HI, t: 'vao' },
    { a: 4.15, b: 4.85, y0: 0, y1: HI, t: 'vao' },
    { a: 5.8, b: 6.7, y0: 0, y1: HI, t: 'vao' }
  ], M.paredeInt, false);                                                                                    // quartos e banheiro
  parede('x', 2.6, 6.3, LX, HI, [], M.paredeInt, false);
  parede('z', 6.3, 2.6, 4.0, HI, [{ a: 2.7, b: 3.4, y0: 0, y1: HI, t: 'vao' }], M.paredeInt, false);
  parede('x', 4.0, 5.0, LX, HI, [], M.paredeInt, false);
  parede('x', 5.4, 5.0, LX, HI, [], M.paredeInt, false);

  // ----- sacada: churrasqueira, lavadora, tanque e varal -----
  {
    caixa(0.9, 1.4, 1.1, X.reboco, 0.45, 0.7, 0.85);
    caixa(0.6, H - 1.4, 0.7, X.reboco, 0.3, 1.4 + (H - 1.4) / 2, 0.85);
    caixa(0.02, 0.5, 0.62, X.brasa, 0.91, 0.78, 0.85, tudo, false);
    caixa(0.02, 0.1, 0.7, M.aluminio, 0.915, 0.5, 0.85, tudo, false);
    // lavadora coberta com pano e vasinho
    caixa(0.6, 0.85, 0.6, M.branco, 1.55, 0.425, 1.3);
    caixa(0.68, 0.02, 0.68, X.pano, 1.55, 0.86, 1.3, tudo, false);
    cil(0.1, 0.075, 0.16, X.vaso, 1.55, 0.95, 1.3, tudo, 12);
    esfera(0.12, X.planta, 1.55, 1.13, 1.3);
    // tanque
    caixa(0.6, 0.82, 0.5, M.pa, 4.55, 0.41, 1.4);
    caixa(0.62, 0.1, 0.52, M.branco, 4.55, 0.87, 1.4);
    cil(0.012, 0.012, 0.18, M.inox, 4.55, 1.0, 1.58, tudo, 8);
    // varal
    for (const dz of [0.45, 0.8, 1.15]) caixa(1.7, 0.015, 0.015, M.aluminio, 3.0, 2.25, dz, tudo, false);
    for (const dx of [-0.85, 0.85]) caixa(0.03, 0.03, 0.9, M.aluminio, 3.0 + dx, 2.26, 0.8, tudo, false);
  }

  // ----- sala -----
  {
    caixa(2.2, 0.012, 2.0, X.tapete, 2.45, 0.006, 3.3, tudo, false);
    // sofá amplo, encostado na parede da direita, de frente pra TV
    const s = new THREE.Group(); s.position.set(3.45, 0, 2.95); s.rotation.y = -Math.PI / 2; tudo.add(s);
    caixa(2.0, 0.42, 0.9, X.cinza, 0, 0.21, 0, s);
    caixa(2.0, 0.42, 0.2, X.cinza, 0, 0.62, -0.35, s);
    caixa(0.2, 0.26, 0.9, X.cinza, -0.9, 0.55, 0, s); caixa(0.2, 0.26, 0.9, X.cinza, 0.9, 0.55, 0, s);
    for (const px of [-0.5, 0.5]) caixa(0.32, 0.3, 0.12, X.rosa, px, 0.66, -0.18, s);
    // poltrona avulsa e puff
    const p = new THREE.Group(); p.position.set(3.2, 0, 4.35); p.rotation.y = -Math.PI / 2; tudo.add(p);
    caixa(0.8, 0.4, 0.75, X.cinza, 0, 0.2, 0, p);
    caixa(0.8, 0.4, 0.16, X.cinza, 0, 0.6, -0.3, p);
    caixa(0.14, 0.24, 0.75, X.cinza, -0.34, 0.5, 0, p); caixa(0.14, 0.24, 0.75, X.cinza, 0.34, 0.5, 0, p);
    cil(0.22, 0.22, 0.4, X.cinza, 2.35, 0.2, 4.45, tudo, 18);
    // mesinha de centro
    caixa(0.9, 0.05, 0.5, X.madeira, 2.3, 0.38, 3.0);
    for (const [dx, dz] of [[-0.38, -0.2], [0.38, -0.2], [-0.38, 0.2], [0.38, 0.2]]) caixa(0.05, 0.36, 0.05, X.madeira, 2.3 + dx, 0.18, 3.0 + dz);
    // rack com TV de 50" e cristaleira azul
    caixa(0.4, 0.5, 1.3, X.madeiraClara, 0.25, 0.25, 3.45);
    caixa(0.05, 0.56, 1.0, M.preto, 0.1, 1.05, 3.45);
    caixa(0.45, 1.85, 0.75, X.azul, 0.3, 0.92, 4.55);
    caixa(0.02, 1.1, 0.55, M.vidro, 0.53, 1.25, 4.55, tudo, false);
  }

  // ----- copa -----
  {
    cil(0.5, 0.5, 0.04, X.tampa, 1.9, 0.76, 5.8, tudo, 32);
    cil(0.09, 0.12, 0.74, X.madeira, 1.9, 0.37, 5.8, tudo, 14);
    cil(0.3, 0.3, 0.03, X.madeira, 1.9, 0.015, 5.8, tudo, 20);
    const cadeira = (x, z) => {
      const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = Math.atan2(1.9 - x, 5.8 - z); tudo.add(g);
      caixa(0.42, 0.07, 0.42, X.estofado, 0, 0.46, 0, g);
      caixa(0.42, 0.42, 0.06, X.estofado, 0, 0.74, -0.2, g);
      for (const [ex, ez] of [[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]]) caixa(0.04, 0.44, 0.04, X.madeira, ex, 0.22, ez, g, false);
    };
    cadeira(1.9, 5.05); cadeira(1.9, 6.55); cadeira(1.15, 5.8); cadeira(2.65, 5.8);
  }

  // ----- cozinha planejada -----
  {
    caixa(0.62, 0.86, 2.0, X.armCoz, 0.31, 0.43, 7.7);
    caixa(0.66, 0.04, 2.0, X.granito, 0.33, 0.88, 7.7);
    caixa(2.38, 0.86, 0.62, X.armCoz, 1.81, 0.43, 8.49);
    caixa(2.4, 0.04, 0.66, X.granito, 1.82, 0.88, 8.47);
    caixa(0.5, 0.012, 0.5, M.preto, 0.33, 0.91, 7.4);                        // fogão de indução
    for (const [bx, bz] of [[0.2, 7.28], [0.2, 7.52], [0.46, 7.28], [0.46, 7.52]]) cil(0.07, 0.07, 0.004, M.inox, bx, 0.918, bz, tudo, 16);
    caixa(0.02, 0.5, 0.55, M.forno, 0.63, 0.5, 7.4, tudo, false);            // forno
    caixa(0.42, 0.05, 0.5, M.inox, 0.33, 0.9, 8.15);                         // cuba
    caixa(0.34, 0.62, 2.0, X.armCoz, 0.18, 1.85, 7.7);
    caixa(2.2, 0.62, 0.34, X.armCoz, 1.8, 1.85, 8.63);
    caixa(0.46, 0.28, 0.36, M.preto, 1.2, 1.06, 8.58);                       // micro-ondas
    caixa(0.28, 0.32, 0.28, M.preto, 2.25, 1.06, 8.56);                      // airfryer
    cil(0.09, 0.09, 0.22, M.branco, 2.7, 1.0, 8.55, tudo, 14);               // chaleira
    const g = new THREE.Group(); g.position.set(3.5, 0, 8.4); tudo.add(g);
    caixa(0.68, 1.78, 0.7, M.inox, 0, 0.89, 0, g);
    caixa(0.6, 0.012, 0.01, M.preto, 0, 1.2, -0.355, g);
  }

  // ----- quartos -----
  function cama(cx, cz, comp, larg, cab, colcha) {
    const g = new THREE.Group(); g.position.set(cx, 0, cz); tudo.add(g);
    caixa(comp, 0.3, larg, X.madeiraEsc, 0, 0.15, 0, g);
    caixa(comp - 0.06, 0.2, larg - 0.06, X.cama, 0, 0.4, 0, g);
    caixa(comp * 0.62, 0.05, larg - 0.04, colcha, -comp * 0.17 * cab, 0.52, 0, g);
    caixa(0.06, 0.8, larg + 0.04, X.madeiraEsc, cab * (comp / 2 - 0.03), 0.4, 0, g);
    for (const dz of [-0.36, 0.36]) caixa(0.32, 0.12, 0.5, M.branco, cab * (comp / 2 - 0.3), 0.58, dz, g);
  }
  function armario(x, z, w, d) {
    caixa(w, 2.2, d, X.armario, x, 1.1, z);
    const n = Math.max(2, Math.round(w / 0.55));
    for (let i = 1; i < n; i++) caixa(0.014, 2.0, 0.012, M.pa, x - w / 2 + (w * i) / n, 1.1, z - d / 2 - 0.004, tudo, false);
    for (let i = 0; i < n; i += 1) caixa(0.018, 0.5, 0.02, X.puxador, x - w / 2 + (w * (i + 0.5)) / n + 0.12, 1.1, z - d / 2 - 0.012, tudo, false);
  }
  function criado(x, z) { caixa(0.42, 0.5, 0.4, X.madeira, x, 0.25, z); }
  function split(x, z) { caixa(0.8, 0.26, 0.2, M.branco, x, 2.15, z); caixa(0.7, 0.02, 0.01, M.pa, x, 2.07, z + 0.105, tudo, false); }
  // quarto 1 (suíte): cama queen
  cama(6.7, 1.3, 2.0, 1.6, 1, X.rosa); criado(7.55, 0.3); criado(7.55, 2.3); armario(5.65, 3.75, 1.1, 0.5); split(6.2, 0.16);
  // quarto 2: cama queen
  cama(6.7, 7.0, 2.0, 1.6, 1, X.verde); criado(7.55, 6.0); criado(7.55, 8.0); armario(6.0, 8.5, 2.0, 0.55); split(6.3, 5.5);

  // ----- banheiros -----
  // box [x,z], vaso [x,z] (encostado na parede de baixo), pia [x,z] (idem), vanity = material do gabinete
  function banheiro(box, vaso, pia, gab, tampo) {
    const v = new THREE.Group(); v.position.set(vaso[0], 0, vaso[1]); tudo.add(v);
    caixa(0.38, 0.38, 0.16, M.branco, 0, 0.62, 0.1, v);
    cil(0.18, 0.14, 0.38, M.branco, 0, 0.2, -0.1, v, 20);
    caixa(0.36, 0.04, 0.44, M.branco, 0, 0.4, -0.1, v);
    const p = new THREE.Group(); p.position.set(pia[0], 0, pia[1]); tudo.add(p);
    caixa(0.62, 0.7, 0.4, gab, 0, 0.35, 0, p);
    caixa(0.66, 0.04, 0.44, tampo, 0, 0.72, 0, p);
    cil(0.19, 0.16, 0.1, M.branco, 0, 0.8, 0, p, 22);
    cil(0.012, 0.012, 0.22, M.inox, 0, 0.9, 0.12, p, 8);
    const [bx, bz] = box;
    caixa(0.8, 0.012, 0.8, new THREE.MeshStandardMaterial({ color: 0xd8d2c4, roughness: 0.5 }), bx, 0.006, bz, tudo, false);
    const vd = new THREE.Mesh(new THREE.BoxGeometry(0.02, 1.9, 0.8), M.vidro); vd.position.set(bx - 0.4, 0.95, bz); vd.renderOrder = 2; tudo.add(vd);
    const vd2 = new THREE.Mesh(new THREE.BoxGeometry(0.8, 1.9, 0.02), M.vidro); vd2.position.set(bx, 0.95, bz + 0.4); vd2.renderOrder = 2; tudo.add(vd2);
    caixa(0.02, 1.9, 0.02, M.preto, bx - 0.4, 0.95, bz + 0.4, tudo, false);
    cil(0.025, 0.025, 0.3, M.inox, bx + 0.3, 1.95, bz - 0.3, tudo, 10);
    cil(0.06, 0.06, 0.02, M.inox, bx + 0.22, 2.1, bz - 0.3, tudo, 16);
    // espelho
    caixa(0.5, 0.7, 0.02, M.vidro, pia[0], 1.5, pia[1] + 0.2, tudo, false);
  }
  banheiro([7.35, 3.05], [6.65, 3.7], [7.4, 3.72], X.armario, X.granito);
  banheiro([7.35, 4.45], [6.5, 5.1], [5.7, 5.12], X.verniz, X.madeiraClara);

  // ----- ventiladores de teto -----
  const ventiladores = [];
  for (const [fx, fz] of [[2.0, 3.3], [1.9, 5.8], [2.0, 7.7], [6.2, 1.3], [6.4, 7.0]]) {
    const g = new THREE.Group(); g.position.set(fx, H - 0.28, fz); tudo.add(g);
    cil(0.02, 0.02, 0.28, M.aluminio, 0, 0.14, 0, g, 8);
    cil(0.09, 0.09, 0.07, M.branco, 0, 0, 0, g, 18);
    const rot = new THREE.Group(); g.add(rot);
    for (let i = 0; i < 3; i++) {
      const b = new THREE.Group(); b.rotation.y = i * Math.PI * 2 / 3; rot.add(b);
      const l = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.012, 0.13), new THREE.MeshStandardMaterial({ color: 0xe8e2d6, roughness: 0.6 }));
      l.position.set(0.36, -0.02, 0); l.castShadow = true; b.add(l);
    }
    ventiladores.push(rot);
  }

  // ----- rótulos -----
  function rotulo(txt, x, y, z, cls = '') {
    const d = document.createElement('div'); d.className = 'rot3d ' + cls; d.textContent = txt;
    const o = new CSS2DObject(d); o.position.set(x, y, z); scene.add(o); return d;
  }
  for (const a of AMBIENTES) rotulo(a.nome, a.c[0], 0.05, a.c[1]);
  rotulo('Entrada', 4.5, 1.1, LZ + 0.75, 'entrada');

  // ----- câmera -----
  let alvoPos = null, alvoCen = null, voo = 0;
  let vistaAtual = '3d';
  let cartaz = null;
  const POS3D = new THREE.Vector3(LX + 4.6, 10.2, -6.8);
  const POSPL = new THREE.Vector3(LX / 2, 21, LZ / 2 + 0.01);

  function kTela() { const w = host.clientWidth || 390, h = host.clientHeight || 800; const a = w / h; return a < 0.6 ? 1.9 : a < 0.8 ? 1.5 : a < 1.1 ? 1.2 : 1; }
  function p3() {
    const w = host.clientWidth || 390, h = host.clientHeight || 800;
    if (w / h < 0.8) { const b = new THREE.Vector3(LX / 2 + 2.8, 10.2, -5.2); return centro.clone().add(b.sub(centro).multiplyScalar(w / h < 0.6 ? 1.4 : 1.2)); }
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
      // alinha o azimute (frente do apê pra cima) antes de subir
      const off = camera.position.clone().sub(controls.target), r = off.length(), pol = Math.acos(Math.max(-1, Math.min(1, off.y / r)));
      camera.position.set(controls.target.x, controls.target.y + r * Math.cos(pol), controls.target.z + r * Math.sin(pol));
      controls.minAzimuthAngle = 0; controls.maxAzimuthAngle = 0;
      controls.enableRotate = false; controls.maxPolarAngle = 0.02; controls.minPolarAngle = 0;
      ir(POSPL, new THREE.Vector3(LX / 2, 0, LZ / 2), voar ? 1.0 : 0.01);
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
    ir(esc(new THREE.Vector3(a.c[0] + 2.3, 4.1, a.c[1] - 3.1), c), c, 1.0);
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
      const fora = dir.x * e.n[0] + dir.z * e.n[1] > 0.4 && camera.position.y < 12;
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
