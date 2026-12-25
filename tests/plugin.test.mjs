import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { createCycleApiValueReader, matchesPoolFamily, poolCycleWindow, summarizeApiValue } from '../scripts/api-value.mjs';
import { contextReadouts, contextTokenCount } from '../scripts/context-display.mjs';
import { createCompactionTracker, createContextEngine, modelSlug, parseContext, resolveHookAppDataDir } from '../scripts/context-engine.mjs';
import { discoverT3CodeConfigDirs, installPlugin, parseInstallArgs, registerPluginInConfig } from '../scripts/install.mjs';
import { createLoopBoundary } from '../scripts/loop-boundary.mjs';
import { createLruCache } from '../scripts/lru-cache.mjs';
import { createPoseScheduler, leasedWork, toolWorkPhase, workRotation } from '../scripts/pose-scheduler.mjs';
import { bubbleRemaining, createQuoteThrottle, hasBubbleRoom, minDisplayMs } from '../scripts/quote-throttle.mjs';
import { evaluateRoutine, pickRoutineAmbient, resolveSleepEdgeClip } from '../scripts/routine.mjs';
import {
  claimRoutineGreeting, countRunningHookSessions, detectHostElementPalette, readActiveConversation,
  readHookState, readJson, readUnifiedConfig, reportVisibleConversation, resolveRuntimeDirectory,
  setUnifiedConfig, sidebarPalettes, sidebarSizes, withFileLock, writeJson
} from '../scripts/runtime-paths.mjs';
import { mergeSteps } from '../scripts/transcripts.mjs';
import { createHeadRub, createStagePhysics } from '../sidecars/gemini_chan/fx.mjs';
import { actionLabel, contextTooltip, languages, normalizeLanguage, quotaName, t as translate } from '../sidecars/gemini_chan/i18n.mjs';
import { createClipPlayback, createHookOneShots, createIdleCycle, createSleepEdges } from '../sidecars/gemini_chan/idle.mjs';
import { createConversationBubbles, createDailyGreeting, createEventBubbles, createPetPokes, createSleepTaps } from '../sidecars/gemini_chan/interactions.mjs';
import { boundQuotaTier, emptyQuota, freshQuota, lowQuotaThreshold, parseQuota, quotaPool, quotaSignals } from '../sidecars/gemini_chan/quota.mjs';
import { fetchAgyQuota, resolveAgyExecutable } from '../sidecars/gemini_chan/quota-client.mjs';
import { formatCountdown, formatPercent, normalizeWeeklyQuotaDays, normalizeWeeklyQuotaSegmentMode, normalizeWeeklyQuotaSegments, quotaMeterCopy, weeklyQuotaMeter } from '../sidecars/gemini_chan/quota-format.mjs';
import { createQuotePicker, mergeLocalizedQuotes } from '../sidecars/gemini_chan/quotes.mjs';
import { completionCue, soundForAction } from '../sidecars/gemini_chan/sfx.mjs';
import { compareVersions, createUpdateChecker, updateCacheMs } from '../sidecars/gemini_chan/update-checker.mjs';
import { resolveVideo, withVideo } from '../sidecars/gemini_chan/video-assets.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const read = file => JSON.parse(readFileSync(join(root, file), 'utf8'));

function tempDir(t, prefix = 'emilia-test-') {
  const dir = mkdtempSync(join(tmpdir(), prefix));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
}

test('plugin manifests, assets, and sidebar-only layout match schema with desktop pet completely removed', () => {
  const plugin = read('plugin.json');
  assert.equal(plugin.$schema, 'https://antigravity.google/schemas/v1/plugin.json');
  assert.equal(plugin.name, 'gemini-chan');
  assert.equal(plugin.displayName, 'Emilia');
  assert.equal(plugin.version, '2.1.0');
  assert.equal(read('package.json').version, plugin.version);
  assert.doesNotMatch(plugin.description, /desktop pet|dual rings/i);

  const sidecar = read('sidecars/gemini_chan/sidecar.json');
  assert.equal(sidecar.display_name, 'Emilia');
  assert.equal(sidecar.has_web_ui, true);
  assert.equal(sidecar.ui_config.views[0].entrypoint, 'SIDECAR_UI_ENTRYPOINT_AUX_PANE');
  assert.doesNotMatch(sidecar.description, /desktop pet|dual rings/i);

  // Desktop pet directory and scripts must not exist.
  assert.equal(existsSync(join(root, 'desktop')), false);
  assert.equal(existsSync(join(root, 'scripts/desktop-pet.mjs')), false);
  assert.equal(existsSync(join(root, 'scripts/setup-desktop.mjs')), false);
  assert.equal(existsSync(join(root, 'scripts/start-desktop.mjs')), false);

  const actions = read('sidecars/gemini_chan/actions.json');
  assert.equal(actions.length, 33);
  for (const action of actions) {
    assert.ok(resolveVideo(join(root, 'assets/videos'), action.id + '.webm'), `missing video for ${action.id}`);
    for (const frame of action.frames) {
      assert.equal(existsSync(join(root, 'assets/states', frame)), true, `missing frame ${frame}`);
    }
  }

  const html = readFileSync(join(root, 'sidecars/gemini_chan/index.html'), 'utf8');
  assert.match(html, /id="api-value-card"/);
  assert.match(html, /id="pref-showSidecarApiCard"/);
  assert.match(html, /id="pref-sidebarPalette"/);
  assert.match(html, /id="pref-weeklyQuotaSegmentMode"/);
  assert.match(html, /id="stage-fx"/);
  assert.doesNotMatch(html, /desktop-pet|pref-showPet|pref-edgeInset|pref-autoStartDesktop|toy-feather|context-link/);

  // Every static $('...') ID in app.js must exist in index.html.
  const appJs = readFileSync(join(root, 'sidecars/gemini_chan/app.js'), 'utf8');
  const htmlIds = new Set([...html.matchAll(/\bid="([^"]+)"/g)].map(m => m[1]));
  for (const match of appJs.matchAll(/\$\('([^']+)'\)/g)) {
    assert.ok(htmlIds.has(match[1]), `app.js references missing HTML id #${match[1]}`);
  }
  for (const key of ['ambientSnow', 'showSidecarContextCard', 'showSidecarApiCard', 'showSidecarQuotaCard',
    'showAllModelQuotas', 'checkUpdates', 'showBubble', 'quietBubbles', 'sfxEnabled', 'ignoreReducedMotion',
    'sidebarPalette', 'sidebarSize', 'language']) {
    assert.ok(htmlIds.has('pref-' + key), `index.html missing #pref-${key}`);
  }
});

test('browser app bundle compiles cleanly without duplicate declarations', () => {
  const base = new URL('../sidecars/gemini_chan/main.mjs', import.meta.url);
  const strip = src => src
    .replace(/^\s*import\s+[\s\S]*?from\s+['"][^'"]+['"];?\s*$/gm, '')
    .replace(/^export\s+(?=(?:async\s+)?(?:function|const|let|var|class)\b)/gm, '');
  const parts = [
    'i18n.mjs', 'quotes.mjs', 'sfx.mjs', 'fx.mjs', 'quota.mjs', 'quota-format.mjs',
    '../../scripts/context-display.mjs', '../../scripts/quote-throttle.mjs',
    '../../scripts/lru-cache.mjs', '../../scripts/loop-boundary.mjs', 'app.js'
  ].map(file => strip(readFileSync(new URL('./' + file, base), 'utf8')));
  const body = '(() => {\n"use strict";\n' + parts.join('\n') + '\n})();\n';
  assert.doesNotThrow(() => new Function(body));
});

test('unified config enables API value by default, migrates legacy desktop keys out, and rejects desktop settings', t => {
  const dir = tempDir(t);
  const configPath = join(dir, 'unified-config.json');
  writeJson(configPath, {
    showPet: true,
    showQuotaRing: true,
    showContextRing: true,
    edgeInset: 16,
    scale: 1.2,
    side: 'right',
    sfxEnabled: true,
    ambientSnow: false,
    sidebarSize: 'large',
    language: 'ja',
    autoMode: true,
    pinned: null,
    revision: 4
  });

  const migrated = readUnifiedConfig(configPath);
  assert.equal(migrated.showSidecarApiCard, true);
  assert.equal(migrated.sidebarPalette, 'auto');
  assert.equal(migrated.apiProvider, 'auto');
  assert.equal(migrated.apiPeriod, 'weekly');
  assert.equal(migrated.sfxEnabled, true);
  assert.equal(migrated.ambientSnow, false);
  assert.equal(migrated.sidebarSize, 'large');
  assert.equal(migrated.language, 'ja');
  assert.equal('showPet' in migrated, false);
  assert.equal('showQuotaRing' in migrated, false);
  assert.equal('edgeInset' in migrated, false);

  const onDisk = readJson(configPath);
  assert.equal('showPet' in onDisk, false);
  assert.equal(onDisk.showSidecarApiCard, true);

  // Desktop settings are rejected.
  assert.equal(setUnifiedConfig({ showPet: true }, configPath), false);
  assert.equal(setUnifiedConfig({ edgeInset: 8 }, configPath), false);
  assert.equal(setUnifiedConfig({ scale: 1.2 }, configPath), false);

  // Valid sidebar, API, theme, and weekly quota settings persist.
  assert.equal(setUnifiedConfig({
    sidebarPalette: 'neon',
    apiProvider: 'gemini',
    apiPeriod: '5h',
    showAllModelQuotas: true,
    weeklyQuotaSegmentMode: 'custom',
    weeklyQuotaSegments: 5
  }, configPath), true);
  const updated = readUnifiedConfig(configPath);
  assert.equal(updated.sidebarPalette, 'neon');
  assert.equal(updated.apiProvider, 'gemini');
  assert.equal(updated.apiPeriod, '5h');
  assert.equal(updated.showAllModelQuotas, true);
  assert.equal(updated.weeklyQuotaSegmentMode, 'custom');
  assert.equal(updated.weeklyQuotaSegments, 5);
  assert.deepEqual(sidebarSizes, ['compact', 'normal', 'large']);
  assert.ok(sidebarPalettes.includes('carbon') && sidebarPalettes.includes('neon') && sidebarPalettes.includes('helium'));
});

test('detectHostElementPalette detects Antigravity Carbon, Neon, and Helium presets for light and dark themes', t => {
  const dir = tempDir(t);
  const cfg = join(dir, 'config.json');

  writeJson(cfg, { userSettings: { themeMode: 'THEME_MODE_DARK', pluginThemeDark: { preset: 'gemini-chan-neon-dark' } } });
  assert.equal(detectHostElementPalette(cfg), 'neon');

  writeJson(cfg, { userSettings: { themeMode: 'THEME_MODE_LIGHT', customThemeSeedsLight: { preset: 'Carbon 06 C' } } });
  assert.equal(detectHostElementPalette(cfg), 'carbon');

  writeJson(cfg, { userSettings: { themeMode: 'THEME_MODE_DARK', pluginThemeDark: { preset: 'helium-frost' } } });
  assert.equal(detectHostElementPalette(cfg), 'helium');

  writeJson(cfg, { userSettings: { themeMode: 'THEME_MODE_DARK', pluginThemeDark: { preset: 'default-dark' } } });
  assert.equal(detectHostElementPalette(cfg), null);
});

test('summarizeApiValue and createCycleApiValueReader estimate USD value, cache savings, provider filters, and unpriced models', t => {
  const steps = [
    { type: 'PLANNER_RESPONSE', model: 'gemini-4-neon-xhigh', input_tokens: 100_000, cache_read_tokens: 900_000, output_tokens: 20_000 },
    { type: 'PLANNER_RESPONSE', model: 'gemini-4-hydrogen-tiered-high', input_tokens: 50_000, cache_read_tokens: 0, output_tokens: 10_000 },
    { type: 'PLANNER_RESPONSE', model: 'claude-opus-5-5-high', input_tokens: 10_000, cache_read_tokens: 100_000, cache_creation_input_tokens: 20_000, output_tokens: 5_000 },
    { type: 'PLANNER_RESPONSE', model: 'gemini-helium-high', input_tokens: 20_000, cache_read_tokens: 10_000, output_tokens: 1_000 }
  ];

  const all = summarizeApiValue(steps, modelSlug);
  assert.ok(all.costUsd > 0);
  assert.ok(all.savingsUsd > 0);
  assert.equal(all.unpricedCalls, 1);
  assert.equal(all.readTokens, 1_010_000);
  assert.equal(all.writeTokens, 20_000);

  const claudeOnly = summarizeApiValue(steps, modelSlug, 'claude');
  assert.equal(claudeOnly.unpricedCalls, 0);
  assert.equal(claudeOnly.writeTokens, 20_000);
  // claude-opus-5-5: input $4, read $0.2, write $5, output $20 per 1M
  const expectedClaude = (10_000 * 4 + 100_000 * 0.2 + 20_000 * 5 + 5_000 * 20) / 1_000_000;
  assert.ok(Math.abs(claudeOnly.costUsd - expectedClaude) < 1e-9);

  assert.equal(matchesPoolFamily('gemini-4-neon', 'gemini'), true);
  assert.equal(matchesPoolFamily('claude-opus-5-5', 'claude'), true);
  assert.equal(matchesPoolFamily('gpt-5', 'claude'), true);

  const now = Date.parse('2026-12-25T12:00:00Z');
  const resetTime = '2026-12-25T15:00:00Z';
  const win = poolCycleWindow('gemini:5h', { name: 'Gemini · 5h', resetTime }, now);
  assert.equal(win.family, 'gemini');
  assert.equal(win.endMs - win.startMs, 5 * 3_600_000);

  const dir = tempDir(t);
  const brain = join(dir, 'brain');
  const logs = join(brain, 'conv-1', '.system_generated', 'logs');
  mkdirSync(logs, { recursive: true });
  writeFileSync(join(logs, 'transcript.jsonl'), [
    JSON.stringify({ type: 'PLANNER_RESPONSE', step_index: 1, created_at: '2026-12-25T11:30:00Z', model: 'gemini-4-neon-high', input_tokens: 100_000, cache_read_tokens: 500_000, output_tokens: 10_000 }),
    JSON.stringify({ type: 'PLANNER_RESPONSE', step_index: 2, created_at: '2026-12-24T08:00:00Z', model: 'gemini-4-neon-high', input_tokens: 500_000, output_tokens: 50_000 })
  ].join('\n') + '\n');

  const reader = createCycleApiValueReader({ findBrains: () => [brain], normalizeModel: modelSlug, scanMs: 0 });
  const cycle = reader.read('gemini:5h', { name: 'Gemini · 5h', resetTime }, now, 'conv-1', 'etag-1');
  assert.equal(cycle.conversations, 1);
  assert.equal(cycle.uncachedTokens, 100_000);
  assert.equal(cycle.readTokens, 500_000);
  assert.ok(cycle.costUsd > 0 && cycle.savingsUsd > 0);
});

test('context engine strips thinking levels in model labels and includes apiValue + apiByProvider', t => {
  const text = [
    JSON.stringify({ type: 'USER_INPUT', content: 'hello world' }),
    JSON.stringify({ type: 'PLANNER_RESPONSE', model: 'gemini-4-neon-xhigh', input_tokens: 5000, cache_read_tokens: 15000, output_tokens: 800, content: 'hi there' })
  ].join('\n');
  const ctx = parseContext(text);
  assert.equal(ctx.modelLabel, 'Gemini 4 Neon');
  assert.equal(ctx.available, true);
  assert.ok(ctx.apiValue.costUsd > 0);
  assert.ok(ctx.apiByProvider.gemini.costUsd > 0);
  assert.equal(ctx.apiByProvider.claude.totalTokens, 0);

  const readouts = contextReadouts(ctx);
  assert.match(readouts.percent, /%$/);
  assert.equal(contextTokenCount(1_250_000), '1.3M');

  const dir = tempDir(t);
  const appData = join(dir, 'antigravity');
  const transcriptPath = join(appData, 'brain', 'abc-123', '.system_generated', 'logs', 'transcript.jsonl');
  mkdirSync(join(appData, 'brain'), { recursive: true });
  assert.equal(resolveHookAppDataDir({ transcriptPath }, {}), appData);

  const merged = mergeSteps(
    [{ step_index: 1, type: 'USER_INPUT', content: 'a' }],
    [{ step_index: 1, type: 'USER_INPUT', content: 'a' }, { step_index: 2, type: 'PLANNER_RESPONSE', content: 'b' }],
    false
  );
  assert.equal(merged.length, 2);

  const tracker = createCompactionTracker();
  assert.equal(tracker({ conversationId: 'c1', available: true, compactionCount: 0, compactionSavedTokens: 0 }), undefined);
  assert.deepEqual(tracker({ conversationId: 'c1', available: true, compactionCount: 1, compactionSavedTokens: 42000 }),
    { id: 'c1', count: 1, savedTokens: 42000 });

  const engine = createContextEngine({ directory: join(appData, 'brain') });
  const target = engine.select(undefined, appData);
  assert.equal(target.appDataDir, appData);
});

test('quota parsing, 20% threshold, weekly quota segments, and client AGY_CLI_DISABLE_AUTO_UPDATE work', async () => {
  assert.equal(lowQuotaThreshold, 0.2);
  const parsed = parseQuota({
    status: 'SUCCESS',
    command: {
      name: 'usage',
      data: {
        groups: [
          {
            name: 'Gemini Models',
            buckets: [
              { id: 'gemini-weekly', remaining_fraction: 0.6, reset_time: '2026-12-28T15:00:00Z' },
              { id: 'gemini-5h', remaining_fraction: 0.18, reset_time: '2026-12-25T20:00:00Z' }
            ]
          },
          {
            name: 'Claude and GPT models',
            buckets: [
              { id: '3p-weekly', remaining_fraction: 1.0 },
              { id: '3p-5h', remaining_fraction: 1.0 }
            ]
          }
        ]
      }
    }
  });
  assert.equal(parsed.available, true);
  assert.equal(quotaPool(parsed, 'gemini:5h').fraction, 0.18);
  assert.equal(boundQuotaTier(parsed, 'gemini:5h').low, true);
  assert.equal(boundQuotaTier(parsed, 'gemini:5h').tier, 'low');
  assert.equal(quotaSignals(emptyQuota, parsed).low, true);
  assert.equal(freshQuota(parsed, Date.now()).available, true);

  const now = Date.parse('2026-12-25T10:00:00Z'); // Friday
  const meter = weeklyQuotaMeter(
    { id: 'gemini:weekly', fraction: 0.6, resetTime: '2026-12-28T15:00:00Z' },
    { weeklyQuotaSegmentMode: 'schedule', weeklyQuotaDays: [1, 2, 3, 4, 5, 6, 0] },
    now
  );
  assert.equal(meter.segments, 7);
  assert.ok(meter.expected > 0 && meter.expected < 1);
  assert.equal(typeof meter.pace, 'number');
  const copy = quotaMeterCopy(meter, 'en');
  assert.match(copy.guide, /Today’s floor/);
  assert.match(formatCountdown('2026-12-25T13:30:00Z', now, 'ko'), /후 초기화/);
  assert.equal(formatPercent(0.654), '65%');
  assert.deepEqual(normalizeWeeklyQuotaDays([5, 1]), [1, 5]);
  assert.equal(normalizeWeeklyQuotaSegments(99), 20);
  assert.equal(normalizeWeeklyQuotaSegmentMode({ weeklyQuotaSegmentsEnabled: false }), 'off');

  let seenEnv;
  const result = await fetchAgyQuota({
    executable: '/usr/local/bin/agy',
    platform: 'linux',
    runFile: async (_cmd, _args, opts) => {
      seenEnv = opts.env;
      return { stdout: JSON.stringify({ status: 'SUCCESS', command: { name: 'usage', data: { groups: [{ buckets: [{ id: 'gemini-5h', remaining_fraction: 0.9 }] }] } } }) };
    }
  });
  assert.equal(seenEnv.AGY_CLI_DISABLE_AUTO_UPDATE, 'true');
  assert.equal(result.available, true);
  assert.equal(resolveAgyExecutable({ env: { GEMINI_CHAN_AGY_BIN: '/nonexistent/agy', PATH: '' }, home: '/nonexistent', platform: 'linux' }), undefined);
});

test('LRU cache, loop boundary, routine, pose scheduler, and Emilia FX work properly', t => {
  const evicted = [];
  const cache = createLruCache(2, (val, key) => evicted.push([key, val]));
  cache.set('a', 1);
  cache.set('b', 2);
  assert.equal(cache.get('a'), 1); // 'a' is now MRU
  cache.set('c', 3); // evicts 'b'
  assert.deepEqual(evicted, [['b', 2]]);
  cache.clear();
  assert.equal(cache.size, 0);

  const switched = [];
  const boundary = createLoopBoundary(target => switched.push(target));
  const fakeVideo = { loop: true, paused: false, ended: false, currentTime: 1.0, duration: 2.0, playbackRate: 1, played: { length: 1, end: () => 1.0 } };
  assert.equal(boundary.defer({ element: fakeVideo, action: { id: 'thinking', video: '/v/thinking.webm' } }, { action: { id: 'coding' } }, { moving: true }), true);
  assert.equal(fakeVideo.loop, false);
  assert.equal(boundary.finish(fakeVideo), true);
  assert.equal(switched[0].action.id, 'coding');
  boundary.clear();

  const morning = evaluateRoutine(new Date('2026-12-25T08:30:00'));
  assert.equal(morning.slot, 'morning');
  assert.equal(morning.greetingScene, 'morning');
  const ambient = pickRoutineAmbient([{ id: 'stretch' }, { id: 'coffee' }, { id: 'edge_peek' }], { routine: morning, quotaTier: 'normal' }, () => 0.1);
  assert.notEqual(ambient.id, 'edge_peek');
  assert.equal(resolveSleepEdgeClip('sleeping', 'idle', { routine: morning, hasActiveWork: false, availableActionIds: new Set(['stretch']) }), 'stretch');

  const dir = tempDir(t);
  const greetPath = join(dir, 'routine-greetings.json');
  assert.equal(claimRoutineGreeting('sidecar', '2026-12-25', 'morning', greetPath), true);
  assert.equal(claimRoutineGreeting('sidecar', '2026-12-25', 'morning', greetPath), false);
  assert.equal(claimRoutineGreeting('desktop', '2026-12-25', 'morning', greetPath), false);

  const actions = read('sidecars/gemini_chan/actions.json').map(a => withVideo(join(root, 'assets/videos'), a));
  const rot = workRotation(actions);
  assert.ok(rot.pool('coding').includes('coding') && rot.pool('coding').includes('holo_desk'));
  assert.equal(toolWorkPhase('run_command'), 'wrench');
  assert.equal(toolWorkPhase('edit_file'), 'coding');
  assert.equal(leasedWork({ state: 'coding', event: 'PreToolUse', turnId: 't1', updatedAt: 1000 }, 2000), 'coding');

  const schedule = createPoseScheduler();
  assert.equal(schedule('coding', 1000, { work: 'coding', rotation: rot }), 'coding');

  const headRub = createHeadRub();
  const rect = { left: 0, top: 0, width: 200, height: 300 };
  let rubbed = false;
  for (const [x, at] of [[40, 100], [110, 200], [160, 300], [90, 400], [45, 500]]) {
    if (headRub.move(x, 60, rect, at)) rubbed = true;
  }
  assert.equal(rubbed, true);

  const physics = createStagePhysics();
  physics.kick(-2.2);
  physics.aim(0.8);
  const frame = physics.step(0.016);
  assert.equal(frame.active, true);
  assert.match(frame.transform, /translate3d/);
  assert.equal(soundForAction('ice_bloom'), 'ice');
  assert.equal(soundForAction('puck'), 'puck');
  assert.equal(completionCue('done', 'ev-1'), 'ev-1');
});

test('i18n and Emilia quotes cover all 5 languages (en, zh, zh-TW, ja, ko) including greetings and API-value copy', () => {
  assert.deepEqual(Object.keys(languages), ['en', 'zh', 'zh-TW', 'ja', 'ko']);
  assert.equal(normalizeLanguage('zh-CN'), 'zh');
  assert.equal(normalizeLanguage('ko-KR'), 'ko');

  for (const lang of ['zh', 'zh-TW', 'ja', 'ko']) {
    for (const key of ['API-equivalent value', 'This conversation', 'Current cycle', 'Color Theme', 'Auto · Follow Theme', 'Show API Value Card', 'Sidebar Size', 'Ambient Snowfall', 'Weekly quota segments']) {
      assert.notEqual(translate(lang, key), key, `missing ${lang} translation for ${key}`);
    }
    assert.ok(quotaName(lang, 'Gemini · Weekly').length > 0);
    assert.ok(actionLabel(lang, { id: 'ice_bloom', label: 'Ice Flower' }).length > 0);
  }
  assert.equal(contextTooltip('en', null), 'Context: unavailable');

  const actions = read('sidecars/gemini_chan/actions.json');
  const ids = actions.map(a => a.id);
  const books = mergeLocalizedQuotes(ids, read('sidecars/gemini_chan/quotes.json'), {
    zh: read('sidecars/gemini_chan/quotes-zh.json'),
    'zh-TW': read('sidecars/gemini_chan/quotes-zh-TW.json'),
    ja: read('sidecars/gemini_chan/quotes-ja.json'),
    ko: read('sidecars/gemini_chan/quotes-ko.json')
  });
  for (const lang of ['en', 'zh', 'zh-TW', 'ja', 'ko']) {
    const picker = createQuotePicker(books[lang]);
    assert.ok(picker('puck'), `${lang} missing puck quote`);
    assert.ok(picker('ice_bloom'), `${lang} missing ice_bloom quote`);
    assert.ok(picker('greeting_morning'), `${lang} missing morning greeting`);
    assert.ok(picker('greeting_late_night'), `${lang} missing late_night greeting`);
  }

  assert.equal(hasBubbleRoom({ id: 'idle', video: '/v/idle.webm' }), true);
  assert.equal(hasBubbleRoom({ id: 'puck', video: '/v/puck.webm' }), false);
  assert.equal(bubbleRemaining(10_000, 9_000), minDisplayMs);
  const shown = [];
  const throttle = createQuoteThrottle(q => shown.push(q), { now: () => 0, schedule: () => 1, cancel: () => {} });
  throttle.offer({ action: 'idle', interactive: true });
  assert.equal(shown.length, 1);

  const taps = createSleepTaps();
  assert.equal(taps.tap(1000), false);
  assert.equal(taps.tap(1200), true);
  const pokes = createPetPokes();
  assert.equal(pokes.react(null, 1000, 'en').id, 'petting');
  assert.equal(pokes.react('coding', 2000, 'ko').id, 'sweat');

  const greet = createDailyGreeting();
  const events = createEventBubbles(() => 0.5, greet);
  assert.equal(events({
    state: 'idle', activityAt: 0, autoMode: true, idleEligible: true,
    routine: { greetingScene: 'morning', greetingDateKey: '2026-12-25' }
  }, 1000).id, 'greeting_morning');

  const convBubbles = createConversationBubbles();
  assert.equal(typeof convBubbles('c1').nextEvent, 'function');
  const clips = createClipPlayback();
  assert.equal(clips.resolve({ id: 'wave', key: 'k1' }, 100).id, 'wave');
  const hooks = createHookOneShots();
  assert.equal(hooks.resolve({ state: 'wave', until: 5000, eventId: 'e1' }, 1000).state, 'wave');
  const idle = createIdleCycle(actions);
  assert.equal(idle(1000, 1000, true), 'idle');
  const edges = createSleepEdges();
  assert.equal(edges('sleeping', { routine: { slot: 'morning' }, hasActiveWork: false, availableActionIds: new Set(['stretch']) }), null);
  assert.equal(edges('idle', { routine: { slot: 'morning' }, hasActiveWork: false, availableActionIds: new Set(['stretch']) }), 'stretch');
});

test('sidecar server exposes API value, themes, quota meters, Emilia quick actions, and zero desktop routes', t => {
  const dir = tempDir(t);
  const dataDir = join(dir, 'runtime');
  const appData = join(dir, 'appData');
  const convId = '11111111-1111-1111-1111-111111111111';
  const logsDir = join(appData, 'brain', convId, '.system_generated', 'logs');
  mkdirSync(logsDir, { recursive: true });
  writeJson(join(dataDir, 'settings.json'), { petCount: 9 });
  writeFileSync(join(logsDir, 'transcript.jsonl'), [
    JSON.stringify({ type: 'USER_INPUT', step_index: 0, created_at: new Date().toISOString(), content: 'Explain this' }),
    JSON.stringify({ type: 'PLANNER_RESPONSE', step_index: 1, created_at: new Date().toISOString(), model: 'gemini-4-neon-high', input_tokens: 100_000, cache_read_tokens: 200_000, output_tokens: 10_000, content: 'Sure!' })
  ].join('\n') + '\n');

  const fakeSdkPath = join(dir, 'sidecar_sdk.mjs');
  writeFileSync(fakeSdkPath, `
    export class Response {
      constructor(body, init = {}) { this.body = body; this.status = init.status ?? 200; this.contentType = init.contentType; }
    }
    export class SidecarApp {
      constructor() { this.routes = new Map(); this.config = {}; }
      page(path, handler) { this.routes.set('GET ' + path, handler); }
      api(path, handler, method = 'POST') { this.routes.set(method + ' ' + path, handler); }
      async run() { globalThis.__EMILIA_TEST_APP__ = this; }
    }
  `);
  const loaderPath = join(dir, 'loader.mjs');
  writeFileSync(loaderPath, `
    import { registerHooks } from 'node:module';
    import { pathToFileURL } from 'node:url';
    const target = pathToFileURL(${JSON.stringify(fakeSdkPath)}).href;
    registerHooks({
      resolve(specifier, context, nextResolve) {
        if (specifier === 'sidecar_sdk') return { url: target, shortCircuit: true };
        return nextResolve(specifier, context);
      }
    });
  `);

  const script = `
    import assert from 'node:assert/strict';
    await import(${JSON.stringify(new URL('../sidecars/gemini_chan/main.mjs', import.meta.url).href)});
    const app = globalThis.__EMILIA_TEST_APP__;
    const routeKeys = [...app.routes.keys()];
    assert.equal(routeKeys.some(k => k.includes('desktop-pet')), false, 'desktop routes should not exist');
    assert.equal(routeKeys.some(k => k.includes('/api/context/visibility')), false);
    assert.equal(routeKeys.some(k => k.includes('/api/quota/selection')), false);

    const state = app.routes.get('GET /api/state')({ conversationId: ${JSON.stringify(convId)} });
    assert.equal('desktopPet' in state, false);
    assert.equal(state.showApiValue, true);
    assert.equal(state.display.showSidecarApiCard, true);
    assert.equal(state.display.sidebarPalette, 'auto');
    assert.equal(state.activeProvider, 'gemini');
    assert.ok(state.apiValue.costUsd > 0);
    assert.ok(state.apiValue.savingsUsd > 0);
    assert.equal(state.quota.groups[0].rows[0].meter.segments, 7);

    // Quick-interact oneShot preserves autoMode
    const ice = app.routes.get('POST /api/action')({ action: 'ice_bloom', oneShot: true, conversationId: ${JSON.stringify(convId)} });
    assert.equal(ice.state, 'ice_bloom');
    assert.equal(ice.settings.autoMode, true);
    assert.equal(ice.sfxCue, 'ice');

    // 10th pet triggers blush milestone
    const lastPet = app.routes.get('POST /api/action')({ action: 'pet', conversationId: ${JSON.stringify(convId)} });
    assert.equal(lastPet.petCount, 10);
    assert.equal(lastPet.state, 'blush');

    // Presentation accepts sidebarPalette, apiPeriod, showSidecarApiCard, rejects showPet
    const ok = app.routes.get('POST /api/presentation')({ key: 'sidebarPalette', value: 'aurora', conversationId: ${JSON.stringify(convId)} });
    assert.equal(ok.display.sidebarPalette, 'aurora');
    const bad = app.routes.get('POST /api/presentation')({ key: 'showPet', value: true });
    assert.equal(bad.status, 400);

    // Bundled app.js parses cleanly
    const js = app.routes.get('GET /app.js')();
    assert.equal(js.status, 200);
    new Function(js.body);
    process.exit(0);
  `;

  const res = spawnSync(process.execPath, ['--import', loaderPath, '--input-type=module', '-e', script], {
    env: {
      ...process.env,
      GEMINI_CHAN_DATA_DIR: dataDir,
      ANTIGRAVITY_EXECUTABLE_DATA_DIR: join(appData, 'sidecar_data', 'gemini-chan'),
      GEMINI_CHAN_AGY_BIN: '/nonexistent/agy'
    },
    encoding: 'utf8'
  });
  assert.equal(res.status, 0, res.stderr || res.stdout);
});

test('hook-bridge updates session state cleanly without desktop side effects', t => {
  const dir = tempDir(t);
  const dataDir = join(dir, 'runtime');
  const convId = '22222222-2222-2222-2222-222222222222';
  const send = payload => {
    const res = spawnSync(process.execPath, [join(root, 'scripts/hook-bridge.mjs')], {
      input: JSON.stringify(payload),
      env: { ...process.env, GEMINI_CHAN_DATA_DIR: dataDir },
      encoding: 'utf8'
    });
    assert.equal(res.status, 0, res.stderr);
    assert.equal(res.stdout, '');
  };

  send({ hookEventName: 'SessionStart', conversationId: convId, modelName: 'Gemini 4 Neon (High)' });
  send({ hookEventName: 'PreToolUse', conversationId: convId, toolCall: { name: 'edit_file' } });
  const active = readHookState(join(dataDir, 'state.json'), undefined, Date.now(), convId);
  assert.equal(active.state, 'coding');
  assert.equal(active.tool, 'edit_file');
  assert.equal(countRunningHookSessions(readJson(join(dataDir, 'state.json'))), 1);

  send({ hookEventName: 'Stop', conversationId: convId });
  const stopped = readHookState(join(dataDir, 'state.json'), undefined, Date.now(), convId);
  assert.equal(stopped.state, 'done');
  assert.equal(existsSync(join(dataDir, 'desktop-autostart.json')), false);
});

test('installPlugin copies sidebar-only plugin, writes node-path, and supports --register-config / T3 Code discovery', t => {
  const dir = tempDir(t);
  const home = join(dir, 'home');
  const runtimeDir = join(dir, 'runtime');
  const extraConfig = join(dir, 'extra-config');
  mkdirSync(extraConfig, { recursive: true });

  const parsed = parseInstallArgs(['--no-t3-code', '--register-config', extraConfig]);
  assert.equal(parsed.t3Code, false);
  assert.deepEqual(parsed.registerConfigs, [extraConfig]);

  let out = '', err = '';
  const code = installPlugin({
    argv: ['--no-t3-code', '--register-config', extraConfig],
    source: root,
    home,
    platform: 'linux',
    runtimeDir,
    stdout: { write: s => { out += s; } },
    stderr: { write: s => { err += s; } }
  });
  assert.equal(code, 0, err);
  assert.match(out, /Emilia \(gemini-chan\) installed/);
  const dest = join(home, '.gemini', 'config', 'plugins', 'gemini-chan');
  assert.equal(existsSync(join(dest, 'plugin.json')), true);
  assert.equal(existsSync(join(dest, 'scripts/api-value.mjs')), true);
  assert.equal(existsSync(join(dest, 'desktop')), false);
  assert.equal(existsSync(join(runtimeDir, 'node-path')), true);

  const registered = readJson(join(extraConfig, 'plugins.json'));
  assert.equal(registered.entries[0].include_only[0], 'gemini-chan');
  assert.deepEqual(discoverT3CodeConfigDirs({ home, env: {} }), []);
  assert.equal(registerPluginInConfig(extraConfig, join(home, '.gemini/config/plugins'), { home }), join(extraConfig, 'plugins.json'));
});

test('update checker uses SemVer, 24h cache, dismissal, and Fikser0/emilia-antigravity-pet repo', async t => {
  assert.equal(compareVersions('2.1.0', '1.1.0'), 1);
  assert.equal(compareVersions('2.1.0-beta.1', '2.1.0'), -1);
  assert.equal(compareVersions('2.1.0', '2.1.0'), 0);

  const dir = tempDir(t);
  const cachePath = join(dir, 'update-cache.json');
  let now = 10_000;
  let calls = 0;
  const checker = createUpdateChecker({
    cachePath,
    readConfig: () => ({ checkUpdates: true }),
    currentVersion: '2.1.0',
    now: () => now,
    fetchRelease: async () => {
      calls++;
      return { tag_name: 'v2.2.0', html_url: 'https://github.com/Fikser0/emilia-antigravity-pet/releases/tag/v2.2.0' };
    }
  });

  const first = await checker.check();
  assert.deepEqual(first, { status: 'available', version: '2.2.0' });
  assert.equal(checker.available(true).version, '2.2.0');
  assert.match(checker.available(true).command, /Fikser0\/emilia-antigravity-pet/);

  // Within 24h window, non-forced check skips network.
  assert.deepEqual(await checker.check(), { status: 'skipped' });
  assert.equal(calls, 1);

  // Dismissal hides 2.2.0 until higher version.
  assert.equal(checker.dismiss('2.2.0'), true);
  assert.equal(checker.available(true), null);

  now += updateCacheMs + 1;
  assert.deepEqual(await checker.check(), { status: 'available', version: '2.2.0' });
  assert.equal(calls, 2);
});

test('runtime helpers handle foreground lease, active conversation, and file locking', t => {
  const dir = tempDir(t);
  const activePath = join(dir, 'active.json');
  const lockTarget = join(dir, 'locked.json');
  assert.equal(resolveRuntimeDirectory('/tmp/custom-emilia', '/home/x'), '/tmp/custom-emilia');
  assert.equal(resolveRuntimeDirectory('relative/path', '/home/x'), '/home/x/.antigravity-gemini-chan');

  assert.equal(reportVisibleConversation({ conversationId: 'conv-a', activatedAt: 100 }, activePath, 1000), true);
  assert.equal(readActiveConversation(activePath, undefined, 2000), 'conv-a');
  assert.equal(reportVisibleConversation({ conversationId: 'conv-b', activatedAt: 50 }, activePath, 2000), false);
  assert.equal(withFileLock(lockTarget, () => { writeJson(lockTarget, { ok: true }); return true; }), true);
  assert.deepEqual(readJson(lockTarget), { ok: true });
});
