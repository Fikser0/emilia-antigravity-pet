export const workPoseMs = 5000;
export const minPoseDwellMs = workPoseMs;
export const workToIdleHoldMs = 2200;
export const workLeaseMs = 90_000;
const terminalWorkLeaseMs = 180_000;

const immediatePoses = new Set(['error', 'done', 'proud', 'spin', 'wave', 'reset_hype']);
// The work clips return to their resting pose after five seconds.
const workPools = {
  thinking: ['thinking', 'brainstorm', 'notes', 'holo_panels'],
  coding: ['coding', 'holo_desk', 'holo_panels', 'thinking'],
  wrench: ['wrench', 'running', 'holo_desk', 'notes'],
  reading: ['reading', 'notes', 'thinking', 'holo_panels'],
  searching: ['searching', 'reading', 'notes', 'holo_panels'],
  holo_desk: ['holo_desk'],
  holo_panels: ['holo_panels']
};

export function workRotation(actions) {
  const byId = new Map(Array.from(actions, action => [action.id, action]));
  const media = id => {
    const { video, frames } = byId.get(id) ?? {};
    return video ?? (frames?.length ? frames.join('|') : undefined);
  };
  function pool(phase) {
    const effectivePhase = phase === 'holo_desk' ? 'coding' : phase === 'holo_panels' ? 'searching' : phase;
    const unique = new Map();
    for (const id of workPools[effectivePhase] ?? []) {
      const file = media(id);
      if (file && !unique.has(file)) unique.set(file, id);
    }
    return unique.size ? [...unique.values()] : [phase];
  }
  return { pool, media, source: media };
}

export const isWorkPhase = id => Object.hasOwn(workPools, id);

export function toolWorkPhase(tool) {
  if (/write|edit|patch|^(?:replace_file_content|multi_replace_file_content|create_file|delete_files?)$/.test(tool)) return 'coding';
  if (/^(?:exec|run_|command_|shell|terminal|send_command_input$)/.test(tool)) return 'wrench';
  if (/^(?:view_file$|read_|list_|view_code_item$|lookup_skills$|get_skill_resources$|quick_outline$|open_(?:url|page))|browse|webfetch/.test(tool)) return 'reading';
  if (/search|grep|find|glob|query|^call_mcp_tool$/.test(tool)) return 'searching';
  return 'thinking';
}

export function hookWorkPhase(hook) {
  const storedPhase = hook?.resumeState ?? hook?.state;
  if (storedPhase === 'running') return 'wrench';
  // Older hooks could store Crunching as work for the rest of the turn.
  if (storedPhase === 'sweat') return toolWorkPhase(hook.tool ?? hook.errorTool ?? '');
  return isWorkPhase(storedPhase) ? storedPhase : null;
}

export function leasedWork(hook, now) {
  const phase = hookWorkPhase(hook);
  // Older state files may predate turn tracking.
  if (hook?.event !== 'Stop' && hook?.turnId !== null && phase &&
      now - hook.updatedAt < (phase === 'wrench' ? terminalWorkLeaseMs : workLeaseMs)) return phase;
  return null;
}

export function isWorkRecovering(hook, now) {
  return hook?.recoveryUntil > now && !(hook.errorUntil > now);
}

export function createPoseScheduler() {
  let pose = 'idle';
  let phase;
  let shownAt = -Infinity;
  let rotateAt;
  let idleAt;
  const cursor = new Map();
  let lastWorkMedia;
  let lastWorkSource;

  function choose(work, rotation, previous) {
    const pool = rotation.pool(work);
    const start = (pool.indexOf(cursor.get(work)) + 1) % pool.length;
    const media = previous ? rotation.media(previous) : lastWorkMedia;
    const source = previous ? rotation.source(previous) : lastWorkSource;
    const ordered = [...pool.slice(start), ...pool.slice(0, start)];
    const differentFile = ordered.filter(id => rotation.media(id) !== media);
    const next = differentFile.find(id => rotation.source(id) !== source) ?? differentFile[0] ?? pool[start];
    cursor.set(work, next);
    lastWorkMedia = rotation.media(next);
    lastWorkSource = rotation.source(next);
    return next;
  }

  function show(next, now) {
    if (pose !== next) shownAt = now;
    pose = next;
    return pose;
  }

  function enter(next, now, rotation) {
    phase = next;
    rotateAt = now + workPoseMs;
    shownAt = now;
    return show(rotation ? choose(next, rotation) : next, now);
  }

  return (next, now, {
    work = isWorkPhase(next) ? next : null, immediate = false, recovering = false, covered = false, rotation
  } = {}) => {
    if (covered) {
      // Start a fresh work cycle when the foreground clip clears.
      phase = idleAt = undefined;
      return next;
    }
    if (immediate || (!work && immediatePoses.has(next))) {
      phase = idleAt = undefined;
      return show(next, now);
    }
    if (!work) {
      if (phase) {
        idleAt ??= now;
        if (now - idleAt < workToIdleHoldMs || now - shownAt < minPoseDwellMs) return pose;
        phase = idleAt = undefined;
      }
      return show(next, now);
    }
    idleAt = undefined;
    if (recovering) {
      phase = undefined;
      return show('sweat', now);
    }
    if (!phase) return enter(work, now, rotation);
    if (work !== phase) return now - shownAt >= minPoseDwellMs ? enter(work, now, rotation) : pose;
    if (now >= rotateAt && now - shownAt >= minPoseDwellMs) {
      rotateAt = now + workPoseMs;
      if (rotation) return show(choose(phase, rotation, pose), now);
      const pool = workPools[phase];
      return show(pool[(pool.indexOf(pose) + 1) % pool.length], now);
    }
    return pose;
  };
}
