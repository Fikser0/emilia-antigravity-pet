function dateKey(date) {
  return [String(date.getFullYear()).padStart(4, '0'), date.getMonth() + 1, date.getDate()]
    .map(value => String(value).padStart(2, '0')).join('-');
}

export function evaluateRoutine(date = new Date()) {
  const hour = date.getHours();
  const minute = hour * 60 + date.getMinutes();
  const slot = hour < 6 || hour >= 22 ? 'late_night'
    : hour < 11 ? 'morning' : hour < 17 ? 'daytime' : 'evening';
  const localDateKey = dateKey(date);
  const greetingScene = slot === 'morning' ? 'morning' : hour >= 22 || hour < 4 ? 'late_night' : null;
  let greetingDateKey = greetingScene ? localDateKey : null;
  if (greetingScene === 'late_night' && hour < 4) {
    const previous = new Date(date);
    previous.setDate(date.getDate() - 1);
    greetingDateKey = dateKey(previous);
  }
  return {
    slot, isNoonWindow: minute >= 690 && minute <= 840, localDateKey, festival: null,
    greetingScene, greetingDateKey
  };
}

const routineWeights = {
  morning: { stretch: 3.5, coffee: 2.2 },
  evening: { ice_bloom: 2.4, music: 1.8, reading: 1.5 },
  late_night: { puck: 2.0, ice_bloom: 1.6, spin: 0.2, wave: 0.2 }
};

export function pickRoutineAmbient(ambientActions, { routine, quotaTier, lastActionId }, random = Math.random) {
  const quotaIsLow = ['low', 'critical', 'empty'].includes(quotaTier);
  const available = ambientActions.filter(({ id }) =>
    id !== 'edge_peek' &&
    (id !== 'low_quota' || (quotaIsLow && lastActionId !== id)));
  const alternatives = available.filter(({ id }) => id !== lastActionId);
  const pool = alternatives.length ? alternatives : available;
  if (!pool.length) return null;

  const weighted = pool.map(action => {
    const { id } = action;
    const weight = id === 'low_quota' ? 1.5
      : id === 'stretch' && routine?.isNoonWindow ? 3.2
      : routineWeights[routine?.slot]?.[id] ?? 1;
    return { action, weight };
  });
  let draw = random() * weighted.reduce((total, { weight }) => total + weight, 0);
  for (const { action, weight } of weighted) {
    draw -= weight;
    if (draw < 0) return action;
  }
  return pool.at(-1);
}

export function resolveSleepEdgeClip(prevState, nextState, { routine, hasActiveWork, availableActionIds }) {
  if (hasActiveWork || prevState === nextState) return null;
  if (prevState !== 'sleeping') return null;
  if (routine?.slot === 'morning' && availableActionIds?.has('stretch')) return 'stretch';
  return null;
}
