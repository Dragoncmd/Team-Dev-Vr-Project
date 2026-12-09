export const ELEMENTS = {
  H:  { atomicNumber: 1,  symbol: 'H',  name: 'Hydrogen',   color: 0xf4f4f5, hex: '#f4f4f5', r: 0.30, electrons: 1, mass: 1.008 },
  C:  { atomicNumber: 6,  symbol: 'C',  name: 'Carbon',     color: 0x3b3f46, hex: '#3b3f46', r: 0.45, electrons: 4, mass: 12.011 },
  N:  { atomicNumber: 7,  symbol: 'N',  name: 'Nitrogen',   color: 0x2563eb, hex: '#2563eb', r: 0.42, electrons: 5, mass: 14.007 },
  O:  { atomicNumber: 8,  symbol: 'O',  name: 'Oxygen',     color: 0xdc2626, hex: '#dc2626', r: 0.44, electrons: 6, mass: 15.999 },
  F:  { atomicNumber: 9,  symbol: 'F',  name: 'Fluorine',   color: 0x22c55e, hex: '#22c55e', r: 0.39, electrons: 7, mass: 18.998 },
  Na: { atomicNumber: 11, symbol: 'Na', name: 'Sodium',     color: 0x7c3aed, hex: '#7c3aed', r: 0.54, electrons: 1, mass: 22.990 },
  P:  { atomicNumber: 15, symbol: 'P',  name: 'Phosphorus', color: 0xf97316, hex: '#f97316', r: 0.48, electrons: 5, mass: 30.974 },
  S:  { atomicNumber: 16, symbol: 'S',  name: 'Sulfur',     color: 0xeab308, hex: '#eab308', r: 0.49, electrons: 6, mass: 32.06 },
  Cl: { atomicNumber: 17, symbol: 'Cl', name: 'Chlorine',   color: 0x16a34a, hex: '#16a34a', r: 0.47, electrons: 7, mass: 35.45 },
  Br: { atomicNumber: 35, symbol: 'Br', name: 'Bromine',    color: 0x991b1b, hex: '#991b1b', r: 0.51, electrons: 7, mass: 79.904 }
};

export const ATOMIC_NUMBER_TO_SYMBOL = Object.fromEntries(
  Object.values(ELEMENTS).map((el) => [el.atomicNumber, el.symbol])
);

export function getElement(symbolOrNumber) {
  if (typeof symbolOrNumber === 'number') {
    const sym = ATOMIC_NUMBER_TO_SYMBOL[symbolOrNumber];
    if (sym && ELEMENTS[sym]) return ELEMENTS[sym];
    return {
      atomicNumber: symbolOrNumber,
      symbol: `E${symbolOrNumber}`,
      name: `Element ${symbolOrNumber}`,
      color: 0x94a3b8,
      hex: '#94a3b8',
      r: 0.44,
      electrons: 4,
      mass: symbolOrNumber * 2
    };
  }
  return ELEMENTS[symbolOrNumber] || ELEMENTS.C;
}

export const MOLECULES = {
  water: {
    key: 'water',
    name: 'Water',
    title: 'Water (H₂O)',
    formula: 'H₂O',
    geometry: 'Bent · 104.5°',
    polarity: 'Polar',
    molarMass: '18.02 g/mol',
    atoms: [
      ['O', 0, 0, 0],
      ['H', 0.757, 0.586, 0],
      ['H', -0.757, 0.586, 0]
    ],
    bonds: [[0, 1, 1], [0, 2, 1]],
    info: 'One oxygen atom shares electrons with two hydrogens. Two lone pairs push the H–O–H angle to 104.5°, making water strongly polar.'
  },
  methane: {
    key: 'methane',
    name: 'Methane',
    title: 'Methane (CH₄)',
    formula: 'CH₄',
    geometry: 'Tetrahedral · 109.5°',
    polarity: 'Nonpolar',
    molarMass: '16.04 g/mol',
    atoms: [
      ['C', 0, 0, 0],
      ['H', 0.629, 0.629, 0.629],
      ['H', -0.629, -0.629, 0.629],
      ['H', -0.629, 0.629, -0.629],
      ['H', 0.629, -0.629, -0.629]
    ],
    bonds: [[0, 1, 1], [0, 2, 1], [0, 3, 1], [0, 4, 1]],
    info: 'Carbon forms four equal single covalent bonds arranged in a symmetric tetrahedron with 109.5° bond angles.'
  },
  ammonia: {
    key: 'ammonia',
    name: 'Ammonia',
    title: 'Ammonia (NH₃)',
    formula: 'NH₃',
    geometry: 'Trigonal Pyramidal · 107°',
    polarity: 'Polar',
    molarMass: '17.03 g/mol',
    atoms: [
      ['N', 0, 0, 0],
      ['H', 0.951, -0.34, 0],
      ['H', -0.4755, -0.34, 0.8236],
      ['H', -0.4755, -0.34, -0.8236]
    ],
    bonds: [[0, 1, 1], [0, 2, 1], [0, 3, 1]],
    info: 'Nitrogen carries a lone electron pair on top that repels the three hydrogen atoms downward into a pyramid.'
  },
  co2: {
    key: 'co2',
    name: 'Carbon Dioxide',
    title: 'Carbon Dioxide (CO₂)',
    formula: 'CO₂',
    geometry: 'Linear · 180°',
    polarity: 'Nonpolar',
    molarMass: '44.01 g/mol',
    atoms: [
      ['C', 0, 0, 0],
      ['O', 1.16, 0, 0],
      ['O', -1.16, 0, 0]
    ],
    bonds: [[0, 1, 2], [0, 2, 2]],
    info: 'Carbon shares two pairs of electrons (double bonds) with each oxygen in a straight line, so bond dipoles cancel out.'
  },
  ethene: {
    key: 'ethene',
    name: 'Ethene',
    title: 'Ethene (C₂H₄)',
    formula: 'C₂H₄',
    geometry: 'Trigonal Planar · 120°',
    polarity: 'Nonpolar',
    molarMass: '28.05 g/mol',
    atoms: [
      ['C', -0.669, 0, 0],
      ['C', 0.669, 0, 0],
      ['H', -1.23, 0.928, 0],
      ['H', -1.23, -0.928, 0],
      ['H', 1.23, 0.928, 0],
      ['H', 1.23, -0.928, 0]
    ],
    bonds: [[0, 1, 2], [0, 2, 1], [0, 3, 1], [1, 4, 1], [1, 5, 1]],
    info: 'A rigid carbon–carbon double bond keeps all six atoms flat in a single plane at roughly 120° angles.'
  },
  ethanol: {
    key: 'ethanol',
    name: 'Ethanol',
    title: 'Ethanol (C₂H₅OH)',
    formula: 'C₂H₆O',
    geometry: 'Mixed Tetrahedral / Bent',
    polarity: 'Polar',
    molarMass: '46.07 g/mol',
    atoms: [
      ['C', -1.18, -0.22, 0.0],
      ['C', 0.25, 0.30, 0.0],
      ['O', 1.15, -0.78, 0.0],
      ['H', 2.04, -0.40, 0.0],
      ['H', -1.86, 0.63, 0.0],
      ['H', -1.38, -0.82, 0.89],
      ['H', -1.38, -0.82, -0.89],
      ['H', 0.43, 0.92, 0.89],
      ['H', 0.43, 0.92, -0.89]
    ],
    bonds: [[0, 1, 1], [1, 2, 1], [2, 3, 1], [0, 4, 1], [0, 5, 1], [0, 6, 1], [1, 7, 1], [1, 8, 1]],
    info: 'An organic alcohol containing a nonpolar ethyl group attached to a polar hydroxyl (–OH) group that enables hydrogen bonding.'
  }
};

export const REACTIONS = {
  water_synthesis: {
    key: 'water_synthesis',
    equation: '2H₂ + O₂ → 2H₂O',
    name: 'Water Synthesis',
    title: 'Reaction: 2H₂ + O₂ → 2H₂O',
    description: 'Two hydrogen molecules and one oxygen molecule collide. Their bonds break and re-form into two bent water molecules.',
    detail: 'Watch conservation of mass: 4 hydrogen atoms and 2 oxygen atoms go in, and the exact same 6 atoms leave as 2 H₂O.',
    doneTitle: 'Two Water Molecules Formed',
    doneDescription: 'Tap any atom to inspect its valence electrons, or split the bonds to pull the atoms apart.',
    doneDetail: 'Balanced equation: 4 H + 2 O → 2 H₂O. Exothermic reaction releasing energy.',
    reactants: [
      { kind: 'diatomic', el: 'H', order: 1, from: [-4.2, 1.1, 0], to: [-0.9, 0.45, 0] },
      { kind: 'diatomic', el: 'H', order: 1, from: [-4.2, -1.1, 0], to: [-0.9, -0.45, 0] },
      { kind: 'diatomic', el: 'O', order: 2, from: [4.2, 0, 0], to: [0.9, 0, 0] }
    ],
    products: [
      { key: 'water', x: -2.2, y: 0 },
      { key: 'water', x: 2.2, y: 0 }
    ]
  },
  ammonia_synthesis: {
    key: 'ammonia_synthesis',
    equation: 'N₂ + 3H₂ → 2NH₃',
    name: 'Haber Ammonia Synthesis',
    title: 'Reaction: N₂ + 3H₂ → 2NH₃',
    description: 'One nitrogen molecule (triple bond) and three hydrogen molecules react to form two trigonal pyramidal ammonia molecules.',
    detail: '2 nitrogen atoms and 6 hydrogen atoms rearrange into 2 NH₃ molecules.',
    doneTitle: 'Two Ammonia Molecules Formed',
    doneDescription: 'Each nitrogen now holds three hydrogens and one lone pair, giving NH₃ its pyramid shape.',
    doneDetail: 'Balanced equation: 2 N + 6 H → 2 NH₃.',
    reactants: [
      { kind: 'diatomic', el: 'N', order: 3, from: [-4.4, 0, 0], to: [-0.7, 0, 0] },
      { kind: 'diatomic', el: 'H', order: 1, from: [4.2, 1.6, 0], to: [0.9, 0.7, 0] },
      { kind: 'diatomic', el: 'H', order: 1, from: [4.4, 0, 0.6], to: [0.9, 0, 0.3] },
      { kind: 'diatomic', el: 'H', order: 1, from: [4.2, -1.6, 0], to: [0.9, -0.7, 0] }
    ],
    products: [
      { key: 'ammonia', x: -2.2, y: 0 },
      { key: 'ammonia', x: 2.2, y: 0 }
    ]
  },
  methane_combustion: {
    key: 'methane_combustion',
    equation: 'CH₄ + 2O₂ → CO₂ + 2H₂O',
    name: 'Methane Combustion',
    title: 'Reaction: CH₄ + 2O₂ → CO₂ + 2H₂O',
    description: 'Methane reacts with two oxygen molecules to produce one linear carbon dioxide molecule and two water molecules.',
    detail: '1 carbon, 4 hydrogens, and 4 oxygens rearrange completely without losing a single atom.',
    doneTitle: 'Combustion Products Formed',
    doneDescription: 'You now see CO₂ in the center flanked by two H₂O molecules.',
    doneDetail: 'Balanced equation: 1 C + 4 H + 4 O → CO₂ + 2 H₂O.',
    reactants: [
      { kind: 'molecule', key: 'methane', from: [-4.2, 0, 0], to: [-0.9, 0, 0] },
      { kind: 'diatomic', el: 'O', order: 2, from: [4.2, 1.1, 0], to: [1.0, 0.55, 0] },
      { kind: 'diatomic', el: 'O', order: 2, from: [4.2, -1.1, 0], to: [1.0, -0.55, 0] }
    ],
    products: [
      { key: 'water', x: -3.2, y: 0 },
      { key: 'co2', x: 0, y: 0 },
      { key: 'water', x: 3.2, y: 0 }
    ]
  }
};

export const BOHR_ATOMS = {
  H:  { symbol: 'H',  name: 'Hydrogen', protons: 1,  neutrons: 0, shells: [1],       color: 0xf4f4f5, info: '1 proton and 1 electron in the K-shell (n=1). Needs 1 more electron to fill its first shell.' },
  C:  { symbol: 'C',  name: 'Carbon',   protons: 6,  neutrons: 6, shells: [2, 4],    color: 0x3b3f46, info: '6 protons, 6 neutrons, and 6 electrons (2 inner, 4 valence). Forms 4 covalent bonds—the backbone of organic chemistry.' },
  N:  { symbol: 'N',  name: 'Nitrogen', protons: 7,  neutrons: 7, shells: [2, 5],    color: 0x2563eb, info: '7 protons, 7 neutrons, and 7 electrons (2 inner, 5 valence). Leaves 1 lone pair when forming 3 bonds.' },
  O:  { symbol: 'O',  name: 'Oxygen',   protons: 8,  neutrons: 8, shells: [2, 6],    color: 0xdc2626, info: '8 protons, 8 neutrons, and 8 electrons (2 inner, 6 valence). Strongly electronegative with 2 lone pairs.' },
  Na: { symbol: 'Na', name: 'Sodium',   protons: 11, neutrons: 12, shells: [2, 8, 1], color: 0x7c3aed, info: '11 protons, 12 neutrons, and 11 electrons across 3 shells. Readily donates its single outer M-shell electron.' },
  Cl: { symbol: 'Cl', name: 'Chlorine', protons: 17, neutrons: 18, shells: [2, 8, 7], color: 0x16a34a, info: '17 protons, 18 neutrons, and 17 electrons (7 valence). Readily accepts 1 electron to complete its octet.' }
};

export const PHYSICS_LABS = {
  pendulum: {
    key: 'pendulum',
    name: 'Simple Pendulum',
    title: 'Simple Pendulum & Harmonic Motion',
    formula: 'T = 2π√(L/g)',
    info: 'Explore how string length (L) and gravitational acceleration (g) govern oscillation period independent of bob mass.',
    presets: {
      earth: { label: 'Earth (9.81 m/s²)', g: 9.81 },
      moon:  { label: 'Moon (1.62 m/s²)',  g: 1.62 },
      mars:  { label: 'Mars (3.72 m/s²)',  g: 3.72 }
    }
  },
  projectile: {
    key: 'projectile',
    name: 'Projectile Motion',
    title: '3D Projectile Trajectory Lab',
    formula: 'R = v₀²sin(2θ)/g',
    info: 'Launch a projectile at different angles and gravities to observe parabolic motion, peak height, and horizontal range.'
  },
  orbits: {
    key: 'orbits',
    name: 'Planetary Orbits',
    title: "Kepler's Third Law & Inner Solar System",
    formula: 'T² ∝ a³',
    info: 'Compare orbital velocities and periods of Mercury, Venus, Earth, and Mars around the Sun. Click any planet to inspect.'
  }
};

