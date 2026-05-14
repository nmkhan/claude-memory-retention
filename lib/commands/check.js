'use strict';

const fs = require('fs');
const path = require('path');

/**
 * Run installation health checks. Returns exit code 0 if healthy, 1 if issues.
 */
async function check({ cwd }) {
  process.stdout.write(`\n@nmkhan/claude-memory-retention check — verifying installation in:\n  ${cwd}\n\n`);

  const issues = [];
  const warnings = [];
  const passes = [];

  // ===== Required files =====
  const requiredFiles = [
    'CLAUDE.md',
    '.claude/settings.json',
    '.claude/memory/MEMORY.md',
    '.claude/memory/CONVENTIONS.md',
    '.claude/memory/session_status.md',
    '.claude/memory/feedback.md',
    '.claude/memory/decisions.md',
    '.claude/memory/patterns.md',
    '.claude/memory/bugs_fixed.md',
    '.claude/memory/projectSummary.md',
  ];

  for (const rel of requiredFiles) {
    const p = path.join(cwd, rel);
    if (fs.existsSync(p)) {
      passes.push(`✓ ${rel}`);
    } else {
      issues.push(`✗ Missing: ${rel}  (run \`npx @nmkhan/claude-memory-retention init\` to scaffold)`);
    }
  }

  // ===== Hooks well-formed =====
  const settingsPath = path.join(cwd, '.claude', 'settings.json');
  if (fs.existsSync(settingsPath)) {
    try {
      const settings = JSON.parse(fs.readFileSync(settingsPath, 'utf8'));
      if (!settings.hooks) {
        issues.push(`✗ .claude/settings.json has no "hooks" key`);
      } else {
        const hooks = settings.hooks;
        if (!hooks.SessionStart) warnings.push(`⚠ .claude/settings.json missing SessionStart hook (lose memory-read prompt + git fetch)`);
        else passes.push(`✓ SessionStart hook present`);
        if (!hooks.PostToolUse) warnings.push(`⚠ .claude/settings.json missing PostToolUse hook (lose re-bloat watcher)`);
        else passes.push(`✓ PostToolUse hook present`);
        if (!hooks.Stop) warnings.push(`⚠ .claude/settings.json missing Stop hook (lose once-a-day sanity check)`);
        else passes.push(`✓ Stop hook present`);
      }
    } catch (err) {
      issues.push(`✗ .claude/settings.json is not valid JSON: ${err.message}`);
    }
  }

  // ===== Strict frontmatter on typed files =====
  const typedFiles = [
    { path: '.claude/memory/decisions.md', requiredText: 'Belongs here:' },
    { path: '.claude/memory/patterns.md', requiredText: 'Belongs here:' },
    { path: '.claude/memory/bugs_fixed.md', requiredText: 'Belongs here:' },
    { path: '.claude/memory/feedback.md', requiredText: 'Belongs here:' },
  ];

  for (const t of typedFiles) {
    const p = path.join(cwd, t.path);
    if (!fs.existsSync(p)) continue;
    const content = fs.readFileSync(p, 'utf8');
    if (!content.includes(t.requiredText)) {
      warnings.push(`⚠ ${t.path} missing strict frontmatter ("Belongs here:" block) — drift gets caught at audit time instead of write time. See CONVENTIONS.md.`);
    } else {
      passes.push(`✓ ${t.path} has strict frontmatter`);
    }
  }

  // ===== Drift detection (regression sections in session_status.md) =====
  const sessionStatusPath = path.join(cwd, '.claude', 'memory', 'session_status.md');
  if (fs.existsSync(sessionStatusPath)) {
    const content = fs.readFileSync(sessionStatusPath, 'utf8');
    const regressionPattern = /^## (What shipped|Memory updates|Files touched|Commits this session)/m;
    if (regressionPattern.test(content)) {
      warnings.push(`⚠ session_status.md has a regression section ("What shipped" / "Memory updates" / "Files touched" / "Commits this session"). The file is forward-looking only — git has shipped detail. Run /nmk-session-end Fast lane to clean.`);
    }
  }

  // ===== Size threshold checks =====
  const sizeThresholds = [
    { path: '.claude/memory/session_status.md', max: 200, message: 'Should be forward-looking only (target ~80L). REPLACE not append.' },
    { path: '.claude/memory/patterns.md', max: 800, message: 'Re-audit for evergreen + recurring discipline; move bug-quirks to bugs_fixed.md and procedures to docs/process/.' },
    { path: '.claude/memory/decisions.md', max: 600, message: 'Check for SUPERSEDED entries to move to archives/decisions_archive.md.' },
    { path: '.claude/memory/feedback.md', max: 500, message: 'Consolidate related rules; mark superseded entries explicitly.' },
    { path: '.claude/memory/bugs_fixed.md', max: 1000, message: 'Consider archiving entries from prior quarters.' },
  ];

  for (const t of sizeThresholds) {
    const p = path.join(cwd, t.path);
    if (!fs.existsSync(p)) continue;
    const lines = fs.readFileSync(p, 'utf8').split('\n').length;
    if (lines > t.max) {
      warnings.push(`⚠ ${t.path} is ${lines} lines (threshold ${t.max}). ${t.message}`);
    }
  }

  // ===== docs/ subfolders =====
  const docsSubfolders = ['architecture', 'process', 'features', 'plans', 'archived'];
  for (const sub of docsSubfolders) {
    const dir = path.join(cwd, '.claude', 'memory', 'docs', sub);
    if (!fs.existsSync(dir)) {
      warnings.push(`⚠ Missing docs subfolder: .claude/memory/docs/${sub}/`);
    }
  }

  // ===== Skill installed (user-level) =====
  const os = require('os');
  const skillPath = path.join(os.homedir(), '.claude', 'skills', 'nmk-session-end', 'SKILL.md');
  if (fs.existsSync(skillPath)) {
    passes.push(`✓ nmk-session-end skill installed at ~/.claude/skills/`);
  } else {
    warnings.push(`⚠ nmk-session-end skill not installed at ~/.claude/skills/nmk-session-end/SKILL.md (run init to install)`);
  }

  // ===== Report =====
  process.stdout.write(`Passed (${passes.length}):\n`);
  for (const p of passes) process.stdout.write(`  ${p}\n`);

  if (warnings.length > 0) {
    process.stdout.write(`\nWarnings (${warnings.length}):\n`);
    for (const w of warnings) process.stdout.write(`  ${w}\n`);
  }

  if (issues.length > 0) {
    process.stdout.write(`\nIssues (${issues.length}):\n`);
    for (const i of issues) process.stdout.write(`  ${i}\n`);
    process.stdout.write(`\n✗ Health check failed. Fix the issues above and re-run.\n\n`);
    return 1;
  }

  if (warnings.length > 0) {
    process.stdout.write(`\n△ Health check passed with warnings. Review and address as appropriate.\n\n`);
    return 0;
  }

  process.stdout.write(`\n✓ All checks passed.\n\n`);
  return 0;
}

module.exports = check;
