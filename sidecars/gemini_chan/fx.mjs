export function createHeadRub({ thresholdPx = 110, windowMs = 900, cooldownMs = 2200 } = {}) {
  let samples = [];
  let lastTrigger = -Infinity;
  return {
    reset() { samples = []; },
    move(x, y, rect, now) {
      if (!rect || rect.height <= 0 || rect.width <= 0) return false;
      const relY = (y - rect.top) / rect.height;
      const relX = (x - rect.left) / rect.width;
      if (relY < 0.04 || relY > 0.50 || relX < 0.14 || relX > 0.86) {
        samples = [];
        return false;
      }
      if (now - lastTrigger < cooldownMs) return false;
      samples = samples.filter(sample => now - sample.at <= windowMs);
      samples.push({ x, at: now });
      if (samples.length < 4) return false;
      let travel = 0;
      let reversals = 0;
      let lastDir = 0;
      for (let i = 1; i < samples.length; i++) {
        const dx = samples[i].x - samples[i - 1].x;
        if (Math.abs(dx) < 3) continue;
        travel += Math.abs(dx);
        const dir = dx > 0 ? 1 : -1;
        if (lastDir && dir !== lastDir) reversals++;
        lastDir = dir;
      }
      if (travel >= thresholdPx && reversals >= 1) {
        samples = [];
        lastTrigger = now;
        return true;
      }
      return false;
    }
  };
}

export function createStagePhysics() {
  const clamp = (value, limit) => Math.max(-limit, Math.min(limit, value));
  let stretch = 0;
  let stretchVel = 0;
  let tilt = 0;
  let tiltVel = 0;
  let targetTilt = 0;
  let shiftX = 0;
  let targetShiftX = 0;

  return {
    kick(impulse = -2.2) {
      stretchVel = clamp(stretchVel + impulse, 3.2);
    },
    aim(normX = 0) {
      const clamped = clamp(normX, 1);
      targetTilt = clamped * 3.8;
      targetShiftX = clamped * 4.5;
    },
    release() {
      targetTilt = 0;
      targetShiftX = 0;
    },
    reset() {
      stretch = stretchVel = tilt = tiltVel = targetTilt = shiftX = targetShiftX = 0;
    },
    step(dtSeconds) {
      let dt = Math.min(Math.max(0, dtSeconds), 0.05);
      while (dt > 0) {
        const h = Math.min(dt, 1 / 120);
        stretchVel += (-560 * stretch - 38 * stretchVel) * h;
        stretch += stretchVel * h;
        tiltVel += (220 * (targetTilt - tilt) - 26 * tiltVel) * h;
        tilt += tiltVel * h;
        shiftX += (targetShiftX - shiftX) * (1 - Math.exp(-h * 12));
        dt -= h;
      }
      const scaleY = 1 + clamp(stretch, 0.14);
      const scaleX = 1 / scaleY;
      const active = Math.abs(stretch) > 0.0008 || Math.abs(stretchVel) > 0.004 ||
        Math.abs(tilt - targetTilt) > 0.02 || Math.abs(tiltVel) > 0.04 ||
        Math.abs(shiftX - targetShiftX) > 0.05 || Math.abs(tilt) > 0.02 || Math.abs(shiftX) > 0.05;
      return {
        scaleX, scaleY, tilt: clamp(tilt, 6), shiftX, active,
        transform: `translate3d(${shiftX.toFixed(2)}px, 0, 0) rotate(${clamp(tilt, 6).toFixed(2)}deg) scale(${scaleX.toFixed(4)}, ${scaleY.toFixed(4)})`
      };
    }
  };
}

export function createStageFx(canvas, getReducedMotion) {
  const noop = { setState() {}, setSnow() {}, burst() {}, sync() {}, dispose() {} };
  if (!canvas || typeof canvas.getContext !== 'function' || typeof requestAnimationFrame !== 'function') return noop;
  const ctx = canvas.getContext('2d');
  if (!ctx) return noop;

  let width = 0;
  let height = 0;
  let dpr = 1;
  let snowEnabled = true;
  let currentState = 'idle';
  let rafId = 0;
  let lastAt = 0;
  let ambientClock = 0;
  const flakes = [];
  const particles = [];

  function resize() {
    const rect = canvas.getBoundingClientRect();
    width = Math.max(1, Math.round(rect.width));
    height = Math.max(1, Math.round(rect.height));
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    seedSnow();
  }

  function makeFlake(randomY = false) {
    return {
      x: Math.random() * (width || 300),
      y: randomY ? Math.random() * (height || 300) : -8 - Math.random() * 18,
      r: 1.4 + Math.random() * 2.6,
      vy: 14 + Math.random() * 20,
      vx: -6 + Math.random() * 12,
      phase: Math.random() * Math.PI * 2,
      spin: (Math.random() - 0.5) * 1.4,
      angle: Math.random() * Math.PI,
      alpha: 0.22 + Math.random() * 0.44,
      crystal: Math.random() < 0.35
    };
  }

  function seedSnow() {
    const target = Math.max(14, Math.min(28, Math.round((width * height) / 4200)));
    while (flakes.length < target) flakes.push(makeFlake(true));
    if (flakes.length > target) flakes.length = target;
  }

  function drawSnowflake(x, y, r, angle, alpha, color = '#dbeeff') {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(0.9, r * 0.24);
    ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(-r, 0);
      ctx.lineTo(r, 0);
      ctx.stroke();
      ctx.rotate(Math.PI / 3);
    }
    ctx.restore();
  }

  function drawSparkle(x, y, r, alpha, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.quadraticCurveTo(0, 0, r, 0);
    ctx.quadraticCurveTo(0, 0, 0, r);
    ctx.quadraticCurveTo(0, 0, -r, 0);
    ctx.quadraticCurveTo(0, 0, 0, -r);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function spawnAmbient(dt) {
    ambientClock += dt;
    const cx = width * 0.5;
    const cy = height * 0.52;
    if ((currentState === 'magic' || currentState === 'ice_bloom' || currentState === 'reset_hype') && ambientClock >= 0.14) {
      ambientClock = 0;
      const angle = Math.random() * Math.PI * 2;
      const dist = 36 + Math.random() * 58;
      particles.push({
        kind: Math.random() < 0.55 ? 'crystal' : 'sparkle',
        x: cx + Math.cos(angle) * dist,
        y: cy + Math.sin(angle) * dist * 0.85,
        vx: Math.cos(angle) * 10,
        vy: -18 - Math.random() * 20,
        r: 3 + Math.random() * 4,
        life: 0, maxLife: 1.1 + Math.random() * 0.7,
        angle: Math.random() * Math.PI, spin: (Math.random() - 0.5) * 2.4,
        color: currentState === 'reset_hype' ? '#e7c9ff' : '#a7e8ff'
      });
    } else if (currentState === 'music' && ambientClock >= 0.42) {
      ambientClock = 0;
      particles.push({
        kind: 'glyph', text: Math.random() < 0.5 ? '♪' : '♫',
        x: cx + (Math.random() - 0.5) * 90, y: cy - 15 + Math.random() * 35,
        vx: (Math.random() - 0.5) * 18, vy: -26 - Math.random() * 14,
        r: 13 + Math.random() * 4, life: 0, maxLife: 1.6,
        color: Math.random() < 0.5 ? '#c6a2ff' : '#f2a2cb'
      });
    } else if (currentState === 'sleeping' && ambientClock >= 0.75) {
      ambientClock = 0;
      particles.push({
        kind: 'glyph', text: Math.random() < 0.45 ? 'Z' : 'z',
        x: cx + 22 + Math.random() * 24, y: cy - 42,
        vx: 10 + Math.random() * 8, vy: -22 - Math.random() * 8,
        r: 12 + Math.random() * 5, life: 0, maxLife: 1.9,
        color: '#b7c9f5'
      });
    } else if (currentState === 'coffee' && ambientClock >= 0.34) {
      ambientClock = 0;
      particles.push({
        kind: 'steam',
        x: cx + (Math.random() - 0.5) * 22, y: cy + 12,
        vx: (Math.random() - 0.5) * 8, vy: -24 - Math.random() * 12,
        r: 6 + Math.random() * 6, life: 0, maxLife: 1.4,
        phase: Math.random() * Math.PI * 2,
        color: '#f2e8ff'
      });
    } else if ((currentState === 'puck' || currentState === 'blush' || currentState === 'petting') && ambientClock >= 0.36) {
      ambientClock = 0;
      particles.push({
        kind: Math.random() < 0.55 ? 'glyph' : 'sparkle',
        text: '♡',
        x: cx + (Math.random() - 0.5) * 96, y: cy - 28 + Math.random() * 34,
        vx: (Math.random() - 0.5) * 14, vy: -24 - Math.random() * 16,
        r: 12 + Math.random() * 4, life: 0, maxLife: 1.25,
        color: currentState === 'puck' ? '#ffd7a8' : '#f39ac4'
      });
    }
    if (particles.length > 90) particles.splice(0, particles.length - 90);
  }

  function burst(kind, x, y) {
    if (getReducedMotion()) return;
    const ox = Number.isFinite(x) ? x : width * 0.5;
    const oy = Number.isFinite(y) ? y : height * 0.46;
    const palette = {
      ice: ['#b5ecff', '#e4f7ff', '#9ec5ff'],
      puck: ['#ffe0a3', '#f5c0e3', '#c8e4ff'],
      mana: ['#9ee8ff', '#d6b4ff', '#fff0b8'],
      tea: ['#f5e9ff', '#ffe2c2', '#e8d7ff'],
      hearts: ['#f493c2', '#d7a4f7', '#ffc6e0'],
      milestone: ['#f799c8', '#b5ecff', '#ffe39c', '#d8b4fe']
    }[kind] ?? ['#d8b4fe', '#b5ecff'];
    const count = kind === 'milestone' ? 22 : kind === 'ice' ? 16 : 11;
    for (let i = 0; i < count; i++) {
      const a = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
      const speed = (kind === 'tea' ? 22 : 42) + Math.random() * (kind === 'milestone' ? 74 : 52);
      const pKind = kind === 'ice' ? (i % 2 === 0 ? 'crystal' : 'sparkle')
        : kind === 'hearts' ? (i % 2 === 0 ? 'glyph' : 'sparkle')
        : kind === 'tea' ? 'steam'
        : kind === 'milestone' ? (i % 3 === 0 ? 'crystal' : i % 3 === 1 ? 'glyph' : 'sparkle')
        : 'sparkle';
      particles.push({
        kind: pKind,
        text: pKind === 'glyph' ? (kind === 'milestone' && i % 2 === 0 ? '✿' : '♥') : undefined,
        x: ox + (Math.random() - 0.5) * 14,
        y: oy + (Math.random() - 0.5) * 14,
        vx: kind === 'tea' ? (Math.random() - 0.5) * 18 : Math.cos(a) * speed,
        vy: kind === 'tea' ? -30 - Math.random() * 24 : Math.sin(a) * speed - 18,
        r: pKind === 'glyph' ? 12 + Math.random() * 5 : 3.5 + Math.random() * 4.5,
        life: 0, maxLife: 0.75 + Math.random() * 0.65,
        angle: Math.random() * Math.PI, spin: (Math.random() - 0.5) * 3.2,
        phase: Math.random() * Math.PI * 2,
        color: palette[i % palette.length]
      });
    }
    sync();
  }

  function drawFrame(now) {
    rafId = 0;
    if (document.hidden || getReducedMotion()) {
      ctx.clearRect(0, 0, width, height);
      return;
    }
    const dt = Math.min(0.05, Math.max(0.001, (now - (lastAt || now)) / 1000));
    lastAt = now;
    ctx.clearRect(0, 0, width, height);

    if (snowEnabled) {
      for (const flake of flakes) {
        flake.phase += dt * 1.3;
        flake.x += (flake.vx + Math.sin(flake.phase) * 10) * dt;
        flake.y += flake.vy * dt;
        flake.angle += flake.spin * dt;
        if (flake.y > height + 10) {
          flake.y = -8;
          flake.x = Math.random() * width;
        }
        if (flake.x < -10) flake.x = width + 8;
        if (flake.x > width + 10) flake.x = -8;
        if (flake.crystal) drawSnowflake(flake.x, flake.y, flake.r * 1.5, flake.angle, flake.alpha);
        else {
          ctx.save();
          ctx.globalAlpha = flake.alpha;
          ctx.fillStyle = '#e7f4ff';
          ctx.beginPath();
          ctx.arc(flake.x, flake.y, flake.r * 0.72, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }
    }

    spawnAmbient(dt);
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        particles.splice(i, 1);
        continue;
      }
      const progress = p.life / p.maxLife;
      const alpha = progress < 0.2 ? progress / 0.2 : 1 - (progress - 0.2) / 0.8;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.kind !== 'steam') {
        p.vx *= Math.pow(0.28, dt);
        p.vy *= Math.pow(0.45, dt);
      } else {
        p.x += Math.sin(p.phase + p.life * 4) * 10 * dt;
      }
      if (p.kind === 'crystal') {
        p.angle += p.spin * dt;
        drawSnowflake(p.x, p.y, p.r * (0.7 + 0.45 * alpha), p.angle, alpha * 0.9, p.color);
      } else if (p.kind === 'sparkle') {
        drawSparkle(p.x, p.y, p.r * (0.65 + 0.55 * alpha), alpha * 0.95, p.color);
      } else if (p.kind === 'steam') {
        ctx.save();
        ctx.globalAlpha = alpha * 0.32;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * (0.7 + progress * 0.9), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else if (p.kind === 'glyph') {
        ctx.save();
        ctx.globalAlpha = alpha * 0.92;
        ctx.fillStyle = p.color;
        ctx.font = `600 ${Math.round(p.r)}px system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(p.text, p.x, p.y);
        ctx.restore();
      }
    }

    if (shouldRun()) rafId = requestAnimationFrame(drawFrame);
  }

  function hasAmbientState() {
    return ['magic', 'ice_bloom', 'reset_hype', 'music', 'sleeping', 'coffee', 'puck', 'blush', 'petting'].includes(currentState);
  }

  function shouldRun() {
    return !document.hidden && !getReducedMotion() && (snowEnabled || particles.length > 0 || hasAmbientState());
  }

  function sync() {
    if (shouldRun()) {
      if (!rafId) {
        lastAt = 0;
        rafId = requestAnimationFrame(drawFrame);
      }
    } else {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
      ctx.clearRect(0, 0, width, height);
    }
  }

  let observer;
  if (typeof ResizeObserver === 'function') {
    observer = new ResizeObserver(resize);
    observer.observe(canvas);
  }
  resize();
  sync();

  return {
    setState(stateId) {
      if (currentState !== stateId) {
        currentState = stateId || 'idle';
        ambientClock = 0;
        sync();
      }
    },
    setSnow(enabled) {
      const next = Boolean(enabled);
      if (snowEnabled !== next) {
        snowEnabled = next;
        sync();
      }
    },
    burst,
    sync,
    dispose() {
      if (rafId) cancelAnimationFrame(rafId);
      observer?.disconnect();
    }
  };
}
