import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {parseNativeCounts} from './ci-native-receipt160.mjs';
import {nativeLogFailures} from './ci-failure-summary.mjs';
import {assertNativeNodeEnvironment} from './ci-native-node-policy.cjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const hash = value => createHash('sha256').update(value).digest('hex');
const keys = ['tests', 'suites', 'pass', 'fail', 'cancelled', 'skipped', 'todo'];
export const FULL_CHECK_COMMAND201 = 'DEADWALL_SOAK=1 npm run check';
export const RELEASED_TEST_FLOOR201 = 5191;
export const RELEASED_FILE_FLOOR201 = 480;
const expectedScripts = Object.freeze({check: 'node scripts/check-syntax134.mjs && npm run build && npm test', test: 'node --test --test-concurrency=4 tests/*.test.cjs'});
const testName = name => /^tests\/[^/]+\.test\.cjs$/.test(name);
const hex = (value, length) => typeof value === 'string' && new RegExp('^[a-f0-9]{' + length + '}$').test(value);
const canonical = value => JSON.stringify(value);

/** Selected, sanitised diagnostics; these never decide native qualification. */
export function nativeDiagnostics201(logBytes) {
  assert.ok(Buffer.isBuffer(logBytes), 'Native diagnostics require original log bytes');
  const scanLimit = 2 * 1024 * 1024, start = Math.max(0, logBytes.length - scanLimit);
  let text = logBytes.subarray(start).toString('utf8');
  if (start) text = text.slice(text.indexOf('\n') + 1);
  const candidates = nativeLogFailures(text, 'native.log', {details: true});
  const result = {diagnosticOnly: true, failures: [], truncated: start > 0};
  for (const item of candidates) {
    if (result.failures.length === 8 || Buffer.byteLength(JSON.stringify({...result, failures: [...result.failures, item]})) > 4096) {
      result.truncated = true;
      break;
    }
    result.failures.push(item);
  }
  return result;
}
function git(directory, args) {
  return execFileSync('git', ['--no-optional-locks', ...args], {cwd: directory, encoding: 'utf8', maxBuffer: 16 * 1024 * 1024,
    env: {...process.env, GIT_OPTIONAL_LOCKS: '0'}});
}

/** Read real bytes and permissions without invoking a shell; all tracked files use this boundary. */
export function fingerprintFiles201(directory, names) {
  const files = {};
  for (const name of names) {
    assert.ok(!path.isAbsolute(name) && !/[\x00-\x1f]/.test(name) && !name.split('/').some(part => part === '.' || part === '..'), 'Invalid source path');
    const filename = path.join(directory, name), before = fs.lstatSync(filename);
    assert.ok(before.isFile() && !before.isSymbolicLink(), 'Tracked source must be regular: ' + name);
    const bytes = fs.readFileSync(filename), after = fs.lstatSync(filename);
    assert.ok(before.size === after.size && before.mtimeMs === after.mtimeMs && before.mode === after.mode, 'Source changed during capture: ' + name);
    files[name] = {sha256: hash(bytes), bytes: bytes.length, mode: (before.mode & 0o177777).toString(8)};
  }
  return files;
}

/** The source graph also contains opaque optional Gitlinks, not file blobs.
 * Qualification requires an uninitialized worktree for each one; no optional
 * upstream contents are read, executed, or certified. The exact index and
 * committed tree object must agree, and the placeholder state is fingerprinted.
 */
export function fingerprintTrackedSource201(directory) {
  const valid = name => !!name && !path.isAbsolute(name) && !name.includes('\\')
    && !/[\x00-\x1f]/.test(name) && name.split('/').every(part => part && part !== '.' && part !== '..');
  const staged = git(directory, ['ls-files', '--stage', '-z']).split('\0').filter(Boolean);
  const committed = new Map();
  for (const row of git(directory, ['ls-tree', '-r', '-z', 'HEAD']).split('\0').filter(Boolean)) {
    const match = row.match(/^(\d{6}) (blob|commit) ([a-f0-9]{40})\t([\s\S]+)$/);
    assert.ok(match && valid(match[4]), 'Invalid committed source entry');
    assert.ok(!committed.has(match[4]), 'Duplicate committed source entry');
    committed.set(match[4], {mode: match[1], kind: match[2], object: match[3]});
  }
  const ordinary = [], links = new Map(), seen = new Set(), canonicalRoot = fs.realpathSync(directory);
  for (const row of staged) {
    const match = row.match(/^(\d{6}) ([a-f0-9]{40}) ([0-3])\t([\s\S]+)$/);
    assert.ok(match && match[3] === '0' && valid(match[4]), 'Invalid or unresolved index source entry');
    const [, mode, object, , name] = match;
    assert.ok(!seen.has(name), 'Duplicate index source entry');
    seen.add(name);
    const original = committed.get(name);
    assert.ok(original && original.mode === mode && original.object === object, 'Index differs from committed source: ' + name);
    if (mode !== '160000') {
      assert.ok(original.kind === 'blob' && /^100(644|755)$/.test(mode), 'Tracked source must be regular: ' + name);
      ordinary.push(name);
      continue;
    }
    assert.equal(original.kind, 'commit', 'Gitlink must reference a commit');
    assert.ok(!testName(name), 'Gitlink cannot replace a test file');
    const location = path.join(directory, name);
    let status;
    try { status = fs.lstatSync(location); } catch (error) {
      if (error.code !== 'ENOENT') throw error;
    }
    if (status) {
      assert.ok(status.isDirectory() && !status.isSymbolicLink(), 'Gitlink placeholder is not a real directory: ' + name);
      assert.equal(fs.realpathSync(location), path.join(canonicalRoot, name), 'Gitlink placeholder outside source');
      assert.deepEqual(fs.readdirSync(location), [], 'Gitlink must remain uninitialized and empty: ' + name);
    }
    links.set(name, {kind: 'gitlink', mode, commit: object, placeholder: status ? 'empty' : 'absent'});
  }
  assert.equal(seen.size, committed.size, 'Incomplete committed source inventory');
  const files = fingerprintFiles201(directory, ordinary.sort());
  for (const [name, row] of links) files[name] = row;
  return Object.fromEntries(Object.keys(files).sort().map(name => [name, files[name]]));
}

/** Fingerprint the complete tracked checkout, including actual permissions and every npm-test input. */
export function captureSource201(directory) {
  const head = git(directory, ['rev-parse', 'HEAD']).trim(), tree = git(directory, ['rev-parse', 'HEAD^{tree}']).trim();
  assert.ok(hex(head, 40) && hex(tree, 40), 'Invalid Git identity');
  const files = fingerprintTrackedSource201(directory);
  const testFiles = fs.readdirSync(path.join(directory, 'tests')).filter(name => name.endsWith('.test.cjs')).sort().map(name => 'tests/' + name);
  const scripts = JSON.parse(fs.readFileSync(path.join(directory, 'package.json'), 'utf8')).scripts;
  const result = {head, tree, clean: git(directory, ['status', '--porcelain', '--ignore-submodules=none', '--untracked-files=all']).trim() === '', files, sha256: hash(canonical(files)),
    testFiles, scripts: {check: scripts.check, test: scripts.test}};
  assert.equal(git(directory, ['rev-parse', 'HEAD']).trim(), head, 'HEAD changed during capture');
  return result;
}

export function assertSource201(source, expectedHead) {
  assert.ok(source && hex(expectedHead, 40), 'An explicit expected commit is required');
  assert.equal(source.head, expectedHead, 'Checkout is not the exact requested head');
  assert.ok(hex(source.tree, 40), 'Missing source tree');
  assert.equal(source.clean, true, 'Dirty source checkout');
  assert.ok(source.files && !Array.isArray(source.files) && Object.keys(source.files).length > 4200, 'Incomplete tracked source inventory');
  const names = Object.keys(source.files);
  assert.deepEqual(names, [...names].sort(), 'Source map must be sorted');
  assert.ok(names.filter(name => source.files[name]?.kind !== 'gitlink').length > 4200, 'Incomplete regular source file inventory');
  for (const name of names) {
    assert.ok(name && !path.isAbsolute(name) && !/[\x00-\x1f]/.test(name) && !name.split('/').some(part => part === '.' || part === '..'), 'Invalid source path');
    const row = source.files[name];
    if (row?.kind === 'gitlink') {
      assert.ok(!testName(name) && row.mode === '160000' && hex(row.commit, 40)
        && ['empty', 'absent'].includes(row.placeholder), 'Invalid opaque Gitlink identity');
      assert.deepEqual(Object.keys(row).sort(), ['commit', 'kind', 'mode', 'placeholder'], 'Unexpected Gitlink evidence fields');
    } else {
      assert.ok(row && hex(row.sha256, 64) && Number.isSafeInteger(row.bytes) && row.bytes >= 0 && /^100[0-7]{3}$/.test(row.mode), 'Missing source bytes or regular-file permissions');
    }
  }
  assert.equal(source.sha256, hash(canonical(source.files)), 'Source fingerprint disagrees with its inventory');
  assert.deepEqual(source.testFiles, names.filter(testName), 'Missing, extra, untracked or substituted npm-test file');
  assert.ok(source.testFiles.length >= RELEASED_FILE_FLOOR201, 'Test-file inventory dropped below the released baseline');
  assert.deepEqual(source.scripts, expectedScripts, 'The literal check/test commands changed or were filtered');
  return source;
}
export function sourceStable201(before, after, expectedHead) {
  assertSource201(before, expectedHead); assertSource201(after, expectedHead);
  assert.deepEqual(after, before, 'Tracked source bytes, permissions, inventory or Git tree changed during execution');
  return true;
}

/** Recompute from the original log and source inventories; never trust a claimed accepted flag. */
export function qualifyFullCheck201(receipt, logBytes) {
  assert.ok(receipt && receipt.version === 1 && receipt.kind === 'literal-fullcheck201', 'Unknown full-check receipt');
  assert.equal(receipt.command, FULL_CHECK_COMMAND201, 'A literal full check with endurance is required');
  assert.equal(receipt.soakEnabled, true, 'Endurance was not enabled for both phases');
  assert.equal(receipt.filtersAbsent, true, 'Test filters and unapproved inherited Node options are prohibited');
  sourceStable201(receipt.sourceBefore, receipt.sourceAfter, receipt.expectedHead);
  for (const name of ['actualExitCode', 'teeExitCode']) assert.equal(receipt[name], 0, 'Failed actual ' + name);
  assert.equal(receipt.signal, null, 'Interrupted check');
  assert.ok(Buffer.isBuffer(logBytes) && logBytes.length > 0, 'Missing original full-check log');
  assert.equal(receipt.logBytes, logBytes.length, 'Log length disagrees');
  assert.equal(receipt.logSha256, hash(logBytes), 'Original log bytes changed');
  const parsed = parseNativeCounts(logBytes.toString('utf8')), counts = parsed.counts;
  assert.ok(parsed.complete && keys.every(key => Object.hasOwn(counts, key)), 'All seven native footer counters are required');
  assert.ok(!parsed.negativeCase && !parsed.skipOrTodoCase, 'Failed, skipped or todo test case in original log');
  assert.ok(counts.tests >= RELEASED_TEST_FLOOR201 && counts.tests === counts.pass, 'Incomplete or zero-test native run');
  for (const key of ['fail', 'cancelled', 'skipped', 'todo']) assert.equal(counts[key], 0, 'Unqualified test outcome: ' + key);
  assert.deepEqual(receipt.counts, counts, 'Reported counters disagree with original log');
  return {accepted: true, counts, sourceFiles: Object.keys(receipt.sourceBefore.files).length,
    testFiles: receipt.sourceBefore.testFiles.length, gitHead: receipt.expectedHead, sourceTree: receipt.sourceBefore.tree};
}

function writeNew(filename, record) { fs.writeFileSync(filename, JSON.stringify(record, null, 2) + '\n', {flag: 'wx'}); }
export function assertFullCheckEnvironment201(env = process.env) {
  assert.equal(env.DEADWALL_SOAK, '1', 'DEADWALL_SOAK=1 is mandatory');
  assert.ok(hex(env.DEADWALL_EXPECTED_HEAD, 40), 'DEADWALL_EXPECTED_HEAD must name the exact checked-out commit');
  assertNativeNodeEnvironment(env);
}
function main(argv) {
  const [phase, relative, npmCode, teeCode] = argv;
  assert.ok(['start', 'finish'].includes(phase) && (phase === 'start' ? argv.length === 2 : argv.length === 4), 'Expected start OUTPUT or finish OUTPUT NPM_EXIT TEE_EXIT');
  assert.ok(/^artifacts\/qa\/fullcheck201\/[A-Za-z0-9][A-Za-z0-9._-]*$/.test(relative || ''), 'Use a unique artifacts/qa/fullcheck201/RUN directory');
  const directory = path.join(root, relative), journal = path.join(directory, 'started.json'), receiptFile = path.join(directory, 'receipt.json');
  fs.mkdirSync(directory, {recursive: true});
  assert.ok(!fs.existsSync(receiptFile), 'Preserve previous receipts; choose a new run directory');
  if (phase === 'start') {
    // A rejected start is evidence too; never launch the expensive command after rejection.
    const record = {version: 1, kind: 'literal-fullcheck201', command: FULL_CHECK_COMMAND201, expectedHead: process.env.DEADWALL_EXPECTED_HEAD ?? null,
      startedAt: new Date().toISOString(), node: process.version, npm: null, runId: process.env.GITHUB_RUN_ID ?? null,
      runAttempt: process.env.GITHUB_RUN_ATTEMPT ?? null, scope: 'One literal complete npm run check with endurance on the exact requested Git head; no browser, Windows, human campaign, frame-rate or production claim is inferred.', soakEnabled: process.env.DEADWALL_SOAK === '1', filtersAbsent: false, accepted: false};
    try {
      assertFullCheckEnvironment201(); record.filtersAbsent = true;
      record.npm = execFileSync('npm', ['--version'], {cwd: root, encoding: 'utf8'}).trim();
      record.sourceBefore = captureSource201(root);
      assertSource201(record.sourceBefore, record.expectedHead);
      writeNew(journal, record);
    } catch (error) {
      record.failure = error.message; writeNew(path.join(directory, 'rejected-start.json'), record); throw error;
    }
    console.log('Started literal full check on ' + record.expectedHead + ': ' + record.sourceBefore.testFiles.length + ' test files');
    return;
  }
  const record = JSON.parse(fs.readFileSync(journal, 'utf8'));
  Object.assign(record, {completedAt: new Date().toISOString(), accepted: false, actualExitCode: null, teeExitCode: null, signal: null});
  try {
    for (const value of [npmCode, teeCode]) assert.ok(/^(?:0|[1-9]\d{0,2})$/.test(value || '') && Number(value) <= 255, 'Actual npm and tee exit statuses are required');
    record.actualExitCode = Number(npmCode); record.teeExitCode = Number(teeCode);
    record.signal = record.actualExitCode > 128 ? 'shell-status-' + record.actualExitCode : null;
    record.sourceAfter = captureSource201(root);
    const bytes = fs.readFileSync(path.join(directory, 'native.log'));
    record.logBytes = bytes.length; record.logSha256 = hash(bytes); record.counts = parseNativeCounts(bytes.toString('utf8')).counts;
    record.nativeDiagnostics = nativeDiagnostics201(bytes);
    record.soakEnabled = record.soakEnabled === true && process.env.DEADWALL_SOAK === '1';
    assertFullCheckEnvironment201(); assert.equal(process.env.DEADWALL_EXPECTED_HEAD, record.expectedHead, 'Expected commit changed between phases');
    const result = qualifyFullCheck201(record, bytes); record.accepted = result.accepted;
  } catch (error) { record.failure = error.message; }
  writeNew(receiptFile, record);
  const notice = {accepted: record.accepted, gitHead: record.expectedHead, sourceTree: record.sourceBefore?.tree, counts: record.counts ?? null,
    actualExitCode: record.actualExitCode, teeExitCode: record.teeExitCode, failure: record.failure,
    sourceFiles: record.sourceBefore?.files ? Object.keys(record.sourceBefore.files).length : null,
    testFiles: record.sourceBefore?.testFiles?.length ?? null, receiptSha256: hash(fs.readFileSync(receiptFile)), nativeDiagnostics: record.nativeDiagnostics ?? null};
  console.log(JSON.stringify(notice));
  // Publish only the final source-bound summary, after the actual receipt exists.
  // Workflow command escaping prevents a refusal message from injecting commands.
  if (process.env.GITHUB_ACTIONS === 'true') {
    const encoded = JSON.stringify(notice).replaceAll('%', '%25').replaceAll('\r', '%0D').replaceAll('\n', '%0A');
    console.log('::' + (record.accepted ? 'notice' : 'error') + ' title=DEADWALL_FULLCHECK201::' + encoded);
  }
  if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY,
    'Literal full check: **' + (record.accepted ? 'PASS' : 'FAIL') + '**\n\n`' + FULL_CHECK_COMMAND201 + '` on `' + record.expectedHead + '`; npm exit ' + record.actualExitCode + ', tee exit ' + record.teeExitCode + '.\n\nSeven native counters: `' + JSON.stringify(record.counts ?? {}) + '`.\n');
  if (!record.accepted) process.exitCode = 1;
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try { main(process.argv.slice(2)); } catch (error) { console.error(error.stack); process.exitCode = 1; }
}
