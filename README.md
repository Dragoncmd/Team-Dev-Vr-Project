# Team-Dev-Vr-Project (SciVR Lab)

An interactive WebXR Virtual Reality, Augmented Reality, and 3D Chemistry & Physics laboratory website built for students using Three.js, WebXR, and free PubChem 3D data.

## Open the Website

- **Main Website Entry:** [`index.html`](index.html) (works directly in modern browsers; legacy [`molecule-lab.html`](molecule-lab.html) redirects automatically to `index.html`).
- **Local Web Server (recommended for WebXR VR / AR headset testing):**
  ```bash
  python -m http.server 8123
  ```
  Then open [`http://localhost:8123/index.html`](http://localhost:8123/index.html) (or serve over HTTPS for standalone VR headsets such as Meta Quest Browser or Pico Browser).

## Features

- **Chemistry Labs:** VSEPR 3D molecules (Water, Methane, Ammonia, CO₂, Ethene, Ethanol) with single/double/triple bond rendering, bond splitting, valence electron inspection, animated chemical reactions (`2H₂ + O₂ → 2H₂O`, `N₂ + 3H₂ → 2NH₃`, `CH₄ + 2O₂ → CO₂ + 2H₂O`), 3D Bohr atomic shell models (`H`, `C`, `N`, `O`, `Na`, `Cl`), and live **PubChem 3D** compound search.
- **Physics Labs:** Interactive **Simple Pendulum** (`T = 2π√(L/g)` across Earth, Moon, and Mars gravity), **3D Projectile Motion** (`30°`, `45°`, `60°` launch trajectories), and **Planetary Orbits** (`T² ∝ a³` across the inner Solar System).
- **VR-First WebXR Controls:** Grounded VR lab room, 3D controller models with laser cursors and haptics, tabbed floating 3D VR Console, Trigger to select/inspect, Grip/Squeeze to grab and move experiments in 3D, and Thumbsticks to rotate and scale.
