import { ATOMIC_NUMBER_TO_SYMBOL, getElement } from './data.js';

function formatFormula(counts) {
  const order = ['C', 'H', ...Object.keys(counts).filter((k) => k !== 'C' && k !== 'H').sort()];
  const sub = { '0': '₀', '1': '₁', '2': '₂', '3': '₃', '4': '₄', '5': '₅', '6': '₆', '7': '₇', '8': '₈', '9': '₉' };
  const toSub = (n) => String(n).split('').map((d) => sub[d] || d).join('');

  return order
    .filter((el) => counts[el] > 0)
    .map((el) => (counts[el] === 1 ? el : `${el}${toSub(counts[el])}`))
    .join('');
}

export async function fetchPubChem3D(query) {
  const clean = query.trim();
  if (!clean) {
    throw new Error('Please enter a molecule name (for example: caffeine, benzene, aspirin).');
  }

  const url = `https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/name/${encodeURIComponent(clean)}/record/JSON?record_type=3d`;
  const res = await fetch(url);
  if (!res.ok) {
    if (res.status === 404) {
      throw new Error(`No 3D conformer found on PubChem for "${clean}". Try another compound name.`);
    }
    throw new Error(`PubChem request failed (HTTP ${res.status}).`);
  }

  const data = await res.json();
  const compound = data?.PC_Compounds?.[0];
  const conformer = compound?.coords?.[0]?.conformers?.[0];
  const aids = compound?.atoms?.aid;
  const elements = compound?.atoms?.element;

  if (!compound || !conformer || !aids?.length || !elements?.length) {
    throw new Error(`PubChem returned incomplete 3D coordinates for "${clean}".`);
  }

  const aidToIndex = new Map();
  const counts = {};
  let totalMass = 0;

  let cx = 0;
  let cy = 0;
  let cz = 0;
  for (let i = 0; i < aids.length; i++) {
    cx += conformer.x[i] ?? 0;
    cy += conformer.y[i] ?? 0;
    cz += conformer.z[i] ?? 0;
  }
  cx /= aids.length;
  cy /= aids.length;
  cz /= aids.length;

  const atoms = aids.map((aid, i) => {
    aidToIndex.set(aid, i);
    const atomicNum = elements[i];
    const sym = ATOMIC_NUMBER_TO_SYMBOL[atomicNum] || atomicNum;
    const elInfo = getElement(sym);
    counts[elInfo.symbol] = (counts[elInfo.symbol] || 0) + 1;
    totalMass += elInfo.mass || 0;
    return [
      sym,
      (conformer.x[i] ?? 0) - cx,
      (conformer.y[i] ?? 0) - cy,
      (conformer.z[i] ?? 0) - cz
    ];
  });

  const bonds = [];
  const aid1 = compound?.bonds?.aid1 || [];
  const aid2 = compound?.bonds?.aid2 || [];
  const orders = compound?.bonds?.order || [];
  for (let i = 0; i < aid1.length; i++) {
    const a = aidToIndex.get(aid1[i]);
    const b = aidToIndex.get(aid2[i]);
    if (a !== undefined && b !== undefined) {
      bonds.push([a, b, Math.min(3, Math.max(1, orders[i] || 1))]);
    }
  }

  const formula = formatFormula(counts);
  const prettyName = clean.charAt(0).toUpperCase() + clean.slice(1);
  const cid = compound?.id?.id?.cid;

  return {
    key: `pubchem:${clean.toLowerCase()}`,
    name: prettyName,
    title: `${prettyName} (${formula})`,
    formula,
    geometry: `${atoms.length} atoms · ${bonds.length} bonds`,
    polarity: cid ? `PubChem CID ${cid}` : 'PubChem 3D',
    molarMass: `${totalMass.toFixed(2)} g/mol`,
    atoms,
    bonds,
    info: `Loaded live 3D conformer geometry for ${prettyName} from PubChem. Click any atom to inspect its element and valence electrons.`
  };
}
