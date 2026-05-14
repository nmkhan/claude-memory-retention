#!/usr/bin/env node
'use strict';

const path = require('path');

const VERSION = require('../package.json').version;

const HELP = `
@nmkhan/claude-memory-retention — scaffold + verify a memory system for Claude Code

Usage:
  npx @nmkhan/claude-memory-retention <command>

Commands:
  init       Scaffold the memory system in the current project
             - Detects your stack (Node/PHP/Python/Go/Rust/Flutter/etc.)
             - Creates .claude/memory/ with strict-frontmatter typed files
             - Creates CLAUDE.md, CONVENTIONS.md, CHANGELOG.md, TODO.md
             - Installs SessionStart + PostToolUse + Stop hooks
             - Installs nmk-session-end skill to ~/.claude/skills/

  check      Verify installation health
             - Confirms hooks are present and well-formed
             - Confirms typed memory files have strict "Belongs / Does NOT belong" frontmatter
             - Reports drift signals via grep recipes from CONVENTIONS.md
             - Exits 0 if healthy, 1 if issues found

  help       Show this message
  version    Print version and exit

Companion to the "Injecting Memory Into Stateless AI" whitepaper.
Repo: https://github.com/nmkhan/claude-memory-retention
`;

const cmd = process.argv[2];

(async () => {
  if (!cmd || cmd === 'help' || cmd === '--help' || cmd === '-h') {
    process.stdout.write(HELP);
    process.exit(0);
  }

  if (cmd === 'version' || cmd === '--version' || cmd === '-v') {
    process.stdout.write(`v${VERSION}\n`);
    process.exit(0);
  }

  if (cmd === 'init') {
    const init = require('../lib/commands/init.js');
    try {
      const code = await init({ cwd: process.cwd() });
      process.exit(code);
    } catch (err) {
      process.stderr.write(`init failed: ${err.message}\n`);
      process.exit(1);
    }
  }

  if (cmd === 'check') {
    const check = require('../lib/commands/check.js');
    try {
      const code = await check({ cwd: process.cwd() });
      process.exit(code);
    } catch (err) {
      process.stderr.write(`check failed: ${err.message}\n`);
      process.exit(1);
    }
  }

  process.stderr.write(`Unknown command: ${cmd}\n\n${HELP}`);
  process.exit(1);
})();
