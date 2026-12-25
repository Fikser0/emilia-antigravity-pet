<p align="center">
  <img src="assets/states/idle_01.png" alt="Emilia" width="200" />
</p>

<h1 align="center">Emilia for Google Antigravity</h1>

<p align="center">
  <a href="LICENSE"><img src="https://img.shields.io/badge/Code-MIT-7964bd?style=flat-square" alt="Code license MIT" /></a>
  <img src="https://img.shields.io/badge/Zero%20Dependencies-7964bd?style=flat-square" alt="Zero Dependencies" />
  <img src="https://img.shields.io/badge/Zero%20Context%20Tokens-7964bd?style=flat-square" alt="Zero Context Tokens" />
  <img src="https://img.shields.io/badge/macOS%20%C2%B7%20Windows%20%C2%B7%20Linux-7964bd?style=flat-square" alt="macOS · Windows · Linux" />
</p>

<p align="center">
  Chibi Emilia (Re:Zero) sidebar companion fork of <a href="https://github.com/OrangeOrcaDraws/gemini-chan-antigravity-pet">OrangeOrcaDraws/gemini-chan-antigravity-pet</a> (synced with upstream v2.1.0 sidebar features, sidebar-only without Electron desktop pet).
</p>

<p align="center">
  <img src="docs/images/emilia-showcase.png" width="760" alt="Emilia states showcase" />
</p>

<p align="center">
  <img src="docs/images/emilia-11-upgraded.png" width="760" alt="Upgraded high-res Emilia actions showcase" />
</p>

## Highlights

- **Native Antigravity sidebar companion.** Uses Antigravity’s official plugin format (`plugin.json`, six lifecycle hooks in `hooks.json`, and an auxiliary-pane sidecar). Keeps internal plugin ID `gemini-chan` for compatibility with the upstream codebase. Lightweight sidebar-only build with zero Electron/desktop-overlay overhead.
- **33 high-res WebM animated states.** Upgraded `960×540 @ 30fps` transparent VP9 WebM animations (`alpha_mode=1`) and `1024×1024` RGBA PNG fallback frames, including 4 Re:Zero specials (`puck`, `ice_bloom`, `blush`, `stretch`), smooth loop-boundary transitions, and bounded LRU media caches.
- **Sidebar FX & physics (`fx.mjs`).** HiDPI `<canvas id="stage-fx">` snowfall and state-reactive particles, 120 Hz spring squash-and-stretch, cursor parallax, head-rub stroking, 10-pet blush milestones, configurable sidebar size (`Compact` / `Normal` / `Large`), and a quick-interact pill bar.
- **API-equivalent value & cache savings (enabled by default).** Shows conversation list-price estimate alongside the current weekly or 5-hour cycle estimate across local transcripts, plus cache hit count and estimated cache savings. Switch between `Auto`, `Gemini`, and `Claude/GPT`, or click the period badge to toggle `Weekly` ⇄ `5h`.
- **Live Context (CTX) & Model Quotas with weekly pace guides.** Tracks live per-conversation context usage (`used / limit`, bucket breakdown, last-call cache hit rate, compaction savings, top tools) and native Gemini and Claude/GPT weekly & 5-hour quotas with provider-specific gradients, weekly quota segments, and day-aligned today's floor markers.
- **Auto-syncing Antigravity color themes.** `Auto · Follow Theme` detects active Carbon (`06 C`), Neon (`10 Ne`), or Helium (`02 He`) Antigravity themes automatically, or pick manually from `Carbon`, `Neon`, `Helium`, `Google`, `Native`, `Aurora`, and `Sakura`.
- **Time-of-day routines & 5 languages built in.** English, 简体中文, 繁體中文, 日本語, and 한국어 UI, meter details, daily morning/late-night greetings, and all 33 Emilia quote pools.
- **Quiet bubbles, gentle wind-chime SFX & zero prompt context.** All hook, quota, API-value, and context tracking stay local and out of your model prompt. Add custom quotes via `custom-quotes.json` or add new actions in `actions.json`.

## Quick Install

Use the **Antigravity desktop app** with sidecar support, **Node.js 22.12 or later**, and a signed-in **[Antigravity CLI](https://antigravity.google/docs/cli-plugins) (`v1.5.22` or later, for `agy usage` quota checks)** on your PATH. Windows users: Use Option 3 (`.\scripts\install.ps1`) below — `agy plugin install` keeps the POSIX `./scripts/run-hook.sh` hook runner, whereas the Windows installer configures `hooks.json` for node.

### 1. Install with the CLI · macOS and Linux

```sh
agy plugin install https://github.com/Fikser0/emilia-antigravity-pet
```

Restart Antigravity. In the conversation’s Overview panel, open **Plugins → Emilia** to launch her in the side panel. If the plugin is disabled, run `agy plugin enable gemini-chan` and restart the app.

### 2. Ask your Antigravity agent · macOS and Linux

Copy this into an Antigravity conversation and approve the terminal command when prompted.

```text
Install Emilia by running agy plugin install https://github.com/Fikser0/emilia-antigravity-pet, then tell me where to open her panel.
```

### 3. Clone and install locally

```sh
git clone https://github.com/Fikser0/emilia-antigravity-pet.git
cd emilia-antigravity-pet
```

**macOS and Linux**

```sh
./scripts/install.sh
```

**Windows PowerShell**

```powershell
.\scripts\install.ps1
```

If Windows blocks the script under your execution policy, you can run it with a policy override for that process only.

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\install.ps1
```

The scripts copy the native plugin to `~/.gemini/config/plugins/gemini-chan/` on macOS and Linux, or `%USERPROFILE%\.gemini\config\plugins\gemini-chan\` on Windows. To update, pull the latest changes and rerun the installer. Restart Antigravity after installing or updating.

### Update reminders

Emilia checks the public GitHub Releases API for a newer stable version. This read-only request uses zero credentials, and the shared local cache limits automatic checks to once every 24 hours. Use **Settings → Sidebar → Check for updates** to turn off automatic checks and hide the banner. **Check now** bypasses the cache, including when automatic checks are off.

## Sidebar Cards & Controls

- **Context (CTX):** Shows the active model (with thinking levels stripped for readability), token count and capacity percentage, bucket breakdown (`Conversation Messages`, `Agent Replies`, `Tool Calls`, `System & Extensions`), last-call cache hit rate, compaction savings, and top tools.
- **API-equivalent value:** Enabled by default (toggleable in **Settings → Sidebar → Show API Value Card**). Calculates conversation total and current 5-hour or weekly cycle API list-price estimates from local `PLANNER_RESPONSE` transcript rows, showing cache hits and estimated USD savings. Unpriced models still count toward tokens and display a footnote.
- **Model Quotas:** Reads quota for the account signed in to the Antigravity CLI via `agy usage --json` (with legacy fallback and `AGY_CLI_DISABLE_AUTO_UPDATE=true`). Supports provider tabs (`Gemini` / `Claude & GPT`), **Show all model quotas**, weekly day-schedule segments, custom segment counts (`2–20`), and day-aligned **Today’s floor** pace markers.
- **Quick interactions & headpats:** Click or stroke Emilia's head for headpats (every 10th pet triggers a celebratory `blush` milestone), poke while busy for playful work reactions, or use the quick-interact pill bar (`❄` Ice Flower, `🐾` Summon Puck, `✦` Mana Crystal, `☕` Tea Break, `❆` Toggle Snowfall). Pin any pose from **Actions** and click **↺ Auto** anytime to resume following Antigravity.

## Customizing Quotes & Actions

- **Custom quotes:** Create `~/.antigravity-gemini-chan/custom-quotes.json` (or `%USERPROFILE%\.antigravity-gemini-chan\custom-quotes.json` on Windows) with `{ "states": { "idle": ["..."] }, "ambient": ["..."], "languages": { "zh": {...}, "zh-TW": {...}, "ja": {...}, "ko": {...} } }`.
- **Custom actions:** Edit `sidecars/gemini_chan/actions.json` and place matching `assets/videos/<id>.webm` and `assets/states/<id>_01.png` assets.

## Development & Tests

Requires Node.js 22.12+.

```sh
npm test
```

## License

Code is licensed under the [MIT License](LICENSE). Emilia artwork and Re:Zero character likeness belong to their respective copyright holders; this is an unofficial fan companion project.
