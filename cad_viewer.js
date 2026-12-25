import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const viewport = document.getElementById('viewport');
const badgeEl = document.getElementById('renderer-badge');
const loadingEl = document.getElementById('loading');
const statsEl = document.getElementById('mesh-stats');

let renderer;
let backendLabel = 'WebGL2';

// Attempt native WebGPU renderer (Three.js r170); gracefully fall back to WebGL2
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
        r.toneMappingExposure = 1.15;
        backendLabel = 'WebGPU Native';
        return { r, isWebGPU: true };
      }
    } catch (err) {
      console.warn('WebGPU init fell back to WebGL2:', err);
    }
  }
  const r = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  r.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  r.shadowMap.enabled = true;
  r.shadowMap.type = THREE.PCFSoftShadowMap;
  r.toneMapping = THREE.ACESFilmicToneMapping;
  r.toneMappingExposure = 1.12;
  r.localClippingEnabled = true;
  return { r, isWebGPU: false };
}

const { r: createdRenderer, isWebGPU } = await createRenderer();
renderer = createdRenderer;
renderer.setSize(viewport.clientWidth, viewport.clientHeight);
viewport.appendChild(renderer.domElement);
badgeEl.textContent = backendLabel;

const scene = new THREE.Scene();

const camera = new THREE.PerspectiveCamera(36, viewport.clientWidth / Math.max(viewport.clientHeight, 1), 1, 4000);
camera.position.set(420, 290, 440);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.07;
controls.minDistance = 120;
controls.maxDistance = 1400;

// KeyShot Studio Lighting + Environment
try {
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.72;
} catch {
  // Some WebGPU builds skip PMREMGenerator; directional lights handle shading cleanly.
}

scene.add(new THREE.HemisphereLight(0xf1f5f9, 0x1e293b, 0.9));
const keyLight = new THREE.DirectionalLight(0xffffff, 2.1);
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

const rimLight = new THREE.DirectionalLight(0x7dd3fc, 1.15);
rimLight.position.set(-420, 260, -400);
scene.add(rimLight);

const fillLight = new THREE.DirectionalLight(0xfed7aa, 0.55);
fillLight.position.set(-320, -120, 320);
scene.add(fillLight);

// Subtle dark engineering grid (millimeter scale)
const grid = new THREE.GridHelper(640, 32, 0x334155, 0x1e293b);
grid.position.y = 0;
scene.add(grid);

// Live Section Cut Clipping Plane (normal -X)
const clipPlane = new THREE.Plane(new THREE.Vector3(-1, 0, 0), 999);
const edgeLines = [];
const allMeshes = [];
const cadRoot = new THREE.Group();
scene.add(cadRoot);

const edgeMat = new THREE.LineBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.45 });

// Load OpenCASCADE B-Rep GLB
const loader = new GLTFLoader();
let modelCenter = new THREE.Vector3(0, 45, 0);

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
      const col = mat.color ? mat.color.getHexString() : '';
      const name = (child.name || child.parent?.name || '').toLowerCase();

      // Tune CAD PBR finishes by part role
      if (name.includes('clear') || mat.opacity < 0.85) {
        mat.transparent = true;
        mat.opacity = 0.30;
        mat.roughness = 0.10;
        mat.metalness = 0.15;
        mat.depthWrite = false;
      } else if (name.includes('tire') || name.includes('rubber') || col === '14171c') {
        mat.roughness = 0.88;
        mat.metalness = 0.05;
      } else if (name.includes('plate') || name.includes('alu') || name.includes('cooler') || name.includes('bolt') || name.includes('gx16')) {
        mat.roughness = 0.24;
        mat.metalness = 0.88;
      } else if (name.includes('n52') || name.includes('brass') || name.includes('transducer') || name.includes('bushing')) {
        mat.roughness = 0.26;
        mat.metalness = 0.90;
      } else if (name.includes('cheek') || name.includes('steel') || name.includes('rocker')) {
        mat.roughness = 0.30;
        mat.metalness = 0.82;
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
      allMeshes.push(child);

      // Optional CAD B-rep feature edges
      const edges = new THREE.EdgesGeometry(child.geometry, 28);
      const line = new THREE.LineSegments(edges, edgeMat);
      line.visible = false;
      child.add(line);
      edgeLines.push(line);
    });

    // Scale OpenCASCADE glTF export (meters) back to exact CAD millimeters
    model.scale.setScalar(1000);
    model.updateMatrixWorld(true);
    cadRoot.add(model);

    // Center X/Z on grid and rest wheel bottoms at Y = 0
    const box = new THREE.Box3().setFromObject(model);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    model.position.x -= center.x;
    model.position.z -= center.z;
    model.position.y -= box.min.y;

    modelCenter.set(0, size.y * 0.48, 0);
    controls.target.copy(modelCenter);
    camera.position.set(size.x * 1.25, size.y * 1.85, size.z * 1.15);
    controls.update();

    // Store home positions & outward explode directions for each solid
    allMeshes.forEach((m) => {
      m.updateWorldMatrix(true, false);
      const wp = new THREE.Vector3();
      m.getWorldPosition(wp);
      m.userData.homePos = m.position.clone();
      const dir = wp.sub(modelCenter);
      if (dir.lengthSq() < 1) dir.set(0, 1, 0);
      m.userData.explodeDir = dir.normalize().multiplyScalar(0.14); // local meters (x1000 = 140 mm)
    });

    statsEl.innerHTML = `<strong>PARTS:</strong> ${meshCount} solids · ${Math.round(triCount).toLocaleString()} tris`;
    loadingEl.hidden = true;
  },
  undefined,
  (err) => {
    loadingEl.innerHTML = `<div style="color:#f87171">Failed to load GLB: ${err.message || err}</div>`;
  }
);

// Camera presets
const PRESETS = {
  iso:   [380, 250, 410],
  top:   [0, 560, 10],
  side:  [500, 65, 0],
  front: [0, 75, 500],
  rear:  [0, 85, -500],
  under: [220, -290, 260]
};
let camAnim = null;
document.querySelectorAll('[data-cam]').forEach((b) => {
  b.addEventListener('click', () => {
    const p = PRESETS[b.dataset.cam];
    if (!p) return;
    camAnim = {
      start: camera.position.clone(),
      end: new THREE.Vector3(...p),
      t: 0
    };
  });
});

// Shading modes
const shadeBtns = document.querySelectorAll('[data-shade]');
shadeBtns.forEach((b) => {
  b.addEventListener('click', () => {
    const mode = b.dataset.shade;
    shadeBtns.forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    edgeLines.forEach((l) => { l.visible = mode === 'edges'; });
    allMeshes.forEach((m) => { m.material.wireframe = mode === 'wire'; });
  });
});

// Exploded view slider (0-100%)
const expSlider = document.getElementById('exp-slider');
const expVal = document.getElementById('exp-val');
if (expSlider) {
  expSlider.addEventListener('input', () => {
    const pct = parseFloat(expSlider.value) / 100.0;
    expVal.textContent = `${Math.round(pct * 100)}%`;
    allMeshes.forEach((m) => {
      if (m.userData.homePos && m.userData.explodeDir) {
        m.position.copy(m.userData.homePos).addScaledVector(m.userData.explodeDir, pct);
      }
    });
  });
}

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
    clipVal.textContent = `${v} mm`;
  }
});

// Resize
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
