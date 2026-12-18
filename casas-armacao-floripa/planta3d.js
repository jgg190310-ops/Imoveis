import * as THREE from './vendor/three.module.min.js';
import { OrbitControls } from './vendor/OrbitControls.js';
import { CSS2DRenderer, CSS2DObject } from './vendor/CSS2DRenderer.js';

/* Plantas 3D ilustrativas das casas (medidas aproximadas, feitas a partir das fotos e da descrição de cada anúncio).
   Eixos: x = largura, z = profundidade (0 = frente), y = altura. */

const HW = 1.2;      // altura das paredes (corte tipo casa de boneca)
const T = 0.12;      // espessura das paredes
const STOREY = 3.0;  // altura entre andares

const COR = {
  quarto: 0xd8c4a3, banheiro: 0x9fc9d2, sala: 0xe8ddc6, cozinha: 0xe3d2b2,
  varanda: 0xc4a073, deck: 0xc4a073, gourmet: 0xd0b185, lavanderia: 0xcdd6d4, piscina: 0xe0d7c0
};
const ABERTO = { varanda: 1, deck: 1, gourmet: 1, piscina: 1 };

const r = (n, t, x, z, w, d, bed) => ({ n, t, x, z, w, d, bed });
const suite = (x, w, nome, bed, dq = 4, dt = 6) => [
  r(nome, 'quarto', x, 0, w, dq, bed),
  r('Banheiro', 'banheiro', x, dq, w, dt - dq)
];

export const CASAS3D = {
  terra: { andares: [
    { nome: 'Térreo', salas: [
      r('Sala e cozinha', 'sala', 0, 0, 5.2, 6),
      r('Área gourmet', 'gourmet', 5.2, 0, 2.6, 3),
      r('Lavanderia', 'lavanderia', 5.2, 3, 2.6, 3),
      r('Varanda', 'varanda', 7.8, 0, 2.4, 6),
      r('Piscina', 'piscina', 10.4, 0, 5, 6)
    ] },
    { nome: 'Andar de cima', salas: [
      ...suite(0, 3.4, 'Quarto 1', 'casal'),
      ...suite(3.4, 3.4, 'Quarto 2', 'casal'),
      ...suite(6.8, 3.4, 'Quarto 3', 'solteiro2'),
      r('Varanda', 'varanda', 0, -1.4, 10.2, 1.4)
    ] }
  ] },
  estrela: { andares: [
    { nome: 'Térreo', salas: [
      ...suite(0, 3.4, 'Suíte 4 (grupos de 7+)', 'casal', 3.8),
      r('Sala e cozinha', 'sala', 3.4, 0, 4.6, 6),
      r('Churrasqueira', 'gourmet', 8, 0, 2.2, 3),
      r('Varanda', 'varanda', 8, 3, 2.2, 3)
    ] },
    { nome: 'Andar de cima', salas: [
      ...suite(0, 3.4, 'Quarto 1', 'casal', 3.8),
      ...suite(3.4, 3.4, 'Quarto 2', 'casal', 3.8),
      ...suite(6.8, 3.4, 'Quarto 3', 'solteiro2', 3.8),
      r('Varanda', 'varanda', 0, -1.3, 10.2, 1.3)
    ] }
  ] },
  azul: { andares: [
    { nome: 'Térreo', salas: [
      r('Sala', 'sala', 0, 0, 4.4, 6),
      r('Cozinha', 'cozinha', 4.4, 0, 3, 3),
      r('Churrasqueira', 'gourmet', 4.4, 3, 3, 3),
      r('Deck com redes', 'deck', 7.4, 0, 3, 6)
    ] },
    { nome: 'Andar de cima', salas: [
      ...suite(0, 3.4, 'Quarto 1', 'casal'),
      ...suite(3.4, 3.4, 'Quarto 2', 'solteiro2'),
      ...suite(6.8, 3.4, 'Quarto 3', 'casal'),
      r('Varanda', 'varanda', 0, -1.3, 10.2, 1.3)
    ] }
  ] },
  lua: { andares: [
    { nome: 'Térreo', salas: [
      r('Sala e cozinha', 'sala', 0, 0, 5.4, 6),
      r('Banheiro', 'banheiro', 5.4, 0, 2, 3),
      r('Lavanderia', 'lavanderia', 5.4, 3, 2, 3),
      r('Churrasqueira coberta', 'gourmet', 7.4, 0, 3, 6)
    ] },
    { nome: 'Andar de cima', salas: [
      r('Quarto 1', 'quarto', 0, 0, 3.6, 4.2, 'casal'),
      r('Quarto 2', 'quarto', 3.6, 0, 3.2, 4.2, 'solteiro2'),
      r('Quarto 3', 'quarto', 6.8, 0, 3.4, 4.2, 'solteiro1'),
      r('Banheiro', 'banheiro', 6.8, 4.2, 3.4, 1.8),
      r('Varanda', 'varanda', 0, -1.3, 6.8, 1.3)
    ] }
  ] },
  mare: { andares: [
    { nome: 'Casa', salas: [
      r('Quarto 1', 'quarto', 0, 0, 3.4, 3.4, 'casal'),
      r('Quarto 2', 'quarto', 3.4, 0, 3.4, 3.4, 'solteiro2'),
      r('Banheiro', 'banheiro', 6.8, 0, 2, 3.4),
      r('Sala', 'sala', 0, 3.4, 4.4, 3.2),
      r('Cozinha', 'cozinha', 4.4, 3.4, 2.4, 3.2),
      r('Lavanderia', 'lavanderia', 6.8, 3.4, 2, 3.2),
      r('Varanda grande', 'varanda', 0, 6.6, 8.8, 1.7),
      r('Churrasqueira', 'gourmet', 8.8, 3.4, 2.6, 4.9)
    ] }
  ] },
  ondas: { andares: [
    { nome: 'Casa', salas: [
      r('Quarto 1', 'quarto', 0, 0, 3.4, 3.4, 'casal'),
      r('Banheiro', 'banheiro', 3.4, 0, 1.8, 3.4),
      r('Quarto 2', 'quarto', 5.2, 0, 3.4, 3.4, 'solteiro2'),
      r('Banheiro', 'banheiro', 8.6, 0, 1.6, 3.4),
      r('Sala', 'sala', 0, 3.4, 4.4, 3),
      r('Cozinha', 'cozinha', 4.4, 3.4, 3.2, 3),
      r('Varanda grande', 'varanda', 7.6, 3.4, 2.6, 3)
    ] }
  ] },
  brisa: { andares: [
    { nome: 'Térreo', salas: [
      r('Cozinha', 'cozinha', 0, 0, 3.4, 3.2),
      r('Sala de TV e mesa', 'sala', 3.4, 0, 4, 3.2),
      r('Banheiro', 'banheiro', 0, 3.2, 2, 2.8),
      r('Varanda fechada', 'varanda', 2, 3.2, 5.4, 2.8),
      r('Churrasqueira', 'gourmet', 7.4, 0, 2.6, 3.2),
      r('Lavanderia', 'lavanderia', 7.4, 3.2, 2.6, 2.8)
    ] },
    { nome: 'Andar de cima', salas: [
      r('Quarto 1', 'quarto', 0, 0, 4, 4, 'casal'),
      r('Quarto 2', 'quarto', 4, 0, 3.4, 4, 'solteiro2'),
      r('Banheiro', 'banheiro', 7.4, 0, 2.6, 4),
      r('Varanda', 'varanda', 0, -1.3, 4, 1.3)
    ] }
  ] },
  conchas: { andares: [
    { nome: 'Térreo', salas: [
      r('Sala', 'sala', 0, 0, 4.4, 6),
      r('Cozinha', 'cozinha', 4.4, 0, 3, 3),
      r('Banheiro', 'banheiro', 4.4, 3, 3, 3),
      r('Churrasqueira', 'gourmet', 7.4, 0, 3, 3),
      r('Lavanderia externa', 'lavanderia', 7.4, 3, 3, 3)
    ] },
    { nome: 'Andar de cima', salas: [
      ...suite(0, 4.4, 'Suíte 1', 'casal'),
      ...suite(4.4, 4.4, 'Suíte 2', 'casal')
    ] }
  ] },
  loft: { andares: [
    { nome: 'Loft', salas: [
      r('Suíte', 'quarto', 0, 0, 3.6, 4.2, 'casal'),
      r('Sala e cozinha', 'sala', 3.6, 0, 4.2, 4.2),
      r('Banheiro', 'banheiro', 0, 4.2, 3.6, 1.8),
      r('Banheiro externo', 'banheiro', 7.8, 0, 1.8, 2.4),
      r('Varanda com vista', 'varanda', 0, -1.9, 9.6, 1.9)
    ] }
  ] }
};

const matCache = {};
function mat(color, extra) {
  const k = color + (extra ? JSON.stringify(extra) : '');
  if (!matCache[k]) matCache[k] = new THREE.MeshStandardMaterial(Object.assign({ color, roughness: .85, metalness: 0 }, extra || {}));
  return matCache[k];
}
function box(g, w, h, d, x, y, z, color, extra) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color, extra));
  m.position.set(x, y, z);
  g.add(m);
  return m;
}

function cama(g, tipo, cx, y, z, w, d) {
  // cabeceira na parede do fundo (z menor), pés virados para a frente
  const larg = tipo === 'casal' ? 1.6 : 0.9;
  const n = tipo === 'solteiro2' ? 2 : 1;
  const base = 0xf2ece0, madeira = 0x8a6a48, trav = 0xeadfcc;
  const gap = 0.4;
  const total = n * larg + (n - 1) * gap;
  for (let i = 0; i < n; i++) {
    const bx = cx - total / 2 + larg / 2 + i * (larg + gap);
    const bz = z + 1.15;
    box(g, larg, 0.28, 2.0, bx, y + 0.14, bz, madeira);
    box(g, larg - .06, 0.16, 1.94, bx, y + 0.36, bz + .02, base);
    box(g, larg, 0.7, 0.08, bx, y + 0.35, bz - 1.0, madeira);
    const np = tipo === 'casal' ? 2 : 1;
    for (let p = 0; p < np; p++) {
      const px = bx + (np === 2 ? (p === 0 ? -larg / 4 : larg / 4) : 0);
      box(g, np === 2 ? larg / 2 - .12 : larg - .2, 0.1, 0.34, px, y + 0.5, bz - .72, trav);
    }
  }
}

function moveis(g, rm, y) {
  const { x, z, w, d, t } = rm;
  const cx = x + w / 2, cz = z + d / 2, base = y + 0.1;
  if (t === 'quarto' && rm.bed) {
    cama(g, rm.bed, cx, base, z + 0.1, w, d);
  } else if (t === 'sala') {
    box(g, Math.min(2.1, w - .8), 0.45, 0.9, cx, base + 0.22, cz + (d > 4 ? 0.3 : 0.2), 0x5b7f8a);
    box(g, 1.1, 0.3, 0.6, cx, base + 0.15, cz - 0.7, 0x8a6a48);
    if (/cozinha/i.test(rm.n)) {
      box(g, w - .4, 0.9, 0.55, cx, base + 0.45, z + d - 0.4, 0xf4f0e8);
      box(g, w - .4, 0.06, 0.6, cx, base + 0.92, z + d - 0.4, 0x3d4a4d);
    }
  } else if (t === 'cozinha') {
    box(g, w - .4, 0.9, 0.55, cx, base + 0.45, z + 0.4, 0xf4f0e8);
    box(g, w - .4, 0.06, 0.6, cx, base + 0.92, z + 0.4, 0x3d4a4d);
    box(g, 1.2, 0.75, 0.8, cx, base + 0.38, cz + 0.4, 0x8a6a48);
  } else if (t === 'banheiro') {
    box(g, 0.4, 0.4, 0.55, x + 0.45, base + 0.2, z + d - 0.45, 0xffffff);
    box(g, 0.9, 0.04, 0.9, x + w - 0.6, base + 0.03, z + 0.6, 0x7fb7c4);
  } else if (t === 'gourmet') {
    box(g, 1.2, 0.8, 0.6, cx, base + 0.4, z + 0.55, 0x4a4f52);
    box(g, 1.6, 0.06, 0.8, cx, base + 0.75, cz + 0.4, 0x8a6a48);
    box(g, 0.1, 0.75, 0.1, cx - .7, base + 0.38, cz + 0.4, 0x8a6a48);
    box(g, 0.1, 0.75, 0.1, cx + .7, base + 0.38, cz + 0.4, 0x8a6a48);
  } else if (t === 'lavanderia') {
    box(g, 0.6, 0.85, 0.6, cx, base + 0.43, z + 0.5, 0xffffff);
  } else if (t === 'piscina') {
    box(g, w - 0.5, 0.06, d - 0.5, cx, base + 0.04, cz, 0x2db3cf, { roughness: .2, metalness: .05, transparent: true, opacity: .88 });
  } else if (t === 'varanda' || t === 'deck') {
    if (/rede/i.test(rm.n)) {
      const m = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.05, 6, 20, Math.PI), mat(0x1c4fb0));
      m.rotation.set(Math.PI, 0, 0); m.position.set(cx, base + 1.3, cz); g.add(m);
    }
  }
}

function etiqueta(texto) {
  const el = document.createElement('div');
  el.className = 'tag3d';
  el.textContent = texto;
  return new CSS2DObject(el);
}

export function criarViewer(host) {
  const canvas = document.createElement('canvas');
  host.appendChild(canvas);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const lab = new CSS2DRenderer();
  lab.domElement.className = 'tags3d';
  host.appendChild(lab.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 200);
  scene.add(new THREE.HemisphereLight(0xffffff, 0xc9b890, 1.5));
  const sol = new THREE.DirectionalLight(0xfff2dc, 1.9);
  sol.position.set(-8, 16, -6);
  scene.add(sol);

  const controls = new OrbitControls(camera, lab.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = .08;
  controls.maxPolarAngle = Math.PI / 2.08;
  controls.autoRotate = true;
  controls.autoRotateSpeed = .7;
  controls.addEventListener('start', () => { controls.autoRotate = false; });

  let casa = new THREE.Group();
  scene.add(casa);
  let grupos = [], tags = [], alvo = new THREE.Vector3(), dist = 20, atual = null, modo = 'tudo';
  let visivel = true, raf = 0;

  function limpar() {
    casa.traverse(o => { if (o.isCSS2DObject && o.element.parentNode) o.element.parentNode.removeChild(o.element); });
    scene.remove(casa);
    casa = new THREE.Group();
    scene.add(casa);
    grupos = []; tags = [];
  }

  function montar(id) {
    const cfg = CASAS3D[id];
    if (!cfg) return;
    limpar();
    atual = id;
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
    cfg.andares.forEach((a, i) => {
      const g = new THREE.Group();
      const y = i * STOREY;
      g.position.y = 0;
      a.salas.forEach(rm => {
        x0 = Math.min(x0, rm.x); x1 = Math.max(x1, rm.x + rm.w);
        z0 = Math.min(z0, rm.z); z1 = Math.max(z1, rm.z + rm.d);
        const esp = i > 0 ? 0.3 : 0.1;
        const cx = rm.x + rm.w / 2, cz = rm.z + rm.d / 2;
        box(g, rm.w, esp, rm.d, cx, y + 0.1 - esp / 2 + (i > 0 ? 0 : 0.0), cz, COR[rm.t] || 0xdddddd);
        const hh = ABERTO[rm.t] ? 0.4 : HW;
        const cor = ABERTO[rm.t] ? 0xf1ece0 : 0xfbf8f1;
        const yy = y + 0.1 + hh / 2;
        if (rm.t !== 'piscina') {
          box(g, rm.w + T, hh, T, cx, yy, rm.z, cor);
          box(g, rm.w + T, hh, T, cx, yy, rm.z + rm.d, cor);
          box(g, T, hh, rm.d + T, rm.x, yy, cz, cor);
          box(g, T, hh, rm.d + T, rm.x + rm.w, yy, cz, cor);
        } else {
          box(g, rm.w, 0.18, rm.d, cx, y + 0.12, cz, 0xe9e1cc);
        }
        moveis(g, rm, y);
        const tg = etiqueta(rm.n);
        tg.position.set(cx, y + 0.1 + (ABERTO[rm.t] ? 0.9 : HW + 0.35), cz);
        g.add(tg);
        tg.userData.andar = i;
        tags.push(tg);
      });
      grupos.push(g);
      casa.add(g);
    });
    // chão da propriedade
    const W = x1 - x0, D = z1 - z0;
    const ch = new THREE.Mesh(new THREE.BoxGeometry(W + 3, 0.2, D + 3), mat(0xe3d9c2));
    ch.position.set((x0 + x1) / 2, -0.1, (z0 + z1) / 2);
    casa.add(ch);
    alvo.set((x0 + x1) / 2, cfg.andares.length > 1 ? 1.6 : 0.5, (z0 + z1) / 2);
    dist = Math.max(W, D) * 1.45 + (cfg.andares.length > 1 ? 3.5 : 2);
    const asp = (host.clientWidth || 1) / (host.clientHeight || 1);
    if (asp < 1.3) dist *= Math.min(1.55, 1.3 / asp);
    resetCamera();
    aplicarModo('tudo');
  }

  function resetCamera() {
    const az = -0.5, el = 0.62;
    // câmera na frente da casa (z negativo = frente)
    camera.position.set(
      alvo.x + dist * Math.cos(el) * Math.sin(az),
      alvo.y + dist * Math.sin(el),
      alvo.z - dist * Math.cos(el) * Math.cos(az)
    );
    controls.target.copy(alvo);
    controls.minDistance = dist * 0.35;
    controls.maxDistance = dist * 1.8;
    controls.autoRotate = true;
    controls.update();
  }

  function aplicarModo(m) {
    modo = m;
    grupos.forEach((g, i) => {
      const mostra = m === 'tudo' || (m === 'terreo' && i === 0) || (m === 'cima' && i === 1);
      g.visible = mostra;
    });
    tags.forEach(t => {
      const i = t.userData.andar;
      t.visible = modo === 'tudo' || (modo === 'terreo' && i === 0) || (modo === 'cima' && i === 1);
    });
    // no andar de cima isolado, abaixa a câmera-alvo
    controls.target.y = (m === 'cima') ? STOREY + 0.5 : alvo.y;
  }

  function resize() {
    const w = host.clientWidth, h = host.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    lab.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(host);
  resize();

  function loop() {
    raf = requestAnimationFrame(loop);
    if (!visivel) return;
    controls.update();
    renderer.render(scene, camera);
    lab.render(scene, camera);
  }
  loop();
  new IntersectionObserver(es => { visivel = es[0].isIntersecting; }, { threshold: 0.01 }).observe(host);

  return {
    montar,
    modo: aplicarModo,
    reset: () => { resetCamera(); aplicarModo(modo); },
    andares: id => (CASAS3D[id] ? CASAS3D[id].andares.length : 0),
    atual: () => atual
  };
}
