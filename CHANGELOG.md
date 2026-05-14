# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.1.0] — 2026-05-14

Initial release.

### Added
- `init` command — stack detection + scaffolding for `.claude/memory/`, `CLAUDE.md`, `CONVENTIONS.md`, hooks, optional skill installation
- `check` command — installation health verification (required files present, hooks well-formed, frontmatter strict, drift signals)
- `help` and `version` commands
- Stack detection for Node, PHP, Python, Rust, Go, Ruby, Java/Kotlin, Flutter, Swift, .NET, plus framework signals (React, Next.js, Laravel, WordPress, Django, FastAPI, Capacitor, Ionic, etc.)
- Templates with strict "Belongs / Does NOT belong" frontmatter on all typed memory files
- SessionStart hook (git fetch + memory-read prompt + drift check)
- PostToolUse hook (re-bloat watcher with size thresholds + regression-section detection)
- Stop hook (once-a-day-per-repo sanity check via timestamp file)
- `nmk-session-end` skill with cadence picker (Fast / Standard / Heavy) and bundled-approval-parallel-execution

### Notes
- Companion to the "Injecting Memory Into Stateless AI" whitepaper.
- `audit` and `upgrade` commands deferred to v0.2 based on user feedback.
