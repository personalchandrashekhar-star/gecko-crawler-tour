import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const viewport = document.getElementById('viewport');
const badgeEl = document.getElementById('renderer-badge');
const loadingEl = document.getElementById('loading');
const statsEl = document.getElementById('mesh-stats');
const treeEl = document.getElementById('part-tree');

async function createRenderer() {
  if ('gpu' in navigator) {
    try {
      const adapter = await navigator.gpu.requestAdapter();
      if (adapter) {
        const wg = await import('three/webgpu');
        const r = new wg.WebGPURenderer({ antialias: true, alpha: true });
        await r.init();
        r.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        r.toneMapping = THREE.ACESFilmicToneMapping;
        r.toneMappingExposure = 1.18;
        return { r, isWebGPU: true, label: 'WebGPU Native' };
      }
    } catch (err) {
      console.warn('WebGPU fallback to WebGL2:', err);
    }
  }
  const r = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  r.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  r.shadowMap.enabled = true;
  r.shadowMap.type = THREE.PCFSoftShadowMap;
  r.toneMapping = THREE.ACESFilmicToneMapping;
  r.toneMappingExposure = 1.14;
  r.localClippingEnabled = true;
  return { r, isWebGPU: false, label: 'WebGL2 PBR' };
}

const { r: renderer, isWebGPU, label } = await createRenderer();
renderer.setSize(viewport.clientWidth, viewport.clientHeight);
viewport.appendChild(renderer.domElement);
badgeEl.textContent = label;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(35, viewport.clientWidth / Math.max(viewport.clientHeight, 1), 1, 4000);
camera.position.set(360, 240, 390);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.07;
controls.minDistance = 100;
controls.maxDistance = 1400;

try {
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.78;
} catch {
  // Fallback directional lighting covers builds without PMREMGenerator
}

scene.add(new THREE.HemisphereLight(0xf1f5f9, 0x1e293b, 0.92));
const keyLight = new THREE.DirectionalLight(0xffffff, 2.2);
keyLight.position.set(420, 620, 380);
if (!isWebGPU) {
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(2048, 2048);
  keyLight.shadow.camera.near = 50;
  keyLight.shadow.camera.far = 1600;
  keyLight.shadow.camera.left = -320;
  keyLight.shadow.camera.right = 320;
  keyLight.shadow.camera.top = 320;
  keyLight.shadow.camera.bottom = -320;
  keyLight.shadow.bias = -0.0005;
}
scene.add(keyLight);

const rimLight = new THREE.DirectionalLight(0x7dd3fc, 1.2);
rimLight.position.set(-420, 260, -400);
scene.add(rimLight);

const fillLight = new THREE.DirectionalLight(0xfed7aa, 0.6);
fillLight.position.set(-320, -100, 320);
scene.add(fillLight);

const grid = new THREE.GridHelper(640, 32, 0x334155, 0x1e293b);
scene.add(grid);

const clipPlane = new THREE.Plane(new THREE.Vector3(-1, 0, 0), 999);
const edgeMat = new THREE.LineBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.48 });
const bpMat = new THREE.MeshBasicMaterial({ color: 0x0c2d57, transparent: true, opacity: 0.52, depthWrite: false });

const allMeshes = [];
const edgeLines = [];
const origMats = new Map();
const treeBuckets = {
  'Unibody Plate (6061-T6)': [],
  'Flux-Shunted Wheels (4×)': [],
  'Worm Drives & KFL002': [],
  'Front Rocker Axle': [],
  'IP65 Lid & Gasket': [],
  'RPi 5 / MDD10A / Buck': [],
  'UT Pod / GX16 / Shackle': []
};

function classifyPart(name) {
  const n = name.toLowerCase();
  if (n.includes('unibody_plate')) return 'Unibody Plate (6061-T6)';
  if (n.includes('wheel_')) return 'Flux-Shunted Wheels (4×)';
  if (n.includes('worm_')) return 'Worm Drives & KFL002';
  if (n.includes('rocker_')) return 'Front Rocker Axle';
  if (n.includes('ip65_clear') || n.includes('ip65_gasket') || n.includes('ip65_base') || n.includes('ip65_m5')) return 'IP65 Lid & Gasket';
  if (n.includes('elec_')) return 'RPi 5 / MDD10A / Buck';
  return 'UT Pod / GX16 / Shackle';
}

const loader = new GLTFLoader();
const modelCenter = new THREE.Vector3(0, 45, 0);

loader.load(
  './assets/cots_v2_cad.glb',
  (gltf) => {
    const model = gltf.scene;
    let meshCount = 0;
    let triCount = 0;

    model.traverse((child) => {
      if (!child.isMesh) return;
      meshCount++;
      const idx = child.geometry.index;
      triCount += idx ? idx.count / 3 : (child.geometry.attributes.position?.count || 0) / 3;

      const mat = child.material.clone();
      const name = (child.name || child.parent?.name || '').toLowerCase();
      if (name.includes('clear') || mat.opacity < 0.85) {
        mat.transparent = true;
        mat.opacity = 0.28;
        mat.roughness = 0.08;
        mat.metalness = 0.14;
        mat.depthWrite = false;
      } else if (name.includes('tire') || name.includes('gasket') || name.includes('gland')) {
        mat.roughness = 0.88;
        mat.metalness = 0.06;
      } else if (name.includes('plate') || name.includes('bolt') || name.includes('shackle') || name.includes('cooler') || name.includes('gx16') || name.includes('bnc')) {
        mat.roughness = 0.22;
        mat.metalness = 0.90;
      } else if (name.includes('n52') || name.includes('brass') || name.includes('transducer') || name.includes('buck')) {
        mat.roughness = 0.25;
        mat.metalness = 0.92;
      } else if (name.includes('cheek') || name.includes('steel') || name.includes('rocker') || name.includes('motor')) {
        mat.roughness = 0.30;
        mat.metalness = 0.84;
      } else {
        mat.roughness = 0.36;
        mat.metalness = 0.28;
      }

      if (!isWebGPU) {
        mat.clippingPlanes = [clipPlane];
        mat.side = THREE.DoubleSide;
        child.castShadow = true;
        child.receiveShadow = true;
      }
      child.material = mat;
      origMats.set(child, mat);
      allMeshes.push(child);

      const groupKey = classifyPart(child.name || child.parent?.name || '');
      treeBuckets[groupKey].push(child);

      const edges = new THREE.EdgesGeometry(child.geometry, 28);
      const line = new THREE.LineSegments(edges, edgeMat);
      line.visible = false;
      child.add(line);
      edgeLines.push(line);
    });

    // Scale OpenCASCADE meters back to exact CAD millimeters
    model.scale.setScalar(1000);
    model.updateMatrixWorld(true);
    scene.add(model);

    const box = new THREE.Box3().setFromObject(model);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    model.position.x -= center.x;
    model.position.z -= center.z;
    model.position.y -= box.min.y;
    model.updateMatrixWorld(true);

    modelCenter.set(0, size.y * 0.48, 0);
    controls.target.copy(modelCenter);
    camera.position.set(size.x * 1.22, size.y * 1.85, size.z * 1.12);
    controls.update();

    allMeshes.forEach((m) => {
      const wp = new THREE.Vector3();
      m.getWorldPosition(wp);
      m.userData.homePos = m.position.clone();
      const dir = wp.sub(modelCenter);
      if (dir.lengthSq() < 1) dir.set(0, 1, 0);
      m.userData.explodeDir = dir.normalize().multiplyScalar(0.14);
    });

    // Populate interactive Part-Tree visibility toggles
    Object.entries(treeBuckets).forEach(([groupName, meshes]) => {
      if (!meshes.length) return;
      const row = document.createElement('div');
      row.className = 'tree-row';
      const id = `tree-${groupName.replace(/\W+/g, '-')}`;
      row.innerHTML = `<label for="${id}"><input type="checkbox" id="${id}" checked><span>${groupName}</span></label><span class="tree-count">${meshes.length}</span>`;
      row.querySelector('input').addEventListener('change', (e) => {
        meshes.forEach((m) => { m.visible = e.target.checked; });
      });
      treeEl.appendChild(row);
    });

    statsEl.innerHTML = `<strong>SOLIDS:</strong> ${meshCount} · ${Math.round(triCount).toLocaleString()} tris`;
    loadingEl.hidden = true;
  },
  undefined,
  (err) => {
    loadingEl.innerHTML = `<div style="color:#f87171">Failed to load GLB: ${err.message || err}</div>`;
  }
);

// Camera presets
const PRESETS = {
  iso:   [380, 230, 410],
  top:   [0, 560, 10],
  side:  [500, 65, 0],
  front: [0, 80, 500],
  rear:  [0, 90, -500],
  under: [220, -280, 260]
};
let camAnim = null;
document.querySelectorAll('[data-cam]').forEach((b) => {
  b.addEventListener('click', () => {
    const p = PRESETS[b.dataset.cam];
    if (p) camAnim = { start: camera.position.clone(), end: new THREE.Vector3(...p), t: 0 };
  });
});

// Shading modes (PBR / Edges / Wire / Blueprint)
const shadeBtns = document.querySelectorAll('[data-shade]');
shadeBtns.forEach((b) => {
  b.addEventListener('click', () => {
    const mode = b.dataset.shade;
    shadeBtns.forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    const isBP = mode === 'bp';
    document.body.classList.toggle('blueprint', isBP);
    grid.visible = !isBP;
    allMeshes.forEach((m) => {
      m.material = isBP ? bpMat : origMats.get(m);
      if (!isBP) m.material.wireframe = mode === 'wire';
    });
    edgeLines.forEach((l) => { l.visible = mode === 'edges' || isBP; });
  });
});

// Explode slider
const expSlider = document.getElementById('exp-slider');
const expVal = document.getElementById('exp-val');
expSlider.addEventListener('input', () => {
  const pct = parseFloat(expSlider.value) / 100.0;
  expVal.textContent = `${Math.round(pct * 100)}%`;
  allMeshes.forEach((m) => {
    if (m.userData.homePos && m.userData.explodeDir) {
      m.position.copy(m.userData.homePos).addScaledVector(m.userData.explodeDir, pct);
    }
  });
});

// Section cut slider
const clipSlider = document.getElementById('clip-slider');
const clipVal = document.getElementById('clip-val');
clipSlider.addEventListener('input', () => {
  const v = parseFloat(clipSlider.value);
  if (v >= 178) {
    clipPlane.constant = 999;
    clipVal.textContent = 'OFF';
  } else {
    clipPlane.constant = v;
    clipVal.textContent = `${v}mm`;
  }
});

// Sidebar tabs
const tabBtns = document.querySelectorAll('aside nav button[data-tab]');
const panes = {
  cad: document.getElementById('tab-cad'),
  bom: document.getElementById('tab-bom'),
  std: document.getElementById('tab-std')
};
function setTab(name) {
  if (!panes[name]) return;
  tabBtns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.tab === name)));
  Object.entries(panes).forEach(([k, el]) => { el.hidden = k !== name; });
  history.replaceState(null, '', `#${name}`);
}
tabBtns.forEach((b) => b.addEventListener('click', () => setTab(b.dataset.tab)));
if (location.hash) {
  const h = location.hash.slice(1);
  if (h === 'brief' || h === 'bom') setTab('bom');
  else if (panes[h]) setTab(h);
}

// Photoreal render overlay & 2D Blueprint modal
const renderBtn = document.getElementById('render-btn');
const renderOverlay = document.getElementById('render-overlay');
renderBtn.addEventListener('click', () => {
  const show = renderOverlay.hidden;
  renderOverlay.hidden = !show;
  renderBtn.setAttribute('aria-pressed', String(show));
});

const bpModal = document.getElementById('bp-modal');
document.getElementById('bp-modal-btn').addEventListener('click', () => { bpModal.hidden = false; });
document.getElementById('bp-close').addEventListener('click', () => { bpModal.hidden = true; });
bpModal.addEventListener('click', (e) => { if (e.target === bpModal) bpModal.hidden = true; });
window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !bpModal.hidden) bpModal.hidden = true; });

document.getElementById('share-btn').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(window.location.href);
    badgeEl.textContent = 'Link Copied!';
    setTimeout(() => { badgeEl.textContent = label; }, 1600);
  } catch {
    // ignore clipboard error
  }
});

window.addEventListener('resize', () => {
  camera.aspect = viewport.clientWidth / Math.max(viewport.clientHeight, 1);
  camera.updateProjectionMatrix();
  renderer.setSize(viewport.clientWidth, viewport.clientHeight);
});

const clock = new THREE.Clock();
function animate() {
  const dt = Math.min(clock.getDelta(), 0.05);
  if (camAnim) {
    camAnim.t = Math.min(1, camAnim.t + dt * 2.5);
    const k = 1 - Math.pow(1 - camAnim.t, 3);
    camera.position.lerpVectors(camAnim.start, camAnim.end, k);
    controls.target.lerp(modelCenter, k * 0.25);
    if (camAnim.t >= 1) camAnim = null;
  }
  controls.update();
  renderer.render(scene, camera);
}
renderer.setAnimationLoop(animate);
