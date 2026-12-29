#!/usr/bin/env node
/**
 * md-log — mirror the session to a markdown file for comfortable reading.
 *
 * Claude Code port of extensions/md-log.ts. Runs as a hook (Stop, and
 * Pre/PostToolUse on AskUserQuestion) and appends new transcript content to
 * the linked .md file, which is meant to be viewed rendered (e.g. in
 * Obsidian), so $...$ math, mermaid blocks and ![[viz-...png]] embeds render.
 *
 * Captures only reading-relevant content:
 *   - user prompts
 *   - assistant text (lesson prose)
 *   - AskUserQuestion Q&A blocks (quizzes and open questions)
 * Other tools (bash, read, write, edit, subagents, ...) are omitted.
 *
 * Questions are written on PreToolUse, so the reader sees them appear live;
 * the answer is appended on PostToolUse. The question block never contains a
 * correct answer: AskUserQuestion doesn't carry one, the grade comes in the
 * assistant's next message.
 *
 * Link state lives in .claude/md-log.json ({ path, session, offset }), written
 * by the /md-log skill. The first hook run after linking binds the link to its
 * session and backfills from the start; other sessions are ignored, so an old
 * link never leaks a new session into an old lesson file.
 *
 * Append-only: never rewrites existing content in the linked file.
 */

import * as fs from "node:fs"
import * as path from "node:path"
import { fileURLToPath } from "node:url"

const PROJECT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..")
const STATE_PATH = path.join(PROJECT_DIR, ".claude", "md-log.json")

// Slash commands whose invocation isn't worth logging.
const SKIP_COMMANDS = new Set(["/md-log", "/clear", "/compact", "/resume", "/exit"])

function readStdin() {
  try {
    return JSON.parse(fs.readFileSync(0, "utf8"))
  } catch {
    return {}
  }
}

function loadState() {
  try {
    return JSON.parse(fs.readFileSync(STATE_PATH, "utf8"))
  } catch {
    return null
  }
}

function saveState(state) {
  fs.writeFileSync(STATE_PATH, JSON.stringify(state, null, 2) + "\n")
}

function stripReminders(text) {
  return text.replace(/<system-reminder>[\s\S]*?<\/system-reminder>/g, "").trim()
}

function tag(text, name) {
  const m = text.match(new RegExp(`<${name}>([\\s\\S]*?)</${name}>`))
  return m ? m[1].trim() : ""
}

/** A user prompt as the reader should see it, or "" if it isn't one. */
function renderPrompt(content) {
  let text
  if (typeof content === "string") text = content
  else if (Array.isArray(content)) {
    if (content.some((b) => b?.type === "tool_result")) return ""
    text = content
      .filter((b) => b?.type === "text")
      .map((b) => b.text)
      .join("\n")
  } else return ""

  text = stripReminders(text)
  if (text.includes("<command-name>")) {
    const name = tag(text, "command-name")
    if (SKIP_COMMANDS.has(name)) return ""
    const args = tag(text, "command-args")
    return args ? `${name} ${args}` : name
  }
  // Local command output, task notifications, etc.
  if (!text || text.startsWith("<")) return ""
  return text
}

function quote(text) {
  return text
    .split("\n")
    .map((l) => (l ? `> ${l}` : ">"))
    .join("\n")
}

function renderQuestions(input) {
  return (input?.questions ?? [])
    .map((q) => {
      const kind = q.multiSelect ? " (select all that apply)" : ""
      const lines = [`[!question] ${q.header ?? "Question"}`, `**${q.question}**${kind}`, ""]
      for (const o of q.options ?? []) lines.push(`- ${o.label}${o.description ? ` — ${o.description}` : ""}`)
      return quote(lines.join("\n"))
    })
    .join("\n\n")
}

function renderAnswers(entry, block) {
  const answers = entry.toolUseResult?.answers
  if (answers && Object.keys(answers).length) {
    return Object.entries(answers)
      .map(([q, a]) => quote(`**Your answer:** ${a}${Object.keys(answers).length > 1 ? `  \n*(${q})*` : ""}`))
      .join("\n\n")
  }
  if (block.is_error) return quote("*Question dismissed.*")
  return ""
}

/** Render transcript entries [from, to) into markdown chunks. */
function render(entries, askIds) {
  const chunks = []
  for (const entry of entries) {
    if (entry.isSidechain || entry.isMeta || entry.isCompactSummary || entry.isVisibleInTranscriptOnly) continue
    const content = entry.message?.content

    if (entry.type === "user") {
      const prompt = renderPrompt(content)
      if (prompt) chunks.push(`---\n\n**You:** ${prompt}`)
      if (Array.isArray(content)) {
        for (const b of content) {
          if (b?.type === "tool_result" && askIds.has(b.tool_use_id)) {
            const a = renderAnswers(entry, b)
            if (a) chunks.push(a)
          }
        }
      }
    } else if (entry.type === "assistant" && Array.isArray(content)) {
      for (const b of content) {
        if (b?.type === "text" && b.text.trim()) chunks.push(b.text.trim())
        else if (b?.type === "tool_use" && b.name === "AskUserQuestion") {
          askIds.add(b.id)
          chunks.push(renderQuestions(b.input))
        }
      }
    }
  }
  return chunks
}

function main() {
  const input = readStdin()
  const state = loadState()
  if (!state?.path || !input.transcript_path || !input.session_id) return

  if (!state.session) {
    state.session = input.session_id
    state.offset = 0
  } else if (state.session !== input.session_id) return

  let raw
  try {
    raw = fs.readFileSync(input.transcript_path, "utf8")
  } catch {
    return
  }
  // Ignore a trailing partial line still being written.
  const lines = raw.split("\n")
  lines.pop()
  const entries = lines.map((l) => {
    try {
      return JSON.parse(l)
    } catch {
      return {}
    }
  })

  // AskUserQuestion ids from already-logged entries, so their answers still match.
  const askIds = new Set()
  render(entries.slice(0, state.offset ?? 0), askIds)
  const chunks = render(entries.slice(state.offset ?? 0), askIds)

  if (chunks.length) {
    const target = path.resolve(PROJECT_DIR, state.path)
    fs.mkdirSync(path.dirname(target), { recursive: true })
    const existing = fs.existsSync(target) ? fs.readFileSync(target, "utf8") : ""
    const sep = existing && !existing.endsWith("\n\n") ? (existing.endsWith("\n") ? "\n" : "\n\n") : ""
    fs.appendFileSync(target, sep + chunks.join("\n\n") + "\n\n")
  }
  state.offset = entries.length
  saveState(state)
}

try {
  main()
} catch (err) {
  // Never block the session over logging.
  process.stderr.write(`md-log: ${err?.message ?? err}\n`)
}
