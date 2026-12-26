<p align="center">
  <img src="tizen/public/icon.png" width="112" alt="Pelagica app icon">
</p>

<h1 align="center">Pelagica Legacy</h1>

<p align="center">
  A modern Jellyfin experience for older Samsung Smart TVs.
</p>

<p align="center">
  <a href="https://github.com/Suz41/Pelagica-Legacy/releases"><img src="https://img.shields.io/github/v/release/Suz41/Pelagica-Legacy?include_prereleases&label=release" alt="Release"></a>
  <a href="https://github.com/Suz41/Pelagica-Legacy/actions/workflows/tizen55.yml"><img src="https://github.com/Suz41/Pelagica-Legacy/actions/workflows/tizen55.yml/badge.svg?branch=main" alt="Build status"></a>
  <img src="https://img.shields.io/badge/Tizen-5.5-blue" alt="Tizen 5.5">
  <img src="https://img.shields.io/badge/Chromium-69-blue" alt="Chromium 69">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-GPL--3.0-green" alt="GPL-3.0"></a>
</p>

<p align="center">
  <a href="https://github.com/Suz41/Pelagica-Legacy/releases/download/v4.20.2-tizen55-preview.3/Pelagica-Tizen55.wgt"><strong>Download Preview 3 (.wgt)</strong></a>
  &nbsp;·&nbsp;
  <a href="https://github.com/Suz41/Pelagica-Legacy/releases">All releases</a>
  &nbsp;·&nbsp;
  <a href="#installation">Installation</a>
  &nbsp;·&nbsp;
  <a href="LEGACY-TIZEN55.md">Technical notes</a>
</p>

> [!IMPORTANT]
> **Experimental preview.** Preview 1 installed but hit a black screen on a real Tizen 5.5 TV due to the local module MIME check. Preview 2 fixed startup on a physical Tizen 5.5 TV, but the tester reported oversized and misaligned UI. Preview 3 corrects viewport sizing, legacy CSS and grid pagination, and reduces rendering work. Retesting Preview 3 on hardware is required. This is an unofficial downstream port of [Pelagica](https://github.com/PelagicaApp/pelagica), not an official release or a new client built from scratch.

## About

Pelagica Legacy adapts Pelagica 4.20.0 to the older web engine used by Samsung TVs running Tizen 5.5. It keeps the original TV frontend, Jellyfin integration and native AVPlay playback path while addressing newer JavaScript and CSS requirements.

The goal is to make the modern Pelagica experience usable on legacy TVs without unnecessary server-side transcoding, including when connected to a [Fishbowl](https://github.com/Suz41/Fishbowl) Jellyfin server on Android.

## Compatibility

| Platform | Status |
| :--- | :--- |
| Samsung Tizen 5.5 / Chromium 69 | Preview 2 startup verified on a real TV; Preview 3 layout/playback validation pending |
| Samsung Tizen 5.0 and older | Not targeted |
| Newer Tizen versions | Use upstream Pelagica where supported |
| Jellyfin / Fishbowl | Intended server compatibility; real-device playback validation pending |
| Package | Unsigned Tizen web widget (.wgt) |

The Preview 3 widget version is 4.20.2 (upstream base 4.20.0). The legacy package uses a separate application ID, `Pel55Legcy.pelagica`, to avoid replacing the upstream installation. Codec, HDR and audio capabilities vary by TV model and firmware.

## Features

The original Pelagica TV application is the starting point, including its library browsing, media details, search, favorites, customizable home sections, localization, themes and playback controls. Feature parity is a goal, not yet a hardware-verified claim.

### Legacy-specific changes

- **JavaScript:** Chromium 69 target, early Core-JS polyfills, classic local-file bundle and startup diagnostics (fixes Preview 1’s confirmed module MIME failure).
- **CSS:** Compatibility processing for Tailwind v4 output, including cascade layers, logical properties, colors, selectors, viewport units, responsive flex spacing, and CSS-only poster/thumbnail ratios. The layout uses the actual widget viewport and scales down for 720p/HD displays.
- **Playback:** AVPlay source initialization, buffering watchdog, native playback error recovery and display sizing.
- **Direct Play:** Conservative device profile and H.264 fallback to reduce unnecessary server-side conversion where the TV supports the source.
- **Subtitles:** ASS/SSA requests server-converted WebVTT in legacy mode; unsupported JASSUB worker/WASM assets are omitted.
- **Remote navigation:** Original controls retained; immediate focused scrolling and a bounded inactive-layer cache reduce legacy rendering overhead. Real-TV remote behavior still needs testing.

## Installation

### Option 1 — Add to Apps2Samsung

This is the recommended way to keep Pelagica Legacy available alongside your other Apps2Samsung apps.

1. Open [Apps2Samsung](https://github.com/Apps2Samsung/Apps2Samsung) on your computer or phone.
2. Go to **Settings → Installing → Your sources**.
3. Add this GitHub repository:

   ```text
   https://github.com/Suz41/Pelagica-Legacy
   ```

4. Enable beta/pre-release versions if the preview does not appear.
5. Select your Samsung TV, select Pelagica Legacy and install.

If repository discovery does not show the pre-release, add the [release page](https://github.com/Suz41/Pelagica-Legacy/releases/tag/v4.20.2-tizen55-preview.3) or the [direct WGT URL](https://github.com/Suz41/Pelagica-Legacy/releases/download/v4.20.2-tizen55-preview.3/Pelagica-Tizen55.wgt) as the source instead.

See the [Apps2Samsung FAQ](https://github.com/Apps2Samsung/Apps2Samsung/wiki/FAQ) for source, signing and installation help. This method adds a personal source; the app is not yet included in the default community catalog.

### Option 2 — Install the WGT directly

1. Download [Pelagica-Tizen55.wgt](https://github.com/Suz41/Pelagica-Legacy/releases/download/v4.20.2-tizen55-preview.3/Pelagica-Tizen55.wgt).
2. Enable [Developer Mode](https://github.com/Apps2Samsung/Apps2Samsung/wiki/FAQ#developer-mode) on the TV and configure the installer device's IP address as required.
3. Connect your TV in Apps2Samsung.
4. On the Install tab, choose **Install a file…** and select the WGT.
5. Let Apps2Samsung sign the widget using a valid certificate for your TV, then install it.

The WGT is intentionally **unsigned**. It must be signed before installation. Keep the same signing certificate for updates to preserve app settings when possible.

### Connect to Jellyfin or Fishbowl

Launch Pelagica Legacy and enter your server's LAN address, for example:

```text
http://192.168.1.100:8096
```

Replace the example address and port with your actual Jellyfin server details. Ensure your TV can reach the server. Fishbowl users do not need an extra Pelagica Docker backend for ordinary Jellyfin playback; optional upstream backend-dependent integrations may still require additional setup.

## Verification status

| Check | Result |
| :--- | :--- |
| TypeScript compilation | Passed |
| Vite production build | Passed |
| JavaScript syntax and selected legacy compatibility checks | Passed |
| CSS layer/property lowering checks | Passed |
| WGT archive integrity and Tizen 5.5 manifest | Passed |
| Modern Chromium startup with selected APIs removed | Passed |
| [GitHub Actions build #1](https://github.com/Suz41/Pelagica-Legacy/actions/runs/51974789671) | Passed |
| Local-file classic startup and consent dismissal | Passed |
| Missing-bundle diagnostic regression | Passed |
| Physical Tizen 5.5 startup (Preview 2) | Passed; layout issues reported |
| Preview 3 native Tizen runtime and UI/playback | Real-TV retest pending |
| Local-file layout, D-pad/Enter, library navigation, poster ratios, grid pagination (mock server) | Passed at 1280×720, 1366×768 and 1920×1080 |
| Physical TV Jellyfin login and remote navigation | Pending |
| AVPlay, Direct Play, seek, HDR, audio tracks and subtitles | Pending |

### Known limitations

- Compatibility fallbacks may alter spacing, colors or focus styling in some views.
- ASS/SSA styling and placement may be lost during WebVTT conversion. PGS/VobSub support has not been added.
- H.264, HEVC, VP9, AC3/EAC3, surround audio and HDR depend on the physical TV and server profile. This port cannot add codecs missing from the TV.
- Playback may still require remuxing or transcoding. Direct Play is preferred, not guaranteed.
- The browser smoke test uses a modern Chromium engine and stubbed Samsung web APIs; it is not a substitute for hardware testing.

See [LEGACY-TIZEN55.md](LEGACY-TIZEN55.md) for the complete compatibility audit and real-device test plan.

## Build from source

Requirements: Node.js 24, pnpm 11.25.0, Python 3 and Git.

```bash
git clone https://github.com/Suz41/Pelagica-Legacy.git
cd Pelagica-Legacy
npm install --global pnpm@11.25.0
pnpm --filter @pelagica/tizen... install --frozen-lockfile
pnpm --filter @pelagica/tizen build
python3 tizen/scripts/package-legacy.py
```

Output: `Pelagica-Tizen55.wgt` at the repository root.

The [Tizen 5.5 workflow](.github/workflows/tizen55.yml) builds the widget and uploads an unsigned artifact. Tags matching `tizen55-v*` also trigger automated preview publishing. The public previews are published from verified unsigned builds.

## Roadmap

- [x] Legacy build target and dependency compatibility pass
- [x] CSS and browser API fallbacks
- [x] AVPlay recovery improvements and conservative playback profile
- [x] Automated WGT build and public preview
- [x] Confirm Preview 1 startup failure on a physical TV and implement a classic-bundle fix
- [x] Retest Preview 2 startup on a physical Tizen 5.5 TV
- [x] Correct legacy layout and run multi-resolution browser tests
- [ ] Retest Preview 3 UI and remote navigation on physical Tizen 5.5
- [ ] Validate playback, subtitles, remote navigation, audio and HDR
- [ ] Submit to the Apps2Samsung community catalog after device/emulator validation

## Contributing

Hardware testing is especially welcome. When reporting a problem, include:

- TV model, Tizen version and firmware
- Pelagica Legacy release, Jellyfin server version and installation method
- Steps to reproduce and expected behavior
- For playback issues, container, video/audio codecs, subtitle type and Jellyfin transcode reason
- Relevant sanitized Apps2Samsung, TV or Jellyfin logs (remove tokens, passwords and private addresses)

Submit code fixes through pull requests to this repository. Report legacy-specific bugs here rather than to upstream Pelagica.

## Acknowledgements and license

- **[PelagicaApp/pelagica](https://github.com/PelagicaApp/pelagica)** and its contributors created the original application, UI, player and Jellyfin integration. This fork is based on upstream commit [83c9655](https://github.com/PelagicaApp/pelagica/commit/83c9655e3f19e51accd0899241bce9e758922434).
- The upstream project credits [finetic](https://github.com/AyaanZaveri/finetic) as design inspiration and [Streamyfin](https://streamyfin.app/) for its demo Jellyfin server.
- [Jellyfin](https://jellyfin.org/) provides the media server platform.
- [Apps2Samsung](https://github.com/Apps2Samsung/Apps2Samsung) provides sideloading and certificate tools.

Pelagica Legacy is distributed under the **GNU General Public License v3.0**, unchanged from upstream. See [LICENSE](LICENSE) and the [original project README](https://github.com/PelagicaApp/pelagica/blob/83c9655e3f19e51accd0899241bce9e758922434/README.md).

This project is not affiliated with Samsung, Jellyfin or the official Pelagica project. It is designed to access your own authorized Jellyfin media library.
