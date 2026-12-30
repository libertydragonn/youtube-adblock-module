import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '..');

const surgePath = path.join(repoRoot, 'YouTube.Enhance.sgmodule');
const loonPath = path.join(repoRoot, 'YouTube.Enhance.plugin');
const stashPath = path.join(repoRoot, 'YouTube.Enhance.stoverride');
const quanxPath = path.join(repoRoot, 'YouTube.Enhance.snippet');
const scriptPath = path.join(repoRoot, 'Script/Youtube/youtube.response.js');

const surgeText = fs.readFileSync(surgePath, 'utf8');
const loonText = fs.readFileSync(loonPath, 'utf8');
const stashText = fs.readFileSync(stashPath, 'utf8');
const quanxText = fs.readFileSync(quanxPath, 'utf8');
const scriptText = fs.readFileSync(scriptPath, 'utf8');

const configFiles = [
  ['YouTube.Enhance.sgmodule', surgeText],
  ['YouTube.Enhance.plugin', loonText],
  ['YouTube.Enhance.stoverride', stashText],
  ['YouTube.Enhance.snippet', quanxText],
];

// ---------------------------------------------------------------------------
// Check 1: JS syntax & Apache 2.0 attribution notices
// ---------------------------------------------------------------------------
execFileSync(process.execPath, ['--check', scriptPath], { stdio: 'inherit' });
for (const [label, content] of [
  ...configFiles,
  ['Script/Youtube/youtube.response.js', scriptText],
]) {
  assert.match(content, /Maasea/, `${label} missing original author attribution (Maasea)`);
  assert.match(content, /Apache License 2\.0/, `${label} missing Apache License 2.0 notice`);
  assert.match(content, /Modified by libertydragonn/, `${label} missing Apache 2.0 4(b) modification notice`);
}
console.log('PASS 1: Syntax and Apache 2.0 notices verified across all 5 files');

// ---------------------------------------------------------------------------
// Check 2: Static security scan on executable code & active config lines
// ---------------------------------------------------------------------------
const execCode = scriptText
  .replace(/^\/\*![\s\S]*?\*\/\s*/, '')
  .replace(/\/\*[\s\S]*?\*\//g, '')
  .replace(/^\s*\/\/.*$/gm, '');

const forbiddenPatterns = [
  /workers\.dev/i,
  /maasea/i,
  /translate\.google/i,
  /\$httpClient/,
  /\$task\.fetch/,
  /clientKey/,
  /encryptKey/,
  /onesieHotConfig/,
  /YouTubeConfig/,
  /log_event/,
  /\beval\(/,
  /new Function\(/,
];
for (const re of forbiddenPatterns) {
  assert.equal(re.test(execCode), false, `Forbidden pattern matched in executable code: ${re}`);
}

const allowedUrl = 'https://github.com/timostamm/protobuf-ts/blob/v1.0.8/MANUAL.md#bigint-support';
const urls = [...new Set(execCode.match(/https?:\/\/[^\s"'`<>\\)]+/g) ?? [])].sort();
assert.deepEqual(urls, [allowedUrl], `Unexpected URL(s) in executable code: ${urls.join(', ')}`);

const configForbiddenPatterns = [
  /workers\.dev/i,
  /log_event/i,
  /\/config\b/i,
];
for (const [label, content] of configFiles) {
  const activeLines = content
    .split(/\r?\n/)
    .filter((line) => !/^\s*#/.test(line))
    .join('\n');
  for (const re of configForbiddenPatterns) {
    assert.equal(re.test(activeLines), false, `Forbidden pattern ${re} matched in active config ${label}`);
  }
  const activeWithoutAuthorMeta = activeLines.replace(
    /^author:\s*'Maasea \(Modified by libertydragonn\)'$/gm,
    ''
  );
  assert.equal(
    /maasea/i.test(activeWithoutAuthorMeta),
    false,
    `Unexpected Maasea reference in active config ${label}`
  );
}
console.log('PASS 2: Static security scan passed (JS executable code + all 4 active configs)');

// ---------------------------------------------------------------------------
// Check 3: Immutable script URL SHA pinning & exact git blob integrity
// ---------------------------------------------------------------------------
const scriptProviderSection = stashText.match(/script-providers:[\s\S]*$/);
assert.ok(scriptProviderSection, 'YouTube.Enhance.stoverride missing script-providers section');

const extractedScriptUrls = [
  ['YouTube.Enhance.sgmodule', [...surgeText.matchAll(/script-path=([^,\s]+)/g)].map((m) => m[1])],
  ['YouTube.Enhance.plugin', [...loonText.matchAll(/script-path=([^,\s]+)/g)].map((m) => m[1])],
  ['YouTube.Enhance.stoverride', [...scriptProviderSection[0].matchAll(/^\s*url:\s*(\S+)/gm)].map((m) => m[1])],
  ['YouTube.Enhance.snippet', [...quanxText.matchAll(/url\s+script-response-body\s+(\S+)/g)].map((m) => m[1])],
];

const expectedUrlRe =
  /^https:\/\/raw\.githubusercontent\.com\/libertydragonn\/youtube-adblock-module\/([0-9a-f]{40})\/Script\/Youtube\/youtube\.response\.js$/;
let pinnedSha = null;
for (const [label, list] of extractedScriptUrls) {
  assert.equal(list.length, 1, `${label}: expected 1 script URL, got ${list.length}: ${list}`);
  const pinMatch = list[0].match(expectedUrlRe);
  assert.ok(pinMatch, `${label}: script URL must be pinned to a 40-char commit SHA, got: ${list[0]}`);
  if (pinnedSha === null) pinnedSha = pinMatch[1];
  else assert.equal(pinMatch[1], pinnedSha, `${label}: pinned SHA ${pinMatch[1]} differs from ${pinnedSha}`);
}

const blobFromGit = execFileSync('git', ['-C', repoRoot, 'show', `${pinnedSha}:Script/Youtube/youtube.response.js`], {
  maxBuffer: 10 * 1024 * 1024,
});
const diskBytes = fs.readFileSync(scriptPath);
assert.equal(
  Buffer.compare(blobFromGit, diskBytes),
  0,
  `Script/Youtube/youtube.response.js on disk differs from pinned commit ${pinnedSha}`
);
console.log(`PASS 3: All 4 configs pin immutable SHA ${pinnedSha} (byte-for-byte match)`);

// ---------------------------------------------------------------------------
// Check 3b: README.md full-SHA immutable config links match disk byte-for-byte
// ---------------------------------------------------------------------------
const readmeText = fs.readFileSync(path.join(repoRoot, 'README.md'), 'utf8');
for (const filename of ['YouTube.Enhance.sgmodule', 'YouTube.Enhance.plugin', 'YouTube.Enhance.stoverride', 'YouTube.Enhance.snippet']) {
  const escaped = filename.replace(/\./g, '\\.');
  const re = new RegExp(`https://raw\\.githubusercontent\\.com/libertydragonn/youtube-adblock-module/([0-9a-f]{40})/${escaped}`);
  const match = readmeText.match(re);
  assert.ok(match, `README.md missing immutable 40-char commit SHA URL for ${filename}`);
  const cfgSha = match[1];
  const cfgBlob = execFileSync('git', ['-C', repoRoot, 'show', `${cfgSha}:${filename}`], {
    maxBuffer: 10 * 1024 * 1024,
  });
  const cfgDisk = fs.readFileSync(path.join(repoRoot, filename));
  assert.equal(
    Buffer.compare(cfgBlob, cfgDisk),
    0,
    `${filename} on disk differs from README.md pinned commit ${cfgSha}`
  );
}
console.log('PASS 3b: README.md full-SHA immutable links for all 4 configs verified byte-for-byte against git');

// ---------------------------------------------------------------------------
// Check 3c: Loon and Stash icon URLs pin immutable SHA and match valid PNG
// ---------------------------------------------------------------------------
const iconMatches = [
  ['YouTube.Enhance.plugin', loonText.match(/^#!icon\s*=\s*(\S+)$/m)?.[1]],
  ['YouTube.Enhance.stoverride', stashText.match(/^icon:\s*'([^']+)'$/m)?.[1]],
];
const expectedIconRe =
  /^https:\/\/raw\.githubusercontent\.com\/libertydragonn\/youtube-adblock-module\/([0-9a-f]{40})\/Assets\/youtube-enhance\.png$/;
let iconSha = null;
for (const [label, iconUrl] of iconMatches) {
  assert.ok(iconUrl, `${label}: missing icon URL`);
  const m = iconUrl.match(expectedIconRe);
  assert.ok(m, `${label}: icon URL must be self-hosted and pinned to a 40-char commit SHA, got: ${iconUrl}`);
  if (iconSha === null) iconSha = m[1];
  else assert.equal(m[1], iconSha, `${label}: icon SHA ${m[1]} differs from ${iconSha}`);
}
const iconPath = path.join(repoRoot, 'Assets/youtube-enhance.png');
const iconDiskBytes = fs.readFileSync(iconPath);
const pngSig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
assert.equal(
  Buffer.compare(iconDiskBytes.subarray(0, 8), pngSig),
  0,
  'Assets/youtube-enhance.png does not have a valid PNG signature'
);
const iconBlobFromGit = execFileSync('git', ['-C', repoRoot, 'show', `${iconSha}:Assets/youtube-enhance.png`], {
  maxBuffer: 10 * 1024 * 1024,
});
assert.equal(
  Buffer.compare(iconBlobFromGit, iconDiskBytes),
  0,
  `Assets/youtube-enhance.png on disk differs from pinned commit ${iconSha}`
);
console.log(`PASS 3c: Loon and Stash icon URLs pin immutable SHA ${iconSha} (valid PNG, byte-for-byte match)`);

// ---------------------------------------------------------------------------
// Check 4: Regex parity across all 4 configs & client-specific structure
// ---------------------------------------------------------------------------
const regexSets = [
  {
    label: 'YouTube.Enhance.sgmodule',
    initPattern: surgeText.match(/\[Map Local\]\s*\n(\S+)/)?.[1],
    scriptPattern: surgeText.match(/pattern=([^,\s]+)/)?.[1],
  },
  {
    label: 'YouTube.Enhance.plugin',
    initPattern: loonText.match(/\[Rewrite\]\s*\n(\S+)\s+reject-200/)?.[1],
    scriptPattern: loonText.match(/\[Script\]\s*\nhttp-response\s+(\S+)\s+script-path=/)?.[1],
  },
  {
    label: 'YouTube.Enhance.stoverride',
    initPattern: stashText.match(/url-rewrite:\s*\n\s*-\s*'(\S+)\s+-\s+reject-200'/)?.[1],
    scriptPattern: stashText.match(/match:\s*'(\S+)'/)?.[1],
  },
  {
    label: 'YouTube.Enhance.snippet',
    initPattern: quanxText.match(/^(\S+)\s+url\s+reject-200$/m)?.[1],
    scriptPattern: quanxText.match(/^(\S+)\s+url\s+script-response-body\s+/m)?.[1],
  },
];

for (const { label, initPattern, scriptPattern } of regexSets) {
  assert.ok(initPattern, `${label}: missing initplayback empty-200 regex`);
  assert.ok(scriptPattern, `${label}: missing youtubei/v1 script regex`);
  const mlRegex = new RegExp(initPattern);
  const scRegex = new RegExp(scriptPattern);

  assert.equal(mlRegex.test('https://rr3---sn-ajogu5-5v.googlevideo.com/initplayback?source=youtube&oad=5500'), true, `${label}: initplayback oad`);
  assert.equal(mlRegex.test('https://rr3---sn-ajogu5-5v.googlevideo.com/initplayback?source=youtube&ack=1'), true, `${label}: initplayback ack`);
  assert.equal(mlRegex.test('https://rr3---sn-ajogu5-5v.googlevideo.com/videoplayback?expire=123&oad=5500'), false, `${label}: must NOT match videoplayback`);

  for (const ep of ['browse', 'next', 'player', 'search', 'reel/reel_watch_sequence', 'guide', 'account/get_setting', 'get_watch']) {
    assert.equal(scRegex.test(`https://youtubei.googleapis.com/youtubei/v1/${ep}`), true, `${label}: should match ${ep}`);
    assert.equal(scRegex.test(`https://youtubei.googleapis.com/youtubei/v1/${ep}?prettyPrint=false`), true, `${label}: should match ${ep}?...`);
  }
  for (const ep of ['log_event', 'config', 'att/get', 'feedback', 'notification_registration/get_settings']) {
    assert.equal(scRegex.test(`https://youtubei.googleapis.com/youtubei/v1/${ep}`), false, `${label}: must NOT match ${ep}`);
  }
  assert.equal(scRegex.test('https://rr3---sn-ajogu5-5v.googlevideo.com/videoplayback?expire=123'), false, `${label}: must NOT match videoplayback`);
}

// Surge / Shadowrocket MITM exclusion parity
assert.match(surgeText, /\[MITM\]\s*\nhostname\s*=\s*%APPEND%\s+-redirector\*\.googlevideo\.com,\s*\*\.googlevideo\.com,\s*youtubei\.googleapis\.com/, 'Surge [MITM] hostname mismatch');

// Loon structural checks
for (const key of ['blockUpload', 'blockImmersive', 'blockShorts', 'captionLang', 'debug']) {
  assert.match(loonText, new RegExp(`^${key}\\s*=\\s*(switch|input),`, 'm'), `Loon [Argument] missing ${key}`);
}
assert.match(loonText, /requires-body=true/, 'Loon [Script] missing requires-body=true');
assert.match(loonText, /binary-body-mode=true/, 'Loon [Script] missing binary-body-mode=true');
assert.match(
  loonText,
  /argument=\[\{captionLang\},\{blockUpload\},\{blockImmersive\},\{blockShorts\},\{debug\}\]/,
  'Loon [Script] argument list mismatch'
);
assert.match(loonText, /\[Rewrite\]\s*\n\S+\s+reject-200\b/, 'Loon [Rewrite] must end with reject-200');
assert.match(loonText, /AND,\(\(DOMAIN-SUFFIX,googlevideo\.com\),\(PROTOCOL,UDP\)\),REJECT/, 'Loon [Rule] missing googlevideo UDP REJECT');
assert.match(loonText, /AND,\(\(DOMAIN,youtubei\.googleapis\.com\),\(PROTOCOL,UDP\)\),REJECT/, 'Loon [Rule] missing youtubei UDP REJECT');
assert.match(loonText, /\[Mitm\]\s*\nhostname\s*=\s*-redirector\*\.googlevideo\.com,\s*\*\.googlevideo\.com,\s*youtubei\.googleapis\.com/, 'Loon [Mitm] hostname mismatch');

// Stash structural checks
assert.match(stashText, /^\s*require-body:\s*true$/m, 'Stash missing require-body: true');
assert.match(stashText, /^\s*binary-mode:\s*true$/m, 'Stash missing binary-mode: true');
assert.match(stashText, /^\s*max-size:\s*4194304$/m, 'Stash missing max-size: 4194304');
assert.match(stashText, /^\s*type:\s*response$/m, 'Stash missing type: response');
assert.match(stashText, /-\s*AND,\(\(DOMAIN-SUFFIX,googlevideo\.com\),\(NETWORK,udp\)\),REJECT/, 'Stash rules missing googlevideo UDP REJECT');
assert.match(stashText, /-\s*AND,\(\(DOMAIN,youtubei\.googleapis\.com\),\(NETWORK,udp\)\),REJECT/, 'Stash rules missing youtubei UDP REJECT');
assert.match(stashText, /-\s*'-redirector\*\.googlevideo\.com'/, 'Stash mitm missing quoted -redirector*.googlevideo.com');
assert.match(stashText, /-\s*'\*\.googlevideo\.com'/, 'Stash mitm missing quoted *.googlevideo.com');
assert.match(stashText, /-\s*'youtubei\.googleapis\.com'/, 'Stash mitm missing quoted youtubei.googleapis.com');
assert.match(stashText, /url-rewrite:\s*\n\s*-\s*'.*\s-\sreject-200'/, 'Stash url-rewrite must end with - reject-200');
const stashArgMatch = stashText.match(/^\s*argument:\s*'([^']+)'$/m);
assert.ok(stashArgMatch, 'Stash missing single-quoted argument JSON string');
const stashArgRaw = stashArgMatch[1];
const stashArgParsed = JSON.parse(stashArgRaw);
for (const key of ['captionLang', 'blockUpload', 'blockImmersive', 'blockShorts', 'debug']) {
  assert.ok(Object.hasOwn(stashArgParsed, key), `Stash argument JSON missing key: ${key}`);
}

// Quantumult X structural checks
assert.match(quanxText, /\burl\s+reject-200\b/, 'QuanX missing url reject-200');
assert.match(quanxText, /\burl\s+script-response-body\s+/, 'QuanX missing url script-response-body');
assert.match(quanxText, /^hostname\s*=\s*-redirector\*\.googlevideo\.com,\s*\*\.googlevideo\.com,\s*youtubei\.googleapis\.com$/m, 'QuanX hostname line mismatch');
assert.equal(/^\s*\[rewrite_local\]/m.test(quanxText), false, 'QuanX remote snippet must NOT contain [rewrite_local]');
assert.equal(/^\s*\[mitm\]/m.test(quanxText), false, 'QuanX remote snippet must NOT contain [mitm]');

console.log('PASS 4: Regex parity, MITM exclusions, and client-specific syntax verified for all 4 configs');

// ---------------------------------------------------------------------------
// Minimal protobuf wire-format helpers for real binary runtime tests
// ---------------------------------------------------------------------------
function varint(n) {
  let num = BigInt(n);
  const out = [];
  while (num >= 0x80n) {
    out.push(Number((num & 0x7fn) | 0x80n));
    num >>= 7n;
  }
  out.push(Number(num));
  return Uint8Array.from(out);
}
function concatBytes(...arrays) {
  const total = arrays.reduce((s, a) => s + a.length, 0);
  const out = new Uint8Array(total);
  let offset = 0;
  for (const a of arrays) {
    out.set(a, offset);
    offset += a.length;
  }
  return out;
}
function fieldBytes(no, payload) {
  return concatBytes(varint((BigInt(no) << 3n) | 2n), varint(payload.length), payload);
}
function fieldString(no, str) {
  return fieldBytes(no, Buffer.from(str, 'utf8'));
}
function fieldBool(no, val) {
  return concatBytes(varint((BigInt(no) << 3n) | 0n), varint(val ? 1 : 0));
}

function baseGlobals({ url, done, onHttpCall }) {
  return {
    console: { log: () => {} },
    Uint8Array, ArrayBuffer, DataView, Int32Array, Uint16Array, Map, Set, Proxy, JSON, Math, Date,
    Object, Array, String, Number, Boolean, Error, Symbol, Promise, BigInt, encodeURIComponent, decodeURIComponent,
    $request: { url, headers: { 'User-Agent': 'com.google.ios.youtube/21.51.1' } },
    fetch: () => { onHttpCall(); throw new Error('SECURITY FAILURE: global fetch invoked!'); },
    $done: done,
  };
}

async function runResponseScript({ code = scriptText, url, bodyBytes, argObj = {}, rawArgument, store = {} }) {
  let httpCalls = 0;
  let doneValue = null;
  let resolveDone;
  const donePromise = new Promise((r) => { resolveDone = r; });
  const mem = { ...store };

  const poison = new Proxy({}, {
    get() {
      httpCalls += 1;
      throw new Error('SECURITY FAILURE: outbound HTTP API invoked!');
    },
  });

  const sandbox = {
    ...baseGlobals({
      url,
      done: (v) => { doneValue = v; resolveDone(v); },
      onHttpCall: () => { httpCalls += 1; },
    }),
    $response: { body: bodyBytes },
    $argument: rawArgument ?? JSON.stringify({
      captionLang: 'off',
      blockUpload: true,
      blockImmersive: true,
      blockShorts: false,
      debug: false,
      ...argObj,
    }),
    $persistentStore: {
      read: (k) => (k in mem ? mem[k] : undefined),
      write: (v, k) => { mem[k] = v; return true; },
    },
    $notification: { post: () => {} },
    $httpClient: poison,
  };
  sandbox.globalThis = sandbox;

  vm.runInContext(code, vm.createContext(sandbox));
  await Promise.race([donePromise, new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 2000))]);
  assert.equal(httpCalls, 0, 'Outbound HTTP call detected');
  return { doneValue, store: mem };
}

async function runLoonResponseScript({ code = scriptText, url, bodyBytes, argObj = {}, store = {} }) {
  let httpCalls = 0;
  let doneValue = null;
  let resolveDone;
  const donePromise = new Promise((r) => { resolveDone = r; });
  const mem = { ...store };

  const poison = new Proxy({}, {
    get() {
      httpCalls += 1;
      throw new Error('SECURITY FAILURE: outbound HTTP API invoked!');
    },
  });

  const sandbox = {
    ...baseGlobals({
      url,
      done: (v) => { doneValue = v; resolveDone(v); },
      onHttpCall: () => { httpCalls += 1; },
    }),
    $loon: 'iPhone15,2 18.0 3.5.1(983)',
    $response: { body: bodyBytes },
    $argument: { ...argObj },
    $persistentStore: {
      read: (k) => (k in mem ? mem[k] : undefined),
      write: (v, k) => { mem[k] = v; return true; },
    },
    $notification: { post: () => {} },
    $httpClient: poison,
  };
  sandbox.globalThis = sandbox;

  vm.runInContext(code, vm.createContext(sandbox));
  await Promise.race([donePromise, new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 2000))]);
  assert.equal(httpCalls, 0, 'Outbound HTTP call detected');
  return { doneValue, store: mem };
}

async function runQuanXResponseScript({ code = scriptText, url, bodyBytes, store = {} }) {
  let httpCalls = 0;
  let doneValue = null;
  let resolveDone;
  const donePromise = new Promise((r) => { resolveDone = r; });
  const mem = { ...store };
  const ab = bodyBytes.buffer.slice(bodyBytes.byteOffset, bodyBytes.byteOffset + bodyBytes.byteLength);

  const sandbox = {
    ...baseGlobals({
      url,
      done: (v) => { doneValue = v; resolveDone(v); },
      onHttpCall: () => { httpCalls += 1; },
    }),
    $task: {
      fetch: () => {
        httpCalls += 1;
        throw new Error('SECURITY FAILURE: $task.fetch invoked!');
      },
    },
    $prefs: {
      valueForKey: (k) => (k in mem ? mem[k] : undefined),
      setValueForKey: (v, k) => { mem[k] = v; return true; },
    },
    $notify: () => {},
    $response: { bodyBytes: ab, statusCode: 200 },
  };
  sandbox.globalThis = sandbox;

  vm.runInContext(code, vm.createContext(sandbox));
  await Promise.race([donePromise, new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 2000))]);
  assert.equal(httpCalls, 0, 'Outbound HTTP call detected');
  return { doneValue, store: mem };
}

function asText(bytes) {
  return Buffer.from(bytes ?? new Uint8Array()).toString('utf8');
}

function buildPlayerFixture() {
  const playabilityStatus = new Uint8Array(0);
  const adPlacement = fieldBytes(1, Buffer.from('AD_PLACEMENT_MARKER'));
  const adSlot = fieldBytes(424701016, fieldBytes(1, Buffer.from('AD_SLOT_MARKER')));
  const captionTrack = concatBytes(
    fieldString(1, 'https://www.youtube.com/api/timedtext?v=test'),
    fieldString(4, 'en')
  );
  const captions = fieldBytes(51621377, fieldBytes(1, captionTrack));
  const playerBytes = concatBytes(
    fieldBytes(2, playabilityStatus),
    fieldBytes(7, adPlacement),
    fieldBytes(68, adSlot),
    fieldBytes(10, captions)
  );
  return { playerBytes, captions };
}

function buildGuideFixture() {
  const browseIds = ['FEwhat_to_watch', 'FEuploads', 'FEmusic_immersive', 'FEshorts', 'SPunlimited'];
  const rendererItems = browseIds.map((id) =>
    fieldBytes(1, fieldBytes(318370163, fieldString(1, id)))
  );
  const guideSection = fieldBytes(117866661, concatBytes(...rendererItems));
  return fieldBytes(6, guideSection);
}

function buildSectionListFixture() {
  const pad = Buffer.alloc(1024, 0x41);
  const pageadPayload = Buffer.concat([pad, Buffer.from('pagead')]);
  const adRichItem = fieldBytes(9999, pageadPayload);
  const keepRichItem = fieldBytes(8888, Buffer.from('NORMAL_VIDEO_KEEP_MARKER'));
  const emlAdItem = fieldBytes(
    153515154,
    fieldBytes(
      172660663,
      fieldBytes(2, fieldBytes(183314536, fieldString(1, 'inline_injection_entrypoint_layout.eml|123')))
    )
  );
  const itemSection = fieldBytes(
    50195462,
    concatBytes(
      fieldBytes(1, adRichItem),
      fieldBytes(1, keepRichItem),
      fieldBytes(1, emlAdItem)
    )
  );
  return fieldBytes(49399797, fieldBytes(1, itemSection));
}

function buildBrowseFixture() {
  return fieldBytes(9, buildSectionListFixture());
}

function buildNextFixture() {
  return fieldBytes(7, fieldBytes(51779735, fieldBytes(1, buildSectionListFixture())));
}

function buildSearchFixture() {
  return fieldBytes(4, buildSectionListFixture());
}

// ---------------------------------------------------------------------------
// Check 5: Real protobuf runtime tests (Surge/Shadowrocket/Stash, Loon, QuanX)
// ---------------------------------------------------------------------------

// 5a. player: removes adPlacements/adSlots, adds PiP/bg abilities, appends &tlang=zh-Hant
{
  const { playerBytes, captions } = buildPlayerFixture();
  const { doneValue } = await runResponseScript({
    url: 'https://youtubei.googleapis.com/youtubei/v1/player?prettyPrint=false',
    bodyBytes: playerBytes,
    argObj: { captionLang: 'zh-Hant' },
  });
  assert.ok(doneValue?.body instanceof Uint8Array, 'player must return modified body');
  const out = asText(doneValue.body);
  assert.equal(out.includes('AD_PLACEMENT_MARKER'), false, 'adPlacements marker must be stripped');
  assert.equal(out.includes('AD_SLOT_MARKER'), false, 'adSlots marker must be stripped');
  assert.equal(out.includes('&tlang=zh-Hant'), true, 'captionTrack must receive &tlang=zh-Hant');
  assert.ok(doneValue.body.length > captions.length, 'PiP/background fields should be injected');
  console.log('PASS 5a: player strips ads, injects PiP/background, appends &tlang=zh-Hant');
}

// 5b. player empty body: defensive guard prevents TypeError crash
{
  const { doneValue } = await runResponseScript({
    url: 'https://youtubei.googleapis.com/youtubei/v1/player?prettyPrint=false',
    bodyBytes: new Uint8Array(),
    argObj: { captionLang: 'off' },
  });
  assert.ok(doneValue && typeof doneValue === 'object');
  console.log('PASS 5b: player handles empty body gracefully without throwing');
}

// 5c. reel_watch_sequence (Shorts): strips isAd=true entry, preserves organic entry
{
  const adEntry = fieldBytes(
    1,
    concatBytes(
      fieldBytes(139608561, fieldBytes(16, fieldBool(1, true))),
      fieldString(99, 'SHORTS_AD_MARKER')
    )
  );
  const keepEntry = fieldBytes(
    1,
    concatBytes(
      fieldBytes(139608561, fieldBytes(8, new Uint8Array())),
      fieldString(99, 'SHORTS_KEEP_MARKER')
    )
  );
  const shortsBytes = concatBytes(fieldBytes(2, adEntry), fieldBytes(2, keepEntry));
  const { doneValue } = await runResponseScript({
    url: 'https://youtubei.googleapis.com/youtubei/v1/reel/reel_watch_sequence',
    bodyBytes: shortsBytes,
  });
  const out = asText(doneValue.body);
  assert.equal(out.includes('SHORTS_AD_MARKER'), false, 'Shorts ad entry must be removed');
  assert.equal(out.includes('SHORTS_KEEP_MARKER'), true, 'Organic Shorts entry must remain');
  console.log('PASS 5c: reel_watch_sequence strips Shorts ads and keeps organic items');
}

// 5d. guide: using exact Stash argument JSON string removes SPunlimited/FEuploads/FEmusic_immersive, keeps FEwhat_to_watch/FEshorts
{
  const guideBytes = buildGuideFixture();
  const { doneValue } = await runResponseScript({
    url: 'https://youtubei.googleapis.com/youtubei/v1/guide',
    bodyBytes: guideBytes,
    rawArgument: stashArgRaw,
  });
  const out = asText(doneValue.body);
  for (const blocked of ['SPunlimited', 'FEuploads', 'FEmusic_immersive']) {
    assert.equal(out.includes(blocked), false, `${blocked} must be removed from guide`);
  }
  for (const kept of ['FEwhat_to_watch', 'FEshorts']) {
    assert.equal(out.includes(kept), true, `${kept} must remain in guide`);
  }
  console.log('PASS 5d: guide filters nav tabs using Stash exact JSON argument string');
}

// 5e. account/get_setting: injects backgroundPlayBackSettingRenderer
{
  const { doneValue } = await runResponseScript({
    url: 'https://youtubei.googleapis.com/youtubei/v1/account/get_setting',
    bodyBytes: new Uint8Array(),
  });
  assert.ok(doneValue?.body instanceof Uint8Array && doneValue.body.length > 0);
  console.log('PASS 5e: account/get_setting injects background playback setting');
}

// 5f. get_watch: removes ad from embedded player
{
  const playerMsg = concatBytes(
    fieldBytes(2, new Uint8Array(0)),
    fieldBytes(7, fieldBytes(1, Buffer.from('WATCH_AD_MARKER')))
  );
  const watchBytes = fieldBytes(1, fieldBytes(2, playerMsg));
  const { doneValue } = await runResponseScript({
    url: 'https://youtubei.googleapis.com/youtubei/v1/get_watch?id=test',
    bodyBytes: watchBytes,
  });
  const out = asText(doneValue.body);
  assert.equal(out.includes('WATCH_AD_MARKER'), false, 'get_watch embedded ad must be stripped');
  console.log('PASS 5f: get_watch strips embedded player ads');
}

// 5g. browse: strips >1000-byte pagead unknown field & blackEml entry, keeps organic item, caches blackNo/whiteNo
{
  const browseBytes = buildBrowseFixture();
  const { doneValue, store } = await runResponseScript({
    url: 'https://youtubei.googleapis.com/youtubei/v1/browse',
    bodyBytes: browseBytes,
  });
  const out = asText(doneValue.body);
  assert.equal(out.includes('pagead'), false, 'pagead richItem must be removed');
  assert.equal(out.includes('inline_injection_entrypoint_layout.eml'), false, 'blackEml richItem must be removed');
  assert.equal(out.includes('NORMAL_VIDEO_KEEP_MARKER'), true, 'organic richItem must remain');
  const adCache = JSON.parse(store.YouTubeAdvertiseInfo);
  assert.equal(adCache.blackNo.includes(9999), true, 'ad field 9999 should be cached in blackNo');
  assert.equal(adCache.whiteNo.includes(8888), true, 'organic field 8888 should be cached in whiteNo');
  assert.equal(store.YouTubeConfig, undefined, 'YouTubeConfig must never be written');
  console.log('PASS 5g: browse strips pagead & blackEml ads, caches ad field numbers, never writes YouTubeConfig');
}

// 5g2. next: strips >1000-byte pagead unknown field & blackEml entry, keeps organic item, caches blackNo/whiteNo
{
  const nextBytes = buildNextFixture();
  const { doneValue, store } = await runResponseScript({
    url: 'https://youtubei.googleapis.com/youtubei/v1/next',
    bodyBytes: nextBytes,
  });
  const out = asText(doneValue.body);
  assert.equal(out.includes('pagead'), false, 'next pagead richItem must be removed');
  assert.equal(out.includes('inline_injection_entrypoint_layout.eml'), false, 'next blackEml richItem must be removed');
  assert.equal(out.includes('NORMAL_VIDEO_KEEP_MARKER'), true, 'next organic richItem must remain');
  const adCache = JSON.parse(store.YouTubeAdvertiseInfo);
  assert.equal(adCache.blackNo.includes(9999), true, 'next ad field 9999 should be cached in blackNo');
  assert.equal(adCache.whiteNo.includes(8888), true, 'next organic field 8888 should be cached in whiteNo');
  assert.equal(store.YouTubeConfig, undefined, 'next must never write YouTubeConfig');
  console.log('PASS 5g2: next strips pagead & blackEml ads, caches ad field numbers, never writes YouTubeConfig');
}

// 5g3. search: strips >1000-byte pagead unknown field & blackEml entry, keeps organic item, caches blackNo/whiteNo
{
  const searchBytes = buildSearchFixture();
  const { doneValue, store } = await runResponseScript({
    url: 'https://youtubei.googleapis.com/youtubei/v1/search',
    bodyBytes: searchBytes,
  });
  const out = asText(doneValue.body);
  assert.equal(out.includes('pagead'), false, 'search pagead richItem must be removed');
  assert.equal(out.includes('inline_injection_entrypoint_layout.eml'), false, 'search blackEml richItem must be removed');
  assert.equal(out.includes('NORMAL_VIDEO_KEEP_MARKER'), true, 'search organic richItem must remain');
  const adCache = JSON.parse(store.YouTubeAdvertiseInfo);
  assert.equal(adCache.blackNo.includes(9999), true, 'search ad field 9999 should be cached in blackNo');
  assert.equal(adCache.whiteNo.includes(8888), true, 'search organic field 8888 should be cached in whiteNo');
  assert.equal(store.YouTubeConfig, undefined, 'search must never write YouTubeConfig');
  console.log('PASS 5g3: search strips pagead & blackEml ads, caches ad field numbers, never writes YouTubeConfig');
}

// 5h. Loon adapter (Cr) runtime test with native object $argument
{
  const { playerBytes, captions } = buildPlayerFixture();
  const playerRes = await runLoonResponseScript({
    url: 'https://youtubei.googleapis.com/youtubei/v1/player?prettyPrint=false',
    bodyBytes: playerBytes,
    argObj: { captionLang: 'zh-Hant', blockUpload: true, blockImmersive: true, blockShorts: true, debug: false },
  });
  assert.ok(playerRes.doneValue?.body instanceof Uint8Array, 'Loon player must return Uint8Array body');
  const playerOut = asText(playerRes.doneValue.body);
  assert.equal(playerOut.includes('AD_PLACEMENT_MARKER'), false, 'Loon player must strip adPlacements');
  assert.equal(playerOut.includes('AD_SLOT_MARKER'), false, 'Loon player must strip adSlots');
  assert.equal(playerOut.includes('&tlang=zh-Hant'), true, 'Loon player must append &tlang=zh-Hant from object $argument');
  assert.ok(playerRes.doneValue.body.length > captions.length, 'Loon player must inject PiP/background fields');

  const guideBytes = buildGuideFixture();
  const guideRes = await runLoonResponseScript({
    url: 'https://youtubei.googleapis.com/youtubei/v1/guide',
    bodyBytes: guideBytes,
    argObj: { blockUpload: true, blockImmersive: true, blockShorts: true, captionLang: 'off', debug: false },
  });
  assert.ok(guideRes.doneValue?.body instanceof Uint8Array, 'Loon guide must return Uint8Array body');
  const guideOut = asText(guideRes.doneValue.body);
  for (const blocked of ['SPunlimited', 'FEuploads', 'FEmusic_immersive', 'FEshorts']) {
    assert.equal(guideOut.includes(blocked), false, `Loon guide must strip ${blocked} when blockShorts=true`);
  }
  assert.equal(guideOut.includes('FEwhat_to_watch'), true, 'Loon guide must keep FEwhat_to_watch');
  console.log('PASS 5h: Loon adapter (Cr) handles object $argument for player and guide');
}

// 5i. Quantumult X adapter (G) runtime test with ArrayBuffer bodyBytes and $prefs
{
  const { playerBytes, captions } = buildPlayerFixture();
  const playerRes = await runQuanXResponseScript({
    url: 'https://youtubei.googleapis.com/youtubei/v1/player?prettyPrint=false',
    bodyBytes: playerBytes,
  });
  assert.ok(playerRes.doneValue?.bodyBytes instanceof ArrayBuffer, 'QuanX player must return ArrayBuffer bodyBytes');
  assert.equal(playerRes.doneValue?.body, undefined, 'QuanX player must NOT return body field');
  const playerOutBytes = new Uint8Array(playerRes.doneValue.bodyBytes);
  const playerOut = asText(playerOutBytes);
  assert.equal(playerOut.includes('AD_PLACEMENT_MARKER'), false, 'QuanX player must strip adPlacements');
  assert.equal(playerOut.includes('AD_SLOT_MARKER'), false, 'QuanX player must strip adSlots');
  assert.equal(playerOut.includes('&tlang='), false, 'QuanX player defaults captionLang to off');
  assert.ok(playerOutBytes.length > captions.length, 'QuanX player must inject PiP/background fields');

  const browseBytes = buildBrowseFixture();
  const browseRes = await runQuanXResponseScript({
    url: 'https://youtubei.googleapis.com/youtubei/v1/browse',
    bodyBytes: browseBytes,
  });
  assert.ok(browseRes.doneValue?.bodyBytes instanceof ArrayBuffer, 'QuanX browse must return ArrayBuffer bodyBytes');
  const browseOut = asText(new Uint8Array(browseRes.doneValue.bodyBytes));
  assert.equal(browseOut.includes('pagead'), false, 'QuanX browse must strip pagead');
  assert.equal(browseOut.includes('inline_injection_entrypoint_layout.eml'), false, 'QuanX browse must strip blackEml');
  assert.equal(browseOut.includes('NORMAL_VIDEO_KEEP_MARKER'), true, 'QuanX browse must keep organic item');
  const adCache = JSON.parse(browseRes.store.YouTubeAdvertiseInfo);
  assert.equal(adCache.blackNo.includes(9999), true, 'QuanX $prefs must cache ad field 9999');
  assert.equal(adCache.whiteNo.includes(8888), true, 'QuanX $prefs must cache organic field 8888');
  assert.equal(browseRes.store.YouTubeConfig, undefined, 'QuanX $prefs must never store YouTubeConfig');
  console.log('PASS 5i: Quantumult X adapter (G) handles ArrayBuffer bodyBytes and $prefs');
}

// ---------------------------------------------------------------------------
// Check 6: Before-vs-after differential parity vs unmodified upstream 65075cd
// (Uses synthetic minimal protobuf fixtures, NOT real captured YouTube traffic.)
// ---------------------------------------------------------------------------
{
  const upstreamSha = '65075cdb388fc5e3094afd7e7314c67b243f3525';
  const upstreamScriptText = execFileSync(
    'git',
    ['-C', repoRoot, 'show', `${upstreamSha}:Script/Youtube/youtube.response.js`],
    { encoding: 'utf8', maxBuffer: 10 * 1024 * 1024 }
  );

  const { playerBytes } = buildPlayerFixture();
  const shortsBytes = concatBytes(
    fieldBytes(2, fieldBytes(1, concatBytes(fieldBytes(139608561, fieldBytes(16, fieldBool(1, true))), fieldString(99, 'SHORTS_AD_MARKER')))),
    fieldBytes(2, fieldBytes(1, concatBytes(fieldBytes(139608561, fieldBytes(8, new Uint8Array())), fieldString(99, 'SHORTS_KEEP_MARKER'))))
  );
  const guideBytes = buildGuideFixture();
  const watchBytes = fieldBytes(
    1,
    fieldBytes(2, concatBytes(fieldBytes(2, new Uint8Array(0)), fieldBytes(7, fieldBytes(1, Buffer.from('WATCH_AD_MARKER')))))
  );
  const browseBytes = buildBrowseFixture();
  const nextBytes = buildNextFixture();
  const searchBytes = buildSearchFixture();

  const cases = [
    ['surge player', 'surge', 'https://youtubei.googleapis.com/youtubei/v1/player?prettyPrint=false', playerBytes, { captionLang: 'zh-Hant' }],
    ['surge reel_watch_sequence', 'surge', 'https://youtubei.googleapis.com/youtubei/v1/reel/reel_watch_sequence', shortsBytes, {}],
    ['surge guide', 'surge', 'https://youtubei.googleapis.com/youtubei/v1/guide', guideBytes, {}],
    ['surge account/get_setting', 'surge', 'https://youtubei.googleapis.com/youtubei/v1/account/get_setting', new Uint8Array(), {}],
    ['surge get_watch', 'surge', 'https://youtubei.googleapis.com/youtubei/v1/get_watch?id=test', watchBytes, {}],
    ['surge browse', 'surge', 'https://youtubei.googleapis.com/youtubei/v1/browse', browseBytes, {}],
    ['surge next', 'surge', 'https://youtubei.googleapis.com/youtubei/v1/next', nextBytes, {}],
    ['surge search', 'surge', 'https://youtubei.googleapis.com/youtubei/v1/search', searchBytes, {}],
    ['loon player', 'loon', 'https://youtubei.googleapis.com/youtubei/v1/player?prettyPrint=false', playerBytes, { captionLang: 'zh-Hant', blockUpload: true, blockImmersive: true, blockShorts: true, debug: false }],
    ['loon guide', 'loon', 'https://youtubei.googleapis.com/youtubei/v1/guide', guideBytes, { captionLang: 'off', blockUpload: true, blockImmersive: true, blockShorts: true, debug: false }],
    ['quanx player', 'quanx', 'https://youtubei.googleapis.com/youtubei/v1/player?prettyPrint=false', playerBytes, {}],
    ['quanx browse', 'quanx', 'https://youtubei.googleapis.com/youtubei/v1/browse', browseBytes, {}],
  ];

  for (const [name, mode, url, bodyBytes, argObj] of cases) {
    const runner =
      mode === 'loon' ? runLoonResponseScript :
      mode === 'quanx' ? runQuanXResponseScript :
      runResponseScript;
    const upstreamRes = await runner({ code: upstreamScriptText, url, bodyBytes, argObj });
    const currentRes = await runner({ code: scriptText, url, bodyBytes, argObj });
    const upstreamOut = mode === 'quanx' ? new Uint8Array(upstreamRes.doneValue.bodyBytes) : upstreamRes.doneValue.body;
    const currentOut = mode === 'quanx' ? new Uint8Array(currentRes.doneValue.bodyBytes) : currentRes.doneValue.body;
    assert.equal(
      Buffer.compare(Buffer.from(upstreamOut), Buffer.from(currentOut)),
      0,
      `Check 6 output mismatch vs upstream on ${name}`
    );
    if (/(?:browse|next|search)$/.test(name)) {
      assert.equal(
        upstreamRes.store.YouTubeAdvertiseInfo,
        currentRes.store.YouTubeAdvertiseInfo,
        `Check 6 YouTubeAdvertiseInfo mismatch on ${name}`
      );
      assert.notEqual(upstreamRes.store.YouTubeConfig, undefined, `Check 6 expected upstream to write YouTubeConfig on ${name}`);
      assert.equal(currentRes.store.YouTubeConfig, undefined, `Check 6 current must NOT write YouTubeConfig on ${name}`);
    }
  }
  console.log('PASS 6: Byte-for-byte output parity verified against unmodified upstream 65075cd across 12 cases covering all 8/8 endpoints (only YouTubeConfig write removed)');
}

console.log('ALL VERIFICATION CHECKS PASSED');
