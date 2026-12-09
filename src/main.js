import { ELEMENTS, DEFAULT_ELEMENT } from './config.js';
import { fetchMolecule } from './data/pubchem.js';
import { findReaction, getAvailableReactions } from './data/reactions.js';
import { createSceneSetup } from './render/sceneSetup.js';
import { MoleculeView } from './render/MoleculeView.js';
import { playReaction } from './render/reactionAnimator.js';
import { setupXR, isARSupported, isVRSupported } from './xr/xrSession.js';
import { startPlacement, fallbackPlacement } from './xr/placement.js';
import { initInteraction } from './xr/interaction.js';
import { initDesktopUI } from './ui/desktopUI.js';
import { XRPanel } from './ui/xrPanel.js';

const { renderer, scene, camera, controls, world, labEnvironment } = createSceneSetup(document.getElementById('stage'));
let activeViews = [], currentStyle = 'ballstick', currentStretch = 0, isAnimating = false, placementHandle = null;

const xrPanel = new XRPanel({
  onSelectMolecule: loadMolecule,
  onSetStyle: applyStyle,
  onToggleStretch: toggleStretch,
  onRunReaction: triggerReactionById,
  onExitXR: () => xr.endSession()
});
xrPanel.visible = false;
scene.add(xrPanel);

const ui = initDesktopUI({
  onLoadMolecule: loadMolecule,
  onSetStyle: applyStyle,
  onStretchBond: stretchFirstBond,
  onResetBonds: resetBonds,
  onRunReaction: triggerReactionById,
  onStartAR: () => xr.startAR(),
  onStartVR: () => xr.startVR()
});

function clearViews() {
  activeViews.forEach((v) => v.dispose());
  activeViews = [];
}

async function loadMolecule(name) {
  if (isAnimating) return;
  try {
    ui.setStatus(`Loading "${name}"...`);
    const mol = await fetchMolecule(name);
    clearViews();
    const view = new MoleculeView(mol);
    view.setStyle(currentStyle);
    world.add(view);
    activeViews = [view];
    currentStretch = 0;
    ui.setStretch(0);
    ui.setMoleculeInfo(mol);
    ui.setStatus(`Loaded ${mol.name} (${mol.formula}) at 1 Å = 0.10 m teaching scale.`);
    xrPanel.setInfo(`${mol.name} (${mol.formula})`, `${mol.atoms.length} atoms. Tap any atom for details.`);
  } catch (err) {
    ui.setStatus(err.message || 'Failed to load molecule.', true);
    xrPanel.setInfo('Load Error', err.message || 'Could not fetch molecule.');
  }
}

function applyStyle(style) {
  currentStyle = style;
  activeViews.forEach((v) => v.setStyle(style));
  ui.setStyle(style);
}

function stretchFirstBond(amount) {
  currentStretch = amount;
  activeViews.forEach((v) => { if (v.molecule.bonds.length > 0) v.stretchBond(0, amount); });
}

function resetBonds() {
  currentStretch = 0;
  activeViews.forEach((v) => v.resetPositions());
}

function toggleStretch() {
  const next = currentStretch > 0.1 ? 0 : 1.1;
  ui.setStretch(next);
  if (next === 0) resetBonds();
  else stretchFirstBond(next);
}

async function triggerReactionById(reactionId) {
  if (isAnimating) return;
  const rxn = getAvailableReactions().find((r) => r.id === reactionId);
  const matched = rxn && findReaction(rxn.reactants.flatMap((r) => Array(r.count).fill(r.molecule)));
  if (!matched) return;
  isAnimating = true;
  try {
    ui.setStatus(`Playing conceptual reaction: ${matched.equation}`);
    xrPanel.setInfo(matched.equation, matched.note);
    clearViews();
    const reactantViews = [];
    for (const r of matched.reactants) {
      const mol = await fetchMolecule(r.molecule);
      for (let i = 0; i < r.count; i += 1) {
        const view = new MoleculeView(mol);
        view.position.set((reactantViews.length - 1) * 0.28, 0, 0);
        world.add(view);
        reactantViews.push(view);
      }
    }
    activeViews = await playReaction(matched, reactantViews, world);
    activeViews.forEach((v) => v.setStyle(currentStyle));
    ui.setStatus(`Reaction complete (${matched.equation}). Conceptual teaching animation only.`);
  } catch (err) {
    ui.setStatus(err.message || 'Reaction failed.', true);
  } finally {
    isAnimating = false;
  }
}

const xr = setupXR(renderer, scene, camera, {
  onSessionStart: (mode) => {
    labEnvironment.visible = mode !== 'immersive-ar';
    xrPanel.visible = true;
    xrPanel.position.set(0, 1.35, -0.85);
    world.position.copy(fallbackPlacement(camera));
    placementHandle = startPlacement(renderer, (pos) => { world.position.copy(pos); ui.setStatus('Molecule placed.'); }, { scene, camera });
    ui.setStatus(`XR session active (${mode}). Point trigger at table to place.`);
  },
  onSessionEnd: () => {
    placementHandle?.dispose();
    placementHandle = null;
    labEnvironment.visible = true;
    xrPanel.visible = false;
    world.position.set(0, 1.2, 0);
    ui.setStatus('Returned to desktop view.');
  },
  onError: (err) => ui.setStatus(err.message, true)
});

const interaction = initInteraction({
  renderer, scene, camera,
  getSelectableViews: () => activeViews,
  getUIObjects: () => (xrPanel.visible ? xrPanel.getInteractiveObjects() : []),
  onAtomSelected: ({ view, atomId }) => {
    const el = ELEMENTS[view.molecule.atoms[atomId]?.element] || DEFAULT_ELEMENT;
    ui.setAtomInfo(view.molecule, atomId);
    xrPanel.setInfo(`${el.name} (${el.symbol})`, `Valence: ${el.valence}. Atom #${atomId} in ${view.molecule.formula}.`);
  }
});

Promise.all([isARSupported(), isVRSupported()]).then(([ar, vr]) => ui.setXRSupport({ ar, vr }));
renderer.setAnimationLoop((time, frame) => {
  if (!renderer.xr.isPresenting) controls.update();
  placementHandle?.update(frame);
  interaction.update();
  renderer.render(scene, camera);
});
loadMolecule('water');
