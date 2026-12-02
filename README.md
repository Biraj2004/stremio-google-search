<div align="center">

<img src="./chrome/images/icon_128x128.png" alt="Stremio Google Search Logo" width="96" height="96" />

# Stremio Google, DuckDuckGo & Brave Search

**One-click Stremio Web shortcuts injected directly into your search results.**

[![Version](https://img.shields.io/badge/version-2.0.0-blue.svg?style=flat-square)](./package.json)
[![Manifest V3](https://img.shields.io/badge/manifest-v3%20(Chrome%20%7C%20Edge%20%7C%20Opera)-informational?style=flat-square)](./chrome/manifest.json)
[![Manifest V2](https://img.shields.io/badge/manifest-v2%20(Firefox)-informational?style=flat-square)](./firefox/manifest.json)
[![Tests](https://img.shields.io/badge/tests-29%20passing-brightgreen.svg?style=flat-square)](./test/extension.test.js)
[![Linter](https://img.shields.io/badge/web--ext%20lint-0%20warnings-brightgreen.svg?style=flat-square)](./firefox)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg?style=flat-square)](./LICENSE)

<p align="center">
  <a href="#-overview">Overview</a> •
  <a href="#-where-it-works">Where It Works</a> •
  <a href="#-features">Features</a> •
  <a href="#-installation">Installation</a> •
  <a href="#-how-it-works">How It Works</a> •
  <a href="#-development-workflow">Development</a> •
  <a href="#-license">License</a>
</p>

</div>

---

## 📖 Overview

**Stremio Google Search** seamlessly connects your everyday web searches with [Stremio Web](https://web.stremio.com/). When you search for any film or television show on **Google**, **DuckDuckGo**, or **Brave Search**, the extension inspects the page for recognized IMDb identifiers (`tt\d+`) and instantly injects a native-feeling **"Watch on Stremio"** action button that opens directly in Stremio Web in a new tab—with no desktop app prompt, popup, or extra noise.

If streaming options or knowledge cards are shown by the search engine, Stremio integrates directly into the card. If no native card exists, an unobtrusive floating button appears at the bottom of the viewport so you can open the title in Stremio Web with a single click.

---

## 🌍 Where It Works

### Target Player
- **Stremio Web Only**: [`https://web.stremio.com/`](https://web.stremio.com/) — opens movies and series in a new tab (`https://web.stremio.com/#/detail/{movie|series}/{tt...}`) with no desktop app prompt, popup, or sound.

### Supported Search Engines (HTTPS)

| Search Engine | Matched URLs | Integration Style |
| :--- | :--- | :--- |
| **Google Search** | `https://*.google.com/search*`, `https://google.com/search*` | Replaces default watch provider (keeping watchlist actions), or falls back to side `#floating-btn` |
| **DuckDuckGo** | `https://*.duckduckgo.com/*`, `https://duckduckgo.com/*` | Injects horizontally into sidebar **Quick links** (`about` / `about-redesign`), or falls back to `#floating-btn` |
| **Brave Search** | `https://search.brave.com/*`, `https://*.search.brave.com/*` | Displays side `#floating-btn` using `#infobox` or `<cite>` IMDb detection (without altering `#infobox`) |

### Supported Browsers

| Browser | Manifest Version | Engine | Package / Folder | Status |
| :--- | :---: | :--- | :--- | :---: |
| **Google Chrome** | V3 | Chromium | [`chrome/`](./chrome) / `stremio-google-search-chrome-v2.0.0.zip` | ![Ready](https://img.shields.io/badge/Ready-brightgreen?style=flat-square) |
| **Brave Browser** | V3 | Chromium | [`chrome/`](./chrome) / `stremio-google-search-chrome-v2.0.0.zip` | ![Ready](https://img.shields.io/badge/Ready-brightgreen?style=flat-square) |
| **Microsoft Edge** | V3 | Chromium | [`chrome/`](./chrome) / `stremio-google-search-chrome-v2.0.0.zip` | ![Ready](https://img.shields.io/badge/Ready-brightgreen?style=flat-square) |
| **Opera / Vivaldi** | V3 | Chromium | [`chrome/`](./chrome) / `stremio-google-search-chrome-v2.0.0.zip` | ![Ready](https://img.shields.io/badge/Ready-brightgreen?style=flat-square) |
| **Mozilla Firefox (Desktop & Android)** | V2 | Gecko | [`firefox/`](./firefox) / `stremio-google-search-firefox-v2.0.0.zip` | ![Ready](https://img.shields.io/badge/Ready-brightgreen?style=flat-square) |

---

## ✨ Features

- 🎬 **Native Media Action Integration**: Adds a styled Stremio button directly into Google's "Ways to watch" panel without displacing watchlist actions.
- 🦆 **DuckDuckGo Quick Links**: Hooks into DuckDuckGo's sidebar knowledge cards (`about` & `about-redesign`) to insert a Stremio link in Quick links, with FAB fallback.
- 🦁 **Brave Search Floating Button**: Reads Brave Search's `#infobox` (or `<cite>` organic results) and shows the side floating button cleanly above any existing bottom-right widgets, with a 0.75s appear delay, 250px scroll-hide, blink-hide, and instant scroll-up reappear.
- 🎯 **Floating Action Button (FAB) Fallback**: Displays a clean, non-intrusive floating button if standard search cards are absent or minimized.
- ⏱️ **Dismissal Gesture**: Long-press or click-and-hold the floating button for 1 second to dismiss it if it gets in the way.
- ⚡ **SPA & Dynamic Navigation Ready**: Monitors DOM mutations using a debounced observer to ensure results are detected during client-side search query transitions without page refreshes.
- 🔒 **Zero-Permission & Security Hardened**: Zero `innerHTML`/`eval` usage, zero network calls or tracking, zero browser permissions/background scripts, HTTPS-only content script matching, strict `imdb.com` + `tt\d+` validation, `noopener noreferrer` new-tab links, and full adherence to Mozilla's `data_collection_permissions: ["none"]`.
- 📱 **Mobile & Desktop Views Supported**: Adapts layout smoothly whether viewed on desktop screens or mobile viewports.

---

## 🚀 Installation

### Chromium Browsers (Chrome, Brave, Edge, Opera)

1. Clone or download this repository to your local machine:
   ```bash
   git clone https://github.com/Biraj2004/stremio-google-search.git
   ```
2. Open your browser's extension management page:
   - **Chrome**: `chrome://extensions`
   - **Brave**: `brave://extensions`
   - **Edge**: `edge://extensions`
   - **Opera**: `opera://extensions`
3. Toggle **Developer mode** on (typically in the top-right corner).
4. Click **Load unpacked**.
5. Select the [`chrome`](./chrome) directory from this repository.
6. Open Google, DuckDuckGo, or Brave Search and search for a movie (e.g. *Interstellar* or *Breaking Bad*).

### Mozilla Firefox

1. Open Firefox and navigate to:
   ```text
   about:debugging#/runtime/this-firefox
   ```
2. Click **Load Temporary Add-on...**.
3. Select [`firefox/manifest.json`](./firefox/manifest.json).
4. The extension is now active in Firefox.

---

## 🔍 How It Works

```text
[ Search Page (Google / DuckDuckGo / Brave Search) ]
             │
             ▼
    Extract IMDb ID (tt\d+)
             │
     ┌───────┴───────┐
     ▼               ▼
[ Found ]       [ Not Found ]
     │               │
     ▼               ▼
Inspect Page    Do Nothing
Structure
     │
     ├─► Google Watch Options     ──► Prepend Stremio CTA button
     ├─► DuckDuckGo Quick Links   ──► Insert into quick-links list
     ├─► Brave Search             ──► Side Floating Action Button (FAB)
     └─► Standalone Search Result ──► Fallback to Floating Action Button (FAB)
```

1. **Detection**: Upon page idle or DOM update, [`shared/scripts/script.js`](./shared/scripts/script.js) scans for anchor tags referencing `imdb.com/title/tt*` (with `<cite>` fallback on Brave organic results).
2. **Classification**: Detects content type (`movie` vs `series`) based on page metadata, television schema markers, or infobox actions.
3. **Web Linking**: Formats a Stremio Web URL that opens in a new tab:
   ```text
   https://web.stremio.com/#/detail/{contentType}/{imdbCode}
   ```
4. **Rendering**:
   - On desktop Google: replaces the default streaming provider button with Stremio (preserving watchlist buttons), prioritizing `#rhs` Knowledge Panel IMDb links.
   - On DuckDuckGo: clones and inserts an item horizontally into the "Quick links" grid/bar.
   - On Brave Search: displays the side `#floating-btn` using `#infobox` or `<cite>` IMDb detection without altering `#infobox`.
   - On minimal results / FAB fallback: spawns `#floating-btn` with a `0.75s` appear delay, automatic clearance above existing bottom-right widgets, `250px` scroll-down blink-hide, and instant scroll-up reappear.

---

## 🛠️ Development Workflow

The project uses a unified [`shared`](./shared) folder for source scripts and styles, which are copied to the browser-specific target folders during build or sync.

### File Structure

```
├── shared/              # Primary source files (edit here)
│   ├── scripts/
│   │   └── script.js    # Content script
│   └── styles/
│       └── styles.css   # Injected stylesheet
├── chrome/              # Chrome Manifest V3 distribution
│   ├── manifest.json
│   ├── images/
│   ├── scripts/
│   └── styles/
├── firefox/             # Firefox Manifest V2 distribution
│   ├── manifest.json
│   ├── images/
│   ├── scripts/
│   └── styles/
├── test/                # Automated test suite
│   └── extension.test.js
├── extensions/          # Packaged zip archives for each variation
│   ├── stremio-google-search-chrome-v2.0.0.zip   # Contains stremio-google-search-chrome-v2.0.0/
│   └── stremio-google-search-firefox-v2.0.0.zip  # Contains stremio-google-search-firefox-v2.0.0/
├── sync.js              # Node.js cross-platform sync runner
├── sync.ps1             # PowerShell sync script
├── sync.sh              # Bash sync script
├── build.js             # Zip packaging script
├── package.json
└── LICENSE              # MIT License
```

### Common Commands

Always make edits in [`shared/`](./shared), then run the following commands:

| Task | Command | Description |
| :--- | :--- | :--- |
| **Sync Files** | `npm run sync` | Copies `shared/` contents to `chrome/` and `firefox/` |
| **Run Tests** | `npm test` | Runs the test suite via Node.js native test runner |
| **Lint Extension**| `npm run lint` | Runs official `web-ext lint` on the Firefox add-on |
| **Build Releases**| `npm run build` | Synchronizes files and outputs ready-to-publish `.zip` files in `extensions/` |

---

## 🧪 Testing

The repository includes automated unit and integration tests powered by Node's built-in `node:test` framework:

```bash
npm test
```

Tests verify:
- ✅ **Manifest Validity & Least Privilege**: Checks JSON syntax, HTTPS-only matches, icon files, Gecko/Android permissions, and absence of unnecessary permissions/popups.
- ✅ **Sync Integrity**: Verifies exact byte matching between `shared/`, `chrome/`, and `firefox/`.
- ✅ **IMDb Parsing**: Validates title extraction across Google, DuckDuckGo, and Brave Search `<cite>` results while rejecting spoofed non-IMDb hosts.
- ✅ **DOM Injections**: Tests button creation, CTA styling, duplicate prevention, and fallback FAB triggering.
- ✅ **Security & Privacy**: Audits against unsafe HTML/eval/network/storage APIs, validates `tt\d+` URL construction, verifies strict hostname dispatch, and checks cloned-link attribute sanitization.
- ✅ **Interaction Handlers**: Tests long-press timer dismissal and scroll-hiding mechanisms.
- ✅ **Release Archives**: Verifies zip contents and root folder structure for both Chrome/Edge/Opera and Firefox builds.

---

## 📄 License

This project is open-source software licensed under the **[MIT License](./LICENSE)**.
