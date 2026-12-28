import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '..');
const modulePath = path.join(repoRoot, 'YouTube.Enhance.sgmodule');
const scriptPath = path.join(repoRoot, 'Script/Youtube/youtube.response.js');

const moduleText = fs.readFileSync(modulePath, 'utf8');
const scriptText = fs.readFileSync(scriptPath, 'utf8');

// ---------------------------------------------------------------------------
// Check 1: JS syntax & Apache 2.0 attribution notices
// ---------------------------------------------------------------------------
execFileSync(process.execPath, ['--check', scriptPath], { stdio: 'inherit' });
for (const [label, content] of [
  ['YouTube.Enhance.sgmodule', moduleText],
  ['Script/Youtube/youtube.response.js', scriptText],
]) {
  assert.match(content, /Maasea/, `${label} missing original author attribution (Maasea)`);
  assert.match(content, /Apache License 2\.0/, `${label} missing Apache License 2.0 notice`);
  assert.match(content, /Modified by libertydragonn/, `${label} missing Apache 2.0 4(b) modification notice`);
}
console.log('PASS 1: Syntax and Apache 2.0 notices verified');

// ---------------------------------------------------------------------------
// Check 2: Static security scan on executable code (strip leading /*! ... */)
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
console.log('PASS 2: Static security scan passed (zero forbidden patterns, only protobuf-ts doc URL)');

// ---------------------------------------------------------------------------
// Check 3: Immutable script-path SHA pinning & exact git blob integrity
// ---------------------------------------------------------------------------
const scriptPaths = [...moduleText.matchAll(/script-path=([^,\s]+)/g)].map((m) => m[1]);
assert.equal(scriptPaths.length, 1, `Expected 1 script-path, got ${scriptPaths.length}: ${scriptPaths}`);
const pinMatch = scriptPaths[0].match(
  /^https:\/\/raw\.githubusercontent\.com\/libertydragonn\/youtube-adblock-module\/([0-9a-f]{40})\/Script\/Youtube\/youtube\.response\.js$/
);
assert.ok(pinMatch, `script-path must be pinned to a 40-char commit SHA, got: ${scriptPaths[0]}`);
const pinnedSha = pinMatch[1];
const blobFromGit = execFileSync('git', ['-C', repoRoot, 'show', `${pinnedSha}:Script/Youtube/youtube.response.js`], {
  maxBuffer: 10 * 1024 * 1024,
});
const diskBytes = fs.readFileSync(scriptPath);
assert.equal(
  Buffer.compare(blobFromGit, diskBytes),
  0,
  `Script/Youtube/youtube.response.js on disk differs from pinned commit ${pinnedSha}`
);
console.log(`PASS 3: script-path pinned to immutable SHA ${pinnedSha} (byte-for-byte match)`);

// ---------------------------------------------------------------------------
// Check 4: Module regex rules ([Map Local] & [Script])
// ---------------------------------------------------------------------------
const mlMatch = moduleText.match(/\[Map Local\]\s*\n(\S+)/);
assert.ok(mlMatch, 'Missing [Map Local] rule');
const mlRegex = new RegExp(mlMatch[1]);

const scMatch = moduleText.match(/pattern=([^,\s]+)/);
assert.ok(scMatch, 'Missing [Script] pattern');
const scRegex = new RegExp(scMatch[1]);

assert.equal(mlRegex.test('https://rr3---sn-ajogu5-5v.googlevideo.com/initplayback?source=youtube&oad=5500'), true);
assert.equal(mlRegex.test('https://rr3---sn-ajogu5-5v.googlevideo.com/initplayback?source=youtube&ack=1'), true);
assert.equal(mlRegex.test('https://rr3---sn-ajogu5-5v.googlevideo.com/videoplayback?expire=123&oad=5500'), false);

for (const ep of ['browse', 'next', 'player', 'search', 'reel/reel_watch_sequence', 'guide', 'account/get_setting', 'get_watch']) {
  assert.equal(scRegex.test(`https://youtubei.googleapis.com/youtubei/v1/${ep}`), true, `Should match ${ep}`);
  assert.equal(scRegex.test(`https://youtubei.googleapis.com/youtubei/v1/${ep}?prettyPrint=false`), true, `Should match ${ep}?...`);
}
for (const ep of ['log_event', 'config', 'att/get', 'feedback', 'notification_registration/get_settings']) {
  assert.equal(scRegex.test(`https://youtubei.googleapis.com/youtubei/v1/${ep}`), false, `Must NOT match ${ep}`);
}
assert.equal(scRegex.test('https://rr3---sn-ajogu5-5v.googlevideo.com/videoplayback?expire=123'), false);
console.log('PASS 4: Module [Map Local] and [Script] regex rules verified');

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

async function runResponseScript({ url, bodyBytes, argObj = {}, store = {} }) {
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
    console: { log: () => {} },
    Uint8Array, ArrayBuffer, DataView, Int32Array, Uint16Array, Map, Set, Proxy, JSON, Math, Date,
    Object, Array, String, Number, Boolean, Error, Symbol, Promise, BigInt, encodeURIComponent, decodeURIComponent,
    $request: { url, headers: { 'User-Agent': 'com.google.ios.youtube/21.51.1' } },
    $response: { body: bodyBytes },
    $argument: JSON.stringify({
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
    fetch: () => { httpCalls += 1; throw new Error('SECURITY FAILURE: global fetch invoked!'); },
    $done: (v) => { doneValue = v; resolveDone(v); },
  };
  sandbox.globalThis = sandbox;

  vm.runInContext(scriptText, vm.createContext(sandbox));
  await Promise.race([donePromise, new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 2000))]);
  assert.equal(httpCalls, 0, 'Outbound HTTP call detected');
  return { doneValue, store: mem };
}

function asText(bytes) {
  return Buffer.from(bytes ?? new Uint8Array()).toString('utf8');
}

// ---------------------------------------------------------------------------
// Check 5: Real protobuf runtime tests
// ---------------------------------------------------------------------------

// 5a. player: removes adPlacements/adSlots, adds PiP/bg abilities, appends &tlang=zh-Hant
{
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

// 5d. guide: removes SPunlimited, FEuploads, FEmusic_immersive; keeps FEwhat_to_watch and FEshorts
{
  const browseIds = ['FEwhat_to_watch', 'FEuploads', 'FEmusic_immersive', 'FEshorts', 'SPunlimited'];
  const rendererItems = browseIds.map((id) =>
    fieldBytes(1, fieldBytes(318370163, fieldString(1, id)))
  );
  const guideSection = fieldBytes(117866661, concatBytes(...rendererItems));
  const guideBytes = fieldBytes(6, guideSection);
  const { doneValue } = await runResponseScript({
    url: 'https://youtubei.googleapis.com/youtubei/v1/guide',
    bodyBytes: guideBytes,
    argObj: { blockUpload: true, blockImmersive: true, blockShorts: false },
  });
  const out = asText(doneValue.body);
  for (const blocked of ['SPunlimited', 'FEuploads', 'FEmusic_immersive']) {
    assert.equal(out.includes(blocked), false, `${blocked} must be removed from guide`);
  }
  for (const kept of ['FEwhat_to_watch', 'FEshorts']) {
    assert.equal(out.includes(kept), true, `${kept} must remain in guide`);
  }
  console.log('PASS 5d: guide filters nav tabs according to module arguments');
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
  const sectionList = fieldBytes(49399797, fieldBytes(1, itemSection));
  const browseBytes = fieldBytes(9, sectionList);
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

console.log('ALL VERIFICATION CHECKS PASSED');
