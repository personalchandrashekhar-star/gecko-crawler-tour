import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

// --- Subsystem Data (Gecko Robotics TOKA 4) ---
const PARTS = [
  {
    id: 'chassis',
    num: 1,
    title: 'Articulated Main Chassis',
    tag: 'Structure',
    desc: 'Low-profile anodized aluminum and carbon-fiber frame engineered to conform over curved tank shells, boiler tubes, and weld seams without losing magnetic grip.',
    spec: 'Payload bay: IP65 sealed · Operating temp: up to 150°C (intermittent)',
    anchor: [0, 0.58, 0.05],
    cam: [3.6, 2.6, 3.8],
    target: [0, 0.35, 0],
    explode: [0, 0.75, 0]
  },
  {
    id: 'wheels',
    num: 2,
    title: 'Permanent Magnetic Wheels (4×)',
    tag: 'Mobility',
    desc: 'High-strength neodymium magnetic wheel assemblies with high-friction elastomer treads. Delivers fail-safe vertical and inverted adhesion even during power loss.',
    spec: 'Climb speed: up to 9 m/min · Pull force: >400 N per wheel',
    anchor: [1.18, 0.34, 0.95],
    cam: [3.4, 1.35, 3.2],
    target: [0.6, 0.25, 0.5],
    explode: [0, -0.1, 0]
  },
  {
    id: 'aut-bar',
    num: 3,
    title: '32-Channel AUT Sensor Bar',
    tag: 'NDT Core',
    desc: 'Spring-loaded compliant transducer array housing 24–32 ultrasonic probes for Rapid Ultrasonic Gridding (RUG). Captures full A-scan, B-scan, and C-scan waveforms.',
    spec: 'Sampling: up to 300 readings/sec · Resolution: 0.1 mm wall loss',
    anchor: [0, 0.16, 1.48],
    cam: [2.2, 1.15, 3.5],
    target: [0, 0.18, 1.2],
    explode: [0, -0.35, 0.95]
  },
  {
    id: 'couplant',
    num: 4,
    title: 'Water Couplant Manifold',
    tag: 'Acoustics',
    desc: 'Micro-dosing water distribution rail mounted directly above the UT array. Maintains a thin acoustic film between transducers and rough oxidized steel.',
    spec: 'Closed-loop flow control · Minimizes air-gap signal attenuation',
    anchor: [-0.62, 0.32, 1.25],
    cam: [-2.4, 1.4, 3.2],
    target: [-0.2, 0.25, 1.1],
    explode: [0, 0.45, 0.75]
  },
  {
    id: 'cameras',
    num: 5,
    title: 'Dual 1080p Optical Cameras & LEDs',
    tag: 'Vision',
    desc: 'Forward-facing high-definition driving and visual inspection cameras flanked by high-CRI LED arrays for remote obstacle navigation and surface corrosion logging.',
    spec: '1080p low-latency feed · Integrated weld-seam tracking',
    anchor: [0, 0.76, 0.92],
    cam: [1.8, 1.6, 3.2],
    target: [0, 0.65, 0.75],
    explode: [0, 1.15, 0.45]
  },
  {
    id: 'daq',
    num: 6,
    title: 'Onboard DAQ & Cantilever Node',
    tag: 'Compute',
    desc: 'High-speed pulser-receiver and edge digitizer that synchronizes ultrasonic echoes with position data and streams directly into Gecko Cantilever 3D digital twins.',
    spec: 'Real-time C-scan streaming · API 653 / ASME compliance output',
    anchor: [0, 0.82, -0.25],
    cam: [2.8, 2.8, -2.5],
    target: [0, 0.65, -0.2],
    explode: [0, 1.35, -0.15]
  },
  {
    id: 'encoders',
    num: 7,
    title: 'Encoders & IMU Localization',
    tag: 'Navigation',
    desc: 'High-resolution quadrature wheel encoders fused with a 9-axis IMU to stamp every ultrasonic thickness reading with sub-millimeter (X, Y) wall coordinates.',
    spec: 'Dead-reckoning + visual odometry · Zero-drift grid stitching',
    anchor: [-1.18, 0.38, -0.85],
    cam: [-3.4, 1.5, -2.8],
    target: [-0.7, 0.3, -0.6],
    explode: [-0.65, 0.15, -0.35]
  },
  {
    id: 'tether',
    num: 8,
    title: 'Umbilical Tether & Strain Relief',
    tag: 'Power/Data',
    desc: 'Reinforced Kevlar-braided umbilical delivering continuous DC power, fiber-optic telemetry, and couplant water from the ground control station—eliminating battery limits.',
    spec: 'Length: up to 100 m · Fall-arrest rated strain relief boot',
    anchor: [0, 0.44, -1.55],
    cam: [2.4, 1.7, -3.8],
    target: [0, 0.4, -1.2],
    explode: [0, 0.25, -0.95]
  }
];

const TOUR = [
  {
    title: '1. Magnetic Adhesion on Vertical Steel',
    body: 'Four permanent neodymium magnetic wheels lock TOKA 4 onto vertical boiler walls, storage tanks, or ship hulls—climbing at up to 9 m/min with zero scaffolding required.',
    cam: [3.8, 2.2, 3.6],
    target: [0, 0.3, 0.1],
    part: 'wheels',
    scan: false,
    explode: false
  },
  {
    title: '2. Water Couplant Bridges the Air Gap',
    body: 'High-frequency sound waves cannot travel through air. The couplant manifold lays down a micro-film of water right ahead of the 32-channel ultrasonic bar.',
    cam: [-2.4, 1.25, 3.3],
    target: [0, 0.2, 1.2],
    part: 'couplant',
    scan: true,
    explode: false
  },
  {
    title: '3. Rapid Ultrasonic Gridding (RUG)',
    body: 'Up to 32 piezo transducers fire MHz sound pulses into the steel wall at 300 readings/sec. The time-of-flight echo from the back wall reveals exact remaining steel thickness.',
    cam: [2.4, 1.15, 3.4],
    target: [0, 0.15, 1.15],
    part: 'aut-bar',
    scan: true,
    explode: false
  },
  {
    title: '4. Modular Serviceability (Exploded View)',
    body: 'Every subsystem—from the compliant AUT bar to the sealed DAQ enclosure—is modular so field crews can swap sensor payloads for flat tanks, curved pipes, or high-temp boilers.',
    cam: [4.4, 2.9, 4.4],
    target: [0, 0.55, 0],
    part: null,
    scan: false,
    explode: true
  },
  {
    title: '5. Live 3D Digital Twin in Cantilever',
    body: 'Wheel encoders and the IMU tag every echo with exact coordinates, streaming millions of thickness points up the fiber tether into Gecko Cantilever to flag hidden corrosion.',
    cam: [3.2, 2.6, -3.4],
    target: [0, 0.4, -0.3],
    part: 'daq',
    scan: true,
    explode: false
  }
];

// --- Three.js Scene Setup ---
const canvas = document.getElementById('view');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;

const scene = new THREE.Scene();

const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 60);
camera.position.set(4.1, 2.7, 4.3);

const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;
controls.dampingFactor = 0.07;
controls.minDistance = 2.2;
controls.maxDistance = 11;
controls.target.set(0, 0.35, 0);

// Studio Lighting
const hemi = new THREE.HemisphereLight(0xffffff, 0xcbd5e1, 1.15);
scene.add(hemi);

const keyLight = new THREE.DirectionalLight(0xffffff, 1.65);
keyLight.position.set(5, 8, 6);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(1024, 1024);
keyLight.shadow.camera.near = 1;
keyLight.shadow.camera.far = 22;
keyLight.shadow.camera.left = -4;
keyLight.shadow.camera.right = 4;
keyLight.shadow.camera.top = 4;
keyLight.shadow.camera.bottom = -4;
keyLight.shadow.bias = -0.0005;
scene.add(keyLight);

const rimLight = new THREE.DirectionalLight(0xbae6fd, 0.7);
rimLight.position.set(-5, 3, -5);
scene.add(rimLight);

const fillLight = new THREE.DirectionalLight(0xffedd5, 0.45);
fillLight.position.set(-4, -2, 4);
scene.add(fillLight);

// Materials
const matCarbon = new THREE.MeshStandardMaterial({ color: 0x1e242b, roughness: 0.42, metalness: 0.35 });
const matDarkMetal = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.35, metalness: 0.72 });
const matAluminum = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.28, metalness: 0.82 });
const matGeckoOrange = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.34, metalness: 0.18 });
const matRubber = new THREE.MeshStandardMaterial({ color: 0x11161c, roughness: 0.85, metalness: 0.05 });
const matCyanGlow = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.65, roughness: 0.2 });
const matLens = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.08, metalness: 0.9 });
const matBrass = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.3, metalness: 0.8 });

// --- Steel Wall Plate with Procedural C-Scan Heatmap ---
const heatmapCanvas = document.createElement('canvas');
heatmapCanvas.width = 512;
heatmapCanvas.height = 512;
const hctx = heatmapCanvas.getContext('2d');

function drawSteelBase(scanProgress = 0) {
  hctx.fillStyle = '#475569';
  hctx.fillRect(0, 0, 512, 512);

  // Subtle brushed steel grain & weld seam
  hctx.strokeStyle = 'rgba(255,255,255,0.06)';
  hctx.lineWidth = 1;
  for (let y = 0; y < 512; y += 8) {
    hctx.beginPath();
    hctx.moveTo(0, y);
    hctx.lineTo(512, y);
    hctx.stroke();
  }
  // Vertical weld seam
  hctx.fillStyle = 'rgba(30,41,59,0.45)';
  hctx.fillRect(250, 0, 12, 512);

  // Revealed C-scan RUG swath
  if (scanProgress > 0.01) {
    const swathH = Math.min(512, scanProgress * 512);
    const grad = hctx.createLinearGradient(150, 0, 362, 0);
    grad.addColorStop(0, 'rgba(14, 165, 233, 0.55)');
    grad.addColorStop(0.5, 'rgba(34, 197, 94, 0.55)');
    grad.addColorStop(1, 'rgba(14, 165, 233, 0.55)');
    hctx.fillStyle = grad;
    hctx.fillRect(156, 512 - swathH, 200, swathH);

    // Simulated hidden internal corrosion pitting spots
    const pits = [
      { x: 220, y: 360, r: 28, c: 'rgba(239, 68, 68, 0.85)' },
      { x: 295, y: 245, r: 34, c: 'rgba(249, 115, 22, 0.85)' },
      { x: 245, y: 150, r: 22, c: 'rgba(239, 68, 68, 0.8)' }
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
drawSteelBase(0);
const wallTex = new THREE.CanvasTexture(heatmapCanvas);
wallTex.colorSpace = THREE.SRGBColorSpace;

const wallGroup = new THREE.Group();
const wallGeo = new THREE.BoxGeometry(5.6, 0.22, 5.6);
const wallMat = new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.55, metalness: 0.65 });
const wallMesh = new THREE.Mesh(wallGeo, wallMat);
wallMesh.position.y = -0.11;
wallMesh.receiveShadow = true;
wallGroup.add(wallMesh);

// Subtle grid lines on steel plate
const grid = new THREE.GridHelper(5.6, 14, 0x94a3b8, 0xcbd5e1);
grid.position.y = 0.004;
grid.material.opacity = 0.22;
grid.material.transparent = true;
wallGroup.add(grid);
wallGroup.visible = false;
scene.add(wallGroup);

// Soft studio shadow catcher for clean CAD default view
const shadowFloor = new THREE.Mesh(
  new THREE.PlaneGeometry(10, 10),
  new THREE.ShadowMaterial({ opacity: 0.14 })
);
shadowFloor.rotation.x = -Math.PI / 2;
shadowFloor.position.y = 0.001;
shadowFloor.receiveShadow = true;
scene.add(shadowFloor);

// --- Build Gecko Robotics TOKA 4 Crawler ---
const robot = new THREE.Group();
scene.add(robot);

const groups = {};
function makePartGroup(id) {
  const g = new THREE.Group();
  g.userData.partId = id;
  groups[id] = g;
  robot.add(g);
  return g;
}

// 1. Articulated Main Chassis
const gChassis = makePartGroup('chassis');
{
  const mainDeck = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.22, 2.05), matCarbon);
  mainDeck.position.set(0, 0.44, 0);
  mainDeck.castShadow = true;
  mainDeck.receiveShadow = true;
  gChassis.add(mainDeck);

  // Side Gecko Orange Bumper Rails
  for (const sx of [-1, 1]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.16, 2.12), matGeckoOrange);
    rail.position.set(sx * 0.78, 0.44, 0);
    rail.castShadow = true;
    gChassis.add(rail);

    // Suspension swing-arms
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.1, 1.75), matAluminum);
    arm.position.set(sx * 0.92, 0.34, 0);
    arm.castShadow = true;
    gChassis.add(arm);
  }

  // Front & rear roll-cage handles
  const handleGeo = new THREE.TorusGeometry(0.28, 0.032, 10, 24, Math.PI);
  const frontHandle = new THREE.Mesh(handleGeo, matGeckoOrange);
  frontHandle.position.set(0, 0.54, 0.82);
  frontHandle.rotation.x = 0.25;
  gChassis.add(frontHandle);

  const rearHandle = new THREE.Mesh(handleGeo, matGeckoOrange);
  rearHandle.position.set(0, 0.54, -0.82);
  rearHandle.rotation.x = -0.25;
  gChassis.add(rearHandle);
}

// 2. Permanent Magnetic Wheels (4x)
const gWheels = makePartGroup('wheels');
const wheelMeshes = [];
{
  const wheelCoords = [
    [-1.12, 0.33, 0.84],
    [ 1.12, 0.33, 0.84],
    [-1.12, 0.33, -0.84],
    [ 1.12, 0.33, -0.84]
  ];
  for (const [wx, wy, wz] of wheelCoords) {
    const wGroup = new THREE.Group();
    wGroup.position.set(wx, wy, wz);

    // Tire tread
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.33, 0.26, 32), matRubber);
    tire.rotation.z = Math.PI / 2;
    tire.castShadow = true;
    wGroup.add(tire);

    // Neodymium magnet core ring
    const magCore = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.28, 24), matAluminum);
    magCore.rotation.z = Math.PI / 2;
    wGroup.add(magCore);

    // Orange hubcap
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.30, 16), matGeckoOrange);
    cap.rotation.z = Math.PI / 2;
    wGroup.add(cap);

    // Subtle cyan magnetic flux halo near steel contact
    const flux = new THREE.Mesh(new THREE.RingGeometry(0.14, 0.22, 24), new THREE.MeshBasicMaterial({
      color: 0x38bdf8, transparent: true, opacity: 0.32, side: THREE.DoubleSide
    }));
    flux.rotation.x = -Math.PI / 2;
    flux.position.y = -0.32;
    wGroup.add(flux);

    wheelMeshes.push(wGroup);
    gWheels.add(wGroup);
  }
}

// 3. 32-Channel AUT Sensor Bar
const gAut = makePartGroup('aut-bar');
{
  // Compliant front boom arms
  for (const sx of [-0.52, 0.52]) {
    const boom = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.55), matAluminum);
    boom.position.set(sx, 0.30, 1.2);
    boom.rotation.x = 0.22;
    boom.castShadow = true;
    gAut.add(boom);
  }

  // Main wide AUT transducer bar
  const bar = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.14, 0.24), matDarkMetal);
  bar.position.set(0, 0.13, 1.44);
  bar.castShadow = true;
  gAut.add(bar);

  // Orange end-caps
  for (const sx of [-0.88, 0.88]) {
    const endCap = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.16, 0.26), matGeckoOrange);
    endCap.position.set(sx, 0.13, 1.44);
    gAut.add(endCap);
  }

  // 16 visible piezo ultrasonic transducer pods (representing 32-ch dual-row array)
  const podGeo = new THREE.CylinderGeometry(0.032, 0.032, 0.06, 12);
  for (let i = 0; i < 16; i++) {
    const px = -0.75 + i * 0.1;
    const pod = new THREE.Mesh(podGeo, matBrass);
    pod.position.set(px, 0.04, 1.44);
    gAut.add(pod);
  }
}

// 4. Water Couplant Manifold
const gCouplant = makePartGroup('couplant');
{
  const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 1.58, 16), matCyanGlow);
  rail.rotation.z = Math.PI / 2;
  rail.position.set(0, 0.26, 1.32);
  gCouplant.add(rail);

  // Distribution nozzles
  for (let i = 0; i < 8; i++) {
    const nx = -0.63 + i * 0.18;
    const noz = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.01, 0.1, 8), matAluminum);
    noz.position.set(nx, 0.19, 1.32);
    gCouplant.add(noz);
  }
}

// 5. Dual 1080p Optical Cameras & LEDs
const gCameras = makePartGroup('cameras');
{
  const brow = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.16, 0.22), matCarbon);
  brow.position.set(0, 0.68, 0.88);
  brow.castShadow = true;
  gCameras.add(brow);

  for (const sx of [-0.26, 0.26]) {
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.08, 20), matLens);
    lens.rotation.x = Math.PI / 2;
    lens.position.set(sx, 0.68, 1.0);
    gCameras.add(lens);

    const led = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.05, 0.04), new THREE.MeshStandardMaterial({
      color: 0xffffff, emissive: 0xe0f2fe, emissiveIntensity: 1.2
    }));
    led.position.set(sx * 1.42, 0.68, 0.99);
    gCameras.add(led);
  }
}

// 6. Onboard DAQ & Cantilever Node
const gDaq = makePartGroup('daq');
{
  const box = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.26, 1.15), matDarkMetal);
  box.position.set(0, 0.68, -0.18);
  box.castShadow = true;
  gDaq.add(box);

  // Cooling fins
  for (let i = -3; i <= 3; i++) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.035, 0.04), matAluminum);
    fin.position.set(0, 0.82, -0.18 + i * 0.13);
    gDaq.add(fin);
  }

  // Telemetry status LED bar
  const statusLed = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.025, 0.06), matCyanGlow);
  statusLed.position.set(0, 0.82, 0.34);
  gDaq.add(statusLed);
}

// 7. Encoders & IMU Localization
const gEncoders = makePartGroup('encoders');
{
  // Rear wheel encoder housings
  for (const sx of [-0.94, 0.94]) {
    const enc = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.14, 16), matBrass);
    enc.rotation.z = Math.PI / 2;
    enc.position.set(sx, 0.33, -0.84);
    gEncoders.add(enc);
  }
  // Central IMU puck
  const imu = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.09, 0.28), matGeckoOrange);
  imu.position.set(0, 0.59, -0.86);
  gEncoders.add(imu);
}

// 8. Umbilical Tether & Strain Relief
const gTether = makePartGroup('tether');
{
  const boot = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 0.34, 16), matGeckoOrange);
  boot.rotation.x = Math.PI / 2;
  boot.position.set(0, 0.44, -1.2);
  gTether.add(boot);

  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.44, -1.34),
    new THREE.Vector3(0, 0.38, -1.85),
    new THREE.Vector3(0.28, 0.2, -2.35),
    new THREE.Vector3(0.65, 0.08, -2.85)
  ]);
  const cable = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.045, 10, false), matRubber);
  cable.castShadow = true;
  gTether.add(cable);
}

// --- Add Crisp Technical CAD Edge Outlines ---
const edgeMat = new THREE.LineBasicMaterial({ color: 0x0f172a, transparent: true, opacity: 0.38 });
robot.traverse((obj) => {
  if (obj.isMesh && obj.geometry && obj.geometry.type !== 'RingGeometry') {
    const edges = new THREE.EdgesGeometry(obj.geometry, 26);
    const line = new THREE.LineSegments(edges, edgeMat);
    obj.add(line);
  }
});

// --- Ultrasonic Sound Pulse Rings (visible during Play Inspection) ---
const pulseGroup = new THREE.Group();
const pulses = [];
for (let i = 0; i < 4; i++) {
  const ring = new THREE.Mesh(
    new THREE.PlaneGeometry(1.55, 0.18),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.0, side: THREE.DoubleSide })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.set(0, 0.01, 1.44);
  pulseGroup.add(ring);
  pulses.push(ring);
}
robot.add(pulseGroup);

// --- UI State & Interactions ---
let activePartId = null;
let isExploded = false;
let isUnderside = false;
let showLabels = true;
let isScanning = false;
let scanProgress = 0;
let currentTour = 0;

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

function showNotice(msg) {
  const el = document.getElementById('notice');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(showNotice._t);
  showNotice._t = setTimeout(() => el.classList.remove('show'), 2200);
}

// Build Parts List & 3D Pins
const listEl = document.getElementById('list');
const pinsEl = document.getElementById('pins');
const pinEls = new Map();
const cardEls = new Map();

PARTS.forEach((p) => {
  const card = document.createElement('div');
  card.className = 'part-card';
  card.innerHTML = `
    <div class="part-head">
      <span class="part-num">${p.num}</span>
      <span class="part-title">${p.title}</span>
      <span class="part-tag">${p.tag}</span>
    </div>
    <p class="part-desc">${p.desc}</p>
    <div class="part-spec">${p.spec}</div>
  `;
  card.addEventListener('click', () => selectPart(p.id, true));
  listEl.appendChild(card);
  cardEls.set(p.id, card);

  const pin = document.createElement('button');
  pin.className = 'pin';
  pin.textContent = p.num;
  pin.title = p.title;
  pin.addEventListener('click', (e) => {
    e.stopPropagation();
    selectPart(p.id, true);
  });
  pinsEl.appendChild(pin);
  pinEls.set(p.id, pin);
});

function selectPart(id, moveCamera = false) {
  activePartId = id;
  cardEls.forEach((el, k) => el.classList.toggle('active', k === id));
  pinEls.forEach((el, k) => el.classList.toggle('active', k === id));
  if (id) {
    const p = PARTS.find((x) => x.id === id);
    if (p && moveCamera) flyTo(p.cam, p.target);
    cardEls.get(id)?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }
}

// Build Tour (Segmented Progress + Floating Step Pill)
const tourProgressEl = document.getElementById('tour-progress');
const tourActiveEl = document.getElementById('tour-active');
const stepPillEl = document.getElementById('step-pill');
const tourNextBtn = document.getElementById('tour-next');
const tourSegs = [];

TOUR.forEach((step, idx) => {
  const seg = document.createElement('div');
  seg.className = 'tour-seg';
  seg.title = step.title;
  seg.addEventListener('click', () => setTourStep(idx));
  tourProgressEl.appendChild(seg);
  tourSegs.push(seg);
});

function setTourStep(idx) {
  currentTour = Math.max(0, Math.min(TOUR.length - 1, idx));
  const step = TOUR[currentTour];
  tourSegs.forEach((s, i) => {
    s.classList.toggle('done', i < currentTour);
    s.classList.toggle('active', i === currentTour);
  });
  document.getElementById('tour-counter').textContent = `STEP ${currentTour + 1} OF ${TOUR.length}`;
  tourActiveEl.innerHTML = `<h3>${step.title.replace(/^\d+\.\s*/, '')}</h3><p>${step.body}</p>`;
  stepPillEl.textContent = `${step.title.replace(/^\d+\.\s*/, '')} · Step ${currentTour + 1} of ${TOUR.length}`;
  stepPillEl.hidden = false;
  tourNextBtn.textContent = currentTour === TOUR.length - 1 ? 'Explore parts' : 'Next step';

  flyTo(step.cam, step.target);
  selectPart(step.part, false);
  setExplode(step.explode);
  setScanning(step.scan);
}

// Tabs
const partsTab = document.getElementById('parts-tab');
const tourTab = document.getElementById('tour-tab');
const partsPane = document.getElementById('parts');
const tourPane = document.getElementById('tour');

function openPartsTab() {
  partsTab.setAttribute('aria-pressed', 'true');
  tourTab.setAttribute('aria-pressed', 'false');
  partsPane.hidden = false;
  tourPane.hidden = true;
  stepPillEl.hidden = true;
}

partsTab.addEventListener('click', openPartsTab);
tourTab.addEventListener('click', () => {
  partsTab.setAttribute('aria-pressed', 'false');
  tourTab.setAttribute('aria-pressed', 'true');
  partsPane.hidden = true;
  tourPane.hidden = false;
  setTourStep(currentTour);
});

document.getElementById('tour-prev').addEventListener('click', () => setTourStep(currentTour - 1));
tourNextBtn.addEventListener('click', () => {
  if (currentTour === TOUR.length - 1) {
    openPartsTab();
    setExplode(false);
  } else {
    setTourStep(currentTour + 1);
  }
});
document.getElementById('tour-replay').addEventListener('click', () => setTourStep(currentTour));

// Toolbar controls
const playBtn = document.getElementById('play');
const hudScan = document.getElementById('hud-scan');
function setScanning(val) {
  isScanning = val;
  playBtn.setAttribute('aria-pressed', String(val));
  playBtn.querySelector('span').textContent = val ? 'Pause inspection' : 'Play inspection';
  hudScan.hidden = !val;
  wallGroup.visible = val && !isUnderside;
  if (val && scanProgress >= 0.98) scanProgress = 0;
}
playBtn.addEventListener('click', () => setScanning(!isScanning));

const explodeBtn = document.getElementById('explode');
function setExplode(val) {
  isExploded = val;
  explodeBtn.setAttribute('aria-pressed', String(val));
}
explodeBtn.addEventListener('click', () => setExplode(!isExploded));

const turnBtn = document.getElementById('turn');
turnBtn.addEventListener('click', () => {
  isUnderside = !isUnderside;
  turnBtn.setAttribute('aria-pressed', String(isUnderside));
  if (isUnderside) {
    wallGroup.visible = false;
    flyTo([2.4, -2.4, 3.0], [0, 0.2, 0.2]);
    showNotice('Underside view · Magnetic wheels & 32-ch AUT bar');
  } else {
    wallGroup.visible = true;
    flyTo([4.1, 2.7, 4.3], [0, 0.35, 0]);
  }
});

const markersBtn = document.getElementById('markers');
markersBtn.addEventListener('click', () => {
  showLabels = !showLabels;
  markersBtn.setAttribute('aria-pressed', String(showLabels));
  pinsEl.style.display = showLabels ? 'block' : 'none';
});

document.getElementById('plus').addEventListener('click', () => {
  const dir = camera.position.clone().sub(controls.target).multiplyScalar(0.8);
  camera.position.copy(controls.target).add(dir);
});
document.getElementById('minus').addEventListener('click', () => {
  const dir = camera.position.clone().sub(controls.target).multiplyScalar(1.25);
  camera.position.copy(controls.target).add(dir);
});

function resetView() {
  wallGroup.visible = true;
  isUnderside = false;
  turnBtn.setAttribute('aria-pressed', 'false');
  setExplode(false);
  selectPart(null, false);
  flyTo([4.1, 2.7, 4.3], [0, 0.35, 0]);
}
document.getElementById('home').addEventListener('click', resetView);
document.getElementById('brand-reset').addEventListener('click', (e) => {
  e.preventDefault();
  resetView();
});

document.getElementById('share').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(window.location.href);
    showNotice('Explorer link copied to clipboard');
  } catch {
    showNotice('Copy the URL from your address bar');
  }
});

// Live A-Scan Oscilloscope Canvas
const ascanCanvas = document.getElementById('ascan');
const actx = ascanCanvas.getContext('2d');
function drawAScan(t, wallMm) {
  const w = ascanCanvas.width;
  const h = ascanCanvas.height;
  actx.fillStyle = '#0b111a';
  actx.fillRect(0, 0, w, h);

  // Grid
  actx.strokeStyle = 'rgba(56,189,248,0.14)';
  actx.lineWidth = 1;
  actx.beginPath();
  actx.moveTo(0, h * 0.78);
  actx.lineTo(w, h * 0.78);
  actx.stroke();

  // Waveform: initial bang + backwall echo shifted by wallMm
  const echoX = 48 + (wallMm / 14) * 145;
  actx.strokeStyle = '#38bdf8';
  actx.lineWidth = 1.6;
  actx.beginPath();
  for (let x = 0; x < w; x++) {
    let y = h * 0.78 + (Math.sin(x * 0.6 + t * 14) * 1.2);
    // Initial pulse
    const d0 = Math.abs(x - 16);
    if (d0 < 10) y -= Math.exp(-(d0 * d0) / 14) * 32 * Math.cos(d0 * 1.1);
    // Back-wall echo
    const d1 = Math.abs(x - echoX);
    if (d1 < 14) y -= Math.exp(-(d1 * d1) / 22) * 28 * Math.cos(d1 * 0.9);
    if (x === 0) actx.moveTo(x, y);
    else actx.lineTo(x, y);
  }
  actx.stroke();
}

// --- Resize & Animation Loop ---
function resize() {
  const rect = canvas.parentElement.getBoundingClientRect();
  camera.aspect = rect.width / Math.max(rect.height, 1);
  camera.updateProjectionMatrix();
  renderer.setSize(rect.width, rect.height, false);
}
window.addEventListener('resize', resize);
resize();

const clock = new THREE.Clock();
const tmpVec = new THREE.Vector3();

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  const t = clock.elapsedTime;

  // Smooth camera transition
  if (camAnim) {
    camAnim.t = Math.min(1, camAnim.t + dt * 2.2);
    const k = 1 - Math.pow(1 - camAnim.t, 3);
    camera.position.lerpVectors(camAnim.startPos, camAnim.endPos, k);
    controls.target.lerpVectors(camAnim.startTarget, camAnim.endTarget, k);
    if (camAnim.t >= 1) camAnim = null;
  }

  // Smooth Explode animation
  PARTS.forEach((p) => {
    const g = groups[p.id];
    const tx = isExploded ? p.explode[0] : 0;
    const ty = isExploded ? p.explode[1] : 0;
    const tz = isExploded ? p.explode[2] : 0;
    g.position.lerp(new THREE.Vector3(tx, ty, tz), dt * 6);
  });

  // Scanning inspection animation
  if (isScanning) {
    scanProgress = (scanProgress + dt * 0.14) % 1;
    drawSteelBase(scanProgress);
    wallTex.needsUpdate = true;

    // Subtle wheel rotation + crawler motion
    wheelMeshes.forEach((w) => { w.rotation.x += dt * 2.6; });
    robot.position.z = -0.35 + Math.sin(scanProgress * Math.PI) * 0.65;

    // Ultrasonic pulse wave rings penetrating steel wall
    pulses.forEach((ring, i) => {
      const phase = (t * 2.2 + i * 0.25) % 1;
      ring.position.y = 0.02 - phase * 0.24;
      ring.material.opacity = (1 - phase) * 0.72;
    });

    const wallMm = (12.4 - Math.sin(t * 2.5) * 1.4 - (scanProgress > 0.35 && scanProgress < 0.65 ? 2.6 : 0)).toFixed(1);
    document.getElementById('m-thick').textContent = `${wallMm} mm`;
    drawAScan(t, parseFloat(wallMm));
  } else {
    robot.position.z = THREE.MathUtils.lerp(robot.position.z, 0, dt * 4);
    pulses.forEach((ring) => { ring.material.opacity = 0; });
  }

  controls.update();
  renderer.render(scene, camera);

  // Project 3D part pins onto 2D screen
  if (showLabels) {
    const rect = canvas.getBoundingClientRect();
    PARTS.forEach((p) => {
      const g = groups[p.id];
      tmpVec.set(...p.anchor).add(g.position).add(robot.position);
      tmpVec.project(camera);
      const pin = pinEls.get(p.id);
      if (tmpVec.z > 1) {
        pin.style.display = 'none';
      } else {
        pin.style.display = 'flex';
        pin.style.left = `${(tmpVec.x * 0.5 + 0.5) * rect.width}px`;
        pin.style.top = `${(-tmpVec.y * 0.5 + 0.5) * rect.height}px`;
      }
    });
  }
}

animate();
