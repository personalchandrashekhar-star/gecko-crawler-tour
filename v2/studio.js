import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const viewport = document.getElementById('viewport');
const loadingEl = document.getElementById('loading');

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
renderer.setClearColor(0x06080c, 1);
renderer.setSize(viewport.clientWidth, viewport.clientHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
renderer.localClippingEnabled = true;
viewport.appendChild(renderer.domElement);

function makeStudioBackdropTex() {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(128, 118, 12, 128, 128, 180);
  g.addColorStop(0, '#0d1117');
  g.addColorStop(1, '#06080c');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

const studioBackdropTex = makeStudioBackdropTex();
const blackBg = new THREE.Color(0x000000);

const scene = new THREE.Scene();
scene.background = studioBackdropTex;

const camera = new THREE.PerspectiveCamera(28, viewport.clientWidth / Math.max(viewport.clientHeight, 1), 1, 4000);
camera.position.set(410, 225, 435);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.minDistance = 90;
controls.maxDistance = 1400;
controls.autoRotate = true;
controls.autoRotateSpeed = 0.35;
renderer.domElement.addEventListener('pointerdown', () => { controls.autoRotate = false; }, { once: true });

// Instant, soft studio reflections (zero CDN fetch, zero disco bling)
const pmrem = new THREE.PMREMGenerator(renderer);
const roomEnv = new RoomEnvironment();
scene.environment = pmrem.fromScene(roomEnv, 0.04).texture;
roomEnv.dispose();
scene.environmentIntensity = 0.55;

// Clean 3-point soft industrial lighting (1024px shadow map for locked 60 FPS)
scene.add(new THREE.HemisphereLight(0xe2e8f0, 0x0f172a, 0.65));

const keyLight = new THREE.DirectionalLight(0xfff4e8, 1.85);
keyLight.position.set(360, 520, 320);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(1024, 1024);
keyLight.shadow.camera.near = 80;
keyLight.shadow.camera.far = 1400;
keyLight.shadow.camera.left = -280;
keyLight.shadow.camera.right = 280;
keyLight.shadow.camera.top = 280;
keyLight.shadow.camera.bottom = -280;
keyLight.shadow.bias = -0.0005;
keyLight.shadow.radius = 2;
scene.add(keyLight);

const rimLight = new THREE.DirectionalLight(0xa5c8ff, 0.75);
rimLight.position.set(-400, 240, -340);
scene.add(rimLight);

// Lightweight procedural PCB texture + box-projected UVs for build123d GLBs
function generateBoxUVs(geo, scale = 12.0) {
  if (!geo.attributes.normal) geo.computeVertexNormals();
  const pos = geo.attributes.position;
  const nrm = geo.attributes.normal;
  const uvs = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const nx = Math.abs(nrm.getX(i)), ny = Math.abs(nrm.getY(i)), nz = Math.abs(nrm.getZ(i));
    let u = 0, v = 0;
    if (nx >= ny && nx >= nz) { u = z; v = y; }
    else if (ny >= nx && ny >= nz) { u = x; v = z; }
    else { u = x; v = y; }
    uvs[i * 2] = u * scale;
    uvs[i * 2 + 1] = v * scale;
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
}

function makePcbTex() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#14442b'; ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = '#1f6a40'; ctx.lineWidth = 2;
  for (let i = 14; i < 256; i += 18) {
    ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(96, i); ctx.lineTo(120, i + 10); ctx.lineTo(256, i + 10); ctx.stroke();
  }
  ctx.fillStyle = '#c9a24b';
  for (let x = 22; x < 240; x += 28) {
    for (let y = 22; y < 240; y += 32) {
      ctx.beginPath(); ctx.arc(x, y, 2.2, 0, Math.PI * 2); ctx.fill();
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(2, 2);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const pcbTex = makePcbTex();

// Tactical floor grid (blueprint mode) + soft radial contact shadow (solid mode)
const floorGrid = new THREE.GridHelper(680, 34, 0x1b2620, 0x0d1310);
floorGrid.visible = false;
scene.add(floorGrid);

function makeContactShadowTex() {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(128, 128, 14, 128, 128, 124);
  g.addColorStop(0, 'rgba(0, 0, 0, 0.72)');
  g.addColorStop(0.55, 'rgba(0, 0, 0, 0.28)');
  g.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(c);
}

const contactShadow = new THREE.Mesh(
  new THREE.PlaneGeometry(1, 1),
  new THREE.MeshBasicMaterial({
    map: makeContactShadowTex(),
    transparent: true,
    depthWrite: false,
    opacity: 0.92
  })
);
contactShadow.rotation.x = -Math.PI / 2;
contactShadow.position.y = -0.4;
contactShadow.scale.set(480, 480, 1);
contactShadow.visible = true;
scene.add(contactShadow);

const rigGroup = new THREE.Group();
scene.add(rigGroup);

const hullPlane = new THREE.Mesh(
  new THREE.PlaneGeometry(520, 560),
  new THREE.MeshStandardMaterial({
    color: 0x1a2430,
    roughness: 0.80,
    metalness: 0.18,
    side: THREE.DoubleSide
  })
);
hullPlane.rotation.x = -Math.PI / 2;
hullPlane.position.y = -1.5;
hullPlane.receiveShadow = true;
hullPlane.visible = false;
rigGroup.add(hullPlane);

const clipPlane = new THREE.Plane(new THREE.Vector3(-1, 0, 0), 999);

// Clean black-and-white Blueprint mode (two-tier edge density)
const matBlueprintOcc = new THREE.MeshBasicMaterial({
  color: 0x050709,
  polygonOffset: true,
  polygonOffsetFactor: 1,
  polygonOffsetUnits: 1,
  clippingPlanes: [clipPlane]
});
const matEdgePrimary = new THREE.LineBasicMaterial({
  color: 0xffffff,
  transparent: true,
  opacity: 0.90,
  clippingPlanes: [clipPlane]
});
const matEdgeDetail = new THREE.LineBasicMaterial({
  color: 0xd0d7de,
  transparent: true,
  opacity: 0.34,
  clippingPlanes: [clipPlane]
});
const matEdgeSolidCrease = new THREE.LineBasicMaterial({
  color: 0x0b0e12,
  transparent: true,
  opacity: 0.18,
  clippingPlanes: [clipPlane]
});
const matEdgeHover = new THREE.LineBasicMaterial({
  color: 0xA6D875,
  transparent: true,
  opacity: 1.0,
  clippingPlanes: [clipPlane]
});

function getPartInfo(rawName) {
  const n = rawName.toLowerCase();
  if (n.includes('chassis_flange') || n.includes('chassis_bulkhead') || n.includes('chassis_truss')) return ['Boxed 6061-T6 Monoblock Chassis', '256×136 mm · Triangular truss floor + machined side flanges · CG < 48 mm'];
  if (n.includes('ip65_smoked') || n.includes('ip65_gasket') || n.includes('pcb') || n.includes('driver')) return ['Recessed IP65 Electronics Bay', 'Aluminum-backed tub + gasketed smoked PC lid · 48V→24V/5V + 4× drivers'];
  if (n.includes('pu_tread') || n.includes('n52_magnet') || n.includes('flux_shunt') || n.includes('wheel_hub')) return ['Ø100 mm Flux-Shunted N52 Wheel (×4)', 'Ø96 mm N52 core + mild-steel shunts + bolted 2 mm 80A PU tread'];
  if (n.includes('worm_') || n.includes('encoder_cap') || n.includes('drive_axle')) return ['Beltless 24V Worm-Gear 4WD (×4)', 'Inboard direct-drive worm-gear motor + rear encoder cap (zero belts)'];
  if (n.includes('ptfe_wiper')) return ['Slotted PTFE Swarf Wiper (×4)', 'Self-cleaning leading-edge wiper · Clears rust scale & weld spatter'];
  if (n.includes('ut_') || n.includes('couplant') || n.includes('gx16')) return ['Protected Front UT Probe Sled', 'Spring-gimbaled dual-element UT + couplant manifold + IP67 GX16-6'];
  if (n.includes('bumper')) return ['Chamfered Front Anti-Snag Bumper', '6061-T6 + Delrin skid · Shields UT sled over 6 mm weld caps'];
  if (n.includes('tether') || n.includes('shackle') || n.includes('boot')) return ['Fall-Arrest & 48V Umbilical Anchor', 'SS316 D-shackle (≥ 21 mm edge dist.) + 48V strain-relief boot'];
  if (n.includes('bolt') || n.includes('shcs')) return ['ISO 4762 SHCS Fastener Stack', 'A4-80 stainless hex-socket cap screws'];
  return ['NDT-02 Monoblock V2 Part', 'OpenCASCADE B-Rep solid'];
}

// Matte-satin Teenage Engineering / Anduril industrial palette (zero bling, 60 FPS)
function buildIndustrialMaterial(name) {
  const n = name.toLowerCase();
  const base = { clippingPlanes: [clipPlane], side: THREE.DoubleSide };
  if (n.includes('clear') || n.includes('smoked')) {
    return new THREE.MeshStandardMaterial({
      ...base, color: 0x334155, transparent: true, opacity: 0.36,
      roughness: 0.18, metalness: 0.08, depthWrite: false
    });
  }
  if (n.includes('ptfe')) {
    return new THREE.MeshStandardMaterial({ ...base, color: 0xe6eaef, roughness: 0.38, metalness: 0.02 });
  }
  if (n.includes('tire') || n.includes('pu_tread') || n.includes('gasket') || n.includes('gland') || n.includes('circlip')) {
    return new THREE.MeshStandardMaterial({ ...base, color: 0x181b20, roughness: 0.92, metalness: 0.02 });
  }
  if (n.includes('plate') || n.includes('cooler') || n.includes('shcs') || n.includes('bolt') || n.includes('nut') || n.includes('washer') || n.includes('shackle') || n.includes('bnc') || n.includes('gx16_connector')) {
    return new THREE.MeshStandardMaterial({ ...base, color: 0xcfd6de, roughness: 0.46, metalness: 0.32 });
  }
  if (n.includes('cheek') || n.includes('rocker') || n.includes('motor') || n.includes('steel') || n.includes('shaft') || n.includes('coupler') || n.includes('pin') || n.includes('cap') || n.includes('link')) {
    return new THREE.MeshStandardMaterial({ ...base, color: 0x323b46, roughness: 0.62, metalness: 0.25 });
  }
  if (n.includes('n52') || n.includes('mag') || n.includes('brass') || n.includes('transducer') || n.includes('buck') || n.includes('encoder') || n.includes('key') || n.includes('probe')) {
    return new THREE.MeshStandardMaterial({ ...base, color: 0xc9a24b, roughness: 0.42, metalness: 0.50 });
  }
  if (n.includes('orange') || n.includes('hub') || n.includes('spring') || n.includes('collar') || n.includes('boot') || n.includes('ujoint')) {
    return new THREE.MeshStandardMaterial({ ...base, color: 0xd95f18, roughness: 0.52, metalness: 0.06 });
  }
  if (n.includes('kfl') || n.includes('dovetail') || n.includes('clamp') || n.includes('ut_rail')) {
    return new THREE.MeshStandardMaterial({ ...base, color: 0x1b6b63, roughness: 0.50, metalness: 0.14 });
  }
  if (n.includes('pcb')) {
    return new THREE.MeshStandardMaterial({ ...base, map: pcbTex, color: 0xffffff, roughness: 0.58, metalness: 0.08 });
  }
  if (n.includes('terminal')) {
    return new THREE.MeshStandardMaterial({ ...base, color: 0x20683c, roughness: 0.64, metalness: 0.05 });
  }
  return new THREE.MeshStandardMaterial({ ...base, color: 0x2a313a, roughness: 0.62, metalness: 0.18 });
}

const allMeshes = [];
const allEdges = [];
const solidMats = new Map();
let activeMode = 'solid';

function isDensePart(rawName) {
  const n = rawName.toLowerCase();
  return /tire|cheek|bolt|shcs|nut|washer|spring|coil|transducer|bnc|circlip|fin|gland|pin|key/.test(n);
}

function applyEdgeState(line, isSolid) {
  if (isSolid) {
    line.visible = !line.userData.isDense;
    line.material = matEdgeSolidCrease;
  } else {
    line.visible = true;
    line.material = line.userData.baseMat;
  }
}

const loader = new GLTFLoader();
loader.load(
  './ndt02_v2.glb',
  (gltf) => {
    const model = gltf.scene;
    model.traverse((child) => {
      if (!child.isMesh) return;
      if (!child.geometry.attributes.uv) generateBoxUVs(child.geometry, 12.0);
      const name = child.name || child.parent?.name || '';
      const mat = buildIndustrialMaterial(name);
      solidMats.set(child, mat);
      child.castShadow = true;
      child.receiveShadow = true;
      child.material = activeMode === 'wire' ? matBlueprintOcc : mat;
      allMeshes.push(child);

      const dense = isDensePart(name);
      const edges = new THREE.EdgesGeometry(child.geometry, dense ? 50 : 35);
      const line = new THREE.LineSegments(edges, dense ? matEdgeDetail : matEdgePrimary);
      line.userData.isDense = dense;
      line.userData.baseMat = dense ? matEdgeDetail : matEdgePrimary;
      applyEdgeState(line, activeMode === 'solid');
      child.add(line);
      child.userData.edgeLine = line;
      allEdges.push(line);
    });

    model.scale.setScalar(1000);
    model.updateMatrixWorld(true);
    rigGroup.add(model);

    const box = new THREE.Box3().setFromObject(model);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    model.position.x -= center.x;
    model.position.z -= center.z;
    model.position.y -= box.min.y;
    model.updateMatrixWorld(true);

    // 3D 48V Umbilical Tether + Fall-Arrest Safety Wire
    const findNamedCenter = (substr, fallback) => {
      const m = allMeshes.find((obj) => (obj.name || obj.parent?.name || '').toLowerCase().includes(substr));
      if (!m) return fallback.clone();
      return new THREE.Box3().setFromObject(m).getCenter(new THREE.Vector3());
    };
    const bootPos = findNamedCenter('tether_boot', new THREE.Vector3(18, 45, size.z * 0.48));
    const shacklePos = findNamedCenter('fall_arrest_shackle', new THREE.Vector3(-24, 45, size.z * 0.48));
    const rearSign = bootPos.z >= 0 ? 1 : -1;

    const registerTetherPart = (mesh, name, mat, dense = false) => {
      mesh.name = name;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      solidMats.set(mesh, mat);
      mesh.material = activeMode === 'wire' ? matBlueprintOcc : mat;
      rigGroup.add(mesh);
      allMeshes.push(mesh);

      const edges = new THREE.EdgesGeometry(mesh.geometry, 35);
      const line = new THREE.LineSegments(edges, dense ? matEdgeDetail : matEdgePrimary);
      line.userData.isDense = dense;
      line.userData.baseMat = dense ? matEdgeDetail : matEdgePrimary;
      applyEdgeState(line, activeMode === 'solid');
      mesh.add(line);
      mesh.userData.edgeLine = line;
      allEdges.push(line);
    };

    const umbilicalCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(bootPos.x, bootPos.y, bootPos.z + rearSign * 6),
      new THREE.Vector3(bootPos.x, bootPos.y - 2, bootPos.z + rearSign * 38),
      new THREE.Vector3(bootPos.x + 8, Math.max(18, bootPos.y * 0.42), bootPos.z + rearSign * 78),
      new THREE.Vector3(bootPos.x + 18, 6.5, bootPos.z + rearSign * 115),
      new THREE.Vector3(bootPos.x - 10, 6.5, bootPos.z + rearSign * 215),
      new THREE.Vector3(bootPos.x + 28, 6.5, bootPos.z + rearSign * 340)
    ]);
    const umbilicalMat = new THREE.MeshStandardMaterial({
      color: 0xd95f18, roughness: 0.52, metalness: 0.06, clippingPlanes: [clipPlane]
    });
    registerTetherPart(
      new THREE.Mesh(new THREE.TubeGeometry(umbilicalCurve, 44, 7.0, 12, false), umbilicalMat),
      'tether_umbilical_cable', umbilicalMat, false
    );

    const safetyCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(shacklePos.x, shacklePos.y, shacklePos.z + rearSign * 2),
      new THREE.Vector3(shacklePos.x + 4, shacklePos.y - 4, shacklePos.z + rearSign * 36),
      new THREE.Vector3(bootPos.x - 6, Math.max(16, bootPos.y * 0.40), bootPos.z + rearSign * 80),
      new THREE.Vector3(bootPos.x + 8, 5.2, bootPos.z + rearSign * 115),
      new THREE.Vector3(bootPos.x - 19, 5.2, bootPos.z + rearSign * 215),
      new THREE.Vector3(bootPos.x + 18, 5.2, bootPos.z + rearSign * 340)
    ]);
    const safetyMat = new THREE.MeshStandardMaterial({
      color: 0xc2cbd4, roughness: 0.44, metalness: 0.45, clippingPlanes: [clipPlane]
    });
    registerTetherPart(
      new THREE.Mesh(new THREE.TubeGeometry(safetyCurve, 36, 2.6, 8, false), safetyMat),
      'tether_safety_wire', safetyMat, true
    );

    const tieMat = new THREE.MeshStandardMaterial({
      color: 0x181b20, roughness: 0.85, metalness: 0.04, clippingPlanes: [clipPlane]
    });
    const tieGeo = new THREE.TorusGeometry(9.6, 1.8, 8, 20);
    [0.25, 0.55, 0.82].forEach((t, idx) => {
      const pU = umbilicalCurve.getPoint(t);
      const pS = safetyCurve.getPoint(t);
      const mid = new THREE.Vector3().addVectors(pU, pS).multiplyScalar(0.5);
      const tangent = umbilicalCurve.getTangent(t).normalize();
      const xAxis = new THREE.Vector3().subVectors(pU, pS);
      xAxis.addScaledVector(tangent, -xAxis.dot(tangent)).normalize();
      const yAxis = new THREE.Vector3().crossVectors(tangent, xAxis).normalize();
      const tie = new THREE.Mesh(tieGeo, tieMat);
      tie.position.copy(mid);
      tie.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(xAxis, yAxis, tangent));
      const span = pU.distanceTo(pS);
      tie.scale.set(Math.max(1.05, (span + 12) / 19.2), 0.78, 1.5);
      registerTetherPart(tie, `tether_boot_tie_${idx + 1}`, tieMat, true);
    });

    contactShadow.scale.set(size.x * 1.45, size.z * 1.45, 1);

    const target = new THREE.Vector3(window.innerWidth > 920 ? 55 : 0, size.y * 0.48, 0);
    controls.target.copy(target);
    camera.position.set(size.x * 1.25 + 65, size.y * 1.85, size.z * 1.15);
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
  },
  (xhr) => {
    if (xhr && xhr.total > 0) {
      loadingEl.textContent = `LOADING ${Math.min(100, Math.round((xhr.loaded / xhr.total) * 100))}%`;
    }
  },
  (err) => {
    loadingEl.textContent = `LOAD ERROR: ${err.message || err}`;
  }
);

// --- Live Physics & Safety-Factor Solver (NDT-02 ARTICULATED SPINE) ---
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
  const paintGap = parseFloat(simGap.value);
  const payload = parseFloat(simPay.value);
  const tetherM = parseFloat(simTether.value);

  document.getElementById('lbl-gap').textContent = `${paintGap.toFixed(1)} mm`;
  document.getElementById('lbl-pay').textContent = `${payload.toFixed(1)} kg`;
  document.getElementById('lbl-tether').textContent = `${tetherM} m`;

  const m = 5.40 + payload;
  const W = m * 9.81;
  const totalGap = 2.0 + paintGap;
  const Fw = 210.0 * Math.exp(-0.31 * (paintGap - 1.5));
  const Ftotal = 4 * Fw;
  const sfSlip = (0.5 * Ftotal) / W;
  const sfPeel = (2 * Fw * 0.220) / (W * 0.055);
  const torque = ((W + 25) * 0.05) / 4; // 4× independent geared 4WD motors
  const amps = (128 + payload * 14) / 48;
  const vDrop = amps * (2 * tetherM * 0.0132);
  const vPct = (vDrop / 48) * 100;

  setBar('bar-pull', 'val-pull', (Ftotal / 1000) * 100, `${Math.round(Ftotal)} N`, Ftotal >= 360 ? '' : Ftotal >= 260 ? 'warn' : 'fail');
  setBar('bar-slip', 'val-slip', (sfSlip / 8) * 100, `${sfSlip.toFixed(1)}×`, sfSlip >= 2.5 ? '' : sfSlip >= 1.8 ? 'warn' : 'fail');
  setBar('bar-peel', 'val-peel', (sfPeel / 24) * 100, `${sfPeel.toFixed(1)}×`, sfPeel >= 3.0 ? '' : sfPeel >= 2.0 ? 'warn' : 'fail');
  setBar('bar-torque', 'val-torque', (torque / 4.5) * 100, `${torque.toFixed(2)} / 4.5 N·m`, torque <= 3.0 ? '' : torque <= 4.0 ? 'warn' : 'fail');
  setBar('bar-vdrop', 'val-vdrop', (vPct / 10) * 100, `${vDrop.toFixed(1)} V (${vPct.toFixed(1)}%)`, vPct <= 5.0 ? '' : vPct <= 8.0 ? 'warn' : 'fail');

  document.getElementById('kpi-mass').textContent = `${m.toFixed(1)} kg`;
  document.getElementById('kpi-gap').textContent = `${totalGap.toFixed(1)} mm`;
  document.getElementById('kpi-amps').textContent = `${amps.toFixed(1)} A`;
  document.getElementById('hud-pull').textContent = `${Math.round(Ftotal)} N`;
  document.getElementById('hud-sf').textContent = `${sfSlip.toFixed(1)}×`;
}
[simGap, simPay, simTether].forEach((el) => el.addEventListener('input', updatePhysics));
updatePhysics();

// --- Viewport Mode Toggles ---
let isWall = false;
const modeBtns = document.querySelectorAll('#modes button[data-mode]');
modeBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    activeMode = btn.dataset.mode;
    modeBtns.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
    const isSolid = activeMode === 'solid';
    scene.background = isSolid ? studioBackdropTex : blackBg;
    contactShadow.visible = isSolid && !isWall;
    floorGrid.visible = !isSolid && !isWall;
    allMeshes.forEach((m) => { m.material = isSolid ? solidMats.get(m) : matBlueprintOcc; });
    allEdges.forEach((l) => applyEdgeState(l, isSolid));
    if (hoveredEdge) {
      hoveredEdge.material = matEdgeHover;
      hoveredEdge.visible = true;
    }
  });
});

const wallBtn = document.getElementById('wall-btn');
wallBtn.addEventListener('click', () => {
  isWall = !isWall;
  wallBtn.setAttribute('aria-pressed', String(isWall));
  hullPlane.visible = isWall;
  contactShadow.visible = !isWall && activeMode === 'solid';
  floorGrid.visible = !isWall && activeMode !== 'solid';
});

// --- Right Rail Tabs ---
const tabBtns = document.querySelectorAll('#rail-nav button[data-tab]');
const panes = {
  physics: document.getElementById('tab-physics'),
  cost: document.getElementById('tab-cost'),
  usability: document.getElementById('tab-usability'),
  lab: document.getElementById('tab-lab')
};
tabBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    const t = btn.dataset.tab;
    tabBtns.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
    Object.entries(panes).forEach(([k, el]) => { el.hidden = k !== t; });
  });
});

// --- Lab SVG Click-to-Zoom Lightbox ---
const lightbox = document.getElementById('svg-lightbox');
const lightboxImg = document.getElementById('svg-lightbox-img');
document.querySelectorAll('img[data-zoom]').forEach((img) => {
  img.addEventListener('click', () => {
    lightboxImg.src = img.currentSrc || img.src;
    lightboxImg.alt = img.alt;
    lightboxImg.classList.toggle('invert-svg', img.classList.contains('invert-svg'));
    lightbox.hidden = false;
  });
});
const closeLightbox = () => { lightbox.hidden = true; lightboxImg.removeAttribute('src'); };
lightbox.addEventListener('click', closeLightbox);
window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !lightbox.hidden) closeLightbox(); });

// --- Hover Tooltip Raycasting ---
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
const tooltip = document.getElementById('part-tooltip');
const ttTitle = document.getElementById('tt-title');
const ttSpec = document.getElementById('tt-spec');
let hoveredEdge = null;

renderer.domElement.addEventListener('pointermove', (e) => {
  if (!allMeshes.length) return;
  const rect = renderer.domElement.getBoundingClientRect();
  pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  const hits = raycaster.intersectObjects(allMeshes, false);
  if (hoveredEdge) {
    applyEdgeState(hoveredEdge, activeMode === 'solid');
    hoveredEdge = null;
  }
  if (hits.length) {
    const obj = hits[0].object;
    const [title, spec] = getPartInfo(obj.name || obj.parent?.name || '');
    ttTitle.textContent = title;
    ttSpec.textContent = spec;
    tooltip.hidden = false;
    if (obj.userData.edgeLine) {
      hoveredEdge = obj.userData.edgeLine;
      hoveredEdge.material = matEdgeHover;
      hoveredEdge.visible = true;
    }
  } else {
    tooltip.hidden = true;
  }
});
renderer.domElement.addEventListener('pointerleave', () => {
  tooltip.hidden = true;
  if (hoveredEdge) {
    applyEdgeState(hoveredEdge, activeMode === 'solid');
    hoveredEdge = null;
  }
});

// --- 1-Click Camera View Presets ---
const CAM_PRESETS = {
  iso:   [410, 225, 435],
  top:   [55, 580, 12],
  side:  [520, 75, 0],
  under: [230, -290, 270]
};
let camAnim = null;
document.querySelectorAll('.cam-pills button[data-cam]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const p = CAM_PRESETS[btn.dataset.cam];
    if (p) {
      controls.autoRotate = false;
      camAnim = { start: camera.position.clone(), end: new THREE.Vector3(...p), t: 0 };
    }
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
  const w = viewport.clientWidth;
  const h = Math.max(viewport.clientHeight, 1);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
});

const clock = new THREE.Clock();
renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), 0.05);
  if (camAnim) {
    camAnim.t = Math.min(1, camAnim.t + dt * 2.6);
    const k = 1 - Math.pow(1 - camAnim.t, 3);
    camera.position.lerpVectors(camAnim.start, camAnim.end, k);
    if (camAnim.t >= 1) camAnim = null;
  }
  rigGroup.rotation.x = THREE.MathUtils.lerp(rigGroup.rotation.x, isWall ? -Math.PI / 2 : 0, dt * 5);
  controls.update();
  renderer.render(scene, camera);
});
