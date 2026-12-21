const notes = {
  pet: [{ hz: 1046.5, endHz: 987.77, length: 0.19, peak: 0.038, overtone: 0.10, cutoff: 2600 }],
  poke: [{ hz: 392, length: 0.105, peak: 0.042, overtone: 0.22, cutoff: 1750 }],
  bell: [{ hz: 1760, length: 0.24, peak: 0.046, overtone: 0.32, cutoff: 4800 }],
  pop: [{ hz: 620, endHz: 370, length: .11, peak: .025, overtone: .08, cutoff: 1400 }],
  compaction: [1174.66, 1567.98, 2093].map((hz, index) => ({
    hz, at: index * .09, length: .26, peak: .032, overtone: .2, cutoff: 4200
  })),
  done: [523.25, 659.25, 783.99].map((hz, index) => ({
    hz, at: index * 0.092, length: 0.29, peak: 0.048 - index * 0.004, overtone: 0.15, cutoff: 2350
  })),
  ice: [1318.51, 1567.98, 2093, 2637.02].map((hz, index) => ({
    hz, at: index * 0.065, length: 0.32, peak: 0.032 - index * 0.003, overtone: 0.28, cutoff: 5200
  })),
  puck: [880, 1174.66].map((hz, index) => ({
    hz, at: index * 0.085, length: 0.22, peak: 0.036, overtone: 0.18, cutoff: 3200
  })),
  treat: [783.99, 1046.5, 1318.51].map((hz, index) => ({
    hz, at: index * 0.075, length: 0.24, peak: 0.035, overtone: 0.2, cutoff: 3600
  }))
};

export function soundForAction(action) {
  if (action === 'petting' || action === 'blush') return 'pet';
  if (action === 'done' || action === 'proud' || action === 'reset_hype') return 'done';
  if (action === 'ice_bloom' || action === 'magic') return 'ice';
  if (action === 'puck') return 'puck';
  if (action === 'eat_tokens') return 'treat';
  return undefined;
}

export function completionCue(state, id, hookOneShot = false) {
  return (soundForAction(state) === 'done' || state === 'spin' && hookOneShot) ? (id ?? state) : null;
}

export function createSoundPlayer(AudioContext, isEnabled) {
  let audio;
  function unlock() {
    if (!isEnabled() || !AudioContext) return;
    audio ??= new AudioContext();
    if (audio.state !== 'running') return audio.resume();
  }

  async function play(scene) {
    if (!Object.hasOwn(notes, scene) || !isEnabled()) return;
    try {
      const pending = unlock();
      if (pending) await pending;
      if (!isEnabled() || audio?.state !== 'running') return;
      const now = audio.currentTime + 0.006;
      for (const { hz, endHz, at = 0, length, peak, overtone, cutoff } of notes[scene]) {
        const start = now + at;
        const filter = audio.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = cutoff;
        filter.Q.value = 0.45;
        filter.connect(audio.destination);
        for (const [ratio, volume] of [[1, peak], [2, peak * overtone]]) {
          const oscillator = audio.createOscillator();
          const gain = audio.createGain();
          oscillator.frequency.setValueAtTime(hz * ratio, start);
          if (endHz) oscillator.frequency.exponentialRampToValueAtTime(endHz * ratio, start + 0.065);
          gain.gain.setValueAtTime(0.0001, start);
          gain.gain.exponentialRampToValueAtTime(volume, start + 0.004);
          gain.gain.exponentialRampToValueAtTime(0.0001, start + length * (ratio === 2 ? 0.65 : 1));
          oscillator.connect(gain).connect(filter);
          oscillator.start(start);
          oscillator.stop(start + length + 0.008);
          oscillator.onended = () => {
            oscillator.disconnect();
            gain.disconnect();
            if (ratio === 1) filter.disconnect();
          };
        }
      }
    } catch {
      // Audio is optional in embedded webviews.
    }
  }

  return { play, unlock: async () => { try { await unlock(); } catch {} } };
}
