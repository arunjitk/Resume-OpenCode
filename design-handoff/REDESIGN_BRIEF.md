# Portfolio redesign — integration brief for Claude Code

You are integrating a finished redesign of Arunjit K's portfolio homepage into this
existing codebase (`Resume-OpenCode`). The design is complete and approved; your job is
to **convert it into this project's stack and wire it to the existing backend**, not to
redesign it.

- **Design source:** `design-handoff/Main.dc.html` (the single source of truth for
  layout, copy, colours, spacing and behaviour).
- **Work on a new git branch `redesign`.** Do not push or merge to `main` — `main` auto-deploys
  to production via `.github/workflows/deploy.yml`. Leave merging to the owner.

---

## 1. Project facts (already verified)

| Item | Value |
|---|---|
| Build | Vite multi-page (`vite.config.js` inputs: `index.html`, `attack-sim.html`) |
| Server | `server.js` (Express): serves `dist/`, plus `/js`, `/css`, `/assets`, `/ResumePDF` from project root; all `/api/*` routes |
| Deploy | Docker (`Dockerfile`) via GitHub Actions on push to `main` |
| Simulation pages | `attack-sim.html`, `malware-simulation.html`, `ransomware-simulation.html` — they use `css/style.css`, `css/sim.css`, `js/sim-core.js`, `js/sim-data-*.js` |
| Résumé PDF | `ResumePDF/Arunjit.K-Resume-2026 .pdf` ← **note the space before `.pdf`**. Either URL-encode it (`Arunjit.K-Resume-2026%20.pdf`) or rename the file to `Arunjit.K-Resume-2026.pdf` and update references. Download filename should be `Arunjit.K-Resume-2026.pdf`. |
| Avatar (web, transparent) | `images/web/avatar.webp` (also `images/web/avatar.png`) |
| Gallery (web-sized, metadata stripped) | `assets/gallery/web/photo-01.jpg … photo-015.jpg` |
| Notion hub URL | `https://arunjitkcom.notion.site/Cyber-Security-Hub-c9062a39de4d4029b4637b81fcf939e6?source=copy_link` (from `js/animations.js`) |

**Do NOT modify:** `server.js` API behaviour, the three simulation pages, `css/style.css`,
`css/sim.css`, `js/sim-*.js`, `Dockerfile`, deploy workflow. The sim pages depend on
`css/style.css`, so put all new homepage styles in a **new** file.

---

## 2. How to read `Main.dc.html`

It is written in a design-tool component format. Translate it like this:

| In the design file | Becomes in the real site |
|---|---|
| `<helmet>…<style>` | `css/portfolio.css` (new file). Keep every class, keyframe and media query. |
| Markup inside `<x-dc>…</x-dc>` | Body of the new `index.html` |
| `{{name}}` holes | Static text, or values set by `js/portfolio.js` |
| `<sc-for list="{{items}}" as="x">` | Render the list in JS from the same data array (or write the static markup out) |
| `<sc-if value="{{flag}}">` | Toggle with `hidden` attribute / a class from JS |
| `onClick="{{fn}}"`, `onChange`, `onKeyDown`, `onMouseMove` | `addEventListener` in `js/portfolio.js` |
| `class Component extends DCLogic { renderVals() … }` | Port the logic (data arrays + handlers) to vanilla JS in `js/portfolio.js` |
| `data-props` `theme` / `motion` | `theme` → light/dark toggle (below). `motion` → just respect `prefers-reduced-motion` (already in CSS). |
| `/_blob/<id>` image URLs | Local files — see mapping table in §6 |
| `support.js` script tag | Delete |

Theme classes: the root wrapper gets `theme-dark` or `theme-light`; every colour is a CSS
variable (`--bg`, `--text`, `--acc`, `--acc-rgb`, `--ink`, …) defined in those two classes.
Keep that system exactly.

---

## 3. Page sections (in order) — keep exactly as designed

1. **Sticky header** — AK logo + name, links (About, Experience, Expertise, Work,
   Credentials, Labs), light/dark toggle, "Hire me". ≤1080px: links hide, hamburger opens a
   full-width menu (adds Photography) that closes when a link is tapped. ≤640px: "Hire me" moves into the menu.
2. **Hero** — headline, status chip, CTA buttons, stats (9+ / 13 / 3). Right side: CSS 3D
   wireframe globe + orbit, the 3D avatar in front, three floating cards (hidden ≤1100px).
   Mouse-move tilt: globe and cards tilt by `rx/ry`, the avatar by ~0.5×. Reset on mouseleave.
   Animated perspective grid floor.
3. **Tool marquee**
4. **01 About** — 3D swaying "Operator ID" card with the avatar popping out of its window frame; bio + facts grid.
5. **02 Experience** — four role cards.
6. **03 Expertise** — rotating 3D cube, core-domain bars, filterable skills (tabs + chips; data in `renderVals()` → `groups`).
7. **04 Selected work** — ThreatScope featured card with 3D terminal mock, three project cards, six self-hosted services.
8. **05 Credentials** — three award cards, 13 certifications, education, résumé CTA.
9. **06 Labs** — three selectable simulation cards; details panel; animated 3D kill-chain
   stack that rebuilds per scenario and auto-steps the highlighted stage every 1.8s (pause
   when tab hidden / reduced motion). Stage data is in `simData()` — it matches the real
   `js/sim-data-*.js` files. Cyber Security Hub card.
10. **07 Off the clock (Photography)** — rotating 3D photo ring, filter tabs
    (All/Landscapes/Theyyam/Nature), bento grid, full-size lightbox (prev/next, ←/→, Esc; the
    lightbox stays dark in both themes via `theme-dark` on its container).
11. **08 Contact** — hiring / freelance cards, live-chat card, contact form.
12. **Footer**

---

## 4. Wire to the real backend (the design only simulates these)

Request bodies below match `server.js` exactly. All are `POST` with `Content-Type: application/json`.

| UI | Endpoint | Body | After success |
|---|---|---|---|
| Contact form ("Send message") | `/api/contact` | `{ name, email, subject, message }` | Show the success line, clear form. On non-200, show an error. |
| Résumé dialog (any "Download résumé" button) | `/api/download-lead` | `{ name, email, phone }` | Show the "download is ready" state; the "Download PDF" button links to the real PDF (see §1) with `download="Arunjit.K-Resume-2026.pdf"`. Fire-and-forget is fine — never block the download on the API. |
| Labs "Launch SIM-0X" | `/api/sim-access` | `{ name, email }` | Show "Access granted" with a button linking to `/attack-sim.html`, `/malware-simulation.html` or `/ransomware-simulation.html` (same-origin, so use relative paths — not the absolute `https://arunjitk.org/...` used in the design). |
| "Open the hub" | `/api/hub-access` | `{ name, email }` | Show "Access granted" with a button opening the Notion URL in a new tab. |
| Live chat "Start chat" | existing `js/chat.js` | — | See below. |

Keep the client-side validation from the design (name required, email regex, inline error).
Once a visitor has passed the sim/hub form, skip it for the rest of the visit (`sessionStorage`).

**Live chat:** `js/chat.js` is an IIFE that binds to these IDs: `chat-fab`, `chat-window`,
`chat-messages`, `chat-input`, `chat-send`, `chat-close`, `chat-name-overlay`,
`chat-name-input`, `chat-name-submit`, `chat-badge`, `chat-status-bar`; it exposes
`window.openChatWidget()` and uses `/api/chat/events` (SSE) + `/api/chat/message`.
Build the new chat panel from the design's "LIVE CHAT PANEL" markup **using those IDs** so
`chat.js` keeps working (adjust `chat.js` minimally only if a class/markup assumption breaks).
The canned auto-reply in the design must NOT be shipped — real replies come from Telegram.
Position the real chat panel as a fixed bottom-right widget (the design anchors it near the button only because of the canvas preview).

**Dialogs (résumé / labs access):** the design positions them absolutely near the clicked
button (canvas limitation). In production make them proper fixed, centred modals with
focus trap, Esc to close, overlay click to close, and focus returned to the trigger.

---

## 5. index.html head

- Keep the existing `<title>`, meta description, Open Graph, Twitter and JSON-LD blocks from the current `index.html`.
- Fonts: replace the current Google Fonts link with Space Grotesk 500/600/700, Inter 400/500/600, JetBrains Mono 400/500.
- **No theme flash:** add a tiny inline script in `<head>` that reads `localStorage['ak-theme']`
  (`'dark'|'light'`, default `'dark'`) and sets the root class before first paint. The toggle writes the same key.
- Remove scripts the new page doesn't use: `three.min.js`, `rain.js`, `globe.js`,
  `skills-sphere.js`, `bios.js`, `career-gantt.js`, `radar-chart.js`, `github-heatmap.js`,
  `gallery.js`, `attack-sim.js`, `animations.js` (its form/modal logic is replaced by
  `portfolio.js`). **Do not delete these files** — just stop loading them on the homepage.
  Keep `chat.js`.
- Remove old homepage-only modal markup (download-lead-modal, hub-access-modal,
  sim-selector-modal, sim-access-modal, terminal overlay) — replaced by the new dialogs.

---

## 6. Asset mapping (`/_blob/…` → local path)

| Blob id in design | Local file |
|---|---|
| `b128454941c306e6499a58b01f381ae5` | `images/web/avatar.webp` |
| `320e9c7f03e07b68ffadef32dca29402` | `assets/gallery/web/photo-01.jpg` |
| `69fc279a74f5f34ed47a294df3897bf3` | `assets/gallery/web/photo-02.jpg` |
| `cd8354e3de1f07b3b8cf846b5386dfce` | `assets/gallery/web/photo-03.jpg` |
| `0f4f5656a886e631ff591d3e31fbe3b8` | `assets/gallery/web/photo-04.jpg` |
| `71274e9ab3437126ddd69dd4f88d831e` | `assets/gallery/web/photo-05.jpg` |
| `00be6042b95d495370202447ab1e38ef` | `assets/gallery/web/photo-06.jpg` |
| `1e7280ea3159adc3125f13d74f333952` | `assets/gallery/web/photo-07.jpg` |
| `3831b2af51618a9d6745959d2dc3f2d1` | `assets/gallery/web/photo-08.jpg` |
| `c653f53f62c19b02e9a5f1e7c61b9234` | `assets/gallery/web/photo-09.jpg` |
| `709c91ab78b7a5943ae3e8d0ce4bbe08` | `assets/gallery/web/photo-010.jpg` |
| `0cf01eab18a488c278a7701f0900faff` | `assets/gallery/web/photo-011.jpg` |
| `8c8565973cb6e6e7cc69be72fc32a853` | `assets/gallery/web/photo-012.jpg` |
| `10f4ae524c167d9d7f8dd963fb128c40` | `assets/gallery/web/photo-013.jpg` |
| `c648ea4b562626f73a8073ade5fb284f` | `assets/gallery/web/photo-014.jpg` |
| `ebbc2d3ebbca07e72f0f83841fc9de06` | `assets/gallery/web/photo-015.jpg` |

Path notes: images referenced directly in `index.html` are bundled by Vite. Images referenced
only from JS strings (gallery) must be served at runtime — `/assets/...` is served by
Express (`app.use('/assets', …)`) and by Vite dev, so use absolute `/assets/gallery/web/...`
paths. `/images` is **not** served by Express, so reference the avatar from HTML (`<img src="images/web/avatar.webp">`) so Vite bundles it.
Add `loading="lazy"` and `decoding="async"` to gallery images; give the hero avatar explicit width/height.

---

## 7. Quality bar

- Pixel-faithful to the design at 1440px, ~1024px, ~768px and 390px (all media queries are in the design CSS).
- Hover tilt effects only on `(hover: hover)` devices (already in the CSS); photo captions always visible on touch.
- `prefers-reduced-motion`: animations off (already in CSS); also stop the Labs auto-step interval.
- Accessibility: real `<button>`/`<a>`, labels on inputs, `aria-expanded` on hamburger/chat toggles, `aria-pressed` on filter tabs, alt text on photos (copy from the design's `PHOTOS` data), visible focus rings, colour contrast as designed.
- No console errors; Lighthouse performance sane on mobile (don't re-add Three.js).

---

## 8. Done = all of these pass

1. `npm run build` succeeds; `npm start` → `http://localhost:3000` renders the new homepage.
2. Light/dark toggle works, persists across reload, no flash on load.
3. Mobile menu opens/closes; all anchor links scroll to the right section.
4. Contact form posts to `/api/contact` (check server log / Telegram).
5. Résumé dialog posts to `/api/download-lead`, then the PDF actually downloads.
6. Each Labs launch posts `/api/sim-access`, then opens the correct sim page, and the sim page still works and still says "← PORTFOLIO".
7. Hub posts `/api/hub-access`, then opens Notion.
8. Live chat connects (SSE) and sends a message via `/api/chat/message`.
9. Gallery filters, lightbox (click, ←/→, Esc) work.
10. `docker build .` succeeds (the Dockerfile copies `js`, `css`, `assets`, `ResumePDF` — make sure nothing new lives outside those + `dist`).
11. Commit on branch `redesign` with a clear message. Do not push to `main`.

---

## 9. Open questions to confirm with the owner (don't guess)

- **Instagram handle:** the current code links `@whoisarun.visuals`; the owner may now use `@thisisarun.visuals`. Ask which is correct.
- **Domain:** deploy config uses `arunjitk.org`; confirm that's still the live domain for OG/canonical URLs.
- **Easter eggs:** the old homepage had a `` ` `` terminal and Konami code. The redesign dropped them — ask whether to bring them back.
- **Photo captions/locations:** captions in the design were written from the photo content; locations were intentionally left out. The owner may want to add locations.
- `design-handoff/` can be deleted after integration (or added to `.dockerignore`).
