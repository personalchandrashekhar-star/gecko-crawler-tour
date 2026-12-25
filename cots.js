import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

// --- First-Principles Indian COTS Prototype BOM (INR) ---
const BOM = [
  { name: '5 mm 6061-T6 Aluminum Unibody Plate', vendor: 'Local laser/waterjet fab / IndiaMART · cut + pockets', price: 1600 },
  { name: '4× N52 Neodymium Magnetic Wheels', vendor: 'IndiaMART / magnet dealer · 2 drive + 2 rocker idler', price: 8800 },
  { name: '2× 24V High-Torque Planetary Motors w/ Encoders', vendor: 'Robu.in / Evelta · rear 2WD differential drive', price: 4800 },
  { name: 'Raspberry Pi 5 (4 GB) + Cooler + 64 GB SD', vendor: 'Robu.in / Silverline · single SBC control & ROS 2', price: 6800 },
  { name: 'Cytron MDD10A Dual Driver + Buck + BNO085 IMU', vendor: 'Robu.in / Evelta · no redundant ESP32 bridge', price: 3400 },
  { name: '24V 10A Mean Well PSU + 20 m Umbilical Tether', vendor: 'SP Road / local electrical · power + Cat6 + tube', price: 3600 },
  { name: '12V Peristaltic Pump + IP67 GX16 + IP65 Box', vendor: 'Robu.in / Lamington Road · waterproof plug-in', price: 2200 },
  { name: 'Pod A: Starter UT Probe + Pulser Front-End', vendor: 'IndiaMART / NDT vendor · spring-loaded gimbal', price: 6500 },
  { name: 'Pod B: 1080p Wide-Angle USB Cam + LED Bar', vendor: 'Robu.in / Evelta · low-light visual inspection', price: 1800 }
];

const COTS_PARTS = [
  { num: 1, title: '5 mm 6061-T6 Unibody Plate', tag: 'Chassis', desc: 'Single waterjet-cut plate with lightening pockets and an integrated rear tether lug replaces 2020 extrusions and 12 loose corner brackets.' },
  { num: 2, title: '2WD Rear Drive + Front Rocker Axle', tag: 'Mobility', desc: 'Two geared motors drive rear N52 wheels while the passive front rocker pivots ±12° on a stainless center pin to stay flat over weld caps.' },
  { num: 3, title: 'Tethered 24V + RPi 5 + MDD10A Core', tag: 'Compute', desc: 'Zero onboard battery risk or ESP32 bridge. One IP65 box houses the RPi 5, dual Cytron MDD10A driver, 24V→5V buck, and BNO085 IMU.' },
  { num: 4, title: 'Peristaltic Couplant Pump', tag: 'Acoustics', desc: 'Compact 12V dosing pump pushes couplant water through a 4 mm silicone line to keep UT echo coupling stable on rough steel.' },
  { num: 5, title: '2-Bolt Dovetail + IP67 GX16 Plug', tag: 'Nexxis bay', desc: 'Hardened mechanical dovetail clamp paired with a threaded IP67 GX16 aviation connector survives water spray and vibration.' }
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
camera.position.set(4.0, 2.4, 4.2);

const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;
controls.dampingFactor = 0.07;
controls.minDistance = 2.0;
controls.maxDistance = 11.5;
controls.target.set(0, 0.34, 0.12);

scene.add(new THREE.HemisphereLight(0xffffff, 0xdbe4ee, 0.95));
const keyLight = new THREE.DirectionalLight(0xffffff, 1.65);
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
const matAlu6061 = new THREE.MeshStandardMaterial({ color: 0xbcc7d4, roughness: 0.25, metalness: 0.88 });
const matDarkSteel = new THREE.MeshStandardMaterial({ color: 0x26313f, roughness: 0.35, metalness: 0.78 });
const matTeal = new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.34, metalness: 0.24 });
const matOrange = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.34, metalness: 0.18 });
const matRubber = new THREE.MeshStandardMaterial({ color: 0x161c24, roughness: 0.86, metalness: 0.05 });
const matPCB = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.45, metalness: 0.15 });
const matCopper = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.3, metalness: 0.86 });
const matCyan = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.55, roughness: 0.2 });
const matClear = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.14, metalness: 0.12, transparent: true, opacity: 0.48 });
const matLens = new THREE.MeshStandardMaterial({ color: 0x070d16, roughness: 0.04, metalness: 0.96 });
const matMflRed = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.35, metalness: 0.25 });
const matPocket = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.55, metalness: 0.5 });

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

// --- Build First-Principles Unibody 2WD + Rocker Crawler ---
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

// 1. Single 5 mm 6061-T6 Aluminum Unibody Plate with Lightening Pockets & Tether Lug
const gFrame = makeGroup('frame', [0, 0.52, 0]);
{
  const plate = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.075, 1.98), matAlu6061);
  plate.position.set(0, 0.35, 0);
  plate.castShadow = true;
  plate.receiveShadow = true;
  gFrame.add(plate);

  // Subtle recessed lightening pocket markings on top surface
  for (const px of [-0.52, 0.52]) {
    for (const pz of [-0.38, 0.38]) {
      const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.015, 0.42), matPocket);
      pocket.position.set(px, 0.385, pz);
      gFrame.add(pocket);
    }
  }

  // Folded side motor-mount tabs (rear)
  for (const sx of [-0.75, 0.75]) {
    const tab = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.16, 0.32), matAlu6061);
    tab.position.set(sx, 0.28, -0.74);
    tab.castShadow = true;
    gFrame.add(tab);
  }

  // Integrated rear tether strain-relief lug + umbilical boot
  const lug = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.10, 0.22), matDarkSteel);
  lug.position.set(0, 0.36, -1.06);
  gFrame.add(lug);

  const boot = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.09, 0.22, 16), matOrange);
  boot.rotation.x = Math.PI / 2;
  boot.position.set(0, 0.36, -1.24);
  gFrame.add(boot);

  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.36, -1.34),
    new THREE.Vector3(0, 0.28, -1.78),
    new THREE.Vector3(0.24, 0.14, -2.28),
    new THREE.Vector3(0.55, 0.05, -2.75)
  ]);
  const tether = new THREE.Mesh(new THREE.TubeGeometry(curve, 20, 0.04, 10, false), matRubber);
  tether.castShadow = true;
  gFrame.add(tether);
}

// 2. 2WD Rear Differential Drive + Passive Front Articulating Rocker Axle
const gWheels = makeGroup('wheels', [0, -0.1, 0]);
const wheelMeshes = [];
const rockerGroup = new THREE.Group();
rockerGroup.position.set(0, 0.30, 0.74);
gWheels.add(rockerGroup);

function buildWheel(wx, wy, wz, isDrive) {
  const wg = new THREE.Group();
  wg.position.set(wx, wy, wz);

  const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.22, 28), matRubber);
  tire.rotation.z = Math.PI / 2;
  tire.castShadow = true;
  wg.add(tire);

  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.24, 24), matAlu6061);
  hub.rotation.z = Math.PI / 2;
  wg.add(hub);

  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.26, 16), isDrive ? matOrange : matTeal);
  cap.rotation.z = Math.PI / 2;
  wg.add(cap);

  wheelMeshes.push(wg);
  return wg;
}

// Rear 2WD powered wheels + 2x 24V planetary geared motors with encoders
for (const sx of [-1, 1]) {
  gWheels.add(buildWheel(sx * 1.02, 0.32, -0.74, true));

  const motor = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.34, 16), matDarkSteel);
  motor.rotation.z = Math.PI / 2;
  motor.position.set(sx * 0.56, 0.27, -0.74);
  gWheels.add(motor);

  const enc = new THREE.Mesh(new THREE.CylinderGeometry(0.078, 0.078, 0.075, 12), matCopper);
  enc.rotation.z = Math.PI / 2;
  enc.position.set(sx * 0.36, 0.27, -0.74);
  gWheels.add(enc);
}

// Front passive articulating rocker beam + center stainless pivot pin + 2 idler wheels
{
  const beam = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.09, 0.14), matDarkSteel);
  beam.castShadow = true;
  rockerGroup.add(beam);

  const pivotPin = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.22, 16), matCopper);
  pivotPin.rotation.x = Math.PI / 2;
  pivotPin.position.set(0, 0, 0);
  rockerGroup.add(pivotPin);

  rockerGroup.add(buildWheel(-1.02, 0.02, 0, false));
  rockerGroup.add(buildWheel( 1.02, 0.02, 0, false));
}

// 3. Single Compact IP65 Electronics Box (RPi 5 + Cytron MDD10A + BNO085 — NO Battery)
const gElectronics = makeGroup('electronics', [0, 1.08, -0.08]);
{
  const boxBase = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.055, 0.92), matDarkSteel);
  boxBase.position.set(0, 0.415, -0.18);
  gElectronics.add(boxBase);

  const boxLid = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.22, 0.92), matClear);
  boxLid.position.set(0, 0.55, -0.18);
  gElectronics.add(boxLid);

  // Raspberry Pi 5 SBC + aluminum active cooler
  const pi = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.035, 0.32), matPCB);
  pi.position.set(-0.18, 0.465, -0.22);
  gElectronics.add(pi);

  const cooler = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.065, 0.18), matAlu6061);
  cooler.position.set(-0.20, 0.515, -0.22);
  gElectronics.add(cooler);

  // Single Cytron MDD10A dual-channel motor driver
  const mdd10a = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.055, 0.40), matDarkSteel);
  mdd10a.position.set(0.22, 0.475, -0.18);
  gElectronics.add(mdd10a);

  // BNO085 9-Axis IMU breakout
  const imu = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.03, 0.14), matTeal);
  imu.position.set(-0.16, 0.465, 0.08);
  gElectronics.add(imu);

  // 24V -> 5V buck converter status strip
  const buck = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.04, 0.12), matCopper);
  buck.position.set(0.22, 0.47, 0.12);
  gElectronics.add(buck);
}

// 4. Compact 12V Peristaltic Couplant Pump + Mini Reservoir
const gPump = makeGroup('pump', [-0.6, 0.42, 0.32]);
{
  const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.22, 16), matCyan);
  tank.position.set(-0.46, 0.50, 0.46);
  gPump.add(tank);

  const pump = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.11, 16), matOrange);
  pump.rotation.x = Math.PI / 2;
  pump.position.set(-0.16, 0.45, 0.50);
  gPump.add(pump);
}

// 5. Hardened 2-Bolt Aluminum Dovetail Clamp + Waterproof IP67 GX16 Aviation Connector
const gRail = makeGroup('rail', [0, 0.14, 0.68]);
{
  const dovetail = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.11, 0.18), matTeal);
  dovetail.position.set(0, 0.35, 1.06);
  dovetail.castShadow = true;
  gRail.add(dovetail);

  // 2 captive hex clamp bolts
  for (const bx of [-0.42, 0.42]) {
    const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.06, 6), matAlu6061);
    bolt.position.set(bx, 0.43, 1.06);
    gRail.add(bolt);
  }

  // Threaded IP67 GX16 aviation connector (replaces fragile pogo pins)
  const gx16 = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.18, 16), matAlu6061);
  gx16.rotation.x = Math.PI / 2;
  gx16.position.set(0, 0.42, 1.08);
  gRail.add(gx16);

  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.045, 16), matOrange);
  collar.rotation.x = Math.PI / 2;
  collar.position.set(0, 0.42, 1.15);
  gRail.add(collar);
}

const gPayloadMount = new THREE.Group();
robot.add(gPayloadMount);

// Pod A: UT Thickness Pod (Spring-loaded gimbal)
const podUT = new THREE.Group();
{
  const plate = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.10, 0.28), matDarkSteel);
  plate.position.set(0, 0.24, 1.32);
  plate.castShadow = true;
  podUT.add(plate);

  for (let i = -3; i <= 3; i++) {
    const probe = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.17, 12), matCopper);
    probe.position.set(i * 0.16, 0.10, 1.34);
    podUT.add(probe);
  }
  const rail = new THREE.Mesh(new THREE.BoxGeometry(1.14, 0.036, 0.07), matCyan);
  rail.position.set(0, 0.17, 1.19);
  podUT.add(rail);
}

// Pod B: RVI 1080p Wide-Angle Camera Pod
const podRVI = new THREE.Group();
podRVI.visible = false;
{
  const housing = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.22, 0.24), matOrange);
  housing.position.set(0, 0.34, 1.30);
  housing.castShadow = true;
  podRVI.add(housing);

  const bezel = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.082, 0.08, 20), matAlu6061);
  bezel.rotation.x = Math.PI / 2;
  bezel.position.set(0, 0.34, 1.43);
  podRVI.add(bezel);

  const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.09, 20), matLens);
  lens.rotation.x = Math.PI / 2;
  lens.position.set(0, 0.34, 1.44);
  podRVI.add(lens);

  for (const sx of [-0.28, 0.28]) {
    const led = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.06, 0.04), new THREE.MeshStandardMaterial({
      color: 0xffffff, emissive: 0xe0f2fe, emissiveIntensity: 1.4
    }));
    led.position.set(sx, 0.34, 1.43);
    podRVI.add(led);
  }
}

// Pod C: MFL Weld Inspection Pod (Optional Add-on)
const podMFL = new THREE.Group();
podMFL.visible = false;
{
  const yoke = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.16, 0.32), matMflRed);
  yoke.position.set(0, 0.25, 1.32);
  yoke.castShadow = true;
  podMFL.add(yoke);

  for (const sx of [-0.48, 0.48]) {
    const pole = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.19, 0.28), matAlu6061);
    pole.position.set(sx, 0.12, 1.32);
    podMFL.add(pole);
  }
  const hallBar = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.055, 0.13), matPCB);
  hallBar.position.set(0, 0.06, 1.32);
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
  swapAnim = 1.0;
  const labels = { ut: 'UT Thickness Pod', rvi: 'RVI Camera Pod', mfl: 'MFL Weld Pod' };
  showNotice(`GX16 + 2-bolt swap: ${labels[name]}`);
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
    flyTo([2.4, -2.3, 3.0], [0, 0.2, 0.3]);
    showNotice('Underside · 2WD rear motors & front rocker pivot');
  } else {
    shadowFloor.visible = !isBlueprint;
    steelPlate.visible = isScanning;
    flyTo([4.0, 2.4, 4.2], [0, 0.34, 0.12]);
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
  flyTo([4.0, 2.4, 4.2], [0, 0.34, 0.12]);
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
  const baseZ = isExploded ? 1.18 : 0;
  const baseY = isExploded ? 0.14 : 0;
  gPayloadMount.position.lerp(new THREE.Vector3(0, baseY, baseZ + Math.sin(swapAnim * Math.PI * 0.5) * 0.85), dt * 10);

  // Subtle articulating rocker motion over simulated weld caps during playback
  if (isScanning) {
    wheelMeshes.forEach((w) => { w.rotation.x += dt * 2.2; });
    robot.position.z = Math.sin(t * 0.8) * 0.55;
    rockerGroup.rotation.z = Math.sin(t * 1.9) * 0.07;
  } else {
    robot.position.z = THREE.MathUtils.lerp(robot.position.z, 0, dt * 4);
    rockerGroup.rotation.z = THREE.MathUtils.lerp(rockerGroup.rotation.z, 0, dt * 4);
  }

  controls.update();
  renderer.render(scene, camera);
}
animate();
