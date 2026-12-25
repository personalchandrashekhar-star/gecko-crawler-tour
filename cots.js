import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

// --- First-Principles & Patent-Safe Indian COTS v2 BOM (INR) ---
const BOM = [
  { name: '5 mm 6061-T6 Unibody Plate + Shackle Lug', vendor: 'Local laser/waterjet fab / IndiaMART · chamfered pockets', price: 1700 },
  { name: '4× Flux-Shunted Axial N52 Magnetic Wheels', vendor: 'IndiaMART · steel cheek plates + N52 disc + nitrile sleeve', price: 9000 },
  { name: '2× 24V Self-Locking Worm-Gear Motors w/ Enc.', vendor: 'Robu.in / Evelta · power-loss brake hold (2WD)', price: 5400 },
  { name: 'Raspberry Pi 5 (4 GB) + Cooler + 64 GB SD', vendor: 'Robu.in / Silverline · ROS 2 & telemetry host', price: 6800 },
  { name: 'Cytron MDD10A + 48V→24V/5V Buck + BNO085 IMU', vendor: 'Robu.in / Evelta · no redundant ESP32 bridge', price: 3800 },
  { name: '48V 6A Mean Well PSU + 30 m Tether + Arrest Wire', vendor: 'SP Road · low-loss power + Cat6 + water + safety wire', price: 4300 },
  { name: '12V Peristaltic Pump + IP67 GX16 + IP65 Box', vendor: 'Robu.in / Lamington Road · waterproof plug-in', price: 2200 },
  { name: 'Pod A: Starter UT Probe + Pulser Front-End', vendor: 'IndiaMART / NDT vendor · ASME Sec V spring gimbal', price: 6500 },
  { name: 'Pod B: 1080p Wide-Angle USB Cam + LED Bar', vendor: 'Robu.in / Evelta · low-light visual inspection', price: 1800 }
];

const COTS_PARTS = [
  { num: 1, title: '5 mm 6061-T6 Unibody + Shackle Lug', tag: 'Chassis', desc: 'Single waterjet plate with lightening pockets and an integrated stainless D-shackle for secondary fall-arrest wire on vertical hulls.' },
  { num: 2, title: 'Flux-Shunted Axial N52 Wheels (Patent-Safe)', tag: 'Mobility', desc: 'Machined steel cheek plates sandwich a flat axial N52 magnet disc with nitrile sleeves—clear of Gecko staggered-ring and elastomer-embedded claims.' },
  { num: 3, title: 'Self-Locking Worm-Gear 2WD + Front Rocker', tag: 'Drive', desc: 'Rear right-angle worm gearboxes physically lock on power loss; passive front stainless rocker pivots ±12° over weld caps.' },
  { num: 4, title: '48V Ground Tether + RPi 5 + MDD10A Core', tag: 'Power/MCU', desc: '48V DC cuts tether cable weight & voltage drop over 30–50 m hulls; local buck drops to 24V/5V inside one IP65 polycarbonate box.' },
  { num: 5, title: '2-Bolt Dovetail + IP67 GX16 Bay', tag: 'Nexxis bay', desc: 'Generic machined dovetail clamp + threaded IP67 GX16 aviation connector enables fast swaps across UT, RVI, and MFL pods.' }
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

// --- Procedural Real-to-Sim PBR Textures ---
function makeBrushedAluTex() {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const x = c.getContext('2d');
  x.fillStyle = '#c4ced9';
  x.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y++) {
    const shade = 184 + Math.floor(Math.random() * 26);
    x.fillStyle = `rgb(${shade},${shade + 6},${shade + 12})`;
    x.fillRect(0, y, 256, 1);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(2, 2);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

const hullCanvas = document.createElement('canvas');
hullCanvas.width = 512;
hullCanvas.height = 512;
const hctx = hullCanvas.getContext('2d');

function drawWeatheredHull(scanProgress = 0) {
  // Deep marine hull blue-slate coat
  hctx.fillStyle = '#1f364d';
  hctx.fillRect(0, 0, 512, 512);

  // Plate grain & subtle mottling
  for (let i = 0; i < 65; i++) {
    const rx = (i * 73) % 512;
    const ry = (i * 137) % 512;
    const rw = 40 + (i % 5) * 20;
    const rh = 18 + (i % 4) * 14;
    hctx.fillStyle = i % 3 === 0 ? 'rgba(138,68,38,0.16)' : 'rgba(255,255,255,0.035)';
    hctx.fillRect(rx, ry, rw, rh);
  }

  // Horizontal & vertical weld seams
  hctx.fillStyle = 'rgba(15,23,42,0.58)';
  hctx.fillRect(0, 224, 512, 10);
  hctx.fillRect(250, 0, 10, 512);
  hctx.fillStyle = 'rgba(180,92,48,0.38)';
  hctx.fillRect(0, 234, 512, 6);

  // Rust drip streaks near seam
  for (let x = 32; x < 490; x += 64) {
    const g = hctx.createLinearGradient(x, 232, x, 298);
    g.addColorStop(0, 'rgba(154,68,34,0.55)');
    g.addColorStop(1, 'rgba(154,68,34,0)');
    hctx.fillStyle = g;
    hctx.fillRect(x, 232, 12, 66);
  }

  // Live UT C-scan thickness swath during playback
  if (scanProgress > 0.01) {
    const swathH = Math.min(512, scanProgress * 512);
    const grad = hctx.createLinearGradient(168, 0, 344, 0);
    grad.addColorStop(0, 'rgba(14,165,233,0.55)');
    grad.addColorStop(0.5, 'rgba(34,197,94,0.55)');
    grad.addColorStop(1, 'rgba(14,165,233,0.55)');
    hctx.fillStyle = grad;
    hctx.fillRect(172, 512 - swathH, 168, swathH);

    const pits = [
      { x: 226, y: 360, r: 24, c: 'rgba(239,68,68,0.88)' },
      { x: 288, y: 240, r: 30, c: 'rgba(249,115,22,0.86)' },
      { x: 242, y: 145, r: 20, c: 'rgba(239,68,68,0.82)' }
    ];
    for (const p of pits) {
      if (p.y > 512 - swathH) {
        const pg = hctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, p.r);
        pg.addColorStop(0, p.c);
        pg.addColorStop(1, 'rgba(249,115,22,0)');
        hctx.fillStyle = pg;
        hctx.beginPath();
        hctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        hctx.fill();
      }
    }
  }
}
drawWeatheredHull(0);
const hullTex = new THREE.CanvasTexture(hullCanvas);
hullTex.colorSpace = THREE.SRGBColorSpace;

const aluTex = makeBrushedAluTex();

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
scene.environmentIntensity = 0.6;

const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 60);
camera.position.set(4.0, 2.35, 4.15);

const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;
controls.dampingFactor = 0.07;
controls.minDistance = 1.8;
controls.maxDistance = 12;
controls.target.set(0, 0.34, 0.12);

scene.add(new THREE.HemisphereLight(0xffffff, 0xc8d4e3, 0.95));
const keyLight = new THREE.DirectionalLight(0xffffff, 1.75);
keyLight.position.set(5, 8.5, 6);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(2048, 2048);
keyLight.shadow.camera.left = -4.5; keyLight.shadow.camera.right = 4.5;
keyLight.shadow.camera.top = 4.5; keyLight.shadow.camera.bottom = -4.5;
keyLight.shadow.bias = -0.0003;
scene.add(keyLight);

const rimLight = new THREE.DirectionalLight(0xbae6fd, 0.8);
rimLight.position.set(-5, 3.5, -5);
scene.add(rimLight);

// Materials
const matAlu6061 = new THREE.MeshStandardMaterial({
  map: aluTex, bumpMap: aluTex, bumpScale: 0.012,
  color: 0xd0dae5, roughness: 0.28, metalness: 0.88
});
const matSteelCheek = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.3, metalness: 0.92 });
const matDarkSteel = new THREE.MeshStandardMaterial({ color: 0x26313f, roughness: 0.36, metalness: 0.78 });
const matTeal = new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.34, metalness: 0.24 });
const matOrange = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.32, metalness: 0.2 });
const matRubber = new THREE.MeshStandardMaterial({ color: 0x151b22, roughness: 0.88, metalness: 0.04 });
const matPCB = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.44, metalness: 0.16 });
const matCopper = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.28, metalness: 0.86 });
const matCyan = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.58, roughness: 0.2 });
const matClear = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.12, metalness: 0.14, transparent: true, opacity: 0.44 });
const matLens = new THREE.MeshStandardMaterial({ color: 0x070d16, roughness: 0.04, metalness: 0.96 });
const matMflRed = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.34, metalness: 0.26 });
const matPocket = new THREE.MeshStandardMaterial({ color: 0x3f4c5d, roughness: 0.55, metalness: 0.52 });

// World group (allows rotating robot + steel hull cleanly to true 90° vertical wall climb!)
const simWorld = new THREE.Group();
scene.add(simWorld);

// Soft studio shadow catcher (horizontal mode)
const shadowFloor = new THREE.Mesh(
  new THREE.PlaneGeometry(12, 12),
  new THREE.ShadowMaterial({ opacity: 0.14 })
);
shadowFloor.rotation.x = -Math.PI / 2;
shadowFloor.position.y = 0.001;
shadowFloor.receiveShadow = true;
scene.add(shadowFloor);

// Weathered marine steel hull plate
const steelPlate = new THREE.Mesh(
  new THREE.BoxGeometry(5.6, 0.24, 5.6),
  new THREE.MeshStandardMaterial({ map: hullTex, bumpMap: hullTex, bumpScale: 0.025, roughness: 0.62, metalness: 0.58 })
);
steelPlate.position.y = -0.12;
steelPlate.receiveShadow = true;
steelPlate.visible = false;
simWorld.add(steelPlate);

// Raised horizontal weld seam bead across steel hull
const weldBead = new THREE.Mesh(
  new THREE.CylinderGeometry(0.028, 0.028, 5.6, 10),
  new THREE.MeshStandardMaterial({ color: 0x4b5563, roughness: 0.72, metalness: 0.65 })
);
weldBead.rotation.z = Math.PI / 2;
weldBead.position.set(0, 0.005, 0.32);
steelPlate.add(weldBead);

// --- Build Patent-Safe First-Principles COTS v2 Crawler ---
const robot = new THREE.Group();
simWorld.add(robot);

const groups = {};
function makeGroup(id, explodeOffset) {
  const g = new THREE.Group();
  g.userData.explode = explodeOffset;
  groups[id] = g;
  robot.add(g);
  return g;
}

// 1. Single 5 mm 6061-T6 Unibody Plate + Stainless Fall-Arrest Shackle
const gFrame = makeGroup('frame', [0, 0.52, 0]);
{
  const plate = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.075, 1.98), matAlu6061);
  plate.position.set(0, 0.35, 0);
  plate.castShadow = true;
  plate.receiveShadow = true;
  gFrame.add(plate);

  // Lightening pockets
  for (const px of [-0.52, 0.52]) {
    for (const pz of [-0.38, 0.38]) {
      const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.016, 0.44), matPocket);
      pocket.position.set(px, 0.386, pz);
      gFrame.add(pocket);
    }
  }

  // Rear motor-mount tabs
  for (const sx of [-0.75, 0.75]) {
    const tab = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.16, 0.34), matAlu6061);
    tab.position.set(sx, 0.28, -0.74);
    tab.castShadow = true;
    gFrame.add(tab);
  }

  // Rear tether lug + orange strain-relief boot + stainless D-shackle for fall-arrest wire
  const lug = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.10, 0.22), matDarkSteel);
  lug.position.set(0, 0.36, -1.06);
  gFrame.add(lug);

  const shackle = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.018, 10, 20, Math.PI * 1.4), matAlu6061);
  shackle.rotation.x = Math.PI / 2;
  shackle.rotation.z = -Math.PI * 0.2;
  shackle.position.set(-0.22, 0.36, -1.16);
  gFrame.add(shackle);

  const boot = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.088, 0.22, 16), matOrange);
  boot.rotation.x = Math.PI / 2;
  boot.position.set(0.04, 0.36, -1.24);
  gFrame.add(boot);

  // 48V umbilical tether
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.04, 0.36, -1.34),
    new THREE.Vector3(0.04, 0.28, -1.78),
    new THREE.Vector3(0.24, 0.14, -2.28),
    new THREE.Vector3(0.55, 0.05, -2.75)
  ]);
  const tether = new THREE.Mesh(new THREE.TubeGeometry(curve, 20, 0.036, 10, false), matRubber);
  tether.castShadow = true;
  gFrame.add(tether);

  // Thin stainless steel fall-arrest wire parallel to tether
  const wireCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.22, 0.36, -1.22),
    new THREE.Vector3(-0.26, 0.25, -1.75),
    new THREE.Vector3(-0.14, 0.12, -2.28),
    new THREE.Vector3(-0.08, 0.04, -2.75)
  ]);
  const wire = new THREE.Mesh(new THREE.TubeGeometry(wireCurve, 18, 0.011, 6, false), matSteelCheek);
  gFrame.add(wire);
}

// 2. Flux-Shunted Axial N52 Magnetic Wheels + Self-Locking Worm-Gear 2WD + Front Rocker
const gWheels = makeGroup('wheels', [0, -0.1, 0]);
const wheelMeshes = [];
const rockerGroup = new THREE.Group();
rockerGroup.position.set(0, 0.30, 0.74);
gWheels.add(rockerGroup);

function buildFluxShuntedWheel(wx, wy, wz, isDrive) {
  const wg = new THREE.Group();
  wg.position.set(wx, wy, wz);

  // Grooved black nitrile grip sleeve
  const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.22, 32), matRubber);
  tire.rotation.z = Math.PI / 2;
  tire.castShadow = true;
  wg.add(tire);

  // Solid axial N52 neodymium magnet core disc (patent-safe COTS geometry)
  const magDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.09, 24), matCopper);
  magDisc.rotation.z = Math.PI / 2;
  wg.add(magDisc);

  // Twin steel flux-shunt cheek plates flanking the magnet disc
  for (const cx of [-0.075, 0.075]) {
    const cheek = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.055, 28), matSteelCheek);
    cheek.rotation.z = Math.PI / 2;
    cheek.position.x = cx;
    wg.add(cheek);
  }

  // Colored anodized center hub cap (orange = powered 2WD, teal = rocker idler)
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.255, 16), isDrive ? matOrange : matTeal);
  cap.rotation.z = Math.PI / 2;
  wg.add(cap);

  wheelMeshes.push(wg);
  return wg;
}

// Rear 2WD powered wheels + self-locking right-angle worm-gearboxes
for (const sx of [-1, 1]) {
  gWheels.add(buildFluxShuntedWheel(sx * 1.02, 0.32, -0.74, true));

  // Right-angle worm gearbox block (holds position on power loss!)
  const gbox = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.16, 0.18), matDarkSteel);
  gbox.position.set(sx * 0.72, 0.30, -0.74);
  gbox.castShadow = true;
  gWheels.add(gbox);

  // Motor barrel perpendicular (along Z)
  const motor = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.082, 0.28, 16), matSteelCheek);
  motor.rotation.x = Math.PI / 2;
  motor.position.set(sx * 0.56, 0.27, -0.60);
  gWheels.add(motor);

  const enc = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.072, 0.065, 12), matCopper);
  enc.rotation.x = Math.PI / 2;
  enc.position.set(sx * 0.56, 0.27, -0.44);
  gWheels.add(enc);
}

// Front passive articulating rocker beam + stainless center pivot pin
{
  const beam = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.09, 0.14), matDarkSteel);
  beam.castShadow = true;
  rockerGroup.add(beam);

  const pivotPin = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.22, 16), matAlu6061);
  pivotPin.rotation.x = Math.PI / 2;
  rockerGroup.add(pivotPin);

  rockerGroup.add(buildFluxShuntedWheel(-1.02, 0.02, 0, false));
  rockerGroup.add(buildFluxShuntedWheel( 1.02, 0.02, 0, false));
}

// 3. IP65 Clear-Lid Electronics Box (RPi 5 + Cytron MDD10A + 48V→24V/5V Buck + BNO085)
const gElectronics = makeGroup('electronics', [0, 1.08, -0.08]);
{
  const boxBase = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.055, 0.92), matDarkSteel);
  boxBase.position.set(0, 0.415, -0.18);
  gElectronics.add(boxBase);

  const boxLid = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.22, 0.92), matClear);
  boxLid.position.set(0, 0.55, -0.18);
  gElectronics.add(boxLid);

  const pi = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.035, 0.32), matPCB);
  pi.position.set(-0.18, 0.465, -0.22);
  gElectronics.add(pi);

  const cooler = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.065, 0.18), matAlu6061);
  cooler.position.set(-0.20, 0.515, -0.22);
  gElectronics.add(cooler);

  const mdd10a = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.055, 0.40), matDarkSteel);
  mdd10a.position.set(0.22, 0.475, -0.18);
  gElectronics.add(mdd10a);

  const imu = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.03, 0.14), matTeal);
  imu.position.set(-0.16, 0.465, 0.08);
  gElectronics.add(imu);

  // 48V -> 24V/5V industrial buck converter
  const buck = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.05, 0.14), matCopper);
  buck.position.set(0.22, 0.475, 0.12);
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

// 5. Hardened 2-Bolt Aluminum Dovetail Clamp + IP67 GX16 Aviation Connector
const gRail = makeGroup('rail', [0, 0.14, 0.68]);
{
  const dovetail = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.11, 0.18), matTeal);
  dovetail.position.set(0, 0.35, 1.06);
  dovetail.castShadow = true;
  gRail.add(dovetail);

  for (const bx of [-0.42, 0.42]) {
    const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.06, 6), matAlu6061);
    bolt.position.set(bx, 0.43, 1.06);
    gRail.add(bolt);
  }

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

// Pod C: MFL Weld Inspection Pod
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
const edgeMat = new THREE.LineBasicMaterial({ color: 0x0f172a, transparent: true, opacity: 0.30 });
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
let isWallMode = false;
let isRenderView = false;
let scanProgress = 0;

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

document.getElementById('wall-mode').addEventListener('click', (e) => {
  isWallMode = !isWallMode;
  e.currentTarget.setAttribute('aria-pressed', String(isWallMode));
  if (isWallMode) {
    steelPlate.visible = true;
    shadowFloor.visible = false;
    flyTo([4.1, 1.4, 3.8], [0, 0.25, 0.2]);
    showNotice('90° Vertical Hull Mode · Worm-gear hold + rocker');
  } else {
    steelPlate.visible = isScanning && !isUnderside;
    shadowFloor.visible = !isBlueprint && !isUnderside;
    flyTo([4.0, 2.35, 4.15], [0, 0.34, 0.12]);
  }
});

const renderWrap = document.getElementById('hero-render-wrap');
document.getElementById('render-toggle').addEventListener('click', (e) => {
  isRenderView = !isRenderView;
  e.currentTarget.setAttribute('aria-pressed', String(isRenderView));
  if (renderWrap) renderWrap.hidden = !isRenderView;
});

document.getElementById('turn').addEventListener('click', (e) => {
  isUnderside = !isUnderside;
  e.currentTarget.setAttribute('aria-pressed', String(isUnderside));
  if (isUnderside) {
    shadowFloor.visible = false;
    steelPlate.visible = false;
    flyTo([2.4, -2.3, 3.0], [0, 0.2, 0.3]);
    showNotice('Underside · Flux-shunted N52 wheels & worm-gear 2WD');
  } else {
    shadowFloor.visible = !isBlueprint && !isWallMode;
    steelPlate.visible = isScanning || isWallMode;
    flyTo([4.0, 2.35, 4.15], [0, 0.34, 0.12]);
  }
});

document.getElementById('play').addEventListener('click', (e) => {
  isScanning = !isScanning;
  e.currentTarget.setAttribute('aria-pressed', String(isScanning));
  e.currentTarget.querySelector('span').textContent = isScanning ? 'Pause inspection' : 'Play inspection';
  steelPlate.visible = (isScanning || isWallMode) && !isUnderside;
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
    edgeMat.opacity = 0.30;
    shadowFloor.visible = !isUnderside && !isWallMode;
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
  isWallMode = false;
  document.getElementById('turn').setAttribute('aria-pressed', 'false');
  document.getElementById('explode').setAttribute('aria-pressed', 'false');
  document.getElementById('wall-mode').setAttribute('aria-pressed', 'false');
  shadowFloor.visible = !isBlueprint;
  steelPlate.visible = isScanning;
  flyTo([4.0, 2.35, 4.15], [0, 0.34, 0.12]);
}
document.getElementById('home').addEventListener('click', resetView);
document.getElementById('brand-reset').addEventListener('click', (e) => { e.preventDefault(); resetView(); });

document.getElementById('share').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(window.location.href);
    showNotice('COTS v2 prototype link copied');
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

  // Smooth tilt into 90° vertical wall-climbing posture
  const targetTilt = isWallMode ? -Math.PI / 2 : 0;
  simWorld.rotation.x = THREE.MathUtils.lerp(simWorld.rotation.x, targetTilt, dt * 4.5);

  Object.values(groups).forEach((g) => {
    const off = isExploded ? g.userData.explode : [0, 0, 0];
    g.position.lerp(new THREE.Vector3(...off), dt * 6);
  });

  // Animate front payload slide-in on hot-swap
  swapAnim = Math.max(0, swapAnim - dt * 2.8);
  const baseZ = isExploded ? 1.18 : 0;
  const baseY = isExploded ? 0.14 : 0;
  gPayloadMount.position.lerp(new THREE.Vector3(0, baseY, baseZ + Math.sin(swapAnim * Math.PI * 0.5) * 0.85), dt * 10);

  if (isScanning) {
    scanProgress = (scanProgress + dt * 0.14) % 1;
    drawWeatheredHull(scanProgress);
    hullTex.needsUpdate = true;
    wheelMeshes.forEach((w) => { w.rotation.x += dt * 2.2; });
    robot.position.z = Math.sin(t * 0.8) * 0.55;
    rockerGroup.rotation.z = Math.sin(t * 1.9) * 0.08;
  } else {
    robot.position.z = THREE.MathUtils.lerp(robot.position.z, 0, dt * 4);
    rockerGroup.rotation.z = THREE.MathUtils.lerp(rockerGroup.rotation.z, 0, dt * 4);
  }

  controls.update();
  renderer.render(scene, camera);
}
animate();
