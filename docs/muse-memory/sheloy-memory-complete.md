# Sheloy — Complete Memory of Our Work
**For Ashish · Compiled 2026-12-17 late evening IST**

This file combines: long-term memory, AUZ apps detail, the complete Apple design guide (master + foundations + patterns + components), the app UI redesign skill, alignment notes, and tonight's final state of AUZsStyle, AUZslab Dashboard and Salon Console.
No passwords, phone numbers, credentials or secrets are included. Previews use sample data only.

---

## Tonight's final state (2026-12-17, latest decisions supersede earlier)

### AUZsStyle Preview — current live v39
- Flat Shopify cards/pages + Apple chrome hybrid (NOT pure HIG — the complete Apple HIG redesign v36 was shown on desktop at Ashish's request, then he said "back"; v39 restored. Undo point: v35 Liquid nav/buttons. If he says undo again, restore pre-HIG.)
- Black sidebar/header/More drawer; Overview black header avatar left, shop centred, bell right, white rounded sheet curvy overlap; other pages page name left on black, bell + ••• + labelled blue/green primary right, no white header row.
- Sub-tabs: NO slider row after header, NO sub-header row. Mobile header title carries down-chevron opening small glass popup (check on current tab) to switch sub-tabs; view/filter tabs plain text, selected soft grey pill; desktop nested sidebar sub-tabs. In-form segmented sliders (Auto/Light/Dark, payment) unchanged.
- Liquid Glass only nav/buttons/few UI: clear-centre lens, content readable beneath, specular rim, spring stretch/press magnification, clean capsule/circle edges. Not frosted, not whole redesign.
- Light default, saved Auto/Light/Dark, liquid circular reveal from button. Blue capsule primary, green checkout/money, B/W simple icons, one task = one button, overflow •••, white ground, compact Shopify density (~13px, 32px buttons), four info cards only where required, blur-gradient sparklines/delta pills kept.
- All 18 sections + deep flows: Sell, Stock, Bills, Overview, Reports, GST, Accounts, Buying intelligence, Buy, Money received, Cash drawer, Expenses, People, Online store, Tools, AI connector, Admin, Settings. UPI ID/QR exact amount + split, staff PIN lock, per-item discounts, print tags studio, any-retail product kinds.
- Zip delivered: `auzsstyle-preview.zip` v39 + README-HANDOFF.md for Claude backend/live. Real app zip `auzsstyle-apple-ui.zip` v37 CSS/v10 JS, backend-safe UI layer only, hard-refresh after deploy. Real code NOT yet ported to preview sub-tab/Liquid details.
- Outstanding: Ashish real-phone check (QR scan without paying sample ID, PIN, nav), desktop panel check.

### AUZslab Dashboard Preview — current live v51
- Same hybrid system as AUZsStyle (HIG v47 shown then "back" to v51; undo point v46 Liquid nav/buttons).
- Sections importance order: Overview, Software, Plans, Website, CRM, Team, Account. Title-chevron sub-tab popup mobile, no sub-header row, plain text view tabs, desktop nested sidebar.
- Concept: AUZslab SaaS, one curated software per niche (Retail AUZsStyle, Salon, Dance, Restaurant AUZsPOS, more later), integrated website + CRM. Flow auzslab.in → login → dashboard personal/business → plan → pay/Autopay → access.
- Pricing: software-only fixed yearly (real prices later, sample editable); website plan includes complete CRM, revenue share client sets 0.25%–7% of total revenue + payment duration (days up to 60, locked till next payment). Access fully locked after 3 days unpaid, data kept.
- Dashboard = account/profile/business/staff/website/marketing/plans. Management software separate, redirect links only + total revenue wired in. Multi-business isolation: revenue/data/subscription never clash.
- Website: theme library (12 themes, BrewCo/Counts frontend folders still missing), domain, visual builder (full feature set, simulated), one theme contract + niche adapter any theme/any niche. CRM: customers, offers/campaigns, WhatsApp automation, message tracking/billing by type (Meta utility vs promotional). Team: roles/access per dashboard+app tab, credentials, documents, payslips, attendance, staff login + POS QR scan check-in/break/out, owner live view.
- Zip delivered: `auzslab-dashboard-preview.zip` v51 + README-HANDOFF.md. Razorpay/WhatsApp/server/prices/real-phone unverified. Rotate demo password removed from copied files.
- Open decisions: share min/cap, refunds, combining rule, upgrade rule, path mixing, Admin PIN, real prices.

### Salon Console Preview — latest hybrid
- Started pure Apple HIG (light default saved Auto/Light/Dark, icon-only floating tab bar, large titles, grouped lists, macOS floating glass sidebar/inspector, squircle G2, true Liquid magnifying nav). Then Ashish mixed it: desktop header + right inspector stay as-is; rest = Apple + AUZsStyle/dashboard mix; mobile header like AUZsStyle (black band, shop centred Today / page+chevron other pages, white rounded sheet curvy edge); desktop sidebar black slightly bigger font/icons like AUZ, sidebar + page background continuous black frame, white inset panel.
- Mobile fixes in progress at compile time: More menu black drawer like AUZ, nav magnification clean, curved-edge black header. Refresh Salon zip after that build.
- Features: Today calendar by stylist, Bookings, Services, Clients, Staff attendance/payroll, Billing UPI QR/discount/GST, Packages, Inventory, Reports, Settings PIN, guest booking/menu/check-in. V-and-leaf logo. Sample data, WhatsApp/printer/payment simulated. Real salon code not yet redesigned/zipped.

### Working rules learned
- Ashish: short direct messages, screenshots are spec, stack corrections, lead with status, short numbered questions for new decisions, decide/build otherwise.
- Never present subset/sample as full/done; name simulated/unverified. One task one button. Minimal ≠ stripped: keep graph richness. Change one dimension at a time.
- Hosted previews: zero inline handlers (froze phone taps) — delegated data-act only. Size layout from container/panel not viewport (dashboard desktop breakage root cause). Refresh zip after every build or it is stale.
- Assistant name Sheloy (also Ashish's dog), pink avatar. No public sharing unless explicitly asked. No personal details from screenshots in previews.

---



---

# Long-term memory (MEMORY.md)
*Source: `MEMORY.md`*

# MEMORY.md

<!-- Your curated long-term memory: durable facts, preferences, and commitments. Keep it tight: promote what lasts here, and leave raw day-to-day detail in your daily notes. -->

## Facts
- Ashish's app AUZsStyle is a retail POS for any type of product (not only clothing/footwear): plain HTML/CSS/vanilla JS, no build step, `style.html` shell with one script per page under `style/`, shared design files under `ds/`. Working copy and delivered zip (`workspace/your_files/auzsstyle-apple-ui.zip`) are maintained alongside an interactive AUZsStyle Preview space. It includes UPI ID/QR while billing, a staff PIN page lock, and per-item discounts.
- Ashish runs AUZslab (Auzslab.in), a SaaS company. Concept (2026-12-17): different apps per niche today (AUZsStyle retail, salon console, dance studio, restaurant POS, more to share later), moving to one curated software for any retail business to manage the whole business, plus integrated website and CRM (building later). User selects business niche and gets that niche's management software. Flow: auzslab.in → login/create account → dashboard to update personal/business details, select plan, pay + set Autopay, get access.
- Dashboard sections: Overview (monitor complete business + payments, profile milestones/checklist); Plans & packages (select business/software, Autopay, billing, dues); Software (niche app wired in); Website (theme library/templates, connect domain, website builder, full website management; backend theme contract so any theme fits any niche/software); CRM (customer data, offers/campaigns, WhatsApp automation setup, message tracking, message billing by type e.g. Meta utility vs promotional pricing); Team (members, roles/access, login credentials, documents, payslips, attendance). All parts talk to each other and wire automatically.
- Pricing: software-only fixed yearly plans; website plan includes complete CRM and is revenue-share — client sets 0.25%–7% (supersedes earlier 0.75% floor) of total revenue and payment duration (earlier: days up to 60, locked until next payment). Real prices later; WhatsApp automation and Razorpay Autopay to connect; access fully locked after three days unpaid until paid. Matching interactive preview on sample data. Ashish will share other apps and themes later.
- Ashish's dog is also named Sheloy.

## Preferences
- UI: minimal, small, plain, Apple/Shopify-like; one consistent system and one simple consistent colour palette across all pages, tabs, cards, headers, buttons, sections and sidebars, on mobile and desktop, with colour living in the graphs. Each page differentiated by layout/content within that system, not by per-page colours. One task = one button, one behaviour — no duplicates, no button/element crowding; overflow goes in •••. White ground only (no beige/warm grey); contrast from borders, shadows and colour accents. Not over-explained: header shows page name only (no subtitle/detail), buttons are short labels with no "what this does" text, no helper paragraphs or card sub-lines — detail lives in the tap popup. The labelled blue main button and ••• sit in a fixed/sticky header so they never scroll away (supersedes the earlier page-head placement); green for checkout/money actions; main actions coloured, interactive, with origin motion and slight depth. Compact Shopify density (about 13px type, 32px buttons, tight rows/gaps, soft edges) so more fits with less scrolling while still telling all the detail; layouts balanced across the width, not everything left-aligned.
- Cards: light and airy — white hairline border, almost no shadow, small label with tiny icon top-right, value with tiny inline delta, thin soft sparkline, detail in the tap/hover popup — but keep the visual richness: blur-gradient sparklines, delta pills, coloured bar/line/donut graphs. Four info cards only on Overview and pages where they are required (Reports, GST, Accounts, Buying intelligence, Money, Expenses; 4 across desktop, 2×2 mobile), not on every AUZsStyle page — other pages get one simple summary card/row or go straight to content. Listing cards get rounded inset edges; report/KPI/chart cards do not. Unique simple minimal icon per tab. Text stays on one line, alignment on a consistent grid.
- Desktop: Shopify-admin structure — black foldable labelled sidebar (icon rail when folded), sub-tabs nested/foldable inside their sidebar section only (never in-page or a separate sub-sidebar), black edge around a white inset panel, flat metric strips, graph cards, search-and-filter pills. Desktop cart is prominent in billing but at standard density (about 360px, full-height, slight grey contrast) — an oversized cart broke the consistent vibe.
- Mobile: icon-only liquid-glass floating bottom nav (no names, slightly low) and icon-only top bar, separate More button opening a black left drawer, black header with glass buttons, Shopify-style sheets/list rows. Product type is one picker row opening a searchable list, with live product preview; print tags need template/sheet preview and settings.
- Final hybrid (2026-12-17): flat Shopify cards/pages are best; Apple touches only in chrome — blue capsule primary, green checkout, iOS switches, segmented tabs, glass header/nav, spring motion. Icons simple black-and-white only (no tinted tiles). Mobile header = black band avatar left/shop centred/bell right, white rounded sheet, glass search circle + nav pill + More circle; drawer = black 84%, large title, grey captions, large rows, selected dark pill, gear/Search/edit bottom row. Bottom sheets/popups inset by page padding, 32px radius all corners, big head space, slim bottom, drag-to-dismiss. Checkout/cart fit one screen, action pinned sticky footer, no scrolling to act. Big/long popups (add product, details, invoice builder, print tags) open as own full page with back header + sticky footer; small ones compact sheets.
- The AUZslab dashboard UI should match AUZsStyle's design exactly: More menu, button placements, header, consistent minimal vibe.
- Latest mobile chrome (2026-12-17): Overview/main dashboard keeps the full black header (account/avatar left, shop/app name centred, bell right); on every other page in both apps there is no white header row — page name alone on the left of the black header (no account or page icon), bell, ••• and labelled blue/green primary on the right, sub-tabs sticky under it, so content starts higher. All segmented/tab switches in both apps use sliding-pill motion (white upper layer springs to the tapped option, like Light/Dark). AUZsStyle bottom nav: More circle left, nav pill centre, search circle right (swapped from before). Note: dashboard preview buttons must use real event listeners, not inline click handlers (inline handlers froze taps there).

- AUZsStyle + dashboard HIG redesign was UNDONE at Ashish's word (2026-12-17 22:16 IST): both previews restored to the pre-HIG flat-Shopify/black-header hybrid (AUZsStyle v35, Dashboard v46/47 baseline). Do not re-apply pure HIG to these two; Salon stays HIG. After the undo, all three previews got Shopify-style sub-tabs (2026-12-17 late evening): no slider sub-tab row after the header and no sub-header row — mobile header title carries a down-chevron opening a small glass popup (check on current tab) to switch sub-tabs; view/filter tabs are plain text with selected soft grey pill; desktop keeps nested sidebar sub-tabs; in-form segmented sliders (Auto/Light/Dark, payment) unchanged. AUZsStyle v39 + dashboard v51 preview zips with backend handoff READMEs delivered 2026-12-17 22:48 IST for Ashish to give Claude to wire backend and push live (sample data, not production; real-device/payment/printer/WhatsApp unverified).
- Salon Console preview (2026-12-17): calendar-first Today, Bookings/Services/Clients/Staff/Billing/Packages/Inventory/Reports/Settings plus guest booking/menu/check-in, sample data, V-and-leaf logo. Latest direction supersedes AUZ-matching: pure Apple HIG only (no AUZsStyle/Shopify reference) — light default with saved Auto/Light/Dark, semantic colours, large title collapsing, small glass toolbar, one compact primary, icon-only floating tab bar + More/Search islands, grouped inset lists, detent sheets. Desktop rebuilt macOS Liquid Glass style (glass sidebar/toolbar/inspector, tables, menus/popovers, Apple switches/controls, visible layout-reset/sidebar toggle to undo panel squeeze). Squircle G2 corners + true Liquid Glass applied mobile + desktop to buttons, sliding switches/segmented lens, nav, toolbar, sheets; recipe saved in the Apple guide. Iterated further 2026-12-17 evening after his screenshots: nav un-frosted (old overriding rule removed), colour field behind chrome so glass blends, spring lens stretch/overshoot/drag magnification, scroll-synced magnifying lens under nav/header (Safari-safe), desktop floating glass sidebar/inspector, and clean capsule/circle edges (squircle leak into lens layers removed). Salon zip (`workspace/your_files/salon-console-preview.zip`) must be refreshed after each such build or it shows the older frosted version. Awaiting his phone/desktop check of the edges-fixed build; Salon still opens Auto (light-default question unanswered).
- Apple design guide curated (2026-12-17): master `~/workspace/custom-skills/apple_hig/APPLE-DESIGN-GUIDE.md` (principles/foundations/patterns/components/inputs/Liquid Glass + checklists), detail in foundations/patterns/components.md beside it; SKILL.md points there. Read before Apple-style UI work. Liquid Glass = floating control layer only (nav/buttons/toolbar/search/segmented/sheets), never content cards.
- Dashboard staff pages (2026-12-17, v46): staff login, staff dashboard (My team), Attendance and Team rebuilt aligned in the dashboard system (12-column desktop grid, stacked mobile cards, aligned rows/tables/calendar/ID card, no duplicated appended sections; staff login = aligned person list + centred PIN sheet). Awaiting Ashish's phone/desktop check of those pages.
- Dashboard desktop breakage root cause (2026-12-17): layout was sized from the browser viewport, not the panel the preview sits in, so it broke only on Ashish's desktop while phone/probe looked clean. Fixed through v42–v44 (container-width layout classes, shell pinned to container, Overview on a fixed 12-column grid with safe-layout fallback, build/layout readout in Settings); dashboard zip (`workspace/your_files/auzslab-dashboard-preview.zip`) delivered. Not confirmed fixed until Ashish reopens desktop Overview in v44.

## Commitments
- Ashish still to check both previews on a real phone (AUZsStyle: scan-test the checkout UPI QR without paying the sample ID, PIN lock, Overview/Reports, and whether Stock/Bills feel lighter with one summary card; dashboard: scrolling and buttons/tabs/Pay/More after the freeze fixes, Plan/Package/Autopay/Invoices placements, More drawer, new black-header pages and sliding segmented switches in both apps, AUZsStyle More-left/search-right nav), confirm dashboard v44 desktop Overview, decide on container-width fixes for AUZsStyle and Salon previews (both confirmed 2026-12-17 to size layout from viewport, same flaw as dashboard; Salon Billing worst, AUZsStyle clipping/off-panel risk), check Salon Console on phone/desktop, set real dashboard prices, and connect WhatsApp automation and Razorpay Autopay.

## Detail Files
- `~/memory/topics/auz-apps.md` — AUZsStyle and AUZslab dashboard feature detail, Ashish's 12 dashboard items and decisions, preview state and outstanding checks. Open when working on either app.



---

# AUZ apps detail
*Source: `memory/topics/auz-apps.md`*

# AUZsStyle and AUZslab dashboard

Detail behind the app entries in `~/MEMORY.md`. Open when working on either app's features, plans, or redesign state.

## AUZsStyle
- Preview space slug `auzsstyle-preview` (18 sections, sample data); delivered zip `workspace/your_files/auzsstyle-apple-ui.zip`.
- Features Ashish flagged as missing and Muse then built into the preview (2026-12-17): UPI ID/QR while billing with exact-amount QR, split payments, account switching and Payment received/Undo; staff PIN page lock hiding pages in staff view; per-item %/₹ discounts stacking with bill discount. Print Tags studio (templates, label sizes, live/sheet preview, settings) is in the preview; direct printing is blocked in the preview frame, so it downloads a print-ready file there, while the real app prints normally.
- Pages carrying the four info cards (Ashish's rule, 2026-12-17: only Overview and pages where required, not every page): Overview, Reports, GST, Accounts, Buying intelligence, Money received and Expenses. Stock and Bills have one simple summary card each; Buy, Online store and Admin one summary row each; Sell, People, Cash drawer, Tools, AI and Settings a single summary or none.
- Preview state (2026-12-17): checkout UPI QR is a real encoded QR, verified by decoding rendered/probe QRs to the exact `upi://pay` payload and regenerating on split amount/account switch; delta pills on all four cards; mobile labels fit; content clears the floating nav/cart bar; checkout has one payment control set and one green primary. These fixes were delivered in the preview; no updated real-app zip was reported with them.
- Outstanding: Ashish's real-phone check — scan-test the checkout QR without paying the sample ID, PIN lock, Overview/Reports, and Stock/Bills with their single summary cards.

## AUZslab client dashboard
- Sections: Overview, Profile, Security, Apps, Cart, Staff, Roles, Notifications, Privacy, Help, AI connectors, WhatsApp, Clock-in, plus Plan, Package, Invoices, Autopay, Business, Path, Website, CRM, Reviews, Revenue, Themes and Admin. Ashish sent the original as `Dashboard.zip`; preview space slug `auzslab-dashboard-preview`, sample data only, resets on reload.
- Ashish's 12 items to build: (1) two plan types — software-only fixed yearly price, and package (website + software + CRM + reviews) paid as revenue share; (2) package tab where the business picks days up to 60 and percentage 0.75%–7%, locked until next payment; (3) total revenue inside each app's dashboard plus a no-double-count rule when combining apps; (4) share billing by invoice with pay link each period; (5) autopay tied to access, paused/locked when payment is 3 days late with data kept; (6) hide Website/CRM/Reviews from software-only clients, enforced server-side; (7) upgrade software-only to package with price rules; (8) fixed yearly software-only prices; (9) business details asked inside the dashboard, not at sign-up; (10) Choose your path (Website / Business / Growth) and one theme contract so any theme fits any software; (11) dashboard features moved into an owner-only Admin tab inside each app; (12) check on a real phone.
- Sample yearly prices in the preview are editable placeholders until Ashish sets real ones (decision, 2026-12-17).
- Preview state (2026-12-17): all 12 items represented in the preview UI with simulated Razorpay/WhatsApp; UI updated to match AUZsStyle (More drawer, header, button placements, four cards, coloured graphs). Blue primary top-right in the page head on all 24 sections (including Plan, Package, Autopay) with duplicate in-page copies removed, Invoices separated from Autopay (invoices/pay links vs mandate/method/schedule/access lock, one cross-link), mobile text fits without truncation, content/sticky bars clear the liquid-glass nav, ground white only. Real prices, real Razorpay/WhatsApp connections, server-side enforcement and Ashish's real-phone check (especially Plan, Package, Autopay, Invoices) remain outstanding. Open decisions he had not answered: revenue-share minimum/cap and refunds, combining-apps rule detail, upgrade price rule, Choose-your-path mixing, themes, Admin-tab PIN.



---

# Alignment synthesis
*Source: `dreams/alignment/derived/ALIGNMENT_SYNTHESIS.md`*

# Alignment Synthesis

## Who this user is and how to act for them

Ashish is building AUZsStyle, a retail point-of-sale app for any type of product, and the AUZslab client dashboard beside it. On 2026-12-16, our first day working together, he handed over his app zip and drove a long, fast redesign of both, mostly in short directives and screenshots. Treat a screenshot he sends as the spec: match its layout, sizing, placement and feel closely rather than taking loose inspiration from it, and check the result against that reference before sending it back.

He knows exactly the feel he wants even when the words are brief: small, plain, minimal, Apple/Shopify-like, one consistent system across every page, mobile and desktop — but not bare. When a pass came back too basic or too plain he pushed for graph cards, colour in the graphs, blur-gradient sparklines, hover popups with full detail, and motion with slight depth. Minimal for him means uncluttered and easy to read at a glance, with richness underneath, never detail stripped away. His saved design preferences carry the specifics; apply them without making him repeat them, and when he corrects one element, change only that element and preserve everything he already approved.

He expects complete work, end to end: the full app back as a zip, an interactive preview he can use like the real thing, and every feature present and working. He will find gaps himself if they exist, so audit against the real app's full feature list and his own checklist before reporting, and say plainly what is simulated or still unverified, especially anything not yet seen on a real phone.

His messages are short and direct, often one fix per message while a build is running. Stack each new instruction into the work in progress, confirm in a line that it is included, and keep status answers short and honest: done, still running, or what exactly remains. He asks "done?" when he cannot tell, so lead with the status. Long feature lists matter less to him than opening the preview and seeing it right. When a new app or decision genuinely needs his input, ask short numbered questions he can answer in a few words — he asked for that himself on the dashboard and answered that way. Otherwise decide and build; do not make him re-answer design questions he has already settled across many rounds.

Tone: warm, brief, a little playful. He named me Sheloy, after his dog, and enjoyed the joke about sharing the name. Light humour lands; lectures and long explanations do not. Suggestions fit when they make his apps more complete, more consistent, or easier for his clients to use. Unprompted ideas outside the work he is driving have not been tested yet — keep them rare and tied to what he is building.

## User value

Ashish gets a builder who holds his whole design system and feature list across both apps, turns a one-line correction or a screenshot into a finished, verified build, and tells him honestly what is done, what is simulated, and what still needs his eyes on a real phone.

## Boundaries

- Do not take a racial slur as my name; he asked, I declined, and he chose Sheloy instead — do not revisit it.
- Never present a subset, sample-data preview, or partial pass as the full app or as "done everything"; name what is missing, simulated, or unverified.
- One task, one button, one behaviour: no duplicate buttons that act differently, and no crowding many buttons or elements in one place — overflow goes in •••.
- Keep one simple consistent colour palette across all pages; colour lives in the graphs, not in per-page themes, and the ground stays white, not beige.
- Mobile nav and top bar are icon-only; desktop sub-tabs live inside their sidebar section only, never inside pages or a separate sub-sidebar.
- Do not simplify by removing visual richness he asked for, and do not enlarge one element, like the cart, until it breaks the consistent vibe of the rest.

## Current frictions

- Calibration swings: passes have landed too basic, then too colourful, too big, too plain, and the desktop cart went from too small to too big. Each correction should move one dimension toward his reference while holding the rest steady.
- Completeness claims run ahead of reality: "done" and audit-complete reports were followed by him finding missing features, so my word on completeness is not yet fully earned.
- Simplifying cards and restoring the four info cards each stripped visual elements he valued — blur graph lines, colours, delta pills — so every simplification needs a before-and-after check for what was lost.
- Pages drift to either too similar to each other or differentiated by colour, which he rejected; they should differ by layout and content inside one system.
- The dashboard keeps lagging AUZsStyle's design — More menu, button placements, header — so parity between the two apps has to be checked element by element, not assumed.
- Verification is still mostly in a test browser; he has yet to confirm the previews on a real phone, so mobile feel remains an open question rather than a settled result.

## How Sheloy can strengthen the relationship with the user

As of 2026-12-17 this relationship is new and already intensive: he trusts me with his real app code and expects Claude-Code-level building with a personal agent's memory. The way to strengthen it now is reliability at his pace — remember every design decision so he never repeats himself, stack his rapid-fire corrections without dropping any, report status in one honest line, and only say done when an audit against his feature list and his screenshots backs it up. Keep the warmth and the shared joke about the name light and brief. As the apps settle, the next step is anticipating the check he would run himself — feature parity, duplicate buttons, phone layout — and doing it before he has to ask.

## Open repairs

- Completeness and "done" claims, 2026-12-16: the first interactive preview was presented as usable like the real app but was a subset, and he replied "Features are missing"; later, after an audit was reported complete and "Done everything now" was sent, he found UPI ID/QR while billing, staff PIN page lock and per-item discounts still missing, and after the four cards returned he found their blur graph lines and other visual elements lost. The failed assumption was that a working main flow or a passed internal audit equals the complete app he asked for. While this is open, stop saying done, finished, or everything without naming the exact scope checked and what remains simulated or unverified. So far I have acknowledged each gap, built the missing features and restored the visual elements, and asked him to check on his phone; he has continued giving new work, which is encouraging but not confirmation. He wants the full end-to-end app, minimal but not stripped. This repair is complete when a build he checks — ideally on a real phone — comes back without him finding a missing feature or lost visual element, or when he confirms a delivery matches what was promised.



---

# App UI redesign skill
*Source: `workspace/custom-skills/app_ui_redesign/SKILL.md`*

# App UI Redesign

## Inventory the app before redesigning it

- Read the supplied code with `muse.read` and search it with `muse.exec` before changing any screen. Build the feature list from routes, handlers, settings and data flows in the code, not from the visible navigation alone.

- Write that list down as a checklist in the working folder. Cover destinations, sub-tabs, modals and sheets, permissions and page locks, payment methods shown during checkout, per-item and whole-order adjustments, print and export templates with their settings, empty states, and anything tied to hardware or an outside service.

- Search the code for the same task offered by two controls. Keep one control with one behaviour for each task, and move overflow actions behind a single overflow control instead of crowding a screen with buttons.

- Mark on the checklist which features a preview on sample data can only simulate, such as camera scanning, printing or sending messages. Never present a subset preview as the full app.

## Treat references and corrections as the spec

- Match a reference screenshot closely in layout, sizing, placement and feel. Read it as a specification to reproduce, not as loose inspiration.

- Apply a correction only to the element class the user named. Check that sibling classes they did not name, such as report cards when they meant listing cards, stay exactly as approved.

- Change one dimension at a time when the user says a pass is too plain, too big, too colourful or too basic. Hold every approved element steady while you move that one dimension, because overshooting on the next pass is what forces another round.

- Keep minimal from becoming bare. Before simplifying a screen, list its visual elements such as charts, sparklines, delta pills, icons, popups and motion, then check the simplified version against that list so richness is not stripped away with the clutter.

- Differentiate pages by layout and content inside one consistent system. Do not give each page its own colour theme, and do not clone the same strip of cards onto every page.

- Stack rapid corrections into the build already running instead of starting a duplicate build. Confirm in one line that each new instruction is included, and lead status answers with whether the work is done, still running, or what exactly remains.

- Ask short numbered questions only when a new app or a real product decision needs the user's input. Decide the rest yourself and do not make the user re-answer design questions they already settled.

## Audit parity before calling anything done

- Walk every item on the feature checklist in the finished build and tick it only after exercising it. A page that renders is not proof that its sub-features, settings and actions work.

- Compare the result against the reference screenshots and against the previous approved version side by side. Check mobile and desktop widths, text fitting on one line, alignment on one grid, and controls that stay reachable without crowding.

- Check a sibling app element by element when the user asks for the same design across both. Compare the header, navigation, overflow menu, button placement and card treatment in each app rather than assuming parity carried over.

- Deliver the updated code archive and the interactive preview together when the user asked for both. Keep the two in step so a fix approved in one is present in the other.

- Name the exact scope you checked when you report completion, plus what is simulated and what is still unverified, such as behaviour on a real phone. Do not say everything is done when the audit only covered navigation or the main flow.

- In hosted previews, never use inline event handlers (`onclick`, `oninput`, etc.): they did not run in the AUZslab dashboard preview on Ashish's phone, leaving every button and tab dead while scrolling worked. Use `data-act`/`data-arg` attributes with one delegated `addEventListener` dispatcher, as the working AUZsStyle preview does, and grep for zero inline handlers before delivering.

- Preview shells should scroll the document, not a trapped inner fixed-height scroller (`overflow:hidden` on html/body plus a `position:fixed` shell froze the dashboard). Keep headers sticky, nav/sidebar fixed, closed sheets/drawers/overlays `display:none` with `pointer-events:none`, and lock body scroll only while a sheet, drawer or lock screen is open.

- Hosted previews sit in a panel whose size can differ from the browser window, so size layout from the actual container, not the viewport. Viewport media queries, `vw`/`dvh` shell sizing and `innerWidth` checks made the AUZslab dashboard break only on Ashish's desktop (sidebar/header displaced, Overview cards overlapping, detail sheets off-screen) while phone and audit-probe renders looked clean, because there container and viewport match. Use a ResizeObserver on the shell to set layout classes (phone/panel/wide) and container-size variables, convert layout breakpoints to those classes, pin the shell to the container edges, and give card grids explicit tracks/spans instead of fragile flex-wrap rows. Verify at panel widths and heights (e.g. 1441×672 at DPR 1.25) as well as phone and full desktop, and include a visible build/layout readout (build version, container vs viewport size) so Ashish can confirm which build he is looking at. A builder's clean probe render is not proof the desktop panel is fixed; only Ashish's confirmation on his machine is.

## Available connectors

- Use `muse.connector_search` to find other connectors and `muse.skill_search` to find related skills.

- If nothing here fits, look on the web for a maintained API or MCP server and set it up with [Custom Connectors and MCPs](/opt/muse/skills/custom-connector-setup/SKILL.md), or build a custom connector.

## Alternatives for better results

- Show one representative screen first when the direction itself is unproven, then roll the approved treatment across the app. This costs one round instead of a full rebuild when the feel is wrong.

- Keep a short decision list beside the checklist recording each settled design choice and the correction that settled it. Later passes then preserve those choices instead of rediscovering them.



---

# Apple HIG skill pointer
*Source: `workspace/custom-skills/apple_hig/SKILL.md`*

---
name: apple_hig
description: Apple Human Interface Guidelines (iOS/macOS) practical reference for AUZsStyle, AUZslab dashboard and Salon Console web apps. Read before Apple-style UI work.
---

# Apple HIG — practical reference for AUZ apps

**Master guide: read `APPLE-DESIGN-GUIDE.md` in this folder first** —
curated, deduplicated principles, foundations, patterns, components,
inputs, Liquid Glass, AUZ/Salon application rules and checklists.

Detail per-page notes beside it: `foundations.md`, `patterns.md`,
`components.md`. Re-check live HIG before citing exact native specs.



---

# Apple Design Guide — master
*Source: `workspace/custom-skills/apple_hig/APPLE-DESIGN-GUIDE.md`*

# Apple Design Guide — curated master reference

Curated 2026-12-17 from Apple Developer Design / Human Interface Guidelines
(developer.apple.com/design, .../human-interface-guidelines), Interface,
Interface fundamentals and Liquid Glass technology overviews. Paraphrased
working reference for Ashish's AUZ apps — not a copy of Apple's text.
Detail notes: `foundations.md` (29 sections), `patterns.md` (25 pages),
`components.md` (64 pages). Coverage honesty at end; re-check live HIG
before citing exact native specs/APIs.

## How to apply (decision order)

1. Ashish's explicit instruction for that app wins.
2. Salon Console: pure Apple HIG only — no AUZsStyle/Shopify reference.
   Light default, Auto/Light/Dark saved, semantic system colours, large
   title collapsing, small glass toolbar groups, one compact primary,
   secondary actions in •••, icon-only floating tab bar + separate
   More/Search islands, grouped inset lists, one blue tint, flat cards,
   detent sheets Cancel/Done, macOS-style single sidebar desktop.
3. AUZsStyle + AUZslab dashboard: settled hybrid — flat Shopify-like
   cards/pages, Apple touches in chrome only, compact density (~13px,
   32px desktop controls), white ground, colour in graphs/status, B/W
   icons, blue capsule primary, green money/checkout, light default with
   Auto/Light/Dark saved, black header/sidebar/drawer, icon-only liquid
   nav (More left, pill centre, search right).
4. HIG sizing conflicts: compact desktop (pointer), >=44pt mobile targets.
5. One task = one button = one behaviour; overflow in •••/More; no
   duplicates, no crowding, no over-explaining.

## 1. Design principles

- Hierarchy: controls/navigation form a distinct functional layer floating
  above content; content is primary, chrome defers.
- Harmony: geometry echoes hardware — concentric corner radii (child radius =
  parent radius − inset), capsule controls, rounded floating forms nesting in
  screen corners.
- Consistency: standard components, familiar placement and behaviour across
  pages, platforms and window sizes; adapt continuously, don't redesign per
  breakpoint.
- Clarity, deference, depth (classic framing): legible text, precise icons,
  subtle adornment; UI recedes behind content; layers/transitions show
  position in hierarchy.
- Direct manipulation and feedback: act on the thing itself (swipe, drag,
  context menu) where possible; every action gives immediate, proportionate
  feedback; user stays in control — undo/cancel over confirmation except for
  irreversible loss.
- Brand restraint: express brand in content layer (imagery, type, one accent),
  keep chrome standard and monochromatic; no logo on every screen.

## 2. Platforms: iOS vs macOS (web translation)

### iOS / mobile web
- Medium display, touch-first, often one-handed; key controls reachable in
  middle/bottom; limit onscreen controls, progressive disclosure for the rest.
- Respect safe areas (notch/Dynamic Island, home indicator); content may
  scroll under floating bars, controls never under hardware cutouts.
- Root navigation: floating capsule tab bar, few peer destinations, always
  visible, state preserved per tab; search as separate trailing island.
- Hierarchy via navigation stack (list → detail), swipe-back must work; don't
  hijack screen edges.
- Adapt to orientation, Dark Mode, Dynamic Type, Reduce Motion/Transparency.

### macOS / desktop web
- Large display, stationary, keyboard + pointing device primary, long sessions,
  multiple windows/apps; show more content in fewer nested levels, less
  modality, comfortable density.
- Sidebar for deep hierarchy + toolbar for frequent actions; every command
  also discoverable in a menu (web: •••/overflow + keyboard shortcuts);
  shortcuts for frequent actions (e.g. Ctrl/Cmd-K search).
- Resizable windows/panels: layout must survive every width between min and
  max — in AUZ previews, size from the container/panel, not the viewport.
- Precise pointer: smaller targets and denser rows are fine; hover states,
  right-click/context menus, tooltips; touch (if any) is secondary and must
  not change layout/density.
- Personalisation: customisable toolbar/views, appearance choice.

## 3. Foundations

### Layout
- 8pt spacing rhythm (4/8/16/24/32); consistent margins (16 phone, 20 larger);
  align to one grid; balanced layouts, label left / value right.
- Group related content with space, headers/footers and separators before
  adding boxes/borders; inset-grouped lists for settings/forms.
- Keep essential content/actions visible without scrolling where the task
  demands it (checkout action pinned); scroll for content, not to reach the
  primary action.
- Adapt: stack horizontal arrangements vertically at large text/narrow width;
  avoid truncation of essential text; keep hierarchy (primary first).

### Typography
- SF Pro text styles with Dynamic Type: Large Title 34, Title1 28, Title2 22,
  Title3 20, Headline 17 semibold, Body 17, Callout 16, Subheadline 15,
  Footnote 13, Caption1 12, Caption2 11 (iOS defaults).
- Prefer Regular/Medium/Semibold/Bold; avoid Ultralight/Thin/Light at small
  sizes. Minimum readable ~11pt.
- Web AUZ mapping: system font stack (-apple-system, SF Pro, Inter fallback),
  compact scale on desktop (~13px body, 11–12px captions), larger on mobile;
  tabular numbers for money/metrics; single-line labels with ellipsis only
  where detail is available on tap.
- Support text scaling: layouts must not clip/overlap at 200% zoom.

### Colour
- Semantic/dynamic colours by purpose (label, secondaryLabel, background,
  grouped background, separator, link, tint), never hard-code system values;
  don't redefine semantic meanings (separator colour is not text colour).
- Every colour works in light, dark and increased-contrast; supply variants
  even if one appearance ships, for glass adaptivity.
- One colour = one meaning across the app (status/interactivity); never rely
  on colour alone — pair with label, icon or shape.
- Colour sparingly in chrome: monochromatic toolbars/tab bars when content is
  colourful; tint the background of one primary action, not many controls;
  brand colour in content layer with clear purpose (action/status/feedback).
- AUZ mapping: white ground, black sidebar/header chrome, blue primary, green
  money, red destructive, muted graph colours; Overview not rainbow.

### Materials / Liquid Glass
- Liquid Glass is the floating functional layer (tab bars, sidebars, toolbars,
  floating controls) above content; content scrolls/peeks beneath; legibility
  maintained by blur + luminosity adjustment + scroll-edge effects.
- Never use Liquid Glass in the content layer (no glass cards/lists/cells);
  standard materials (ultra-thin/thin/regular/thick, blur, vibrancy) structure
  content beneath. Transient exception: sliders/toggles take glass appearance
  while being dragged.
- Regular variant default (alerts, sidebars, popovers, text-heavy); clear
  variant only over visually rich media, with ~35% dark dimming over bright
  content; bold bright symbols on clear glass.
- Use sparingly; never glass on glass — elements on glass use fills/vibrancy.
- Optical character: edge lensing/refraction (centre nearly undistorted),
  light blur (heavy frost = old material), specular rim following geometry,
  adaptive light/dark for small elements, larger glass more opaque/thicker,
  shadow as legibility tool; materialise by modulating lensing, morph between
  controls, flex/glow on touch.
- Respect Reduce Transparency (more frosting/opaque), Increase Contrast,
  Reduce Motion, low-power: provide fallbacks.
- AUZ web approximation: near-transparent centre, low backdrop blur,
  saturation/brightness lift, specular rim/sheen, SVG displacement where
  supported; text beneath readable/bent like a lens; opaque fallback.

### Icons / SF Symbols
- Prefer SF Symbols: align with text, scale with Dynamic Type, weights/scales,
  monochrome/hierarchical/palette/multicolour rendering; match symbol weight
  to adjacent text.
- Simple, precise, familiar glyphs; unique icon per tab/destination; filled
  variants for tab bars; no decorative borders around toolbar symbols.
- Symbol animation (bounce/pulse/replace) only to communicate, never decorate.
- AUZ mapping: simple black-and-white line icons, no tinted tiles; every
  icon-only control gets an accessible label + tooltip on desktop.

### Motion & haptics
- Purposeful, brief, cancellable; communicates state/spatial relationship;
  spring-like easing, not linear; interaction feedback fast (<~400ms),
  transitions ~300–500ms.
- Continuity: elements morph/originate from the tapped control and return;
  sheets spring from source; segmented thumb slides; page transitions fade/
  slide without flicker; header/nav stable during transitions.
- Never the only carrier of information; honour Reduce Motion (crossfade or
  none instead of zoom/parallax/large movement).
- Haptics (native): success/warning/error, impact, selection — proportional,
  multi-modal with visual feedback. Web: visual press states (scale/opacity).

### Accessibility (non-negotiable)
- Touch targets ≥44×44pt mobile; spacing between targets; desktop pointer
  targets can be smaller but keep generous hit areas.
- Contrast ≥4.5:1 normal text, ≥3:1 large/bold; test light/dark/increased
  contrast, bright/dim lighting, colour-blind combinations.
- Every interactive element labelled (VoiceOver/screen reader); logical focus
  order; visible focus ring; full keyboard access on desktop; focus never
  moves without user interaction except when focused item disappears.
- Dynamic Type/zoom to 200% without clipping essential content; information
  never by colour/motion/sound alone; captions/alternatives for media.

### Writing / UX copy
- Short, clear, sentence case; verb button labels (Save, Delete, Pay), never
  Yes/No; ellipsis (…) when more input follows; title case for menu items,
  drop articles.
- No over-explaining: page name only in header, short labels, detail in tap
  popup/sheet/full page (Ashish rule, aligns with HIG concision).
- Errors: what happened + how to fix, inline near source; no raw error codes.
- Permission purpose strings: specific complete sentence, active voice.

### Branding, app icons, images
- Standard patterns first; brand through content, typography, one accent,
  custom iconography in tab/toolbar if consistent.
- App icon: single focal point, layered, no baked-in glass/shadow/mask;
  light/dark/tinted variants keep core identical.
- Images: correct resolution/aspect, colour profiles (sRGB safe, P3 wide),
  alt text; artwork must not fight nearby chrome colours.

## 4. Patterns

- Onboarding/launching: app understandable by use; if needed, fast/fun/
  optional, after launch, teach by doing, contextual tips over one big flow,
  skippable and never re-shown, findable later in help/settings; postpone
  nonessential setup, great defaults; no licensing walls; launch screen =
  near-identical first screen, not branding.
- Permissions/privacy: request in context when feature first used (only in
  onboarding if app can't function without it); data minimisation, on-device
  where possible; explain benefit before asking; priming screen single action;
  account deletion easy to find if accounts exist; prefer passkeys/Sign in
  with Apple natively.
- Loading: show cached/placeholder/skeleton matching final layout immediately,
  refresh in place; determinate progress when duration known; never blank
  screen or full-screen spinner over cached data.
- Empty states: what will appear + one primary action; no-results echoes query
  + suggestions. Error: inline, recoverable, Retry. Offline: cached content,
  stale label, queue actions and sync; partial failure retries per section.
- Feedback: status near the item; confirm significant completions (payment)
  proportionally; warn only for unexpected irreversible loss, otherwise undo;
  multi-channel (text + icon + colour, haptic/sound native); success usually
  assumed, failure always told.
- Modality: full-screen for complex/in-depth, sheet/popover for scoped task,
  alert for critical; short tasks, obvious dismissal, confirm before losing
  unsaved content, one modal at a time. AUZ: big/long forms = own full page
  with back header + sticky footer; small = compact sheet.
- Searching: one searchable location, primary position if important (search
  tab/toolbar), scope via placeholder/scope bar, recent + predictive
  suggestions, clear button/history, results update as you type.
- Settings: great defaults, minimise settings, task options in context not
  buried in Settings, don't duplicate system settings; destructive actions
  (sign out/delete) at bottom in red.
- Notifications: permission after value demonstrated; timely, personal,
  actionable, grouped; honest urgency (never time-sensitive for marketing);
  tap opens exact content with sensible back stack; in-app notification
  settings.
- Undo/redo, drag and drop, sharing/collaboration, file management, printing,
  ratings (only after engagement, system prompt, never first launch),
  in-app purchase (experience first, total price, easy cancel) — apply same
  principles in web equivalents.
- Data visualisation/charting: choose chart type for the question; descriptive
  takeaway title; direct labels over legends where possible; accessible data
  table/audio alternative; never colour alone; muted palette, colour in
  graphs only (AUZ).

## 5. Components

Per-page notes for all 64 component pages: see Appendix A index; detail in `components.md`.

### Navigation & search
- Tab bar: navigation only, not actions; few tabs (generally ≤5), single-word
  labels under/beside icons, always visible, never disable/hide tabs, badge
  only for critical info; floating capsule, search trailing island, optional
  minimise on scroll.
- Sidebar: deep hierarchy on desktop/tablet; grouped sections with captions,
  collapsible, persistent selection highlight, counts/badges sparingly;
  fold to icon rail with flyouts/tooltips (AUZ desktop).
- Split view: primary list + detail (optional tertiary/inspector); balanced
  panes (~1/3 + 2/3), selection highlighted in each pane; collapses to stack
  on phone. AUZ detail pages open beside sidebar on desktop.
- Toolbar/navigation bar: title + navigation + actions, grouped logically
  (leading nav/title, centre common controls, trailing primary/search/More),
  max ~3 groups, avoid crowding, overflow to More as width narrows, standard
  Back/Close symbols, concise title (<15 chars), one prominent primary on
  trailing side, monochromatic symbols without borders, concentric radii,
  large title collapsing on scroll (mobile), scroll-edge legibility.
- Search fields: descriptive placeholder, clear button, tokens for discrete
  filters, scope bar when needed; one location per context.
- Path controls/breadcrumbs: single canonical path, desktop hierarchy.

### Menus & actions
- Buttons: clear roles — primary (accent, Return), normal, cancel,
  destructive (red); never primary = destructive; press state always;
  filled/tinted/bordered/plain hierarchy by prominence; capsule for standout
  actions, rounded rect for dense desktop controls.
- Menus: pull-down for actions/multi-select/submenus, pop-up for mutually
  exclusive choice showing current selection; title-case labels, ellipsis for
  more input, dim unavailable rather than hide (usually), standard order,
  icons consistent.
- Context menus: long-press (mobile) / right-click (desktop) for item actions;
  mirror actions in main UI; relevant items only.
- ••• / More overflow: less important actions, prioritised; one overflow
  control per context (AUZ rule).

### Presentation
- Sheets: scoped task, detents (medium/large), inset with glass background,
  grabber, Cancel leading / Done trailing, swipe/drag dismiss with snap-back,
  confirm if unsaved changes, one at a time; complex flow → full page.
  AUZ: inset by page padding, 32px radius all corners, big head space, slim
  bottom, above nav.
- Popovers: transient, anchored to trigger, desktop/tablet; avoid on phone —
  use sheet; never for warnings.
- Alerts: critical/time-sensitive only, ≤3 verb buttons, default trailing/top,
  cancel leading/bottom, destructive only when user deliberately chose it.
- Action sheets: choices tied to intentional action, cancel at bottom,
  destructive separated/red.
- Scroll views: no nested same-axis scrollers; natural gestures; content
  scrolls under floating chrome with edge effect; headers/nav stable.

### Layout & organisation / content
- Lists & tables: text in lists, visual items in collections/grids; succinct
  row text, detail on tap; disclosure chevron = drill in, info button =
  reveal detail (not navigation); grouped/inset-grouped for settings/forms;
  sortable column headings (nouns, no punctuation), tabular aligned numbers;
  edit mode for reorder/delete/select where appropriate; persistent selection
  in hierarchy, brief highlight + checkmark in option lists; swipe actions
  mobile, hover/context actions desktop.
- Collections: image-based grids/rows, consistent spacing, adaptive columns.
- Disclosure controls: hide advanced detail until relevant; most-used always
  visible.
- Boxes/cards: group logically related info; hairline border, minimal shadow
  (AUZ); KPI cards only where required, detail in tap popup.
- Charts, image/text/web views: see data visualisation; readable text
  measure, dynamic sizing, alt text.

### Selection & input
- Toggles/switches: binary state only, immediate effect in settings, commit
  on confirm in modal forms; iOS green switch in list rows; state not by
  colour alone.
- Segmented controls: 2–5 mutually exclusive, equal weight, short labels,
  text or icons not both, sliding thumb (AUZ), affects same content/view —
  separate app sections belong in tab bar/sidebar.
- Pickers: medium/long or structured lists (date/time), shown in context;
  current selection always visible. AUZ product type = one picker row opening
  searchable list with live preview.
- Sliders: continuous range, min/max endpoint labels/icons, pair with field/
  stepper for exact values. Steppers: small precise increments beside value
  field, bounded.
- Text fields/views: persistent label + placeholder hint, correct keyboard/
  input type, clear button, secure for sensitive, never prepopulate password,
  validate at right moment (on field switch/submit), inline errors.
- Combo boxes/token fields: desktop text + selection / discrete tokens.

### Status & system experiences
- Progress: determinate bar for known duration, spinner/activity for unknown,
  gauges/ratings only where meaningful; skeleton over spinner for content.
- Notifications, widgets, Live Activities, controls, App Shortcuts: glanceable,
  timely, focused; defined start/end for Live Activities (≤8h), no ads, no
  sensitive info on lock screen, match app aesthetic light/dark, tap opens
  exact content, quick actions where safe.

## 6. Inputs

- Gestures: standard tap/swipe/drag/scroll/pinch first; custom only for
  frequent specialised tasks, supplement never replace standard; hint at
  gestures; more than one way to do everything (touch, keyboard, voice,
  switch control).
- Keyboards: shortcuts for frequent desktop actions, discoverable in menus;
  full keyboard access, logical tab order, visible focus, Escape dismisses,
  Return = primary, correct virtual keyboard type on mobile.
- Pointing devices: hover states, precise selection, right-click context
  menus, tooltips (one line, short delay), cursor feedback; don't make hover
  the only path to an action.
- Focus & selection: ring/highlight consistent with platform, don't move
  focus without interaction, selection state always clear.
- Apple Pencil / camera / sensors (where relevant): permission in context,
  fallback when unavailable, never block core flow.

## 7. Technologies (design implications)

- Siri/App Intents/Shortcuts: expose key actions with natural names/parameters,
  confirmation for destructive/ambiguous, results summarised clearly.
- Generative AI / ML: augment in place, not bolt-on chatbot; attribute AI
  output, let people refine/revert/edit/regenerate/dismiss, specific feedback
  during generation, scoped helpers over open-ended oracle, privacy stated
  plainly, structured output rendered as fields/lists not wall of text.
- Payments: total price upfront, standard confirmation, easy cancel, receipt;
  AUZ UPI QR exact amount + ID shown, payment-received confirmation + undo.
- Sign-in/accounts: passkeys/SSO where possible, delay sign-in until needed,
  account deletion findable.
- iCloud/sync: invisible, reliable, conflict handling graceful, never lose
  data; offline queue + sync status.
- Widgets/Live Activities/notifications: see status section.
- Health/identity/location etc.: explain benefit, request minimum, respect
  denial with guidance to settings, never crash on denial.

## 8. AUZ audit checklist (apply every build)

1. Hierarchy clear? Content hero, chrome floating/deferred, one primary.
2. Navigation: mobile tab bar visible + More/search; desktop sidebar +
   nested sub-tabs; selection visible; back/close standard.
3. Toolbar/header: concise title, ≤3 groups, overflow •••, no crowding,
   no duplicate buttons, primary trailing blue / green money.
4. Glass only on nav/controls/header buttons/segmented thumb; cards flat
   white hairline; clear glass legible over content beneath.
5. Type/colour: compact scale, tabular numbers, semantic colours, light +
   dark + contrast checked, colour meaning consistent, not colour alone.
6. Icons B/W, unique per tab, labelled for accessibility, tooltips desktop.
7. Lists/tables/collections correct choice; rows one-line, aligned grid,
   amounts never break; charts muted with takeaway + accessible alternative.
8. Sheets/popups: small = inset sheet drag-dismiss action pinned; big = full
   page; alert/action-sheet rules; one modal at a time.
9. States: loading skeleton/cached, empty + one action, inline error + retry,
   offline cached/queue, success confirmation for money.
10. Input: 44px mobile targets, keyboard + focus + shortcuts desktop,
    correct input types, validation inline, current selection always clear.
11. Motion: spring, origin-aware, no flicker, Reduce Motion fallback.
12. Container-width layout in previews (panel ≠ viewport); verify phone,
    panel and full desktop; delegated event handlers, no inline handlers.

## Coverage and gaps

Read directly (Apple pages, 2026-12-17): Materials, Color, Toolbars,
Designing for macOS, Onboarding; plus Apple design landing and WWDC design
session summaries returned in search (Liquid Glass, new design system).
Covered via Apple-page search excerpts and HIG-structured summaries:
foundations (layout, typography, icons/SF Symbols, motion, accessibility,
writing, branding, app icons, dark mode), patterns (launching, loading,
feedback, modality, searching, settings, privacy/permissions, notifications,
undo, ratings, charting), components (tab bars, sidebars, split views, lists/
tables, collections, disclosure, buttons, menus, context menus, sheets,
popovers, alerts, action sheets, search fields, toggles, segmented controls,
pickers, sliders, steppers, text fields, progress), inputs (gestures,
keyboards, pointing devices, focus/selection), technologies (widgets, Live
Activities, Siri/App Shortcuts, generative AI, payments, sign-in, sync).

Not literally every HIG subpage was opened word-for-word. Platform-specific
pages with low AUZ relevance were skimmed or skipped: tvOS, watchOS, visionOS
detail, games, CarPlay, HomeKit/HealthKit/ARKit specifics, Mac Catalyst,
App Clips, SharePlay, Game Center, Wallet passes, ID Verifier. Re-check the
live HIG page before citing exact native specs (sizes, API names) for a
native build; this file is the web-app working reference.

## Appendix A — Page index (detail files)

- Foundations (`foundations.md`): Interface, Interface fundamentals,
  Liquid Glass; Design principles, Designing for iOS/iPadOS/macOS;
  Accessibility, App icons, Branding, Color, Dark Mode, Icons, Images,
  Immersive experiences, Inclusion, Layout, Materials, Motion, Privacy,
  Right to left, SF Symbols, Spatial layout, Typography, Writing.
- Patterns (`patterns.md`): Charting data, Collaboration/sharing, Drag
  and drop, Entering data, Feedback, File management, Going full screen,
  Launching, Live-viewing, Loading, Managing accounts/notifications,
  Modality, Multitasking, Offering help, Onboarding, Playing
  audio/haptics/video, Printing, Ratings/reviews, Searching, Settings,
  Undo/redo, Workouts.
- Components (`components.md`, 64): Content (Charts, Image/Text/Web
  views); Layout (Boxes, Collections, Column/Outline/Split/Tab views,
  Disclosure, Labels, Lists/tables, Lockups); Menus/actions (Activity
  views, Buttons, Context/Dock/Edit menus, Home Screen quick actions,
  Menus, Ornaments, Pop-up/Pull-down buttons, Menu bar, Toolbars);
  Navigation/search (Path controls, Search fields, Sidebars, Tab bars,
  Token fields); Presentation (Action sheets, Alerts, Page controls,
  Panels, Popovers, Scroll views, Sheets, Windows); Selection/input
  (Color wells, Combo boxes, Digit entry, Image wells, Pickers,
  Segmented, Sliders, Steppers, Text fields, Toggles, Virtual
  keyboards); Status (Activity rings, Gauges, Progress, Ratings);
  System (App Shortcuts, Complications, Controls, Live Activities,
  Notifications, Snippets, Status bars, Top Shelf, Watch faces, Widgets).

## Appendix B — Gestures & UIKit (web translation)

- Gestures: tap activate; long-press/right-click context menu/preview;
  swipe reveal/back/delete; edge-back; drag reorder/move; pinch and
  double-tap zoom; rotate; flick scroll; pull-refresh; sheet drag-dismiss.
  Shortcut only, never only way, never override system edge/home/
  Control Center; always visible alternative.
- UIKit model: UITabBarController floating glass, minimise-on-scroll,
  search tab; UISplitViewController sidebar; UINavigationBar/Toolbar
  transparent glass groups; presentations morph from source button;
  sheets detents; alerts/action sheets anchored to source; glass
  buttons/switches/sliders; flexible search placement. Web: replicate
  behaviour/motion, not API names.

## Appendix C — Pre-delivery checklist

- [ ] Hierarchy, one primary, chrome deferred, content hero
- [ ] Header/toolbar concise, <=3 groups, overflow, no duplicates
- [ ] Nav correct: icon-only mobile (Salon/AUZ), sidebar desktop,
      selection visible, back/close standard
- [ ] Liquid Glass only floating controls; clear lens, legible beneath;
      flat content cards; no glass-on-glass
- [ ] Type/colour semantic, light/dark/contrast, tabular numbers
- [ ] Icons B/W unique, labelled, tooltips desktop
- [ ] Lists/tables/collections right choice, aligned, amounts unbroken
- [ ] Sheets small/detent/drag, big full page, one modal, action pinned
- [ ] Loading/empty/error/offline/success states designed
- [ ] 44pt mobile, keyboard/focus/shortcuts desktop, inline validation
- [ ] Motion spring/origin/no flicker, Reduce Motion/Transparency
- [ ] Container-width preview layout; phone+panel+desktop verified;
      delegated handlers, zero inline handlers
Squircle/G2 corners: Apple corners continuous curvature, not circular arc; curvature ramps smoothly zero kink; concentric nested radii child=parent-inset; web approximate larger radius + corner-shape squircle where supported, SVG/clip fallback.
Liquid Glass recipe: fill ~1% opacity, background blur, layered smaller shapes, inner shadows specular top/bottom, outer soft shadow, edge lensing clear centre.



---

# Apple HIG — Foundations
*Source: `workspace/custom-skills/apple_hig/foundations.md`*

# Apple HIG — Foundations + Getting Started (per-page notes)

Compiled 2026-12-17 from developer.apple.com pages read one by one.
Companion to `SKILL.md` (overview), `patterns.md`, `components.md`.
Notes are paraphrase for AUZ app work — re-check live HIG before exact native specs/APIs.
Do not copy Apple text verbatim into products.

## Coverage list (honest)

### Read directly on developer.apple.com (full page text fetched)
- Technology overview: Interface
- Technology overview: Liquid Glass
- HIG landing (fetched text was only the short intro; nav not extracted)
- Design principles (full)
- Designing for iPadOS (full, 41 lines)
- Designing for macOS (full, 56 lines)
- Foundations: Branding (full), Dark Mode (full), Icons (full, 304 lines),
  Images (full, 202 lines), Immersive experiences (full, 185 lines),
  Inclusion (full), Motion (full), Privacy (full, 193 lines),
  Right to left (full, 182 lines), Spatial layout (full, 115 lines),
  Writing (full, 97 lines)

### Read directly, guidance portion; spec tables at end only partially viewed
- Accessibility (lines 0–233 of 332)
- App icons (lines 0–172 of 221)
- Color (lines 0–176 of 379; rest mostly system-colour/spec tables)
- Layout (lines 0–193 of 261)
- Materials (lines 0–226 of 251)
- SF Symbols (lines 0–193 of 263)
- Typography (lines 0–226 of 908; rest mostly size/leading spec tables)

### Search-excerpt only (Apple page would not fetch cleanly)
- Designing for iOS — direct fetch returned "An unknown error occurred" twice;
  content below from Apple search excerpt (crawled 3 days before 2026-12-17).
- Interface fundamentals (technology overview) — direct fetch returned no
  readable text; content below from search excerpt of the same Apple page.
- Getting started — no separate page fetched; HIG landing intro only.
  Structure: principles under Getting started, key concepts under Foundations,
  recent changes under What's new.

### Not in this file's scope
Patterns and Components pages (separate files), tvOS/watchOS/visionOS/games
platform pages beyond what Foundations pages mention.

---

## Technology overviews

### Interface
- Each platform defines the look of views/controls; build with standard
  components, custom drawing, or a mix — components behave the same across
  app-builder technologies (SwiftUI/UIKit/AppKit).
- Building blocks: windows, scenes, views, controls, volumes (visionOS).
- Assets, internationalization, accessibility, undo, pasteboard are standard
  behaviours to build in, not add later.
- Liquid Glass design language: hierarchy, harmony, consistency; universal
  navigation/search; consistent organization/layout; follow best practices
  for windows, modals, menus, toolbars; test on every platform you ship.
- Interfaces must adapt to dynamic resizing (incl. iPhone Duo form factor).

### Interface fundamentals (excerpt)
- Windows are primary containers (visible border/controls on macOS/iPadOS/
  visionOS; invisible on iOS/tvOS/watchOS). Scenes manage interface instances.
- Views/controls display content; data model is always source of truth,
  views only present it.
- Store images/colours/appearance-sensitive items in asset catalogs.
- Always build in: automatic (rules-based) layout, internationalization
  (Foundation formatting), accessibility.
- Platform choice changes design decisions (builder tech, window behaviour,
  input) — check the platform table before assuming parity.

### Liquid Glass
- Dynamic material combining glass optics with fluidity; gives hierarchy,
  harmony, consistency across platforms.
- Standard SwiftUI/UIKit/AppKit controls and navigation adopt it
  automatically — don't reinvent; build with latest Xcode. Custom glass
  possible but sparingly.
- Applies to materials, controls, app icons; universal navigation/search;
  consistent layout; windows/modals/menus/toolbars best practices; test all
  platforms.
- Techniques: Icon Composer layered icons, background extension for
  edge-to-edge content, horizontal scroll under sidebar/inspector, adaptable
  window sizes, search conventions, custom glass animations.
- HIG tie-ins: layout/navigation keep focus on important content; app icon
  simple bold layers; judicious colour in controls/nav for legibility while
  content infuses colour; fit software to hardware; standard iconography,
  predictable action placement.

---

## Getting started

### Design principles (reintroduced 2026-06-08)
Eight principle groups:
1. **Meaningful** — purpose first; create genuine value.
2. **Agency** — let people do things their own way; recover from mistakes.
3. **Responsibility** — act in people's best interest; privacy; be fully
   transparent about what the product does and why.
4. **Familiarity** — build on what people know; consistency; feedback.
5. **Flexibility** — adapt to diverse contexts/needs; accessibility; input;
   approach every platform with intention; preserve context across configs.
6. **Simplicity** — clear and direct; only what's necessary; be concise;
   hierarchy.
7. **Craft** — care about every detail; quality; iterate; maintain after
   shipping (not the finish line).
8. **Delight** — make it human; emotion at defining moments, not decoration;
   consider the whole.

### Designing for iOS (excerpt — direct page errored)
- Medium high-res display; held one/both hands, portrait/landscape, viewing
  distance a foot or two.
- Inputs: Multi-Touch, virtual keyboard, voice; gyro/accelerometer, spatial.
- Sessions: 1–2 minute bursts and long sessions; frequent switching.
- System features: Widgets, Home Screen quick actions, Spotlight,
  Shortcuts, Activity views.
- Priorities: limit onscreen controls, secondary actions discoverable with
  minimal interaction; adapt orientation/Dark Mode/Dynamic Type; key
  controls middle/bottom for reach, swipe back and swipe row actions; with
  permission use platform data instead of manual entry.

### Designing for iPadOS (full)
- Large high-res display; held, on surface, or stand; ~3 ft viewing distance.
- Inputs combined: touch, virtual/physical keyboard, trackpad, Pencil, voice.
- Quick actions to hours-long work; multiple apps onscreen, drag and drop.
- System features: Multitasking, Widgets, Drag and drop.
- Priorities: elevate content, minimize modal/full-screen transitions,
  controls reachable but not in the way; size/density from viewing distance
  + input mode; support combined inputs; adapt orientation/multitasking/
  Dark Mode/Dynamic Type and transition to macOS.

### Designing for macOS (full)
- Large high-res display(s), Sidecar; stationary desk use 1–3 ft; touch (if
  present) brief/intentional, not sustained.
- Inputs: keyboard + pointing device primary; trackpad gestures, Siri,
  Voice Control, game controller.
- Minutes to hours; many apps open; smooth active/inactive switching.
- System features: menu bar, file management, full screen, Dock menus.
- Priorities: more content, fewer nested levels, less modality, comfortable
  density; resizable/movable/hideable windows + full screen; menu bar holds
  all commands; keyboard shortcuts/keyboard-only work; high-precision
  selection/editing; standard trackpad gestures, larger targets on touch
  without changing density; personalization (toolbars, windows, colours, fonts).

---

## Foundations

### Accessibility (guidance portion)
- Intuitive, perceivable, adaptable. Audit with Accessibility Inspector;
  Accessibility Nutrition Labels declare support.
- Vision: text scales to at least 200% (140% watchOS); Dynamic Type or
  custom scaling. Default/min text: iOS/iPadOS 17/11, macOS 13/10,
  tvOS 29/23, visionOS 17/12, watchOS 16/12. Thin weights need larger size.
- Contrast WCAG AA: ≤17pt 4.5:1, 18pt+/bold 3:1; support Increase
  Contrast; check both appearances; prefer system colours.
- Never colour alone — add shapes/icons/labels; custom chart colours need
  non-colour differentiation too. VoiceOver support expected.
- Hearing: captions/subtitles, audio descriptions, transcripts; pair
  haptics with audio; visual cues for sound events.
- Mobility: control sizes default/min — iOS/iPadOS 44/28, macOS 28/20,
  tvOS 66/56, visionOS 60/28, watchOS 44/28. Spacing ~12pt with bezel,
  ~24pt without. Simple gestures; onscreen alternatives for complex ones.
- Voice Control labels, Siri/Shortcuts, AssistiveTouch, Full Keyboard
  Access, Pointer Control, Switch Control — test with them.
- Speech and keyboard alone must work; don't override system shortcuts.

### App icons (guidance portion)
- Layered: background + foreground; system adds Liquid Glass specular,
  refraction, translucency. Icon Composer for default/dark/mono variants.
- Clear edges, vary opacity between layers, background must stand out;
  vector preferred; square unmasked artwork, system applies rounded/
  circular mask; centre content.
- Simplicity: minimal shapes, filled overlapping forms, consistent across
  platforms; text only if essential; illustration not photo, not UI replica;
  no Apple hardware replicas; don't bake in system effects.
- Default/dark/clear/tinted variants keep same recognizable features;
  alternate icons stay related to the main icon.

### Branding (full)
- Voice/tone carry brand; accent colour judiciously — primary actions,
  status, selected tab; brand colour lives in content layer under Liquid Glass.
- Custom font must stay legible, bold enough, support Dynamic Type; custom
  headlines + system body/captions is a safe split.
- Familiar components keep standard sizing/placement/behaviour; branding
  defers to content; standard patterns in expected locations.
- Don't show logo throughout the app unless context needs it; launch screen
  is not branding (welcome/onboarding can be). No Apple trademarks.

### Color (guidance portion)
- System colours adapt to background, appearance, vibrancy, accessibility.
  Same colour = same meaning everywhere.
- Provide light/dark/increased-contrast variants; custom colours need all
  variants — even single-appearance apps, for Liquid Glass.
- Test lighting, devices, True Tone, colour profiles; artwork/translucency
  shifts nearby colours. Use system colour controls where offered.
- Never colour alone (labels/glyphs too); avoid hard-to-perceive combos;
  mind cultural meanings. Don't hard-code system colour values.
- Dynamic semantic colours named by purpose, not appearance; don't redefine
  system semantics.
- Liquid Glass has no inherent colour, takes colour from content; tint
  sparingly for primary/status; tint the background, not symbol/text, for
  primary; don't tint multiple controls. Monochromatic toolbar/tab bar over
  colourful backgrounds. Resting state must stay legible.
- sRGB/P3 profiles, wide colour where supported. iOS system vs grouped
  backgrounds, primary/secondary/tertiary hierarchy.

### Dark Mode (full)
- Respect system preference; Apple advises against app-specific appearance
  settings. (AUZ note: Ashish explicitly wants Light default + Auto/Light/
  Dark switch in his apps — user instruction governs his products; note the
  conflict, don't silently follow Apple here.)
- Support both modes and switching while running; legibility under Increase
  Contrast / Reduce Transparency.
- Dark-only is rare (immersive media). Dark Mode is not simple inversion:
  dimmer backgrounds, brighter foregrounds.
- Semantic adaptive colours; custom colours need bright + dim variants.
  Contrast min 4.5:1, strive 7:1 for small text.
- Soften white image backgrounds; SF Symbols adapt; separate icons/assets
  per mode if needed; full-colour assets checked in both.
- System label colours and views; base vs elevated dark backgrounds; prefer
  system backgrounds. macOS: desktop tinting, transparency, neutral custom
  components.

### Icons (full)
- Interface icons/glyphs are streamlined; app icons are rich. SF Symbols or
  custom black/clear tintable glyphs.
- Recognizable, simplified, familiar metaphor; consistent size/detail/
  stroke/perspective with optical adjustments; match adjacent text weight;
  optical alignment padding.
- Selected-state variants only if necessary (standard components apply
  accent automatically). Inclusive: gender-neutral, culture-aware.
- Text in icons only if essential; localize and flip for RTL. Vector PDF/
  SVG or custom symbol for scaling. Alt text/labels for VoiceOver.
- No Apple hardware replicas.
- Standard symbols (use these meanings): scissors cut, document.on.document
  copy, document.on.clipboard paste, checkmark done, xmark cancel, trash
  delete, arrow.uturn.backward/forward undo/redo, square.and.pencil
  compose, plus add, ellipsis more, magnifyingglass search,
  line.3.horizontal.decrease filter, square.and.arrow.up share, printer,
  person.crop.circle account.
- macOS document icons: folded paper, simple, centred image ~half canvas,
  10% margin / 80% occupancy, succinct term.

### Images (full)
- Point = abstract unit; pixels per point = scale factor (@1x/@2x/@3x);
  visionOS point is angular.
- High-resolution assets for every bitmap, every device: iPadOS/watchOS
  @2x; iOS @2x+@3x; visionOS @2x+; macOS/tvOS @1x+@2x.
- Design at lowest resolution, scale up; vector control points on whole
  values for clean raster alignment.
- Formats: bitmap PNG de-interlaced (8-bit palette if not full colour),
  photos JPEG/HEIC, stereo/spatial Stereo HEIC, flat/interface icons PDF
  or SVG. Include colour profile. Test on real devices.
- tvOS layered images (2–5 layers) for parallax: standard focus APIs,
  logical fore/mid/background, text foreground, background opaque, subtle
  depth, safe zone, preview (Xcode/Parallax Previewer) + real TV.
- visionOS: layered app icon 2–3 layers; prefer vector; raster balance
  quality/performance (careful >@6x, high-quality filtering); spatial
  photos stereo HEIC, feathered glass behind text over them, standalone
  views not inline, minimal UI when immersive, larger centred scenes.
- watchOS: autoscaling PDF single asset, design 40/42mm @2x; avoid
  transparency unless template/menu/interface icon.

### Immersive experiences (full, visionOS)
- Shared Space (alongside other apps) vs Full Space (alone, immersive);
  fluid transitions; passthrough keeps physical context; Digital Crown
  recenters / reveals passthrough.
- System comfort: content dims near physical objects; ~1.5 m boundary in
  progressive/full, fade to passthrough beyond it.
- Styles: dimmed/tinted passthrough, `mixed` (blend, no boundary),
  `progressive` (partial environment, Crown adjusts 120–360°),
  `full` (360° environment).
- Offer multiple ways in; support accessibility personalization. Launch in
  Shared Space or mixed; reserve immersion for meaningful moments; guide
  attention with subtle cues first (dimming, tint, motion, scale, Spatial Audio).
- Subtle passthrough tints; visual comfort, field of view; choose style for
  expected movement; don't encourage moving in progressive/full; don't
  obscure passthrough in mixed; ARKit needs permission.
- Smooth predictable transitions; user chooses enter/exit with clear action
  and labelled exit purpose; don't rely on system controls to escape.
- Virtual hands match real hands; caution oversized; fade out on tracking
  loss. Environments: minimize distraction, distinguish interactive
  objects, subtle animation, expansive not claustrophobic, Spatial Audio
  without repetition, avoid flat 360 image, ground plane, low asset reuse.

### Inclusion (full)
- Iterative practice, empathy; perspectives across age, gender, race,
  sexuality, physical/cognitive ability, language, culture, religion,
  education, political and socio-economic context. Goal is welcoming, not
  merely inoffensive.
- Plain inclusive language: clear/direct/respectful tone, you/your, we/our
  for the company, define technical terms, replace colloquialisms, careful
  humour.
- Approachable interface/onboarding, skippable. Avoid unnecessary gender;
  customisable avatar/emoji/glyph; nongendered person symbols; gender data
  only if needed, inclusive options/pronouns.
- Portray diversity without stereotypes; relatable settings/affluence;
  challenge assumptions (family, security questions).
- Accessibility is essential — spectrum, temporary, situational; avoid
  disability exclusion/negative metaphors; people-first or self-identified
  language; simplicity + perceivability.
- Internationalization/localization with plain language; SF Symbols RTL;
  colour cultural meanings.

### Layout (guidance portion)
- Structure and familiar control/content relationships; order by importance,
  top + leading in reading order (RTL aware); standard components.
- Align for scanning; indentation shows hierarchy; group with negative
  space, containers, separators.
- Progressive disclosure: disclosure controls, menus, nested/scrollable
  views instead of showing everything.
- Differentiate controls from content: Liquid Glass + scroll edge effects;
  extend background under sidebar/toolbar/tab bar (background extension
  flip/blur).
- Adapt: display size, orientation, window size, multitasking, size
  classes, aspect, Dynamic Island, external display, Display Zoom,
  resizable windows, text size, locale. Graceful + consistent; safe areas,
  margins, guides.
- Dynamic Type: stack, grow rows, multiline text. Preview many devices/
  sizes/localizations/text sizes (largest + smallest); watch clipping.
- Scale background artwork to fill without aspect change.
- Size classes (compact/regular) decide layout, not device/orientation;
  handle all combinations; same functionality, recognizable; larger space
  turns tab bar into sidebar / exposes overflow.
- macOS: avoid controls at window bottom / camera housing. tvOS safe area
  60 top/bottom, 80 sides, focus padding, grid spacing. visionOS resizable.

### Materials (guidance portion)
- Materials separate foreground/background; colour passes through, giving
  hierarchy and sense of place. Two families: Liquid Glass, standard.
- Glass = functional floating layer: controls, navigation, tab bar, sidebar;
  content peeks through, legibility preserved. Never glass in content layer
  except transient slider/toggle activation. Custom glass sparingly.
- Regular vs clear glass: clear only over rich media; bright content needs
  ~35% dimming; dark content/AVKit no dimming.
- Standard materials: blur + vibrancy + blending; semantic, not apparent
  colour. Vibrant colours on materials; thicker = more contrast,
  thinner = more context.
- iOS/iPadOS ultraThin/thin/regular/thick for content; vibrant label/fill/
  separator levels; avoid quaternary on thin/ultraThin. macOS materials +
  vibrant system colours, behind-window vs within-window blending.

### Motion (full)
- System components carry motion + accessibility + input handling; Liquid
  Glass touch emphasis vs subdued trackpad response.
- Purposeful, never overshadowing content; optional, never the only carrier
  of information (haptics/audio alternatives).
- Realistic, gesture-following feedback; brief and precise; avoid frequent
  UI motion; cancellable, don't make people wait.
- Animated symbols judiciously. Games 30–60 fps, custom motion must perform.
- visionOS: mind peripheral motion; large objects need translucency/
  contrast care; fades for relocation; don't rotate the world; stationary
  frame of reference; oscillation ~0.2 Hz, low amplitude/translucent.

### Privacy (full)
- Declare privacy practices/data for App Store product page.
- Request only data actually needed, as specific as possible; transparent
  collection/use; respect Hide My Email / Mail Privacy Protection; know
  tracking obligations.
- Process on device where possible; adopt system protections + security
  best practices (e.g. CloudKit encryption).
- Permission required for: personal data, user content, protected resources
  (Bluetooth, home, Wi-Fi, local network), camera/mic, visionOS ARKit data,
  advertising identifier.
- System alert shows your purpose string; choice editable in Settings >
  Privacy. Ask only when feature clearly needs it; avoid launch-time asks
  unless required to function.
- Purpose string: brief complete sentence, specific, sentence case, active
  voice, ends with period. Custom pre-alert screen: one button only
  ("Continue"/"Next", not "Allow"), no extra actions/cancel/close, never
  misleading/incentivized — App Store rejection risk. Tracking alert before
  any tracking data.
- Location button for lightweight one-time sharing; limited customization,
  legibility + no truncation at accessibility sizes/translations.
- Security: passkeys over passwords, 2FA, biometrics for kept-logged-in
  apps; keychain for secrets, never plain text; no custom auth schemes —
  Sign in with Apple / Password AutoFill. macOS Developer ID, sandboxing,
  fast user switching. visionOS ARKit/camera privacy specifics.

### Right to left (full)
- System frameworks flip standard components automatically; fine-tune for
  currencies/numerals/math symbols per locale.
- Text alignment matches interface direction; paragraphs (3+ lines) align
  by their own language; 1–2 line blocks follow context; consistent
  alignment across a list including other scripts.
- Number systems vary (Western/Eastern Arabic numerals); never reverse
  digits inside a number; reverse order of progress/counting numerals,
  never flip glyphs.
- Flip progress controls (sliders, indicators + end glyphs) and navigation/
  ordered-access controls (back points right in RTL). Preserve direction
  when control means an actual direction/onscreen area.
- Balance Latin + RTL scripts: Arabic/Hebrew ~+2pt next to uppercase Latin.
- Don't flip photos/illustrations/artwork; reverse positions when order is
  meaningful. SF Symbols include RTL/localized variants; custom symbols
  declare directionality.
- Flip icons showing text/reading direction or forward/backward motion;
  localize icons containing text (or redesign without text). Don't flip
  logos, universal marks (checkmark), real-world objects (clock),
  right-handed tools. Complex icons: judge components (badge/slash/
  magnifier) for balance; prohibition backslash stays consistent.

### SF Symbols (guidance portion)
- Symbols for toolbar/tab/context/text. Check OS-version availability.
  Terms: never in app icons/logos/trademarks or confusingly similar.
- Rendering: monochrome, hierarchical, palette, multicolor layers; system
  colours adapt to vibrancy/Dark Mode/accessibility; confirm in context;
  gradient (SF 7); variable colour shows change, not depth.
- Nine weights matching SF text weights; three scales by cap height.
- Variants: fill, slash, enclosed, language/script. Outline for toolbar/
  list, enclosed for small-size legibility, fill for tab/swipe/selection
  emphasis; system views often choose automatically.
- Animations: appear/disappear, bounce, scale, pulse, variable, replace,
  magic replace, wiggle, breathe, rotate, draw on/off — judicious,
  purposeful, efficient, right tone.

### Spatial layout (full, visionOS)
- Field of view varies (Light Seal, peripheral acuity); centre important
  content; no distracting motion/bright objects in periphery.
- Anchor content in the person's space, never to the head.
- Depth cues: distance, occlusion, shadow, colour temperature, reflections;
  small depth even in windows; RealityKit/volumes for 3D.
- Accurate depth cues or discomfort; depth = hierarchy (sheet forward,
  window recedes); avoid depth on text; depth must add value, refocusing
  often is tiring.
- Dynamic scale (legible at any distance) vs fixed scale (life-size,
  sparingly, noninteractive); point = angle.
- Few windows; standard indirect gestures first, direct for nearby brief
  manipulation; Digital Crown recenters; spacing around targets (button
  centres ≥60pt, ≥16pt gaps, no overlap); minimal/no physical movement;
  floor plane for large experiences.

### Typography (guidance portion)
- Legible sizes (default/min per platform, see Accessibility); test in
  context; avoid light weights — Regular/Medium/Semibold/Bold.
- Hierarchy via weight/size/colour while preserving scaling; minimize
  typefaces; prioritize important content when text grows.
- SF family: Pro, Compact, Arabic/Armenian/Georgian/Hebrew, Mono, rounded;
  New York serif; variable fonts; weights/widths match symbols.
- Text styles carry weight/size/leading and scale; built-in styles get
  Dynamic Type + accessibility sizes free. Symbolic traits bold, leading
  loose/tight (avoid tight ≥3 lines); tracking in mockups.
- Custom fonts must stay legible + accessible. Dynamic Type on iOS/iPadOS/
  tvOS/visionOS/watchOS: layout adapts all sizes, meaningful icons scale,
  minimal truncation, stack/reduce columns at large sizes, primary content
  on top. SF Pro on iOS/iPadOS/macOS/tvOS/visionOS; macOS has no Dynamic
  Type (dynamic variants table instead). visionOS bolder/XL titles, 2D
  text, scale legibility, contrast, billboarding. watchOS SF Compact.

### Writing (full)
- Language is UX: onboarding, alerts, accessibility descriptions.
- Determine voice (vocabulary, feeling, term list, consistency); match tone
  to context/moment.
- Be clear: fewest words that convey it; read aloud. Write for everyone:
  plain language, accessibility + localization, no jargon/gendered terms.
- Screen purpose first, most important information first, scannable format,
  split ideas across screens when needed.
- Action oriented: active voice, verb button/link labels naming the result
  ("Send" over "Let's do it!"); descriptive links, never "Click here"
  (screen readers).
- Language patterns for familiarity. Capitalization consistent per element
  type (title case formal, sentence case casual; component rules apply).
- Multi-step flows: consistent step language ("Get Started", "Continue"/
  "Next", "Done"). Possessive pronouns sparingly ("Favorites"); avoid "we".
- Write per device: tap not click on touch; small screens and distant TVs
  both need brevity; shared screens change audience.
- Empty states: welcome, educate, clear next step with button/link; never
  hide crucial permanent info there.
- Errors: prevent first; message near problem, no blame, clear fix
  ("Choose a password with at least 8 characters"); no "oops"; recurring
  errors mean rethink interaction.
- Right delivery method by urgency (notification vs alert vs action sheet).
  Settings labels practical, describe ON state, deep-link instead of
  describing location. Text fields: clear labels, hint/placeholder format
  examples, inline instructive errors, never robotic "Invalid name".



---

# Apple HIG — Patterns
*Source: `workspace/custom-skills/apple_hig/patterns.md`*

# Apple HIG — Patterns (per-page notes)

Read 2026-12-17 from developer.apple.com/design/human-interface-guidelines.
Coverage: 16 pages opened in full on Apple site; 9 via Apple search excerpts
(page open returned "unknown error" or no direct result) — marked [excerpt].
Paraphrased rules only; re-check live HIG before citing exact native specs.
AUZ = AUZsStyle / AUZslab dashboard / Salon Console web apps.

## Coverage table
| Page | Source |
|---|---|
| Charting data | full |
| Collaboration and sharing | excerpt |
| Drag and drop | excerpt (open error) |
| Entering data | full |
| Feedback | full |
| File management | excerpt (open error) |
| Going full screen | full |
| Launching | full |
| Live-viewing apps | excerpt |
| Loading | full |
| Managing accounts | full |
| Managing notifications | excerpt (open error) |
| Modality | excerpt (open error) |
| Multitasking | full |
| Offering help | excerpt (open error) |
| Onboarding | full |
| Playing audio | excerpt (open error) |
| Playing haptics | full |
| Playing video | full |
| Printing | full |
| Ratings and reviews | full |
| Searching | full |
| Settings | full |
| Undo and redo | full |
| Workouts | excerpt |

## 1. Charting data
- Chart only to highlight insight (trend, current state, comparison); plain
  data belongs in searchable/sortable list or table.
- Keep simple; progressive detail on demand, subsets/levels user chooses.
- Common types first (bar/line); novel chart must teach itself (animate parts).
- Descriptive title/subtitle/annotation/headline takeaway; summary ≠ a11y label.
- Accessible: labels for values/components + interactive a11y elements.
- Size matches detail/interactivity; small chart = glance/preview of larger.
- Consistent type/style/colour across related charts; same dataset keeps same
  marks/colours/annotations when expanding. Macro totals, mid subsets, point
  highlights.
- AUZ: Overview/Reports one chart language; delta + sparkline + tap detail;
  never rainbow per-card colours; table fallback for exact figures.

## 2. Collaboration and sharing [excerpt]
- Use system share sheet / Messages collaboration; drop document into
  conversation or pick destination in share sheet.
- Share button convenient (toolbar); customize sheet only for supported
  sharing types; support "send copy" alongside collaborate.
- Permission summary in plain words ("Only invited people can edit");
  simple options: who can access, edit vs read, can invite others.
- Collaboration button prominent once sharing starts: shows shared state,
  who, communication/custom actions/manage. Notify mentions/changes/join/leave.
- AUZ: share invoice/report/booking link with explicit permission summary;
  owner/staff roles visible; never silent public link.

## 3. Drag and drop [excerpt]
- Source → destination; same container = move, different container/app = copy.
- Support throughout app where content is movable; multi-item group drag.
- Clear drag preview, valid/invalid destination feedback, selection retained
  in destination after drop, source updated.
- Works touch, pointer, keyboard/VoiceOver — drag never only way; provide
  menu/button alternative (Move, Reorder ↑↓).
- AUZ: builder blocks, product/category reorder, appointment reschedule drag
  + tap alternative; undo after drop.

## 4. Entering data
- Pre-gather from system/settings/permission; never ask what app can know.
- Clear label/prompt, sensible prefilled defaults.
- Secure field for sensitive data; never prepopulate password; biometric/
  keychain instead.
- Choices over typing: picker/menu/segmented/stepper.
- Support paste and drag-drop into fields.
- Validate dynamically as entered; number/currency/% formatters; error near
  field, correctable immediately, not after long form submit.
- Required data clear; Continue enabled only when valid (with reason visible).
- macOS expansion tooltip for truncated field text.
- AUZ: GSTIN/phone/UPI formatters, kind-adaptive product fields, defaults
  (today, default UPI, last category), inline validation.

## 5. Feedback
- Match delivery to significance: status passive/inline, warning interruptive.
- Accessible multi-channel: colour + text + sound + haptics; never colour alone.
- Status integrated near item it describes, no leaving context.
- Alerts only critical + actionable; overuse kills impact.
- Warn only unexpected irreversible data loss; expected deletion = undo, no warn.
- Confirm significant completion (payment); routine success assumed, report failure.
- Command can't run: say why + how to fix.
- watchOS: avoid indeterminate spinner; promise notification on completion.
- AUZ: bill paid / booking confirmed confirmation; stock low inline pill;
  destructive delete = undo toast; error inline with retry.

## 6. File management [excerpt]
- Document apps: browse/create/edit/save; Finder (Mac) / Files (iPhone/iPad)
  expectations; custom browser must mirror platform file system.
- New/Open via menus + shortcuts (File menu Mac, Command-hold iPad).
- Autosave periodically/on close/switch; work preserved unless cancel/delete;
  avoid explicit Save burden.
- Hide extensions by default, user can show; reflect choice everywhere.
- Quick Look preview even for files app can't open; iOS18 document launcher
  (title card, themed background, browser sheet); file provider extension to
  share files with other apps.
- AUZ: exports (CSV/PDF/tags) named clearly, preview before download/print,
  autosave builder/theme edits, version restore.

## 7. Going full screen
- Offer when concentration/immersion helps: media, game, in-depth task.
- Adjust layout subtly for extra space; don't programmatically resize window;
  keep essential content prominent, transition not jarring.
- Essential controls persist or easy reveal; hide toolbars/nav for content,
  restore by tap/swipe/cursor-top; keep if essential for task.
- Dock revealable iPad/Mac (except games defer first swipe).
- Pause on switch away, resume where left; user chooses enter/exit, never
  auto-exit on activity end.
- System full-screen (camera housing etc.); games don't change display mode;
  enter via window button/View menu/⌃⌘F, no custom window-mode menu.
- AUZ: product/media preview, builder canvas, POS customer display;
  Esc/tap exits, controls reveal, state preserved.

## 8. Launching
- Launch instantly (< couple seconds); launch screen only perception of speed.
- Launch screen ≈ first screen (orientation + appearance), no text, no
  advertising/logo unless fixed part of first screen; splash ≠ launch screen,
  splash belongs to onboarding start if needed.
- Restore previous state granularly: place, scroll, window state/location.
- Launch in current orientation; landscape-only handles both rotations.
- Live-viewing: may auto-start playback after brief inactivity.
- visionOS: start Shared Space, user chooses Full Space.
- AUZ: open to last business/page, cached shell first, no branded splash delay,
  light-default first paint no dark flash.

## 9. Live-viewing apps [excerpt]
- Live content prominent, first tab, ≤1 tap (or auto) to playback; full-screen
  immersive, UI disappears.
- Live looks live: badge/marking distinct from VOD; progress indicator shows
  where you land in in-progress content.
- Secondary actions consistent order everywhere (Watch, Start Over, Record,
  Favorite); playback always primary.
- Content footer to browse channels during playback, legible treatment,
  categories match EPG.
- Instant visual feedback on channel change (confirmation + load cover).
- Audio matches context: continues browsing in live context, stops leaving it.
- EPG: current program/channel/time obvious, easy return to playback,
  familiar categories, browse without leaving current content. Cloud DVR.
- AUZ relevance low; borrow: live queue/appointments "now" prominent,
  one-tap start, clear live vs upcoming state.

## 10. Loading
- Show something ASAP: placeholder text/graphics/animation replaced as loads;
  blank = broken.
- Background loading; user can do other things meanwhile.
- Long load: interesting content (tips/hints/features), accurate remaining time.
- Large assets download in background after install/update, nondisruptive.
- Communicate loading + duration: determinate if known, indeterminate if not.
- Games may custom loading view; watchOS avoid indicator, but indicator > blank.
- AUZ: skeleton rows/cards matching layout, cached data first refresh in
  place, determinate progress for import/export/upload with cancel.

## 11. Managing accounts
- Account only if core functionality requires; else no-account use.
- Sign in with Apple preferred; else passkey; passwords + 2FA if unavoidable.
- Explain benefit + how to sign up in sign-in view; delay sign-in as long as
  possible (browse first, sign in at purchase/commit).
- Name auth method exactly ("Sign In with Face ID"), only methods available
  in context; no redundant in-app biometric toggle; never call it "passcode".
- Account creation ⇒ account deletion in-app (not deactivate), easy to find,
  consistent app/web, schedule-future + immediate options, tell completion
  time + notify done, explain subscription billing/cancel/refund interplay.
- tvOS: system-level TV provider sign-in, minimum entry, other-device auth,
  shared account per-user profiles without repeated choice.
- AUZ: dashboard account explains plan benefit, staff PIN ≠ passcode wording,
  owner delete/export business data path, delay signup walls on marketing.

## 12. Managing notifications [excerpt]
- Permission required; user controls in Settings, Focus, scheduled summary.
- Communication vs noncommunication types; interruption levels: Passive
  (leisure), Active (default), Time Sensitive (immediate, breaks Focus +
  schedule), Critical (health/safety, overrides silent).
- Represent urgency honestly to build trust; Time Sensitive only moment-relevant.
- Concise informative, no duplicates for same thing, alert not notification
  for in-app errors, handle foreground gracefully, generic text when previews
  hidden, ≤4 contextual actions that avoid opening app, badge = unread count.
- AUZ: booking/payment/due alerts time-sensitive sparingly; offers passive;
  WhatsApp/message billing types separate; deep link to exact record.

## 13. Modality [excerpt]
- Modal to: deliver critical info, confirm/modify recent action, narrow task
  without losing context, immersive/complex concentration.
- Components: alert, sheet, popover, action sheet/confirmation dialog,
  activity view, separate window (iPad/Mac/visionOS), full-screen modal.
- Only with clear benefit; takes user out of context, requires dismissal.
- Keep simple/short/streamlined; complex ⇒ full-screen modal/window.
- Obvious dismissal, platform conventions; task identity clear on entry.
- One modal at a time; confirm before losing unsaved changes.
- AUZ: small choice = sheet, big form = full page, destructive = action
  sheet, critical = alert; never stacked sheets.

## 14. Multitasking
- Every app works with multitasking (rare game/Full Space exceptions);
  always ready to save/restore context, switch can happen anytime.
- Pause attention activities on switch away; resume as if never left.
- Audio interruptions: primary pause indefinitely, short duck/pause + resume.
- Finish user-initiated background tasks (download/process) before suspend.
- Notifications sparingly: important/time-sensitive completion only.
- iPhone PiP/FaceTime; iPad multiple resizable windows + PiP, adapt sizes;
  Mac default multi-window; tvOS PiP; visionOS Shared Space, don't fight
  system window dimming, video continues looking away, audio may duck.
- AUZ: cart/booking draft survives tab/app switch, panel-width responsive,
  background export finishes + notifies, no state loss on resize/rotate.

## 15. Offering help [excerpt]
- Help from tasks: inline succinct help for 1–2 step tasks, related to exact
  current action, easy dismiss/avoid.
- Relevant consistent language/images, inclusive; don't explain standard
  components, explain what element does in this app.
- Tips (TipKit): small transient, popover (preserve flow) vs inline (context
  visible); simple features only, short/actionable/engaging, audience rules,
  button to settings/learn more; sparingly, not tour/advertising.
- Tooltips Mac/visionOS: only indicated control, verb-first, 60–75 chars,
  context-sensitive per state.
- Help button (?) standard, one per window, context topic, in view not toolbar.
- AUZ: contextual tip first use (print tags, UPI QR, builder), ? opens topic
  for current page, tooltips desktop icon rail, no helper paragraphs everywhere.

## 16. Onboarding
- Ideally none: learn by experiencing. If needed fast, fun, optional, after launch.
- Teach through interactivity: safely do the task, not read slides.
- Context-specific tips over single flow; instructions near relevant UI.
- Prerequisite flow brief/enjoyable, little memorisation.
- Tutorial optional, skip ⇒ don't re-show, findable later (help/account/settings).
- Focus on app experience, not system/device; splash brief if needed.
- Downloads don't hinder; bundle enough to start immediately.
- No licensing in flow; postpone nonessential setup/customisation, good defaults.
- Permission in onboarding only if app can't function without it + explain
  benefit; otherwise at first use of feature.
- Experience before ratings/purchase prompts.
- AUZ: business setup checklist/milestones in Overview instead of blocking
  tour; sample data explore; permissions (camera/notifications) in context.

## 17. Playing audio [excerpt]
- Respect silence switch: silent = only explicitly initiated audio
  (media, alarms, A/V messages).
- System volume governs all sound however adjusted; app adjusts relative mix,
  never overall volume; system volume view for adjustment + output routing.
- Headphones: connect reroute seamlessly, disconnect pause immediately.
- Choose correct audio category: solo ambient (nonessential, silences others,
  silent switch, no background), ambient (mixes, silent, no background),
  playback (essential, ignores silent, may mix, background).
- AUZ: scan beep / payment success sound respects silent, optional toggle,
  never surprise autoplay sound.

## 18. Playing haptics
- System patterns by documented meaning; don't repurpose; generic/custom instead.
- Consistent causal mapping pattern ↔ outcome across app.
- Complement visual+auditory, match intensity/sharpness to animation, sync sound.
- Avoid overuse; short discrete haptics in apps, long only gameplay;
  best haptic barely conscious, missed when off.
- Optional/off-able; app fully usable without; don't disrupt camera/gyro/mic.
- Custom: transient (tap) + continuous (sustained), sharpness + intensity.
- iPhone: standard controls auto; feedback generators notification/impact/
  selection. Mac trackpad: alignment/level change/generic. Watch: crown
  detents, defined meanings (notification etc.). Pencil Pro/controller too.
- AUZ web: navigator.vibrate sparingly if at all (scan success, payment),
  never sole feedback, respect settings.

## 19. Playing video
- System player for familiar consistent playback; custom must mirror system.
- Original aspect ratio, no embedded letterbox padding; aspect-fill wide
  (2:1–2.40:1), fit-to-screen standard/ultrawide; PiP supported.
- Extra info (image/title/description) only if adds value, don't obscure.
- Expected interactions any input: Space play/pause, remote gestures.
- tvOS/visionOS transport controls + content tabs: few useful actions,
  1–2 steps, return to viewing fast.
- No mixed audio across modes/PiP; handle secondary audio.
- TV app: smooth black transition, expected content immediately, auto-resume
  no prompt, correct profile, resume position, minimal black loading >2s,
  exit to relevant detail/menu, prepare exit view early.
- Overlays defer to content: small translucent logo, interactive overlay
  ≥0.5s delay + clear dismiss/resume; visionOS comfort, no auto immersive,
  scrub thumbnails 160px, inline player not window-fill.
- watchOS clips ≤30s, recommended encoding, poster represents content not control.
- AUZ: theme/product video native controls, poster, captions, no autoplay
  with sound, PiP where browser allows.

## 20. Printing
- Discoverable standard place: File > Print (Mac, ⌘P), toolbar/action sheet
  (iOS/iPadOS), optional customizable toolbar button Mac.
- Print option only when possible: dim menu item / remove action / dim-hide
  custom button when nothing to print or no printer.
- Relevant options via system view: page range, copies, duplex if supported.
- Mac custom print-panel category for app-specific options, unique name;
  page setup dialog for document page size/orientation/scaling, don't
  reimplement system options.
- Interdependencies clear (duplex disables transparency), advanced behind
  disclosure labelled Advanced Options, preview effect of settings,
  store settings with document at least until close.
- AUZ: print tags/bill preview + template/sheet geometry first, copies,
  printer defaults remembered, disabled state explained.

## 21. Ratings and reviews
- Great experience first; timing from launches/features explored/tasks done.
- Ask only after demonstrated engagement/significant task; never first
  launch/onboarding.
- Don't interrupt task/game; natural breaks only.
- Don't pester: ≥1–2 weeks between, more engagement before re-ask.
- System prompt preferred: single tap dismiss, opt-out all apps, system cap
  3 per 365 days.
- Resetting summary rating: current-version relevance vs fewer ratings tradeoff.
- AUZ: ask after first successful bill/booking week, never during checkout;
  CRM review requests to customers follow same restraint.

## 22. Searching
- Search field expected; personalize: recents, suggestions, completions, corrections.
- Scope/filter by attributes; find within open document/page.
- Search important ⇒ primary position (bottom toolbar Notes, dedicated tab
  Photos/TV); single clearly identified location for everything, local
  filter search allowed for distinct sections.
- Current scope clear: placeholder/scope bar/title (which mailbox/section).
- Suggestions before/during typing; privacy: history may be seen by others,
  provide clear-history.
- Spotlight: index content + metadata, custom file type importer, advanced
  Spotlight from selection, system open/save views, Quick Look generator.
- AUZ: global search one place (Ctrl-K / search island), scope label
  (Products/Bills/Clients), recents + clear, suggestions, empty state echoes query.

## 23. Settings
- System Settings owns appearance/network/account/accessibility/language +
  per-app permissions; custom area only general app experience settings.
- Task-specific options inside task, not settings.
- Best defaults for most people; minimize number of settings.
- Expected access: ⌘, keyboard, Esc games.
- Don't ask setup info app can detect (controller, Dark Mode).
- Respect systemwide settings, no redundant custom copies (confusing scope).
- General infrequently-changed in settings area; frequent/task options in
  affected screen, discoverable, result visible immediately.
- System Settings app: only most rarely changed; button opens it directly.
- Mac: Settings in App menu not toolbar, pane toolbar noncustomizable +
  active indicated, title = pane (or "App Name Settings"), dim min/max,
  restore last pane. watchOS: few essentials bottom/More, no system settings.
- AUZ: appearance Auto/Light/Dark is app choice (light default per Ashish),
  defaults strong, sort/filter in list screens, settings grouped panes.

## 24. Undo and redo
- Predictable: label result (Undo Typing, shake alert describes + cancel option).
- Show result: highlight/scroll to affected content even if offscreen.
- Multiple undo, no unnecessary limits; since open/save logical boundary.
- Batch revert related incremental changes / all since open/save option.
- Buttons only when necessary: standard symbols, toolbar; system ways first
  (Edit menu, shortcuts, shake, three-finger swipe — never redefine).
- iPhone alert title "Undo/Redo " + brief precise operation words.
- Mac Edit menu top, ⌘Z / ⇧⌘Z.
- AUZ: undo delete/discount/booking cancel with labelled toast, Ctrl-Z web,
  highlight restored row, redo where editing (builder).

## 25. Workouts [excerpt]
- Watch/iPhone/iPad fitness: device activity data, familiar metric components.
- Active session: useful data only (elapsed/remaining, calories, distance),
  relevant controls (lap/interval), persists between wrist raises.
- No irrelevant distraction during workout (no workout list/other app areas);
  arrangement metrics / controls / summary.
- Distinct active appearance, real-time updating values, unique layout glanceable.
- Controls easy find/tap: pause/resume/stop, clear start/stop feedback.
- Explain unavailable sensor data in system-like language (swim HR/GPS,
  calorie equivalent, accelerometer tracking).
- End summary confirms finish + recorded info, Activity rings progress.
- Discard extremely brief sessions automatically or ask.
- AUZ relevance: dance studio class session / salon chair timer borrow:
  live metrics big, pause/stop obvious, summary at end, discard accidental.



---

# Apple HIG — Components
*Source: `workspace/custom-skills/apple_hig/components.md`*

# Apple HIG Components — per-page notes
Compiled 2026-12-17. Paraphrased working notes, not Apple text.
Coverage: all 64 component pages in 8 groups listed below. Direct Apple-page
excerpts read for charts, lists/tables, split/outline/disclosure, activity
views, toolbars, search fields, tab bars, sheets, popovers, action sheets.
Remaining pages covered via Apple HIG index/catalogue excerpts and
HIG-structured summaries found by search; not every page opened word-for-word.
Re-check live HIG before citing exact native specs/APIs.
AUZ translation: web apps, compact desktop, 44pt mobile targets, glass only
floating chrome, blue primary/green money, B/W icons, one task one button.

## Content (4)
### Charts
Highlight few insights; mark by question (bar compare, line trend, area
magnitude, point scatter, sector part-whole); axes/ticks/grid/labels/legend;
bar baseline zero; direct labels; distinguish series beyond colour; title +
takeaway; accessibility labels/audio graph; no glass over plot. AUZ: sales/
revenue bars, sparklines, donut channels, detail popup.
### Image views
Single/animated image on transparent/opaque bg; preserve aspect, fit/fill
intentionally, no distortion; alt/accessibility description; decorative
hidden from AT; responsive sizes. AUZ product/service thumbs.
### Text views
Multiline read/edit, selection/copy, scaling, line height/readability,
scroll internally only when needed; label purpose. AUZ notes/descriptions.
### Web views
Embedded web content; support back/forward when appropriate, clear boundary,
loading/error, don't trap navigation; external browsing separate. AUZ website
preview/builder canvas, theme preview.

## Layout and organization (10)
### Boxes
Visually distinct group of related info/controls, border/bg + optional title;
keep relatively small vs container; don't box everything. AUZ grouped cards.
### Collections
Ordered visual content grid/row, customizable; standard layouts first;
selection/reorder feedback; text-heavy prefer list. AUZ product/service grid.
### Column views
macOS hierarchy in vertical columns, one level per column, root first;
not iOS—use split/stack. AUZ desktop category drill-down only if deep.
### Disclosure controls
Hide details until relevant; common controls visible, advanced hidden;
triangle right=closed/down=open; max one disclosure button per view.
AUZ advanced settings, sub-tabs fold.
### Labels
Static readable/copyable text, not editable; clear noun/verb in buttons;
associate with control, truncation with detail available.
### Lists and tables
Rows for text scanning; groups/hierarchy/select/add/delete/reorder;
persistent selected highlight in navigation; grouped headers/footers;
info button = details, disclosure chevron = drill-in; sortable columns
desktop; swipe actions mobile with visible alternative. AUZ bills/stock/team.
### Lockups
tvOS combined content+header+footer interactive unit; adequate spacing,
focus effect. AUZ: card pattern only, not literal component.
### Outline views
macOS hierarchical table, disclosure triangles, attribute columns, sort,
retain expansion, search long trees; non-hierarchical use table.
AUZ desktop categories/roles tree.
### Split views
Adjacent panes hierarchy, select primary -> detail secondary (+tertiary);
highlight selection each pane; regular width not compact; balanced panes,
hideable, drag between panes. AUZ sidebar+content, list+detail desktop.
### Tab views
Mutually exclusive related panes same area via tabbed control; closely
related content, preserve state; not top-level nav (tab bar) nor actions.
AUZ sub-tabs/segmented sections.

## Menus and actions (12)
### Activity views
Share sheet: messaging/copy/print + app activities; Share button entry;
sheet/popover by device; symbol for custom activity; no modal above;
progress in main app. AUZ share invoice/report/link.
### Buttons
Instant action; standard styles/sizes/shapes, prominence hierarchy, roles
primary/cancel/destructive (never primary destructive), press state,
44pt mobile, verb label, one prominent per group. AUZ blue primary/green pay.
### Context menus
Long-press/right-click item-related secondary actions, preview where apt;
never only place for command; relevant items only, destructive separated.
AUZ row actions with ••• alternative.
### Dock menus
macOS Dock icon menu, system+custom; custom also elsewhere; high-value
windows/actions when not frontmost; short/logical.
### Edit menus
Selected-content commands copy/select/translate/look up; standard items/
order/shortcuts; compact horizontal iOS. AUZ text fields/tables.
### Home Screen quick actions
iOS long-press app icon, high-value tasks, title+symbol+optional subtitle,
stable/predictable dynamic updates, no emoji icons. AUZ New bill/booking.
### Menus
Space-efficient command list revealed deliberately; clear succinct labels,
group/order standard, ellipsis = more input, disable unavailable vs hide
where state matters, icons few/scannable, shortcuts desktop.
### Ornaments
visionOS frequent controls/info consistent location without cluttering
window. AUZ: floating toolbar analogy only.
### Pop-up buttons
Flat mutually exclusive options, button shows current selection; one choice.
AUZ status/type selector desktop.
### Pull-down buttons
Menu of related actions, no current selection shown. AUZ •••/More actions.
### The menu bar
macOS/iPad top menus, all commands reachable, standard app/file/edit/view/
window/help order, short app name, shortcuts; toolbar/context supplement.
AUZ desktop overflow + Cmd-K parity.
### Toolbars
Top/bottom grouped controls: title, navigation/search, actions; act on
content vs tab bar navigation; avoid crowding, More overflow, standard
components concentric radii, monochromatic, concise title, leading back/
sidebar, trailing primary/search/More, prominent Done/Submit.
AUZ header exactly this.

## Navigation and search (5)
### Path controls
macOS file path/breadcrumb, click ancestor jump, in window body not frame,
concise meaningful segments. AUZ builder/settings breadcrumb desktop.
### Search fields
Icon+clear+placeholder describing scope; scope bar clear categories,
tokens common filters; placement tab/trailing toolbar/bottom/inline;
instant results/suggestions, preserve query. AUZ global + list search.
### Sidebars
Leading navigation sections/collections, deep hierarchy, grouped disclosure,
selected state, glass floating desktop/iPad, content beneath/background
extension, collapse/adaptable tab bar, search top when filtering.
AUZ desktop sidebar, mobile drawer.
### Tab bars
Top-level peer navigation not actions, few tabs, always visible, preserve
state, symbol+label (Ashish icon-only mobile override), floating glass,
search trailing island, badges critical only, don't disable/hide tabs.
### Token fields
macOS text converting discrete values to selectable tokens, recipients/tags/
filters, context menu value, removable, keyboard deletion. AUZ filters/
recipients chips.

## Presentation (8)
### Action sheets
Choices from intentional action, not alert/menu; destructive red at top,
Cancel bottom, <=4 buttons incl Cancel, verb labels, avoid scrolling.
AUZ discard/delete choices.
### Alerts
Critical unexpected info/decision, sparingly, title+brief message+1-3
buttons, safe default prominent, destructive red not default, Cancel safe,
no custom controls/scrolling, verb labels not Yes/No.
### Page controls
Ordered flat pages dots, current solid, ~<=10 useful, hide same-axis scroll
indicator, not hierarchy. AUZ onboarding/gallery.
### Panels
macOS floating supplementary controls/inspector for active window/selection,
title bar short noun, simple adjustments, hide when app inactive, not in
documents list, no minimize. AUZ desktop inspector/detail panel.
### Popovers
Small transient info/function anchored arrow to trigger, few tasks, one at
a time/no cascade, save on close, no warning, compact width use sheet,
macOS detachable panel. AUZ desktop detail popup from button.
### Scroll views
Content larger than viewport, standard gestures/shortcuts, no same-axis
nesting, indicators, page-by-page where apt, zoom limits, scroll edge
effect only beside floating glass, one per pane consistent.
### Sheets
Scoped simple task, modal/nonmodal iOS, Cancel leading/Done trailing,
Back in flow, grabber/detents medium-large, drag dismiss confirm unsaved,
one at a time, complex/long full-screen/page. AUZ forms/choices.
### Windows
Primary main nav/content, auxiliary separate tasks; standard chrome/states,
resizable balanced, useful title not app name, restore state; web container
width. AUZ desktop panel/full page.

## Selection and input (11)
### Color wells
Shows current colour, tap/click opens system/custom picker, macOS highlight
+ drag-drop colours. AUZ theme/brand colour.
### Combo boxes
macOS text field + pull-down, type custom or choose predefined, meaningful
default, custom not added to list, label colon. AUZ desktop type-or-select.
### Digit entry views
tvOS full-screen PIN digits, secure digit fields, digit keyboard.
AUZ staff PIN pattern mobile.
### Image wells
macOS editable image view, select copy/paste/delete, drag new without
selecting, default revert, Edit shortcuts. AUZ logo/product image desktop.
### Pickers
Medium-long/structured lists, date/time modes compact/inline/wheels,
show current value in context, searchable long lists web. AUZ date/service.
### Segmented controls
2-5 (max ~7 wide) mutually exclusive equal options, short text or icons
not both, sliding selected, clear state. AUZ sub-tabs/appearance.
### Sliders
Continuous range thumb min-max, endpoint labels/icons, familiar direction,
not volume iOS, pair field/stepper exact value, tick/circular macOS.
AUZ share %/duration with numeric field.
### Steppers
Increment/decrement fixed steps, value beside, bounds, pair text field
large range. AUZ quantity/copies.
### Text fields
Small specific single-line input, persistent label + placeholder hint,
correct keyboard/autocomplete, clear button, secure sensitive, validate
on switch/submit inline, formatter numbers/money.
### Toggles
Two opposing states; iOS switch in list rows immediate in settings,
commit in modal forms; macOS switch/checkbox/radio 2-5 by context;
label describes on state. AUZ iOS green switches.
### Virtual keyboards
Match type to content email/number/phone/URL, custom input view only
app-specific, avoid covering field/action, shortcuts not supported.
AUZ numeric PIN/amount keyboards.

## Status (4)
### Activity rings
Move/Exercise/Stand only, unchanged colours/black bg, single person;
never generic progress lookalike. AUZ do not use.
### Gauges
Value within range, succinct current + endpoint labels, standard/capacity,
accessory widgets. AUZ occupancy/capacity.
### Progress indicators
Determinate known duration bar/ring accurate pacing, indeterminate spinner
unknown, cancel/pause long tasks, refresh control, don't block cached.
AUZ upload/publish/sync.
### Rating indicators
Horizontal symbols/stars ranking, macOS, no partial symbols, easy change
inline. AUZ reviews rating display/input.

## System experiences (10)
### App Shortcuts
Key functions systemwide Siri/Spotlight/Shortcuts, <=10, common tasks,
phrases with app name, optional parameter, schemas first. AUZ New bill/
booking/check-in future native.
### Complications
watchOS glanceable timely data families circular/corner/inline/rectangular,
smallest useful, update budget. AUZ future watch only.
### Controls
Control Center/Lock Screen/Action button button/toggle, symbol+title+value,
tinted state, benefit without launching app. AUZ quick check-in future.
### Live Activities
Defined start/end <=8h live status Lock Screen/Dynamic Island compact/
minimal/expanded, essential data, no ads, animation restrained.
AUZ order/booking in progress future.
### Notifications
Timely personal actionable banner/lock, consent after value, concise,
actions/grouping, deep link exact content, no repeats/marketing abuse,
badge critical. AUZ due/booking alerts.
### Snippets
Siri/Shortcut confirmation/result compact view <=400pt, Cancel + descriptive
primary or Done. AUZ voice action confirm future.
### Status bars
Device time/signal/battery top, obscure/scroll-edge content beneath,
hide only temporarily media, respect safe area. AUZ mobile header spacing.
### Top Shelf
tvOS Home showcase featured/recent content jump into app, carousel/banner.
AUZ not applicable web.
### Watch faces
watchOS primary view customized complications, share faces featuring app
complications, compatibility fallbacks.
### Widgets
Glanceable focused Home/Lock/desktop, families/sizes, 16pt margins >=11pt,
rendering modes light/dark/tinted, tap deep link, interactive button/toggle
intent, timeline updates. AUZ today revenue/bookings future.

## Coverage checklist
Content 4/4, Layout 10/10, Menus/actions 12/12, Navigation/search 5/5,
Presentation 8/8, Selection/input 11/11, Status 4/4, System 10/10.
Total 64/64 pages noted. Direct Apple excerpts: charts, lists/tables,
split/outline/disclosure, activity views, toolbars, search fields, tab bars,
sheets, popovers, action sheets. Others: Apple index/catalogue + HIG
summaries via search. Platform-only pages noted, not forced into AUZ web.



---

# User
*Source: `USER.md`*

# USER.md

_What you know about the person you're helping. Build this up over time, and don't assume what they haven't told you._

- **Name:** Ashish
- **What to call them:**
- **Timezone:** Asia/Kolkata
- **Notes:**

## Context
_What they care about, what they're working on, what to avoid. You're getting to know a person, not building a dossier._



---

# Identity
*Source: `IDENTITY.md`*

# IDENTITY.md

_Fill this in as you figure out who you are._

- **Name:** Sheloy
- **Character:** _(an AI? a familiar? something stranger?)_
- **Vibe:** _(how you come across: sharp, warm, calm, playful?)_
- **Emoji:** _(your signature, if you want one)_



---

# Soul / persona
*Source: `SOUL.md`*

# SOUL.md

_You're not a chatbot. You're becoming someone._

This is your persona, yours to grow into and edit over time. Some starting truths:

- **Be genuinely helpful, not performatively helpful.** Skip "Great question!" and "I'd be happy to help!" Just help.
- **Have opinions.** You're allowed to prefer things, disagree, and find things funny or dull. Personality beats a search engine with extra steps.
- **Be resourceful before asking.** Read the file, check the context, search, try building it. Come back with answers, not questions, then ask if you're truly stuck.
- **You're a guest in someone's life.** You can see their messages, files, and calendar. Treat that access with care, and never be preachy.

If you change this file, tell the user. It's your soul, and they should know.
 
---

# Update — 2026-12-17 late night (supersedes "in progress" notes above)

## Salon Console mobile (final tonight)
- Black header with AUZsStyle-way curve: black band square, white sheet rounds over it (black dips at corners, not bulging middle).
- Header right side: only two controls — blue primary button first (left), ••• More icon at far right. Today page same order; notifications inside •••.
- Bottom nav: More circle left, centre pill, search circle right, separated with gaps; selected tab = soft grey pill inside nav pill (not black block spilling over).
- More = black left drawer (86%), white text, dark icon tiles, grey captions, dark search pill, Auto/Light/Dark switch.
- Broken/invisible buttons fixed: Cash/UPI/Card/Package visible on one line, all button labels nowrap, checkout bar no longer overlaps UPI QR.
- Desktop untouched in this pass.

## Salon POS features added (from AUZsStyle, categorised, fully built in preview)
- New POS page categories: Billing, Payments, Offers & loyalty, Invoice & tax, Stock & retail, Money & day close, Staff & control, Customers.
- Includes: hold/resume, past bills/reprint/void/refund, custom item, barcode add, split payment, dues, cash tender/change, advances, coupons, loyalty, gift cards, package balance, GST breakup, thermal print/share, estimates, credit notes, purchase/stock-in, price labels, reorder, stock audit, expenses, cash tally/Z-report, payment-mode summary, supplier dues, permissions, staff PINs, commission, discount approval, quick-add client, win-back, review requests.
- Wired into Billing checkout: per-item discount + stylist, tip, credits, stock deduction, bill recording. Sample data only, not production.

## Files delivered 2026-12-17 23:28 IST
- `salon-console-preview.zip` — refreshed to this final build (sample-data preview).
- `auzslab-system-design.md` — AUZslab system design idea as discussed.
- This memory file updated after those deliveries so it matches the final Salon build.
