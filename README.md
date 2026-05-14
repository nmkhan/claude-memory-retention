# claude-memory-retention

A memory system for [Claude Code](https://claude.com/claude-code) that turns it from a stateless assistant into a persistent development partner. Version-controlled markdown files, hooks, and a session-end skill — installed in 30 seconds via a single `npx` command.

Companion tool to the **"Injecting Memory Into Stateless AI"** whitepaper.

---

## What it does

`npx github:nmkhan/claude-memory-retention init` scaffolds the entire memory system in your project:

- **Typed memory files** with strict "Belongs / Does NOT belong" frontmatter (`decisions.md`, `patterns.md`, `bugs_fixed.md`, `feedback.md`, `session_status.md`, `projectSummary.md`) — drift gets caught at write time, not at audit time
- **`CLAUDE.md`** with project rules, mandatory-read triggers, and memory file discipline
- **`CONVENTIONS.md`** — ownership matrix, entry templates, archival rules, drift-detection grep recipes
- **`.claude/settings.json`** — three hooks: `SessionStart` (git fetch + memory-read prompt), `PostToolUse` (re-bloat watcher with regression detection), `Stop` (once-a-day sanity check)
- **`nmk-session-end` skill** at `~/.claude/skills/` — picks a cadence (Fast / Standard / Heavy) per session shape, bundles updates into one approval, executes in parallel
- **`docs/` taxonomy** (architecture / process / features / plans / archived) ready to populate
- **Stack-aware CLAUDE.md** — auto-detects Node, PHP, Python, Rust, Go, Ruby, Java/Kotlin, Flutter, Swift, .NET, plus framework-level signals (React, Next.js, Laravel, WordPress, Django, FastAPI, Capacitor, Ionic, etc.)

`npx github:nmkhan/claude-memory-retention check` verifies installation health — hooks present, frontmatter strict, files exist, no drift signals.

---

## Quick start

```sh
# In your project root:
npx github:nmkhan/claude-memory-retention init

# Verify health anytime:
npx github:nmkhan/claude-memory-retention check
```

That's it. Open Claude Code in your project — the SessionStart hook fires, prompts you to read the memory index, and you're working with persistent context immediately.

---

## Why this exists

Claude is stateless by default. Every new conversation starts from zero — no memory of past decisions, bugs fixed, patterns established, or where you left off. This means re-explaining context, watching Claude suggest approaches you've already rejected, and re-investigating the same bugs.

This package installs a system that solves that. Decisions, patterns, bugs, and context live in version-controlled markdown files inside your repo. Claude reads them when relevant, writes to them when you learn something worth keeping, and builds up working knowledge over time. Hooks enforce the rituals so you don't have to remember.

The full design rationale is in the **"Injecting Memory Into Stateless AI"** whitepaper (link in repo).

---

## Commands

```
npx github:nmkhan/claude-memory-retention init       Scaffold the memory system in the current project
npx github:nmkhan/claude-memory-retention check      Verify installation health
npx github:nmkhan/claude-memory-retention help       Show usage
npx github:nmkhan/claude-memory-retention version    Print version
```

`init` is interactive — it confirms before overwriting any file you've already customized.

`check` exits 0 if healthy, 1 if there are blocking issues (missing files, broken JSON). Warnings (size thresholds crossed, frontmatter non-strict, drift signals) don't block.

---

## What you get vs alternatives

| Tool | What it provides | What this package adds |
|---|---|---|
| **Cursor `.cursorrules`** | Single rules file | Typed memory layer (decisions vs patterns vs bugs) + ritual layer (hooks, session-end skill) |
| **GitHub Copilot `.github/copilot-instructions.md`** | Single instructions file | Same as above |
| **Aider `CONVENTIONS.md`** | Single conventions file auto-loaded | Same as above |
| **Mem0 / Letta / Zep** | Vector-store retrieval at scale | Markdown is bounded; below ~100K facts, version-control + transparency wins |
| **OpenAI ChatGPT Memories** | Auto-managed by OpenAI, opaque | Memory you can read, audit, version, and own outright |
| **MCP servers** | Programmatic memory (DB queries, live API) | Complementary — MCP for runtime data, this for narrative knowledge |

This package's approach is **memory-as-code**: in your repo, in version control, PR-reviewable, `git blame`-able, and tool-portable (the same files work with Claude, Cursor, Aider, Copilot — anyone who reads markdown).

---

## What `init` creates

```
your-project/
├── CLAUDE.md                              # project rules + memory file discipline
├── CHANGELOG.md                           # release tracking (created if missing)
├── TODO.md                                # active work + Backlog (created if missing)
└── .claude/
    ├── settings.json                      # SessionStart + PostToolUse + Stop hooks
    └── memory/
        ├── MEMORY.md                      # index, always loaded first
        ├── CONVENTIONS.md                 # ownership matrix + drift greps
        ├── session_status.md              # forward-looking handover (REPLACE each session-end)
        ├── feedback.md                    # corrections + preferences
        ├── decisions.md                   # architectural decisions + why
        ├── patterns.md                    # evergreen rules (with [ONE-TIME] archive section)
        ├── bugs_fixed.md                  # symptom → root cause → fix → lesson
        ├── projectSummary.md              # ≤5-line entries for [Unreleased] work
        ├── archives/                      # superseded entries (empty, ready)
        └── docs/
            ├── architecture/
            ├── process/
            ├── features/
            ├── plans/
            └── archived/

~/.claude/skills/nmk-session-end/SKILL.md  # session-end skill, all your projects
```

---

## Roadmap

**v0.1.0** (this release): `init` + `check`.

**v0.2 (planned):**
- `audit` — run all the drift-detection grep recipes from CONVENTIONS.md and report findings
- `upgrade` — pull latest skill + hook templates without overwriting your project-specific edits

These are coming based on real-world feedback. File issues if there's something specific you want.

---

## Contributing

This is open source under the MIT license. Issues + PRs welcome at https://github.com/nmkhan/claude-memory-retention.

The design priority is **transparency and control** over automation. The package should never silently change your memory files; every operation prompts before destructive changes.

---

## License

MIT © Noor Khan
