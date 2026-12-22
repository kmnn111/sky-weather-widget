<div align="center">

<img src="docs/images/logo.png" alt="SkyWeather Logo" width="112" height="112" />

# SkyWeather · Living Sky Glass Weather Widget

**Look up at the sky, glance down at the rain — a Living-Sky glass weather station that lives quietly on your Windows desktop.**  
*Real-time weather, minute-level precipitation, day/night globe, perpetual calendar, radar & top-edge dock pill — no account, no API key.*

<p>
  <a href="https://github.com/kmnn111/sky-weather-widget/releases/latest">
    <img src="https://img.shields.io/github/v/release/kmnn111/sky-weather-widget?style=flat-square&logo=github&color=4F46E5&label=Release" alt="Latest Release" />
  </a>
  <img src="https://img.shields.io/badge/Platform-Windows%2010%20%2F%2011-0078D6?style=flat-square&logo=windows&logoColor=white" alt="Windows 10/11" />
  <img src="https://img.shields.io/badge/Electron-45-47848F?style=flat-square&logo=electron&logoColor=white" alt="Electron 45" />
  <a href="LICENSE">
    <img src="https://img.shields.io/github/license/kmnn111/sky-weather-widget?style=flat-square&color=2563EB" alt="MIT License" />
  </a>
</p>

<p>
  <strong>🌐 Language：</strong>
  <a href="README.md">简体中文</a> &nbsp;|&nbsp;
  <strong>English</strong>
</p>

<p>
  <a href="#-why-skyweather">🎯 Why</a> &nbsp;·&nbsp;
  <a href="#-features">✨ Features</a> &nbsp;·&nbsp;
  <a href="#-screenshots">📸 Screenshots</a> &nbsp;·&nbsp;
  <a href="#-quick-start">🚀 Quick Start</a> &nbsp;·&nbsp;
  <a href="#-data-sources">🧩 Data Sources</a> &nbsp;·&nbsp;
  <a href="#-ota-updates">🔄 OTA</a> &nbsp;·&nbsp;
  <a href="#-faq">❓ FAQ</a>
</p>

<br />

<img src="docs/images/main-window.png" alt="SkyWeather main window — Living Sky glass UI" width="460" />

</div>

---

## 🎯 Why SkyWeather?

Built-in Windows widgets are fragmented and dated; phone weather apps require you to stop what you are doing and open them. **SkyWeather** puts real-time conditions, 2-hour minute precipitation, a physically-lit day/night globe, Chinese almanac and a top-edge dock pill into one breathing **Living Sky glass** canvas that stays quietly on your desktop.

- **Alive, not static**: ambient sky gradient, sun/moon glow, clouds, birds, far hills, and rain/snow/fog/thunder particles follow local sunrise/sunset and real weather codes.
- **No login, no API key**: China-first sources with automatic Open-Meteo fallback; geocoding, IP voting and RainViewer radar work out of the box.
- **Information-dense yet calm**: hourly forecast with 24h trend, 7-day forecast, AQI, lifestyle indices, 16 extension cards, perpetual calendar, custom alerts and share-card export.

---

## ✨ Features

### 🌤 Living Sky hero & real-time weather
- Transparent frameless window with rounded mask; daylight lets desktop wallpaper shine through, sunset switches to a deep-indigo starry night theme.
- Temperature, feels-like, humidity, wind direction/force, pressure, visibility and AQI with 6 pollutants; °C/°F and Beaufort / km/h / m/s switchable everywhere.
- Data-source glass popover: hover (or keyboard-focus) the **"数据更新 … · 来源 … ⓘ"** line to see all six real-time segments — **current / 7-day / air quality / hourly / minute precipitation / official alerts** — each broken into source chips with colored dots. **Shows on hover, hides immediately when the mouse leaves**; adapts to the night glass theme; does not open an extra window or occupy layout space.

### 🌧 Minute precipitation · hourly & 7-day forecast · trend
- 2-hour precipitation in 8 × 15-minute slots with direct `mm` values and smart summary ("rain in ~X min / stops in ~X min"); playful sprouts for dry slots.
- 24-hour temperature curve + precipitation probability bars + `0%` labels + time ticks; missing values never fake 0°C / 0%.
- Draggable/inertial hourly cards; 7-day range bars, current-temperature dot and statutory holiday rest/work badges.

### 🌍 Day/night globe
- Real continent outlines, terminator and night hemisphere computed from solar declination and hour angle.
- Drag to rotate 360°, double-click to reset, scrub the daylight progress bar; demo (45s per revolution) vs real sidereal rotation.
- Cross-timezone wall-clock alignment for foreign cities (sunrise/sunset, countdown, progress bar), polar day/night cleanup, and real UTC physics for the terminator.

### 🧩 16 extension cards (4 quad groups)
| Group | Cards |
| :--- | :--- |
| ☀️ Real-time | UV protection · Pollen allergy · Wind compass · Visibility & fog |
| 👔 Lifestyle | Clothing · Car wash · Drying · Cold risk |
| 🌗 Sun/Moon & climate | Moon phase & rise/set · History today (10y) · 30-day precipitation · Pressure trend |
| 🎮 Play & tools | Multi-city watch · RainViewer radar with timeline · Custom weather alerts · Share card (PNG save / clipboard) |

### 📅 Perpetual calendar
- Lunar date, GanZhi/Zodiac, solar terms, festivals, constellation, day officers, auspicious/inauspicious activities, 12 double-hours luck, 7 categories of monthly auspicious days, statutory holiday rest/work marks.

### 🪟 Desktop experience
- **Top-edge dock pill**: drag to the top of the screen to collapse into a 248×64 temperature capsule; hover to expand. Restores across multi-monitor setups, negative coordinates, DPI changes and unplugged displays.
- **Desktop-widget semantics**: when always-on-top is off, the pill stays behind normal windows and surfaces with the wallpaper on Win+D / Show Desktop; when always-on-top is on, it floats above everything.
- **Tray**: live temperature icon, hover tooltip (temp · condition · city · update time), right-click refresh / switch city / pin / quit.
- **Alerts & briefings**: official alert new/upgrade push, sudden weather change notifications, custom rules (rain / high-low temp / UV / wind) with signature dedupe and daily limits; 8:00 / 20:00 daily briefing (all optional).
- **Three motion modes**: On (always play) / Follow system (reduce only decorative animations, keep radar playback, globe and functional transitions) / Off (freeze everything).
- **Stability**: atomic settings with `.bak` recovery, per-location inflight dedupe & last-good fallback, module-isolated rendering, IPC sender/frame checks + rate limits, lifecycle cleanup for timers / rAF / Canvas / network requests.

---

## 📸 Screenshots

<table>
  <tr>
    <td width="50%" align="center"><strong>Living Sky main window · daytime hero</strong><br /><br /><img src="docs/images/main-window.png" alt="Main window" /></td>
    <td width="50%" align="center"><strong>Starry night theme · auto after sunset</strong><br /><br /><img src="docs/images/night-mode.png" alt="Night mode" /></td>
  </tr>
  <tr>
    <td width="50%" align="center"><strong>Globe · hourly trend · 7-day forecast</strong><br /><br /><img src="docs/images/hourly-daily.png" alt="Globe, hourly and daily" /></td>
    <td width="50%" align="center"><strong>Extension cards · radar / cities / alerts / share</strong><br /><br /><img src="docs/images/extension-cards.png" alt="Extension cards" /></td>
  </tr>
  <tr>
    <td width="50%" align="center"><strong>Glass settings · locations / units / window / motion / modules</strong><br /><br /><img src="docs/images/settings.png" alt="Settings" /></td>
    <td width="50%" align="center"><strong>Top-edge dock pill · hover to expand</strong><br /><br /><img src="docs/images/dock-pill.png" alt="Dock pill" /></td>
  </tr>
  <tr>
    <td width="50%" align="center"><strong>Data-source popover (day) · hover to show, leave to hide</strong><br /><br /><img src="docs/images/data-source-day.png" alt="Data source popover day" /></td>
    <td width="50%" align="center"><strong>Data-source popover (night) · deep-indigo glass</strong><br /><br /><img src="docs/images/data-source-night.png" alt="Data source popover night" /></td>
  </tr>
</table>

---

## 🚀 Quick Start

1. Download **`SkyWeather-Setup-1.1.5.exe`** from [Releases](https://github.com/kmnn111/sky-weather-widget/releases/latest) (Windows 10/11 x64, NSIS installer with selectable directory and shortcuts).
2. Launch the app; it stays in the system tray. Close (`×`) hides to tray — quit via tray menu or Settings.
3. Auto-locate via IP by default, or click the location pill to search any city / district.
4. Drag the window to the top edge of a screen to collapse into the temperature pill; drag away to restore.

> [!NOTE]
> Releases are currently **unsigned** (no code signing). Windows SmartScreen may show "Windows protected your PC" on first run — choose More info → Run anyway. OTA integrity relies on `latest.yml` SHA-512 and file size checks.

---

## 🧩 Data Sources

| Segment / Capability | Source | Notes |
| :--- | :--- | :--- |
| Current / official alerts / lifestyle indices | China Weather (d1 / toy1) | China-first; parsed from `dataSK / alarmDZ / dataZS` |
| Pollen allergy (domestic qualitative fallback) | China Weather (`dataZS` allergy index) | When Open-Meteo pollen has no valid values, shows `ag_hint` level and `ag_des_s` advice; never disguised as numeric `particles/m³` bars |
| 7-day forecast / sunrise-sunset / PM | itboy aggregation | Date-aligned merge over Open-Meteo |
| Hourly / minute precipitation / UV / pollen / archive | Open-Meteo | Fallback for fields without domestic keyless APIs |
| Air quality | Open-Meteo Air Quality + domestic PM | China AQI (GB 3095-2012) computed locally; missing data never faked |
| Place search / reverse | Nominatim + Open-Meteo Geocoding | Parallel merge, Chinese/pinyin recall and ranking |
| IP location | ip-api + pconline + ipwho.is | Three-source voting, refined to district |
| Precipitation radar | RainViewer + Amap satellite tiles | Frame timeline with play/pause and scrub |
| Perpetual calendar / holidays | lunar-javascript | Lunar dates, solar terms and statutory holiday marks |

- **Fallback chain**: domestic failure → Open-Meteo; Open-Meteo weather failure → domestic current/7-day still render; all fail → same-location last-good data marked stale.
- **Pollen allergy fallback**: Open-Meteo pollen concentrations take priority (alder / birch / grass / ragweed; any valid subset renders). When the region has no pollen values, the China Weather `dataZS` allergy index is shown qualitatively (`ag_hint` level + `ag_des_s` advice). When neither exists, the card distinguishes "no pollen monitoring coverage" from "pollen data unavailable".
- **Null vs true zero**: `null / undefined / NaN` render `--` or "暂无数据", clearly separated from real `0°C / 0mm / 0% / 0m visibility`.
- **Privacy**: no account, no telemetry; settings stay locally in Electron `userData` (`settings.json` + `.bak`). Requests go only to the public sources above.

---

## 🔄 OTA Updates

- Built-in generic feed: GitHub Releases `latest/download`; first check ~30 s after launch, then every 4 hours; manual check and custom HTTPS feed supported (localhost HTTP allowed for local testing).
- `electron-updater` verifies `latest.yml` SHA-512 and size; download runs in background, then prompts to restart and install.
- **Unsigned mode (v1.1.4+)**: no code signing, no `publisherName`, no forced Authenticode verification at runtime. Integrity relies on HTTPS + `latest.yml` SHA-512.

```powershell
# Bump version in package.json / package-lock.json, then build local OTA assets
npm run build:release
```

Outputs in `dist-gh/`: `latest.yml`, `SkyWeather-Setup-<version>.exe`, `SkyWeather-Setup-<version>.exe.blockmap` (ASCII names required by GitHub `releases/latest/download`). The script validates version, ASCII filename, path, size and SHA-512 consistency, and explicitly strips signing env vars / `publisherName`.

> [!IMPORTANT]
> `v1.1.3` was an unsigned build that still embedded `publisherName` enforcement. Clients already on `v1.1.3` cannot auto-OTA to unsigned `v1.1.4+`; they need a one-time manual install of `v1.1.4`. Clients on `v1.1.2` or earlier update automatically.

---

## 🛠 Build & Test

Requirements: Windows 10/11 x64, Node.js ≥ 22.12 (Electron 45), npm.

```powershell
git clone https://github.com/kmnn111/sky-weather-widget.git
cd sky-weather-widget
npm install
npm start               # dev run
npm test                # unified regression: unit + probes + offline UI regression + --shot suites
npm run build:release   # unsigned ASCII OTA assets → dist-gh/
npm run dist            # local Chinese-named installer → dist/
```

If npm 12+ blocks lifecycle scripts and `node_modules/electron/dist` is missing, run `node node_modules/electron/install.js` once.

```powershell
node scripts/run-tests.js all
node scripts/run-tests.js unit           # offline node:test units
node scripts/run-tests.js probes         # probe-cn / geo / net / ext
node scripts/run-tests.js e2e --offline  # offline UI regression + security self-test
```

---

## ❓ FAQ

<details>
<summary><strong>1. The data-source popover does not show / a segment is missing?</strong></summary>

Hover (no click needed) over "数据更新 … · 来源 … ⓘ" at the top-right of the hero; the popover hides immediately when the mouse leaves. If data is stale the card shows a retry hint and a segment may show "暂无数据". Press F5 to refresh, or run `node probe-net.js` to diagnose source reachability.
</details>

<details>
<summary><strong>2. Where is my top-edge pill / wrong monitor position?</strong></summary>

Enable Top-edge dock in Settings → Window. With Always-on-top off, the pill lives behind normal windows and appears with the wallpaper on Win+D / Show Desktop; enable Always-on-top to keep it above other windows. Pill position is stored by display ID + relative X, supporting negative coordinates, DPI changes and unplugged monitors.
</details>

<details>
<summary><strong>3. Radar frames are frozen / how to reduce motion?</strong></summary>

Settings → Motion has three modes: On (always play), Follow system (when Windows Reduce motion is on, only decorative animations stop; radar frame playback, globe and functional transitions remain), Off (freeze all). Radar timers stop when the card is disabled or the window is hidden.
</details>

<details>
<summary><strong>4. Update check failed / upgrading from v1.1.3?</strong></summary>

Ensure GitHub is reachable, or set a custom HTTPS update URL. If you are on v1.1.3, install v1.1.4 manually once (see the OTA note above). Unsigned builds may trigger SmartScreen on first run; choose More info → Run anyway.
</details>

<details>
<summary><strong>5. Why do sources disagree slightly?</strong></summary>

Domestic sources (China Weather / itboy) supply current, 7-day and alerts; Open-Meteo supplies hourly, minute precipitation, UV, pollen and archive. When Open-Meteo pollen has no coverage, the China Weather `dataZS` allergy index provides a qualitative fallback. Models and update times differ; hover the source line for per-segment attribution. For safety decisions, follow official local meteorological alerts.
</details>

---

## 📁 Project Structure

```
sky-weather-widget/
├── main.js                    # main process: windows / dock pill / tray / OTA / IPC guards
├── preload.js                 # contextBridge (listeners return unsubscribe functions)
├── geo.js / cn-source.js      # geocoding / domestic weather normalization & merge
├── ext-guard.js               # external-link allowlist & safe open
├── lib/                       # IPC guard, keyed inflight, dock geometry, date utils, latest.yml validation
├── renderer/                  # Living Sky UI, app/extra/globe/fx/weather/lunar/icons, CSS
├── assets/                    # app icons & HarmonyOS Sans fonts
├── docs/images/               # screenshots used by README
├── tests/unit/                # offline node:test regression
├── probe-*.js                 # cn / geo / net / ext / offline regression probes
├── scripts/                   # unified test runner & unsigned release builder
└── package.json               # v1.1.5 · Electron ^45.1.0
```

---

## 🙏 Credits & License

- [Open-Meteo](https://open-meteo.com/) — forecast, air quality, pollen and archive APIs
- [China Weather](http://www.weather.com.cn/) & [itboy](http://t.weather.itboy.net/) — domestic observations, forecast, alerts, allergy index and lifestyle indices
- [OpenStreetMap Nominatim](https://nominatim.org/) — place search and reverse geocoding
- [RainViewer](https://www.rainviewer.com/) — radar frames; Amap — satellite basemap tiles
- [lunar-javascript](https://github.com/6tail/lunar-javascript) — lunar calendar and holiday data
- [Electron](https://www.electronjs.org/) / [electron-builder](https://www.electron.build/) / [electron-updater](https://www.electron.build/auto-update)
- Fonts: HarmonyOS Sans SC (license in `assets/fonts/LICENSE-HarmonyOS-Sans.txt`)

Licensed under the [MIT License](LICENSE). Weather and map data belong to their respective providers; for personal reference only.

<div align="center">
  <br />
  If this little patch of sky makes your desktop a bit nicer, please consider leaving a ⭐ <strong>Star</strong>!
</div>
