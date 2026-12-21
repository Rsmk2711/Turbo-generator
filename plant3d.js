// =========================================================================
// PCA-PROCESS BV — HYPER-DETAILED 3D STEAM TURBINE PLANT (STG-101)
// =========================================================================

let scene, camera, renderer, controls;
let rotorGroup, operatorGroup;
let exteriorShells = [], cutawayShells = [], allShells = [];
let explodedParts = [];
let ttvIndicatorBand, gvPistonRod, ecvPistonRod;
let nozzleWindows = [];
let flowGroup, vhpParticles = [], extParticles = [], lpParticles = [], cwParticles = [], steamWisps = [];
let vhpCurve, extCurve, lpCurve, cwCurve;
let opLeftLeg, opRightLeg, opLeftArm, opRightArm, opHead;
let cabScreenTex, cabScreenCanvas, cabScreenCtx, lastCabDraw = 0;
let thermalTargets = [];
let inspectableMeshes = [];
let raycaster = new THREE.Raycaster(), pointerNDC = new THREE.Vector2();
let pointerDownPos = { x: 0, y: 0 };

let state3D = {
  shellMode: 'cutaway', // 'exterior' | 'cutaway'
  hideShell: false,
  thermal: false,
  exploded: false,
  explodeAmt: 0,
  labels: true,
  flow: true,
  operators: true,
  loops: true,
  values: true,
  autoRotate: false,
  audio: false,
  selectedEquip: null,
  cameraMode: 'free', // 'free' | 'follow'
  camLerpTarget: null,
  camLerpPos: null
};

const EQUIP_VIEWS = {
  full:       { pos: [2.8, 9.8, 19.2],  tgt: [0.8, 1.9, 0.3] },
  vhp:        { pos: [-11.5, 6.4, 8.5], tgt: [-8.2, 3.3, 0.0] },
  ttv:        { pos: [-9.2, 5.5, 6.8],  tgt: [-8.5, 3.6, 0.0] },
  hv:         { pos: [-6.8, 5.4, 6.2],  tgt: [-6.9, 3.6, 0.0] },
  gv:         { pos: [-4.8, 5.6, 6.2],  tgt: [-4.2, 3.5, 0.0] },
  ecv:        { pos: [-1.2, 5.6, 6.2],  tgt: [-1.1, 3.6, 0.0] },
  turbine:    { pos: [-2.0, 4.6, 7.6],  tgt: [-1.4, 2.3, 0.0] },
  condenser:  { pos: [1.3, 2.6, 6.8],   tgt: [1.1, 1.0, 0.6] },
  extraction: { pos: [-3.4, 4.0, 8.0],  tgt: [-3.0, 1.4, 2.6] },
  pickups:    { pos: [-5.5, 3.8, 5.0],  tgt: [-5.4, 2.3, 0.0] },
  coupling:   { pos: [4.2, 3.6, 4.8],   tgt: [4.15, 2.2, 0.0] },
  generator:  { pos: [7.6, 4.8, 7.8],   tgt: [7.4, 2.3, 0.0] },
  exciter:    { pos: [13.2, 4.0, 5.2],  tgt: [10.8, 2.3, 0.0] },
  cabinet:    { pos: [12.4, 3.4, 7.6],  tgt: [11.4, 1.4, 3.0] },
  lube:       { pos: [7.2, 3.4, 7.2],   tgt: [7.2, 1.0, 3.2] }
};

const EQUIP_INFO = {
  ttv:        { tag: 'TTV-101', title: 'Trip & Throttle Valve', desc: 'Fast-acting hydraulic emergency stop valve. Trips shut in <150 ms on ESD.' },
  hv:         { tag: 'HV-101', title: 'Steam Isolation Valve', desc: 'Manual VHP gate isolation valve upstream of HP governor chest.' },
  gv:         { tag: 'GV-101', title: 'HP Governor Valve', desc: 'Multi-nozzle electro-hydraulic admission control valve regulating VHP steam.' },
  pickups:    { tag: 'ST-101 A/B/C', title: 'Speed Pickups', desc: '2-out-of-3 magnetic speed probes feeding Woodward 5009 TMR logic.' },
  extraction: { tag: 'FT-102', title: 'IPS Extraction Header', desc: '6.18 barg process steam extraction header with NRV-102 and flow transmitter.' },
  ecv:        { tag: 'ECV-102', title: 'LP Control Valve', desc: 'Controls steam admission to LP condensing stages to regulate extraction.' },
  turbine:    { tag: 'STG-101', title: 'HP & LP Turbine Stages', desc: '7-stage HP + 5-stage condensing LP impulse-reaction rotor assembly at 3000 rpm.' },
  condenser:  { tag: 'E-101', title: 'Surface Condenser', desc: 'Shell-and-tube vacuum condenser at 9.0 kPa abs with PT-103 vacuum gauge.' },
  coupling:   { tag: 'CPL-101', title: 'Shaft Coupling & Guard', desc: 'Forged bolted flexible coupling in yellow lower safety guard trough.' },
  generator:  { tag: 'G-101 · 52-G', title: '11 kV Sync Generator', desc: '35.3 MVA / 30 MW 2-pole synchronous generator with copper stator windings.' },
  lube:       { tag: 'PU-101', title: 'Hydraulic Oil Skid', desc: 'Dual motor-pumps, duplex filters, and parallel copper supply/return lines (3.20 barg).' },
  cabinet:    { tag: 'Woodward 5009', title: 'Woodward 5009 Cabinet', desc: 'MicroNet TMR governor, overspeed protection, and local operator panel.' }
};

const CALLOUTS = [
  { id: 'ttv',        label: 'Trip valve',      pos: new THREE.Vector3(-8.6, 4.9, 0.0) },
  { id: 'hv',         label: 'Hand valve',      pos: new THREE.Vector3(-6.9, 4.7, 0.0) },
  { id: 'gv',         label: 'GV-101',          pos: new THREE.Vector3(-4.2, 5.2, 0.0) },
  { id: 'pickups',    label: 'SC-101',          pos: new THREE.Vector3(-5.4, 3.1, 0.5) },
  { id: 'ecv',        label: 'ECV-102',         pos: new THREE.Vector3(-1.1, 5.4, 0.0) },
  { id: 'turbine',    label: 'LP stages',       pos: new THREE.Vector3(0.8, 3.9, 0.0) },
  { id: 'extraction', label: 'Extraction',      pos: new THREE.Vector3(-3.0, 2.2, 2.65) },
  { id: 'condenser',  label: 'Condenser',       pos: new THREE.Vector3(1.1, 1.0, 2.4) },
  { id: 'coupling',   label: 'Coupling',        pos: new THREE.Vector3(4.15, 2.7, 0.0) },
  { id: 'generator',  label: 'G-101 · 52-G',    pos: new THREE.Vector3(7.4, 4.6, 0.0) },
  { id: 'lube',       label: 'Oil skid',        pos: new THREE.Vector3(7.2, 1.9, 3.5) },
  { id: 'cabinet',    label: 'Woodward 5009 ▸', pos: new THREE.Vector3(10.6, 2.4, 3.3), primary: true }
];
let calloutElems = [];

const OP_WAYPOINTS = [
  { pos: new THREE.Vector3(-9.0, 0, 4.5),  look: new THREE.Vector3(-8.5, 2.8, 0.0), name: 'TTV-101 Trip valve' },
  { pos: new THREE.Vector3(-5.8, 0, 4.5),  look: new THREE.Vector3(-4.2, 2.5, 0.0), name: 'GV-101 HP governor' },
  { pos: new THREE.Vector3(-2.8, 0, 4.5),  look: new THREE.Vector3(-3.0, 1.4, 2.6), name: 'FT-102 Extraction header' },
  { pos: new THREE.Vector3(1.1, 0, 4.5),   look: new THREE.Vector3(1.1, 1.0, 1.4),  name: 'E-101 Surface condenser' },
  { pos: new THREE.Vector3(4.2, 0, 4.5),   look: new THREE.Vector3(4.15, 2.2, 0.0), name: 'Coupling & guard' },
  { pos: new THREE.Vector3(7.4, 0, 4.7),   look: new THREE.Vector3(7.2, 1.2, 3.2),  name: 'Hydraulic oil skid' },
  { pos: new THREE.Vector3(11.2, 0, 4.6),  look: new THREE.Vector3(11.4, 1.5, 3.0), name: 'Woodward 5009 cabinet' },
  { pos: new THREE.Vector3(12.2, 0, -2.5), look: new THREE.Vector3(7.4, 2.2, 0.0),  name: 'Generator rear side' },
  { pos: new THREE.Vector3(-1.5, 0, -3.8), look: new THREE.Vector3(-1.4, 2.2, 0.0), name: 'Turbine rear casing' },
  { pos: new THREE.Vector3(-10.2, 0, -3.6),look: new THREE.Vector3(-8.5, 3.2, 0.0), name: 'VHP mezzanine' }
];
let opState = { idx: 0, t: 0, pauseTimer: 0, walkPhase: 0 };

function createFloorTexture() {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#edf1f5';
  ctx.fillRect(0, 0, 512, 512);
  ctx.strokeStyle = '#d4dce4';
  ctx.lineWidth = 2;
  for (let i = 0; i <= 512; i += 128) {
    ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 512); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(512, i); ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(16, 16);
  return tex;
}

function createGratingTexture() {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#475569';
  ctx.fillRect(0, 0, 128, 128);
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 2;
  for (let i = 0; i <= 128; i += 12) {
    ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 128); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(128, i); ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 3);
  return tex;
}

function createCabinetDoorTexture() {
  cabScreenCanvas = document.createElement('canvas');
  cabScreenCanvas.width = 256; cabScreenCanvas.height = 512;
  cabScreenCtx = cabScreenCanvas.getContext('2d');
  cabScreenTex = new THREE.CanvasTexture(cabScreenCanvas);
  updateCabinetDoorTexture();
  return cabScreenTex;
}

function updateCabinetDoorTexture() {
  if (!cabScreenCtx || !cabScreenTex) return;
  const ctx = cabScreenCtx;
  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(0, 0, 256, 512);
  ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 8; ctx.strokeRect(4, 4, 248, 504);

  // Dark upper header plaque
  ctx.fillStyle = '#1e293b'; ctx.fillRect(26, 28, 204, 34);
  ctx.fillStyle = '#f8fafc'; ctx.font = 'bold 14px monospace'; ctx.fillText('WOODWARD 5009', 46, 50);

  // Glowing HMI display
  ctx.fillStyle = '#0f172a'; ctx.fillRect(26, 72, 204, 138);
  ctx.fillStyle = sim.tripped ? '#7f1d1d' : '#0369a1';
  ctx.fillRect(32, 78, 192, 126);
  ctx.fillStyle = '#ffffff'; ctx.font = 'bold 26px monospace'; ctx.fillText(Math.round(sim.speed) + ' RPM', 44, 118);
  ctx.fillStyle = '#bae6fd'; ctx.font = 'bold 18px monospace'; ctx.fillText(sim.activePower.toFixed(2) + ' MW', 44, 152);
  ctx.fillStyle = sim.tripped ? '#fca5a5' : '#86efac';
  ctx.font = 'bold 12px monospace';
  ctx.fillText(sim.tripped ? 'ESD TRIPPED' : (sim.b52U ? 'GRID PARALLEL' : 'ISLAND MODE'), 44, 184);

  // Live Status LEDs
  const leds = ['#22c55e', sim.b52G ? '#22c55e' : '#475569', sim.alarms.length > 0 ? '#f59e0b' : '#475569', sim.tripped ? '#ef4444' : '#475569'];
  leds.forEach((col, i) => {
    ctx.fillStyle = col; ctx.beginPath(); ctx.arc(54 + i * 48, 240, 10, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#334155'; ctx.lineWidth = 2; ctx.stroke();
  });

  // Selector switches
  ctx.fillStyle = '#1e293b';
  for (let i = 0; i < 3; i++) {
    ctx.beginPath(); ctx.arc(64 + i * 64, 295, 14, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(64 + i * 64, 295); ctx.lineTo(64 + i * 64 + (i === 1 ? 8 : -8), 285); ctx.stroke();
  }

  // Red E-stop mushroom
  ctx.fillStyle = '#facc15'; ctx.fillRect(92, 345, 72, 72);
  ctx.fillStyle = '#dc2626'; ctx.beginPath(); ctx.arc(128, 381, 24, 0, Math.PI * 2); ctx.fill();
  cabScreenTex.needsUpdate = true;
}

function createStudioEnvMap(r) {
  const pmrem = new THREE.PMREMGenerator(r);
  pmrem.compileEquirectangularShader();
  const es = new THREE.Scene();
  es.background = new THREE.Color(0xeef2f7);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(28, 16, 12), new THREE.MeshBasicMaterial({ color: 0xf8fafc, side: THREE.BackSide }));
  es.add(dome);
  const p1 = new THREE.Mesh(new THREE.PlaneGeometry(20, 10), new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide }));
  p1.position.set(10, 16, 10); p1.lookAt(0, 0, 0); es.add(p1);
  const rt = pmrem.fromScene(es, 0.04);
  pmrem.dispose();
  return rt.texture;
}

function tagMesh(obj, equipId) {
  obj.userData.equipId = equipId;
  obj.traverse(ch => {
    if (ch.isMesh) {
      ch.userData.equipId = equipId;
      inspectableMeshes.push(ch);
    }
  });
  return obj;
}

function registerThermal(mesh, tempC) {
  if (!mesh.material || !mesh.material.color) return;
  mesh.material = mesh.material.clone();
  thermalTargets.push({
    mat: mesh.material,
    origColor: mesh.material.color.clone(),
    origEmissive: mesh.material.emissive ? mesh.material.emissive.clone() : new THREE.Color(0x000000),
    tempC
  });
}

function addBoltRing(parent, radius, count, xPos, mat, axis = 'x', yOff = 0, zOff = 0) {
  const boltGeo = new THREE.CylinderGeometry(0.036, 0.036, 0.1, 6);
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2;
    const b = new THREE.Mesh(boltGeo, mat);
    if (axis === 'x') {
      b.rotation.z = Math.PI / 2;
      b.position.set(xPos, yOff + Math.sin(a) * radius, zOff + Math.cos(a) * radius);
    } else {
      b.rotation.x = Math.PI / 2;
      b.position.set(yOff + Math.cos(a) * radius, zOff + Math.sin(a) * radius, xPos);
    }
    parent.add(b);
  }
}

function addHandwheel(parent, x, y, z, radius, mat, axis = 'y') {
  const grp = new THREE.Group();
  const rim = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.032, 8, 20), mat);
  if (axis === 'y') rim.rotation.x = Math.PI / 2;
  else if (axis === 'x') rim.rotation.y = Math.PI / 2;
  grp.add(rim);
  for (let i = 0; i < 4; i++) {
    const spk = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, radius * 2, 6), mat);
    if (axis === 'y') { spk.rotation.z = Math.PI / 2; spk.rotation.y = (i / 4) * Math.PI; }
    else if (axis === 'x') spk.rotation.x = (i / 4) * Math.PI;
    else spk.rotation.z = (i / 4) * Math.PI;
    grp.add(spk);
  }
  grp.position.set(x, y, z);
  parent.add(grp);
  return grp;
}

function addAnalogGauge(parent, x, y, z, rotY = 0) {
  const g = new THREE.Group();
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.28, 8), new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.6 }));
  stem.position.y = -0.14; g.add(stem);
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.06, 16), new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.6, roughness: 0.3 }));
  body.rotation.x = Math.PI / 2; g.add(body);
  const face = new THREE.Mesh(new THREE.CircleGeometry(0.11, 16), new THREE.MeshBasicMaterial({ color: 0xf8fafc }));
  face.position.z = 0.032; g.add(face);
  const needle = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.085, 0.006), new THREE.MeshBasicMaterial({ color: 0x1e293b }));
  needle.position.set(0.02, 0.02, 0.035); needle.rotation.z = -0.7; g.add(needle);
  g.position.set(x, y, z);
  g.rotation.y = rotY;
  parent.add(g);
}

function addPipeFlangeAndBand(parent, pos, radius, axis = 'x', matFlange, matBand) {
  const fl = new THREE.Mesh(new THREE.CylinderGeometry(radius + 0.1, radius + 0.1, 0.09, 18), matFlange);
  if (axis === 'x') fl.rotation.z = Math.PI / 2;
  else if (axis === 'z') fl.rotation.x = Math.PI / 2;
  fl.position.copy(pos);
  parent.add(fl);
  if (matBand) {
    const bd = new THREE.Mesh(new THREE.CylinderGeometry(radius + 0.02, radius + 0.02, 0.12, 18), matBand);
    if (axis === 'x') bd.rotation.z = Math.PI / 2;
    else if (axis === 'z') bd.rotation.x = Math.PI / 2;
    bd.position.copy(pos);
    if (axis === 'x') bd.position.x += 0.35;
    parent.add(bd);
  }
}

function addDigitalMonitor(parent, x, y, z, rotY = 0) {
  const grp = new THREE.Group();
  const housing = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.12, 16), new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.5 }));
  housing.rotation.x = Math.PI / 2; grp.add(housing);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.025, 8, 16), new THREE.MeshBasicMaterial({ color: 0x0284c7 }));
  ring.position.z = 0.062; grp.add(ring);
  const screen = new THREE.Mesh(new THREE.CircleGeometry(0.13, 14), new THREE.MeshBasicMaterial({ color: 0x10b981 }));
  screen.position.z = 0.06; grp.add(screen);
  grp.position.set(x, y, z);
  grp.rotation.y = rotY;
  parent.add(grp);
}

function init3DPlant() {
  const mount = document.getElementById('three-mount');
  scene = new THREE.Scene();
  scene.background = new THREE.Color(0xedf1f5);
  scene.fog = new THREE.Fog(0xedf1f5, 34, 78);

  camera = new THREE.PerspectiveCamera(38, mount.clientWidth / mount.clientHeight, 0.1, 140);
  camera.position.set(...EQUIP_VIEWS.full.pos);

  renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setSize(mount.clientWidth, mount.clientHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  mount.appendChild(renderer.domElement);

  scene.environment = createStudioEnvMap(renderer);

  controls = new THREE.OrbitControls(camera, renderer.domElement);
  controls.target.set(...EQUIP_VIEWS.full.tgt);
  controls.enableDamping = true;
  controls.dampingFactor = 0.07;
  controls.maxPolarAngle = Math.PI / 2 - 0.03;
  controls.minDistance = 3.0;
  controls.maxDistance = 38;

  // Bright Architectural CAD Lighting
  const hemi = new THREE.HemisphereLight(0xffffff, 0xcbd5e1, 0.85);
  scene.add(hemi);

  const dir = new THREE.DirectionalLight(0xfffcf5, 1.05);
  dir.position.set(14, 24, 18);
  dir.castShadow = true;
  dir.shadow.mapSize.width = 2048;
  dir.shadow.mapSize.height = 2048;
  dir.shadow.camera.near = 2;
  dir.shadow.camera.far = 60;
  const d = 18;
  dir.shadow.camera.left = -d; dir.shadow.camera.right = d;
  dir.shadow.camera.top = d; dir.shadow.camera.bottom = -d;
  dir.shadow.bias = -0.0004;
  scene.add(dir);

  const fill = new THREE.DirectionalLight(0xdbeafe, 0.42);
  fill.position.set(-14, 12, -12);
  scene.add(fill);

  // Materials matching the reference video
  const matTealCasing = new THREE.MeshStandardMaterial({ color: 0x1b7a94, metalness: 0.36, roughness: 0.40 });
  const matTealDark   = new THREE.MeshStandardMaterial({ color: 0x155d72, metalness: 0.42, roughness: 0.46 });
  const matPipeWhite  = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.35, roughness: 0.38 });
  const matDarkSteel  = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.55, roughness: 0.48 });
  const matMidSlate   = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.48, roughness: 0.45 });
  const matPlinthGrey = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.35, roughness: 0.65 });
  const matRotorSteel = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.85, roughness: 0.20 });
  const matBladeSteel = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, metalness: 0.88, roughness: 0.16 });
  const matCopper     = new THREE.MeshStandardMaterial({ color: 0xd97736, metalness: 0.82, roughness: 0.24 });
  const matCopperPipe = new THREE.MeshStandardMaterial({ color: 0xd9822b, metalness: 0.72, roughness: 0.28 });
  const matBrass      = new THREE.MeshStandardMaterial({ color: 0xeab308, metalness: 0.70, roughness: 0.28 });
  const matRedAct     = new THREE.MeshStandardMaterial({ color: 0xdc2626, metalness: 0.30, roughness: 0.38 });
  const matGreenVlv   = new THREE.MeshStandardMaterial({ color: 0x1e8a6e, metalness: 0.38, roughness: 0.40 });
  const matYellow     = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.20, roughness: 0.45 });
  const matOrangeBand = new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.45, roughness: 0.35 });
  const matGrating    = new THREE.MeshStandardMaterial({ map: createGratingTexture(), metalness: 0.5, roughness: 0.5 });

  // -------------------------------------------------------------------------
  // 1. TURBINE HALL FLOOR & YELLOW SAFETY WALKWAY PERIMETER
  // -------------------------------------------------------------------------
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(90, 90),
    new THREE.MeshStandardMaterial({ map: createFloorTexture(), roughness: 0.88, metalness: 0.04 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  const bFront = new THREE.Mesh(new THREE.BoxGeometry(25.2, 0.02, 0.16), matYellow);
  bFront.position.set(1.0, 0.01, 4.9); scene.add(bFront);
  const bRear = bFront.clone(); bRear.position.z = -4.2; scene.add(bRear);
  const bLeft = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.02, 9.26), matYellow);
  bLeft.position.set(-11.55, 0.01, 0.35); scene.add(bLeft);
  const bRight = bLeft.clone(); bRight.position.x = 13.55; scene.add(bRight);

  // Foundation Plinths (Turbine side & Generator side with Condenser Pit)
  const plinthTurb = new THREE.Mesh(new THREE.BoxGeometry(7.2, 1.15, 3.6), matPlinthGrey);
  plinthTurb.position.set(-2.5, 0.575, 0); plinthTurb.receiveShadow = true; plinthTurb.castShadow = true; scene.add(plinthTurb);

  const plinthGen = new THREE.Mesh(new THREE.BoxGeometry(7.8, 1.15, 3.8), matPlinthGrey);
  plinthGen.position.set(7.6, 0.575, 0); plinthGen.receiveShadow = true; plinthGen.castShadow = true; scene.add(plinthGen);

  const bayRear = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.15, 1.1), matPlinthGrey);
  bayRear.position.set(1.1, 0.575, -1.25); scene.add(bayRear);

  // -------------------------------------------------------------------------
  // 2. ELEVATED VHP CATWALK MEZZANINE, CROSS-BRACING & STAIRWAY
  // -------------------------------------------------------------------------
  const catwalkDeck = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.12, 2.2), matGrating);
  catwalkDeck.position.set(-7.9, 2.65, -0.55); catwalkDeck.castShadow = true; catwalkDeck.receiveShadow = true; scene.add(catwalkDeck);

  // Mezzanine support columns + diagonal bracing
  [-10.0, -7.9, -5.8].forEach(px => {
    [-1.55, 0.45].forEach(pz => {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.65, 0.16), matDarkSteel);
      col.position.set(px, 1.325, pz); col.castShadow = true; scene.add(col);
    });
  });
  // Diagonal cross-braces
  [-9.0, -6.9].forEach(bx => {
    const brace = new THREE.Mesh(new THREE.BoxGeometry(0.08, 3.0, 0.08), matDarkSteel);
    brace.position.set(bx, 1.35, -1.55); brace.rotation.z = 0.72; scene.add(brace);
  });

  // Yellow Safety Handrails on Catwalk
  const addRailBar = (x1, y1, z1, x2, y2, z2) => {
    const p1 = new THREE.Vector3(x1, y1, z1), p2 = new THREE.Vector3(x2, y2, z2);
    const len = p1.distanceTo(p2);
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, len, 8), matYellow);
    bar.position.copy(p1).add(p2).multiplyScalar(0.5);
    bar.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), p2.clone().sub(p1).normalize());
    scene.add(bar);
  };
  // Rear & Side handrails on catwalk
  [3.65, 3.20].forEach(ry => {
    addRailBar(-10.1, ry, -1.6, -5.7, ry, -1.6);
    addRailBar(-10.1, ry, -1.6, -10.1, ry, 0.5);
    addRailBar(-10.1, ry, 0.5, -5.7, ry, 0.5);
  });
  [-10.1, -8.6, -7.1, -5.7].forEach(rx => {
    addRailBar(rx, 2.65, -1.6, rx, 3.68, -1.6);
    addRailBar(rx, 2.65, 0.5, rx, 3.68, 0.5);
  });

  // Sloped Stairway descending from Catwalk toward HP turbine (X = -5.7 .. -4.4)
  for (let st = 0; st < 6; st++) {
    const tread = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.05, 0.9), matDarkSteel);
    tread.position.set(-5.55 + st * 0.24, 2.5 - st * 0.24, -1.05);
    scene.add(tread);
  }
  addRailBar(-5.7, 3.65, -1.5, -4.3, 2.15, -1.5);
  addRailBar(-5.7, 3.65, -0.6, -4.3, 2.15, -0.6);

  // -------------------------------------------------------------------------
  // 3. VHP STEAM HEADER, TTV-101 TRIP VALVE & HV-101 HAND VALVE
  // -------------------------------------------------------------------------
  const vhpGroup = tagMesh(new THREE.Group(), 'ttv');
  vhpCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-10.4, 0.0, 0.0),
    new THREE.Vector3(-10.4, 2.9, 0.0),
    new THREE.Vector3(-10.1, 3.65, 0.0),
    new THREE.Vector3(-9.2, 3.7, 0.0),
    new THREE.Vector3(-5.2, 3.7, 0.0),
    new THREE.Vector3(-4.2, 3.6, 0.0)
  ]);
  const vhpPipe = new THREE.Mesh(new THREE.TubeGeometry(vhpCurve, 40, 0.30, 20, false), matPipeWhite);
  vhpPipe.castShadow = true; registerThermal(vhpPipe, 510); vhpGroup.add(vhpPipe);

  // Base Floor Flange + Pipe Flanges + Yellow-Orange Clamping Bands
  const vhpFloorFl = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.50, 0.14, 18), matDarkSteel);
  vhpFloorFl.position.set(-10.4, 0.07, 0); vhpGroup.add(vhpFloorFl);
  [-9.5, -7.8, -6.0, -5.2].forEach(fx => {
    addPipeFlangeAndBand(vhpGroup, new THREE.Vector3(fx, 3.7, 0), 0.31, 'x', matDarkSteel, matOrangeBand);
    addBoltRing(vhpGroup, 0.37, 8, fx, matRotorSteel, 'x', 3.7, 0);
  });

  // TTV-101 Trip & Throttle Valve (X = -8.6)
  const ttvBody = new THREE.Mesh(new THREE.SphereGeometry(0.50, 20, 20), matMidSlate);
  ttvBody.position.set(-8.6, 3.7, 0); ttvBody.castShadow = true; registerThermal(ttvBody, 505); vhpGroup.add(ttvBody);
  const ttvNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.45, 16), matDarkSteel);
  ttvNeck.position.set(-8.6, 4.2, 0); vhpGroup.add(ttvNeck);
  const ttvCyl = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.65, 18), matRedAct);
  ttvCyl.position.set(-8.6, 4.7, 0); ttvCyl.castShadow = true; vhpGroup.add(ttvCyl);
  ttvIndicatorBand = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.31, 0.12, 18), matYellow);
  ttvIndicatorBand.position.set(-8.6, 4.65, 0); vhpGroup.add(ttvIndicatorBand);
  scene.add(vhpGroup);

  // HV-101 Steam Isolation Hand Valve with Prominent Red Wheel (X = -6.9)
  const hvGroup = tagMesh(new THREE.Group(), 'hv');
  const hvBody = new THREE.Mesh(new THREE.SphereGeometry(0.46, 18, 18), matMidSlate);
  hvBody.position.set(-6.9, 3.7, 0); hvBody.castShadow = true; registerThermal(hvBody, 505); hvGroup.add(hvBody);
  const hvBonnet = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 0.55, 14), matDarkSteel);
  hvBonnet.position.set(-6.9, 4.2, 0); hvGroup.add(hvBonnet);
  addHandwheel(hvGroup, -6.9, 4.52, 0, 0.44, matRedAct, 'y');
  addAnalogGauge(hvGroup, -6.1, 4.22, 0, 0);
  scene.add(hvGroup);

  // -------------------------------------------------------------------------
  // 4. HP & LP RIBBED TURBINE CASINGS & HIGH-DETAIL BLADED ROTOR
  // -------------------------------------------------------------------------
  const shaftY = 2.35;
  rotorGroup = new THREE.Group();
  rotorGroup.position.set(0, shaftY, 0);
  scene.add(rotorGroup);

  const mainShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 17.2, 24), matRotorSteel);
  mainShaft.rotation.z = Math.PI / 2; mainShaft.position.x = 2.6;
  rotorGroup.add(mainShaft);

  const turbineGroup = tagMesh(new THREE.Group(), 'turbine');

  // 7 HP Rotor Discs + Twisted Silver Blades + Lower Diaphragm Half-Rings
  for (let s = 0; s < 7; s++) {
    const xPos = -4.6 + s * 0.42;
    const r = 0.44 + s * 0.045;
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.13, 24), matRotorSteel);
    disc.rotation.z = Math.PI / 2; disc.position.x = xPos; rotorGroup.add(disc);
    const bCnt = 26;
    for (let b = 0; b < bCnt; b++) {
      const ang = (b / bCnt) * Math.PI * 2;
      const bl = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.22 + s * 0.015, 0.025), matBladeSteel);
      bl.position.set(xPos, Math.sin(ang) * (r + 0.10), Math.cos(ang) * (r + 0.10));
      bl.rotation.x = -ang; bl.rotation.y = 0.42; rotorGroup.add(bl);
    }
    if (s < 6) {
      const diaph = new THREE.Mesh(new THREE.TorusGeometry(r + 0.22, 0.045, 8, 20, Math.PI * 1.1), matDarkSteel);
      diaph.rotation.y = Math.PI / 2; diaph.rotation.x = Math.PI * 0.95;
      diaph.position.set(xPos + 0.21, shaftY, 0); turbineGroup.add(diaph);
    }
  }

  // 5 Swept LP Rotor Discs + Long Twisted Blades + Stationary Diaphragms
  for (let s = 0; s < 5; s++) {
    const xPos = -0.95 + s * 0.72;
    const r = 0.72 + s * 0.15;
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.16, 26), matRotorSteel);
    disc.rotation.z = Math.PI / 2; disc.position.x = xPos; rotorGroup.add(disc);
    const bCnt = 30;
    for (let b = 0; b < bCnt; b++) {
      const ang = (b / bCnt) * Math.PI * 2;
      const bl = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.30 + s * 0.075, 0.03), matBladeSteel);
      bl.position.set(xPos, Math.sin(ang) * (r + 0.16 + s * 0.035), Math.cos(ang) * (r + 0.16 + s * 0.035));
      bl.rotation.x = -ang; bl.rotation.y = 0.45; rotorGroup.add(bl);
    }
    if (s < 4) {
      const diaph = new THREE.Mesh(new THREE.TorusGeometry(r + 0.30, 0.055, 8, 22, Math.PI * 1.1), matDarkSteel);
      diaph.rotation.y = Math.PI / 2; diaph.rotation.x = Math.PI * 0.95;
      diaph.position.set(xPos + 0.36, shaftY, 0); turbineGroup.add(diaph);
    }
  }

  // HP & LP Lower Ribbed Teal Casings (Permanent) + Upper Cutaway/Exterior Caps
  const hpLower = new THREE.Mesh(new THREE.CylinderGeometry(1.06, 0.96, 3.3, 28, 1, false, Math.PI * 0.5, Math.PI * 1.5), matTealCasing.clone());
  hpLower.rotation.z = Math.PI / 2; hpLower.position.set(-3.35, shaftY, 0); hpLower.castShadow = true;
  registerThermal(hpLower, 460); turbineGroup.add(hpLower); allShells.push(hpLower);

  const hpCap = new THREE.Mesh(new THREE.CylinderGeometry(1.06, 0.96, 3.3, 28, 1, false, 0, Math.PI * 0.5), matTealCasing.clone());
  hpCap.rotation.z = Math.PI / 2; hpCap.position.set(-3.35, shaftY, 0); hpCap.castShadow = true;
  registerThermal(hpCap, 460); turbineGroup.add(hpCap); exteriorShells.push(hpCap); allShells.push(hpCap);
  explodedParts.push({ mesh: hpCap, basePos: hpCap.position.clone(), offset: new THREE.Vector3(0, 1.5, 0.8) });

  const lpLower = new THREE.Mesh(new THREE.CylinderGeometry(1.68, 1.08, 4.2, 30, 1, false, Math.PI * 0.5, Math.PI * 1.5), matTealCasing.clone());
  lpLower.rotation.z = Math.PI / 2; lpLower.position.set(0.65, shaftY, 0); lpLower.castShadow = true;
  registerThermal(lpLower, 130); turbineGroup.add(lpLower); allShells.push(lpLower);

  const lpCap = new THREE.Mesh(new THREE.CylinderGeometry(1.68, 1.08, 4.2, 30, 1, false, 0, Math.PI * 0.5), matTealCasing.clone());
  lpCap.rotation.z = Math.PI / 2; lpCap.position.set(0.65, shaftY, 0); lpCap.castShadow = true;
  registerThermal(lpCap, 130); turbineGroup.add(lpCap); exteriorShells.push(lpCap); allShells.push(lpCap);
  explodedParts.push({ mesh: lpCap, basePos: lpCap.position.clone(), offset: new THREE.Vector3(0, 1.7, 0.9) });

  // Vertical Exterior Stiffening Ribs along Turbine Belly (Signature Detail!)
  for (let rx = -4.6; rx <= 2.3; rx += 0.52) {
    const rRadius = rx < -1.5 ? 1.08 : 1.08 + ((rx + 1.5) / 3.8) * 0.58;
    const rib = new THREE.Mesh(new THREE.TorusGeometry(rRadius, 0.045, 6, 18, Math.PI * 0.85), matTealDark);
    rib.rotation.y = Math.PI / 2; rib.rotation.x = Math.PI * 1.05;
    rib.position.set(rx, shaftY, 0);
    turbineGroup.add(rib); allShells.push(rib);
  }

  // Horizontal Split Flange along Turbine
  const turbFlange = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.14, 2.5), matTealCasing);
  turbFlange.position.set(-1.1, shaftY - 0.05, 0); turbineGroup.add(turbFlange); allShells.push(turbFlange);

  // 9 Glowing Blue-Bordered Square Stage Ports along Upper Cutaway Split
  for (let i = 0; i < 9; i++) {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.24, 0.09), matDarkSteel);
    frame.position.set(-4.35 + i * 0.62, shaftY + 0.42, 0.88 + (i > 4 ? (i - 4) * 0.08 : 0));
    turbineGroup.add(frame);
    const wMat = new THREE.MeshStandardMaterial({ color: 0xbae6fd, emissive: 0x38bdf8, emissiveIntensity: 0.75, roughness: 0.2 });
    const win = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.16, 0.11), wMat);
    win.position.copy(frame.position);
    turbineGroup.add(win);
    nozzleWindows.push(wMat);
  }
  scene.add(turbineGroup);

  // GV-101 HP Governor Valve Column (X = -4.2) & ECV-102 LP Valve Column (X = -1.1)
  const buildGovernorColumn = (id, xPos, baseY, isGV) => {
    const grp = tagMesh(new THREE.Group(), id);
    const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.44, 0.65, 18), matMidSlate);
    chest.position.set(xPos, baseY, 0); chest.castShadow = true; grp.add(chest);
    const yoke = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.68, 0.36), matDarkSteel);
    yoke.position.set(xPos, baseY + 0.62, 0); grp.add(yoke);
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.65, 12), matBrass);
    rod.position.set(xPos, baseY + 0.62, 0); grp.add(rod);
    const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.55, 18), matTealCasing);
    cyl.position.set(xPos, baseY + 1.25, 0); cyl.castShadow = true; grp.add(cyl);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.34, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2), matTealDark);
    dome.position.set(xPos, baseY + 1.52, 0); grp.add(dome);
    // Digital positioner display on front
    const posBox = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.22, 0.12), matDarkSteel);
    posBox.position.set(xPos, baseY + 1.25, 0.36); grp.add(posBox);
    const posScr = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 0.12), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
    posScr.position.set(xPos, baseY + 1.25, 0.425); grp.add(posScr);
    scene.add(grp);
    if (isGV) gvPistonRod = rod; else ecvPistonRod = rod;
  };
  buildGovernorColumn('gv', -4.2, shaftY + 1.15, true);
  buildGovernorColumn('ecv', -1.1, shaftY + 1.32, false);

  // Bearing Pedestals (Front SC-101/ST-101 at X = -5.4 & Mid at X = +3.1)
  const pickupsGroup = tagMesh(new THREE.Group(), 'pickups');
  [-5.4, 3.1].forEach(bx => {
    const ped = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.35, 1.45), matTealCasing);
    ped.position.set(bx, 1.85, 0); ped.castShadow = true; pickupsGroup.add(ped);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.95, 18), matTealDark);
    cap.rotation.z = Math.PI / 2; cap.position.set(bx, shaftY, 0); pickupsGroup.add(cap);
    addDigitalMonitor(pickupsGroup, bx, shaftY + 0.05, 0.73, 0);
  });
  [-0.18, 0, 0.18].forEach(zOff => {
    const probe = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.35, 8), matBrass);
    probe.position.set(-5.4, shaftY + 0.52, zOff); pickupsGroup.add(probe);
  });
  scene.add(pickupsGroup);

  // -------------------------------------------------------------------------
  // 5. SHAFT COUPLING & YELLOW LOWER COUPLING GUARD (X = 4.15)
  // -------------------------------------------------------------------------
  const cplGroup = tagMesh(new THREE.Group(), 'coupling');
  const cplFlange = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.42, 20), matRotorSteel);
  cplFlange.rotation.z = Math.PI / 2; cplFlange.position.x = 4.15; rotorGroup.add(cplFlange);
  addBoltRing(cplFlange, 0.36, 10, 0, matDarkSteel, 'x');
  // Signature Yellow Lower Half-Cylinder Coupling Guard Trough
  const guardTrough = new THREE.Mesh(
    new THREE.CylinderGeometry(0.56, 0.56, 1.45, 22, 1, true, Math.PI * 0.5, Math.PI),
    new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.4, side: THREE.DoubleSide })
  );
  guardTrough.rotation.z = Math.PI / 2;
  guardTrough.position.set(4.15, shaftY, 0);
  cplGroup.add(guardTrough);
  scene.add(cplGroup);

  // -------------------------------------------------------------------------
  // 6. IPS EXTRACTION PIPING & FT-102 FLOW TRANSMITTER (Front-Left)
  // -------------------------------------------------------------------------
  const extGroup = tagMesh(new THREE.Group(), 'extraction');
  extCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.3, 1.85, 0.3),
    new THREE.Vector3(-1.3, 1.42, 2.2),
    new THREE.Vector3(-1.5, 1.40, 2.65),
    new THREE.Vector3(-3.0, 1.40, 2.65),
    new THREE.Vector3(-6.4, 1.40, 2.65),
    new THREE.Vector3(-6.8, 1.35, 2.65),
    new THREE.Vector3(-6.8, 0.05, 2.65)
  ]);
  const extPipe = new THREE.Mesh(new THREE.TubeGeometry(extCurve, 44, 0.24, 18, false), matPipeWhite);
  extPipe.castShadow = true; registerThermal(extPipe, 320); extGroup.add(extPipe);

  const extFloorFl = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.45, 0.12, 18), matDarkSteel);
  extFloorFl.position.set(-6.8, 0.06, 2.65); extGroup.add(extFloorFl);

  // Support Saddles, Flanges & Yellow Insulation Bands
  [-5.7, -4.1, -2.1].forEach(sx => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.3, 0.45), matDarkSteel);
    leg.position.set(sx, 0.65, 2.65); extGroup.add(leg);
    addPipeFlangeAndBand(extGroup, new THREE.Vector3(sx, 1.40, 2.65), 0.25, 'x', matDarkSteel, matOrangeBand);
  });

  // Inline Extraction Check/Control Valve + Yellow Actuator Pod + FT-102 Blue Transmitter
  const extVlv = new THREE.Mesh(new THREE.SphereGeometry(0.38, 18, 18), matMidSlate);
  extVlv.position.set(-3.3, 1.40, 2.65); extVlv.castShadow = true; extGroup.add(extVlv);
  const extPod = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.25, 12), matYellow);
  extPod.position.set(-3.3, 0.96, 2.65); extGroup.add(extPod);

  // FT-102 Blue Transmitter on standpipe
  const ftStem = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.55, 8), matDarkSteel);
  ftStem.position.set(-2.2, 1.80, 2.65); extGroup.add(ftStem);
  const ftHead = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.22, 16), new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.35 }));
  ftHead.rotation.x = Math.PI / 2; ftHead.position.set(-2.2, 2.12, 2.65); extGroup.add(ftHead);
  addAnalogGauge(extGroup, -5.1, 1.92, 2.65, 0);
  scene.add(extGroup);

  // -------------------------------------------------------------------------
  // 7. SURFACE CONDENSER (Beneath LP Turbine, Bolted Domed Waterbox)
  // -------------------------------------------------------------------------
  const condGroup = tagMesh(new THREE.Group(), 'condenser');
  const condShell = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 0.92, 3.1, 26), matMidSlate);
  condShell.rotation.x = Math.PI / 2; condShell.position.set(1.1, 0.95, 0.4); condShell.castShadow = true;
  registerThermal(condShell, 45); condGroup.add(condShell);

  // Domed Grey Front Waterbox + Bolted Ring + Vacuum Gauge
  const wbFlange = new THREE.Mesh(new THREE.CylinderGeometry(0.98, 0.98, 0.14, 26), matDarkSteel);
  wbFlange.rotation.x = Math.PI / 2; wbFlange.position.set(1.1, 0.95, 1.95); condGroup.add(wbFlange);
  const wbDome = new THREE.Mesh(new THREE.SphereGeometry(0.92, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.45), new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.45, roughness: 0.42 }));
  wbDome.rotation.x = Math.PI / 2; wbDome.position.set(1.1, 0.95, 1.98); condGroup.add(wbDome);
  addBoltRing(condGroup, 0.90, 16, 2.04, matRotorSteel, 'z', 1.1, 0.95);
  addAnalogGauge(condGroup, 1.1, 0.95, 2.38, 0);

  // Cooling water pipes
  const matCW = new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.35 });
  cwCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(3.1, 0.25, 1.35),
    new THREE.Vector3(2.4, 0.65, 1.35),
    new THREE.Vector3(1.6, 0.72, 1.35)
  ]);
  const cwPipe = new THREE.Mesh(new THREE.TubeGeometry(cwCurve, 14, 0.17, 14, false), matCW);
  condGroup.add(cwPipe);
  scene.add(condGroup);

  // -------------------------------------------------------------------------
  // 8. SYNCHRONOUS GENERATOR (G-101) WITH COPPER STATOR & YELLOW WEDGES
  // -------------------------------------------------------------------------
  const genGroup = tagMesh(new THREE.Group(), 'generator');
  const genLower = new THREE.Mesh(new THREE.CylinderGeometry(1.56, 1.56, 4.3, 30, 1, false, Math.PI * 0.5, Math.PI * 1.5), matTealCasing.clone());
  genLower.rotation.z = Math.PI / 2; genLower.position.set(7.4, shaftY, 0); genLower.castShadow = true;
  registerThermal(genLower, 85); genGroup.add(genLower); allShells.push(genLower);

  const genCap = new THREE.Mesh(new THREE.CylinderGeometry(1.56, 1.56, 4.3, 30, 1, false, 0, Math.PI * 0.5), matTealCasing.clone());
  genCap.rotation.z = Math.PI / 2; genCap.position.set(7.4, shaftY, 0); genCap.castShadow = true;
  registerThermal(genCap, 85); genGroup.add(genCap); exteriorShells.push(genCap); allShells.push(genCap);
  explodedParts.push({ mesh: genCap, basePos: genCap.position.clone(), offset: new THREE.Vector3(0, 1.6, 0.9) });

  // Stator Bearing Pedestals at X = 5.05 & 9.75
  [5.05, 9.75].forEach(gx => {
    const gPed = new THREE.Mesh(new THREE.BoxGeometry(0.75, 1.35, 1.4), matTealCasing);
    gPed.position.set(gx, 1.85, 0); gPed.castShadow = true; genGroup.add(gPed);
    addDigitalMonitor(genGroup, gx, shaftY + 0.05, 0.72, 0);
  });

  // Laminated Grey Stator Ribs + Copper Stator Bars + Yellow Longitudinal Wedges
  for (let rx = 5.8; rx <= 9.0; rx += 0.64) {
    const sRib = new THREE.Mesh(new THREE.TorusGeometry(1.36, 0.07, 8, 28), matMidSlate);
    sRib.rotation.y = Math.PI / 2; sRib.position.set(rx, shaftY, 0); genGroup.add(sRib);
  }
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2;
    const bar = new THREE.Mesh(new THREE.BoxGeometry(3.7, 0.085, 0.085), matCopper);
    bar.position.set(7.4, shaftY + Math.sin(a) * 1.24, Math.cos(a) * 1.24);
    bar.rotation.x = -a;
    genGroup.add(bar);
  }
  // Signature Yellow Longitudinal Stator Wedge Strips along Cutaway Edge
  const wedgeFront = new THREE.Mesh(new THREE.BoxGeometry(3.75, 0.14, 0.14), matYellow);
  wedgeFront.position.set(7.4, shaftY + 0.12, 1.26); genGroup.add(wedgeFront);
  const wedgeTop = new THREE.Mesh(new THREE.BoxGeometry(3.75, 0.14, 0.14), matYellow);
  wedgeTop.position.set(7.4, shaftY + 1.24, 0.12); genGroup.add(wedgeTop);

  // 3 HV Terminal Bushings / Busbar Risers atop Cooler Hood
  const coolerHood = new THREE.Mesh(new THREE.BoxGeometry(3.3, 0.55, 1.6), matDarkSteel);
  coolerHood.position.set(7.4, shaftY + 1.72, -0.35); coolerHood.castShadow = true; genGroup.add(coolerHood);
  explodedParts.push({ mesh: coolerHood, basePos: coolerHood.position.clone(), offset: new THREE.Vector3(0, 2.2, 0) });
  [6.9, 7.4, 7.9].forEach(bx => {
    const bushing = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.65, 14), matMidSlate);
    bushing.position.set(bx, shaftY + 2.25, -0.35); genGroup.add(bushing);
  });
  scene.add(genGroup);

  // Spinning Generator Rotor
  const genRotor = new THREE.Mesh(new THREE.CylinderGeometry(0.84, 0.84, 3.6, 24), matRotorSteel);
  genRotor.rotation.z = Math.PI / 2; genRotor.position.x = 7.4; rotorGroup.add(genRotor);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const fSlot = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.07, 0.12), matCopper);
    fSlot.position.set(7.4, Math.sin(a) * 0.83, Math.cos(a) * 0.83); fSlot.rotation.x = -a;
    rotorGroup.add(fSlot);
  }

  // EX-101 Brushless Exciter (Far Right)
  const excGroup = tagMesh(new THREE.Group(), 'exciter');
  const excLower = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.76, 1.4, 22, 1, false, Math.PI * 0.5, Math.PI * 1.5), matTealCasing.clone());
  excLower.rotation.z = Math.PI / 2; excLower.position.set(10.8, shaftY, 0); excGroup.add(excLower); allShells.push(excLower);
  const excCap = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.76, 1.4, 22, 1, false, 0, Math.PI * 0.5), matTealCasing.clone());
  excCap.rotation.z = Math.PI / 2; excCap.position.set(10.8, shaftY, 0); excGroup.add(excCap); exteriorShells.push(excCap); allShells.push(excCap);
  const excEnd = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.35, 18), matTealDark);
  excEnd.rotation.z = Math.PI / 2; excEnd.position.set(11.6, shaftY, 0); excGroup.add(excEnd);
  scene.add(excGroup);

  const excWheel = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.48, 0.85, 18), matCopper);
  excWheel.rotation.z = Math.PI / 2; excWheel.position.x = 10.8; rotorGroup.add(excWheel);

  // -------------------------------------------------------------------------
  // 9. HYDRAULIC LUBE OIL SKID & PARALLEL COPPER/ORANGE OIL PIPING
  // -------------------------------------------------------------------------
  const lubeGroup = tagMesh(new THREE.Group(), 'lube');
  lubeGroup.position.set(7.2, 0, 3.2);
  const skidBase = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.32, 1.55), matDarkSteel);
  skidBase.position.y = 0.16; lubeGroup.add(skidBase);
  const oilTank = new THREE.Mesh(new THREE.BoxGeometry(3.3, 0.85, 1.35), matPipeWhite);
  oilTank.position.y = 0.75; oilTank.castShadow = true; lubeGroup.add(oilTank);
  // 2 Yellow Sight-Level Strips on front skirt
  [-1.05, 1.05].forEach(sx => {
    const sg = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.24, 0.05), matYellow);
    sg.position.set(sx, 0.55, 0.68); lubeGroup.add(sg);
  });
  // Twin Teal Vertical Motor-Pumps (Left)
  [-1.15, -0.55].forEach(px => {
    const mtr = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.20, 0.62, 14), matTealDark);
    mtr.position.set(px, 1.48, -0.1); mtr.castShadow = true; lubeGroup.add(mtr);
  });
  // Twin Silver Duplex Filters + Analog Gauges (Right)
  [0.55, 1.15].forEach(fx => {
    const flt = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.72, 14), matRotorSteel);
    flt.position.set(fx, 1.52, 0.15); flt.castShadow = true; lubeGroup.add(flt);
    addAnalogGauge(lubeGroup, fx, 2.02, 0.15, 0);
  });
  // Manifold piping + 2 Small Red Handwheels
  const mani = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.2, 10), matCopperPipe);
  mani.rotation.z = Math.PI / 2; mani.position.set(0.0, 1.55, 0.48); lubeGroup.add(mani);
  addHandwheel(lubeGroup, 0.55, 1.38, 0.66, 0.12, matRedAct, 'z');
  addHandwheel(lubeGroup, 1.15, 1.38, 0.66, 0.12, matRedAct, 'z');
  scene.add(lubeGroup);

  // Parallel Copper/Orange Lube Oil Headers along Plinth Front to Bearings
  [0.55, 0.75].forEach((py, idx) => {
    const zOff = 2.15 + idx * 0.14;
    const oilLine = new THREE.CatmullRomCurve3([
      new THREE.Vector3(5.6, py, 2.9),
      new THREE.Vector3(5.2, py, zOff),
      new THREE.Vector3(-5.2, py, zOff),
      new THREE.Vector3(-5.4, 1.5, 0.72)
    ]);
    const oMesh = new THREE.Mesh(new THREE.TubeGeometry(oilLine, 32, 0.048, 8, false), matCopperPipe);
    scene.add(oMesh);
  });
  // Vertical oil risers to bearings
  [-5.4, 3.1, 5.05, 9.75].forEach(bx => {
    const riser = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.2, 8), matCopperPipe);
    riser.position.set(bx, 1.15, 0.85); scene.add(riser);
  });

  // -------------------------------------------------------------------------
  // 10. WOODWARD 5009 LOCAL CONTROL CABINET (X = 10.6, Z = 3.3)
  // -------------------------------------------------------------------------
  const cabGroup = tagMesh(new THREE.Group(), 'cabinet');
  cabGroup.position.set(10.6, 0, 3.3);
  cabGroup.rotation.y = -0.35;
  const cabPlinth = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.16, 0.84), matDarkSteel);
  cabPlinth.position.y = 0.08; cabGroup.add(cabPlinth);
  const cabMats = [
    matPipeWhite, matPipeWhite, matPipeWhite, matPipeWhite,
    new THREE.MeshStandardMaterial({ map: createCabinetDoorTexture(), roughness: 0.35 }),
    matPipeWhite
  ];
  const cabBody = new THREE.Mesh(new THREE.BoxGeometry(1.16, 2.05, 0.76), cabMats);
  cabBody.position.y = 1.18; cabBody.castShadow = true; cabGroup.add(cabBody);
  scene.add(cabGroup);

  // -------------------------------------------------------------------------
  // 11. ANIMATED STEAM, EXTRACTION, LP & COOLING WATER PARTICLES
  // -------------------------------------------------------------------------
  flowGroup = new THREE.Group();
  scene.add(flowGroup);

  const pGeo = new THREE.SphereGeometry(0.09, 8, 8);
  const matHot = new THREE.MeshBasicMaterial({ color: 0xf97316 });
  const matExt = new THREE.MeshBasicMaterial({ color: 0x10b981 });
  const matCool = new THREE.MeshBasicMaterial({ color: 0x3b82f6 });
  const matWisp = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5 });

  for (let i = 0; i < 24; i++) {
    const m = new THREE.Mesh(pGeo, matHot); m.userData = { t: i / 24 }; flowGroup.add(m); vhpParticles.push(m);
  }
  for (let i = 0; i < 18; i++) {
    const m = new THREE.Mesh(pGeo, matExt); m.userData = { t: i / 18 }; flowGroup.add(m); extParticles.push(m);
  }
  lpCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.2, 2.5, 0.2),
    new THREE.Vector3(0.4, 2.5, 0.35),
    new THREE.Vector3(1.1, 1.9, 0.5),
    new THREE.Vector3(1.1, 1.0, 0.5)
  ]);
  for (let i = 0; i < 18; i++) {
    const m = new THREE.Mesh(pGeo, matCool); m.userData = { t: i / 18 }; flowGroup.add(m); lpParticles.push(m);
  }
  for (let i = 0; i < 10; i++) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 6), matCool); m.userData = { t: i / 10 }; flowGroup.add(m); cwParticles.push(m);
  }
  for (let i = 0; i < 12; i++) {
    const w = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), matWisp.clone());
    w.userData = { t: i / 12, xOff: (Math.random() - 0.5) * 0.25, zOff: (Math.random() - 0.5) * 0.25 };
    w.visible = false; flowGroup.add(w); steamWisps.push(w);
  }

  // -------------------------------------------------------------------------
  // 12. ARTICULATED PATROLLING FIELD OPERATOR (BLUE COVERALLS + EAR MUFFS)
  // -------------------------------------------------------------------------
  operatorGroup = new THREE.Group();
  const matNavy = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.65 });
  const matHiVis = new THREE.MeshStandardMaterial({ color: 0xd9f99d, emissive: 0xa3e635, emissiveIntensity: 0.3 });
  const matSkin = new THREE.MeshStandardMaterial({ color: 0xd99b72, roughness: 0.6 });
  const matBoot = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.8 });

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.56, 0.24), matNavy);
  torso.position.y = 1.12; torso.castShadow = true; operatorGroup.add(torso);
  const st1 = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.06, 0.25), matHiVis); st1.position.y = 1.18; operatorGroup.add(st1);
  const st2 = st1.clone(); st2.position.y = 1.00; operatorGroup.add(st2);
  [-0.12, 0.12].forEach(sx => {
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.42, 0.25), matHiVis);
    strap.position.set(sx, 1.18, 0); operatorGroup.add(strap);
  });

  opHead = new THREE.Group(); opHead.position.y = 1.54;
  opHead.add(new THREE.Mesh(new THREE.SphereGeometry(0.13, 14, 14), matSkin));
  const hardHat = new THREE.Mesh(new THREE.SphereGeometry(0.15, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.58), matYellow);
  hardHat.position.y = 0.04; opHead.add(hardHat);
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.02, 14), matYellow);
  brim.position.set(0, 0.04, 0.03); opHead.add(brim);
  // Blue Ear Muffs
  [-0.135, 0.135].forEach(ex => {
    const muff = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.04, 10), matNavy);
    muff.rotation.z = Math.PI / 2; muff.position.set(ex, -0.01, 0); opHead.add(muff);
  });
  operatorGroup.add(opHead);

  const legGeo = new THREE.CylinderGeometry(0.075, 0.065, 0.78, 10);
  opLeftLeg = new THREE.Group(); opLeftLeg.position.set(-0.11, 0.82, 0);
  const ll = new THREE.Mesh(legGeo, matNavy); ll.position.y = -0.39; opLeftLeg.add(ll);
  const lb = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.1, 0.2), matBoot); lb.position.set(0, -0.77, 0.04); opLeftLeg.add(lb);
  operatorGroup.add(opLeftLeg);
  opRightLeg = opLeftLeg.clone(); opRightLeg.position.x = 0.11; operatorGroup.add(opRightLeg);

  const armGeo = new THREE.CylinderGeometry(0.055, 0.05, 0.56, 10);
  opLeftArm = new THREE.Group(); opLeftArm.position.set(-0.27, 1.36, 0);
  const la = new THREE.Mesh(armGeo, matNavy); la.position.y = -0.26; opLeftArm.add(la);
  operatorGroup.add(opLeftArm);
  opRightArm = opLeftArm.clone(); opRightArm.position.x = 0.27; operatorGroup.add(opRightArm);

  operatorGroup.position.copy(OP_WAYPOINTS[0].pos);
  scene.add(operatorGroup);

  applyShellVisibility();

  // Floating Callouts
  const lblLayer = document.getElementById('labels-layer');
  calloutElems = CALLOUTS.map(c => {
    const el = document.createElement('div');
    el.className = c.primary ? 'callout-3d callout-primary' : 'callout-3d';
    el.textContent = c.label;
    el.onclick = () => {
      if (c.id === 'cabinet' && state3D.selectedEquip === 'cabinet') { openView('w5009'); return; }
      focusEquipment(c.id);
    };
    lblLayer.appendChild(el);
    return el;
  });

  // Raycasting Hover & Click-to-Inspect
  const domEl = renderer.domElement;
  domEl.addEventListener('pointerdown', (e) => { pointerDownPos = { x: e.clientX, y: e.clientY }; });
  domEl.addEventListener('pointermove', onPointerMove3D);
  domEl.addEventListener('pointerup', onPointerUp3D);
  domEl.addEventListener('pointerleave', () => {
    const tt = document.getElementById('hover-tooltip');
    if (tt) tt.style.display = 'none';
  });

  window.resize3D = () => {
    const w = mount.clientWidth, h = mount.clientHeight;
    if (w > 0 && h > 0) {
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    }
  };
  window.addEventListener('resize', window.resize3D);
}

// ---------------------------------------------------------------------------
// 3D CONTROLS, RAYCASTING, INSPECTOR & AUDIO
// ---------------------------------------------------------------------------
function applyShellVisibility() {
  allShells.forEach(m => {
    if (state3D.hideShell) {
      m.visible = false;
    } else if (state3D.shellMode === 'cutaway' && exteriorShells.includes(m) && !state3D.exploded) {
      m.visible = false;
    } else {
      m.visible = true;
    }
  });
}

function setShellMode(mode) {
  state3D.shellMode = mode;
  document.getElementById('btn-ext-shell').classList.toggle('active', mode === 'exterior');
  document.getElementById('btn-cutaway').classList.toggle('active', mode === 'cutaway');
  applyShellVisibility();
}

function toggleHideShell() {
  state3D.hideShell = !state3D.hideShell;
  document.getElementById('btn-hideshell').classList.toggle('active', state3D.hideShell);
  applyShellVisibility();
}

function toggleThermal() {
  state3D.thermal = !state3D.thermal;
  document.getElementById('btn-thermal').classList.toggle('active', state3D.thermal);
  thermalTargets.forEach(t => {
    if (!state3D.thermal) {
      t.mat.color.copy(t.origColor);
      if (t.mat.emissive) t.mat.emissive.copy(t.origEmissive);
      return;
    }
    const norm = Math.max(0, Math.min(1, (t.tempC - 35) / (510 - 35)));
    const col = new THREE.Color();
    if (norm > 0.7) col.setHex(0xef4444).lerp(new THREE.Color(0xf97316), (1 - norm) / 0.3);
    else if (norm > 0.4) col.setHex(0xf59e0b).lerp(new THREE.Color(0x14b8a6), (0.7 - norm) / 0.3);
    else col.setHex(0x14b8a6).lerp(new THREE.Color(0x0284c7), (0.4 - norm) / 0.4);
    t.mat.color.copy(col);
    if (t.mat.emissive) t.mat.emissive.copy(col).multiplyScalar(0.22);
  });
  document.getElementById('thermal-legend').classList.toggle('hidden', !state3D.thermal);
}

function toggleExploded() {
  state3D.exploded = !state3D.exploded;
  document.getElementById('btn-exploded').classList.toggle('active', state3D.exploded);
  applyShellVisibility();
}

function toggleLabels() {
  state3D.labels = !state3D.labels;
  document.getElementById('btn-labels').classList.toggle('active', state3D.labels);
  document.getElementById('labels-layer').style.display = state3D.labels ? 'block' : 'none';
  document.getElementById('leader-svg').style.display = state3D.labels ? 'block' : 'none';
}

function toggleFlow() {
  state3D.flow = !state3D.flow;
  document.getElementById('btn-flow').classList.toggle('active', state3D.flow);
  if (flowGroup) flowGroup.visible = state3D.flow;
  const pill = document.getElementById('hud-flow-strip');
  if (pill) pill.classList.toggle('hidden', !state3D.flow);
}

function toggleOperators() {
  state3D.operators = !state3D.operators;
  document.getElementById('btn-operators').classList.toggle('active', state3D.operators);
  if (operatorGroup) operatorGroup.visible = state3D.operators;
}

function toggleLoopsStrip() {
  state3D.loops = !state3D.loops;
  document.getElementById('btn-loops').classList.toggle('active', state3D.loops);
  document.getElementById('bottom-loop-strip').classList.toggle('hidden', !state3D.loops);
}

function toggleValuesOverlay() {
  state3D.values = !state3D.values;
  document.getElementById('btn-values').classList.toggle('active', state3D.values);
  document.getElementById('hud-top-right-cards').classList.toggle('hidden', !state3D.values);
}

function toggleAutoRotate() {
  state3D.autoRotate = !state3D.autoRotate;
  document.getElementById('btn-autorotate').classList.toggle('active', state3D.autoRotate);
  if (controls) controls.autoRotate = state3D.autoRotate;
}

function setCameraMode(mode) {
  state3D.cameraMode = mode;
  const sel = document.getElementById('cam-preset-sel');
  if (sel && mode === 'follow') sel.value = 'follow';
  document.getElementById('btn-cam-follow').classList.toggle('active', mode === 'follow');
  controls.enabled = (mode === 'free');
  const bPill = document.getElementById('hud-bottom-pill');
  if (bPill) bPill.classList.toggle('hidden', mode !== 'follow');
}

function focusEquipment(key) {
  if (key === 'follow') { setCameraMode('follow'); return; }
  const v = EQUIP_VIEWS[key];
  if (!v) return;
  setCameraMode('free');
  state3D.camLerpPos = new THREE.Vector3(...v.pos);
  state3D.camLerpTarget = new THREE.Vector3(...v.tgt);
  ['full', 'turbine', 'generator'].forEach(k => {
    const b = document.getElementById('btn-focus-' + k);
    if (b) b.classList.toggle('active', k === key);
  });
  if (EQUIP_INFO[key]) openInspector(key);
}

function getEquipSummaryLine(id) {
  switch (id) {
    case 'ttv': return `${sim.ttv.toFixed(0)}% ${sim.tripped ? 'TRIPPED' : 'OPEN'}`;
    case 'hv': return sim.hv101Open ? 'OPEN · 110 barg' : 'CLOSED';
    case 'gv': return `${sim.hpValve.toFixed(1)}% · ${sim.inletSteam.toFixed(1)} t/h`;
    case 'ecv': return `${sim.lpValve.toFixed(1)}% · ${sim.lpExhaust.toFixed(1)} t/h`;
    case 'turbine': return `${Math.round(sim.speed)} rpm · ${sim.shaftPower.toFixed(2)} MW`;
    case 'condenser': return `${sim.condPress.toFixed(1)} kPa abs`;
    case 'extraction': return `${sim.extFlow.toFixed(1)} t/h · ${sim.headerPress.toFixed(2)} barg`;
    case 'pickups': return `${Math.round(sim.speed)} rpm (3/3 OK)`;
    case 'coupling': return `${Math.round(sim.speed)} rpm · ${sim.shaftPower.toFixed(1)} MW`;
    case 'generator': return `${sim.activePower.toFixed(2)} MW · ${sim.reactivePower.toFixed(2)} MVAr`;
    case 'exciter': return `PF ${sim.pf.toFixed(3)} · ${sim.b52G ? 'EXCITED' : 'OFF'}`;
    case 'cabinet': return `${sim.alarms.length} alarms · ${sim.tripped ? 'ESD' : 'AUTO'}`;
    case 'lube': return `${sim.lubeOil.toFixed(2)} barg · OK`;
    default: return '';
  }
}

function onPointerMove3D(e) {
  const rect = renderer.domElement.getBoundingClientRect();
  pointerNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
  pointerNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointerNDC, camera);
  const hits = raycaster.intersectObjects(inspectableMeshes, false);
  const tt = document.getElementById('hover-tooltip');
  if (hits.length > 0) {
    const id = hits[0].object.userData.equipId;
    const info = EQUIP_INFO[id];
    if (info && tt) {
      tt.innerHTML = `<span class="text-sky-300 font-bold mono">${info.tag}</span> · ${info.title} <span class="text-slate-300 ml-1">(${getEquipSummaryLine(id)})</span>`;
      tt.style.left = (e.clientX - rect.left) + 'px';
      tt.style.top = (e.clientY - rect.top) + 'px';
      tt.style.display = 'block';
      renderer.domElement.style.cursor = 'pointer';
      return;
    }
  }
  if (tt) tt.style.display = 'none';
  renderer.domElement.style.cursor = 'grab';
}

function onPointerUp3D(e) {
  const dx = e.clientX - pointerDownPos.x;
  const dy = e.clientY - pointerDownPos.y;
  if (Math.hypot(dx, dy) > 5) return;
  const rect = renderer.domElement.getBoundingClientRect();
  pointerNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
  pointerNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointerNDC, camera);
  const hits = raycaster.intersectObjects(inspectableMeshes, false);
  if (hits.length > 0) {
    const id = hits[0].object.userData.equipId;
    if (id && EQUIP_VIEWS[id]) focusEquipment(id);
  }
}

function openInspector(id) {
  const info = EQUIP_INFO[id];
  if (!info) return;
  state3D.selectedEquip = id;
  document.getElementById('insp-tag').textContent = info.tag;
  document.getElementById('insp-title').textContent = info.title;
  document.getElementById('insp-desc').textContent = info.desc;
  updateInspectorMetrics();

  const actEl = document.getElementById('insp-actions');
  let btns = `<button onclick="focusEquipment('full');closeInspector()" class="px-2 py-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold">Full unit</button>`;
  if (id === 'ttv') {
    btns += sim.tripped
      ? `<button onclick="restartUnit()" class="px-2 py-1 rounded bg-emerald-600 text-white font-semibold">Reset &amp; Latch</button>`
      : `<button onclick="triggerESD('Manual TTV-101 Trip')" class="px-2 py-1 rounded bg-rose-600 text-white font-semibold">Trip TTV-101</button>`;
  } else if (id === 'generator' || id === 'exciter') {
    btns += `<button onclick="toggleBreaker('52G')" class="px-2 py-1 rounded bg-[#0066cc] text-white font-semibold">Toggle 52-G</button>`;
  } else if (id === 'cabinet') {
    btns += `<button onclick="openView('w5009')" class="px-2 py-1 rounded bg-[#0066cc] text-white font-semibold">Open 5009 HMI</button>`;
  }
  actEl.innerHTML = btns;
  document.getElementById('equip-inspector').classList.remove('hidden');
}

function updateInspectorMetrics() {
  const id = state3D.selectedEquip;
  if (!id) return;
  const mEl = document.getElementById('insp-metrics');
  if (!mEl) return;
  mEl.innerHTML = `
    <div class="flex justify-between"><span class="text-slate-500">Live reading</span><span class="mono font-bold text-slate-900">${getEquipSummaryLine(id)}</span></div>
    <div class="flex justify-between"><span class="text-slate-500">Unit state</span><span class="mono font-semibold ${sim.tripped ? 'text-rose-600' : 'text-emerald-700'}">${sim.tripped ? 'ESD TRIPPED' : 'ONLINE'}</span></div>
  `;
}

function closeInspector() {
  state3D.selectedEquip = null;
  const el = document.getElementById('equip-inspector');
  if (el) el.classList.add('hidden');
}

let audioCtx = null, rotorOsc = null, rotorGain = null, steamGain = null, lastTrippedAudio = false;
function toggleAudio() {
  state3D.audio = !state3D.audio;
  const btn = document.getElementById('btn-audio');
  if (btn) {
    btn.classList.toggle('active', state3D.audio);
    btn.textContent = state3D.audio ? 'Audio: On' : 'Audio: Off';
  }
  if (state3D.audio && !audioCtx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    audioCtx = new AC();
    rotorOsc = audioCtx.createOscillator(); rotorOsc.type = 'sawtooth'; rotorOsc.frequency.value = 50;
    const lp = audioCtx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 160;
    rotorGain = audioCtx.createGain(); rotorGain.gain.value = 0.04;
    rotorOsc.connect(lp); lp.connect(rotorGain); rotorGain.connect(audioCtx.destination); rotorOsc.start();

    const bufSize = audioCtx.sampleRate * 2;
    const buf = audioCtx.createBuffer(1, bufSize, audioCtx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) data[i] = Math.random() * 2 - 1;
    const noise = audioCtx.createBufferSource(); noise.buffer = buf; noise.loop = true;
    const bp = audioCtx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1800; bp.Q.value = 0.8;
    steamGain = audioCtx.createGain(); steamGain.gain.value = 0.02;
    noise.connect(bp); bp.connect(steamGain); steamGain.connect(audioCtx.destination); noise.start();
  }
  if (audioCtx) {
    if (state3D.audio) audioCtx.resume(); else audioCtx.suspend();
  }
}

function updateAudio() {
  if (!state3D.audio || !audioCtx || audioCtx.state !== 'running') return;
  const spdNorm = Math.max(0, sim.speed / 3000);
  rotorOsc.frequency.setTargetAtTime(18 + spdNorm * 44, audioCtx.currentTime, 0.08);
  rotorGain.gain.setTargetAtTime(sim.paused ? 0 : 0.015 + spdNorm * 0.045, audioCtx.currentTime, 0.1);
  steamGain.gain.setTargetAtTime(sim.paused ? 0 : Math.min(0.05, (sim.inletSteam / 180) * 0.04), audioCtx.currentTime, 0.1);
  if (sim.tripped && !lastTrippedAudio) {
    const beep = audioCtx.createOscillator(), bg = audioCtx.createGain();
    beep.type = 'square'; beep.frequency.value = 780;
    bg.gain.setValueAtTime(0.06, audioCtx.currentTime);
    bg.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.55);
    beep.connect(bg); bg.connect(audioCtx.destination); beep.start(); beep.stop(audioCtx.currentTime + 0.56);
  }
  lastTrippedAudio = sim.tripped;
}

function toggleFullScreen3D() {
  const el = document.getElementById('viewport-wrapper');
  if (!document.fullscreenElement) el.requestFullscreen().catch(() => {});
  else document.exitFullscreen().catch(() => {});
}

// ---------------------------------------------------------------------------
// 3D ANIMATION LOOP
// ---------------------------------------------------------------------------
function animate3D() {
  requestAnimationFrame(animate3D);
  if (sim.activeView !== '3d' || sim.dcsOpen) return;

  const speedFactor = sim.paused ? 0 : sim.simSpeed;
  const now = performance.now();

  // Rotor angular increment (respects Slow / Visual RPM slider!)
  const rpmForVis = sim.slowVisual ? (sim.speed > 10 ? sim.visualRpm * (sim.speed / 3000) : 0) : sim.speed;
  const radPerFrame = ((rpmForVis / 60) * Math.PI * 2) * 0.016 * speedFactor;
  rotorGroup.rotation.x += (sim.slowVisual ? radPerFrame : (sim.speed / 3000) * 0.22 * speedFactor);

  // Vibration feedback on fault/overspeed
  const vibAmp = (sim.speed > 3120 || sim.faults.highVib) && !sim.paused ? 0.014 : 0;
  rotorGroup.position.y = 2.35 + Math.sin(now * 0.1) * vibAmp;

  // Live Valve Strokes
  if (ttvIndicatorBand) ttvIndicatorBand.position.y = 4.42 + (sim.ttv / 100) * 0.26;
  if (gvPistonRod) gvPistonRod.position.y = 2.35 + 1.55 + (sim.hpValve / 100) * 0.26;
  if (ecvPistonRod) ecvPistonRod.position.y = 2.35 + 1.72 + (sim.lpValve / 100) * 0.26;

  // Stage Port Windows
  const glow = sim.tripped ? 0.06 : 0.35 + (sim.activePower / 30) * 0.85;
  nozzleWindows.forEach(m => m.emissiveIntensity = glow);

  // Exploded View Lerp
  const targetExp = state3D.exploded ? 1 : 0;
  state3D.explodeAmt += (targetExp - state3D.explodeAmt) * 0.08;
  explodedParts.forEach(ep => {
    ep.mesh.position.copy(ep.basePos).addScaledVector(ep.offset, state3D.explodeAmt);
  });

  if (now - lastCabDraw > 400) {
    updateCabinetDoorTexture();
    updateInspectorMetrics();
    lastCabDraw = now;
  }
  updateAudio();

  // Animated Flow Spheres along Curves
  if (state3D.flow && !sim.paused) {
    const vhpRate = (sim.inletSteam / 150) * 0.010 * speedFactor;
    vhpParticles.forEach(p => {
      p.visible = sim.inletSteam > 2;
      p.userData.t = (p.userData.t + vhpRate) % 1;
      if (vhpCurve) p.position.copy(vhpCurve.getPointAt(p.userData.t));
    });

    const extRate = (sim.extFlow / 80) * 0.010 * speedFactor;
    extParticles.forEach(p => {
      p.visible = sim.extFlow > 2;
      p.userData.t = (p.userData.t + extRate) % 1;
      if (extCurve) p.position.copy(extCurve.getPointAt(p.userData.t));
    });

    const lpRate = (sim.lpExhaust / 80) * 0.012 * speedFactor;
    lpParticles.forEach(p => {
      p.visible = sim.lpExhaust > 2;
      p.userData.t = (p.userData.t + lpRate) % 1;
      if (lpCurve) p.position.copy(lpCurve.getPointAt(p.userData.t));
    });

    cwParticles.forEach(p => {
      p.visible = sim.vacPumpOn;
      p.userData.t = (p.userData.t + 0.014 * speedFactor) % 1;
      if (cwCurve) p.position.copy(cwCurve.getPointAt(p.userData.t));
    });

    steamWisps.forEach(w => {
      w.visible = sim.tripped;
      if (!w.visible) return;
      w.userData.t = (w.userData.t + 0.014 * speedFactor) % 1;
      const t = w.userData.t;
      w.position.set(-8.6 + w.userData.xOff * (1 + t * 2), 4.9 + t * 2.1, w.userData.zOff * (1 + t * 2));
      w.scale.setScalar(0.6 + t * 1.8);
      w.material.opacity = 0.55 * (1 - t);
    });
  }

  // Patrolling Field Operator
  if (state3D.operators && !sim.paused) {
    const curWP = OP_WAYPOINTS[opState.idx];
    const nextIdx = (opState.idx + 1) % OP_WAYPOINTS.length;
    const nextWP = OP_WAYPOINTS[nextIdx];
    if (opState.pauseTimer > 0) {
      opState.pauseTimer -= 0.016 * speedFactor;
      opLeftLeg.rotation.x *= 0.85; opRightLeg.rotation.x *= 0.85;
      opLeftArm.rotation.x *= 0.85; opRightArm.rotation.x *= 0.85;
      const lookDir = new THREE.Vector3().subVectors(curWP.look, operatorGroup.position);
      operatorGroup.rotation.y += (Math.atan2(lookDir.x, lookDir.z) - operatorGroup.rotation.y) * 0.08;
    } else {
      const dist = curWP.pos.distanceTo(nextWP.pos);
      opState.t += (0.022 * speedFactor) / Math.max(1, dist);
      if (opState.t >= 1) { opState.t = 0; opState.idx = nextIdx; opState.pauseTimer = 2.2; }
      operatorGroup.position.lerpVectors(curWP.pos, nextWP.pos, opState.t);
      const moveDir = new THREE.Vector3().subVectors(nextWP.pos, curWP.pos);
      operatorGroup.rotation.y += (Math.atan2(moveDir.x, moveDir.z) - operatorGroup.rotation.y) * 0.12;
      opState.walkPhase += 0.14 * speedFactor;
      const sw = Math.sin(opState.walkPhase) * 0.55;
      opLeftLeg.rotation.x = sw; opRightLeg.rotation.x = -sw;
      opLeftArm.rotation.x = -sw * 0.7; opRightArm.rotation.x = sw * 0.7;
    }
  }

  // Camera Mode
  if (state3D.cameraMode === 'follow') {
    const wp = OP_WAYPOINTS[opState.idx];
    const bPill = document.getElementById('hud-bottom-pill');
    if (bPill) bPill.textContent = `Following field operator · inspection round`;
    const behind = new THREE.Vector3(0, 2.2, -3.3).applyAxisAngle(new THREE.Vector3(0, 1, 0), operatorGroup.rotation.y);
    const desiredPos = operatorGroup.position.clone().add(behind);
    const desiredLook = wp.look.clone().lerp(operatorGroup.position.clone().add(new THREE.Vector3(0, 1.4, 0)), 0.4);
    camera.position.lerp(desiredPos, 0.05);
    controls.target.lerp(desiredLook, 0.06);
    camera.lookAt(controls.target);
  } else {
    if (state3D.camLerpPos && state3D.camLerpTarget) {
      camera.position.lerp(state3D.camLerpPos, 0.09);
      controls.target.lerp(state3D.camLerpTarget, 0.09);
      if (camera.position.distanceTo(state3D.camLerpPos) < 0.08) {
        state3D.camLerpPos = null; state3D.camLerpTarget = null;
      }
    }
    controls.update();
  }

  renderer.render(scene, camera);

  // Project 3D Floating Callouts & Leader Lines
  if (state3D.labels) {
    const w = renderer.domElement.clientWidth, h = renderer.domElement.clientHeight;
    let svgLines = '';
    CALLOUTS.forEach((c, i) => {
      const v = c.pos.clone().project(camera);
      const el = calloutElems[i];
      if (v.z < 1) {
        const x = (v.x * 0.5 + 0.5) * w;
        const y = (-v.y * 0.5 + 0.5) * h;
        const ly = y - 20;
        el.style.left = x + 'px'; el.style.top = ly + 'px'; el.style.opacity = '1';
        svgLines += `<line x1="${x.toFixed(1)}" y1="${y.toFixed(1)}" x2="${x.toFixed(1)}" y2="${ly.toFixed(1)}" stroke="#64748b" stroke-width="1"/>`;
        svgLines += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="2.2" fill="#0066cc"/>`;
      } else {
        el.style.opacity = '0';
      }
    });
    document.getElementById('leader-svg').innerHTML = svgLines;
  }
}
