'use strict';

const fs = require('fs');
const path = require('path');

/**
 * Detect the project's tech stack by inspecting config files in the project root.
 * Returns an array of detected stack tags. Empty array if nothing detected.
 *
 * Order of checks does not matter; multiple tags can apply (e.g., Node + TypeScript).
 */
function detectStack(cwd) {
  const tags = [];
  const has = (relPath) => fs.existsSync(path.join(cwd, relPath));
  const read = (relPath) => {
    try {
      return fs.readFileSync(path.join(cwd, relPath), 'utf8');
    } catch {
      return '';
    }
  };

  // JavaScript / TypeScript
  if (has('package.json')) {
    tags.push('node');
    const pkg = read('package.json');
    if (/"react"\s*:/.test(pkg)) tags.push('react');
    if (/"next"\s*:/.test(pkg)) tags.push('nextjs');
    if (/"vue"\s*:/.test(pkg)) tags.push('vue');
    if (/"nuxt"\s*:/.test(pkg)) tags.push('nuxt');
    if (/"svelte"\s*:/.test(pkg)) tags.push('svelte');
    if (/"@sveltejs\/kit"\s*:/.test(pkg)) tags.push('sveltekit');
    if (/"@angular\/core"\s*:/.test(pkg)) tags.push('angular');
    if (/"express"\s*:/.test(pkg)) tags.push('express');
    if (/"@capacitor\/core"\s*:/.test(pkg)) tags.push('capacitor');
    if (/"@ionic\/react"\s*:/.test(pkg)) tags.push('ionic');
  }
  if (has('tsconfig.json')) tags.push('typescript');
  if (has('pnpm-workspace.yaml') || has('pnpm-lock.yaml')) tags.push('pnpm');

  // PHP
  if (has('composer.json')) {
    tags.push('php');
    const composer = read('composer.json');
    if (/"laravel\/framework"/.test(composer)) tags.push('laravel');
    if (/wordpress/i.test(composer)) tags.push('wordpress');
    if (/"symfony\//.test(composer)) tags.push('symfony');
  }
  // WordPress without composer (most plugin/theme projects)
  if (has('wp-config.php') || has('wp-config-sample.php') || has('style.css') && /^\s*\/\*[\s\S]*?Theme Name:/m.test(read('style.css'))) {
    if (!tags.includes('wordpress')) tags.push('wordpress');
  }

  // Python
  if (has('requirements.txt') || has('pyproject.toml') || has('Pipfile') || has('setup.py')) {
    tags.push('python');
    const py = read('requirements.txt') + read('pyproject.toml') + read('Pipfile');
    if (/django/i.test(py)) tags.push('django');
    if (/fastapi/i.test(py)) tags.push('fastapi');
    if (/^flask\b|"flask"|'flask'/m.test(py)) tags.push('flask');
  }

  // Rust
  if (has('Cargo.toml')) tags.push('rust');

  // Go
  if (has('go.mod')) tags.push('go');

  // Ruby
  if (has('Gemfile')) {
    tags.push('ruby');
    const gem = read('Gemfile');
    if (/^gem ['"]rails['"]/m.test(gem)) tags.push('rails');
    if (/^gem ['"]sinatra['"]/m.test(gem)) tags.push('sinatra');
  }

  // Java / Kotlin
  if (has('build.gradle') || has('build.gradle.kts')) {
    tags.push('gradle');
    const gradle = read('build.gradle') + read('build.gradle.kts');
    if (/spring-boot/i.test(gradle)) tags.push('spring-boot');
    if (/com\.android\.application/i.test(gradle)) tags.push('android');
    if (/kotlin/i.test(gradle)) tags.push('kotlin');
  }
  if (has('pom.xml')) {
    tags.push('maven');
    const pom = read('pom.xml');
    if (/<groupId>org\.springframework/i.test(pom)) tags.push('spring-boot');
  }

  // Flutter / Dart
  if (has('pubspec.yaml')) {
    tags.push('dart');
    const pubspec = read('pubspec.yaml');
    if (/flutter:/m.test(pubspec)) tags.push('flutter');
  }

  // Swift / iOS
  if (has('Package.swift')) tags.push('swift');
  // Find any *.xcodeproj directory
  try {
    if (fs.readdirSync(cwd).some((f) => f.endsWith('.xcodeproj'))) {
      tags.push('ios');
    }
  } catch {
    /* ignore */
  }

  // C# / .NET
  try {
    if (fs.readdirSync(cwd).some((f) => f.endsWith('.csproj') || f.endsWith('.sln'))) {
      tags.push('dotnet');
    }
  } catch {
    /* ignore */
  }

  return tags;
}

module.exports = { detectStack };
