'use strict';

const fs = require('fs');
const path = require('path');
const os = require('os');
const readline = require('readline');

const { detectStack } = require('../detect/stack.js');

const TEMPLATES_DIR = path.join(__dirname, '..', 'templates');

/**
 * Prompt the user with a yes/no question. Default to 'yes' if no input.
 * Returns boolean.
 */
function confirm(question) {
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    rl.question(`${question} [Y/n] `, (answer) => {
      rl.close();
      const a = (answer || '').trim().toLowerCase();
      resolve(a === '' || a === 'y' || a === 'yes');
    });
  });
}

function readTemplate(relPath) {
  return fs.readFileSync(path.join(TEMPLATES_DIR, relPath), 'utf8');
}

function fillPlaceholders(content, vars) {
  let out = content;
  for (const [key, value] of Object.entries(vars)) {
    out = out.split(`{{${key}}}`).join(value);
  }
  return out;
}

function writeFileEnsureDir(filePath, content) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, content, 'utf8');
}

function fileExists(filePath) {
  try {
    fs.accessSync(filePath);
    return true;
  } catch {
    return false;
  }
}

/**
 * Build a stack-aware description block for CLAUDE.md.
 */
function describeStack(tags) {
  if (tags.length === 0) {
    return 'Stack: not detected. Add stack-specific rules below as the project takes shape.';
  }
  // Order tags so primary stacks come first
  const priority = ['react', 'nextjs', 'vue', 'nuxt', 'svelte', 'sveltekit', 'angular', 'wordpress', 'laravel', 'symfony', 'django', 'fastapi', 'flask', 'rails', 'spring-boot', 'flutter', 'capacitor', 'ionic', 'android', 'ios'];
  const primary = tags.find((t) => priority.includes(t));
  const desc = primary
    ? `Stack: ${primary} (${tags.join(', ')})`
    : `Stack: ${tags.join(', ')}`;
  return desc;
}

/**
 * Build a stack-aware Build & Run section.
 */
function describeBuild(tags) {
  const has = (t) => tags.includes(t);
  const lines = [];

  if (has('node')) {
    lines.push('```sh');
    if (has('pnpm')) {
      lines.push('pnpm install');
      lines.push('pnpm run dev      # development');
      lines.push('pnpm run build    # production build');
    } else {
      lines.push('npm install');
      lines.push('npm run dev       # development (if defined)');
      lines.push('npm run build     # production build (if defined)');
    }
    lines.push('```');
  }

  if (has('php')) {
    lines.push('```sh');
    lines.push('composer install');
    if (has('laravel')) lines.push('php artisan serve');
    lines.push('```');
  }

  if (has('python')) {
    lines.push('```sh');
    lines.push('pip install -r requirements.txt   # or: poetry install');
    if (has('django')) lines.push('python manage.py runserver');
    if (has('fastapi')) lines.push('uvicorn main:app --reload');
    if (has('flask')) lines.push('flask run');
    lines.push('```');
  }

  if (has('rust')) {
    lines.push('```sh');
    lines.push('cargo build');
    lines.push('cargo run');
    lines.push('```');
  }

  if (has('go')) {
    lines.push('```sh');
    lines.push('go build');
    lines.push('go run .');
    lines.push('```');
  }

  if (has('flutter')) {
    lines.push('```sh');
    lines.push('flutter pub get');
    lines.push('flutter run');
    lines.push('```');
  }

  if (lines.length === 0) {
    lines.push('(Add build commands here once your stack is set up.)');
  }

  return lines.join('\n');
}

/**
 * Copy a directory recursively from src to dest. Creates dest if missing.
 */
function copyDir(srcDir, destDir, transform) {
  fs.mkdirSync(destDir, { recursive: true });
  for (const entry of fs.readdirSync(srcDir, { withFileTypes: true })) {
    const srcPath = path.join(srcDir, entry.name);
    const destPath = path.join(destDir, entry.name);
    if (entry.isDirectory()) {
      copyDir(srcPath, destPath, transform);
    } else {
      let content = fs.readFileSync(srcPath, 'utf8');
      if (transform) content = transform(content, entry.name);
      fs.writeFileSync(destPath, content, 'utf8');
    }
  }
}

/**
 * Main init logic.
 */
async function init({ cwd }) {
  const projectName = path.basename(cwd);
  const today = new Date().toISOString().slice(0, 10);

  process.stdout.write(`\n@nmkhan/claude-memory-retention init — scaffolding memory system in:\n  ${cwd}\n\n`);

  // ===== Stack detection =====
  const tags = detectStack(cwd);
  if (tags.length > 0) {
    process.stdout.write(`Detected stack: ${tags.join(', ')}\n`);
  } else {
    process.stdout.write(`No stack detected. Will use generic templates.\n`);
  }

  // ===== Confirmation =====
  process.stdout.write(`\nThis will create / overwrite-with-confirmation:\n`);
  process.stdout.write(`  - .claude/memory/ (8 files: MEMORY.md + 6 typed memory files + CONVENTIONS.md)\n`);
  process.stdout.write(`  - .claude/memory/docs/ (5 subfolders: architecture, process, features, plans, archived)\n`);
  process.stdout.write(`  - .claude/memory/archives/ (empty, ready for future SUPERSEDED entries)\n`);
  process.stdout.write(`  - .claude/settings.json (SessionStart + PostToolUse + Stop hooks)\n`);
  process.stdout.write(`  - CLAUDE.md (project rules + memory file discipline)\n`);
  process.stdout.write(`  - CHANGELOG.md (if missing)\n`);
  process.stdout.write(`  - TODO.md (if missing)\n`);
  process.stdout.write(`  - ~/.claude/skills/nmk-session-end/SKILL.md (user-level skill, optional)\n\n`);

  const ok = await confirm('Proceed?');
  if (!ok) {
    process.stdout.write('Cancelled.\n');
    return 1;
  }

  const vars = {
    PROJECT_NAME: projectName,
    STACK_DESCRIPTION: describeStack(tags),
    BUILD_INSTRUCTIONS: describeBuild(tags),
    TODAY: today,
  };

  // ===== Create memory files =====
  const memoryDir = path.join(cwd, '.claude', 'memory');
  const memoryFiles = [
    'MEMORY.md',
    'session_status.md',
    'feedback.md',
    'decisions.md',
    'patterns.md',
    'bugs_fixed.md',
    'projectSummary.md',
  ];

  for (const fileName of memoryFiles) {
    const destPath = path.join(memoryDir, fileName);
    if (fileExists(destPath)) {
      const replace = await confirm(`  ${path.relative(cwd, destPath)} exists. Overwrite?`);
      if (!replace) {
        process.stdout.write(`  skipped: ${fileName}\n`);
        continue;
      }
    }
    const tmpl = readTemplate(path.join('memory', `${fileName}.template`));
    const content = fillPlaceholders(tmpl, vars);
    writeFileEnsureDir(destPath, content);
    process.stdout.write(`  wrote: ${path.relative(cwd, destPath)}\n`);
  }

  // ===== CONVENTIONS.md =====
  const conventionsPath = path.join(memoryDir, 'CONVENTIONS.md');
  if (fileExists(conventionsPath)) {
    const replace = await confirm(`  ${path.relative(cwd, conventionsPath)} exists. Overwrite?`);
    if (replace) {
      const content = fillPlaceholders(readTemplate('CONVENTIONS.md.template'), vars);
      writeFileEnsureDir(conventionsPath, content);
      process.stdout.write(`  wrote: ${path.relative(cwd, conventionsPath)}\n`);
    } else {
      process.stdout.write(`  skipped: CONVENTIONS.md\n`);
    }
  } else {
    const content = fillPlaceholders(readTemplate('CONVENTIONS.md.template'), vars);
    writeFileEnsureDir(conventionsPath, content);
    process.stdout.write(`  wrote: ${path.relative(cwd, conventionsPath)}\n`);
  }

  // ===== docs/ subfolders =====
  const docsSubfolders = ['architecture', 'process', 'features', 'plans', 'archived'];
  for (const sub of docsSubfolders) {
    const dir = path.join(memoryDir, 'docs', sub);
    fs.mkdirSync(dir, { recursive: true });
    // Add a .gitkeep so empty dirs stay tracked
    const keep = path.join(dir, '.gitkeep');
    if (!fileExists(keep)) fs.writeFileSync(keep, '', 'utf8');
  }
  process.stdout.write(`  wrote: ${path.relative(cwd, path.join(memoryDir, 'docs/'))} (5 subfolders)\n`);

  // ===== archives/ =====
  fs.mkdirSync(path.join(memoryDir, 'archives'), { recursive: true });
  fs.writeFileSync(path.join(memoryDir, 'archives', '.gitkeep'), '', 'utf8');
  process.stdout.write(`  wrote: ${path.relative(cwd, path.join(memoryDir, 'archives/'))}\n`);

  // ===== CLAUDE.md =====
  const claudeMdPath = path.join(cwd, 'CLAUDE.md');
  let writeClaudeMd = true;
  if (fileExists(claudeMdPath)) {
    writeClaudeMd = await confirm(`  CLAUDE.md exists. Overwrite?`);
  }
  if (writeClaudeMd) {
    const content = fillPlaceholders(readTemplate('CLAUDE.md.template'), vars);
    fs.writeFileSync(claudeMdPath, content, 'utf8');
    process.stdout.write(`  wrote: CLAUDE.md\n`);
  } else {
    process.stdout.write(`  skipped: CLAUDE.md\n`);
  }

  // ===== .claude/settings.json =====
  const settingsPath = path.join(cwd, '.claude', 'settings.json');
  let writeSettings = true;
  if (fileExists(settingsPath)) {
    writeSettings = await confirm(`  .claude/settings.json exists. Overwrite?`);
  }
  if (writeSettings) {
    const content = readTemplate(path.join('hooks', 'settings.json.template'));
    writeFileEnsureDir(settingsPath, content);
    process.stdout.write(`  wrote: .claude/settings.json\n`);
  } else {
    process.stdout.write(`  skipped: .claude/settings.json\n`);
  }

  // ===== CHANGELOG.md + TODO.md =====
  const changelogPath = path.join(cwd, 'CHANGELOG.md');
  if (!fileExists(changelogPath)) {
    fs.writeFileSync(changelogPath, `# Changelog\n\nAll notable changes to this project will be documented here.\n\n## [Unreleased]\n\n- (Add entries here as features ship.)\n`, 'utf8');
    process.stdout.write(`  wrote: CHANGELOG.md\n`);
  }
  const todoPath = path.join(cwd, 'TODO.md');
  if (!fileExists(todoPath)) {
    fs.writeFileSync(todoPath, `# TODO\n\n## Active\n\n- (Items in progress or queued for the next slice.)\n\n## Backlog\n\n- (Deferred items mentioned during a slice — land here BEFORE commit, not "later".)\n`, 'utf8');
    process.stdout.write(`  wrote: TODO.md\n`);
  }

  // ===== nmk-session-end skill (user-level) =====
  process.stdout.write(`\nThe nmk-session-end skill installs at ~/.claude/skills/ (user-level, all your projects).\n`);
  const installSkill = await confirm(`Install nmk-session-end skill?`);
  if (installSkill) {
    const skillDest = path.join(os.homedir(), '.claude', 'skills', 'nmk-session-end');
    const skillSrc = path.join(TEMPLATES_DIR, 'skills', 'nmk-session-end');
    fs.mkdirSync(skillDest, { recursive: true });
    fs.copyFileSync(path.join(skillSrc, 'SKILL.md'), path.join(skillDest, 'SKILL.md'));
    process.stdout.write(`  wrote: ~/.claude/skills/nmk-session-end/SKILL.md\n`);
  } else {
    process.stdout.write(`  skipped: skill installation\n`);
  }

  // ===== Done =====
  process.stdout.write(`\n✓ Done.\n\n`);
  process.stdout.write(`Next steps:\n`);
  process.stdout.write(`  1. Review CLAUDE.md and tweak the project rules to fit your team\n`);
  process.stdout.write(`  2. Read .claude/memory/CONVENTIONS.md to understand the per-file boundaries\n`);
  process.stdout.write(`  3. Open Claude Code in this project — the SessionStart hook will fire and remind you to read MEMORY.md\n`);
  process.stdout.write(`  4. Start working. As you make decisions, say "save that to decisions" or "save that as feedback" — Claude will write to the right file.\n`);
  process.stdout.write(`  5. Run \`npx @nmkhan/claude-memory-retention check\` anytime to verify health\n\n`);
  process.stdout.write(`Companion: https://github.com/nmkhan/claude-memory-retention\n`);
  process.stdout.write(`Whitepaper: "Injecting Memory Into Stateless AI" — see repo README for link\n\n`);

  return 0;
}

module.exports = init;
