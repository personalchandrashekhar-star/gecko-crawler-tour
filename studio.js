import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const CONCEPTS = {
  unibody: {
    title: '> NDT-01 // UNIBODY · 91/100',
    glb: './assets/cots_v2_cad.glb',
    step: 'cad/cots_v3_assembly.step',
    baseMass: 4.85,
    pullAt15: 195, // N per wheel across 1.5 mm paint (flux-shunted 76 mm cheeks)
    wheelCount: 4,
    treadGap: 2.0,
    torqueLimit: 4.5,
    powerBaseW: 110
  },
  spine: {
    title: '> NDT-02 // SPINE · 84/100',
    glb: './assets/ndt02_spine.glb',
    step: 'cad/ndt02_spine.step',
    baseMass: 3.4,
    pullAt15: 48, // N per wheel (Ø50x20 mm ring N52)
    wheelCount: 4,
    treadGap: 3.0,
    torqueLimit: 1.8,
    powerBaseW: 85
  },
  track: {
    title: '> NDT-03 // TRACK · 81/100',
    glb: './assets/ndt03_track.glb',
    step: 'cad/ndt03_track.step',
    baseMass: 6.2,
    pullAt15: 132.5, // ~530 N total / 4 equivalent units
    wheelCount: 4,
    treadGap: 1.5,
    torqueLimit: 15.0,
    powerBaseW: 185
  }
};

let activeConceptKey = 'unibody';
let activeMode = 'wire';

const viewport = document.getElementById('viewport');
const loadingEl = document.getElementById('loading');
const brandName = document.getElementById('brand-name');
const activeStepDl = document.getElementById('active-step-dl');
const activeGlbDl = document.getElementById('active-glb-dl');

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setClearColor(0x000000, 1);
renderer.setSize(viewport.clientWidth, viewport.clientHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.16;
renderer.localClippingEnabled = true;
viewport.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x000000);

const camera = new THREE.PerspectiveCamera(34, viewport.clientWidth / Math.max(viewport.clientHeight, 1), 1, 4000);
camera.position.set(390, 225, 420);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.minDistance = 90;
controls.maxDistance = 1400;
controls.autoRotate = true;
controls.autoRotateSpeed = 0.4;
renderer.domElement.addEventListener('pointerdown', () => { controls.autoRotate = false; }, { once: true });

try {
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.72;
} catch {
  // Fallback directional lights handle environments without PMREM
}

scene.add(new THREE.HemisphereLight(0xf8fafc, 0x111827, 0.85));
const keyLight = new THREE.DirectionalLight(0xffffff, 2.2);
keyLight.position.set(420, 620, 380);
scene.add(keyLight);
const rimLight = new THREE.DirectionalLight(0xdbeafe, 1.15);
rimLight.position.set(-420, 240, -380);
scene.add(rimLight);

const floorGrid = new THREE.GridHelper(680, 34, 0x1b2620, 0x0d1310);
scene.add(floorGrid);

const rigGroup = new THREE.Group();
scene.add(rigGroup);

const hullPlane = new THREE.Mesh(
  new THREE.PlaneGeometry(520, 560),
  new THREE.MeshBasicMaterial({ color: 0x101c24, transparent: true, opacity: 0.42, side: THREE.DoubleSide })
);
hullPlane.rotation.x = -Math.PI / 2;
hullPlane.position.y = -2;
hullPlane.visible = false;
rigGroup.add(hullPlane);

const clipPlane = new THREE.Plane(new THREE.Vector3(-1, 0, 0), 999);
const matWire = new THREE.MeshBasicMaterial({
  color: 0xA6D875,
  wireframe: true,
  transparent: true,
  opacity: 0.70,
  clippingPlanes: [clipPlane]
});

let currentModel = null;
let allMeshes = [];
const solidMats = new Map();
const loader = new GLTFLoader();
const glbCache = new Map();

function loadConcept(key) {
  const cfg = CONCEPTS[key];
  if (!cfg) return;
  activeConceptKey = key;
  brandName.textContent = cfg.title;
  activeStepDl.href = cfg.step;
  activeGlbDl.href = cfg.glb;
  document.getElementById('exp-slider').value = '0';
  document.getElementById('exp-val').textContent = '0%';
  updatePhysics();

  if (currentModel) {
    rigGroup.remove(currentModel);
    currentModel = null;
  }
  allMeshes = [];
  solidMats.clear();
  loadingEl.hidden = false;
  loadingEl.textContent = `LOADING ${key.toUpperCase()}…`;

  const applyGltf = (gltf) => {
    const model = gltf.scene.clone(true);
    model.traverse((child) => {
      if (!child.isMesh) return;
      const mat = child.material.clone();
      const n = (child.name || child.parent?.name || '').toLowerCase();
      if (n.includes('clear') || mat.opacity < 0.85) {
        mat.transparent = true; mat.opacity = 0.24; mat.roughness = 0.08; mat.metalness = 0.16; mat.depthWrite = false;
      } else if (n.includes('tire') || n.includes('belt') || n.includes('gasket') || n.includes('gland')) {
        mat.roughness = 0.88; mat.metalness = 0.06;
      } else if (n.includes('plate') || n.includes('shcs') || n.includes('bolt') || n.includes('nut') || n.includes('washer') || n.includes('shackle') || n.includes('cooler') || n.includes('bnc')) {
        mat.roughness = 0.22; mat.metalness = 0.90;
      } else if (n.includes('n52') || n.includes('mag') || n.includes('brass') || n.includes('transducer') || n.includes('buck') || n.includes('cleat')) {
        mat.roughness = 0.25; mat.metalness = 0.92;
      } else if (n.includes('cheek') || n.includes('steel') || n.includes('rocker') || n.includes('motor')) {
        mat.roughness = 0.30; mat.metalness = 0.84;
      } else {
        mat.roughness = 0.36; mat.metalness = 0.28;
      }
      mat.clippingPlanes = [clipPlane];
      mat.side = THREE.DoubleSide;
      solidMats.set(child, mat);
      child.material = activeMode === 'wire' ? matWire : mat;
      allMeshes.push(child);
    });

    model.scale.setScalar(1000);
    model.updateMatrixWorld(true);
    rigGroup.add(model);
    currentModel = model;

    const box = new THREE.Box3().setFromObject(model);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    model.position.x -= center.x;
    model.position.z -= center.z;
    model.position.y -= box.min.y;
    model.updateMatrixWorld(true);

    const target = new THREE.Vector3(window.innerWidth > 920 ? 55 : 0, size.y * 0.48, 0);
    controls.target.copy(target);
    camera.position.set(size.x * 1.25 + 65, size.y * 1.9, size.z * 1.15);
    controls.update();

    allMeshes.forEach((m) => {
      const wp = new THREE.Vector3();
      m.getWorldPosition(wp);
      m.userData.homePos = m.position.clone();
      const dir = wp.sub(new THREE.Vector3(0, size.y * 0.46, 0));
      if (dir.lengthSq() < 1) dir.set(0, 1, 0);
      m.userData.explodeDir = dir.normalize().multiplyScalar(0.14);
    });

    loadingEl.hidden = true;
  };

  if (glbCache.has(key)) {
    applyGltf(glbCache.get(key));
  } else {
    loader.load(
      cfg.glb,
      (gltf) => { glbCache.set(key, gltf); applyGltf(gltf); },
      (xhr) => {
        if (xhr && xhr.total > 0) loadingEl.textContent = `LOADING ${key.toUpperCase()} ${Math.min(100, Math.round((xhr.loaded / xhr.total) * 100))}%`;
      },
      (err) => { loadingEl.textContent = `LOAD ERROR: ${err.message || err}`; }
    );
  }
}

// --- Live Physics & Safety-Factor Solver ---
const simGap = document.getElementById('sim-gap');
const simPay = document.getElementById('sim-pay');
const simTether = document.getElementById('sim-tether');

function setBar(id, valId, pct, text, status) {
  const bar = document.getElementById(id);
  const val = document.getElementById(valId);
  bar.style.width = `${Math.max(4, Math.min(100, pct))}%`;
  bar.className = `bar-fill ${status}`;
  val.textContent = text;
  val.className = `v ${status}`;
}

function updatePhysics() {
  const cfg = CONCEPTS[activeConceptKey];
  const paintGap = parseFloat(simGap.value);
  const payload = parseFloat(simPay.value);
  const tetherM = parseFloat(simTether.value);

  document.getElementById('lbl-gap').textContent = `${paintGap.toFixed(1)} mm`;
  document.getElementById('lbl-pay').textContent = `${payload.toFixed(1)} kg`;
  document.getElementById('lbl-tether').textContent = `${tetherM} m`;

  const m = cfg.baseMass + payload;
  const W = m * 9.81;
  const totalGap = cfg.treadGap + paintGap;
  const Fw = cfg.pullAt15 * Math.exp(-0.32 * (paintGap - 1.5));
  const Ftotal = cfg.wheelCount * Fw;
  const sfSlip = (0.5 * Ftotal) / W;
  const sfPeel = (2 * Fw * 0.212) / (W * 0.055);
  const torque = ((W + 25) * 0.04) / 2;
  const amps = (cfg.powerBaseW + payload * 12) / 48;
  const vDrop = amps * (2 * tetherM * 0.0132);
  const vPct = (vDrop / 48) * 100;

  setBar('bar-pull', 'val-pull', (Ftotal / 800) * 100, `${Math.round(Ftotal)} N`, Ftotal >= 260 ? '' : Ftotal >= 180 ? 'warn' : 'fail');
  setBar('bar-slip', 'val-slip', (sfSlip / 7) * 100, `${sfSlip.toFixed(1)}×`, sfSlip >= 2.5 ? '' : sfSlip >= 1.8 ? 'warn' : 'fail');
  setBar('bar-peel', 'val-peel', (sfPeel / 18) * 100, `${sfPeel.toFixed(1)}×`, sfPeel >= 3.0 ? '' : sfPeel >= 2.0 ? 'warn' : 'fail');
  setBar('bar-torque', 'val-torque', (torque / cfg.torqueLimit) * 100, `${torque.toFixed(2)} / ${cfg.torqueLimit} N·m`, torque <= cfg.torqueLimit * 0.65 ? '' : torque <= cfg.torqueLimit * 0.9 ? 'warn' : 'fail');
  setBar('bar-vdrop', 'val-vdrop', (vPct / 10) * 100, `${vDrop.toFixed(1)} V (${vPct.toFixed(1)}%)`, vPct <= 5.0 ? '' : vPct <= 8.0 ? 'warn' : 'fail');

  document.getElementById('kpi-mass').textContent = `${m.toFixed(1)} kg`;
  document.getElementById('kpi-gap').textContent = `${totalGap.toFixed(1)} mm`;
  document.getElementById('kpi-amps').textContent = `${amps.toFixed(1)} A`;
  document.getElementById('hud-pull').textContent = `${Math.round(Ftotal)} N`;
  document.getElementById('hud-sf').textContent = `${sfSlip.toFixed(1)}×`;
}
[simGap, simPay, simTether].forEach((el) => el.addEventListener('input', updatePhysics));

// --- Concept Switcher ---
const conceptBtns = document.querySelectorAll('#concepts button[data-concept]');
conceptBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    conceptBtns.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
    loadConcept(btn.dataset.concept);
  });
});

// --- Viewport Mode Toggles ---
const modeBtns = document.querySelectorAll('#modes button[data-mode]');
modeBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    activeMode = btn.dataset.mode;
    modeBtns.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
    if (activeMode === 'wire') allMeshes.forEach((m) => { m.material = matWire; });
    else if (activeMode === 'solid') allMeshes.forEach((m) => { m.material = solidMats.get(m); });
  });
});

let isWall = false;
const wallBtn = document.getElementById('wall-btn');
wallBtn.addEventListener('click', () => {
  isWall = !isWall;
  wallBtn.setAttribute('aria-pressed', String(isWall));
  hullPlane.visible = isWall;
  floorGrid.visible = !isWall;
});

// --- Right Rail Tabs ---
const tabBtns = document.querySelectorAll('#rail-nav button[data-tab]');
const panes = {
  physics: document.getElementById('tab-physics'),
  cost: document.getElementById('tab-cost'),
  usability: document.getElementById('tab-usability')
};
tabBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    const t = btn.dataset.tab;
    tabBtns.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
    Object.entries(panes).forEach(([k, el]) => { el.hidden = k !== t; });
  });
});

// --- Explode & Section Cut ---
document.getElementById('exp-slider').addEventListener('input', (e) => {
  const pct = parseFloat(e.target.value) / 100.0;
  document.getElementById('exp-val').textContent = `${Math.round(pct * 100)}%`;
  allMeshes.forEach((m) => {
    if (m.userData.homePos && m.userData.explodeDir) {
      m.position.copy(m.userData.homePos).addScaledVector(m.userData.explodeDir, pct);
    }
  });
});
document.getElementById('clip-slider').addEventListener('input', (e) => {
  const v = parseFloat(e.target.value);
  if (v >= 178) { clipPlane.constant = 999; document.getElementById('clip-val').textContent = 'OFF'; }
  else { clipPlane.constant = v; document.getElementById('clip-val').textContent = `${v}mm`; }
});

window.addEventListener('resize', () => {
  camera.aspect = viewport.clientWidth / Math.max(viewport.clientHeight, 1);
  camera.updateProjectionMatrix();
  renderer.setSize(viewport.clientWidth, viewport.clientHeight);
});

loadConcept('unibody');

const clock = new THREE.Clock();
renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), 0.05);
  rigGroup.rotation.x = THREE.MathUtils.lerp(rigGroup.rotation.x, isWall ? -Math.PI / 2 : 0, dt * 5);
  controls.update();
  renderer.render(scene, camera);
});
