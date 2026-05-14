'use strict';

const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const os = require('os');
const { spawnSync } = require('child_process');

const CLI = path.join(__dirname, '..', 'bin', 'cli.js');

function runCheck(cwd) {
  const result = spawnSync(process.execPath, [CLI, 'check'], { cwd, encoding: 'utf8' });
  return { code: result.status, stdout: result.stdout || '', stderr: result.stderr || '' };
}

function makeTempProject() {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'claude-memory-check-'));
}

function rm(dir) {
  fs.rmSync(dir, { recursive: true, force: true });
}

test('check exits 1 when project has no .claude/memory', () => {
  const tmp = makeTempProject();
  try {
    const { code } = runCheck(tmp);
    assert.strictEqual(code, 1, 'expected non-zero exit when memory missing');
  } finally {
    rm(tmp);
  }
});

test('check exits 0 when minimum scaffolding present', () => {
  const tmp = makeTempProject();
  try {
    // Hand-create just enough to pass the must-have checks
    fs.mkdirSync(path.join(tmp, '.claude', 'memory'), { recursive: true });
    fs.mkdirSync(path.join(tmp, '.claude', 'memory', 'docs', 'architecture'), { recursive: true });
    fs.mkdirSync(path.join(tmp, '.claude', 'memory', 'docs', 'process'), { recursive: true });
    fs.mkdirSync(path.join(tmp, '.claude', 'memory', 'docs', 'features'), { recursive: true });
    fs.mkdirSync(path.join(tmp, '.claude', 'memory', 'docs', 'plans'), { recursive: true });
    fs.mkdirSync(path.join(tmp, '.claude', 'memory', 'docs', 'archived'), { recursive: true });
    fs.writeFileSync(path.join(tmp, 'CLAUDE.md'), '# test\n');
    fs.writeFileSync(path.join(tmp, '.claude', 'settings.json'), JSON.stringify({
      hooks: {
        SessionStart: [],
        PostToolUse: [],
        Stop: [],
      },
    }));
    for (const file of ['MEMORY.md', 'CONVENTIONS.md', 'session_status.md', 'feedback.md', 'decisions.md', 'patterns.md', 'bugs_fixed.md', 'projectSummary.md']) {
      const needsBelongs = ['decisions.md', 'patterns.md', 'bugs_fixed.md', 'feedback.md'].includes(file);
      const content = needsBelongs
        ? `---\nname: ${file}\n---\n\n## What goes in this file\n\n**Belongs here:** test\n`
        : `# ${file}\n`;
      fs.writeFileSync(path.join(tmp, '.claude', 'memory', file), content);
    }

    const { code, stdout } = runCheck(tmp);
    assert.strictEqual(code, 0, `expected 0 exit; got ${code}. Output:\n${stdout}`);
  } finally {
    rm(tmp);
  }
});
