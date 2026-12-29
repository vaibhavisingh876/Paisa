#!/usr/bin/env node
/**
 * Publish the SWOC backlog in docs/issues/ to GitHub Issues.
 *
 * Usage (from the repository root, with the repo pushed to GitHub):
 *   npm run issues:publish -- --dry-run   # preview only, calls no GitHub APIs
 *   npm run issues:publish                # create/update labels and open issues
 *
 * Requires the GitHub CLI (https://cli.github.com) to be installed and
 * authenticated (`gh auth login`). Re-running is safe: labels are updated in
 * place and issues whose title already exists are skipped.
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const ISSUES_DIR = path.join(ROOT, 'docs', 'issues');
const MANIFEST_FILE = path.join(ISSUES_DIR, 'manifest.json');
const dryRun = process.argv.includes('--dry-run');

function fail(message) {
  console.error(`\n✖ ${message}`);
  process.exit(1);
}

function gh(args) {
  const result = spawnSync('gh', args, {
    cwd: ROOT,
    encoding: 'utf8',
    windowsHide: true,
  });

  if (result.error) {
    if (result.error.code === 'ENOENT') {
      fail(
        'GitHub CLI (`gh`) was not found on your PATH.\n' +
          '  Install it from https://cli.github.com and run `gh auth login` first.',
      );
    }
    fail(`Could not run gh: ${result.error.message}`);
  }

  return result;
}

function ghOrFail(args, context) {
  const result = gh(args);
  if (result.status !== 0) {
    const details = (result.stderr || result.stdout || '').trim();
    fail(`${context}\n${details}`);
  }
  return result.stdout.trim();
}

function readManifest() {
  if (!fs.existsSync(MANIFEST_FILE)) {
    fail(`Manifest not found at ${MANIFEST_FILE}`);
  }
  let manifest;
  try {
    manifest = JSON.parse(fs.readFileSync(MANIFEST_FILE, 'utf8'));
  } catch (error) {
    fail(`manifest.json is not valid JSON: ${error.message}`);
  }

  const labelNames = new Set((manifest.labels ?? []).map((label) => label.name));
  for (const [index, issue] of manifest.issues.entries()) {
    if (!issue.title || !Array.isArray(issue.labels) || issue.labels.length === 0 || !issue.file) {
      fail(`Issue #${index + 1} in manifest.json is missing title/labels/file.`);
    }
    const filePath = path.join(ISSUES_DIR, issue.file);
    if (!fs.existsSync(filePath)) {
      fail(`Issue file not found: docs/issues/${issue.file}`);
    }
    for (const label of issue.labels) {
      if (!labelNames.has(label)) {
        fail(`Issue "${issue.title}" uses label "${label}" that is not defined in manifest.labels.`);
      }
    }
  }
  return manifest;
}

const manifest = readManifest();
const issues = manifest.issues;
const labels = manifest.labels ?? [];

if (dryRun) {
  console.log(`Dry run — ${issues.length} issues, ${labels.length} labels. Nothing was sent to GitHub.\n`);
  for (const label of labels) {
    console.log(`  label  ${label.name} (#${label.color}) — ${label.description}`);
  }
  console.log('');
  issues.forEach((issue, index) => {
    console.log(`  ${String(index + 1).padStart(2, '0')}. ${issue.title}`);
    console.log(`      labels: ${issue.labels.join(', ')}`);
    console.log(`      file:   docs/issues/${issue.file}`);
  });
  console.log('\nRun `npm run issues:publish` (without --dry-run) to publish.');
  process.exit(0);
}

// 1. Make sure gh is installed, authenticated and pointed at a GitHub repo.
const version = gh(['--version']);
if (version.error || version.status !== 0) {
  fail('GitHub CLI (`gh`) was not found or failed to start. Install it from https://cli.github.com.');
}

const auth = gh(['auth', 'status']);
if (auth.status !== 0) {
  fail('GitHub CLI is not authenticated. Run `gh auth login` and try again.');
}

const repoView = gh(['repo', 'view', '--json', 'nameWithOwner', '--jq', '.nameWithOwner']);
if (repoView.status !== 0) {
  fail(
    'Could not determine the GitHub repository for this folder.\n' +
      '  Push the repo to GitHub and make sure an `origin` remote is configured\n' +
      '  (or run `gh repo create`), then try again.',
  );
}
const repoName = repoView.stdout.trim();
console.log(`Publishing ${issues.length} issues to ${repoName}...\n`);

// 2. Create or update labels.
console.log('Labels:');
for (const label of labels) {
  const args = ['label', 'create', label.name, '--color', label.color, '--force'];
  if (label.description) args.push('--description', label.description);
  ghOrFail(args, `Could not create label "${label.name}".`);
  console.log(`  ✓ ${label.name}`);
}

// 3. Fetch existing issue titles so re-runs are idempotent.
const listResult = gh([
  'issue',
  'list',
  '--state',
  'all',
  '--limit',
  '1000',
  '--json',
  'title',
]);
if (listResult.status !== 0) {
  fail(`Could not list existing issues.\n${(listResult.stderr || '').trim()}`);
}
const existingTitles = new Set(JSON.parse(listResult.stdout || '[]').map((issue) => issue.title));

// 4. Create issues that do not exist yet.
console.log('\nIssues:');
let created = 0;
let skipped = 0;
const failures = [];

for (const issue of issues) {
  if (existingTitles.has(issue.title)) {
    skipped += 1;
    console.log(`  ↷ skipped (already exists): ${issue.title}`);
    continue;
  }

  const bodyFile = path.join(ISSUES_DIR, issue.file);
  const args = ['issue', 'create', '--title', issue.title, '--body-file', bodyFile];
  for (const label of issue.labels) args.push('--label', label);

  const result = gh(args);
  if (result.status !== 0) {
    failures.push({ title: issue.title, error: (result.stderr || result.stdout || '').trim() });
    console.log(`  ✖ failed: ${issue.title}`);
    continue;
  }

  created += 1;
  existingTitles.add(issue.title);
  const url = result.stdout.trim().split(/\r?\n/).pop();
  console.log(`  ✓ ${url}`);
}

console.log(`\nDone. Created ${created}, skipped ${skipped}, failed ${failures.length}.`);
if (failures.length > 0) {
  console.error('\nFailures:');
  for (const failure of failures) {
    console.error(`  - ${failure.title}: ${failure.error}`);
  }
  process.exit(1);
}
