import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

// --- Indian COTS Prototype BOM (INR) ---
const BOM = [
  { name: '2020/2040 T-Slot Extrusions & L-Brackets', vendor: 'Robu.in / IndiaMART / local fab · M5 T-nuts & gussets', price: 3200 },
  { name: '4× N52 Neodymium Magnetic Wheels', vendor: 'IndiaMART / magnet dealer · Ø60–75 mm + nitrile sleeve', price: 8800 },
  { name: '4× 24V Planetary Geared DC Motors w/ Encoders', vendor: 'Robu.in / Evelta · metal gearbox high torque', price: 9200 },
  { name: 'Raspberry Pi 5 (4 GB) + Cooler + 64 GB SD', vendor: 'Robu.in / Silverline · ROS 2 & telemetry host', price: 6800 },
  { name: '2× BTS7960 43A Motor Drivers + 24V→5V Buck', vendor: 'Evelta / Robu.in · PWM dual-H-bridge drive', price: 1650 },
  { name: 'BNO085 9-Axis IMU + ESP32 Bridge', vendor: 'Evelta / Robu.in · odometry & safety watchdog', price: 2650 },
  { name: '24V 6000mAh Li-Ion Pack + XT60/XT30 + Fuse', vendor: 'Local battery builder / Robu.in · tether-ready', price: 5500 },
  { name: '12V Peristaltic Mini Couplant Pump + Tank', vendor: 'Robu.in / Amazon.in · 4 mm silicone tubing', price: 1400 },
  { name: 'Quick-Swap Dovetail Rail + PETG Mounts + Pogo', vendor: 'Local 3D print (PETG) · XT30 + USB-C/RS485', price: 1800 },
  { name: 'Pod A: Starter UT Probe + Pulser Interface', vendor: 'IndiaMART / NDT vendor · thickness gauge front-end', price: 9500 },
  { name: 'Pod B: Dual 1080p USB Cameras + LED Bar', vendor: 'Robu.in / Evelta · low-light visual inspection', price: 2800 },
  { name: '20 m Tether (Cat6 + 14 AWG + Tube) + IP54 Box', vendor: 'SP Road / Lamington Road / local electrical', price: 2200 }
];

const COTS_PARTS = [
  { num: 1, title: '2020/2040 T-Slot Frame', tag: 'Chassis', desc: 'Bolted anodized aluminum extrusions with corner L-brackets allow fast geometry tweaks and zero-welding field repairs.' },
  { num: 2, title: '4× 24V Planetary Motors + N52 Wheels', tag: 'Mobility', desc: 'High-torque metal-gear motors drive permanent neodymium magnetic wheels with quadrature encoders for (X, Y) localization.' },
  { num: 3, title: 'RPi 5 + BTS7960 + BNO085 Core', tag: 'Compute', desc: 'Off-the-shelf IP54 electronics bay houses the Raspberry Pi 5 SBC, dual 43A H-bridges, ESP32 bridge, and 9-axis IMU.' },
  { num: 4, title: 'Peristaltic Couplant Pump', tag: 'Acoustics', desc: 'Compact 12V dosing pump feeds water to the UT probe pod to eliminate air-gap attenuation on rough ship hulls.' },
  { num: 5, title: 'Quick-Swap Dovetail Payload Rail', tag: 'Nexxis bay', desc: 'Mechanical aluminum dovetail clamp with blind-mate XT30 power and USB-C/RS485 contacts for UT, RVI, or MFL pods.' }
];

// Populate BOM table
const bomBody = document.getElementById('bom-body');
BOM.forEach((row) => {
  const tr = document.createElement('tr');
  tr.innerHTML = `
    <td><span class="item-name">${row.name}</span><span class="item-vendor">${row.vendor}</span></td>
    <td class="price">₹${row.price.toLocaleString('en-IN')}</td>
  `;
  bomBody.appendChild(tr);
});

// Populate COTS parts cards
const partsListEl = document.getElementById('cots-parts-list');
COTS_PARTS.forEach((p) => {
  const d = document.createElement('div');
  d.className = 'part-card';
  d.innerHTML = `
    <div class="part-head">
      <span class="part-num">${p.num}</span>
      <span class="part-title">${p.title}</span>
      <span class="part-tag">${p.tag}</span>
    </div>
    <p class="part-desc">${p.desc}</p>
  `;
  partsListEl.appendChild(d);
});

// --- Three.js Scene ---
const canvas = document.getElementById('view');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;

const scene = new THREE.Scene();
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.55;

const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 60);
camera.position.set(4.1, 2.55, 4.35);

const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;
controls.dampingFactor = 0.07;
controls.minDistance = 2.0;
controls.maxDistance = 11.5;
controls.target.set(0, 0.36, 0.15);

scene.add(new THREE.HemisphereLight(0xffffff, 0xdbe4ee, 0.95));
const keyLight = new THREE.DirectionalLight(0xffffff, 1.6);
keyLight.position.set(5, 8.5, 6);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(2048, 2048);
keyLight.shadow.camera.left = -4; keyLight.shadow.camera.right = 4;
keyLight.shadow.camera.top = 4; keyLight.shadow.camera.bottom = -4;
keyLight.shadow.bias = -0.0003;
scene.add(keyLight);

const rimLight = new THREE.DirectionalLight(0xbae6fd, 0.72);
rimLight.position.set(-5, 3.5, -5);
scene.add(rimLight);

// Materials
const matExtrusion = new THREE.MeshStandardMaterial({ color: 0xc2ccd8, roughness: 0.28, metalness: 0.85 });
const matSlotDark = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5, metalness: 0.5 });
const matBracket = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.36, metalness: 0.7 });
const matTeal = new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.36, metalness: 0.22 });
const matOrange = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.34, metalness: 0.18 });
const matRubber = new THREE.MeshStandardMaterial({ color: 0x161c24, roughness: 0.86, metalness: 0.05 });
const matPCB = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.45, metalness: 0.15 });
const matCopper = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.3, metalness: 0.85 });
const matCyan = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.55, roughness: 0.2 });
const matClear = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.15, metalness: 0.1, transparent: true, opacity: 0.52 });
const matLens = new THREE.MeshStandardMaterial({ color: 0x070d16, roughness: 0.04, metalness: 0.96 });
const matMflRed = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.35, metalness: 0.25 });

// Shadow catcher floor
const shadowFloor = new THREE.Mesh(
  new THREE.PlaneGeometry(12, 12),
  new THREE.ShadowMaterial({ opacity: 0.14 })
);
shadowFloor.rotation.x = -Math.PI / 2;
shadowFloor.position.y = 0.001;
shadowFloor.receiveShadow = true;
scene.add(shadowFloor);

// Optional steel plate shown during inspection playback
const steelPlate = new THREE.Mesh(
  new THREE.BoxGeometry(5.6, 0.2, 5.6),
  new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.55, metalness: 0.65 })
);
steelPlate.position.y = -0.1;
steelPlate.receiveShadow = true;
steelPlate.visible = false;
scene.add(steelPlate);

// --- Build Indian COTS Crawler ---
const robot = new THREE.Group();
scene.add(robot);

const groups = {};
function makeGroup(id, explodeOffset) {
  const g = new THREE.Group();
  g.userData.explode = explodeOffset;
  groups[id] = g;
  robot.add(g);
  return g;
}

// Helper: 2020/2040 T-slot rail segment with dark groove stripe
function addExtrusion(parent, w, h, d, x, y, z) {
  const bar = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), matExtrusion);
  bar.position.set(x, y, z);
  bar.castShadow = true;
  bar.receiveShadow = true;
  parent.add(bar);
  // T-slot groove accent
  const slot = new THREE.Mesh(new THREE.BoxGeometry(w > d ? w : w + 0.006, h * 0.24, d > w ? d : d + 0.006), matSlotDark);
  slot.position.set(x, y, z);
  parent.add(slot);
}

// 1. 2020/2040 T-Slot Aluminum Frame
const gFrame = makeGroup('frame', [0, 0.55, 0]);
{
  // Outer 2040 longitudinal rails
  addExtrusion(gFrame, 0.14, 0.18, 2.08, -0.76, 0.34, 0);
  addExtrusion(gFrame, 0.14, 0.18, 2.08,  0.76, 0.34, 0);
  // Cross 2020 members
  addExtrusion(gFrame, 1.38, 0.12, 0.12, 0, 0.34, -0.96);
  addExtrusion(gFrame, 1.38, 0.12, 0.12, 0, 0.34,  0.0);
  addExtrusion(gFrame, 1.38, 0.12, 0.12, 0, 0.34,  0.96);
  // Corner L-brackets
  const bracketGeo = new THREE.BoxGeometry(0.16, 0.16, 0.16);
  for (const sx of [-0.62, 0.62]) {
    for (const sz of [-0.84, 0.84]) {
      const br = new THREE.Mesh(bracketGeo, matBracket);
      br.position.set(sx, 0.34, sz);
      gFrame.add(br);
    }
  }
  // Acrylic / polycarbonate mounting deck plate
  const deck = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.04, 1.82), matSlotDark);
  deck.position.set(0, 0.42, 0);
  deck.castShadow = true;
  gFrame.add(deck);
}

// 2. 4× Planetary Geared DC Motors + N52 Magnetic Wheels
const gWheels = makeGroup('wheels', [0, -0.1, 0]);
const wheelMeshes = [];
{
  const coords = [
    [-1.08, 0.34,  0.80], [ 1.08, 0.34,  0.80],
    [-1.08, 0.34, -0.80], [ 1.08, 0.34, -0.80]
  ];
  for (const [wx, wy, wz] of coords) {
    const wg = new THREE.Group();
    wg.position.set(wx, wy, wz);

    // Nitrile rubber sleeve
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.22, 28), matRubber);
    tire.rotation.z = Math.PI / 2;
    tire.castShadow = true;
    wg.add(tire);

    // N52 magnet core aluminum hub
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.24, 24), matExtrusion);
    hub.rotation.z = Math.PI / 2;
    wg.add(hub);

    const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.26, 16), matTeal);
    ring.rotation.z = Math.PI / 2;
    wg.add(ring);

    wheelMeshes.push(wg);
    gWheels.add(wg);

    // Planetary DC motor cylinder mounted inboard on rail
    const s = Math.sign(wx);
    const motor = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.10, 0.34, 16), matBracket);
    motor.rotation.z = Math.PI / 2;
    motor.position.set(s * 0.56, 0.34, wz);
    gWheels.add(motor);

    const encCap = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.08, 12), matCopper);
    encCap.rotation.z = Math.PI / 2;
    encCap.position.set(s * 0.37, 0.34, wz);
    gWheels.add(encCap);
  }
}

// 3. Raspberry Pi 5 SBC + BTS7960 Drivers + BNO085 IMU in Clear IP54 Box
const gElectronics = makeGroup('electronics', [0, 1.15, -0.1]);
{
  // IP54 transparent lid enclosure
  const boxBase = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.06, 1.16), matBracket);
  boxBase.position.set(0, 0.47, -0.18);
  gElectronics.add(boxBase);

  const boxLid = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.28, 1.16), matClear);
  boxLid.position.set(0, 0.62, -0.18);
  gElectronics.add(boxLid);

  // Raspberry Pi 5 PCB
  const pi = new THREE.Mesh(new THREE.BoxGeometry(0.50, 0.04, 0.36), matPCB);
  pi.position.set(-0.2, 0.53, -0.14);
  gElectronics.add(pi);

  const cooler = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.08, 0.20), matExtrusion);
  cooler.position.set(-0.22, 0.59, -0.14);
  gElectronics.add(cooler);

  // Dual BTS7960 Motor Drivers (with black heatsink)
  const drv1 = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.09, 0.26), matSlotDark);
  drv1.position.set(0.24, 0.55, -0.34);
  gElectronics.add(drv1);
  const drv2 = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.09, 0.26), matSlotDark);
  drv2.position.set(0.24, 0.55, -0.02);
  gElectronics.add(drv2);

  // BNO085 IMU breakout
  const imu = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.04, 0.14), matTeal);
  imu.position.set(-0.18, 0.53, -0.52);
  gElectronics.add(imu);

  // XT60 / XT30 Battery pack tucked rear-under
  const batt = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.14, 0.34), matOrange);
  batt.position.set(0, 0.52, 0.60);
  gElectronics.add(batt);
}

// 4. Peristaltic Mini Couplant Pump + Water Reservoir
const gPump = makeGroup('pump', [-0.65, 0.45, 0.35]);
{
  const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.24, 16), matCyan);
  tank.position.set(-0.46, 0.56, 0.12);
  gPump.add(tank);

  const pump = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.10, 0.12, 16), matOrange);
  pump.rotation.x = Math.PI / 2;
  pump.position.set(-0.46, 0.52, 0.42);
  gPump.add(pump);
}

// 5. Nexxis-Style Universal Quick-Swap Dovetail Rail + 3 Hot-Swap Pods
const gRail = makeGroup('rail', [0, 0.15, 0.72]);
{
  const dovetail = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.14, 0.18), matTeal);
  dovetail.position.set(0, 0.34, 1.12);
  dovetail.castShadow = true;
  gRail.add(dovetail);

  // Blind-mate XT30 + pogo connector block
  const pogo = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.08, 0.12), matOrange);
  pogo.position.set(0, 0.44, 1.12);
  gRail.add(pogo);
}

const gPayloadMount = new THREE.Group();
robot.add(gPayloadMount);

// Pod A: UT Thickness Pod
const podUT = new THREE.Group();
{
  const plate = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.12, 0.30), matBracket);
  plate.position.set(0, 0.24, 1.38);
  plate.castShadow = true;
  podUT.add(plate);

  for (let i = -3; i <= 3; i++) {
    const probe = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.18, 12), matCopper);
    probe.position.set(i * 0.17, 0.10, 1.40);
    podUT.add(probe);
  }
  const spr = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.04, 0.08), matCyan);
  spr.position.set(0, 0.17, 1.24);
  podUT.add(spr);
}

// Pod B: RVI Dual 1080p Camera Pod
const podRVI = new THREE.Group();
podRVI.visible = false;
{
  const housing = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.24, 0.26), matOrange);
  housing.position.set(0, 0.34, 1.36);
  housing.castShadow = true;
  podRVI.add(housing);

  for (const sx of [-0.24, 0.24]) {
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.10, 20), matLens);
    lens.rotation.x = Math.PI / 2;
    lens.position.set(sx, 0.34, 1.51);
    podRVI.add(lens);

    const led = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.06, 0.04), new THREE.MeshStandardMaterial({
      color: 0xffffff, emissive: 0xe0f2fe, emissiveIntensity: 1.4
    }));
    led.position.set(sx * 1.65, 0.34, 1.50);
    podRVI.add(led);
  }
}

// Pod C: MFL Weld Inspection Pod
const podMFL = new THREE.Group();
podMFL.visible = false;
{
  const yoke = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.18, 0.34), matMflRed);
  yoke.position.set(0, 0.26, 1.38);
  yoke.castShadow = true;
  podMFL.add(yoke);

  for (const sx of [-0.52, 0.52]) {
    const pole = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.20, 0.30), matExtrusion);
    pole.position.set(sx, 0.12, 1.38);
    podMFL.add(pole);
  }
  const hallBar = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.06, 0.14), matPCB);
  hallBar.position.set(0, 0.06, 1.38);
  podMFL.add(hallBar);
}

gPayloadMount.add(podUT, podRVI, podMFL);
const pods = { ut: podUT, rvi: podRVI, mfl: podMFL };

// Crisp CAD Edge Outlines + Blueprint Swap Support
const edgeMat = new THREE.LineBasicMaterial({ color: 0x0f172a, transparent: true, opacity: 0.32 });
const bpMat = new THREE.MeshBasicMaterial({ color: 0x0c2d57, transparent: true, opacity: 0.55, depthWrite: false });
const origMats = new Map();
robot.traverse((obj) => {
  if (obj.isMesh && obj.geometry) {
    origMats.set(obj, obj.material);
    const edges = new THREE.EdgesGeometry(obj.geometry, 28);
    obj.add(new THREE.LineSegments(edges, edgeMat));
  }
});

// --- UI State & Interactions ---
let activePod = 'ut';
let swapAnim = 0;
let isExploded = false;
let isUnderside = false;
let isBlueprint = false;
let isScanning = false;

function showNotice(msg) {
  const el = document.getElementById('notice');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(showNotice._t);
  showNotice._t = setTimeout(() => el.classList.remove('show'), 2200);
}

let camAnim = null;
function flyTo(pos, target) {
  camAnim = {
    startPos: camera.position.clone(),
    endPos: new THREE.Vector3(...pos),
    startTarget: controls.target.clone(),
    endTarget: new THREE.Vector3(...target),
    t: 0
  };
}

// Payload Swapper Buttons
const podBtns = document.querySelectorAll('#payload-bar button[data-pod]');
function selectPod(name) {
  if (!pods[name]) return;
  activePod = name;
  podBtns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.pod === name)));
  Object.entries(pods).forEach(([k, g]) => { g.visible = k === name; });
  swapAnim = 1.0; // slides pod forward & snaps in
  const labels = { ut: 'UT Thickness Pod', rvi: 'RVI Camera Pod', mfl: 'MFL Weld Pod' };
  showNotice(`Quick-swapped: ${labels[name]}`);
  history.replaceState(null, '', `#${name}`);
}
podBtns.forEach((b) => b.addEventListener('click', () => selectPod(b.dataset.pod)));

// Sidebar tabs
const bomTab = document.getElementById('bom-tab');
const stdTab = document.getElementById('std-tab');
const bomPane = document.getElementById('bom-pane');
const stdPane = document.getElementById('std-pane');
bomTab.addEventListener('click', () => {
  bomTab.setAttribute('aria-pressed', 'true');
  stdTab.setAttribute('aria-pressed', 'false');
  bomPane.hidden = false;
  stdPane.hidden = true;
});
stdTab.addEventListener('click', () => {
  bomTab.setAttribute('aria-pressed', 'false');
  stdTab.setAttribute('aria-pressed', 'true');
  bomPane.hidden = true;
  stdPane.hidden = false;
});

// Toolbar actions
document.getElementById('explode').addEventListener('click', (e) => {
  isExploded = !isExploded;
  e.currentTarget.setAttribute('aria-pressed', String(isExploded));
});

document.getElementById('turn').addEventListener('click', (e) => {
  isUnderside = !isUnderside;
  e.currentTarget.setAttribute('aria-pressed', String(isUnderside));
  if (isUnderside) {
    shadowFloor.visible = false;
    steelPlate.visible = false;
    flyTo([2.4, -2.3, 3.0], [0, 0.2, 0.35]);
    showNotice('Underside · N52 magnetic wheels & dovetail bay');
  } else {
    shadowFloor.visible = !isBlueprint;
    steelPlate.visible = isScanning;
    flyTo([4.1, 2.55, 4.35], [0, 0.36, 0.15]);
  }
});

document.getElementById('play').addEventListener('click', (e) => {
  isScanning = !isScanning;
  e.currentTarget.setAttribute('aria-pressed', String(isScanning));
  e.currentTarget.querySelector('span').textContent = isScanning ? 'Pause inspection' : 'Play inspection';
  steelPlate.visible = isScanning && !isUnderside;
});

document.getElementById('blueprint').addEventListener('click', (e) => {
  isBlueprint = !isBlueprint;
  document.body.classList.toggle('blueprint', isBlueprint);
  e.currentTarget.setAttribute('aria-pressed', String(isBlueprint));
  if (isBlueprint) {
    origMats.forEach((_, m) => { m.material = bpMat; });
    edgeMat.color.setHex(0x7dd3fc);
    edgeMat.opacity = 0.92;
    shadowFloor.visible = false;
  } else {
    origMats.forEach((orig, m) => { m.material = orig; });
    edgeMat.color.setHex(0x0f172a);
    edgeMat.opacity = 0.32;
    shadowFloor.visible = !isUnderside;
  }
});

document.getElementById('plus').addEventListener('click', () => {
  camera.position.copy(controls.target).add(camera.position.clone().sub(controls.target).multiplyScalar(0.8));
});
document.getElementById('minus').addEventListener('click', () => {
  camera.position.copy(controls.target).add(camera.position.clone().sub(controls.target).multiplyScalar(1.25));
});
function resetView() {
  isUnderside = false;
  isExploded = false;
  document.getElementById('turn').setAttribute('aria-pressed', 'false');
  document.getElementById('explode').setAttribute('aria-pressed', 'false');
  shadowFloor.visible = !isBlueprint;
  steelPlate.visible = isScanning;
  flyTo([4.1, 2.55, 4.35], [0, 0.36, 0.15]);
}
document.getElementById('home').addEventListener('click', resetView);
document.getElementById('brand-reset').addEventListener('click', (e) => { e.preventDefault(); resetView(); });

document.getElementById('share').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(window.location.href);
    showNotice('COTS prototype link copied');
  } catch {
    showNotice('Copy the URL from your address bar');
  }
});

// Deep-link initial pod
if (location.hash) {
  const h = location.hash.slice(1);
  if (pods[h]) selectPod(h);
}

// --- Resize & Animation ---
function resize() {
  const rect = canvas.parentElement.getBoundingClientRect();
  camera.aspect = rect.width / Math.max(rect.height, 1);
  camera.updateProjectionMatrix();
  renderer.setSize(rect.width, rect.height, false);
}
window.addEventListener('resize', resize);
resize();

const clock = new THREE.Clock();
function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  const t = clock.elapsedTime;

  if (camAnim) {
    camAnim.t = Math.min(1, camAnim.t + dt * 2.2);
    const k = 1 - Math.pow(1 - camAnim.t, 3);
    camera.position.lerpVectors(camAnim.startPos, camAnim.endPos, k);
    controls.target.lerpVectors(camAnim.startTarget, camAnim.endTarget, k);
    if (camAnim.t >= 1) camAnim = null;
  }

  Object.values(groups).forEach((g) => {
    const off = isExploded ? g.userData.explode : [0, 0, 0];
    g.position.lerp(new THREE.Vector3(...off), dt * 6);
  });

  // Animate front payload rail slide-in on hot-swap
  swapAnim = Math.max(0, swapAnim - dt * 2.8);
  const baseZ = isExploded ? 1.25 : 0;
  const baseY = isExploded ? 0.15 : 0;
  gPayloadMount.position.lerp(new THREE.Vector3(0, baseY, baseZ + Math.sin(swapAnim * Math.PI * 0.5) * 0.85), dt * 10);

  if (isScanning) {
    wheelMeshes.forEach((w) => { w.rotation.x += dt * 2.2; });
    robot.position.z = Math.sin(t * 0.8) * 0.55;
  } else {
    robot.position.z = THREE.MathUtils.lerp(robot.position.z, 0, dt * 4);
  }

  controls.update();
  renderer.render(scene, camera);
}
animate();
