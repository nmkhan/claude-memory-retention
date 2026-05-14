'use strict';

const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const os = require('os');

const { detectStack } = require('../lib/detect/stack.js');

test('detectStack returns empty array for empty dir', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'claude-memory-test-'));
  try {
    const tags = detectStack(tmp);
    assert.deepStrictEqual(tags, []);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('detectStack identifies Node project', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'claude-memory-test-'));
  try {
    fs.writeFileSync(path.join(tmp, 'package.json'), JSON.stringify({ name: 'test', dependencies: {} }));
    const tags = detectStack(tmp);
    assert.ok(tags.includes('node'), `expected 'node' in ${tags.join(',')}`);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('detectStack identifies React in Node project', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'claude-memory-test-'));
  try {
    fs.writeFileSync(path.join(tmp, 'package.json'), JSON.stringify({
      name: 'test',
      dependencies: { react: '^18.0.0' },
    }));
    const tags = detectStack(tmp);
    assert.ok(tags.includes('node'));
    assert.ok(tags.includes('react'));
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('detectStack identifies TypeScript via tsconfig.json', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'claude-memory-test-'));
  try {
    fs.writeFileSync(path.join(tmp, 'tsconfig.json'), '{}');
    const tags = detectStack(tmp);
    assert.ok(tags.includes('typescript'));
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('detectStack identifies Python', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'claude-memory-test-'));
  try {
    fs.writeFileSync(path.join(tmp, 'requirements.txt'), 'django==4.0\n');
    const tags = detectStack(tmp);
    assert.ok(tags.includes('python'));
    assert.ok(tags.includes('django'));
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('detectStack identifies WordPress via wp-config.php', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'claude-memory-test-'));
  try {
    fs.writeFileSync(path.join(tmp, 'wp-config.php'), '<?php');
    const tags = detectStack(tmp);
    assert.ok(tags.includes('wordpress'));
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('detectStack identifies Capacitor + Ionic', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'claude-memory-test-'));
  try {
    fs.writeFileSync(path.join(tmp, 'package.json'), JSON.stringify({
      name: 'test',
      dependencies: {
        '@capacitor/core': '^8.0.0',
        '@ionic/react': '^8.0.0',
      },
    }));
    const tags = detectStack(tmp);
    assert.ok(tags.includes('capacitor'));
    assert.ok(tags.includes('ionic'));
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});
