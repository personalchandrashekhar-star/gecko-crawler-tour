import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const viewport = document.getElementById('viewport');
const backendLabel = document.getElementById('backend-label');
const statsEl = document.getElementById('stats');
const loadingEl = document.getElementById('loading');

async function createRenderer() {
  if ('gpu' in navigator) {
    try {
      const adapter = await navigator.gpu.requestAdapter();
      if (adapter) {
        const wg = await import('three/webgpu');
        const r = new wg.WebGPURenderer({ antialias: true });
        await r.init();
        r.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        r.toneMapping = THREE.ACESFilmicToneMapping;
        r.toneMappingExposure = 1.15;
        return { r, isWebGPU: true, name: 'WEBGPU' };
      }
    } catch (err) {
      console.warn('WebGPU fallback to WebGL2:', err);
    }
  }
  const r = new THREE.WebGLRenderer({ antialias: true });
  r.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  r.toneMapping = THREE.ACESFilmicToneMapping;
  r.toneMappingExposure = 1.12;
  r.localClippingEnabled = true;
  return { r, isWebGPU: false, name: 'WEBGL2' };
}

const { r: renderer, isWebGPU, name: gpuName } = await createRenderer();
renderer.setClearColor(0x000000, 1);
renderer.setSize(viewport.clientWidth, viewport.clientHeight);
viewport.appendChild(renderer.domElement);
backendLabel && (backendLabel.textContent = `// REV 5 · ${gpuName}`);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x000000);

const camera = new THREE.PerspectiveCamera(34, viewport.clientWidth / Math.max(viewport.clientHeight, 1), 1, 4000);
camera.position.set(360, 215, 390);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.minDistance = 90;
controls.maxDistance = 1400;
controls.autoRotate = true;
controls.autoRotateSpeed = 0.45;
renderer.domElement.addEventListener('pointerdown', () => { controls.autoRotate = false; }, { once: true });

// Environment & lighting for Solid PBR mode
try {
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.72;
} catch {
  // Fallback directional lights cover builds without PMREMGenerator
}

scene.add(new THREE.HemisphereLight(0xf8fafc, 0x111827, 0.85));
const keyLight = new THREE.DirectionalLight(0xffffff, 2.2);
keyLight.position.set(420, 620, 380);
scene.add(keyLight);
const rimLight = new THREE.DirectionalLight(0xdbeafe, 1.15);
rimLight.position.set(-420, 240, -380);
scene.add(rimLight);

// Subtle pitch-black technical floor crosshair lines (Phonon aesthetic)
const floorGrid = new THREE.GridHelper(680, 34, 0x262626, 0x141414);
scene.add(floorGrid);

const clipPlane = new THREE.Plane(new THREE.Vector3(-1, 0, 0), 999);

// Phonon AI hidden-line occlusion material (matte pure black + razor-sharp white feature edges)
const matWireOcc = new THREE.MeshBasicMaterial({
  color: 0x030303,
  polygonOffset: true,
  polygonOffsetFactor: 1,
  polygonOffsetUnits: 1
});
const matWireEdge = new THREE.LineBasicMaterial({
  color: 0xffffff,
  transparent: true,
  opacity: 0.90
});

if (!isWebGPU) {
  matWireOcc.clippingPlanes = [clipPlane];
}

const allMeshes = [];
const allEdges = [];
const solidMats = new Map();
const modelCenter = new THREE.Vector3(0, 46, 0);

const loader = new GLTFLoader();
loader.load(
  './assets/cots_v2_cad.glb',
  (gltf) => {
    const model = gltf.scene;
    let solids = 0;
    let tris = 0;

    model.traverse((child) => {
      if (!child.isMesh) return;
      solids++;
      const idx = child.geometry.index;
      tris += idx ? idx.count / 3 : (child.geometry.attributes.position?.count || 0) / 3;

      // Build tuned PBR material for "Solid" mode
      const mat = child.material.clone();
      const n = (child.name || child.parent?.name || '').toLowerCase();
      if (n.includes('clear') || mat.opacity < 0.85) {
        mat.transparent = true;
        mat.opacity = 0.24;
        mat.roughness = 0.08;
        mat.metalness = 0.16;
        mat.depthWrite = false;
      } else if (n.includes('tire') || n.includes('gasket') || n.includes('gland')) {
        mat.roughness = 0.88;
        mat.metalness = 0.06;
      } else if (n.includes('plate') || n.includes('shcs') || n.includes('bolt') || n.includes('nut') || n.includes('washer') || n.includes('shackle') || n.includes('cooler') || n.includes('bnc')) {
        mat.roughness = 0.22;
        mat.metalness = 0.90;
      } else if (n.includes('n52') || n.includes('brass') || n.includes('transducer') || n.includes('buck')) {
        mat.roughness = 0.25;
        mat.metalness = 0.92;
      } else if (n.includes('cheek') || n.includes('steel') || n.includes('rocker') || n.includes('motor')) {
        mat.roughness = 0.30;
        mat.metalness = 0.84;
      } else {
        mat.roughness = 0.36;
        mat.metalness = 0.28;
      }
      if (!isWebGPU) {
        mat.clippingPlanes = [clipPlane];
        mat.side = THREE.DoubleSide;
      }
      solidMats.set(child, mat);

      // Default to Phonon AI pitch-black + white wireframe presentation mode
      child.material = matWireOcc;
      allMeshes.push(child);

      const edges = new THREE.EdgesGeometry(child.geometry, 24);
      const line = new THREE.LineSegments(edges, matWireEdge);
      child.add(line);
      allEdges.push(line);
    });

    // Restore OpenCASCADE meters back to exact CAD millimeters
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

    modelCenter.set(0, size.y * 0.46, 0);
    controls.target.copy(modelCenter);
    camera.position.set(size.x * 1.18, size.y * 1.78, size.z * 1.08);
    controls.update();

    allMeshes.forEach((m) => {
      const wp = new THREE.Vector3();
      m.getWorldPosition(wp);
      m.userData.homePos = m.position.clone();
      const dir = wp.sub(modelCenter);
      if (dir.lengthSq() < 1) dir.set(0, 1, 0);
      m.userData.explodeDir = dir.normalize().multiplyScalar(0.14);
    });

    if (statsEl) statsEl.textContent = `REV 5 // ${solids} SOLIDS // ${Math.round(tris).toLocaleString()} TRIS // 380×310×115 MM`;
    loadingEl.hidden = true;
  },
  undefined,
  (err) => {
    loadingEl.textContent = `LOAD ERROR: ${err.message || err}`;
  }
);

// Minimalist mode toggles (Wireframe / Solid / Render)
const modeBtns = document.querySelectorAll('#modes button[data-mode]');
const renderOverlay = document.getElementById('render-overlay');

modeBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    const mode = btn.dataset.mode;
    modeBtns.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
    renderOverlay.hidden = mode !== 'render';
    if (mode === 'wire') {
      allMeshes.forEach((m) => { m.material = matWireOcc; });
      allEdges.forEach((l) => { l.visible = true; });
    } else if (mode === 'solid') {
      allMeshes.forEach((m) => { m.material = solidMats.get(m); });
      allEdges.forEach((l) => { l.visible = false; });
    }
  });
});

// Slide-over drawer
const drawer = document.getElementById('drawer');
const drawerBtn = document.getElementById('drawer-btn');
function setDrawer(open) {
  drawer.hidden = !open;
  drawerBtn.setAttribute('aria-pressed', String(open));
}
drawerBtn.addEventListener('click', () => setDrawer(drawer.hidden));
document.getElementById('drawer-close').addEventListener('click', () => setDrawer(false));
window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !drawer.hidden) setDrawer(false); });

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

window.addEventListener('resize', () => {
  camera.aspect = viewport.clientWidth / Math.max(viewport.clientHeight, 1);
  camera.updateProjectionMatrix();
  renderer.setSize(viewport.clientWidth, viewport.clientHeight);
});

function animate() {
  controls.update();
  renderer.render(scene, camera);
}
renderer.setAnimationLoop(animate);
