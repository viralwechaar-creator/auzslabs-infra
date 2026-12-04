# AUZslab Hardware Hub

One way for every AUZslab app to print and read devices, with designs the customer makes themselves.

## Two ways to connect: web app (no download) and the optional Agent
**Web app (default, nothing to install).** `/hw.html` is an installable web app (same as other AUZslab products). It connects printers from the browser itself: USB (WebUSB), serial and Bluetooth-serial (Web Serial) and Bluetooth LE (Web Bluetooth), in Chrome and Edge on a computer or Android. It sends the same ESC/POS, TSPL and ZPL bytes. Several printers are remembered per computer. Normal office printers (Canon, HP, Epson; A4/A5; A4 label sheets) need no connection at all: they print through the normal browser print dialog with any design.
Limits of the web app: a USB printer that Windows runs with its own driver cannot be opened by the browser (WebUSB needs the WinUSB driver; the app says so); network printers (IP) and driver-only printers need the Agent; Safari and Firefox have no WebUSB/Serial/Bluetooth, so they use the print dialog; Bluetooth must be set up again after a page reload. The Caddy `Permissions-Policy` was `usb=()` (blocked); it is now `usb=(self), serial=(self), bluetooth=(self)`, so the older ESC/POS USB path in `ds/escpos.js` was also dead before.
**Agent (optional download).** Only for network printers and driver-only printers (see below).

## Parts
| Part | Where | What it does |
|---|---|---|
| Template core | `app/public/hw/core.js` | Template JSON (schema v1, millimetres, no code) -> SVG pages. Code 128, QR, tables, receipt rolls, A4/A5 invoices, roll and sheet labels. Used by preview, browser print and the agent. |
| Raw languages | `app/public/hw/raw.js` | ESC/POS (receipts), TSPL, ZPL from the same template, injection-safe. |
| Browser devices | `app/public/hw/webdev.js` | WebUSB / Web Serial / Web Bluetooth printers, remembered per computer, no agent. |
| SDK | `app/public/hw/sdk.js` (`window.hardware`) | `devices.*`, `print.submit/status/history`, `scanners.subscribe`, `diagnostics.get`, `agent.*`, `assignments.*`. Browser print always works; with the agent, raw printing too. |
| App helper | `app/public/hw/appprint.js` | "Design on this computer" picker and print call for AUZsLedger and AUZsMob. AUZsStyle has `style/hwprint.js`. |
| App shell | `/hw.html` (`hw/app.js`) | One installable web app in the same look as AUZsStyle (it loads AUZsStyle's own stylesheets and UI kit): Home, Printers (setup wizard), Designs (Template Studio), Status. `/hw-setup.html`, `/hw-studio.html`, `/hw-admin.html` forward to the matching page. |
| Template Studio | Designs page (`hw/studio.js`) | Drag-and-drop editor, presets, undo/redo, preview, test print, export/import, saves versions to the account. |
| Setup wizard | Printers page | Agent check, pairing, printers, languages, DPI, designs, tests, save. |
| Status | Status page | Computers, jobs, retry/cancel, support details. |
| Agent | `agent/` (Rust) | Local API on 127.0.0.1:47821, pairing, persistent queue, network/system printers. |
| Cloud | `db/499_hardware_hub.sql` | Templates (immutable versions), workstations, devices, per-workstation assignments, job log. All `hw_*` functions are registered in `server/src/data/rpc-registry.js`. |

## Template schema v1 (summary)
`{ v:1, kind: receipt|invoice|label|sheet|shipping|report, name, page:{w,h|null,margin}, sheet?:{cols,rows,lw,lh,gx,gy,mt,ml,start}, elements:[{id,type,x,y,w,h,rot,...}] }`
Element types: text, image, barcode, qr, line, rect, circle, table. Values use `{{path}}` bindings (paths only, never evaluated). `if:{path,op,value}` makes an element conditional. Images must be embedded PNG/JPEG/WebP or `/uploads/...`. A height of `null` is a receipt roll that grows. A published version never changes (database trigger); an edit makes a new version.

## Agent API (127.0.0.1 only)
`GET /v1/status` (open) - `POST /v1/pair/start`, `POST /v1/pair/confirm {code}` -> token - then with `Authorization: Bearer`: `GET /v1/devices`, `POST /v1/devices/manual`, `DELETE /v1/devices/:id`, `POST /v1/print {deviceId,idemKey,format:raw|pdf,data(base64)}`, `GET /v1/jobs`, `GET /v1/jobs/:id`, `POST /v1/jobs/:id/cancel|retry`, `GET /v1/diagnostics`, `POST /v1/unpair`.
Job states: queued, sending, sent (accepted by the printer or spooler), failed, cancelled. **"sent" is never "printed": the agent cannot confirm paper came out.**

## Security
- Only `https://auzslab.in` and `https://*.auzslab.in` may call the agent (plus localhost in dev builds). Any other Origin is refused; a call with no Origin can only read `/v1/status`.
- Pairing: a 6-digit code shown on the computer, 5 attempts, 5 minutes, bound to the website that asked. The token is stored hashed (SHA-256), and only works from the website it was issued to.
- Network printers must be an IP address on the local network (no internet addresses, no host names). Printer names are passed as arguments, never through a shell, and limited to harmless characters.
- Requests over 2 MB are refused. Raw bytes are produced in the browser from a validated template; every value is cleaned (control characters, quotes, `^`, `~`) before it enters a printer command. The agent has no endpoint that runs commands.
- Retry rules: only a failure where nothing reached the printer is retried automatically (3 tries). If bytes may have been sent, or the agent stopped mid-send, the job is failed and needs a person to choose Retry after checking the printer. The same idempotency key never creates a second job; a double tap within 5 seconds prints once.
- Cloud: every `hw_*` function resolves the business from the login, writes need owner or manager, a workstation's devices and assignments cannot be used by another workstation or business.
- Start with the computer is only switched on by the person: a checkbox on the last installer page (Windows) or the tray item "Start when I sign in" (all systems). Nothing is registered otherwise.
- Not done: signed auto-update, OS keychain for the token (stored in the local database), TLS on the local port (browsers allow http to 127.0.0.1 from https pages; Safari does not, so Safari uses browser printing).

## Compatibility matrix (what is claimed)
| Capability | Windows | macOS | Linux |
|---|---|---|---|
| Browser printing of any design (any paper size, one page per label) | Yes (Chrome, Edge) | Yes | Yes |
| Agent: list system printers | Code written, not tested on Windows | Code written (CUPS), not tested on a Mac | Code written (CUPS), simulated only |
| Agent: raw to a network printer (port 9100) | Tested (simulated printer, any OS the agent builds on) | same | same |
| Agent: raw to a driver-installed/USB printer | Code written (winspool), **not tested** | `lp -o raw`, not tested | `lp -o raw`, not tested |
| Agent: PDF to a system printer | No | `lp`, not tested | `lp`, not tested |
| Web app (no download): USB / serial / Bluetooth printers opened by the browser | Chrome/Edge: works only if the printer is not claimed by a Windows driver (WinUSB) - **tested with fake devices only** | Chrome/Edge: USB and serial; tested with fake devices only | Chrome/Edge: USB and serial; fake devices only |
| Keyboard-wedge barcode scanners | Browser, brand independent | same | same |
| Serial/HID/network scanners, document scanners (WIA/TWAIN/SANE/ImageCapture) | **Not built** | Not built | Not built |
| Bluetooth printers | Not built (the older ESC/POS Web Bluetooth path in `ds/escpos.js` still exists in Chrome/Edge) | | |
| Tray icon (status, pairing code, open AUZslab, start-with-sign-in switch, quit) | Built, compiles; **not seen on a real desktop** | Built, not seen | Built; ran under a virtual display only (no tray host available) |
| Installers | NSIS setup .exe built here, not run (SmartScreen warns: unsigned) | .app + .dmg script, CI only, unsigned unless secrets set | .deb built, installed and removed here |
| Signed installers, auto-update | **Not built** | Not built (hooks for signing and notarizing are in the script) | Not built |
Printer languages are chosen by the person who sets the printer up; the agent cannot read a printer's real capabilities.

## Tests
`node --test tests/unit/*.test.mjs` (renderer, raw languages) - `cd agent && cargo test` (API, pairing, isolation of origins, queue, crash recovery) - `node tests/run-local.mjs hwhub` (cloud isolation, versions, AUZsStyle integration) - `node tests/e2e/hw-agent.mjs` (real agent + real browser SDK + simulated printer) - `node tests/e2e/hw-web.mjs` (web app wizard + fake WebUSB printer, no agent).

## Physical tests still required
Each row needs a real device and a person with the printer: 58 mm and 80 mm thermal (alignment, cut, text width), TSC/TVS roll labels (gap sensor, DPI, label size, barcode scan with a scanner), Zebra ZPL, Canon/HP/Epson A4 and A5 invoices (margins, scale 100%), A4 sheet labels (position of row 1 and column 1: use "Shift"/start slot), network printer on port 9100, Windows driver printer through the agent, macOS and Linux CUPS printers, USB scanner into AUZsStyle Sell, unplug/replug, offline use, two computers with different printers.

## Install and deploy
- Agent: the "AUZslab Agent" workflow tests and builds Windows (`AUZslab-Agent-Setup-windows-x64.exe`), macOS (`.dmg`, arm64 and x64) and Linux (`.deb`) installers and publishes them as the pre-release `agent-latest`. Local builds: `cd agent && cargo build --release` then `sh installers/build-deb.sh` (Linux), `sh installers/build-macos.sh target/release/auzslab-agent` (Mac), `makensis installers/windows.nsi` (Windows installer, can be built from Linux with the mingw target). Linux build needs `libgtk-3-dev libayatana-appindicator3-dev libxdo-dev`; `--no-default-features` builds a console-only agent. The pairing code is shown in the tray menu (and printed in console mode). `AUZ_AGENT_DIR` changes where it keeps its data; `AUZ_AGENT_NOTRAY=1` forces console mode.
- Unsigned installers: Windows SmartScreen and macOS Gatekeeper will warn. To sign, add repository secrets `MAC_SIGN_ID`, `APPLE_ID`, `APPLE_TEAM_ID`, `APPLE_APP_PASSWORD` (Mac, notarized) and a code-signing certificate step for Windows (not wired: needs a certificate).
- Server: `bash tools/migrate.sh apply` (db/499), `docker compose up -d --build api` (RPC registry), `docker compose restart caddy` (routes for `/hw/*`, `/hw-studio.html`, `/hw-setup.html`, `/hw-admin.html` on the app addresses).
