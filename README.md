# Team-Dev-Vr-Project
Team Dev : An AR molecule lab: students point their phone or headset at a table and see a molecule at life size. They can rotate it, tap atoms for labels, pull bonds apart, and combine molecules to watch simple reactions. It’s built on free PubChem 3D data and a browser-based viewer, so a basic version can be running in a few days.

How to Use This (VR & AR Setup Guide)
1. Start a Local Server on Your Computer

Because index.html uses ES modules (<script type="module" src="js/lab.js">), you cannot open it via file://—it must be served over HTTP/HTTPS. From the project folder (Team-Dev-Vr-Project), run one of the following:

Python: python -m http.server 8000
Node.js: npx serve -l 8000
VS Code: Right-click index.html → Open with Live Server

Verify it loads on your PC at http://localhost:8000 (keep internet connected so Three.js from unpkg.com and PubChem 3D lookups can load).

2. Get localhost Into Your VR Headset

WebXR (ENTER VR / START AR in #xrbar) requires a secure context (https:// or http://localhost). A plain http://<your-PC-IP>:8000 address over Wi-Fi will usually show VR/AR as unsupported in the headset browser. Use whichever method matches your headset:

Option A — Standalone Headset (e.g., Meta Quest) via USB-C + ADB Port Forwarding (Recommended for localhost)

Enable Developer Mode on your headset and connect it to your PC with a USB-C cable (accept the Allow USB debugging prompt inside the headset).
On your PC, forward the port to the headset:
bash
adb reverse tcp:8000 tcp:8000
Put on the headset, open the Meta Quest Browser, and go to: http://localhost:8000 (You can unplug after forwarding or keep it plugged in; localhost:8000 will resolve to your PC's server as a secure context.)

Option B — Standalone Headset Over Wi-Fi via HTTPS

Expose your local port over HTTPS (for example using cloudflared tunnel --url http://localhost:8000 or ngrok http 8000), then open the generated https://... URL inside your headset's browser.

Option C — PCVR Headset (Quest Link / Air Link / SteamVR / Windows MR)

Connect your headset to your PC using Quest Link / Air Link or SteamVR with WebXR/OpenXR enabled.
Open http://localhost:8000 in Chrome or Edge on your PC.
Click ENTER VR directly on the desktop page, then put on your headset.
3. Using the App Inside the VR Headset
Scroll to the 3D workbench stage (#lab) and click ENTER VR (or START AR for passthrough mode on supported mixed-reality headsets/ARCore phones) in the bottom-right #xrbar of the viewer.
Once in VR:
The active molecule appears floating in front of you, with a 6-button 3D menu bar directly below it.
Aim either controller's orange laser ray and pull the trigger (selectstart) to interact:
Floating 3D Menu Buttons (js/lab.js): Switch between Water, Methane, Ammonia, and CO₂, toggle Split (to pull covalent bonds apart and rejoin them), or run 2H₂+O₂ (water synthesis reaction animation).
Atoms: Point at any atom and pull the trigger to highlight and inspect it.
To load other molecules (like Ethanol, Ethene, Caffeine, Aspirin, or any PubChem 3D search), select them on the web page's sidebar before clicking ENTER VR / START AR.