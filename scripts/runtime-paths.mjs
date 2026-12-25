import { closeSync, constants, fstatSync, lstatSync, mkdirSync, openSync, readFileSync, renameSync, statSync, unlinkSync, watchFile, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { basename, dirname, isAbsolute, join, normalize, parse, sep } from 'node:path';
import { languages, normalizeLanguage } from '../sidecars/gemini_chan/i18n.mjs';
import { isWeeklyQuotaSegmentMode, normalizeWeeklyQuotaDays, normalizeWeeklyQuotaSegmentMode, normalizeWeeklyQuotaSegments } from '../sidecars/gemini_chan/quota-format.mjs';
import { leasedWork } from './pose-scheduler.mjs';

// Use the same home-relative path in both processes. Plugin hooks and sidecars
// receive different environment variables from the host.
export function resolveRuntimeDirectory(value = process.env.GEMINI_CHAN_DATA_DIR, home = homedir()) {
  const absolute = typeof value === 'string' && isAbsolute(value) &&
    (sep !== '\\' || parse(value).root.length > 1);
  return absolute ? normalize(value) : join(home, '.antigravity-gemini-chan');
}

export const runtimeDataDirectory = resolveRuntimeDirectory();
const runtime = runtimeDataDirectory;
export const hookStatePath = join(runtime, 'state.json');
export const settingsPath = join(runtime, 'settings.json');
export const updateCachePath = join(runtime, 'update-cache.json');
export const unifiedConfigPath = join(runtime, 'unified-config.json');
const activeConversationPath = join(runtime, 'active-conversation.json');
export const customQuotesPath = join(runtime, 'custom-quotes.json');
export const quotaSnapshotPath = join(runtime, 'quota-snapshot.json');
export const contextSnapshotPath = join(runtime, 'context-snapshot.json');
export const quotaRefreshPath = join(runtime, 'quota-refresh.json');

export function readJson(path) {
  try {
    return JSON.parse(readFileSync(path, 'utf8'));
  } catch {
    return null;
  }
}

const sessionExpiryMs = 30 * 60_000;
const sessionLimit = 20;

function activeSessions(stored, now) {
  const entries = stored?.sessions ? Object.entries(stored.sessions)
    : stored ? [[isConversationId(stored.conversationId) ? stored.conversationId : '', stored]] : [];
  return entries.filter(([id, state]) => (id === '' || isConversationId(id)) &&
    Number.isFinite(state?.updatedAt) && now - state.updatedAt < sessionExpiryMs)
    .sort((a, b) => b[1].updatedAt - a[1].updatedAt);
}

export function countRunningHookSessions(stored, now = Date.now()) {
  return activeSessions(stored, now).filter(([, state]) =>
    state.updatedAt <= now && leasedWork(state, now)).length;
}

export function readHookState(path = hookStatePath, activePath, now = Date.now(), requestedId) {
  const stored = readJson(path);
  const id = requestedId === undefined ? readActiveConversation(activePath, undefined, now) : requestedId;
  if (id === null) return null;
  const sessions = new Map(activeSessions(stored, now));
  if (id !== undefined) return sessions.get(id) ?? null;
  const latest = stored?.latestConversationId ?? stored?.conversationId;
  if (stored?.sessions && latest === null) return sessions.get('') ?? sessions.values().next().value ?? null;
  return sessions.get(latest ?? '') ?? sessions.values().next().value ?? null;
}

export function updateHookState(conversationId, update, now = Date.now()) {
  return withFileLock(hookStatePath, () => {
    const stored = readJson(hookStatePath);
    const entries = new Map(activeSessions(stored, now));
    const id = isConversationId(conversationId) ? conversationId : '';
    const state = update(entries.get(id));
    if (!state) return;
    entries.delete(id);
    const { lastStopEvent, ...session } = state;
    const recent = [[id, session], ...entries]
      .sort(([, a], [, b]) => Number(Boolean(leasedWork(b, now))) - Number(Boolean(leasedWork(a, now))))
      .slice(0, sessionLimit);
    writeJson(hookStatePath, {
      lastStopEvent: lastStopEvent ?? stored?.lastStopEvent,
      latestConversationId: id || recent.find(([key]) => key)?.[0] || null,
      sessions: Object.fromEntries(recent)
    });
  });
}

export const sidebarSizes = ['compact', 'normal', 'large'];
export const sidebarPalettes = ['auto', 'google', 'native', 'aurora', 'sakura', 'carbon', 'neon', 'helium'];
export const weeklyQuotaDefaults = {
  weeklyQuotaSegmentMode: 'schedule',
  weeklyQuotaDays: [1, 2, 3, 4, 5, 6, 0],
  weeklyQuotaSegments: 7
};

const booleanDefaults = {
  sfxEnabled: false,
  showBubble: true,
  quietBubbles: true,
  showSidecarContextCard: true,
  showSidecarApiCard: true,
  showSidecarQuotaCard: true,
  showAllModelQuotas: false,
  checkUpdates: true,
  autoMode: true,
  ignoreReducedMotion: false,
  ambientSnow: true
};

const pinnableActions = new Set(JSON.parse(readFileSync(new URL('../sidecars/gemini_chan/actions.json', import.meta.url), 'utf8'))
  .filter(action => action.oneShot !== true).map(action => action.id));

const validators = {
  ...Object.fromEntries(Object.keys(booleanDefaults).map(key => [key, value => typeof value === 'boolean'])),
  apiProvider: value => ['auto', 'gemini', 'claude'].includes(value),
  apiPeriod: value => value === 'weekly' || value === '5h',
  sidebarPalette: value => sidebarPalettes.includes(value),
  sidebarSize: value => sidebarSizes.includes(value),
  language: value => Object.hasOwn(languages, value),
  pinned: value => value === null || pinnableActions.has(value),
  weeklyQuotaSegmentMode: isWeeklyQuotaSegmentMode,
  weeklyQuotaDays: Array.isArray,
  weeklyQuotaSegments: Number.isInteger,
  weeklyQuotaSegmentsEnabled: value => typeof value === 'boolean'
};

const lockWait = new Int32Array(new SharedArrayBuffer(4));

function normalizeConfig(data) {
  const booleans = Object.fromEntries(Object.entries(booleanDefaults).map(([key, fallback]) =>
    [key, typeof data?.[key] === 'boolean' ? data[key] : fallback]));
  return {
    ...booleans,
    autoMode: data?.pinned === 'low_quota' && data.autoMode === false ? true : booleans.autoMode,
    pinned: pinnableActions.has(data?.pinned) ? data.pinned : null,
    language: normalizeLanguage(data?.language),
    apiProvider: validators.apiProvider(data?.apiProvider) ? data.apiProvider : 'auto',
    apiPeriod: validators.apiPeriod(data?.apiPeriod) ? data.apiPeriod : 'weekly',
    sidebarPalette: validators.sidebarPalette(data?.sidebarPalette) ? data.sidebarPalette : 'auto',
    sidebarSize: validators.sidebarSize(data?.sidebarSize) ? data.sidebarSize : 'normal',
    weeklyQuotaSegmentMode: normalizeWeeklyQuotaSegmentMode(data ?? weeklyQuotaDefaults),
    weeklyQuotaDays: normalizeWeeklyQuotaDays(data?.weeklyQuotaDays ?? weeklyQuotaDefaults.weeklyQuotaDays),
    weeklyQuotaSegments: normalizeWeeklyQuotaSegments(data?.weeklyQuotaSegments ?? weeklyQuotaDefaults.weeklyQuotaSegments),
    revision: Number.isSafeInteger(data?.revision) && data.revision > 0 ? data.revision : 1
  };
}

function migrateConfig(path, stored) {
  const directory = dirname(path);
  const presentation = readJson(join(directory, 'presentation.json'));
  const sidebarData = readJson(join(directory, 'settings.json'));
  const sidebar = sidebarData?.settings;
  const sidebarPinned = sidebar?.autoMode === false && pinnableActions.has(sidebarData?.pinned);
  return normalizeConfig({
    ...presentation,
    autoMode: !sidebarPinned,
    pinned: sidebarPinned ? sidebarData.pinned : null,
    language: presentation?.language ?? sidebar?.language,
    sfxEnabled: presentation?.sfxEnabled ?? sidebar?.sfxEnabled,
    showBubble: sidebar?.showBubble,
    quietBubbles: sidebar?.quietBubbles,
    showSidecarQuotaCard: sidebar?.showQuota,
    ...stored
  });
}

function sameLock(lock, owner) {
  const current = statSync(lock, { throwIfNoEntry: false });
  return current?.ino === owner.ino && current.dev === owner.dev;
}

function isWindowsLockContention(error) {
  return process.platform === 'win32' && ['EACCES', 'EPERM', 'EBUSY'].includes(error.code);
}

function reclaimLock(lock) {
  try {
    const owner = statSync(lock);
    const [pid, writtenAt] = readFileSync(lock, 'utf8').split(':').map(Number);
    let stale = false;
    if (Number.isSafeInteger(pid) && pid > 0 && pid <= 0x7fffffff) {
      try { process.kill(pid, 0); }
      catch (error) { stale = error.code === 'ESRCH'; }
    } else {
      stale = Date.now() - (Number.isFinite(writtenAt) && writtenAt > 0 ? writtenAt : owner.mtimeMs) > 2000;
    }
    if (stale && sameLock(lock, owner)) unlinkSync(lock);
  } catch (error) {
    if (error.code !== 'ENOENT' && !isWindowsLockContention(error)) throw error;
  }
}

export function withFileLock(path, write) {
  mkdirSync(dirname(path), { recursive: true, mode: 0o700 });
  const lock = path + '.lock';
  let fd;
  const deadline = Date.now() + 150;
  for (;;) {
    try {
      fd = openSync(lock, 'wx', 0o600);
      break;
    } catch (error) {
      if (error.code !== 'EEXIST' && !isWindowsLockContention(error)) throw error;
      const remaining = deadline - Date.now();
      if (remaining <= 0) return false;
      if (remaining < 100) reclaimLock(lock);
      Atomics.wait(lockWait, 0, 0, Math.min(5, remaining));
    }
  }
  const owner = fstatSync(fd);
  try {
    writeFileSync(fd, process.pid + ':' + Date.now());
    return write();
  } finally {
    closeSync(fd);
    try {
      if (sameLock(lock, owner)) unlinkSync(lock);
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
    }
  }
}

// Keep daily greetings stable across windows and process restarts.
export function claimRoutineGreeting(surface, day, scene, path = join(runtime, 'routine-greetings.json')) {
  if (surface !== 'sidecar' || !/^\d{4}-\d{2}-\d{2}$/.test(day) ||
      !['morning', 'late_night'].includes(scene)) return false;
  try {
    return withFileLock(path, () => {
      const stored = readJson(path);
      const previous = stored?.[surface];
      const recent = previous?.[scene] ?? [];
      const dates = Array.isArray(recent) ? recent : [];
      if (dates.includes(day)) return false;
      writeJson(path, { ...stored, [surface]: { ...previous, [scene]: [...dates.slice(-6), day] } });
      return true;
    });
  } catch {
    return false;
  }
}

const configReady = config => Boolean(
  config &&
  Object.hasOwn(config, 'autoMode') &&
  Object.hasOwn(config, 'pinned') &&
  Object.hasOwn(config, 'showSidecarApiCard') &&
  !Object.hasOwn(config, 'showPet')
);

export function readUnifiedConfig(path = unifiedConfigPath) {
  const stored = readJson(path);
  if (configReady(stored)) return normalizeConfig(stored);
  const migrate = config => normalizeConfig(config ? migrateConfig(path, config) : migrateConfig(path, null));
  const migrated = migrate(stored);
  try {
    return withFileLock(path, () => {
      const existing = readJson(path);
      if (configReady(existing)) return normalizeConfig(existing);
      const next = migrate(existing);
      writeJson(path, next);
      return next;
    }) || migrate(readJson(path));
  } catch {
    return migrated;
  }
}

export function watchUnifiedConfig(onChange, path = unifiedConfigPath) {
  let signature;
  let config;
  function read(force = false) {
    const stat = statSync(path, { throwIfNoEntry: false });
    const next = stat && `${stat.ino}:${stat.mtimeMs}`;
    if (force || !config || !stat || next !== signature) {
      signature = next;
      config = readUnifiedConfig(path);
    }
    return config;
  }

  const watcher = watchFile(path, { interval: 100, persistent: false }, () => onChange(read(true)));
  return { read, close: () => watcher.stop() };
}

function changeConfig(path, change) {
  return withFileLock(path, () => {
    const stored = readJson(path);
    const ready = configReady(stored);
    const current = ready ? normalizeConfig(stored) : migrateConfig(path, stored);
    const next = change(current);
    if (ready && Object.keys(next).every(key => {
      if (Object.hasOwn(weeklyQuotaDefaults, key)) return JSON.stringify(next[key]) === JSON.stringify(stored[key]);
      return next[key] === current[key];
    })) return true;
    writeJson(path, normalizeConfig({ ...current, ...next, revision: stored ? current.revision + 1 : current.revision }));
    return true;
  });
}

export function setUnifiedConfig(patch, path = unifiedConfigPath) {
  const entries = Object.entries(patch ?? {});
  const next = Object.fromEntries(entries);
  if (Object.hasOwn(next, 'weeklyQuotaDays')) next.weeklyQuotaDays = normalizeWeeklyQuotaDays(next.weeklyQuotaDays);
  if (Object.hasOwn(next, 'weeklyQuotaSegments')) next.weeklyQuotaSegments = normalizeWeeklyQuotaSegments(next.weeklyQuotaSegments);
  if (!entries.length || !Object.entries(next).every(([key, value]) => Object.hasOwn(validators, key) && validators[key](value))) {
    return false;
  }
  return changeConfig(path, current => {
    if (Object.hasOwn(next, 'weeklyQuotaSegmentsEnabled')) {
      next.weeklyQuotaSegmentMode ??= normalizeWeeklyQuotaSegmentMode({
        weeklyQuotaSegmentsEnabled: next.weeklyQuotaSegmentsEnabled,
        weeklyQuotaSegments: next.weeklyQuotaSegments ?? current.weeklyQuotaSegments
      });
      delete next.weeklyQuotaSegmentsEnabled;
    }
    return next;
  });
}

function presentationStore(path) {
  return path && basename(path) === 'presentation.json' ? join(dirname(path), 'unified-config.json') : path;
}

export function readPresentation(path) {
  const config = readUnifiedConfig(presentationStore(path));
  return Object.fromEntries(['language', 'sfxEnabled'].map(key => [key, config[key]]));
}

const antigravityConfigPath = join(homedir(), '.gemini', 'config', 'config.json');
let cachedHostTheme = { path: '', mtimeMs: -1, palette: null };

export function detectHostElementPalette(configPath = antigravityConfigPath) {
  try {
    const mtimeMs = statSync(configPath).mtimeMs;
    if (cachedHostTheme.path === configPath && cachedHostTheme.mtimeMs === mtimeMs) {
      return cachedHostTheme.palette;
    }
    const raw = JSON.parse(readFileSync(configPath, 'utf8'));
    const us = raw?.userSettings ?? {};
    const isLight = us.themeMode === 'THEME_MODE_LIGHT';
    const preset = String(
      (isLight ? (us.pluginThemeLight?.preset ?? us.customThemeSeedsLight?.preset)
        : (us.pluginThemeDark?.preset ?? us.customThemeSeedsDark?.preset)) ?? ''
    ).toLowerCase();
    let palette = null;
    if (preset.includes('carbon')) palette = 'carbon';
    else if (preset.includes('neon')) palette = 'neon';
    else if (preset.includes('helium')) palette = 'helium';
    cachedHostTheme = { path: configPath, mtimeMs, palette };
    return palette;
  } catch {
    return null;
  }
}

export function setPresentation(key, value, path) {
  return setUnifiedConfig({ [key]: value }, presentationStore(path));
}

export function isConversationId(id) {
  return typeof id === 'string' && id.length > 0 && id.length <= 128 && !/[^a-zA-Z0-9_-]/.test(id);
}

const foregroundLeaseMs = 5000;

function hasFreshLease(active, now) {
  const age = now - active?.updatedAt;
  return Number.isFinite(active?.activatedAt) && age >= 0 && age < foregroundLeaseMs;
}

export function readActiveConversation(path = activeConversationPath, hook, now = Date.now()) {
  const active = readJson(path);
  const id = active?.conversationId;
  if (hasFreshLease(active, now) &&
      (isConversationId(id) || (id === null && active.explicitEmpty === true))) return id;
  return isConversationId(hook?.conversationId) ? hook.conversationId : undefined;
}

export function readConversationAppData(path = activeConversationPath) {
  const host = readJson(path)?.appDataDir;
  return typeof host === 'string' && isAbsolute(host) ? host : undefined;
}

export function reportVisibleConversation(report, path = activeConversationPath, now = Date.now()) {
  const { conversationId, explicitEmpty, activatedAt, appDataDir } = report ?? {};
  if (!(isConversationId(conversationId) || (conversationId === null && explicitEmpty === true)) ||
      !Number.isFinite(activatedAt) || activatedAt <= 0) return false;

  return withFileLock(path, () => {
    const current = readJson(path);
    // Client activation order is compared only within a live lease. Lease
    // freshness itself always uses the server clock, including after sleep.
    if (hasFreshLease(current, now) && (activatedAt < current.activatedAt ||
        (activatedAt === current.activatedAt && conversationId !== current.conversationId))) return false;
    const host = typeof appDataDir === 'string' && isAbsolute(appDataDir) ? appDataDir : current?.appDataDir;
    // UI state polls faster than the existing foreground lease needs renewal.
    if (current?.activatedAt === activatedAt && current.conversationId === conversationId &&
        current.appDataDir === host && now >= current.updatedAt && now - current.updatedAt < 750) return true;
    writeJson(path, {
      conversationId, ...(conversationId === null && { explicitEmpty: true }),
      ...(host && { appDataDir: host }), activatedAt, updatedAt: now
    });
    return true;
  });
}

export function readContextSnapshot(path = contextSnapshotPath, now = Date.now()) {
  const snapshot = readJson(path);
  const age = now - snapshot?.updatedAt;
  if (age >= 0 && age < 2500 && snapshot.context?.etag) return snapshot;
}

export function writeContextSnapshot({ context, appDataDir, activity }, path = contextSnapshotPath, now = Date.now()) {
  writeJson(path, { context, appDataDir, activity, updatedAt: now });
}

let writeSequence = 0;

export function readRegularText(path) {
  const entry = lstatSync(path);
  if (!entry.isFile()) throw new Error('Expected a regular file');
  const fd = openSync(path, constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0));
  try {
    const opened = fstatSync(fd);
    if (!opened.isFile() || opened.dev !== entry.dev || opened.ino !== entry.ino) {
      throw new Error('File changed while opening');
    }
    return readFileSync(fd, 'utf8');
  } finally {
    closeSync(fd);
  }
}

export function writeAtomic(path, value) {
  mkdirSync(dirname(path), { recursive: true, mode: 0o700 });
  const temporary = path + '.' + process.pid + '.' + Date.now() + '.' + writeSequence++ + '.tmp';
  const fd = openSync(temporary, 'wx', 0o600);
  try {
    try { writeFileSync(fd, value); }
    finally { closeSync(fd); }
    // A Windows reader can briefly hold the destination open. Keep the
    // backoff within 75 ms so hook writes can also afford the lock wait.
    for (let attempt = 0; ; attempt++) {
      try {
        renameSync(temporary, path);
        break;
      } catch (error) {
        if (!isWindowsLockContention(error) || attempt >= 5) throw error;
        Atomics.wait(lockWait, 0, 0, 5 * (attempt + 1));
      }
    }
  } finally {
    // A successful rename already removed the temporary filename.
    try { unlinkSync(temporary); } catch {}
  }
}

export function writeJson(path, value) {
  writeAtomic(path, JSON.stringify(value));
}
