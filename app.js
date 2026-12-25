import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

// --- Subsystem Data (Gecko Robotics TOKA 4) ---
const PARTS = [
  {
    id: 'chassis',
    num: 1,
    title: 'Articulated Main Chassis',
    tag: 'Structure',
    desc: 'Ultra-low-profile anodized aluminum and carbon-fiber frame engineered to conform over curved tank shells, boiler tubes, and weld seams without losing magnetic grip.',
    spec: '32" × 20" × 6" (813×508×152 mm) · 56 lbs (25 kg) · IP65',
    anchor: [0, 0.50, 0.05],
    cam: [3.6, 2.5, 3.9],
    target: [0, 0.34, 0],
    explode: [0, 0.78, 0]
  },
  {
    id: 'wheels',
    num: 2,
    title: 'Permanent Magnetic Wheels (4×)',
    tag: 'Mobility',
    desc: 'High-strength neodymium magnetic wheel assemblies with grooved elastomer treads. Delivers fail-safe vertical and inverted adhesion even during total power loss.',
    spec: 'Climb speed: up to 60 ft/min (9 m/min) · Pull force: >400 N/wheel',
    anchor: [1.18, 0.36, 0.88],
    cam: [3.3, 1.35, 3.1],
    target: [0.6, 0.28, 0.45],
    explode: [0, -0.08, 0]
  },
  {
    id: 'aut-bar',
    num: 3,
    title: '32-Channel AUT Sensor Bar',
    tag: 'NDT Core',
    desc: 'Spring-loaded compliant gimbal housing a dual-row 32-transducer ultrasonic array for Rapid Ultrasonic Gridding (RUG). Captures full A-scan, B-scan, and C-scan waveforms.',
    spec: '125+ lbs payload capacity · 300 readings/sec · 0.1 mm resolution',
    anchor: [0, 0.16, 1.48],
    cam: [2.1, 1.15, 3.45],
    target: [0, 0.18, 1.25],
    explode: [0, -0.34, 0.95]
  },
  {
    id: 'couplant',
    num: 4,
    title: 'Water Couplant Manifold',
    tag: 'Acoustics',
    desc: 'Micro-dosing water distribution rail with braided feeder lines mounted above the UT array. Maintains a continuous acoustic film over rough oxidized steel.',
    spec: 'Closed-loop flow control · Eliminates air-gap echo loss',
    anchor: [-0.62, 0.34, 1.28],
    cam: [-2.4, 1.38, 3.2],
    target: [-0.2, 0.25, 1.15],
    explode: [0, 0.48, 0.78]
  },
  {
    id: 'cameras',
    num: 5,
    title: 'Front & Rear 1080p Cameras',
    tag: 'Vision',
    desc: 'Bidirectional 1080p optical driving and inspection cameras with high-CRI LED bars and a weld-seam laser so operators drive forward or reverse without turning around.',
    spec: 'Front & rear 1080p driving cameras · High-CRI LEDs · Seam laser',
    anchor: [0, 0.65, 0.95],
    cam: [1.85, 1.55, 3.15],
    target: [0, 0.56, 0.75],
    explode: [0, 1.18, 0.48]
  },
  {
    id: 'daq',
    num: 6,
    title: 'Onboard DAQ & Cantilever Node',
    tag: 'Compute',
    desc: 'High-speed pulser-receiver and edge digitizer with finned heat-sink that synchronizes ultrasonic echoes with odometry and streams into Gecko Cantilever 3D twins.',
    spec: 'Real-time C-scan streaming · API 653 / ASME compliant output',
    anchor: [0, 0.68, -0.2],
    cam: [2.85, 2.65, -2.55],
    target: [0, 0.56, -0.2],
    explode: [0, 1.4, -0.15]
  },
  {
    id: 'encoders',
    num: 7,
    title: 'Encoders & 9-Axis IMU Pod',
    tag: 'Navigation',
    desc: 'Quadrature wheel encoders fused with a 9-axis IMU to stamp every ultrasonic thickness reading with sub-millimeter (X, Y) wall coordinates.',
    spec: 'Dead-reckoning + visual odometry · Zero-drift grid stitching',
    anchor: [-1.14, 0.38, -0.84],
    cam: [-3.35, 1.45, -2.75],
    target: [-0.7, 0.32, -0.6],
    explode: [-0.65, 0.16, -0.35]
  },
  {
    id: 'tether',
    num: 8,
    title: 'Umbilical Tether & Strain Relief',
    tag: 'Power/Data',
    desc: 'Kevlar-braided umbilical with Mil-Spec connector delivering continuous DC power, fiber-optic telemetry, and couplant water from the ground station.',
    spec: 'Length: up to 100 m · Fall-arrest rated strain-relief boot',
    anchor: [0, 0.43, -1.55],
    cam: [2.4, 1.65, -3.75],
    target: [0, 0.38, -1.2],
    explode: [0, 0.25, -0.95]
  }
];

const TOUR = [
  {
    title: '1. Magnetic Adhesion on Vertical Steel',
    body: 'Four permanent neodymium magnetic wheels lock TOKA 4 onto vertical boiler walls, storage tanks, or ship hulls—climbing at up to 9 m/min with zero scaffolding required.',
    cam: [3.8, 2.25, 3.7],
    target: [0, 0.32, 0.1],
    part: 'wheels',
    scan: false,
    explode: false
  },
  {
    title: '2. Water Couplant Bridges the Air Gap',
    body: 'High-frequency sound waves cannot travel through air. The couplant manifold lays down a micro-film of water right ahead of the 32-channel ultrasonic bar.',
    cam: [-2.35, 1.25, 3.25],
    target: [0, 0.22, 1.2],
    part: 'couplant',
    scan: true,
    explode: false
  },
  {
    title: '3. Rapid Ultrasonic Gridding (RUG)',
    body: '32 piezo transducers fire MHz sound pulses into the steel wall at 300 readings/sec. The back-wall echo reveals exact remaining steel thickness and hidden internal pitting.',
    cam: [2.35, 1.15, 3.4],
    target: [0, 0.16, 1.18],
    part: 'aut-bar',
    scan: true,
    explode: false
  },
  {
    title: '4. Modular Field Serviceability',
    body: 'Every subsystem—from the spring-loaded AUT bar to the finned DAQ enclosure—is modular so field crews can swap payloads for flat tanks, curved pipes, or hot boilers.',
    cam: [4.45, 2.95, 4.45],
    target: [0, 0.55, 0],
    part: null,
    scan: false,
    explode: true
  },
  {
    title: '5. Live 3D Digital Twin in Cantilever',
    body: 'Wheel encoders and the IMU tag every echo with exact coordinates, streaming millions of thickness points up the fiber tether into Gecko Cantilever to prioritize repairs.',
    cam: [3.2, 2.55, -3.4],
    target: [0, 0.4, -0.3],
    part: 'daq',
    scan: true,
    explode: false
  }
];

// --- Three.js Scene & Studio Environment ---
const canvas = document.getElementById('view');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;

const scene = new THREE.Scene();

// Studio PBR reflections via RoomEnvironment
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.55;

const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 60);
camera.position.set(4.15, 2.65, 4.35);

const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;
controls.dampingFactor = 0.07;
controls.minDistance = 2.0;
controls.maxDistance = 11.5;
controls.target.set(0, 0.35, 0);

// Studio Lighting
const hemi = new THREE.HemisphereLight(0xffffff, 0xdbe4ee, 0.95);
scene.add(hemi);

const keyLight = new THREE.DirectionalLight(0xffffff, 1.65);
keyLight.position.set(5, 8.5, 6);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(2048, 2048);
keyLight.shadow.camera.near = 1;
keyLight.shadow.camera.far = 22;
keyLight.shadow.camera.left = -4;
keyLight.shadow.camera.right = 4;
keyLight.shadow.camera.top = 4;
keyLight.shadow.camera.bottom = -4;
keyLight.shadow.bias = -0.0003;
scene.add(keyLight);

const rimLight = new THREE.DirectionalLight(0xbae6fd, 0.75);
rimLight.position.set(-5, 3.5, -5);
scene.add(rimLight);

// Procedural Carbon-Fiber & Silkscreen Top-Plate Textures
function makeCarbonTex() {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 128;
  const x = c.getContext('2d');
  x.fillStyle = '#1e242c'; x.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 8) {
    for (let i = 0; i < 128; i += 8) {
      x.fillStyle = ((i + y) / 8) % 2 === 0 ? '#27303b' : '#181e26';
      x.fillRect(i, y, 7, 7);
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(6, 6);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makeDaqLabelTex() {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 512;
  const x = c.getContext('2d');
  x.fillStyle = '#2d3748'; x.fillRect(0, 0, 512, 512);
  // Subtle brushed metal lines
  x.strokeStyle = 'rgba(255,255,255,0.04)';
  for (let i = 0; i < 512; i += 4) { x.beginPath(); x.moveTo(0, i); x.lineTo(512, i); x.stroke(); }
  // Orange industrial stripe
  x.fillStyle = '#f97316'; x.fillRect(28, 34, 456, 18);
  // Silkscreened badge
  x.fillStyle = '#f8fafc'; x.font = 'bold 46px sans-serif'; x.fillText('GECKO', 32, 114);
  x.fillStyle = '#f97316'; x.font = 'bold 46px sans-serif'; x.fillText('TOKA 4', 216, 114);
  x.fillStyle = '#94a3b8'; x.font = '600 20px monospace'; x.fillText('32-CH AUT · RUG CRAWLER · IP65', 32, 152);
  // Caution hatch bottom
  x.fillStyle = '#f97316';
  for (let i = 0; i < 14; i++) x.fillRect(32 + i * 32, 456, 16, 16);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// Materials
const carbonTex = makeCarbonTex();
const matCarbon = new THREE.MeshStandardMaterial({ map: carbonTex, roughness: 0.36, metalness: 0.35 });
const matFender = new THREE.MeshStandardMaterial({ map: carbonTex, roughness: 0.36, metalness: 0.35, side: THREE.DoubleSide });
const matDarkMetal = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.30, metalness: 0.80 });
const matDaqTop = new THREE.MeshStandardMaterial({ map: makeDaqLabelTex(), roughness: 0.34, metalness: 0.65 });
const matAluminum = new THREE.MeshStandardMaterial({ color: 0xb8c5d4, roughness: 0.22, metalness: 0.90 });
const matGeckoOrange = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.30, metalness: 0.22 });
const matRubber = new THREE.MeshStandardMaterial({ color: 0x161c24, roughness: 0.84, metalness: 0.06 });
const matCyanGlow = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.65, roughness: 0.18 });
const matLens = new THREE.MeshStandardMaterial({ color: 0x070d16, roughness: 0.04, metalness: 0.96 });
const matBrass = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.26, metalness: 0.88 });
const matHose = new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.38, metalness: 0.12 });
const matHarness = new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.45, metalness: 0.1 });

// --- Steel Wall Plate with Procedural C-Scan Heatmap ---
const heatmapCanvas = document.createElement('canvas');
heatmapCanvas.width = 512;
heatmapCanvas.height = 512;
const hctx = heatmapCanvas.getContext('2d');

function drawSteelBase(scanProgress = 0) {
  hctx.fillStyle = '#4b596b';
  hctx.fillRect(0, 0, 512, 512);

  hctx.strokeStyle = 'rgba(255,255,255,0.06)';
  hctx.lineWidth = 1;
  for (let y = 0; y < 512; y += 8) {
    hctx.beginPath();
    hctx.moveTo(0, y);
    hctx.lineTo(512, y);
    hctx.stroke();
  }
  // Vertical weld seam
  hctx.fillStyle = 'rgba(30,41,59,0.5)';
  hctx.fillRect(250, 0, 12, 512);

  if (scanProgress > 0.01) {
    const swathH = Math.min(512, scanProgress * 512);
    const grad = hctx.createLinearGradient(150, 0, 362, 0);
    grad.addColorStop(0, 'rgba(14, 165, 233, 0.58)');
    grad.addColorStop(0.5, 'rgba(34, 197, 94, 0.58)');
    grad.addColorStop(1, 'rgba(14, 165, 233, 0.58)');
    hctx.fillStyle = grad;
    hctx.fillRect(156, 512 - swathH, 200, swathH);

    const pits = [
      { x: 218, y: 365, r: 28, c: 'rgba(239, 68, 68, 0.88)' },
      { x: 294, y: 245, r: 35, c: 'rgba(249, 115, 22, 0.88)' },
      { x: 246, y: 145, r: 24, c: 'rgba(239, 68, 68, 0.84)' }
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
const wallMesh = new THREE.Mesh(
  new THREE.BoxGeometry(5.6, 0.22, 5.6),
  new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.52, metalness: 0.65 })
);
wallMesh.position.y = -0.11;
wallMesh.receiveShadow = true;
wallGroup.add(wallMesh);

const grid = new THREE.GridHelper(5.6, 14, 0x94a3b8, 0xcbd5e1);
grid.position.y = 0.004;
grid.material.opacity = 0.22;
grid.material.transparent = true;
wallGroup.add(grid);
wallGroup.visible = false;
scene.add(wallGroup);

// Soft studio shadow catcher for crisp CAD default view
const shadowFloor = new THREE.Mesh(
  new THREE.PlaneGeometry(12, 12),
  new THREE.ShadowMaterial({ opacity: 0.14 })
);
shadowFloor.rotation.x = -Math.PI / 2;
shadowFloor.position.y = 0.001;
shadowFloor.receiveShadow = true;
scene.add(shadowFloor);

// --- Build Detailed Gecko Robotics TOKA 4 Crawler ---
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

// 1. Articulated Main Chassis (ultra-low-profile 32" × 20" × 6" envelope)
const gChassis = makePartGroup('chassis');
{
  const lowerDeck = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.10, 2.02), matDarkMetal);
  lowerDeck.position.set(0, 0.34, 0);
  lowerDeck.castShadow = true;
  lowerDeck.receiveShadow = true;
  gChassis.add(lowerDeck);

  const upperDeck = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.10, 1.96), matCarbon);
  upperDeck.position.set(0, 0.41, 0);
  upperDeck.castShadow = true;
  upperDeck.receiveShadow = true;
  gChassis.add(upperDeck);

  // Side Gecko Orange Bumper Rails + Machined Swing-Arms
  for (const sx of [-1, 1]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.12, 2.1), matGeckoOrange);
    rail.position.set(sx * 0.78, 0.41, 0);
    rail.castShadow = true;
    gChassis.add(rail);

    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.1, 1.76), matAluminum);
    arm.position.set(sx * 0.92, 0.34, 0);
    arm.castShadow = true;
    gChassis.add(arm);

    // Axle knuckles
    for (const sz of [-0.84, 0.84]) {
      const knuckle = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.18, 16), matDarkMetal);
      knuckle.rotation.z = Math.PI / 2;
      knuckle.position.set(sx * 0.96, 0.34, sz);
      gChassis.add(knuckle);
    }
  }

  // Front & rear roll-cage grab handles
  const handleGeo = new THREE.TorusGeometry(0.26, 0.028, 10, 24, Math.PI);
  const frontHandle = new THREE.Mesh(handleGeo, matGeckoOrange);
  frontHandle.position.set(0, 0.46, 0.82);
  frontHandle.rotation.x = 0.28;
  gChassis.add(frontHandle);

  const rearHandle = new THREE.Mesh(handleGeo, matGeckoOrange);
  rearHandle.position.set(0, 0.46, -0.82);
  rearHandle.rotation.x = -0.28;
  gChassis.add(rearHandle);

  // Curved wheel fenders / mudguards over all 4 wheels
  const fenderGeo = new THREE.CylinderGeometry(0.41, 0.41, 0.31, 24, 1, true, -Math.PI * 0.36, Math.PI * 0.72);
  const fenderCoords = [
    [-1.14, 0.34, 0.84], [1.14, 0.34, 0.84],
    [-1.14, 0.34, -0.84], [1.14, 0.34, -0.84]
  ];
  for (const [fx, fy, fz] of fenderCoords) {
    const fender = new THREE.Mesh(fenderGeo, matFender);
    fender.rotation.z = Math.PI / 2;
    fender.rotation.x = -Math.PI / 2;
    fender.position.set(fx, fy, fz);
    fender.castShadow = true;
    gChassis.add(fender);
  }

  // Routed orange armored cable harnesses along low-profile chassis deck
  const harnessPaths = [
    [[0.38, 0.54, -0.1], [0.58, 0.49, 0.42], [0.46, 0.47, 0.82]],
    [[-0.38, 0.54, -0.1], [-0.58, 0.49, 0.42], [-0.46, 0.47, 0.82]],
    [[0.44, 0.50, -0.52], [0.64, 0.43, -0.78], [0.86, 0.36, -0.84]]
  ];
  for (const pts of harnessPaths) {
    const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));
    const tube = new THREE.Mesh(new THREE.TubeGeometry(c, 16, 0.02, 8, false), matHarness);
    gChassis.add(tube);
  }
}

// 2. Permanent Magnetic Wheels (4x with treads + 6-bolt hub pattern)
const gWheels = makePartGroup('wheels');
const wheelMeshes = [];
{
  const wheelCoords = [
    [-1.14, 0.34, 0.84],
    [ 1.14, 0.34, 0.84],
    [-1.14, 0.34, -0.84],
    [ 1.14, 0.34, -0.84]
  ];
  for (const [wx, wy, wz] of wheelCoords) {
    const wGroup = new THREE.Group();
    wGroup.position.set(wx, wy, wz);

    // Wide elastomer tire
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.27, 32), matRubber);
    tire.rotation.z = Math.PI / 2;
    tire.castShadow = true;
    wGroup.add(tire);

    // Tread ribs around circumference
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const rib = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.025, 0.045), matDarkMetal);
      rib.position.set(0, Math.cos(a) * 0.34, Math.sin(a) * 0.34);
      rib.rotation.x = -a;
      wGroup.add(rib);
    }

    // Neodymium magnet core + anodized rim
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.29, 24), matAluminum);
    rim.rotation.z = Math.PI / 2;
    wGroup.add(rim);

    // Orange hubcap
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.31, 16), matGeckoOrange);
    cap.rotation.z = Math.PI / 2;
    wGroup.add(cap);

    // 6 hub bolts on outer face
    const sideSign = Math.sign(wx);
    for (let b = 0; b < 6; b++) {
      const ba = (b / 6) * Math.PI * 2;
      const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.03, 8), matDarkMetal);
      bolt.rotation.z = Math.PI / 2;
      bolt.position.set(sideSign * 0.15, Math.cos(ba) * 0.17, Math.sin(ba) * 0.17);
      wGroup.add(bolt);
    }

    // Subtle cyan magnetic flux halo at steel contact
    const flux = new THREE.Mesh(new THREE.RingGeometry(0.15, 0.23, 24), new THREE.MeshBasicMaterial({
      color: 0x38bdf8, transparent: true, opacity: 0.34, side: THREE.DoubleSide
    }));
    flux.rotation.x = -Math.PI / 2;
    flux.position.y = -0.33;
    wGroup.add(flux);

    wheelMeshes.push(wGroup);
    gWheels.add(wGroup);
  }
}

// 3. 32-Channel AUT Sensor Bar (Dual-row transducers + spring shocks)
const gAut = makePartGroup('aut-bar');
{
  for (const sx of [-0.54, 0.54]) {
    const boom = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.58), matAluminum);
    boom.position.set(sx, 0.30, 1.2);
    boom.rotation.x = 0.22;
    boom.castShadow = true;
    gAut.add(boom);

    // Spring-loaded compliance cylinder + helical coil spring
    const shock = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.25, 12), matAluminum);
    shock.position.set(sx, 0.24, 1.44);
    gAut.add(shock);

    const coilPts = [];
    for (let k = 0; k <= 36; k++) {
      const a = (k / 36) * Math.PI * 10;
      coilPts.push(new THREE.Vector3(sx + Math.cos(a) * 0.048, 0.14 + (k / 36) * 0.19, 1.44 + Math.sin(a) * 0.048));
    }
    const coil = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(coilPts), 40, 0.009, 6, false), matGeckoOrange);
    gAut.add(coil);
  }

  const bar = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.14, 0.28), matDarkMetal);
  bar.position.set(0, 0.13, 1.44);
  bar.castShadow = true;
  gAut.add(bar);

  for (const sx of [-0.89, 0.89]) {
    const endCap = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.16, 0.30), matGeckoOrange);
    endCap.position.set(sx, 0.13, 1.44);
    gAut.add(endCap);
  }

  // Dual-row 32 piezo ultrasonic transducer elements
  const podGeo = new THREE.CylinderGeometry(0.028, 0.028, 0.06, 10);
  for (let row = 0; row < 2; row++) {
    const rz = row === 0 ? 1.38 : 1.50;
    for (let i = 0; i < 16; i++) {
      const px = -0.75 + i * 0.1;
      const pod = new THREE.Mesh(podGeo, matBrass);
      pod.position.set(px, 0.04, rz);
      gAut.add(pod);
    }
  }
}

// 4. Water Couplant Manifold + Braided Feeder Tubes
const gCouplant = makePartGroup('couplant');
{
  const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 1.6, 16), matCyanGlow);
  rail.rotation.z = Math.PI / 2;
  rail.position.set(0, 0.27, 1.30);
  gCouplant.add(rail);

  for (let i = 0; i < 8; i++) {
    const nx = -0.63 + i * 0.18;
    const noz = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.01, 0.11, 8), matAluminum);
    noz.position.set(nx, 0.19, 1.30);
    gCouplant.add(noz);
  }

  // Feeder hose looping from chassis to manifold
  const hoseCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.48, 0.52, 0.72),
    new THREE.Vector3(-0.62, 0.48, 1.05),
    new THREE.Vector3(-0.56, 0.29, 1.30)
  ]);
  const hose = new THREE.Mesh(new THREE.TubeGeometry(hoseCurve, 18, 0.022, 8, false), matHose);
  gCouplant.add(hose);
}

// 5. Dual 1080p Optical Cameras, LEDs & Laser Line
// 5. Dual Front & Rear 1080p Optical Cameras, LEDs & Laser Line (Bidirectional Drive)
const gCameras = makePartGroup('cameras');
{
  const brow = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.14, 0.22), matCarbon);
  brow.position.set(0, 0.57, 0.88);
  brow.castShadow = true;
  gCameras.add(brow);

  for (const sx of [-0.26, 0.26]) {
    const bezel = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.062, 0.07, 20), matAluminum);
    bezel.rotation.x = Math.PI / 2;
    bezel.position.set(sx, 0.57, 0.99);
    gCameras.add(bezel);

    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.08, 20), matLens);
    lens.rotation.x = Math.PI / 2;
    lens.position.set(sx, 0.57, 1.0);
    gCameras.add(lens);

    const led = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.045, 0.04), new THREE.MeshStandardMaterial({
      color: 0xffffff, emissive: 0xe0f2fe, emissiveIntensity: 1.3
    }));
    led.position.set(sx * 1.48, 0.57, 0.99);
    gCameras.add(led);
  }

  // Rear 1080p driving camera + dual LED pod facing -Z
  const rearPod = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.12, 0.18), matCarbon);
  rearPod.position.set(0, 0.56, -0.96);
  rearPod.castShadow = true;
  gCameras.add(rearPod);

  const rearBezel = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.06, 20), matAluminum);
  rearBezel.rotation.x = Math.PI / 2;
  rearBezel.position.set(0, 0.56, -1.06);
  gCameras.add(rearBezel);

  const rearLens = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.07, 20), matLens);
  rearLens.rotation.x = Math.PI / 2;
  rearLens.position.set(0, 0.56, -1.07);
  gCameras.add(rearLens);

  for (const sx of [-0.21, 0.21]) {
    const rLed = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.04, 0.04), new THREE.MeshStandardMaterial({
      color: 0xffffff, emissive: 0xe0f2fe, emissiveIntensity: 1.25
    }));
    rLed.position.set(sx, 0.56, -1.05);
    gCameras.add(rLed);
  }
}

// 6. Onboard DAQ & Cantilever Node (low-CG profile)
const gDaq = makePartGroup('daq');
{
  const daqMats = [matDarkMetal, matDarkMetal, matDaqTop, matDarkMetal, matDarkMetal, matDarkMetal];
  const box = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.16, 1.16), daqMats);
  box.position.set(0, 0.56, -0.18);
  box.castShadow = true;
  gDaq.add(box);

  // Corner hex bolts on DAQ enclosure
  for (const bx of [-0.46, 0.46]) {
    for (const bz of [-0.68, 0.32]) {
      const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.03, 6), matAluminum);
      bolt.position.set(bx, 0.65, bz);
      gDaq.add(bolt);
    }
  }

  // Side heat-sink cooling fins
  for (let i = -3; i <= 3; i++) {
    for (const sx of [-0.56, 0.56]) {
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.11, 0.035), matAluminum);
      fin.position.set(sx, 0.56, -0.18 + i * 0.135);
      gDaq.add(fin);
    }
  }

  const statusLed = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.025, 0.06), matCyanGlow);
  statusLed.position.set(0, 0.65, 0.35);
  gDaq.add(statusLed);
}

// 7. Encoders & 9-Axis IMU Localization
const gEncoders = makePartGroup('encoders');
{
  for (const sx of [-0.94, 0.94]) {
    const enc = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.15, 16), matBrass);
    enc.rotation.z = Math.PI / 2;
    enc.position.set(sx, 0.34, -0.84);
    gEncoders.add(enc);
  }
  const imu = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.08, 0.30), matGeckoOrange);
  imu.position.set(0, 0.51, -0.82);
  gEncoders.add(imu);
}

// 8. Umbilical Tether & Strain Relief
const gTether = makePartGroup('tether');
{
  const plug = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.16, 16), matAluminum);
  plug.rotation.x = Math.PI / 2;
  plug.position.set(0, 0.46, -1.06);
  gTether.add(plug);

  const boot = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.11, 0.30, 16), matGeckoOrange);
  boot.rotation.x = Math.PI / 2;
  boot.position.set(0, 0.46, -1.25);
  gTether.add(boot);

  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.46, -1.38),
    new THREE.Vector3(0, 0.38, -1.88),
    new THREE.Vector3(0.30, 0.20, -2.38),
    new THREE.Vector3(0.68, 0.08, -2.88)
  ]);
  const cable = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.046, 10, false), matRubber);
  cable.castShadow = true;
  gTether.add(cable);
}

// --- Crisp Technical CAD Edge Outlines & Blueprint Material Swap ---
const edgeMat = new THREE.LineBasicMaterial({ color: 0x0f172a, transparent: true, opacity: 0.34 });
const matBlueprint = new THREE.MeshBasicMaterial({
  color: 0x0c2d57,
  transparent: true,
  opacity: 0.55,
  depthWrite: false
});
const origMats = new Map();
robot.traverse((obj) => {
  if (obj.isMesh && obj.geometry && obj.geometry.type !== 'RingGeometry') {
    origMats.set(obj, obj.material);
    const edges = new THREE.EdgesGeometry(obj.geometry, 28);
    const line = new THREE.LineSegments(edges, edgeMat);
    obj.add(line);
  }
});

// --- Ultrasonic Sound Pulses + Green Alignment Laser (during Play Inspection) ---
const pulseGroup = new THREE.Group();
const pulses = [];
for (let i = 0; i < 4; i++) {
  const ring = new THREE.Mesh(
    new THREE.PlaneGeometry(1.58, 0.2),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.0, side: THREE.DoubleSide })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.set(0, 0.01, 1.44);
  pulseGroup.add(ring);
  pulses.push(ring);
}
const laserLine = new THREE.Mesh(
  new THREE.PlaneGeometry(1.9, 0.025),
  new THREE.MeshBasicMaterial({ color: 0x22c55e, transparent: true, opacity: 0.0, side: THREE.DoubleSide })
);
laserLine.rotation.x = -Math.PI / 2;
laserLine.position.set(0, 0.008, 1.82);
pulseGroup.add(laserLine);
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

// Direct 3D Mesh Click Raycasting
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
let downPos = { x: 0, y: 0 };
canvas.addEventListener('pointerdown', (e) => { downPos = { x: e.clientX, y: e.clientY }; });
canvas.addEventListener('pointerup', (e) => {
  if (Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y) > 5) return;
  const rect = canvas.getBoundingClientRect();
  pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  const hits = raycaster.intersectObjects(robot.children, true);
  for (const h of hits) {
    let cur = h.object;
    while (cur && !cur.userData.partId) cur = cur.parent;
    if (cur && cur.userData.partId) {
      openPartsTab();
      selectPart(cur.userData.partId, true);
      break;
    }
  }
});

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
    history.replaceState(null, '', `#${id}`);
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
  history.replaceState(null, '', `#tour-${currentTour + 1}`);
}

// Tabs
const partsTab = document.getElementById('parts-tab');
const tourTab = document.getElementById('tour-tab');
const briefTab = document.getElementById('brief-tab');
const partsPane = document.getElementById('parts');
const tourPane = document.getElementById('tour');
const briefPane = document.getElementById('brief');

function setActiveTab(name) {
  partsTab.setAttribute('aria-pressed', String(name === 'parts'));
  tourTab.setAttribute('aria-pressed', String(name === 'tour'));
  briefTab.setAttribute('aria-pressed', String(name === 'brief'));
  partsPane.hidden = name !== 'parts';
  tourPane.hidden = name !== 'tour';
  briefPane.hidden = name !== 'brief';
  if (name !== 'tour') stepPillEl.hidden = true;
}

function openPartsTab() {
  setActiveTab('parts');
}

partsTab.addEventListener('click', openPartsTab);
tourTab.addEventListener('click', () => {
  setActiveTab('tour');
  setTourStep(currentTour);
});
briefTab.addEventListener('click', () => {
  setActiveTab('brief');
  history.replaceState(null, '', '#brief');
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
    shadowFloor.visible = false;
    flyTo([2.4, -2.4, 3.0], [0, 0.2, 0.2]);
    showNotice('Underside view · Magnetic wheels & 32-ch AUT bar');
  } else {
    shadowFloor.visible = true;
    wallGroup.visible = isScanning;
    flyTo([4.15, 2.65, 4.35], [0, 0.35, 0]);
  }
});

const markersBtn = document.getElementById('markers');
markersBtn.addEventListener('click', () => {
  showLabels = !showLabels;
  markersBtn.setAttribute('aria-pressed', String(showLabels));
  pinsEl.style.display = showLabels ? 'block' : 'none';
});

// 3D Blueprint Mode toggle
let isBlueprint = false;
const blueprintBtn = document.getElementById('blueprint');
const bpTitleblock = document.getElementById('bp-titleblock');
function setBlueprint(val) {
  isBlueprint = val;
  document.body.classList.toggle('blueprint', val);
  blueprintBtn.setAttribute('aria-pressed', String(val));
  bpTitleblock.hidden = !val;
  if (val) {
    origMats.forEach((_, mesh) => { mesh.material = matBlueprint; });
    edgeMat.color.setHex(0x7dd3fc);
    edgeMat.opacity = 0.92;
    shadowFloor.visible = false;
    showNotice('3D Blueprint Mode · TOKA4-REV-C');
  } else {
    origMats.forEach((mat, mesh) => { mesh.material = mat; });
    edgeMat.color.setHex(0x0f172a);
    edgeMat.opacity = 0.34;
    shadowFloor.visible = !isUnderside;
  }
}
blueprintBtn.addEventListener('click', () => setBlueprint(!isBlueprint));

// 2D Orthographic Blueprint Sheet Modal
const bpModal = document.getElementById('bp-modal');
document.getElementById('sheet-btn').addEventListener('click', () => { bpModal.hidden = false; });
document.getElementById('bp-close').addEventListener('click', () => { bpModal.hidden = true; });
document.getElementById('bp-print').addEventListener('click', () => { window.print(); });
bpModal.addEventListener('click', (e) => { if (e.target === bpModal) bpModal.hidden = true; });
window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !bpModal.hidden) bpModal.hidden = true; });

document.getElementById('plus').addEventListener('click', () => {
  const dir = camera.position.clone().sub(controls.target).multiplyScalar(0.8);
  camera.position.copy(controls.target).add(dir);
});
document.getElementById('minus').addEventListener('click', () => {
  const dir = camera.position.clone().sub(controls.target).multiplyScalar(1.25);
  camera.position.copy(controls.target).add(dir);
});

function resetView() {
  shadowFloor.visible = !isBlueprint;
  wallGroup.visible = isScanning;
  isUnderside = false;
  turnBtn.setAttribute('aria-pressed', 'false');
  setExplode(false);
  selectPart(null, false);
  flyTo([4.15, 2.65, 4.35], [0, 0.35, 0]);
  history.replaceState(null, '', '#overview');
}
document.getElementById('home').addEventListener('click', resetView);
document.getElementById('brand-reset').addEventListener('click', (e) => {
  e.preventDefault();
  resetView();
});

document.getElementById('share').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(window.location.href);
    showNotice('Shareable link copied to clipboard');
  } catch {
    showNotice('Copy the URL from your address bar');
  }
});

// Deep-link support on load (#aut-bar, #tour-3, or #brief)
if (location.hash) {
  const h = location.hash.slice(1);
  if (h === 'brief') {
    setActiveTab('brief');
  } else if (h.startsWith('tour-')) {
    const idx = parseInt(h.replace('tour-', ''), 10) - 1;
    if (!isNaN(idx)) {
      setActiveTab('tour');
      setTourStep(idx);
    }
  } else if (PARTS.some((p) => p.id === h)) {
    selectPart(h, true);
  }
}

// Live A-Scan Oscilloscope Canvas
const ascanCanvas = document.getElementById('ascan');
const actx = ascanCanvas.getContext('2d');
function drawAScan(t, wallMm) {
  const w = ascanCanvas.width;
  const h = ascanCanvas.height;
  actx.fillStyle = '#0b111a';
  actx.fillRect(0, 0, w, h);

  actx.strokeStyle = 'rgba(56,189,248,0.14)';
  actx.lineWidth = 1;
  actx.beginPath();
  actx.moveTo(0, h * 0.78);
  actx.lineTo(w, h * 0.78);
  actx.stroke();

  const echoX = 48 + (wallMm / 14) * 145;
  actx.strokeStyle = '#38bdf8';
  actx.lineWidth = 1.6;
  actx.beginPath();
  for (let x = 0; x < w; x++) {
    let y = h * 0.78 + (Math.sin(x * 0.6 + t * 14) * 1.2);
    const d0 = Math.abs(x - 16);
    if (d0 < 10) y -= Math.exp(-(d0 * d0) / 14) * 32 * Math.cos(d0 * 1.1);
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

  if (camAnim) {
    camAnim.t = Math.min(1, camAnim.t + dt * 2.2);
    const k = 1 - Math.pow(1 - camAnim.t, 3);
    camera.position.lerpVectors(camAnim.startPos, camAnim.endPos, k);
    controls.target.lerpVectors(camAnim.startTarget, camAnim.endTarget, k);
    if (camAnim.t >= 1) camAnim = null;
  }

  PARTS.forEach((p) => {
    const g = groups[p.id];
    const tx = isExploded ? p.explode[0] : 0;
    const ty = isExploded ? p.explode[1] : 0;
    const tz = isExploded ? p.explode[2] : 0;
    g.position.lerp(new THREE.Vector3(tx, ty, tz), dt * 6);
  });

  if (isScanning) {
    scanProgress = (scanProgress + dt * 0.14) % 1;
    drawSteelBase(scanProgress);
    wallTex.needsUpdate = true;

    wheelMeshes.forEach((w) => { w.rotation.x += dt * 2.6; });
    robot.position.z = -0.35 + Math.sin(scanProgress * Math.PI) * 0.65;

    pulses.forEach((ring, i) => {
      const phase = (t * 2.2 + i * 0.25) % 1;
      ring.position.y = 0.02 - phase * 0.24;
      ring.material.opacity = (1 - phase) * 0.72;
    });
    laserLine.material.opacity = 0.65;

    const wallMm = (12.4 - Math.sin(t * 2.5) * 1.4 - (scanProgress > 0.35 && scanProgress < 0.65 ? 2.6 : 0)).toFixed(1);
    document.getElementById('m-thick').textContent = `${wallMm} mm`;
    drawAScan(t, parseFloat(wallMm));
  } else {
    robot.position.z = THREE.MathUtils.lerp(robot.position.z, 0, dt * 4);
    pulses.forEach((ring) => { ring.material.opacity = 0; });
    laserLine.material.opacity = 0;
  }

  controls.update();
  renderer.render(scene, camera);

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
