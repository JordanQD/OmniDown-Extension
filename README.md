<p align="center">
  <img src="assets/icons/omnidown.png" alt="OmniDown Connect" width="112" />
</p>

<h1 align="center">OmniDown Connect</h1>

<p align="center">
  Companion browser extension for <a href="https://github.com/JordanQD/OmniDown"><strong>OmniDown</strong></a> — capture browser downloads and HLS/DASH media directly into your native WinUI 3 download manager.
</p>

<p align="center">
  <strong>English</strong> · <a href="README.zh-CN.md">简体中文</a>
</p>

<p align="center">
  <a href="https://github.com/JordanQD/OmniDown-Extension/releases"><img src="https://img.shields.io/github/v/release/JordanQD/OmniDown-Extension?include_prereleases&label=Release" alt="Release" /></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-blue.svg" alt="License: MIT" /></a>
  <img src="https://img.shields.io/badge/Manifest-V3-0078D6.svg" alt="Manifest V3" />
  <img src="https://img.shields.io/badge/Built%20with-WXT%20%2B%20Vue%203-42b883.svg" alt="WXT + Vue 3" />
  <a href="https://github.com/JordanQD/OmniDown"><img src="https://img.shields.io/badge/Desktop-OmniDown-512BD4.svg" alt="Desktop: OmniDown" /></a>
</p>

---

> **OmniDown Connect** is adapted from [AnInsomniacy/rayburst-connect](https://github.com/AnInsomniacy/rayburst-connect) specifically for **[OmniDown](https://github.com/JordanQD/OmniDown)** on Windows. It communicates strictly with the local OmniDown Extension API on `127.0.0.1` (default port `16800`) and collects **zero telemetry**.

## Screenshots

| Popup Dashboard | Settings |
| --- | --- |
| ![OmniDown Connect Popup](docs/assets/popup.png) | ![OmniDown Connect Settings](docs/assets/settings.png) |

## Features

- **Download Interception**: Automatically captures browser downloads and hands them off to OmniDown for multi-threaded acceleration.
- **Page Media Discovery**: Detects HLS/DASH on-demand and live streams without interrupting playback; inspect manifests, choose tracks, and send them to OmniDown from the Sniffer tab, sidebar, or full-page workspace.
- **Smart Filtering & Per-Site Rules**: Ordered pipeline for Alt-click bypass, URL schemes, glob-pattern site rules (e.g. `*.github.com`), MIME types, file extensions, and minimum file size.
- **Magnet, Torrent & Context Menu**: Captures `magnet:` and `.torrent` links and adds right-click context menu actions for links, images, audio, and video.
- **Cookie & Header Forwarding**: Preserves authenticated download sessions by forwarding required cookies and filtered headers strictly to `127.0.0.1`.
- **Real-Time Popup Dashboard**: Live download/upload speeds, task counts, progress list, pause/resume, and show-in-folder controls.
- **Windows Appearance & Fluent Accent Sync**: Reads Windows theme and language preferences from the running OmniDown desktop app, with WinUI-styled light/dark accent color mapping.
- **27 Languages & Diagnostics**: Full i18n coverage plus a privacy-sanitized diagnostic log with one-click export.

---

## Installation

### Option 1: Pre-built Package from GitHub Releases (Recommended)

No Node.js or build tools required. See **[docs/INSTALL.md](docs/INSTALL.md)** for the full step-by-step guide (Chinese), or follow the quick steps below:

1. Download `OmniDown-Connect-*-chromium-mv3.zip` (for Chrome / Edge) or `OmniDown-Connect-*-firefox-mv3.zip` (for Firefox) from [GitHub Releases](https://github.com/JordanQD/OmniDown-Extension/releases).
2. **Extract the `.zip`** into a permanent folder (do not delete this folder after loading).
3. Load the extension in your browser:
   - **Chrome / Edge**: Open `chrome://extensions` (or `edge://extensions`) → enable **Developer mode** → click **Load unpacked** → select the extracted folder.
   - **Firefox**: Open `about:debugging#/runtime/this-firefox` → click **Load Temporary Add-on...** → select `manifest.json` inside the extracted folder.

### Option 2: Build from Source

```bash
git clone https://github.com/JordanQD/OmniDown-Extension.git
cd OmniDown-Extension
pnpm install

# Chrome / Edge → .output/chromium-mv3
pnpm build

# Firefox → .output/firefox-mv3
pnpm build:firefox
```

### Connect to OmniDown
1. Launch **[OmniDown](https://github.com/JordanQD/OmniDown/releases)** and open **Settings → Advanced → Browser Extension API**.
2. Copy the **API Port** (default `16800`) and **API Secret**.
3. Open **OmniDown Connect → Options**, enter the port and secret, and verify the connection status.

---

## FAQ

<details>
<summary><strong>Do I need the OmniDown desktop app?</strong></summary>

Yes. OmniDown Connect sends downloads and media jobs to the local OmniDown HTTP API on `127.0.0.1:16800` by default.

</details>

<details>
<summary><strong>Why does the extension request broad host permissions?</strong></summary>

Broad host permissions (`*://*/*`) are required for `cookies` and `webRequest` APIs so authenticated downloads and media sniffing work on any site. Cookies and request metadata are only forwarded to your local OmniDown instance on `127.0.0.1`, and forwarding can be disabled anytime in Options.

</details>

<details>
<summary><strong>Does this extension collect any telemetry?</strong></summary>

No. All settings, diagnostics, and discovered media state remain local on your machine. See [PRIVACY_POLICY.md](PRIVACY_POLICY.md) for details.

</details>

---

## Development

| Command | Description |
| --- | --- |
| `pnpm dev` | Start Chrome development build with hot reload |
| `pnpm dev:firefox` | Start Firefox development build with hot reload |
| `pnpm build` | Production build → `.output/chromium-mv3/` |
| `pnpm build:firefox` | Production build → `.output/firefox-mv3/` |
| `pnpm zip` | Package Chromium `.zip` |
| `pnpm zip:firefox` | Package Firefox `.zip` |
| `pnpm test` | Run unit & integration tests (Vitest) |
| `pnpm compile` | TypeScript type check (`vue-tsc --noEmit`) |
| `pnpm lint` | Run ESLint |
| `pnpm lint:i18n` | Verify i18n key parity across all 27 locales |
| `pnpm format:check` | Verify Prettier formatting |

---

## License & Acknowledgments

- Licensed under the [MIT License](LICENSE).
- Forked and adapted from [AnInsomniacy/rayburst-connect](https://github.com/AnInsomniacy/rayburst-connect) (Copyright © 2025-present AnInsomniacy).
- WinUI web styling and accent color references:
  - [Furry-Xiyi/WinUIonWeb](https://github.com/Furry-Xiyi/WinUIonWeb)
  - [winuihub/winonweb](https://github.com/winuihub/winonweb)
