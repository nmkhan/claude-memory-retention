---
name: nmk-session-end
description: >
  Run the end-of-session change-aware update evaluation. Use when the user says
  /nmk-session-end, "I'm done", "session over", "wrap up", or wants to finalize work.
  Picks a cadence (Fast/Standard/Heavy) based on session shape, then bundles all
  memory updates into one approval with parallel execution.
---

# End of Session — Change-Aware Update

Read `CLAUDE.md` Section 8 ("End of Session — Change-Aware Update") from the project root for context. Then execute the steps below.

## Core principle — git is the source of truth for shipped work

Anything **committed + pushed** is recoverable from `git log --format="%h %s%n%b"` / `git show <hash>`. Memory must not duplicate what git already has. Self-check before writing any "what shipped" / "memory updates" / "files touched" content into a memory file: would `git log --since='1 day ago'` show this fact? If yes, omit it.

This is strictest for `session_status.md` (forward-looking only — see Step 3) and applies as a tiebreaker everywhere else.

---

## Step 0 — Pick the cadence (do this BEFORE Step 1)

| Lane | When to use | What it skips |
|---|---|---|
| **Fast** | Session touched ≤2 memory files OR was purely conversational/research | Skip Steps 1–3 ceremony. Replace `session_status.md` (forward-looking handover) + commit. Skip Step 4. Total time: ~30s. |
| **Standard** | Normal session: code shipped + a few memory updates needed | Run Steps 1–3 with **bundled approval + parallel execution** (see Step 3). Step 4 only if next session needs handover with credentials. |
| **Heavy** | Cleanup pass / 50+ entry reclassification / cross-repo refactor | Full Steps 1–4 with audit-then-execute pattern. Use parallel agents per Step 3 parallelism rules. |

**Default:** Standard. Only invoke Heavy when the user explicitly asks for a "careful pass" or restructuring touches 50+ entries / >800-line files.

State the lane explicitly in chat before proceeding: "Picking Standard lane (3 memory files touched: session_status, decisions, feedback)." User can override.

---

## Step 1 — Classify what changed

Review everything done in this conversation. For each category below, determine if it was triggered:

| Category | Triggered when... | Files to evaluate |
|---|---|---|
| Feature/fix shipped | Code was completed and committed | `CHANGELOG.md`, `TODO.md` |
| Slice intentionally deferred sub-work | Any "deferred", "skipping for now", "follow-up", "phase-2" call during the slice | `TODO.md` (deferred item lands in `## Backlog` BEFORE commit, not "later") |
| Architecture decision | Structural choice made (new pattern, migration strategy, API version bump) | `decisions.md` (search-before-write per Step 3) |
| Reusable pattern found | A technique that will be applied to NEW work, repeatedly (not a one-off) | `patterns.md` (evergreen test per Step 3) |
| Non-obvious bug fixed | Root cause was surprising or worth remembering | `bugs_fixed.md` |
| Setup / env / toolchain gotcha | Sim/emulator/build-tool quirk that bit once | `docs/process/setup_gotchas.md` (NOT bugs_fixed) |
| Diagnostic procedure | Repeatable recipe for diagnosing a class of bugs | `docs/process/<name>.md` |
| Major feature built | Significant new feature fully implemented | `docs/features/` |
| User gave correction | User corrected an approach, preference, or convention | `feedback.md` (search-before-write per Step 3) |
| Significant session | Meaningful work done (always true if any above triggered) | `projectSummary.md` (≤5-line entries; drop entries when version ships) |
| *(always)* | | `session_status.md` (REPLACE — see Step 3) |

---

## Step 2 — Show reasoning

Present this to the user (one block, then proceed to Step 3 without waiting):

> **Lane:** [Fast / Standard / Heavy]
> **Session touched:** [list triggered categories from Step 1]
> **Files to update:** [derived file list]
> **No update needed:** [files that weren't triggered]

---

## Step 3 — Bundle all updates → one approval → parallel execute

**The pattern (this is the key efficiency change):**

1. Walk all triggered files. For EACH, draft the proposed change in your scratchpad — do NOT prompt the user yet.
2. Present ONE consolidated summary: "Here are the N files I'll update: [bulleted list of file → 1-line change description, plus the specific test that file uses]. Approve all, or call out specific items to discuss."
3. On approval, dispatch **parallel subagents** — one per file, each with the exact change spec + the file's specific test (per the file's frontmatter discipline) + the verify-before-acting cue.
4. Wait for all agents to complete. Report final state in one summary.

**Parallelism rules** (bake into agent dispatching):
- **Different repos**: parallel always (independent file systems).
- **Same repo, different files**: parallel (file-write isolation).
- **Same target file** (e.g., 2 agents both appending to `patterns.md`): SEQUENCE them, OR collapse to one coordinator agent batching all appends to that target.

**Per-file rule cheat-sheet** (one line each — agents need the full version from CLAUDE.md / CONVENTIONS.md):

| Target file | Rule |
|---|---|
| `session_status.md` | REPLACE (don't append). Forward-looking only. Drop "What shipped" / "Memory updates" / "Files touched" — git has them. |
| `feedback.md` / `decisions.md` | grep first → refines/reinforces/contradicts existing? Edit in place / mark superseded. State case in chat before writing. |
| `patterns.md` | Evergreen test: "Will I apply this to NEW work, repeatedly?" If no → wrong home (bugs_fixed / docs/process / feedback / archive). |
| `decisions.md` ↔ `patterns.md` | Decision = the choice; Pattern = recurring how-to. Don't duplicate; link. |
| `projectSummary.md` | ≤5-line entries. Drop when version tags. |

For CHANGELOG entries, follow the format rules in CLAUDE.md (git log timestamps, serial numbering).

---

## Step 4 — Next-conversation prompt (CONDITIONAL)

Only emit this prompt if BOTH:
(a) The user is about to close the session AND
(b) The next session will resume in-flight work (not start fresh)

If skipping, say so explicitly: "Skipping Step 4 — no in-flight work to hand off."

If emitting, output a copy-pasteable ` ```text ` block — but ONLY include items that genuinely apply (write `n/a` for items that don't):

1. **Read order** — `session_status.md` first, then `feedback.md`, then any topic-specific docs. Do NOT instruct next Claude to read `decisions.md` / `patterns.md` / `bugs_fixed.md` cover-to-cover (reference files; grep on demand).
2. **Plan queue (next 3-5)** — pull verbatim from `session_status.md`.
3. **Runnable data** — creds, sim/emulator IDs, dev URLs, build commands, output paths, network quirks. Verbatim from `session_status.md` (`n/a` if absent — do NOT invent).
4. **On-hold / blocked items.**
5. **Cross-repo coordination flags** (if cross-repo work is pending).

Cap at ~25 lines. Skip entirely for trivial sessions or when no handover is needed.

---

## Operational notes (avoid common pitfalls)

**Multi-line commit messages:** use `git commit -F /tmp/<name>-msg.txt`. Write the message to the temp file via the Write tool first, then commit with `-F`. Heredoc-style `git commit -m "$(cat <<EOF ... EOF)"` can fail silently in this environment.

**Bash cwd:** each Bash tool call is a fresh shell. When chaining git ops across calls, prepend `cd <abs-path> &&` to each call OR put all related git ops in ONE Bash call.

**Parallel-conversation safety:** if multiple Claude conversations are open in the same repo, designate ONE as the session-end driver. Memory files (especially `session_status.md`) don't tolerate concurrent writes — two convs both running this skill could stomp each other's REPLACE.

**Parallel agent batching:** when running >2 agents in parallel, ensure no two agents write to the same target file. If they do, sequence them OR collapse to one coordinator agent.
