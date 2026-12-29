# learn

[![video](assets/thumbnail.png)](https://www.youtube.com/watch?v=kzcI5F4tGiU)

My AI learning system from this video: [How I Use AI to Learn Things](https://www.youtube.com/watch?v=kzcI5F4tGiU).

This is a personal system I built for myself, shared as-is. Built as a pi configuration: the teaching philosophy encoded in a skill, a few small extensions, and agent definitions.

## What's in it

- `skills/teach/` — the philosophy and the process
- `skills/visualize/` — adds a correct, minimal diagram to a lesson when an idea is clearer as a picture
- `extensions/ask-user-question/` — the agent asks you questions through a UI popup
- `extensions/quiz/` — graded questions with instant feedback (✓/✗, correct answer, explanation)
- `extensions/md-log/` — link a markdown file to the session
- `extensions/visual-tools/` — tools for visualization subagents
- `agents/` — `researcher`, `svg-maker`, `mermaid-maker`: the subagents the system delegates to

## Install

This repo **is** a `.pi` directory. From your learning project's root:

```bash
git clone https://github.com/amosblomqvist/learn .pi
```

Then open pi in that directory. (Or copy the pieces you want into your existing project config.)

## Requirements

- [pi](https://github.com/earendil-works/pi)
- A subagent implementation, so the system can spawn the researcher and the visual makers. Recommended: [pi-interactive-subagents](https://github.com/amosblomqvist/pi-interactive-subagents) (tmux only). With it, everything works out of the box. Any other implementation works too, but expect to adapt the agent definitions, e.g. `agents/researcher.md` lists `safe_bash` in its tools, which is specific to that extension.
- `ask-user-question` — use the copy bundled here. If your setup already has an `ask-user-question` extension, use **this** one in its place. Popups from different extensions serialize through a shared UI lock, which only works when it's the same implementation.

## Claude Code

`.claude/` is a port of the same system for [Claude Code](https://claude.com/claude-code). Open Claude Code in this directory (or copy `.claude/` into your learning project) and ask it to teach you something, e.g. `/teach how TCP works`.

| pi | Claude Code |
|---|---|
| `skills/teach`, `skills/visualize` | `.claude/skills/teach`, `.claude/skills/visualize` |
| `agents/*` | `.claude/agents/*` (researcher uses `WebSearch`/`WebFetch`; makers use `Bash`/`Read`/`Write`/`Edit`) |
| `extensions/quiz` | `AskUserQuestion`, graded by the agent (rules in the teach skill) |
| `extensions/ask-user-question` | `AskUserQuestion` (built in) |
| `extensions/md-log` | `/md-log <file>` skill + `.claude/hooks/md-log.mjs` hook; `/md-log off` to stop |
| `extensions/visual-tools` | `.claude/scripts/render-viz.sh` |

Requirements: Node (for the hook and `npx @mermaid-js/mermaid-cli`), Chrome or Chromium for Mermaid, `rsvg-convert` or ImageMagick for SVG. Open the project folder as an Obsidian vault to read the lesson log with math and diagrams rendered.

## Notes

You can run the system without subagents. The main session does the teaching. You just lose the researcher (truth verification) and the generated visuals.

The teaching skill is written for one learner (me). Edit the skill to fit how you learn best.
