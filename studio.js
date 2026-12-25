import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const viewport = document.getElementById('viewport');
const loadingEl = document.getElementById('loading');

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setClearColor(0x000000, 1);
renderer.setSize(viewport.clientWidth, viewport.clientHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.24;
renderer.localClippingEnabled = true;
viewport.appendChild(renderer.domElement);

function makeStudioBackdropTex() {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 512;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(256, 236, 24, 256, 256, 360);
  g.addColorStop(0, '#182028');
  g.addColorStop(0.55, '#0c1116');
  g.addColorStop(1, '#040608');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 512);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

const studioBackdropTex = makeStudioBackdropTex();
const blackBg = new THREE.Color(0x000000);
const studioFog = new THREE.Fog(0x06080b, 850, 2100);

const scene = new THREE.Scene();
scene.background = studioBackdropTex;
scene.fog = studioFog;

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

// Custom KeyShot Studio Softbox Environment
function buildStudioEnv(pmremGen) {
  const envScene = new THREE.Scene();
  const domeGeo = new THREE.SphereGeometry(50, 24, 16);
  const domeMat = new THREE.MeshBasicMaterial({ color: 0x070a0e, side: THREE.BackSide });
  envScene.add(new THREE.Mesh(domeGeo, domeMat));

  const panels = [];
  const addPanel = (w, h, hex, intensity, pos, rotX = null) => {
    const geo = new THREE.PlaneGeometry(w, h);
    const col = new THREE.Color(hex).multiplyScalar(intensity);
    const mat = new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(...pos);
    if (rotX !== null) mesh.rotation.x = rotX;
    else mesh.lookAt(0, 0, 0);
    envScene.add(mesh);
    panels.push(geo, mat);
  };

  addPanel(36, 12, 0xffffff, 4.5, [0, 22, 0], Math.PI / 2); // overhead wide softbox strip
  addPanel(18, 18, 0xfff2e0, 3.8, [20, 12, 18]);           // front-right warm key softbox
  addPanel(24, 8,  0x8ecae6, 4.2, [-22, 10, -18]);         // back-left cool steel-blue rim strip
  addPanel(20, 6,  0xdbe7f4, 2.6, [-20, 2, 20]);           // low front-left grazing kick panel

  const rt = pmremGen.fromScene(envScene, 0.04);
  domeGeo.dispose();
  domeMat.dispose();
  panels.forEach((d) => d.dispose());
  return rt.texture;
}

const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = buildStudioEnv(pmrem);
scene.environmentIntensity = 1.45;

// Upgrade asynchronously to real photographic studio HDRI (Poly Haven CC0)
new RGBELoader()
  .setCrossOrigin('anonymous')
  .load(
    'https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/1k/studio_small_09_1k.hdr',
    (hdrTex) => {
      const envMap = pmrem.fromEquirectangular(hdrTex).texture;
      hdrTex.dispose();
      scene.environment = envMap;
      scene.environmentIntensity = 1.45;
    },
    undefined,
    () => {} // keep procedural softbox envMap seamlessly on offline/CDN failure
  );

// Dramatic 3-point industrial studio lighting
scene.add(new THREE.HemisphereLight(0xdce4ee, 0x0b0f14, 0.42));

const keyLight = new THREE.DirectionalLight(0xfff5ea, 2.4);
keyLight.position.set(380, 560, 340);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(4096, 4096);
keyLight.shadow.camera.near = 60;
keyLight.shadow.camera.far = 1500;
keyLight.shadow.camera.left = -280;
keyLight.shadow.camera.right = 280;
keyLight.shadow.camera.top = 280;
keyLight.shadow.camera.bottom = -280;
keyLight.shadow.bias = -0.0004;
keyLight.shadow.radius = 2.5;
scene.add(keyLight);

const rimLight = new THREE.DirectionalLight(0x93c5fd, 1.35);
rimLight.position.set(-420, 240, -380);
scene.add(rimLight);

const kickLight = new THREE.DirectionalLight(0xcfd8e3, 0.65);
kickLight.position.set(-280, -80, 360);
scene.add(kickLight);

const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
const prepTex = (canvas, repeatX = 1, repeatY = 1, isColor = false) => {
  const t = new THREE.CanvasTexture(canvas);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeatX, repeatY);
  t.anisotropy = maxAniso;
  if (isColor) t.colorSpace = THREE.SRGBColorSpace;
  return t;
};

// Box-projected UVs for build123d GLB meshes (which ship without UV attributes)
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

// Procedural anisotropic brushed-metal albedo + bump + roughness maps
function makeBrushedMetalMaps(baseRgb = [194, 202, 210], roughBase = 78, roughSpan = 56) {
  const cMap = document.createElement('canvas'); cMap.width = 512; cMap.height = 512;
  const cBump = document.createElement('canvas'); cBump.width = 512; cBump.height = 512;
  const cRough = document.createElement('canvas'); cRough.width = 512; cRough.height = 512;
  const xM = cMap.getContext('2d'), xB = cBump.getContext('2d'), xR = cRough.getContext('2d');
  for (let y = 0; y < 512; y++) {
    const streak = Math.sin(y * 0.65) * 0.35 + (Math.random() - 0.5) * 1.4;
    const d = Math.round(streak * 14);
    const mr = Math.max(0, Math.min(255, baseRgb[0] + d));
    const mg = Math.max(0, Math.min(255, baseRgb[1] + d));
    const mb = Math.max(0, Math.min(255, baseRgb[2] + d));
    xM.fillStyle = `rgb(${mr},${mg},${mb})`;
    xM.fillRect(0, y, 512, 1);

    const b = Math.max(0, Math.min(255, 128 + d * 2));
    xB.fillStyle = `rgb(${b},${b},${b})`;
    xB.fillRect(0, y, 512, 1);

    const r = Math.max(0, Math.min(255, Math.round(roughBase + (Math.random() * 0.65 + (streak + 1) * 0.18) * roughSpan)));
    xR.fillStyle = `rgb(${r},${r},${r})`;
    xR.fillRect(0, y, 512, 1);
  }
  // Subtle micro-scratches for realistic machined wear
  for (let i = 0; i < 42; i++) {
    const y = Math.random() * 512;
    const x = Math.random() * 512;
    const len = 30 + Math.random() * 140;
    xM.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.09)';
    xM.fillRect(x, y, len, 1);
    xB.fillStyle = 'rgba(40,40,40,0.22)';
    xB.fillRect(x, y, len, 1);
  }
  return {
    map: prepTex(cMap, 2, 2, true),
    bump: prepTex(cBump, 2, 2, false),
    rough: prepTex(cRough, 2, 2, false)
  };
}

// Knurled / siped 80A polyurethane rubber tread
function makeRubberTreadMaps() {
  const cMap = document.createElement('canvas'); cMap.width = 256; cMap.height = 256;
  const cBump = document.createElement('canvas'); cBump.width = 256; cBump.height = 256;
  const xM = cMap.getContext('2d'), xB = cBump.getContext('2d');
  xM.fillStyle = '#14171b'; xM.fillRect(0, 0, 256, 256);
  xB.fillStyle = '#808080'; xB.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 9000; i++) {
    const x = Math.random() * 256, y = Math.random() * 256;
    const v = 16 + Math.floor(Math.random() * 20);
    xM.fillStyle = `rgb(${v},${v + 1},${v + 2})`;
    xM.fillRect(x, y, 2, 2);
    const bv = 90 + Math.floor(Math.random() * 76);
    xB.fillStyle = `rgb(${bv},${bv},${bv})`;
    xB.fillRect(x, y, 2, 2);
  }
  // Fine diagonal traction sipes
  xM.strokeStyle = 'rgba(0,0,0,0.55)'; xM.lineWidth = 3;
  xB.strokeStyle = '#202020'; xB.lineWidth = 4;
  for (let y = -256; y < 512; y += 28) {
    xM.beginPath(); xM.moveTo(0, y); xM.lineTo(256, y + 64); xM.stroke();
    xB.beginPath(); xB.moveTo(0, y); xB.lineTo(256, y + 64); xB.stroke();
  }
  return {
    map: prepTex(cMap, 2, 2, true),
    bump: prepTex(cBump, 2, 2, false)
  };
}

// Industrial PCB solder-mask + copper traces + SMD pads
function makePcbMap() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#0f3a24'; ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = '#1b5e38'; ctx.lineWidth = 2;
  for (let i = 12; i < 256; i += 18) {
    ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(96, i); ctx.lineTo(120, i + 10); ctx.lineTo(256, i + 10); ctx.stroke();
  }
  ctx.fillStyle = '#c2a44c';
  for (let x = 20; x < 240; x += 28) {
    for (let y = 20; y < 240; y += 32) {
      ctx.beginPath(); ctx.arc(x, y, 2.2, 0, Math.PI * 2); ctx.fill();
    }
  }
  return prepTex(c, 2, 2, true);
}

// Matte weathered shipyard steel deck (eliminates bright reflective baby-blue floor glare)
function makeDeckMaps() {
  const cMap = document.createElement('canvas'); cMap.width = 512; cMap.height = 512;
  const cBump = document.createElement('canvas'); cBump.width = 512; cBump.height = 512;
  const xM = cMap.getContext('2d'), xB = cBump.getContext('2d');
  xM.fillStyle = '#0d1115'; xM.fillRect(0, 0, 512, 512);
  xB.fillStyle = '#808080'; xB.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 24000; i++) {
    const x = Math.random() * 512, y = Math.random() * 512;
    const w = 1 + Math.random() * 4;
    const v = 10 + Math.floor(Math.random() * 14);
    xM.fillStyle = `rgb(${v},${v + 3},${v + 6})`;
    xM.fillRect(x, y, w, w);
    const b = 104 + Math.floor(Math.random() * 48);
    xB.fillStyle = `rgb(${b},${b},${b})`;
    xB.fillRect(x, y, w, w);
  }
  // Subtle rolled-steel plate weld seams
  xM.strokeStyle = 'rgba(0,0,0,0.55)'; xM.lineWidth = 2;
  xM.strokeRect(0, 0, 512, 512);
  xM.beginPath(); xM.moveTo(0, 256); xM.lineTo(512, 256); xM.stroke();
  xB.strokeStyle = '#383838'; xB.lineWidth = 3;
  xB.strokeRect(0, 0, 512, 512);
  return {
    map: prepTex(cMap, 16, 16, true),
    bump: prepTex(cBump, 16, 16, false)
  };
}

const aluMaps = makeBrushedMetalMaps([196, 204, 212], 74, 58);
const steelMaps = makeBrushedMetalMaps([66, 76, 86], 94, 62);
const brassMaps = makeBrushedMetalMaps([192, 152, 66], 62, 48);
const rubberMaps = makeRubberTreadMaps();
const pcbTex = makePcbMap();
const deckMaps = makeDeckMaps();
const brushedTex = aluMaps.bump;

// Tactical floor grid (wire mode) + matte weathered shipyard steel deck & contact shadow (solid mode)
const floorGrid = new THREE.GridHelper(680, 34, 0x1b2620, 0x0d1310);
floorGrid.visible = false;
scene.add(floorGrid);

const floorMat = new THREE.MeshStandardMaterial({
  map: deckMaps.map,
  bumpMap: deckMaps.bump,
  bumpScale: 0.35,
  color: 0xffffff,
  roughness: 0.88,
  metalness: 0.16,
  transparent: true,
  depthWrite: true
});
floorMat.customProgramCacheKey = () => 'ndt-floor-fade';
floorMat.onBeforeCompile = (shader) => {
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', '#include <common>\nvarying vec3 vFloorPos;')
    .replace(
      '#include <worldpos_vertex>',
      '#include <worldpos_vertex>\nvFloorPos = (modelMatrix * vec4(transformed, 1.0)).xyz;'
    );
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', '#include <common>\nvarying vec3 vFloorPos;')
    .replace(
      '#include <dithering_fragment>',
      'float _rFade = smoothstep(950.0, 260.0, length(vFloorPos.xz));\ngl_FragColor.a *= _rFade;\n#include <dithering_fragment>'
    );
};
const studioFloor = new THREE.Mesh(new THREE.PlaneGeometry(4200, 4200), floorMat);
studioFloor.rotation.x = -Math.PI / 2;
studioFloor.position.y = -0.5;
studioFloor.receiveShadow = true;
studioFloor.visible = true;
scene.add(studioFloor);

function makeContactShadowTex() {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(128, 128, 16, 128, 128, 124);
  g.addColorStop(0, 'rgba(0, 0, 0, 0.78)');
  g.addColorStop(0.55, 'rgba(0, 0, 0, 0.34)');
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
    opacity: 0.88
  })
);
contactShadow.rotation.x = -Math.PI / 2;
contactShadow.position.y = 0.2;
contactShadow.scale.set(480, 480, 1);
contactShadow.visible = true;
scene.add(contactShadow);

const rigGroup = new THREE.Group();
scene.add(rigGroup);

const hullPlane = new THREE.Mesh(
  new THREE.PlaneGeometry(520, 560),
  new THREE.MeshStandardMaterial({
    color: 0x111a22,
    bumpMap: brushedTex,
    bumpScale: 0.35,
    roughness: 0.76,
    metalness: 0.38,
    side: THREE.DoubleSide
  })
);
hullPlane.rotation.x = -Math.PI / 2;
hullPlane.position.y = -1.5;
hullPlane.receiveShadow = true;
hullPlane.visible = false;
rigGroup.add(hullPlane);

const clipPlane = new THREE.Plane(new THREE.Vector3(-1, 0, 0), 999);

// Crisp black-and-white CAD Blueprint mode (two-tier edge density removes noisy wheel blobs)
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
  color: 0x050709,
  transparent: true,
  opacity: 0.20,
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
  if (n.includes('unibody_plate') || n.includes('stiffener')) return ['6061-T6 Truss Unibody', '5 mm plate + 2× 20×20×3 mm L-angles · 0.149 mm defl · SF 6.13'];
  if (n.includes('wheel') || n.includes('tire') || n.includes('cheek') || n.includes('n52') || n.includes('hub')) return ['Flux-Shunted N52 Wheel (×4)', '76 mm steel cheeks · 2 mm tread · 156.5 N/wheel @ 1.5 mm paint'];
  if (n.includes('worm') || n.includes('motor') || n.includes('kfl') || n.includes('coupler') || n.includes('encoder')) return ['50W NMRV030 Worm Drive', 'Self-locking on power loss · 4.5 N·m rated / 11.5 N·m stall'];
  if (n.includes('rocker')) return ['Front SS Rocker Axle', '±10° hard-stop compliance over 6 mm weld beads · KFL001 pivot'];
  if (n.includes('ip65') || n.includes('elec') || n.includes('rpi') || n.includes('cytron') || n.includes('buck') || n.includes('thermal')) return ['IP65 Compute Bay', 'RPi 5 + Cytron MDD10A + 48V→24V buck · 57.8°C plate heatsink'];
  if (n.includes('ut_') || n.includes('dovetail') || n.includes('gx16') || n.includes('coil') || n.includes('bnc')) return ['Quick-Swap UT Pod (GX16)', '2-bolt dovetail · IP67 6-pin GX16 · 8× ASME Sec V probes'];
  if (n.includes('shackle') || n.includes('tether') || n.includes('boot')) return ['Fall-Arrest & 48V Tether', 'SS316 D-shackle (5× SF) · 30 m 16 AWG loop (4.3% drop)'];
  return ['NDT-01 Assembly Part', 'OpenCASCADE Rev 6 B-Rep solid'];
}

// Custom GLSL world-space micro-grain + grazing-angle Schlick Fresnel specular rim
function patchMetalShader(mat, rimHex, rimStrength) {
  const rimCol = new THREE.Color(rimHex);
  mat.customProgramCacheKey = () => `ndt-metal-${rimHex}-${rimStrength}`;
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uRimColor = { value: rimCol };
    shader.uniforms.uRimStrength = { value: rimStrength };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWPos;\nvarying vec3 vWNrm;')
      .replace(
        '#include <worldpos_vertex>',
        '#include <worldpos_vertex>\nvWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;\nvWNrm = normalize(mat3(modelMatrix) * objectNormal);'
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying vec3 vWPos;\nvarying vec3 vWNrm;\nuniform vec3 uRimColor;\nuniform float uRimStrength;\nfloat _ndtHash3(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }'
      )
      .replace(
        '#include <dithering_fragment>',
        `vec3 _vDir = normalize(cameraPosition - vWPos);
        vec3 _nDir = normalize(vWNrm);
        float _fres = pow(1.0 - max(dot(_nDir, _vDir), 0.0), 3.6);
        float _grain = (_ndtHash3(floor(vWPos * 0.85)) - 0.5) * 0.022;
        gl_FragColor.rgb += uRimColor * _fres * uRimStrength + vec3(_grain);
        #include <dithering_fragment>`
      );
  };
  return mat;
}

// Desaturated industrial/military PBR materials (replaces cartoonish flat colors)
function buildIndustrialMaterial(name) {
  const n = name.toLowerCase();
  const base = { clippingPlanes: [clipPlane], side: THREE.DoubleSide };
  if (n.includes('clear')) {
    return new THREE.MeshPhysicalMaterial({
      ...base, color: 0xcbd5e1, transparent: true, opacity: 0.22,
      roughness: 0.08, metalness: 0.08, clearcoat: 1.0, depthWrite: false
    });
  }
  if (n.includes('tire') || n.includes('gasket') || n.includes('gland') || n.includes('circlip')) {
    return new THREE.MeshStandardMaterial({
      ...base, map: rubberMaps.map, bumpMap: rubberMaps.bump, bumpScale: 0.0022,
      color: 0xffffff, roughness: 0.90, metalness: 0.05
    });
  }
  if (n.includes('plate') || n.includes('cooler') || n.includes('shcs') || n.includes('bolt') || n.includes('nut') || n.includes('washer') || n.includes('shackle') || n.includes('bnc') || n.includes('gx16_connector')) {
    return patchMetalShader(new THREE.MeshPhysicalMaterial({
      ...base, map: aluMaps.map, bumpMap: aluMaps.bump, bumpScale: 0.0012, roughnessMap: aluMaps.rough,
      color: 0xffffff, roughness: 1.0, metalness: 0.90,
      clearcoat: 0.22, clearcoatRoughness: 0.28, envMapIntensity: 1.55
    }), 0xdbeafe, 0.26);
  }
  if (n.includes('cheek') || n.includes('rocker') || n.includes('motor') || n.includes('steel') || n.includes('shaft') || n.includes('coupler') || n.includes('pin')) {
    return patchMetalShader(new THREE.MeshPhysicalMaterial({
      ...base, map: steelMaps.map, bumpMap: steelMaps.bump, bumpScale: 0.0015, roughnessMap: steelMaps.rough,
      color: 0xffffff, roughness: 1.0, metalness: 0.88,
      clearcoat: 0.18, clearcoatRoughness: 0.34, envMapIntensity: 1.55
    }), 0x93c5fd, 0.22);
  }
  if (n.includes('n52') || n.includes('brass') || n.includes('transducer') || n.includes('buck') || n.includes('encoder') || n.includes('key')) {
    return patchMetalShader(new THREE.MeshPhysicalMaterial({
      ...base, map: brassMaps.map, bumpMap: brassMaps.bump, bumpScale: 0.001, roughnessMap: brassMaps.rough,
      color: 0xffffff, roughness: 1.0, metalness: 0.94,
      clearcoat: 0.26, clearcoatRoughness: 0.22, envMapIntensity: 1.55
    }), 0xfde68a, 0.28);
  }
  if (n.includes('orange') || n.includes('hub') || n.includes('spring') || n.includes('collar') || n.includes('boot')) {
    return new THREE.MeshPhysicalMaterial({
      ...base, bumpMap: steelMaps.bump, bumpScale: 0.0008, color: 0xa44114,
      roughness: 0.34, metalness: 0.58,
      clearcoat: 0.38, clearcoatRoughness: 0.24, envMapIntensity: 1.55
    });
  }
  if (n.includes('kfl') || n.includes('dovetail') || n.includes('clamp')) {
    return new THREE.MeshPhysicalMaterial({
      ...base, bumpMap: steelMaps.bump, bumpScale: 0.001, color: 0x13544e,
      roughness: 0.36, metalness: 0.62,
      clearcoat: 0.30, clearcoatRoughness: 0.26, envMapIntensity: 1.55
    });
  }
  if (n.includes('pcb')) {
    return new THREE.MeshStandardMaterial({ ...base, map: pcbTex, color: 0xffffff, roughness: 0.42, metalness: 0.22 });
  }
  if (n.includes('terminal')) {
    return new THREE.MeshStandardMaterial({ ...base, color: 0x1b5c34, roughness: 0.55, metalness: 0.1 });
  }
  return new THREE.MeshStandardMaterial({
    ...base, map: steelMaps.map, bumpMap: steelMaps.bump, bumpScale: 0.0012,
    color: 0x4b5563, roughness: 0.52, metalness: 0.52
  });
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
  line.visible = !isSolid;
  if (!isSolid) line.material = line.userData.baseMat;
}

const loader = new GLTFLoader();
loader.load(
  './assets/cots_v2_cad.glb',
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

    // 3D 48V Umbilical Tether + Fall-Arrest Safety Wire anchored to CAD rear boot & shackle
    const findNamedCenter = (substr, fallback) => {
      const m = allMeshes.find((obj) => (obj.name || obj.parent?.name || '').toLowerCase().includes(substr));
      if (!m) return fallback.clone();
      return new THREE.Box3().setFromObject(m).getCenter(new THREE.Vector3());
    };
    const bootPos = findNamedCenter('tether_boot', new THREE.Vector3(18, 45, 190));
    const shacklePos = findNamedCenter('fall_arrest_shackle', new THREE.Vector3(-24, 45, 190));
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
      color: 0xd95f18, roughness: 0.42, metalness: 0.12, clippingPlanes: [clipPlane]
    });
    const tetherMesh = new THREE.Mesh(
      new THREE.TubeGeometry(umbilicalCurve, 48, 7.0, 14, false),
      umbilicalMat
    );
    registerTetherPart(tetherMesh, 'tether_umbilical_cable', umbilicalMat, false);

    const safetyCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(shacklePos.x, shacklePos.y, shacklePos.z + rearSign * 2),
      new THREE.Vector3(shacklePos.x + 4, shacklePos.y - 4, shacklePos.z + rearSign * 36),
      new THREE.Vector3(bootPos.x - 6, Math.max(16, bootPos.y * 0.40), bootPos.z + rearSign * 80),
      new THREE.Vector3(bootPos.x + 8, 5.2, bootPos.z + rearSign * 115),
      new THREE.Vector3(bootPos.x - 19, 5.2, bootPos.z + rearSign * 215),
      new THREE.Vector3(bootPos.x + 18, 5.2, bootPos.z + rearSign * 340)
    ]);
    const safetyMat = new THREE.MeshStandardMaterial({
      color: 0xd2dbe4, roughness: 0.25, metalness: 0.90, clippingPlanes: [clipPlane]
    });
    const safetyMesh = new THREE.Mesh(
      new THREE.TubeGeometry(safetyCurve, 40, 2.6, 8, false),
      safetyMat
    );
    registerTetherPart(safetyMesh, 'tether_safety_wire', safetyMat, true);

    const tieMat = new THREE.MeshStandardMaterial({
      color: 0x11151a, roughness: 0.72, metalness: 0.1, clippingPlanes: [clipPlane]
    });
    const tieGeo = new THREE.TorusGeometry(9.6, 1.8, 8, 24);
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

// --- Live Physics & Safety-Factor Solver (Champion NDT-01 UNIBODY) ---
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

  const m = 4.85 + payload;
  const W = m * 9.81;
  const totalGap = 2.0 + paintGap;
  const Fw = 156.45 * Math.exp(-0.31 * (paintGap - 1.5));
  const Ftotal = 4 * Fw;
  const sfSlip = (0.5 * Ftotal) / W;
  const sfPeel = (2 * Fw * 0.212) / (W * 0.055);
  const torque = ((W + 25) * 0.04) / 2;
  const amps = (110 + payload * 12) / 48;
  const vDrop = amps * (2 * tetherM * 0.0132);
  const vPct = (vDrop / 48) * 100;

  setBar('bar-pull', 'val-pull', (Ftotal / 900) * 100, `${Math.round(Ftotal)} N`, Ftotal >= 300 ? '' : Ftotal >= 220 ? 'warn' : 'fail');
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
    scene.fog = isSolid ? studioFog : null;
    studioFloor.visible = isSolid && !isWall;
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
  studioFloor.visible = !isWall && activeMode === 'solid';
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

// --- Intuitive Hover Tooltip Raycasting ---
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

// Real-time KeyShot Post-Processing (GTAO contact AO + subtle specular bloom + ACES output)
const initW = viewport.clientWidth || window.innerWidth;
const initH = Math.max(viewport.clientHeight || window.innerHeight, 1);
const composer = new EffectComposer(renderer);
composer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
composer.setSize(initW, initH);
composer.addPass(new RenderPass(scene, camera));

const gtaoPass = new GTAOPass(scene, camera, initW, initH);
gtaoPass.output = GTAOPass.OUTPUT.Default;
gtaoPass.blendIntensity = 0.72;
gtaoPass.updateGtaoMaterial({
  radius: 18,
  distanceExponent: 1.8,
  thickness: 24,
  scale: 1.1,
  samples: 16
});
composer.addPass(gtaoPass);

const bloomPass = new UnrealBloomPass(new THREE.Vector2(initW, initH), 0.16, 0.35, 0.92);
composer.addPass(bloomPass);

// Custom GLSL Cinematic Grade Shader (edge CA + contrast S-curve + vignette + anti-banding film grain)
const CinematicGradeShader = {
  uniforms: {
    tDiffuse: { value: null },
    uTime: { value: 0.0 }
  },
  vertexShader: /* glsl */`
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */`
    uniform sampler2D tDiffuse;
    uniform float uTime;
    varying vec2 vUv;

    float rand(vec2 co) {
      return fract(sin(dot(co.xy, vec2(12.9898, 78.233))) * 43758.5453);
    }

    void main() {
      vec2 centered = vUv - 0.5;
      float dist = length(centered) * 1.4142;

      // Subtle edge-only radial chromatic aberration (zero blur at center)
      float ca = 0.00055 * smoothstep(0.15, 0.95, dist);
      vec2 offset = normalize(centered + vec2(1e-5)) * ca;
      float r = texture2D(tDiffuse, vUv + offset).r;
      float g = texture2D(tDiffuse, vUv).g;
      float b = texture2D(tDiffuse, vUv - offset).b;
      vec3 col = vec3(r, g, b);

      // Gentle filmic contrast S-curve + lifted midtone micro-contrast
      vec3 x = clamp(col, 0.0, 4.0);
      vec3 s = x * x * (3.0 - 2.0 * min(x, vec3(1.0)));
      col = mix(col, s, 0.16);

      // Smooth radial cinematic vignette
      float vig = mix(0.68, 1.0, smoothstep(0.95, 0.28, dist));
      col *= vig;

      // Ultra-fine film grain to kill 8-bit dark gradient banding
      float grain = (rand(vUv * 512.0 + fract(uTime) * 13.7) - 0.5) * 0.008;
      col = max(col + vec3(grain), vec3(0.0));

      gl_FragColor = vec4(col, 1.0);
    }
  `
};
const gradePass = new ShaderPass(CinematicGradeShader);
composer.addPass(gradePass);
composer.addPass(new OutputPass());

window.addEventListener('resize', () => {
  const w = viewport.clientWidth;
  const h = Math.max(viewport.clientHeight, 1);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
  composer.setSize(w, h);
  gtaoPass.setSize(w, h);
  bloomPass.setSize(w, h);
});

const clock = new THREE.Clock();
let shaderTime = 0;
renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), 0.05);
  shaderTime += dt;
  gradePass.uniforms.uTime.value = shaderTime;
  if (camAnim) {
    camAnim.t = Math.min(1, camAnim.t + dt * 2.6);
    const k = 1 - Math.pow(1 - camAnim.t, 3);
    camera.position.lerpVectors(camAnim.start, camAnim.end, k);
    if (camAnim.t >= 1) camAnim = null;
  }
  rigGroup.rotation.x = THREE.MathUtils.lerp(rigGroup.rotation.x, isWall ? -Math.PI / 2 : 0, dt * 5);
  controls.update();
  if (activeMode === 'solid') composer.render();
  else renderer.render(scene, camera);
});
