---
name: md-log
description: Link a markdown file to this session so the lesson is mirrored there for comfortable reading in Obsidian (rendered math, diagrams, quiz Q&A). Usage — /md-log <filepath> to link, /md-log off to stop.
argument-hint: <filepath> | off
disable-model-invocation: true
---

# md-log

The learner wants this session mirrored to a markdown file. A hook (`.claude/hooks/md-log.mjs`, wired in `.claude/settings.json`) does the mirroring; your only job is to write or remove its link file.

Argument: `$ARGUMENTS`

## Link (`/md-log <filepath>`)

1. Resolve the path relative to the project root. If it has no `.md` extension, add one. If no path was given, ask for one (suggest `notes/<topic>.md`).
2. Write `.claude/md-log.json` with exactly:
   ```json
   { "path": "<the path, relative to the project root>" }
   ```
   Leave out `session` and `offset`: the hook binds the link to this session on its next run and backfills everything so far. An existing file at the target is fine — the hook only ever appends.
3. Tell the learner, in one or two lines: the file it will appear in (it fills in when your turn ends), to open the project folder as an Obsidian vault so math and `![[viz-…]]` embeds render, and `/md-log off` to stop.

From now on in this session, write math in LaTeX (see the teach skill's formatting section).

## Unlink (`/md-log off`)

Delete `.claude/md-log.json` and confirm in one line. The lesson file stays as it is.
