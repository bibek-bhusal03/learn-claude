# learn-claude

[![video](assets/thumbnail.png)](https://www.youtube.com/watch?v=kzcI5F4tGiU)

A [Claude Code](https://claude.com/claude-code) port of Amos Blomqvist's AI learning system, from the video [How I Use AI to Learn Things](https://www.youtube.com/watch?v=kzcI5F4tGiU).

This is a fork of [amosblomqvist/learn](https://github.com/amosblomqvist/learn), which was built for [pi](https://github.com/earendil-works/pi). The teaching method is unchanged; the tooling around it is rebuilt with Claude Code skills, subagents and hooks in `.claude/`. The original pi configuration is still here, untouched, if you'd rather use pi.

## How it teaches

Ask it to teach you something and it runs three phases:

1. **Probe** — quizzes you until it finds where your knowledge runs out, and asks what you actually want to learn.
2. **Plan** — has a researcher subagent check the facts, then shows you a plan and a dependency map of the ideas. It waits for your go-ahead.
3. **Teach** — builds the map one idea at a time: why you need it, how you could have discovered it yourself, how it connects to what you know, then a quiz to confirm it landed.

The philosophy behind it is in [`.claude/skills/teach/SKILL.md`](.claude/skills/teach/SKILL.md).

## Install

Clone it as your learning folder and open Claude Code there:

```bash
git clone https://github.com/bibek-bhusal03/learn-claude
cd learn-claude
claude
```

Or copy `.claude/` into an existing project.

## Use

- `/teach <topic>` — start a lesson, e.g. `/teach how TCP works`. Claude also uses the skill whenever you ask it to explain something.
- `/md-log notes/<topic>.md` — mirror the lesson to a markdown file: your prompts, the lesson text, and every quiz with your answer. Open the folder as an [Obsidian](https://obsidian.md) vault to read it with math and diagrams rendered. `/md-log off` stops it.

## What's in `.claude/`

| Path | What it does |
|---|---|
| `skills/teach/` | The teaching philosophy and the probe → plan → teach process |
| `skills/visualize/` | Adds a correct, minimal diagram to a lesson when an idea is clearer as a picture |
| `skills/md-log/` + `hooks/md-log.mjs` | Links a markdown file to the session; the hook appends to it, never rewrites it |
| `agents/researcher.md` | Verifies facts on the web before they're taught |
| `agents/mermaid-maker.md`, `agents/svg-maker.md` | Render a diagram, look at the image, iterate until it's correct, save it to `viz/` |
| `scripts/render-viz.sh` | Renders Mermaid and SVG to PNG for the makers |
| `settings.json` | Wires up the hook and lets the makers run the render script |

## Requirements

- [Claude Code](https://claude.com/claude-code)
- Node, for the md-log hook and `npx @mermaid-js/mermaid-cli`
- Chrome or Chromium, for Mermaid diagrams
- `rsvg-convert` or ImageMagick, for SVG diagrams
- Optional: Obsidian, to read the lesson log rendered

## Differences from the pi version

| pi | Claude Code |
|---|---|
| `extensions/quiz` — graded popup | `AskUserQuestion`; Claude fixes the answer before asking, then grades it (rules in the teach skill) |
| `extensions/ask-user-question` | `AskUserQuestion` (built in) |
| `extensions/md-log` | `/md-log` skill + hook. Questions are logged live; lesson text lands when each reply finishes |
| `extensions/visual-tools` | `scripts/render-viz.sh`, driven by the makers through `Bash` and `Read` |
| `agents/*` | `.claude/agents/*`; the researcher uses `WebSearch`/`WebFetch` |

The researcher asks permission for each new website unless you allow `WebFetch` in your settings.

## Notes

The teaching skill was written for one learner. Edit it to fit how you learn best.

All credit for the teaching system goes to [Amos Blomqvist](https://github.com/amosblomqvist); this fork only ports it to Claude Code.
