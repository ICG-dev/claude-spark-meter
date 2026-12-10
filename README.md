# spark-meter

**English** · [Español](README.es.md)

A Claude Code mod that draws a band above the prompt with **Clawd**, Claude's mascot, and your session data: model, effort, context, 5-hour limit, weekly limit, cost and turn status.

```
  ▙▗█▖▟ ✦
  ▛█▀█▜
 ▐▛▀██▜▌ °oO   claude-opus-5-5  effort ●●●○○ high  ◐ Bash ⏱ 42s  ⎇ main ✎3  ◈ 2 agents
▝▜▙███▟▛▘      ctx ━━━─────── 31%  5h ━━━━━───── 52% ↻1h20m  wk ━━──────── 18% ↻3d4h  ~12.3k tok
  ▘▘ ▝▝
```

## What it shows

| Item | What it is |
|---|---|
| Model name | Updates by itself when you use `/model` (checked every 400 ms). |
| `effort ●●●○○` | Effort level, colored: grey (low), green (medium), yellow (high), orange (xhigh), red (max). |
| `ctx` | Share of the session context used. |
| `5h` / `wk` | Share used of the 5-hour and weekly limits, with the time left until they reset (`↻1h20m`). |
| Cost | Session tokens or dollars, both approximate, hence the `~` (see [Configuration](#configuration)). |
| `◐ thinking` / `○ waiting` | Whether Claude is working or waiting for your message. While working it shows the running tool (`Bash +1` if there are several) and a `⏱` timer; when done, how long the last turn took. |
| `◈ N agents` | Running subagents. Only shown when there are any. |
| `⎇ main ✎3 ↑1` | Git branch, files with unsaved changes and unpushed commits. Hidden outside a repo. |
| `✦ skill-name` | Skill in use, whether run with `/name` or called by Claude. |
| `✖ 3 errors in a row` | Shown after 3 failed tool calls in a row. |

## Clawd

Clawd changes with what is going on:

- **Drawing:** 22×6-pixel art, 2×2 pixels per cell using quadrant blocks: dark eyes, blush, shine and shade. Colors live in `BODY_PALETTE`.
- **Animation:** blinks, waves and shuffles his feet. Every 30 s he has a coffee: cup with steam, a sip with the cup to his face and eyes closed, then a moment savoring it. While Claude works he skips the coffee and keeps shuffling.
- **Hat per model (animated pixel art, `MODEL_HATS`):** Opus a gold crown with gems and a glint, Sonnet two blue notes bobbing, Haiku a flower crown with drifting petals, Fable twinkling green sparkles, Mythos a wizard hat with stars, GPT a propeller beanie that spins, Gemini twin stars taking turns. An unknown model wears no hat.
- **Glasses:** Sonnet wears blue lenses over open eyes.
- **Holidays (automatic, local time):** Dec 1–26 a Santa hat; Dec 27–Jan 2 a party hat with confetti and a `✦ Happy New Year 2027 ✦` banner. From Jan 3 the everyday hat is back. Holiday hats take the model's color (Opus and unknown models get classic red). An active skill still takes over.
- **Thought bubbles:** grow with effort, from `z` (low) to `°oO✻` (max).
- **Skill in use:** Clawd turns purple and his hat changes with the skill family (rocks for caveman, `</>` for codex and ejecutar, magnifiers for review and audit, ideas for brainstorm and plan, braces for plugin and config, stars for the rest).
- **Sweat drop:** shows while context, 5h or weekly are above 85 %.
- **Droopy eyes:** after 3 failed tool calls in a row (also takes the glasses off).

## Alerts

When context, the 5-hour limit or the weekly limit climb past **85 %** or **95 %**, a toast appears. Each alert shows once per level; if the value drops, it re-arms. The context alert suggests `/compact`.

## Compact mode

The band drops items by terminal width instead of wrapping:

| Width | Dropped |
|---|---|
| 120 columns or more | nothing |
| 100–119 | reset times `↻` |
| 80–99 | also cost and git; shorter bars |
| under 80 | also the effort gauge |

## Installation

Requirements: Claude Code with mod support (hooks modules): v2.1.287 or later in the terminal, v2.1.286 or later in the desktop app (it bundles its own copy; check with `/status`). The mod has no dependencies. The band draws in the terminal, the desktop app and VS Code.

### From GitHub (recommended)

In a Claude Code session:

```
/plugin install spark-meter --marketplace ICG-dev/claude-spark-meter
```

Or from the terminal:

```
claude plugin install spark-meter --marketplace ICG-dev/claude-spark-meter
```

Claude Code asks whether to add the marketplace (answer `y`) and in which scope to install it. It stays active in that session and new ones.

### From a local folder

1. Clone the repository:

   ```
   git clone https://github.com/ICG-dev/claude-spark-meter.git ~/.claude/mods/spark-meter
   ```

2. Check that it loads:

   ```
   claude plugin validate ~/.claude/mods/spark-meter
   ```

3. Pick one way to load it.

**For one session** (handy to try it out):

```
claude --plugin-dir ~/.claude/mods/spark-meter
```

**Always** (every new session): in `~/.claude/settings.json` add to the `env` block:

```json
{
  "env": {
    "CLAUDE_CODE_PLUGIN_DIRS": "~/.claude/mods/spark-meter"
  }
}
```

If the variable already lists other folders, separate them with `:`.

Either way the folder is watched: when you save changes to the mod's files, it reloads at the end of the turn.

## Configuration

The mod has three options, shown as rows in `/config`:

| Option | Values | Default | What it does |
|---|---|---|---|
| `costUnit` (row *Session cost*) | `tokens`, `dollars` | `tokens` | Shows the session cost in tokens (`~12.3k tok`) or dollars (`~$1.24`). |
| `language` (row *Language*) | `en`, `es` | `en` | Language of the band's labels and alerts. |
| `season` (row *Holiday*) | `auto`, `xmas`, `newyear`, `normal` | `auto` | `auto` follows the date; the others force a hat so you can preview it. |

You can also set them in `settings.json`, under `pluginConfigs`, with the mod's key (`spark-meter`).

Notes on cost:

- **Tokens:** adds up input, output and cache writes for every turn, subagents included. Cache reads are not counted. It undercounts: only what happens while the mod is loaded, interrupted or failed turns add nothing, and side queries (compaction, classifier, other mods' model calls) are left out. Claude Code offers no exact session token total.
- **Dollars:** the session's own estimate (like `/cost`). On a subscription it may not match what you are billed.

## Layout

```
spark-meter/
├── .claude-plugin/plugin.json   manifest and options (costUnit, language, season)
├── .claude-plugin/marketplace.json  lets you install it from GitHub
├── hooks/
│   ├── hooks.json               points to the module
│   ├── register.tsx             the whole mod: animation, data and drawing
│   ├── bar.test.ts              tests for the pure functions
│   └── render.test.tsx          draws the full band on different dates
└── types/index.d.ts             types of the state the mod keeps
```

Engine events used: `session.start`, `session.measure`, `turn.start`, `turn.step`, `turn.complete`, `tool.call`, `skill.prompt`, `command.run` (only `/effort`) and `ui.render` (band above the prompt). Calls: `$.session.usage`, `$.session.model`, `$.agent.list`, `$.process.run` (only `git status`), `$.clock`, `$.ui.toast` and `$.state`.

## Development

Tests and validation:

```
claude plugin test ~/.claude/mods/spark-meter
claude plugin validate ~/.claude/mods/spark-meter
```

The tests cover the pure functions (bars, resets, token and git labels, compact mode, hats, holidays, fixed width of Clawd's frames) and render the whole band on Christmas, New Year and ordinary dates, on all 4 surfaces.

To change how often Clawd has coffee, edit `COFFEE_EVERY` in `hooks/register.tsx` (each unit is 400 ms; 75 is 30 s). To change the alert levels, edit `alertLevel`. To add a language, copy a block in `TEXT`.

## Limitations

- **Effort:** Claude Code does not let mods read it directly. The mod takes it from the `/effort` command's reply and from each request to the model, so a change made from the menu may only show after the next message.
- **Tools awaiting approval:** shown as if they were already running.
- **Skills run with `/`:** the name shows for the length of the turn.
- **Hats for less common models** (Mythos, GPT, Gemini): detected by model name and not tested with real sessions.
- **5-hour and weekly limits:** only available on a subscription and after the first API reply; until then they show `—`.
- **Terminals and fonts:** the pixel art relies on the terminal drawing block characters edge to edge. Terminals that draw them natively (Ghostty, iTerm2, WezTerm, GNOME Terminal) look right; macOS Terminal leaves thin gaps between rows. If your font gives a symbol a different width, the band can look misaligned.
- **Desktop app and VS Code:** the pixel art asks for the monospaced face (`mono`), so it stays aligned, but these apps leave a little space between lines, so thin seams show between rows. The band is also narrower there, so compact mode may hide the cost.
- **Loading in the desktop app:** loading from `CLAUDE_CODE_PLUGIN_DIRS` worked in testing but is not documented for the desktop app; installing from GitHub (see [Installation](#installation)) is the documented route.

## License

MIT, see [LICENSE](LICENSE).
