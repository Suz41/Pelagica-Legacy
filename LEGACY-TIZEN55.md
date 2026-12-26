# Pelagica Legacy 5.5 — experimental port

Unofficial downstream build of Pelagica 4.20.0, upstream commit `83c9655e3f19e51accd0899241bce9e758922434`, https://github.com/PelagicaApp/pelagica. The source is GPL-3.0; see LICENSE. Upstream was not modified. Legacy patch 4.20.1 (Preview 2) is a development candidate, not a certified or hardware-verified release.

## Installation

In Apps2Samsung select a custom WGT, choose `Pelagica-Tizen55.wgt`, and sign/install with the certificate for your TV. The package is an **unsigned ZIP-format web widget**, not a Samsung-signed distributable. The installer must rebuild signatures using the user's own valid Samsung certificate. A separate application ID (`Pel55Legcy.pelagica`) avoids replacing the original Pelagica. Minimum manifest version is 5.5. Use only with your own media and authorized Jellyfin server.

After launch enter the Fishbowl server's LAN address, e.g. `http://<phone-LAN-IP>:8096`, and sign in. No Pelagica Docker backend is necessary for ordinary Jellyfin connection. Optional plugin/backend-dependent features retain the upstream requirements.

## Rebuild

Node 24 and pnpm 11.25.0 were used in development. From this source root:

```sh
pnpm --filter @pelagica/tizen... install --frozen-lockfile
pnpm --filter @pelagica/tizen build
python3 tizen/scripts/package-legacy.py
```

The fork CI builds an unsigned widget artifact on main; tagged builds (tizen55-v*) publish a preview release. The generated package appears in the root as `Pelagica-Tizen55.wgt`. Apps2Samsung can be used to sign it or you can use an existing authorized Samsung Tizen Studio signing profile. Do not redistribute signed widgets with private credentials. The package contains no certificates or user/server secrets.

## Preview 2: confirmed black-screen root cause

A physical Tizen 5.5 TV rejected Preview 1's module scripts with the following console error: the local `file://` responses had an empty MIME type and strict module MIME checking prevented the app from loading. The previous HTTP smoke test did not expose that failure.

- The Tizen production build now emits one classic IIFE JavaScript bundle, no modulepreload, no dynamic module loading at runtime, and relative local stylesheet/script paths without crossorigin. All route code is included in the bundle; CSS is consolidated.
- The startup screen and watchdog run independently of React, displaying startup errors and a timeout rather than a silent black screen.
- Styled ASS rendering was already disabled in legacy mode; the unsupported JASSUB module-worker and WASM assets are now excluded from the package. The server-converted WebVTT path remains.
- The packaged app no longer tries to fetch a nonexistent local HTTP backend endpoint for server discovery.
- The exported WGT uses numeric version 4.20.1 so it can be installed as an update; the original upstream base remains 4.20.0.

## Changes and dependency audit

- Vite targets Chrome 69 for JS/CSS. The legacy build mode `tizen55` isolates behavior. Entry bootstraps core-js 3.52.0 before loading the app, and adds a MediaQueryList listener compatibility shim for old Chromium. Core-js postinstall scripts are explicitly disabled.
- Retained upstream React 19, React Query v5, Norigin, Base UI, Jellyfin SDK, Video.js and the original routes/components. Bundler transpiles dependencies and syntax verification covers emitted JS including workers. This is a compatibility audit and not a complete security audit. Existing dependency resolver updated some transitive browserslist metadata in the lockfile. New build tools: Lightning CSS 1.33.0, PostCSS 8.5.32, selector parser 7.1.7 and Acorn 8.18.0.
- Tailwind v4 stays as a source utility generator. Post-build CSS lowers cascade layers, registered custom properties, :is/:where/:has variants, modern color fallbacks and individual transforms. Aspect ratio is maintained using measured widths with ResizeObserver and a mutation observer; flex gap uses feature-detected adjacent margins (including fractional spacing and card-spacing); logical margin, padding and inset declarations have physical LTR fallbacks. Some complex color mixes use the existing opaque fallbacks, hover/focus styling can vary; mixed nested selector specificity, wrap gaps and unusual layout combinations remain unverified on TV. Variable font support is firmware-dependent.
- Original AVPlay interface retained. 1920x1080 AVPlay display coordinates, optional 15-second buffer timeout, callbacks installed after opening the stream, stale callback suppression, rearmed stall watchdog, native play-error handling, conservative legacy H.264 support, excludes AV1, advertises AC3/EAC3 for MP4 and MKV and requests H.264 on existing transcode fallback. HEVC/VP9 remain browser capability-probed, so the profile can remain conservative and server may still transcode. This does NOT guarantee HDR, 5.1, passthrough or hardware decoding on every Tizen 5.5 TV.
- Styled ASS/SSA rendering is deliberately replaced by Jellyfin WebVTT conversion in legacy mode because JASSUB's module-worker/WASM requirements are too modern. Text is retained if the server supports conversion, but signs, styles and placement may be lost. PGS/VobSub is not newly supported. Preview 2 excludes JASSUB assets entirely and the ASS route requests VTT for this build. No other feature parity claim is made.

## Verification

- TypeScript project build and Vite production build passed.
- Static verification requires a classic startup bundle with no import/export, dynamic import or import.meta, and rejects optional chaining and nullish coalescing. This is not full Chromium 69 engine conformance.
- CSS parser verification confirms all generated @layer and @property wrappers removed; output is not a full all-selector or layout validation.
- Local HTTP browser smoke test used a modern headless Chromium with Tizen 5.5 user-agent and deleted four modern APIs before startup: flatMap, queueMicrotask, Object.fromEntries, Promise.allSettled (also removed Array.flat). Polyfills restored all checked APIs, Pelagica server/login and consent page rendered with dark background; no uncaught JS error. Samsung webapis was stubbed. No real credentials, server or video were used. A benign /api/server-address 404 occurred on the static preview. A tester subsequently confirmed the Preview 1 black screen on real hardware via the TV debug log. A local Chromium file-origin test reproduced the failed module load and the fixed classic bundle reached the login and consent UI. The corrected Preview 2 still requires a real-TV retest. Native AVPlay, server sign-in, navigation, and media playback remain unverified.

Optional local regression test (Playwright and a Chromium executable must already be installed):

```sh
PLAYWRIGHT_MODULE=/path/to/playwright CHROMIUM_PATH=/path/to/chromium node tizen/scripts/smoke-local.cjs
```

The test uses the packaged file origin, removes selected modern APIs, checks login and consent dismissal, and removes the application bundle in a temporary test copy to check the visible error fallback.

## Recommended real-device validation for Fishbowl

1. Install and launch on Tizen 5.5 using Apps2Samsung; check startup, back, D-pad and connection form.
2. Sign in to Fishbowl, browse home, details, library, search and favorites; verify cards, spacing, overlay focus and scroll behavior.
3. Play a H.264/AAC MKV or MP4. Confirm Jellyfin reports Direct Play; test resume, seek, stop and next episode.
4. Try HEVC with AC3/EAC3 5.1, switch audio, verify server's playback report and watch for unintended transcode. Test SRT/VTT and converted ASS, then a forced lower-quality transcode. Check HDR only on hardware supporting the source format.
5. Track Fishbowl CPU, temperature, playback stalls and session details; report device model, TV log and server transcode reasons on failures.
