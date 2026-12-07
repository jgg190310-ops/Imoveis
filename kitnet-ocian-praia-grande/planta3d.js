import * as THREE from './vendor/three.module.min.js';
import { OrbitControls } from './vendor/OrbitControls.js';
import { CSS2DRenderer, CSS2DObject } from './vendor/CSS2DRenderer.js';

/* Planta 3D ilustrativa da kitnet (medidas aproximadas, feita a partir das fotos e dos vídeos, sem a planta original).
   Eixos: x = largura (0 a 3,8 m), z = profundidade (0 = janela da frente, 6,2 = porta de entrada), y = altura. */

const LX = 3.8, LZ = 6.2, H = 2.55, HI = 1.15, T = 0.12;
const ZCOZ = 4.3;      // onde começam cozinha e banheiro
const XBAN = 2.2;      // onde começa o banheiro

const AMBIENTES = [
  { id: 'sala',     nome: 'Quarto e sala', c: [1.9, 2.1],  cam: [4.2, 4.6, -1.0] },
  { id: 'cozinha',  nome: 'Cozinha',       c: [1.1, 5.25], cam: [3.7, 4.2, 2.3] },
  { id: 'banheiro', nome: 'Banheiro',      c: [3.0, 5.25], cam: [0.3, 4.2, 2.5] }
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
      const k = 1 + (Math.sin(i * 12.9 + j * 78.2) * 43758.5 % 1) * 0.05 - 0.025;
      g.fillStyle = '#' + b.clone().multiplyScalar(k).getHexString();
      g.fillRect(i * s + 2, j * s + 2, s - 4, s - 4);
    }
  });
}
/* roupa de cama com estrelas-do-mar (azul, laranja e amarelo sobre creme) */
function estrelas() {
  return textura(512, 512, (g, w, h) => {
    g.fillStyle = '#f6efdf'; g.fillRect(0, 0, w, h);
    const cores = ['#2f5f9e', '#e2874a', '#e9c677', '#5f8fc4', '#7b8186'];
    let s = 7; const r = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
    for (let i = 0; i < 26; i++) {
      const x = r() * w, y = r() * h, R = 30 + r() * 26, a0 = r() * 6.28;
      g.fillStyle = cores[i % cores.length]; g.globalAlpha = 0.9;
      for (const ox of [-w, 0, w]) for (const oy of [-h, 0, h]) {
        g.beginPath();
        for (let k = 0; k < 10; k++) {
          const ang = a0 + k * Math.PI / 5, rr = k % 2 ? R * 0.34 : R;
          g.lineTo(x + ox + Math.cos(ang) * rr, y + oy + Math.sin(ang) * rr);
        }
        g.closePath(); g.fill();
      }
    }
    g.globalAlpha = 1;
  });
}
function toalha() {
  return textura(256, 256, (g, w, h) => {
    g.fillStyle = '#16181b'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#e8e8e8';
    for (let i = 0; i < 40; i++) g.fillRect((i * 53) % w, (i * 91) % h, 22 + (i % 4) * 8, 7);
  });
}

export function criar(host) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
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
  controls.minDistance = 3; controls.maxDistance = 16;
  controls.maxPolarAngle = 1.42;
  controls.autoRotate = true; controls.autoRotateSpeed = 0.7;
  controls.screenSpacePanning = true;
  controls.addEventListener('start', () => { controls.autoRotate = false; cartaz && cartaz(false); });

  // ----- luz -----
  scene.add(new THREE.HemisphereLight(0xf4f1ea, 0xb9a58c, 1.1));
  const sol = new THREE.DirectionalLight(0xfff1dc, 1.9);
  sol.position.set(6, 11, -4.5); sol.target.position.set(LX / 2, 0, LZ / 2);
  sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048);
  Object.assign(sol.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 1, far: 30 });
  sol.shadow.bias = -0.0006; sol.shadow.normalBias = 0.02;
  scene.add(sol, sol.target);

  // ----- materiais -----
  const M = {
    parede: new THREE.MeshStandardMaterial({ color: 0xf2eee7, roughness: 0.95 }),
    paredeInt: new THREE.MeshStandardMaterial({ color: 0xf5f1ea, roughness: 0.95 }),
    aluminio: new THREE.MeshStandardMaterial({ color: 0xbcc4c8, roughness: 0.35, metalness: 0.7 }),
    vidro: new THREE.MeshStandardMaterial({ color: 0xa9dbe6, roughness: 0.05, transparent: true, opacity: 0.28, depthWrite: false }),
    inox: new THREE.MeshStandardMaterial({ color: 0xc9ced1, roughness: 0.3, metalness: 0.8 }),
    preto: new THREE.MeshStandardMaterial({ color: 0x1b1d20, roughness: 0.4 }),
    granito: new THREE.MeshStandardMaterial({ color: 0x23282b, roughness: 0.25, metalness: 0.15 }),
    forno: new THREE.MeshStandardMaterial({ color: 0x232a2e, roughness: 0.15, metalness: 0.3 }),
    branco: new THREE.MeshStandardMaterial({ color: 0xf7f7f5, roughness: 0.35 }),
    armario: new THREE.MeshStandardMaterial({ color: 0xf3f1ec, roughness: 0.45 }),
    madeira: new THREE.MeshStandardMaterial({ color: 0xa8774c, roughness: 0.6 }),
    cabeceira: new THREE.MeshStandardMaterial({ color: 0x6b4a36, roughness: 0.85 }),
    bancoBase: new THREE.MeshStandardMaterial({ color: 0x2a2b33, roughness: 0.8 }),
    azul: new THREE.MeshStandardMaterial({ color: 0x1b2a4a, roughness: 0.9 }),
    sofa: new THREE.MeshStandardMaterial({ color: 0x6f7466, roughness: 0.95 }),
    sofa2: new THREE.MeshStandardMaterial({ color: 0x7f8574, roughness: 0.95 }),
    floral: new THREE.MeshStandardMaterial({ color: 0xd9d4ec, roughness: 0.9 }),
    banqueta: new THREE.MeshStandardMaterial({ color: 0xf3f0ea, roughness: 0.6 }),
    almofada: new THREE.MeshStandardMaterial({ color: 0x4a3128, roughness: 0.9 }),
    tela: new THREE.MeshStandardMaterial({ color: 0x0c0e10, roughness: 0.2, metalness: 0.4 }),
    ralo: new THREE.MeshStandardMaterial({ color: 0xb8bcc0, roughness: 0.4, metalness: 0.7 })
  };
  const roupa = new THREE.MeshStandardMaterial({ map: estrelas(), roughness: 0.9 });
  const toalhaMat = new THREE.MeshStandardMaterial({ map: toalha(), roughness: 0.9 });
  const pisoSala = new THREE.MeshStandardMaterial({ map: ladrilho('#e4dccf', '#c4baa8', 4), roughness: 0.55 });
  const pisoCoz = new THREE.MeshStandardMaterial({ map: ladrilho('#f1f0ec', '#c9c8c0', 4), roughness: 0.5 });
  const pisoBan = new THREE.MeshStandardMaterial({ map: ladrilho('#f4f3ef', '#cfcec6', 4), roughness: 0.5 });
  pisoSala.map.repeat.set(1.5, 2.4); pisoCoz.map.repeat.set(1, 1); pisoBan.map.repeat.set(0.9, 1);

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
      if (o.t === 'porta') {
        const w = o.b - o.a, h = o.y1 - o.y0, c = (o.a + o.b) / 2;
        const f = 0.05;
        const quad = (lw, lh, px, py) => {
          const m = new THREE.Mesh(x ? new THREE.BoxGeometry(lw, lh, T + 0.02) : new THREE.BoxGeometry(T + 0.02, lh, lw), mFrame);
          m.position.set(x ? px : fixo, py, x ? fixo : px); g.add(m);
        };
        quad(f, h, o.a, h / 2); quad(f, h, o.b, h / 2); quad(w, f, c, o.y1);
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
    const e = { mats: [[mat, 1], [mf, 1], [mg, 0.28]], f: 1, n: [nx, nz], c: [cx, cz] };
    exteriores.push(e);
    return e;
  }

  // ----- pisos -----
  piso(0, LX, 0, ZCOZ, pisoSala);
  piso(0, XBAN, ZCOZ, LZ, pisoCoz);
  piso(XBAN, LX, ZCOZ, LZ, pisoBan);
  caixa(LX + T * 2, 0.02, LZ + T * 2, new THREE.MeshStandardMaterial({ color: 0x0d2229, roughness: 1 }), LX / 2, -0.13, LZ / 2, tudo, false);

  // ----- paredes externas (somem quando a câmera está do lado de fora) -----
  const eJan = ext('x', 0, 0, LX, [{ a: 0.9, b: 2.9, y0: 0.9, y1: 2.2, t: 'janela' }], 0, -1, LX / 2, 0);
  ext('x', LZ, 0, LX, [{ a: 1.2, b: 2.0, y0: 0, y1: 2.1, t: 'porta' }], 0, 1, LX / 2, LZ);
  ext('z', 0, 0, LZ, [], -1, 0, 0, LZ / 2);
  ext('z', LX, 0, LZ, [{ a: 5.0, b: 5.8, y0: 1.5, y1: 2.1, t: 'janela' }], 1, 0, LX, LZ / 2);

  // cortina branca na janela (some junto com a parede da frente)
  {
    const mc = new THREE.MeshStandardMaterial({ color: 0xf4f2ee, roughness: 0.95, transparent: true, opacity: 0.62, side: THREE.DoubleSide, depthWrite: false });
    const c = new THREE.Mesh(new THREE.BoxGeometry(2.5, 2.25, 0.03), mc); c.position.set(1.9, 1.18, 0.13); c.renderOrder = 3; tudo.add(c);
    caixa(2.7, 0.03, 0.03, M.aluminio, 1.9, 2.32, 0.13, tudo, false);
    eJan.mats.push([mc, 0.62]);
  }

  // ----- paredes internas (meia altura) -----
  parede('z', XBAN, ZCOZ, LZ, HI, [{ a: 4.75, b: 5.55, y0: 0, y1: HI, t: 'vao' }], M.paredeInt, false);
  parede('x', ZCOZ, XBAN, LX, HI, [], M.paredeInt, false);

  // ----- quarto: cama de casal com cabeceira, poltronas-cama dos lados -----
  {
    const cama = new THREE.Group(); cama.position.set(0, 0, 1.7); tudo.add(cama);
    caixa(0.1, 1.0, 1.5, M.cabeceira, 0.1, 0.62, 0, cama);                     // cabeceira estofada
    caixa(0.07, 0.34, 1.0, M.cabeceira, 0.16, 0.98, 0, cama);
    caixa(1.9, 0.34, 1.4, M.bancoBase, 1.07, 0.17, 0, cama);                    // base box
    caixa(1.88, 0.2, 1.38, roupa, 1.07, 0.44, 0, cama);                         // colchão com roupa de cama
    for (const dz of [-0.33, 0.33]) caixa(0.34, 0.12, 0.55, roupa, 0.4, 0.62, dz, cama);   // travesseiros
    for (const [px, pz] of [[0.46, 0.6], [2.7, 0.5]]) {                          // poltronas-cama azuis
      const p = new THREE.Group(); p.position.set(px, 0, pz); tudo.add(p);
      caixa(0.78, 0.3, 0.74, M.azul, 0.05, 0.15, 0, p);
      caixa(0.2, 0.4, 0.74, M.azul, -0.26, 0.45, 0, p);
      caixa(0.6, 0.12, 0.7, M.azul, 0.1, 0.36, 0, p);
    }
    {                                                                            // sofá cinza com almofadas floridas
      const sf = new THREE.Group(); sf.position.set(0.42, 0, 3.3); tudo.add(sf);
      caixa(0.8, 0.36, 1.5, M.sofa, 0.05, 0.18, 0, sf);
      caixa(0.22, 0.5, 1.5, M.sofa, -0.25, 0.5, 0, sf);
      caixa(0.7, 0.14, 0.72, M.sofa2, 0.1, 0.43, -0.37, sf); caixa(0.7, 0.14, 0.72, M.sofa2, 0.1, 0.43, 0.37, sf);
      caixa(0.8, 0.3, 0.16, M.sofa, 0.05, 0.4, -0.8, sf); caixa(0.8, 0.3, 0.16, M.sofa, 0.05, 0.4, 0.8, sf);
      caixa(0.14, 0.34, 0.6, M.floral, -0.12, 0.7, -0.3, sf); caixa(0.14, 0.34, 0.6, M.floral, -0.12, 0.7, 0.3, sf);
    }
  }

  // ----- sala: armário, TV, mesa com banquetas, geladeira e armário do micro-ondas -----
  {
    // armário baixo (branco com tampo de madeira)
    const a = new THREE.Group(); a.position.set(3.55, 0, 1.0); tudo.add(a);
    caixa(0.44, 0.78, 0.8, M.armario, 0, 0.39, 0, a); caixa(0.46, 0.04, 0.82, M.madeira, 0, 0.8, 0, a);
    caixa(0.02, 0.6, 0.34, M.branco, -0.225, 0.4, -0.2, a); caixa(0.02, 0.6, 0.34, M.branco, -0.225, 0.4, 0.2, a);
    // TV de parede
    caixa(0.04, 0.4, 0.66, M.tela, 3.73, 1.55, 2.1, tudo);
    // mesa com toalha estampada
    const t = new THREE.Group(); t.position.set(3.25, 0, 2.1); tudo.add(t);
    caixa(0.7, 0.04, 0.95, toalhaMat, 0, 0.75, 0, t);
    for (const [px, pz] of [[-0.3, -0.42], [0.3, -0.42], [-0.3, 0.42], [0.3, 0.42]]) caixa(0.05, 0.73, 0.05, M.banqueta, px, 0.36, pz, t);
    // 4 banquetas brancas com almofada
    for (const [bx, bz] of [[2.62, 1.88], [2.62, 2.34], [3.0, 2.78], [3.4, 2.78]]) {
      const b = new THREE.Group(); b.position.set(bx, 0, bz); tudo.add(b);
      cil(0.17, 0.17, 0.05, M.almofada, 0, 0.5, 0, b, 18);
      for (const [lx, lz] of [[-0.1, -0.1], [0.1, -0.1], [-0.1, 0.1], [0.1, 0.1]]) cil(0.017, 0.017, 0.5, M.banqueta, lx, 0.25, lz, b, 8);
    }
    // geladeira branca
    const g = new THREE.Group(); g.position.set(3.45, 0, 3.2); tudo.add(g);
    caixa(0.66, 1.7, 0.62, M.branco, 0, 0.85, 0, g);
    caixa(0.012, 0.012, 0.62, M.inox, -0.335, 1.15, 0, g);
    caixa(0.03, 0.5, 0.025, M.preto, -0.345, 1.45, 0.22, g); caixa(0.03, 0.4, 0.025, M.preto, -0.345, 0.72, 0.22, g);
    // armário do micro-ondas
    const m = new THREE.Group(); m.position.set(3.52, 0, 3.95); tudo.add(m);
    caixa(0.46, 0.95, 0.55, M.armario, 0, 0.475, 0, m); caixa(0.48, 0.04, 0.57, M.madeira, 0, 0.97, 0, m);
    caixa(0.4, 0.26, 0.42, M.branco, 0, 1.12, 0, m);                              // micro-ondas
    caixa(0.02, 0.18, 0.28, M.preto, -0.2, 1.12, -0.04, m);
    caixa(0.4, 0.46, 0.5, M.armario, 0.02, 1.72, 0, m);                            // armário alto
  }

  // ----- cozinha: bancada de granito, pia, fogão e armários -----
  {
    caixa(0.6, 0.84, 0.95, M.armario, 0.3, 0.42, 5.47);                           // gabinete sob a pia
    caixa(0.62, 0.04, 0.97, M.granito, 0.31, 0.86, 5.47);                         // granito
    caixa(0.4, 0.04, 0.5, M.inox, 0.31, 0.885, 5.45);                             // cuba
    const bica = new THREE.Group(); bica.position.set(0.1, 0.88, 5.45); tudo.add(bica);
    cil(0.018, 0.018, 0.34, M.branco, 0, 0.17, 0, bica, 8);
    caixa(0.2, 0.03, 0.03, M.branco, 0.08, 0.36, 0, bica);
    const f = new THREE.Group(); f.position.set(0.31, 0, 4.78); tudo.add(f);       // fogão preto 4 bocas com forno
    caixa(0.6, 0.86, 0.5, M.preto, 0, 0.43, 0, f);
    caixa(0.5, 0.012, 0.42, M.forno, 0.09, 0.88, 0, f);
    for (const [bx, bz] of [[-0.12, -0.12], [0.12, -0.12], [-0.12, 0.12], [0.12, 0.12]]) {
      cil(0.06, 0.06, 0.02, M.inox, bx + 0.04, 0.9, bz, f); cil(0.025, 0.025, 0.02, M.preto, bx + 0.04, 0.92, bz, f);
    }
    caixa(0.02, 0.34, 0.4, M.forno, 0.31, 0.38, 0, f);
    caixa(0.03, 0.03, 0.34, M.inox, 0.33, 0.58, 0, f);
    // armários altos com porta branca e prateleira de xícaras
    caixa(0.32, 0.62, 1.55, M.armario, 0.17, 1.85, 5.22);
    caixa(0.34, 0.03, 1.55, M.madeira, 0.18, 1.52, 5.22);
    for (let i = 0; i < 6; i++) cil(0.03, 0.022, 0.05, M.branco, 0.15, 1.56, 4.6 + i * 0.25, tudo, 10);
    // escorredor de louça
    caixa(0.3, 0.05, 0.4, M.branco, 0.32, 0.92, 5.8, tudo, false);
    // interfone ao lado da porta
    caixa(0.05, 0.2, 0.1, new THREE.MeshStandardMaterial({ color: 0xe8e0c8, roughness: 0.6 }), 2.1, 1.4, 6.12);
  }

  // ----- banheiro -----
  {
    const vaso = new THREE.Group(); vaso.position.set(3.05, 0, 6.02); tudo.add(vaso);
    caixa(0.4, 0.4, 0.16, M.branco, 0, 0.62, 0.08, vaso);
    cil(0.19, 0.15, 0.4, M.branco, 0, 0.2, -0.16, vaso, 22);
    caixa(0.38, 0.04, 0.44, M.branco, 0, 0.42, -0.16, vaso);
    const pia = new THREE.Group(); pia.position.set(2.45, 0, 6.0); tudo.add(pia);
    caixa(0.36, 0.1, 0.4, M.branco, 0, 0.88, 0, pia); caixa(0.08, 0.8, 0.12, M.branco, 0, 0.4, 0.06, pia);
    cil(0.012, 0.012, 0.1, M.inox, 0, 0.98, 0.1, pia, 8);
    // box do chuveiro: ralo e ducha elétrica
    caixa(0.9, 0.012, 0.8, new THREE.MeshStandardMaterial({ color: 0xe6e4dc, roughness: 0.5 }), 3.3, 0.006, 4.8, tudo, false);
    cil(0.05, 0.05, 0.01, M.ralo, 3.3, 0.02, 4.85, tudo, 14);
    cil(0.055, 0.055, 0.03, M.branco, 3.7, 2.0, 4.6, tudo, 16).rotation.z = Math.PI / 2.4;
    cil(0.014, 0.014, 0.3, M.branco, 3.72, 1.85, 4.6, tudo, 8);
    // faixa de pastilhas hexagonais na parede
    caixa(0.012, 0.22, 1.7, new THREE.MeshStandardMaterial({ color: 0xd9c6b3, roughness: 0.6 }), 2.14, 1.0, 5.05, tudo, false);
  }

  // ----- rótulos -----
  const rotulos = {};
  function rotulo(txt, x, y, z, cls = '') {
    const d = document.createElement('div'); d.className = 'rot3d ' + cls; d.textContent = txt;
    const o = new CSS2DObject(d); o.position.set(x, y, z); scene.add(o); return d;
  }
  for (const a of AMBIENTES) rotulos[a.id] = rotulo(a.nome, a.c[0], 0.05, a.c[1]);
  rotulo('Entrada', 1.6, 1.15, 6.85, 'entrada');
  rotulo('Janela da frente', LX / 2, 1.5, -0.9, 'vista');

  // ----- câmera -----
  let alvoPos = null, alvoCen = null, voo = 0;
  let vistaAtual = '3d';
  let cartaz = null;
  const POS3D = new THREE.Vector3(6.3, 6.8, -4.8);
  const POSPL = new THREE.Vector3(LX / 2, 12.5, LZ / 2 + 0.01);

  function kTela() { const w = host.clientWidth || 390, h = host.clientHeight || 800; const a = w / h; return a < 0.6 ? 1.9 : a < 0.8 ? 1.5 : a < 1.1 ? 1.2 : 1; }
  function esc(pos, cen) { return cen.clone().add(pos.clone().sub(cen).multiplyScalar(kTela())); }
  // em tela vertical (celular) a kitnet comprida fica de pé: câmera de lado, olhando ao longo da largura
  function posGeral() {
    const w = host.clientWidth || 390, h = host.clientHeight || 800;
    if (w / h < 0.8) return centro.clone().add(new THREE.Vector3(4.4, 6.8, -2.2).multiplyScalar(w / h < 0.6 ? 1.85 : 1.4));
    return esc(POS3D, centro);
  }
  function ir(pos, cen, dur = 1.1) {
    alvoPos = { de: camera.position.clone(), para: pos.clone() };
    alvoCen = { de: controls.target.clone(), para: cen.clone() };
    voo = { t: 0, dur };
  }
  function reset() { setVista('3d', true); }
  function setVista(v, voar = true) {
    vistaAtual = v;
    controls.autoRotate = false;
    host.classList.toggle('planta', v === 'planta');
    if (v === 'planta') {
      controls.enableRotate = false; controls.maxPolarAngle = 0.02; controls.minPolarAngle = 0;
      ir(esc(POSPL, new THREE.Vector3(LX / 2, 0, LZ / 2)), new THREE.Vector3(LX / 2, 0, LZ / 2), voar ? 1.0 : 0.01);
    } else {
      controls.enableRotate = true; controls.maxPolarAngle = 1.42; controls.minPolarAngle = 0;
      ir(posGeral(), centro, voar ? 1.0 : 0.01);
    }
  }
  function focar(id) {
    const a = AMBIENTES.find(x => x.id === id); if (!a) return;
    controls.autoRotate = false;
    controls.enableRotate = true; controls.maxPolarAngle = 1.42; controls.minPolarAngle = 0;
    vistaAtual = '3d';
    const c = new THREE.Vector3(a.c[0], 0.3, a.c[1]);
    host.classList.remove('planta');
    ir(esc(c.clone().add(new THREE.Vector3(a.cam[0], a.cam[1], a.cam[2]).sub(c).multiplyScalar(1.22)), c), c, 1.0);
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
    camera.position.copy(posGeral()); controls.target.copy(centro); controls.autoRotate = true;
    vistaAtual = '3d'; controls.enableRotate = true; controls.maxPolarAngle = 1.42; controls.minPolarAngle = 0; voo = 0;
    camera.lookAt(centro);
  }
  inicio();

  return { abrir, parar, resize, focar, setVista, reset, inicio, ambientes: AMBIENTES, get vista() { return vistaAtual; } };
}
