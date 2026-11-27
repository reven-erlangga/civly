# Civly Desktop — System Requirements

> Minimum and recommended hardware specifications for running Civly smoothly.

---

## Quick Reference

| Spec | Minimum | Recommended |
|---|---|---|
| **OS** | macOS 10.15+, Windows 10+, Ubuntu 20.04+ | macOS 13+, Windows 11+, Ubuntu 22.04+ |
| **CPU** | 4 cores (Intel i3 / Apple M1) | 8+ cores (Intel i7 / Apple M2+) |
| **RAM** | 4 GB | 8+ GB |
| **Storage** | 500 MB free | 1 GB+ free (SSD preferred) |
| **GPU** | Integrated (Intel UHD / basic) | Dedicated or Apple Silicon GPU |
| **Display** | 1280 × 720 | 1920 × 1080+ |
| **Network** | Not required (offline-first) | Broadband for sync/backup |

---

## Performance Tiers

Civly automatically detects your hardware and adjusts visual quality for the best experience:

### 🟢 High (Full Quality)

**Requirements:** 8+ CPU cores **and** 8+ GB RAM

- Full glass-morphism UI with backdrop blur (20–30px)
- Animated theme transitions (circle reveal)
- Slide/fly/fade entrance animations on all pages
- Shadow elevation on cards and panels
- Pulse glow effects on highlights
- All decorative background gradients

### 🟡 Medium (Reduced Quality)

**Requirements:** 4–7 CPU cores **and** 4–7 GB RAM

- Reduced backdrop blur (8–12px instead of 20–30px)
- Simplified background gradients (fewer radial layers)
- Faster transitions (0.1s instead of 0.15s)
- Card shadows reduced to subtle elevation
- No pulse glow animations
- Theme transition uses simple fade (0.3s)

### 🔴 Low (Flat / No Effects)

**Requirements:** < 4 CPU cores **or** < 4 GB RAM

- No backdrop blur at all (flat surfaces)
- No box shadows
- No CSS transitions or animations
- No entrance animations (instant appear)
- No theme reveal animation (instant switch)
- No background gradients
- Pure flat UI for maximum performance

---

## Platform-Specific Notes

### macOS

- **Minimum:** macOS 10.15 (Catalina) — required for Tauri 2 compatibility
- **Recommended:** macOS 13 (Ventura) or later for best WebKit performance
- Apple Silicon (M1/M2/M3/M4) Macs are strongly recommended — they handle glass effects effortlessly
- Intel Macs with dedicated GPU (AMD Radeon) will run at **High** tier
- Intel Macs with integrated-only GPU may fall to **Medium** tier

### Windows

- **Minimum:** Windows 10 (build 1903+) — required for WebView2
- **Recommended:** Windows 11 for the best WebView2 rendering performance
- WebView2 Runtime is required and auto-installed on Windows 10+
- Systems with NVIDIA/AMD dedicated GPU will run at **High** tier
- Older systems with Intel HD Graphics may run at **Medium** tier
- 32-bit systems are **not supported** (Tauri 2 is 64-bit only)

### Linux

- **Minimum:** Ubuntu 20.04 / Fedora 33 / equivalent
- **Recommended:** Ubuntu 22.04+ with GNOME or KDE
- Requires `libwebkit2gtk-4.1` and related GTK libraries
- Wayland and X11 are both supported
- Performance depends heavily on the desktop environment and compositor
- GNOME on Wayland may have slightly higher GPU usage than X11

---

## What Affects Performance

| Factor | Impact | Tier Affected |
|---|---|---|
| Backdrop blur (`backdrop-filter`) | **High** — GPU-intensive | Medium / Low |
| Box shadows | **Medium** — compositing cost | Low |
| CSS transitions | **Low–Medium** — paint cost | Low |
| Entrance animations (slide/fly) | **Low** — one-time cost | Low |
| Background gradients | **Low** — mostly cached | Medium |
| Theme view-transition | **Medium** — full-screen clip-path | Medium / Low |
| Large lists (> 100 items) | **Medium** — DOM node count | All tiers |

---

## Troubleshooting

### App feels sluggish

1. **Check your tier:** Open DevTools → Console → `document.body.classList` — look for `perf-low` or `perf-medium`
2. **Close other apps** — Civly shares GPU resources with other windows
3. **Update GPU drivers** — outdated drivers can cause compositing issues
4. **Disable hardware acceleration** in Tauri if GPU is very old (not recommended)

### Force a performance tier

You can manually set the tier by adding a class to `<body>`:

```javascript
// In DevTools console:
document.body.classList.add('perf-medium');  // or 'perf-low'
```

To revert to auto-detection, remove the class:

```javascript
document.body.classList.remove('perf-low', 'perf-medium');
```

---

## Development Notes

The performance tier system is implemented in:

- **Detection:** `desktop/src/lib/utils/perf.ts` — hardware detection + tier helpers
- **CSS:** `desktop/src/lib/styles/app.css` — `.perf-medium` and `.perf-low` class rules
- **State:** `desktop/src/lib/stores/ui/ui.svelte.ts` — exposes `perfTier` as reactive state
- **Animations:** `desktop/src/lib/guidelines/animations.ts` — tier-aware animation classes
- **Surfaces:** `desktop/src/lib/guidelines/surfaces.ts` — exports `perfLow` class name
