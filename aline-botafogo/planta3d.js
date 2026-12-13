import * as THREE from './vendor/three.module.min.js';
import { OrbitControls } from './vendor/OrbitControls.js';
import { CSS2DRenderer, CSS2DObject } from './vendor/CSS2DRenderer.js';

/* Planta 3D ilustrativa do apartamento (medidas aproximadas, feita a partir das fotos e da descrição do anúncio).
   Eixos: x = largura (0 a 8,8 m), z = profundidade (0 = fachada da frente, 11,8 = fundos), y = altura. */

const LX = 8.8, LZ = 11.8, H = 2.55, HI = 1.15, T = 0.12;

const AMBIENTES = [
  { id: 'sala',     nome: 'Sala',               c: [2.4, 2.3] },
  { id: 'cozinha',  nome: 'Cozinha',            c: [1.8, 6.0] },
  { id: 'servico',  nome: 'Área de serviço',    c: [1.7, 8.8] },
  { id: 'patio',    nome: 'Pátio',              c: [1.7, 10.8] },
  { id: 'quarto1',  nome: 'Quarto 1',           c: [6.9, 2.2] },
  { id: 'quarto2',  nome: 'Quarto 2',           c: [6.5, 7.3] },
  { id: 'quarto3',  nome: 'Quarto 3',           c: [6.5, 10.3] },
  { id: 'banho1',   nome: 'Banheiro',           c: [6.1, 5.1] },
  { id: 'banho2',   nome: 'Banheiro 2',         c: [7.9, 5.1] }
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
  controls.minDistance = 3; controls.maxDistance = 30;
  controls.maxPolarAngle = 1.42;
  controls.autoRotate = true; controls.autoRotateSpeed = 0.7;
  controls.screenSpacePanning = true;
  controls.addEventListener('start', () => { controls.autoRotate = false; cartaz && cartaz(false); });

  // ----- luz -----
  scene.add(new THREE.HemisphereLight(0xf4f1ea, 0xb9a58c, 1.05));
  const sol = new THREE.DirectionalLight(0xfff1dc, 1.9);
  sol.position.set(10, 16, -6); sol.target.position.set(LX / 2, 0, LZ / 2);
  sol.castShadow = true; sol.shadow.mapSize.set(celular ? 1024 : 2048, celular ? 1024 : 2048);
  Object.assign(sol.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11, near: 1, far: 40 });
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
  const pisoSala = new THREE.MeshStandardMaterial({ map: ladrilho('#cfa883', '#a98763', 4), roughness: 0.6 });
  const pisoCoz = new THREE.MeshStandardMaterial({ map: ladrilho('#d6b793', '#b19372', 4), roughness: 0.6 });
  const pisoBan = new THREE.MeshStandardMaterial({ map: ladrilho('#eadcc4', '#cdbb9b', 6), roughness: 0.5 });
  const pisoQua = new THREE.MeshStandardMaterial({ map: ladrilho('#cfa883', '#a98763', 4), roughness: 0.6 });
  [pisoSala, pisoCoz, pisoQua].forEach(m => m.map.repeat.set(1.6, 1.6));
  pisoCoz.map.repeat.set(0.9, 0.9); pisoBan.map.repeat.set(0.9, 0.9);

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
    madeira: new THREE.MeshStandardMaterial({ color: 0x6b4a33, roughness: 0.6 }),
    madeiraEsc: new THREE.MeshStandardMaterial({ color: 0x3a281d, roughness: 0.55 }),
    cama: new THREE.MeshStandardMaterial({ color: 0xf3f1ec, roughness: 0.95 }),
    colcha: new THREE.MeshStandardMaterial({ color: 0xcfd9dd, roughness: 0.95 }),
    armario: new THREE.MeshStandardMaterial({ color: 0xe9e5dc, roughness: 0.7 }),
    granito: new THREE.MeshStandardMaterial({ color: 0x1d1f22, roughness: 0.3, metalness: 0.15 }),
    tapete: new THREE.MeshStandardMaterial({ color: 0xc9c2b4, roughness: 1 }),
    planta: new THREE.MeshStandardMaterial({ color: 0x4f7f58, roughness: 0.9 }),
    vaso: new THREE.MeshStandardMaterial({ color: 0xb98d6b, roughness: 0.8 }),
    pedra: new THREE.MeshStandardMaterial({ color: 0xb7b1a6, roughness: 0.95 })
  };
  const pisoClaro = new THREE.MeshStandardMaterial({ map: ladrilho('#e4dccd', '#c9bfac', 4), roughness: 0.55 });
  pisoClaro.map.repeat.set(2, 2);
  const pisoQuarto = new THREE.MeshStandardMaterial({ map: ladrilho('#ddd3c2', '#c2b7a2', 4), roughness: 0.55 });
  pisoQuarto.map.repeat.set(1.6, 1.6);
  const pisoCozinha = new THREE.MeshStandardMaterial({ map: ladrilho('#ece6da', '#cfc6b3', 6), roughness: 0.5 });
  pisoCozinha.map.repeat.set(1.2, 1.2);
  const pisoBanh = new THREE.MeshStandardMaterial({ map: ladrilho('#f1efe9', '#b9b4a8', 8), roughness: 0.45 });
  pisoBanh.map.repeat.set(1, 1);
  const pisoPatio = new THREE.MeshStandardMaterial({ map: ladrilho('#aaa59b', '#8d887e', 3), roughness: 0.95 });
  pisoPatio.map.repeat.set(1.4, 1.4);

  // ----- pisos -----
  piso(0, 5.0, 0, 4.4, pisoClaro);            // sala
  piso(5.0, LX, 0, 4.4, pisoQuarto);          // quarto 1
  piso(0, 3.4, 4.4, 7.8, pisoCozinha);        // cozinha
  piso(0, 3.4, 7.8, 9.8, pisoCozinha);        // área de serviço
  piso(0, 3.4, 9.8, LZ, pisoPatio);           // pátio
  piso(3.4, 5.2, 4.4, LZ, pisoClaro);         // corredor
  piso(5.2, 7.0, 4.4, 5.8, pisoBanh);         // banheiro 1
  piso(7.0, LX, 4.4, 5.8, pisoBanh);          // banheiro 2
  piso(5.2, LX, 5.8, 8.8, pisoQuarto);        // quarto 2
  piso(5.2, LX, 8.8, LZ, pisoQuarto);         // quarto 3
  caixa(LX + T * 2, 0.02, LZ + T * 2, new THREE.MeshStandardMaterial({ color: 0xd9d3c8, roughness: 1 }), LX / 2, -0.13, LZ / 2, tudo, false);

  // ----- paredes externas (somem quando a câmera está do lado de fora) -----
  ext('x', 0, 0, LX, [
    { a: 0.7, b: 2.1, y0: 0.85, y1: 2.15, t: 'janela' },
    { a: 2.9, b: 4.3, y0: 0.85, y1: 2.15, t: 'janela' },
    { a: 5.9, b: 7.9, y0: 0.9, y1: 2.15, t: 'janela' }
  ], 0, -1, LX / 2, 0);
  ext('x', LZ, 0, LX, [{ a: 6.2, b: 7.8, y0: 1.0, y1: 2.1, t: 'janela' }], 0, 1, LX / 2, LZ);
  ext('z', 0, 0, LZ, [
    { a: 2.8, b: 3.7, y0: 0, y1: 2.1, t: 'porta' },
    { a: 5.2, b: 6.4, y0: 0.95, y1: 2.1, t: 'janela' }
  ], -1, 0, 0, LZ / 2);
  ext('z', LX, 0, LZ, [
    { a: 1.0, b: 2.6, y0: 0.9, y1: 2.15, t: 'janela' },
    { a: 6.6, b: 8.0, y0: 0.9, y1: 2.15, t: 'janela' },
    { a: 10.0, b: 11.3, y0: 0.9, y1: 2.15, t: 'janela' }
  ], 1, 0, LX, LZ / 2);

  // ----- paredes internas (meia altura, pra enxergar dentro) -----
  parede('x', 4.4, 0, LX, HI, [
    { a: 1.0, b: 2.2, y0: 0, y1: HI, t: 'vao' },
    { a: 3.4, b: 5.2, y0: 0, y1: HI, t: 'vao' },
    { a: 7.6, b: 8.4, y0: 0, y1: HI, t: 'vao' }
  ], M.paredeInt, false);
  parede('z', 5.0, 0, 4.4, HI, [{ a: 1.6, b: 2.5, y0: 0, y1: HI, t: 'vao' }], M.paredeInt, false);
  parede('z', 3.4, 4.4, LZ, HI, [
    { a: 5.0, b: 6.2, y0: 0, y1: HI, t: 'vao' },
    { a: 10.2, b: 11.2, y0: 0, y1: HI, t: 'vao' }
  ], M.paredeInt, false);
  parede('z', 5.2, 4.4, LZ, HI, [
    { a: 4.8, b: 5.6, y0: 0, y1: HI, t: 'vao' },
    { a: 6.4, b: 7.3, y0: 0, y1: HI, t: 'vao' },
    { a: 9.6, b: 10.5, y0: 0, y1: HI, t: 'vao' }
  ], M.paredeInt, false);
  parede('x', 5.8, 5.2, LX, HI, [], M.paredeInt, false);
  parede('z', 7.0, 4.4, 5.8, HI, [], M.paredeInt, false);
  parede('x', 8.8, 5.2, LX, HI, [], M.paredeInt, false);
  parede('x', 7.8, 0, 3.4, HI, [{ a: 1.0, b: 2.2, y0: 0, y1: HI, t: 'vao' }], M.paredeInt, false);
  parede('x', 9.8, 0, 3.4, HI, [{ a: 1.0, b: 2.2, y0: 0, y1: HI, t: 'vao' }], M.paredeInt, false);

  // ----- sala -----
  {
    caixa(2.6, 0.012, 1.7, X.tapete, 1.5, 0.006, 1.5, tudo, false);
    // sofá
    const s = new THREE.Group(); s.position.set(1.5, 0, 0.62); tudo.add(s);
    caixa(2.0, 0.42, 0.9, X.cinza, 0, 0.21, 0, s);
    caixa(2.0, 0.42, 0.2, X.cinza, 0, 0.62, -0.35, s);
    caixa(0.2, 0.26, 0.9, X.cinza, -0.9, 0.55, 0, s); caixa(0.2, 0.26, 0.9, X.cinza, 0.9, 0.55, 0, s);
    // mesinha de centro
    caixa(0.9, 0.05, 0.5, X.madeira, 1.5, 0.38, 1.9);
    for (const [dx, dz] of [[-0.38, -0.2], [0.38, -0.2], [-0.38, 0.2], [0.38, 0.2]]) caixa(0.05, 0.36, 0.05, X.madeira, 1.5 + dx, 0.18, 1.9 + dz);
    // mesa de jantar com 4 cadeiras
    caixa(1.3, 0.05, 0.85, X.madeira, 3.6, 0.76, 3.0);
    for (const [dx, dz] of [[-0.58, -0.36], [0.58, -0.36], [-0.58, 0.36], [0.58, 0.36]]) caixa(0.06, 0.74, 0.06, X.madeira, 3.6 + dx, 0.37, 3.0 + dz);
    for (const [dx, dz] of [[-0.3, -0.62], [0.3, -0.62], [-0.3, 0.62], [0.3, 0.62]]) {
      caixa(0.42, 0.05, 0.42, X.madeira, 3.6 + dx, 0.46, 3.0 + dz);
      caixa(0.42, 0.42, 0.05, X.madeira, 3.6 + dx, 0.7, 3.0 + dz + (dz < 0 ? -0.2 : 0.2));
      for (const [ex, ez] of [[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]]) caixa(0.04, 0.44, 0.04, X.madeira, 3.6 + dx + ex, 0.22, 3.0 + dz + ez, tudo, false);
    }
    // cristaleira escura
    caixa(0.5, 1.85, 1.1, X.madeiraEsc, 4.7, 0.92, 3.7);
    caixa(0.02, 1.1, 0.9, M.vidro, 4.44, 1.25, 3.7, tudo, false);
    // TV na parede da frente
    caixa(0.9, 0.5, 0.05, M.preto, 4.1, 1.2, 0.1);
  }

  // ----- cozinha -----
  {
    caixa(0.62, 0.86, 2.6, X.armario, 0.36, 0.43, 6.15);
    caixa(0.66, 0.04, 2.6, X.granito, 0.36, 0.88, 6.15);
    caixa(0.34, 0.62, 2.2, X.armario, 0.2, 1.8, 6.15);
    for (const [bx, bz] of [[0.3, 5.7], [0.3, 6.0]]) cil(0.09, 0.09, 0.02, M.preto, bx, 0.91, bz, tudo, 18);
    caixa(0.5, 0.05, 0.5, M.inox, 0.36, 0.9, 6.85, tudo, false);
    // geladeira
    const g = new THREE.Group(); g.position.set(2.9, 0, 7.4); tudo.add(g);
    caixa(0.66, 1.75, 0.68, M.inox, 0, 0.875, 0, g);
    caixa(0.6, 0.012, 0.01, M.preto, 0, 1.2, -0.345, g);
    // mesa pequena
    caixa(0.9, 0.04, 0.6, X.madeira, 2.0, 0.74, 5.6);
    for (const [dx, dz] of [[-0.4, -0.25], [0.4, -0.25], [-0.4, 0.25], [0.4, 0.25]]) caixa(0.04, 0.72, 0.04, X.madeira, 2.0 + dx, 0.36, 5.6 + dz);
  }

  // ----- área de serviço -----
  {
    const m = new THREE.Group(); m.position.set(0.45, 0, 8.45); tudo.add(m);
    caixa(0.6, 0.85, 0.6, M.branco, 0, 0.425, 0, m);
    cil(0.2, 0.2, 0.02, M.preto, 0.0, 0.86, 0, m, 22);
    caixa(0.55, 0.85, 0.5, M.branco, 0.45, 0.425, 1.05);
    caixa(0.5, 0.12, 0.42, M.pa, 0.45, 0.88, 1.05);
    for (const dz of [-0.5, 0.5]) cil(0.012, 0.012, 1.7, M.aluminio, 2.4, 1.1, 8.3 + dz * 0.9, tudo, 6);
    caixa(0.02, 0.02, 1.5, M.aluminio, 2.4, 1.9, 8.55, tudo, false);
  }

  // ----- pátio -----
  {
    caixa(1.0, 0.07, 0.4, X.madeira, 2.2, 0.42, 10.4);
    caixa(0.06, 0.42, 0.34, X.madeira, 1.78, 0.21, 10.4); caixa(0.06, 0.42, 0.34, X.madeira, 2.62, 0.21, 10.4);
    for (const [px, pz] of [[0.5, 10.6], [3.0, 11.3]]) {
      cil(0.2, 0.15, 0.34, X.vaso, px, 0.17, pz, tudo, 14);
      const f = new THREE.Mesh(new THREE.SphereGeometry(0.28, 14, 12), X.planta); f.position.set(px, 0.62, pz); f.castShadow = true; tudo.add(f);
    }
  }

  // ----- quartos -----
  function cama(cx, cz, comp, larg, alongX, cab) {
    const g = new THREE.Group(); g.position.set(cx, 0, cz); if (!alongX) g.rotation.y = Math.PI / 2; tudo.add(g);
    caixa(comp, 0.3, larg, X.madeiraEsc, 0, 0.15, 0, g);
    caixa(comp - 0.06, 0.2, larg - 0.06, X.cama, 0, 0.4, 0, g);
    caixa(comp * 0.62, 0.05, larg - 0.04, X.colcha, -comp * 0.17 * cab, 0.52, 0, g);
    caixa(0.06, 0.8, larg + 0.04, X.madeiraEsc, cab * (comp / 2 - 0.03), 0.4, 0, g);
    for (const dz of (larg > 1.2 ? [-0.36, 0.36] : [0])) caixa(0.32, 0.12, 0.5, M.branco, cab * (comp / 2 - 0.3), 0.58, dz, g);
  }
  function armario(x, z, w, d) { caixa(w, 2.2, d, X.armario, x, 1.1, z); caixa(w - 0.04, 2.16, 0.012, X.cama, x, 1.1, z + (d / 2) * 0, tudo, false); }
  function criado(x, z) { caixa(0.42, 0.5, 0.4, X.madeira, x, 0.25, z); }
  // quarto 1
  cama(7.7, 2.2, 2.0, 1.6, true, 1); criado(8.55, 1.15); criado(8.55, 3.25); armario(5.4, 3.5, 0.55, 1.5);
  // quarto 2
  cama(7.6, 7.4, 2.0, 1.6, true, 1); criado(8.55, 6.4); criado(8.55, 8.4); armario(7.0, 6.1, 2.0, 0.55);
  // quarto 3 (duas camas de solteiro)
  cama(7.8, 9.8, 1.9, 0.9, true, 1); cama(7.8, 11.0, 1.9, 0.9, true, 1); criado(8.55, 10.4); armario(6.2, 9.1, 2.0, 0.55);

  // ----- banheiros -----
  function banheiro(x0, x1, z0, z1, invert) {
    const vz = z1 - 0.3;
    const vaso = new THREE.Group(); vaso.position.set(invert ? x1 - 0.5 : x0 + 0.5, 0, vz); tudo.add(vaso);
    caixa(0.38, 0.38, 0.16, M.branco, 0, 0.62, 0.1, vaso);
    cil(0.18, 0.14, 0.38, M.branco, 0, 0.2, -0.1, vaso, 20);
    caixa(0.36, 0.04, 0.44, M.branco, 0, 0.4, -0.1, vaso);
    const pia = new THREE.Group(); pia.position.set(invert ? x0 + 0.35 : x1 - 0.35, 0, z1 - 0.28); tudo.add(pia);
    caixa(0.5, 0.1, 0.36, M.branco, 0, 0.88, 0, pia); caixa(0.1, 0.8, 0.12, M.branco, 0, 0.4, 0.04, pia);
    cil(0.012, 0.012, 0.12, M.inox, 0, 0.99, 0, pia, 8);
    // box de vidro com chuveiro
    const bx = invert ? x1 - 0.45 : x0 + 0.45, bz = z0 + 0.45;
    caixa(0.8, 0.012, 0.8, new THREE.MeshStandardMaterial({ color: 0xd8d2c4, roughness: 0.5 }), bx, 0.006, bz, tudo, false);
    const vd = new THREE.Mesh(new THREE.BoxGeometry(0.02, 1.9, 0.8), M.vidro); vd.position.set(bx + (invert ? -0.4 : 0.4), 0.95, bz); vd.renderOrder = 2; tudo.add(vd);
    const vd2 = new THREE.Mesh(new THREE.BoxGeometry(0.8, 1.9, 0.02), M.vidro); vd2.position.set(bx, 0.95, bz + 0.4); vd2.renderOrder = 2; tudo.add(vd2);
    cil(0.025, 0.025, 0.3, M.inox, bx + (invert ? 0.3 : -0.3), 1.95, bz - 0.3, tudo, 10);
    cil(0.06, 0.06, 0.02, M.inox, bx + (invert ? 0.22 : -0.22), 2.1, bz - 0.3, tudo, 16);
  }
  banheiro(5.2, 7.0, 4.4, 5.8, false);
  banheiro(7.0, LX, 4.4, 5.8, true);

  // ----- ventiladores de teto -----
  const ventiladores = [];
  for (const [fx, fz] of [[2.5, 2.2], [6.9, 2.2], [7.0, 7.3], [7.0, 10.3]]) {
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
  const rotulos = {};
  function rotulo(txt, x, y, z, cls = '') {
    const d = document.createElement('div'); d.className = 'rot3d ' + cls; d.textContent = txt;
    const o = new CSS2DObject(d); o.position.set(x, y, z); scene.add(o); return d;
  }
  for (const a of AMBIENTES) rotulos[a.id] = rotulo(a.nome, a.c[0], 0.05, a.c[1]);
  rotulo('Entrada', -0.75, 1.1, 3.25, 'entrada');


  // ----- câmera -----
  let alvoPos = null, alvoCen = null, voo = 0;
  let vistaAtual = '3d';
  let cartaz = null;
  const POS3D = new THREE.Vector3(LX + 5.5, 11.5, -8.5);
  const POSPL = new THREE.Vector3(LX / 2, 25, LZ / 2 + 0.01);

  function kTela() { const w = host.clientWidth || 390, h = host.clientHeight || 800; const a = w / h; return a < 0.6 ? 1.9 : a < 0.8 ? 1.5 : a < 1.1 ? 1.2 : 1; }
  function p3() {
    const w = host.clientWidth || 390, h = host.clientHeight || 800;
    if (w / h < 0.8) { const b = new THREE.Vector3(LX / 2 + 3.2, 11.8, -6.4); return centro.clone().add(b.sub(centro).multiplyScalar(w / h < 0.6 ? 1.4 : 1.2)); }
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
