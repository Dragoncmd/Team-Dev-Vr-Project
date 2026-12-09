import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { ARButton } from 'three/addons/webxr/ARButton.js';
import { VRButton } from 'three/addons/webxr/VRButton.js';
import { ELEMENTS, MOLECULES, REACTIONS, getElement } from './data.js';
import { fetchPubChem3D } from './pubchem.js';

const SCALE = 1.9;
const UP = new THREE.Vector3(0, 1, 0);

// ---------- DOM References ----------
const stageCard = document.getElementById('stage');
const labelEl = document.getElementById('label');
const allLabelsLayer = document.getElementById('all-labels-layer');
const titleEl = document.getElementById('title');
const descEl = document.getElementById('desc');
const detailEl = document.getElementById('detail');
const metaRowEl = document.getElementById('meta-row');
const atomBadgeEl = document.getElementById('atom-badge');
const legendRowEl = document.getElementById('legend-row');

const hudTitleEl = document.getElementById('hud-title');
const hudFormulaEl = document.getElementById('hud-formula');

const splitBtn = document.getElementById('split');
const rotateBtn = document.getElementById('toggle-rotate');
const allLabelsBtn = document.getElementById('toggle-labels');
const resetCamBtn = document.getElementById('reset-cam');
const fullscreenBtn = document.getElementById('toggle-fullscreen');
const navFullscreenBtn = document.getElementById('nav-fullscreen');

const reactionBanner = document.getElementById('reaction-banner');
const reactionBannerText = document.getElementById('reaction-banner-text');
const reactionProgressBar = document.getElementById('reaction-progress-bar');

const pubchemForm = document.getElementById('pubchem-form');
const pubchemInput = document.getElementById('pubchem-input');
const pubchemStatus = document.getElementById('pubchem-status');

// ---------- Three.js Scene & Renderer ----------
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(stageCard.clientWidth, stageCard.clientHeight);
renderer.xr.enabled = true;
stageCard.prepend(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(48, stageCard.clientWidth / stageCard.clientHeight, 0.1, 120);
camera.position.set(0, 1.4, 7.2);

scene.add(new THREE.HemisphereLight(0xffffff, 0x7da38c, 1.55));
const keyLight = new THREE.DirectionalLight(0xffffff, 1.35);
keyLight.position.set(4, 6, 5);
scene.add(keyLight);
const rimLight = new THREE.DirectionalLight(0xd4e9e2, 0.65);
rimLight.position.set(-5, -3, -4);
scene.add(rimLight);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.07;
controls.minDistance = 2.4;
controls.maxDistance = 28;

const world = new THREE.Group();
const ui = new THREE.Group();
ui.visible = false;
scene.add(world, ui);

// Subtle stage reference ring (hidden in XR)
const pedestalRing = new THREE.Mesh(
  new THREE.RingGeometry(2.3, 2.36, 64),
  new THREE.MeshBasicMaterial({ color: 0x1b4332, transparent: true, opacity: 0.14, side: THREE.DoubleSide })
);
pedestalRing.rotation.x = -Math.PI / 2;
pedestalRing.position.y = -1.9;
scene.add(pedestalRing);

// Selection highlight ring
const selectRing = new THREE.Mesh(
  new THREE.TorusGeometry(1.26, 0.06, 16, 48),
  new THREE.MeshBasicMaterial({ color: 0xc05621 })
);
selectRing.visible = false;
scene.add(selectRing);

// ---------- Shared Geometries & Materials ----------
const sphereGeo = new THREE.SphereGeometry(1, 36, 26);
const bondGeo = new THREE.CylinderGeometry(1, 1, 1, 14);
const bondMat = new THREE.MeshStandardMaterial({ color: 0x7b8794, roughness: 0.42, metalness: 0.12 });
const atomMaterials = new Map();

function getAtomMaterial(elInfo) {
  if (!atomMaterials.has(elInfo.symbol)) {
    atomMaterials.set(
      elInfo.symbol,
      new THREE.MeshStandardMaterial({
        color: elInfo.color,
        roughness: 0.28,
        metalness: 0.08
      })
    );
  }
  return atomMaterials.get(elInfo.symbol);
}

function makeAtom(elKeyOrNum, pos) {
  const e = getElement(elKeyOrNum);
  const m = new THREE.Mesh(sphereGeo, getAtomMaterial(e));
  m.scale.setScalar(e.r);
  m.position.copy(pos);
  m.userData = {
    el: e.symbol,
    elInfo: e,
    home: pos.clone(),
    apart: pos.clone()
  };
  return m;
}

// ---------- State ----------
let parts = []; // [{ group, atoms, bonds }]
let split = false;
let autoRotate = false;
let showAllLabels = false;
let reacting = false;
let activeReaction = null;
let reactStart = 0;
let reactObjs = [];
let labelAtom = null;
let allMiniTags = [];
const info = { title: '', text: '', detail: '' };

// ---------- Helpers ----------
function clearAllMiniTags() {
  allMiniTags.forEach((t) => t.el.remove());
  allMiniTags = [];
}

function clearWorld() {
  parts.forEach((p) => world.remove(p.group));
  parts = [];
  labelAtom = null;
  selectRing.visible = false;
  labelEl.style.display = 'none';
  clearAllMiniTags();
}

function cancelReaction() {
  reactObjs.forEach((o) => world.remove(o));
  reactObjs = [];
  reacting = false;
  activeReaction = null;
  reactionBanner.classList.remove('visible');
}

function createBondGroup(order) {
  const group = new THREE.Group();
  const radius = order === 1 ? 0.095 : order === 2 ? 0.062 : 0.048;
  const offsets =
    order === 1
      ? [[0, 0]]
      : order === 2
        ? [[-0.105, 0], [0.105, 0]]
        : [[-0.13, 0], [0.13, 0], [0, 0.13]];

  offsets.forEach(([ox, oz]) => {
    const cyl = new THREE.Mesh(bondGeo, bondMat);
    cyl.scale.set(radius, 1, radius);
    cyl.position.set(ox, 0, oz);
    group.add(cyl);
  });

  return group;
}

function buildMoleculeFromDef(def, x = 0, y = 0) {
  const group = new THREE.Group();
  group.position.set(x, y, 0);
  world.add(group);

  const atoms = def.atoms.map(([el, ax, ay, az]) => {
    const m = makeAtom(el, new THREE.Vector3(ax * SCALE, ay * SCALE, az * SCALE));
    group.add(m);
    return m;
  });

  const bonds = def.bonds.map(([i, j, order = 1]) => {
    const m = createBondGroup(order);
    group.add(m);
    return { m, a: atoms[i], b: atoms[j] };
  });

  // Compute explode vector for Split Bonds
  const centroid = new THREE.Vector3();
  atoms.forEach((a) => centroid.add(a.userData.home));
  if (atoms.length > 0) centroid.divideScalar(atoms.length);

  atoms.forEach((a) => {
    const d = a.userData.home.clone().sub(centroid);
    if (d.lengthSq() < 1e-4) d.set(0, 1, 0.5);
    a.userData.apart = a.userData.home.clone().add(d.normalize().multiplyScalar(1.65));
  });

  parts.push({ group, atoms, bonds });
  rebuildMiniTags();
  updateLegend(atoms);
}

function fitCameraToWorld() {
  if (renderer.xr.isPresenting) return;
  const box = new THREE.Box3().setFromObject(world);
  if (box.isEmpty()) return;
  const sphere = new THREE.Sphere();
  box.getBoundingSphere(sphere);
  const dist = Math.max(7.2, sphere.radius * 3.0);
  camera.position.set(0, Math.min(2.6, sphere.radius * 0.55 + 0.8), dist);
  controls.target.copy(sphere.center);
  controls.update();
}

function rebuildMiniTags() {
  clearAllMiniTags();
  parts.forEach((p) => {
    p.atoms.forEach((atom) => {
      const span = document.createElement('span');
      span.className = 'mini-atom-tag';
      span.textContent = atom.userData.el;
      span.style.display = showAllLabels ? 'block' : 'none';
      allLabelsLayer.appendChild(span);
      allMiniTags.push({ atom, el: span });
    });
  });
}

function updateLegend(atoms) {
  const seen = new Set();
  legendRowEl.innerHTML = '';
  atoms.forEach((a) => {
    const infoEl = a.userData.elInfo;
    if (seen.has(infoEl.symbol)) return;
    seen.add(infoEl.symbol);
    const chip = document.createElement('span');
    chip.className = 'legend-item';
    const dot = document.createElement('span');
    dot.className = 'swatch';
    dot.style.background = infoEl.hex;
    chip.append(dot, `${infoEl.symbol} · ${infoEl.name}`);
    legendRowEl.appendChild(chip);
  });
}

// ---------- Info & HUD Synchronization ----------
function setMetaPills(pills) {
  metaRowEl.innerHTML = '';
  pills.filter(Boolean).forEach((text) => {
    const span = document.createElement('span');
    span.className = 'meta-pill';
    span.textContent = text;
    metaRowEl.appendChild(span);
  });
}

function setInfo(title, text, formula = '', pills = []) {
  info.title = title;
  info.text = text;
  titleEl.textContent = title;
  descEl.textContent = text;
  hudTitleEl.textContent = title;
  if (formula) {
    hudFormulaEl.textContent = formula;
    hudFormulaEl.style.display = 'inline-block';
  } else {
    hudFormulaEl.style.display = 'none';
  }
  setMetaPills(pills);
  drawInfo();
}

function setDetail(text, badge = 'No atom selected') {
  info.detail = text;
  detailEl.textContent = text;
  atomBadgeEl.textContent = badge;
  drawInfo();
}

// ---------- In-Headset 3D Info Canvas ----------
const infoCanvas = document.createElement('canvas');
infoCanvas.width = 1024;
infoCanvas.height = 512;
const infoCtx = infoCanvas.getContext('2d');
const infoTex = new THREE.CanvasTexture(infoCanvas);
const infoPanel = new THREE.Mesh(
  new THREE.PlaneGeometry(2.6, 1.3),
  new THREE.MeshBasicMaterial({ map: infoTex, transparent: true })
);
infoPanel.position.set(0, 0.78, 0);
ui.add(infoPanel);

function wrapLines(g, text, maxW) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  words.forEach((w) => {
    const test = line ? `${line} ${w}` : w;
    if (g.measureText(test).width > maxW && line) {
      lines.push(line);
      line = w;
    } else {
      line = test;
    }
  });
  if (line) lines.push(line);
  return lines;
}

function drawInfo() {
  const g = infoCtx;
  g.clearRect(0, 0, 1024, 512);
  g.fillStyle = 'rgba(255,255,255,0.96)';
  g.beginPath();
  g.roundRect(0, 0, 1024, 512, 40);
  g.fill();

  g.textAlign = 'left';
  g.textBaseline = 'top';
  g.fillStyle = '#1B4332';
  g.font = 'bold 54px system-ui';
  g.fillText(info.title, 40, 36);

  g.fillStyle = '#334155';
  g.font = '32px system-ui';
  let y = 118;
  wrapLines(g, info.text, 944).slice(0, 4).forEach((l) => {
    g.fillText(l, 40, y);
    y += 44;
  });

  g.fillStyle = '#C05621';
  g.font = 'bold 30px system-ui';
  y += 18;
  wrapLines(g, info.detail, 944).slice(0, 3).forEach((l) => {
    g.fillText(l, 40, y);
    y += 40;
  });

  infoTex.needsUpdate = true;
}

// ---------- Reactions ----------
function makeDiatomicGroup(el, order = 1) {
  const g = new THREE.Group();
  const bond = createBondGroup(order);
  bond.rotation.z = Math.PI / 2;
  bond.scale.set(1, 1.25, 1);
  g.add(bond);
  [-0.62, 0.62].forEach((x) => g.add(makeAtom(el, new THREE.Vector3(x, 0, 0))));
  return g;
}

function makeReactantGroup(spec) {
  if (spec.kind === 'diatomic') {
    return makeDiatomicGroup(spec.el, spec.order || 1);
  }
  const def = MOLECULES[spec.key];
  const g = new THREE.Group();
  const atoms = def.atoms.map(([el, ax, ay, az]) => {
    const m = makeAtom(el, new THREE.Vector3(ax * 1.35, ay * 1.35, az * 1.35));
    g.add(m);
    return m;
  });
  def.bonds.forEach(([i, j, order = 1]) => {
    const b = createBondGroup(order);
    const dir = new THREE.Vector3().subVectors(atoms[j].position, atoms[i].position);
    const len = dir.length();
    b.position.addVectors(atoms[i].position, atoms[j].position).multiplyScalar(0.5);
    b.quaternion.setFromUnitVectors(UP, dir.clone().normalize());
    b.scale.set(1, len, 1);
    g.add(b);
  });
  return g;
}

function startReaction(reactionKey = 'water_synthesis') {
  const rxn = REACTIONS[reactionKey] || REACTIONS.water_synthesis;
  cancelReaction();
  clearWorld();
  if (split) toggleSplit();

  reacting = true;
  activeReaction = rxn;
  reactStart = performance.now();

  document.querySelectorAll('[data-mol]').forEach((b) => b.classList.remove('active'));
  document.querySelectorAll('[data-rxn]').forEach((b) => {
    b.classList.toggle('active', b.dataset.rxn === rxn.key);
  });

  setInfo(rxn.title, rxn.description, rxn.equation, ['Balanced Reaction', 'Live Simulation']);
  setDetail(rxn.detail, 'Reacting...');

  reactionBannerText.textContent = rxn.equation;
  reactionProgressBar.style.width = '0%';
  reactionBanner.classList.add('visible');

  reactObjs = rxn.reactants.map((s) => {
    const o = makeReactantGroup(s);
    o.position.set(...s.from);
    o.userData.from = new THREE.Vector3(...s.from);
    o.userData.to = new THREE.Vector3(...s.to);
    world.add(o);
    return o;
  });

  fitCameraToWorld();
}

function finishReaction() {
  const rxn = activeReaction;
  reactObjs.forEach((o) => world.remove(o));
  reactObjs = [];
  reacting = false;
  activeReaction = null;
  reactionBanner.classList.remove('visible');

  rxn.products.forEach((p) => buildMoleculeFromDef(MOLECULES[p.key], p.x, p.y));
  fitCameraToWorld();
  setInfo(rxn.doneTitle, rxn.doneDescription, rxn.equation, ['Products Ready']);
  setDetail(rxn.doneDetail, 'Tap an atom');
}

// ---------- Molecule Selection & PubChem ----------
export function loadMoleculeDef(def, activeKey = null) {
  cancelReaction();
  clearWorld();
  buildMoleculeFromDef(def);
  fitCameraToWorld();

  setInfo(def.title, def.info, def.formula, [def.geometry, def.polarity, def.molarMass]);
  setDetail('Click any atom in the 3D scene to inspect its atomic number, mass, and valence electrons.', 'Tap an atom');

  document.querySelectorAll('[data-mol]').forEach((b) => {
    b.classList.toggle('active', activeKey !== null && b.dataset.mol === activeKey);
  });
  document.querySelectorAll('[data-rxn]').forEach((b) => b.classList.remove('active'));
}

function selectMolecule(key) {
  const def = MOLECULES[key];
  if (!def) return;
  loadMoleculeDef(def, key);
}

function toggleSplit() {
  split = !split;
  splitBtn.classList.toggle('active', split);
  splitBtn.innerHTML = split ? '<span>🔗</span> Join Bonds' : '<span>✂️</span> Split Bonds';
}

function inspectAtom(atom) {
  const e = atom.userData.elInfo || getElement(atom.userData.el);
  labelAtom = atom;
  selectRing.scale.setScalar(e.r * 1.05);
  selectRing.visible = true;

  labelEl.textContent = `${e.symbol} · ${e.name} (#${e.atomicNumber})`;
  labelEl.style.display = renderer.xr.isPresenting ? 'none' : 'block';

  setDetail(
    `${e.name} (${e.symbol}, atomic #${e.atomicNumber}, ${e.mass} u) has ${e.electrons} valence electron${e.electrons > 1 ? 's' : ''} available for covalent bonding.`,
    `${e.symbol} · Valence ${e.electrons}`
  );
}

// ---------- UI Event Bindings ----------
document.querySelectorAll('[data-mol]').forEach((btn) => {
  btn.addEventListener('click', () => selectMolecule(btn.dataset.mol));
});

document.querySelectorAll('[data-load-mol]').forEach((btn) => {
  btn.addEventListener('click', () => {
    selectMolecule(btn.dataset.loadMol);
    document.getElementById('lab')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
});

document.querySelectorAll('[data-rxn]').forEach((btn) => {
  btn.addEventListener('click', () => startReaction(btn.dataset.rxn));
});

splitBtn.addEventListener('click', toggleSplit);

rotateBtn.addEventListener('click', () => {
  autoRotate = !autoRotate;
  rotateBtn.classList.toggle('active', autoRotate);
});

allLabelsBtn.addEventListener('click', () => {
  showAllLabels = !showAllLabels;
  allLabelsBtn.classList.toggle('active', showAllLabels);
  allMiniTags.forEach((t) => {
    t.el.style.display = showAllLabels ? 'block' : 'none';
  });
});

resetCamBtn.addEventListener('click', () => {
  world.rotation.set(0, 0, 0);
  fitCameraToWorld();
});

function toggleFullscreen() {
  if (!document.fullscreenElement) {
    stageCard.requestFullscreen?.().catch(() => {});
  } else {
    document.exitFullscreen?.().catch(() => {});
  }
}

fullscreenBtn.addEventListener('click', toggleFullscreen);
navFullscreenBtn?.addEventListener('click', () => {
  document.getElementById('lab')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  setTimeout(toggleFullscreen, 250);
});

// Stage theme switcher
document.querySelectorAll('[data-stage-theme]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const theme = btn.dataset.stageTheme;
    stageCard.classList.remove('theme-studio', 'theme-dark', 'theme-grid');
    stageCard.classList.add(`theme-${theme}`);
    pedestalRing.material.color.setHex(theme === 'dark' ? 0x6ee7b7 : 0x1b4332);
    pedestalRing.material.opacity = theme === 'dark' ? 0.22 : 0.14;
    document.querySelectorAll('[data-stage-theme]').forEach((b) => b.classList.toggle('active', b === btn));
  });
});

// Sidebar tabs
document.querySelectorAll('[data-tab]').forEach((tabBtn) => {
  tabBtn.addEventListener('click', () => {
    const target = tabBtn.dataset.tab;
    document.querySelectorAll('[data-tab]').forEach((b) => b.classList.toggle('active', b === tabBtn));
    document.querySelectorAll('.tab-pane').forEach((pane) => {
      pane.classList.toggle('active', pane.id === `tab-${target}`);
    });
  });
});

// PubChem 3D search
async function runPubChemSearch(query) {
  pubchemStatus.classList.remove('error');
  pubchemStatus.textContent = `Fetching 3D coordinates for "${query}" from PubChem...`;
  try {
    const def = await fetchPubChem3D(query);
    loadMoleculeDef(def, null);
    pubchemStatus.textContent = `Loaded ${def.title} (${def.atoms.length} atoms).`;
  } catch (err) {
    pubchemStatus.classList.add('error');
    pubchemStatus.textContent = err.message || 'Unable to load compound from PubChem.';
  }
}

pubchemForm.addEventListener('submit', (e) => {
  e.preventDefault();
  runPubChemSearch(pubchemInput.value);
});

document.querySelectorAll('[data-pubchem]').forEach((chip) => {
  chip.addEventListener('click', () => {
    pubchemInput.value = chip.dataset.pubchem;
    runPubChemSearch(chip.dataset.pubchem);
  });
});

// ---------- Animation Loop ----------
function updateBonds(p) {
  p.bonds.forEach(({ m, a, b }) => {
    m.visible = !split;
    if (!split) {
      const dir = new THREE.Vector3().subVectors(b.position, a.position);
      const len = dir.length();
      if (len > 1e-4) {
        m.position.addVectors(a.position, b.position).multiplyScalar(0.5);
        m.quaternion.setFromUnitVectors(UP, dir.clone().normalize());
        m.scale.set(1, len, 1);
      }
    }
  });
}

function projectToStage(worldPos) {
  const v = worldPos.clone().project(camera);
  return {
    visible: v.z <= 1,
    x: ((v.x + 1) / 2) * stageCard.clientWidth,
    y: ((1 - v.y) / 2) * stageCard.clientHeight
  };
}

function placeLabels() {
  if (renderer.xr.isPresenting) return;

  if (labelAtom) {
    const wp = labelAtom.getWorldPosition(new THREE.Vector3());
    selectRing.position.copy(wp);
    selectRing.lookAt(camera.position);
    const pt = projectToStage(wp);
    if (pt.visible) {
      labelEl.style.left = `${pt.x}px`;
      labelEl.style.top = `${pt.y}px`;
      labelEl.style.display = 'block';
    } else {
      labelEl.style.display = 'none';
    }
  }

  if (showAllLabels) {
    allMiniTags.forEach(({ atom, el }) => {
      const pt = projectToStage(atom.getWorldPosition(new THREE.Vector3()));
      if (pt.visible) {
        el.style.left = `${pt.x}px`;
        el.style.top = `${pt.y}px`;
        el.style.display = 'block';
      } else {
        el.style.display = 'none';
      }
    });
  }
}

function frame() {
  if (!renderer.xr.isPresenting) {
    controls.update();
    if (autoRotate && !reacting) {
      world.rotation.y += 0.0055;
    }
  }

  parts.forEach((p) => {
    p.atoms.forEach((a) => a.position.lerp(split ? a.userData.apart : a.userData.home, 0.08));
    updateBonds(p);
  });

  if (reacting && activeReaction) {
    const t = Math.min(1, (performance.now() - reactStart) / 2600);
    const e = t * t * (3 - 2 * t);
    reactObjs.forEach((o) => o.position.lerpVectors(o.userData.from, o.userData.to, e));
    reactionProgressBar.style.width = `${Math.round(t * 100)}%`;
    if (t >= 1) finishReaction();
  }

  placeLabels();
  renderer.render(scene, camera);
}
renderer.setAnimationLoop(frame);

// ---------- Desktop Pointer Picking ----------
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
let downAt = null;

renderer.domElement.addEventListener('pointerdown', (e) => {
  downAt = { x: e.clientX, y: e.clientY };
});

renderer.domElement.addEventListener('pointerup', (e) => {
  if (!downAt || Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y) > 6) return;
  const rect = renderer.domElement.getBoundingClientRect();
  pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  const hit = raycaster.intersectObjects(parts.flatMap((p) => p.atoms))[0];
  if (hit) {
    inspectAtom(hit.object);
  } else {
    labelAtom = null;
    selectRing.visible = false;
    labelEl.style.display = 'none';
  }
});

// ---------- WebXR Floating Menu & Controllers ----------
const uiButtons = [];

function makeVRButton(label, x, y, onClick) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 180;
  const g = c.getContext('2d');
  g.fillStyle = '#1B4332';
  g.beginPath();
  g.roundRect(4, 4, 504, 172, 30);
  g.fill();
  g.fillStyle = '#ffffff';
  g.font = 'bold 48px system-ui';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(label, 256, 92);

  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(0.4, 0.14),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true })
  );
  mesh.position.set(x, y, 0.01);
  mesh.userData.onClick = onClick;
  ui.add(mesh);
  uiButtons.push(mesh);
}

const vrMenu = [
  ['Water', () => selectMolecule('water')],
  ['Methane', () => selectMolecule('methane')],
  ['Ammonia', () => selectMolecule('ammonia')],
  ['CO₂', () => selectMolecule('co2')],
  ['Split', toggleSplit],
  ['2H₂+O₂', () => startReaction('water_synthesis')]
];
vrMenu.forEach(([label, fn], i) => {
  const x = (i - (vrMenu.length - 1) / 2) * 0.45;
  makeVRButton(label, x, -0.58, fn);
});

const controllers = [0, 1].map((i) => renderer.xr.getController(i));
const rayLine = new THREE.Line(
  new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0, -1)]),
  new THREE.LineBasicMaterial({ color: 0xc05621 })
);
const vrRaycaster = new THREE.Raycaster();
const tmpMatrix = new THREE.Matrix4();
const rayOrigin = new THREE.Vector3();
const rayDir = new THREE.Vector3();

function onXRSelect(e) {
  const c = e.target;
  tmpMatrix.identity().extractRotation(c.matrixWorld);
  rayOrigin.setFromMatrixPosition(c.matrixWorld);
  rayDir.set(0, 0, -1).applyMatrix4(tmpMatrix);
  vrRaycaster.ray.set(rayOrigin, rayDir);

  const btn = vrRaycaster.intersectObjects(uiButtons, false)[0];
  if (btn) {
    btn.object.userData.onClick();
    return;
  }

  const atom = vrRaycaster.intersectObjects(parts.flatMap((p) => p.atoms), false)[0];
  if (atom) inspectAtom(atom.object);
}

controllers.forEach((c) => {
  c.add(rayLine.clone());
  c.addEventListener('selectstart', onXRSelect);
  scene.add(c);
});

// ---------- Mount AR / VR Buttons ----------
const xrBar = document.getElementById('xrbar');
[ARButton.createButton(renderer), VRButton.createButton(renderer)].forEach((b) => {
  b.style.position = 'static';
  b.style.transform = 'none';
  b.style.left = '';
  b.style.bottom = '';
  xrBar.appendChild(b);
});

renderer.xr.addEventListener('sessionstart', () => {
  const isVR = renderer.xr.getSession()?.mode === 'immersive-vr';
  if (isVR) {
    world.position.set(0, 1.1, -2.5);
    world.scale.setScalar(0.45);
    ui.position.set(0, 1.2, -2.0);
    ui.scale.setScalar(1);
  } else {
    world.position.set(0, -0.2, -1.5);
    world.scale.setScalar(0.4);
    ui.position.set(0, 0.2, -1.0);
    ui.scale.setScalar(0.5);
  }
  ui.visible = true;
  pedestalRing.visible = false;
  labelEl.style.display = 'none';
  labelAtom = null;
  selectRing.visible = false;
});

renderer.xr.addEventListener('sessionend', () => {
  world.position.set(0, 0, 0);
  world.scale.setScalar(1);
  ui.position.set(0, 0, 0);
  ui.scale.setScalar(1);
  ui.visible = false;
  pedestalRing.visible = true;
  fitCameraToWorld();
});

// ---------- Resize Observer ----------
function resizeRenderer() {
  const w = stageCard.clientWidth;
  const h = stageCard.clientHeight;
  if (!w || !h) return;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
}
window.addEventListener('resize', resizeRenderer);
new ResizeObserver(resizeRenderer).observe(stageCard);

// ---------- Boot ----------
selectMolecule('water');
