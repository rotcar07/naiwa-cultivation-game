(() => {
  'use strict';

  const CHARGE_DURATION = 900;
  const MIN_DISTANCE = 25;
  const MAX_DISTANCE = 262;
  const RECOVERY_DELAY = 850;
  const RECOVERY_FADE = 220;
  const FEEDBACK_DURATION = 930;
  const RADIUS_X = 44;
  const RADIUS_Y = 22;
  const CENTER_RADIUS = 0.43;
  const TAU = Math.PI * 2;
  const palettes = {
    lotus: {
      water: ['#e0f0cf', '#a8d1b0', '#78b3a5'], sun: '#fff9d2',
      leaf: ['#b4d88c', '#80b978', '#589b6b'], edge: ['#397a5a', '#60986b', '#286f5b'],
      distant: '#539667', label: '#28523f', outline: '#cadea9',
    },
    ocean: {
      water: ['#cef9ff', '#89d7eb', '#4997c8'], sun: '#f4fffa',
      leaf: ['#bcf9cb', '#54d7b3', '#24a498'], edge: ['#147685', '#3d9897', '#156374'],
      distant: '#207999', label: '#154e70', outline: '#b5f8ff',
    },
    sunset: {
      water: ['#ffd99d', '#f9aca0', '#ba729e'], sun: '#fff5ba',
      leaf: ['#ffe8a1', '#f4a366', '#d46463'], edge: ['#993f54', '#c7655b', '#873c5f'],
      distant: '#a14770', label: '#722e4c', outline: '#ffe1be',
    },
    night: {
      water: ['#514e93', '#282f65', '#0c1d40'], sun: '#9cb9ff',
      leaf: ['#adf6ff', '#7487ee', '#5553b8'], edge: ['#35378a', '#5960cf', '#222a68'],
      distant: '#7d77ec', label: '#201d50', outline: '#b3c6ff',
    },
  };
  const PAD_SIZE_BANDS = [
    [0.91, 1], [0.83, 0.90], [0.75, 0.82],
    [0.68, 0.74], [0.61, 0.67], [0.54, 0.60],
  ];
  const BRANCH_LAYOUTS = [
    { left: [-80, -59], forward: [0, -193], right: [125, -88] },
    { left: [-170, -95], forward: [0, -119], right: [120, -89] },
    { left: [-116, -88], forward: [0, -188], right: [81, -58] },
    { left: [-168, -107], forward: [0, -126], right: [118, -87] },
    { left: [-81, -63], forward: [0, -197], right: [132, -89] },
    { left: [-139, -91], forward: [0, -136], right: [169, -108] },
  ];
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  const mix = (from, to, amount) => from + (to - from) * amount;

  function landingQuality(radius) {
    if (radius <= CENTER_RADIUS) return 'center';
    return radius <= 1 ? 'edge' : 'miss';
  }

  function wrapOptionText(ctx, value, maxWidth) {
    const rows = [];
    let row = '';
    for (const character of Array.from(String(value ?? '').trim().replace(/\s+/g, ' '))) {
      if (row && ctx.measureText(row + character).width > maxWidth) {
        rows.push(row.trimEnd());
        row = character.trimStart();
      } else {
        row += character;
      }
    }
    if (row) rows.push(row.trimEnd());
    if (rows.length <= 5) return rows;
    const visible = rows.slice(0, 5);
    const last = Array.from(visible[4]);
    while (last.length && ctx.measureText(last.join('') + '…').width > maxWidth) last.pop();
    visible[4] = last.join('') + '…';
    return visible;
  }

  function overlapArea(rect, obstacle) {
    const width = Math.min(rect.x + rect.width, obstacle.x + obstacle.width) - Math.max(rect.x, obstacle.x);
    const height = Math.min(rect.y + rect.height, obstacle.y + obstacle.height) - Math.max(rect.y, obstacle.y);
    return Math.max(0, width + 4) * Math.max(0, height + 4);
  }

  function prng(seed) {
    return () => {
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
  }

  const random = prng(1276);
  const waterMarks = Array.from({ length: 88 }, () => ({
    x: random(), y: random(), size: 5 + random() * 31,
    glow: random(), phase: random() * TAU,
  }));
  const pondLeaves = [
    [0.07, 0.23, 0.71, -0.2], [0.14, 0.37, 0.27, 0.7],
    [0.09, 0.84, 0.58, -0.7], [0.17, 0.93, 0.26, 1],
    [0.78, 0.17, 0.23, 0.4], [0.91, 0.25, 0.68, -0.9],
    [0.82, 0.73, 0.33, 0.9], [0.94, 0.84, 0.8, 0.2],
    [0.86, 0.92, 0.45, -0.6], [0.33, 0.14, 0.24, 1.1],
  ];

  function ellipse(ctx, x, y, rx, ry, fill, stroke, lineWidth = 1) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, TAU);
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke) {
      ctx.lineWidth = lineWidth;
      ctx.strokeStyle = stroke;
      ctx.stroke();
    }
  }

  function leafOutline(ctx, x, y, rx, ry, angle) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, angle + 0.25, angle + TAU - 0.25);
    ctx.lineTo(x - rx * 0.12, y + ry * 0.05);
    ctx.closePath();
  }

  function paintLeaf(ctx, x, y, rx, ry, angle, top, rim) {
    leafOutline(ctx, x, y, rx, ry, angle);
    ctx.fillStyle = top;
    ctx.fill();
    ctx.lineWidth = 0.65;
    ctx.strokeStyle = rim;
    ctx.stroke();

    ctx.save();
    ctx.clip();
    ctx.strokeStyle = 'rgba(244, 252, 183, .29)';
    ctx.lineWidth = 0.73;
    for (const spread of [-2.32, -1.58, -0.84, 0.8, 1.55, 2.25, Math.PI]) {
      const ray = angle + spread;
      ctx.beginPath();
      ctx.moveTo(x - rx * 0.11, y + ry * 0.04);
      ctx.quadraticCurveTo(
        x + Math.cos(ray - 0.16) * rx * 0.52, y + Math.sin(ray - 0.16) * ry * 0.43,
        x + Math.cos(ray) * rx * 0.93, y + Math.sin(ray) * ry * 0.93,
      );
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawBlossom(ctx, x, y, size) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(size, size);
    ellipse(ctx, 0, 4, 12, 5, 'rgba(40, 103, 86, .15)');
    for (const [offsetX, offsetY, turn, color] of [
      [-6, 0, -1.06, '#f6c5ac'], [6, 0, 1.06, '#f6c5ac'],
      [-4, -3, -0.48, '#ffe0c4'], [4, -3, 0.48, '#ffe0c4'],
      [0, -5, 0, '#fff0cf'],
    ]) {
      ctx.save();
      ctx.translate(offsetX, offsetY);
      ctx.rotate(turn);
      ellipse(ctx, 0, 0, 3.7, 7, color);
      ctx.restore();
    }
    ellipse(ctx, 0, 2, 4, 2.5, '#f0bf6e');
    ctx.restore();
  }

  const PAD_ORNAMENTS = [
    {
      rim: '#bfe9cb',
      draw(ctx) {
        for (const [x, y, size] of [[-3, -2, 3.8], [4, -1, 2.3], [1, 4, 1.7]]) {
          ellipse(ctx, x + 0.5, y + 0.7, size, size * 0.72, 'rgba(37, 98, 74, .36)');
          ellipse(ctx, x, y, size, size * 0.69, '#d7f5d9', '#a4d9c6', 0.55);
          ellipse(ctx, x - size * 0.31, y - size * 0.22, size * 0.35, size * 0.18, '#fffdeb');
        }
      },
    },
    {
      rim: '#e8d8ad',
      draw(ctx) {
        drawBlossom(ctx, 0, 2, 0.68);
      },
    },
    {
      rim: '#d8dace',
      draw(ctx) {
        ellipse(ctx, 1, 2, 7.2, 3.5, 'rgba(39, 72, 57, .21)');
        ellipse(ctx, 3.2, 1.6, 4.1, 2.8, '#998c8c', '#c4b8a9', 0.7);
        ellipse(ctx, -2.4, -1.3, 4.7, 3.3, '#b9aba0', '#e2d1bc', 0.9);
        ellipse(ctx, -3.8, -2.5, 1.55, 0.65, '#eadbc6');
      },
    },
    {
      rim: '#d9eab0',
      draw(ctx) {
        ctx.beginPath();
        ctx.moveTo(-4, 3.5);
        ctx.quadraticCurveTo(-0.8, 0.5, 4.7, -4.8);
        ctx.strokeStyle = '#367958';
        ctx.lineWidth = 1.15;
        ctx.stroke();
        ellipse(ctx, 1, -2.2, 3.5, 2.6, '#cce797', '#548d61', 0.6);
        ellipse(ctx, 4.1, 0.5, 3.4, 2.3, '#a7db8c', '#548d61', 0.6);
        ellipse(ctx, -2.1, 1.9, 2.05, 1.3, '#e2efa6');
      },
    },
    {
      rim: '#e7dfaa',
      draw(ctx) {
        for (const [x, y, size] of [[-5, 1, 1.4], [-2, -4, 1.15], [1, 1, 2.7], [5, -1, 1.5], [5, 3, 1.05], [-2, 4, 0.9]]) {
          ellipse(ctx, x, y, size, size * 0.76, '#ffe49a', '#b79853', 0.5);
          ellipse(ctx, x - size * 0.28, y - size * 0.27, size * 0.3, size * 0.21, '#fff6c1');
        }
      },
    },
    {
      rim: '#eed3a7',
      draw(ctx) {
        ellipse(ctx, 0.8, 2.3, 6.6, 3.4, 'rgba(62, 77, 54, .24)');
        ellipse(ctx, -4.2, -0.3, 2.55, 2.55, '#453d3e');
        ellipse(ctx, 1.2, 0, 5.4, 3.85, '#e88869', '#a95b63', 0.8);
        for (const [x, y] of [[-0.7, -1.7], [1, 1.65], [3.6, -0.4]]) {
          ellipse(ctx, x, y, 0.92, 0.82, '#573f48');
        }
        ellipse(ctx, 1.8, -2.2, 1.25, 0.42, '#ffb797');
      },
    },
  ];

  function makeOrnament(excluded = []) {
    const next = prng(Math.floor(Math.random() * 4294967296));
    const options = PAD_ORNAMENTS.filter(ornament => !excluded.includes(ornament));
    return {
      style: options[Math.floor(next() * options.length)],
      x: mix(26.5, 28.5, next()),
      y: mix(10, 12, next()) * (next() < 0.5 ? -1 : 1),
      turn: mix(-0.35, 0.35, next()),
      size: mix(0.9, 1.15, next()),
    };
  }

  function drawOrnament(ctx, ornament, leafAngle) {
    ctx.save();
    leafOutline(ctx, 0, 0, RADIUS_X, RADIUS_Y, leafAngle);
    ctx.clip();
    ctx.beginPath();
    ctx.rect(RADIUS_X * CENTER_RADIUS + 1, -RADIUS_Y, RADIUS_X, RADIUS_Y * 2);
    ctx.clip();
    ctx.translate(ornament.x, ornament.y);
    ctx.rotate(ornament.turn);
    ctx.scale(ornament.size, ornament.size);
    ornament.style.draw(ctx);
    ctx.restore();
  }

  class FrogJump {
    static palettes = palettes;

    constructor(canvas, options = {}) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.palette = palettes[options.palette] ?? palettes.lotus;
      this.onScore = options.onScore ?? (() => {});
      this.onState = options.onState ?? (() => {});
      this.onCharge = options.onCharge ?? (() => {});
      this.onLanding = options.onLanding ?? (() => {});
      this.endless = false;
      this.active = true;
      this.best = 0;
      this.frame = null;
      this.previousTime = null;
      this.sceneTime = 0;
      this.width = 0;
      this.height = 0;
      this.ratio = 1;
      this.sprite = new Image();
      this.sprite.onload = () => this.draw();
      this.sprite.src = 'assets/frog.webp';
      this.animate = this.animate.bind(this);
      this.resize = this.resize.bind(this);
      this.reset();
      if (typeof ResizeObserver !== 'undefined') {
        this.observer = new ResizeObserver(this.resize);
        this.observer.observe(canvas);
      } else {
        window.addEventListener('resize', this.resize);
      }
      this.resize();
    }

    scheduleFrame() {
      if (this.active && !this.paused && this.frame === null) {
        this.frame = requestAnimationFrame(this.animate);
      }
    }

    reset() {
      this.stats = {
        attempts: 0, hits: 0, centerHits: 0, edgeHits: 0, misses: 0,
        precisionTotal: 0, peakPrecision: 0,
      };
      this.paused = false;
      this.previousTime = null;
      this.scheduleFrame();
      this.currentPad = { x: 0, y: 0, rx: RADIUS_X, ry: RADIUS_Y, ornament: makeOrnament() };
      this.branches = [];
      this.branchDesigns = new Map();
      this.selectedBranch = null;
      this.aim = null;
      this.score = 0;
      this.chargeStarted = null;
      this.charge = -1;
      this.squash = 0;
      this.flight = null;
      this.landing = 0;
      this.splash = null;
      this.recoveryFade = 0;
      this.feedback = null;
      this.ripples = [];
      this.frog = { x: 0, y: 0, lift: 0 };
      this.camera = { x: 0, y: 0 };
      this.changeState('ready');
      this.onScore(this.score, this.best);
      this.updateCharge(0);
      this.draw();
    }

    setPalette(name) {
      if (!Object.hasOwn(palettes, name)) return;
      this.palette = palettes[name];
      if (this.active) this.draw();
    }

    setEndless(enabled) {
      this.endless = Boolean(enabled);
      this.draw();
    }

    setBranches(list, { clearLandingFeedback = false } = {}) {
      if (!Array.isArray(list) || this.flight || this.splash || this.chargeStarted !== null) return false;
      const layout = BRANCH_LAYOUTS[this.score % BRANCH_LAYOUTS.length];
      const [minSize, maxSize] = PAD_SIZE_BANDS[Math.min(this.score, PAD_SIZE_BANDS.length - 1)];
      const branches = [];
      for (const candidate of list) {
        if (!candidate || candidate.id == null || !Object.hasOwn(layout, candidate.direction) ||
          branches.some(branch => branch.id === candidate.id || branch.direction === candidate.direction)) continue;
        const { id, label, direction } = candidate;
        const [dx, dy] = layout[direction];
        if (!this.branchDesigns.has(direction)) {
          const used = [
            this.currentPad.ornament.style,
            ...Array.from(this.branchDesigns.values(), design => design.ornament.style),
          ];
          this.branchDesigns.set(direction, {
            size: mix(minSize, maxSize, Math.random()),
            ornament: makeOrnament(used),
          });
        }
        const { size, ornament } = this.branchDesigns.get(direction);
        branches.push({
          id, label, direction,
          x: this.currentPad.x + dx, y: this.currentPad.y + dy,
          rx: RADIUS_X * size, ry: RADIUS_Y * size, ornament,
        });
      }
      this.branches = branches;
      this.selectedBranch = null;
      this.aim = null;
      if (clearLandingFeedback) {
        this.feedback = null;
        this.ripples = [];
      }
      // Frame the entire choice before the story fades out. Keep this view
      // still while aiming, charging and retrying the same set of leaves.
      this.frameCamera(this.endless ? 0 : 1);
      this.draw();
      return true;
    }

    selectBranch(id) {
      if (!this.endless || this.paused || this.flight || this.splash || this.chargeStarted !== null) return false;
      const branch = this.branches.find(option => option.id === id);
      if (!branch && id !== null) return false;
      this.selectedBranch = branch ?? null;
      this.draw();
      return true;
    }

    setAim(degrees) {
      if (this.endless) return null;
      if (this.paused || this.flight || this.splash) return this.selectedBranch?.id ?? null;
      if (degrees === null && this.chargeStarted === null) {
        this.aim = null;
        this.selectedBranch = null;
      } else if (Number.isFinite(degrees) && this.branches.length) {
        const radians = clamp(degrees, -80, 80) * Math.PI / 180;
        this.aim = { x: Math.sin(radians), y: -Math.cos(radians) };
        this.selectedBranch = this.alignedBranch();
      }
      // Pointer events may arrive several times between two display frames.
      // animate() draws the latest angle together with the rest of the pond.
      return this.selectedBranch?.id ?? null;
    }

    alignedBranch() {
      const { aim, frog } = this;
      let branch = null;
      let bestRadius = 1;
      for (const pad of this.branches) {
        const dx = aim.x / pad.rx;
        const dy = aim.y / pad.ry;
        const x = (frog.x - pad.x) / pad.rx;
        const y = (frog.y - pad.y) / pad.ry;
        const distance = clamp(-(x * dx + y * dy) / (dx * dx + dy * dy), MIN_DISTANCE, MAX_DISTANCE);
        const radius = Math.hypot(x + dx * distance, y + dy * distance);
        if (radius <= bestRadius) {
          bestRadius = radius;
          branch = pad;
        }
      }
      return branch;
    }

    getStats() {
      return { ...this.stats };
    }

    pause() {
      if (this.paused) return;
      this.paused = true;
      cancelAnimationFrame(this.frame);
      this.frame = null;
      this.cancel();
    }

    resume() {
      if (!this.paused) return;
      this.paused = false;
      this.previousTime = null;
      this.scheduleFrame();
    }

    setActive(active) {
      if (this.active === active) return;
      this.active = active;
      this.previousTime = null;
      if (active) {
        this.resize();
        this.scheduleFrame();
      } else {
        this.cancel();
        cancelAnimationFrame(this.frame);
        this.frame = null;
      }
    }

    press() {
      const canAim = this.endless ? this.selectedBranch : this.aim && this.branches.length;
      if (!this.active || this.paused || this.flight || this.splash ||
        !canAim || this.chargeStarted !== null) return false;
      this.chargeStarted = performance.now();
      this.updateCharge(0);
      if (this.state === 'ready') this.changeState('playing');
      return true;
    }

    release() {
      if (!this.active || this.chargeStarted === null) return false;
      const power = this.readPower(performance.now());
      const destination = this.predictedLanding(power);
      const { pad, radius } = this.landingAt(destination);
      const quality = landingQuality(radius);
      const precision = quality === 'miss' ? 0 : Math.round(100 - 35 * radius);
      const { x, y } = this.frog;
      const branch = quality === 'miss'
        ? this.selectedBranch ?? (radius <= 1.5 ? pad : null)
        : pad;
      this.chargeStarted = null;
      this.updateCharge(0);
      this.flight = {
        start: { x, y }, end: destination, branch, quality, precision, elapsed: 0,
        duration: mix(380, 620, power),
        height: mix(34, 92, power) - Math.max(0, Math.abs(destination.y - y) - 100) * 0.19,
      };
      return true;
    }

    cancel() {
      this.chargeStarted = null;
      this.updateCharge(0);
      this.draw();
    }

    destroy() {
      this.setActive(false);
      this.observer?.disconnect();
      window.removeEventListener('resize', this.resize);
      this.sprite.onload = null;
    }

    readPower(now) {
      if (this.chargeStarted === null) return 0;
      const time = clamp((now - this.chargeStarted) / CHARGE_DURATION, 0, 1);
      return 0.22 * time + 0.78 * time ** 1.65;
    }

    updateCharge(power) {
      this.power = power;
      const amount = Math.round(power * 100);
      if (amount === this.charge) return;
      this.charge = amount;
      this.onCharge(amount);
    }

    changeState(state) {
      this.state = state;
      this.onState(state);
    }

    predictedLanding(power) {
      const current = this.frog;
      const distance = mix(MIN_DISTANCE, MAX_DISTANCE, power);
      if (!this.endless) {
        return { x: current.x + this.aim.x * distance, y: current.y + this.aim.y * distance };
      }
      const next = this.selectedBranch;
      const dx = next.x - current.x;
      const dy = next.y - current.y;
      const progress = distance / Math.hypot(dx, dy);
      return { x: current.x + dx * progress, y: current.y + dy * progress };
    }

    landingAt(point) {
      const candidates = this.endless ? [this.selectedBranch] : this.branches;
      let pad = null;
      let radius = Infinity;
      for (const branch of candidates) {
        if (!branch) continue;
        const normalized = Math.hypot((point.x - branch.x) / branch.rx, (point.y - branch.y) / branch.ry);
        if (normalized < radius) {
          radius = normalized;
          pad = branch;
        }
      }
      return { pad, radius };
    }

    resize() {
      const { width, height } = this.canvas.getBoundingClientRect();
      if (!width || !height) return;
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      if (width === this.width && height === this.height && ratio === this.ratio) return;
      this.width = width;
      this.height = height;
      this.ratio = ratio;
      this.canvas.width = Math.round(width * ratio);
      this.canvas.height = Math.round(height * ratio);
      this.frameCamera(this.endless || !this.branches.length ? 0 : 1);
      this.draw();
    }

    animate(now) {
      this.frame = null;
      if (!this.active || this.paused) return;
      const elapsed = this.previousTime === null ? 0 : Math.min(48, now - this.previousTime);
      this.previousTime = now;
      this.sceneTime += elapsed;
      this.update(elapsed, now);
      this.draw();
      this.scheduleFrame();
    }

    update(elapsed, now) {
      if (this.chargeStarted !== null) this.updateCharge(this.readPower(now));
      const squashTarget = Math.sin(Math.sqrt(this.power) * Math.PI / 2);
      this.squash = mix(this.squash, squashTarget, 1 - Math.exp(-elapsed / 68));
      this.landing = Math.max(0, this.landing - elapsed);
      this.recoveryFade = Math.max(0, this.recoveryFade - elapsed);
      this.ripples = this.ripples.filter(ripple => {
        ripple.age += elapsed;
        return ripple.age < ripple.duration;
      });
      if (this.feedback) {
        this.feedback.age += elapsed;
        if (this.feedback.age >= FEEDBACK_DURATION) this.feedback = null;
      }
      if (this.splash) {
        this.splash.age += elapsed;
        if (this.splash.age >= RECOVERY_DELAY) {
          this.frog = { ...this.splash.start, lift: 0 };
          this.splash = null;
          this.recoveryFade = RECOVERY_FADE;
          this.landing = 190;
          this.changeState('playing');
        }
      }

      if (this.flight) {
        const flight = this.flight;
        flight.elapsed += elapsed;
        const time = clamp(flight.elapsed / flight.duration, 0, 1);
        this.frog.x = mix(flight.start.x, flight.end.x, time);
        this.frog.y = mix(flight.start.y, flight.end.y, time);
        this.frog.lift = flight.height * 4 * time * (1 - time);
        if (time === 1) this.finishFlight(flight);
      }

      if (this.endless || !this.branches.length) this.frameCamera(1 - Math.exp(-elapsed / 155));
    }

    sceneScale() {
      return Math.min(this.width / 475, this.height / 320);
    }

    frameCamera(amount) {
      const scale = this.sceneScale();
      if (scale === 0) return;
      const viewWidth = this.width / scale;
      const viewHeight = this.height / scale;
      const positions = [this.currentPad, ...this.branches];
      const left = Math.min(...positions.map(pad => pad.x - pad.rx));
      const right = Math.max(...positions.map(pad => pad.x + pad.rx));
      const top = Math.min(...positions.map(pad => pad.y - pad.ry));
      // Keep the whole choice visible during the pan to the landed leaf.
      this.camera.x = clamp(
        mix(this.camera.x, (left + right) / 2, amount),
        right + 12 - viewWidth / 2,
        left - 12 + viewWidth / 2,
      );
      this.camera.y = clamp(
        mix(this.camera.y, this.currentPad.y, amount),
        this.currentPad.y + this.currentPad.ry + 18 - viewHeight * 0.31,
        top - 18 + viewHeight * 0.69,
      );
    }

    finishFlight(flight) {
      const { branch, quality, precision, end: { x, y } } = flight;
      const name = branch?.label ?? '';
      const hit = quality !== 'miss';
      this.flight = null;
      this.stats.attempts += 1;
      this.stats.precisionTotal += precision;
      this.stats.peakPrecision = Math.max(this.stats.peakPrecision, precision);
      this.feedback = { x, y, quality, precision, name, age: 0 };
      if (hit) {
        this.score += 1;
        this.stats.hits += 1;
        this.stats[quality === 'center' ? 'centerHits' : 'edgeHits'] += 1;
        this.best = Math.max(this.best, this.score);
        this.landing = 265;
        const { rx, ry, ornament } = branch;
        this.currentPad = { x: branch.x, y: branch.y, rx, ry, ornament };
        this.branches = [];
        this.branchDesigns.clear();
        this.selectedBranch = null;
        this.aim = null;
        this.ripples.push({ x, y, age: 0, duration: 670, size: 1 });
        this.onScore(this.score, this.best);
      } else {
        this.stats.misses += 1;
        this.splash = { x, y, start: flight.start, age: 0 };
        this.ripples.push({ x, y, age: 0, duration: 910, size: 1.45 });
        this.changeState('retrying');
      }
      this.onLanding({ hit, quality, precision, branchId: branch?.id ?? null, name, score: this.score, x, y });
    }

    draw() {
      if (!this.ctx || !this.width || !this.height) return;
      const { ctx, width, height, ratio } = this;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      this.drawPond();

      const scale = this.sceneScale();
      ctx.save();
      ctx.translate(width / 2, height * 0.69);
      ctx.scale(scale, scale);
      ctx.translate(-this.camera.x, -this.camera.y);

      for (const branch of this.branches) this.drawPad(branch);
      this.drawPad(this.currentPad);
      this.drawRipples();
      if (this.chargeStarted !== null) this.drawAim();
      else if (!this.endless && this.aim && !this.flight && !this.splash) this.drawDirectionGuide();
      if (!this.endless && this.branches.length) {
        const labelOpacity = this.flight ? 1 - this.flight.elapsed / 135
          : this.splash ? (this.splash.age - 200) / 220 : 1;
        if (labelOpacity > 0) this.drawBranchLabels(scale, Math.min(labelOpacity, 1));
      }
      if (this.splash) {
        this.drawSplash();
      } else {
        this.drawFrog();
      }
      if (this.feedback) this.drawFeedback(scale);
      ctx.restore();
    }

    drawPond() {
      const { ctx, width, height, palette } = this;
      const time = this.sceneTime / 1000;
      const pond = ctx.createLinearGradient(0, 0, width * 0.94, height);
      pond.addColorStop(0, palette.water[0]);
      pond.addColorStop(0.45, palette.water[1]);
      pond.addColorStop(1, palette.water[2]);
      ctx.fillStyle = pond;
      ctx.fillRect(0, 0, width, height);

      const sunlight = ctx.createRadialGradient(width * 0.24, height * 0.03, 0, width * 0.24, height * 0.03, Math.max(width * 0.58, height));
      sunlight.addColorStop(0, palette.sun + 'd1');
      sunlight.addColorStop(0.62, palette.sun + '21');
      sunlight.addColorStop(1, palette.sun + '00');
      ctx.fillStyle = sunlight;
      ctx.fillRect(0, 0, width, height);

      ctx.lineCap = 'round';
      for (const mark of waterMarks) {
        const x = mark.x * width;
        const y = mark.y * height;
        const wave = (Math.sin(time * 0.95 + mark.phase) + 1) / 2;
        const alpha = 0.095 + wave * 0.18 * mark.glow;
        if (mark.glow > 0.77) {
          if (palette === palettes.night) {
            const glint = 1 + 3 * wave;
            ellipse(ctx, x, y, 2 * glint, 2 * glint, '#a3dfff19');
            ellipse(ctx, x, y, 0.8, glint, '#e2fdffb0');
          }
          ellipse(ctx, x, y, 1.8 + mark.size * 0.045, 1, `rgba(255, 255, 230, ${alpha * 1.9})`);
          continue;
        }
        ctx.beginPath();
        ctx.moveTo(x - mark.size * 0.5, y);
        ctx.quadraticCurveTo(x, y - wave * 3.5, x + mark.size * 0.5, y);
        ctx.lineWidth = mark.glow > 0.4 ? 1.45 : 0.75;
        ctx.strokeStyle = `rgba(255, 255, 232, ${alpha})`;
        ctx.stroke();
      }

      const detailScale = clamp(Math.min(width / 550, height / 300), 0.64, 1.55);
      for (const [index, [x, y, size, angle]] of pondLeaves.entries()) {
        const leafSize = size * detailScale;
        const left = width * x + Math.sin(time * 0.38 + index) * 2;
        const top = height * y + Math.sin(time * 0.66 + index) * 2;
        ellipse(ctx, left, top + 3, 42 * leafSize, 20 * leafSize, null, 'rgba(235, 252, 222, .34)');
        ellipse(ctx, left + 1, top + 3, 30 * leafSize, 14 * leafSize, palette.label + '21');
        paintLeaf(ctx, left, top, 35 * leafSize, 17 * leafSize, angle, palette.distant + '6e', palette.outline + '7a');
        if (index % 4 === 0 || index === 8) {
          drawBlossom(ctx, left - 8 * leafSize, top, leafSize * 0.78);
        }
      }
    }

    drawPad(pad) {
      const { ctx, palette } = this;
      const current = pad === this.currentPad;
      const selected = pad === this.selectedBranch;
      const bend = current ? this.landing / 68 : 0;
      const angle = pad.x < 0 ? -0.1 : 0.1;

      ctx.save();
      ctx.translate(pad.x, pad.y + bend);
      ctx.scale(pad.rx / RADIUS_X, pad.ry / RADIUS_Y);
      ellipse(ctx, 0, 17, RADIUS_X + 15, RADIUS_Y + 3, palette.label + '20');
      ellipse(ctx, 0, 17, RADIUS_X + 20, RADIUS_Y + 5, null, 'rgba(241, 253, 224, .26)', 1);
      leafOutline(ctx, 0, 8, RADIUS_X, RADIUS_Y, angle);
      const edge = ctx.createLinearGradient(-RADIUS_X, 0, RADIUS_X, 24);
      edge.addColorStop(0, palette.edge[0]);
      edge.addColorStop(0.5, palette.edge[1]);
      edge.addColorStop(1, palette.edge[2]);
      ctx.fillStyle = edge;
      ctx.fill();

      const surface = ctx.createLinearGradient(-31, -20, 21, 25);
      surface.addColorStop(0, selected ? '#fff7a7' : palette.leaf[0]);
      surface.addColorStop(0.58, selected ? '#eac55f' : palette.leaf[1]);
      surface.addColorStop(1, selected ? '#bf8737' : palette.leaf[2]);
      const rim = palette === palettes.lotus ? pad.ornament.style.rim : palette.outline;
      paintLeaf(ctx, 0, 0, RADIUS_X, RADIUS_Y, angle, surface, selected ? '#fff8d0' : rim);

      ellipse(ctx, -21, -10, 2.1, 1.1, 'rgba(255,255,215,.65)');
      ellipse(ctx, -16, -13, 1.15, 0.75, 'rgba(255,255,215,.48)');
      ellipse(ctx, 17, 13, 1.1, 0.68, 'rgba(255,255,215,.45)');
      drawOrnament(ctx, pad.ornament, angle);
      if (!current && selected) this.drawTarget(0, 0);
      ctx.restore();
    }

    drawTarget(x, y) {
      const { ctx } = this;
      const wave = (Math.sin(this.sceneTime / 280) + 1) / 2;
      ellipse(ctx, x, y, RADIUS_X * CENTER_RADIUS, RADIUS_Y * CENTER_RADIUS,
        'rgba(253, 252, 207, .13)', 'rgba(255, 253, 220, .94)', 1.45);
      ellipse(ctx, x, y - 0.5, 3, 1.6, '#fff3a9');
      ctx.beginPath();
      ctx.moveTo(x, y - 30 - wave * 3);
      ctx.lineTo(x + 3, y - 25 - wave * 3);
      ctx.lineTo(x, y - 20 - wave * 3);
      ctx.lineTo(x - 3, y - 25 - wave * 3);
      ctx.closePath();
      ctx.fillStyle = '#fff7ce';
      ctx.fill();
    }

    drawDirectionGuide() {
      const { ctx, frog, aim } = this;
      const distance = 64;
      const x = frog.x + aim.x * distance;
      const y = frog.y + aim.y * distance;
      ctx.save();
      ctx.strokeStyle = 'rgba(40, 90, 66, .6)';
      ctx.lineWidth = 4;
      ctx.setLineDash([7, 5]);
      ctx.beginPath();
      ctx.moveTo(frog.x + aim.x * 12, frog.y + aim.y * 12);
      ctx.lineTo(x, y);
      ctx.stroke();
      ctx.strokeStyle = '#fff7d2';
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.moveTo(x - aim.x * 11 - aim.y * 4, y - aim.y * 11 + aim.x * 4);
      ctx.lineTo(x, y);
      ctx.lineTo(x - aim.x * 11 + aim.y * 4, y - aim.y * 11 - aim.x * 4);
      ctx.stroke();
      ctx.restore();
    }

    drawAim() {
      const { ctx } = this;
      const { power } = this;
      const target = this.predictedLanding(power);
      const distance = Math.hypot(target.x - this.frog.x, target.y - this.frog.y);
      const amount = Math.floor(distance / (this.endless ? 15 : 10));
      for (let index = 2; index < amount; index += 1) {
        const step = index / amount;
        const x = mix(this.frog.x, target.x, step);
        const y = mix(this.frog.y, target.y, step) - Math.sin(Math.PI * step) * (12 + power * 42);
        if (!this.endless && Math.hypot(x - this.frog.x, y - this.frog.y) > 68) break;
        ellipse(ctx, x, y, 1.8, 1.65, 'rgba(255, 250, 218, .72)');
      }
      const { pad, radius } = this.landingAt(target);
      const quality = landingQuality(radius);
      const marker = { center: '#fcffe6', edge: '#fff0ae', miss: '#ffe6d6' }[quality];
      const guideScale = Math.max(0.72, (pad?.rx ?? RADIUS_X) / RADIUS_X);
      ellipse(ctx, target.x, target.y, 7 * guideScale, 3.8 * guideScale, 'rgba(255, 247, 185, .42)', marker, 1.4);
      ellipse(ctx, target.x, target.y, 2.1 * guideScale, 1.25 * guideScale, marker);
    }

    layoutBranchLabels(scale, lineHeight) {
      const { ctx, width, height, camera } = this;
      const margin = 8;
      const gap = 11;
      const maxWidth = Math.max(24, Math.min(220, width * (width < 500 ? 0.42 : 0.28)));
      const project = (pad) => ({
        x: width / 2 + (pad.x - camera.x) * scale,
        y: height * 0.69 + (pad.y - camera.y) * scale,
        rx: pad.rx * scale,
        ry: pad.ry * scale,
      });
      const pads = this.branches.map(project);
      const current = project(this.currentPad);
      const obstacles = pads.map(({ x, y, rx, ry }) => ({
        x: x - rx, y: y - ry - 2, width: rx * 2, height: ry * 2 + 4,
      }));
      obstacles.push({
        x: current.x - 29 * scale, y: current.y - 68 * scale,
        width: 75 * scale, height: (68 + this.currentPad.ry) * scale,
      });

      const calls = [];
      for (const [index, branch] of this.branches.entries()) {
        const rows = wrapOptionText(ctx, branch.label, maxWidth - 18);
        if (!rows.length) continue;
        const w = Math.max(34, Math.ceil(Math.max(...rows.map(row => ctx.measureText(row).width))) + 18);
        const h = rows.length * lineHeight + 12;
        const pad = pads[index];
        const left = pad.x - pad.rx - gap - w;
        const right = pad.x + pad.rx + gap;
        const above = pad.y - Math.max(pad.ry + gap, pad.ry * 1.5 + 4) - h;
        const below = pad.y + pad.ry + gap;
        const options = [
          [pad.x < width / 2 ? left : right, pad.y - h / 2],
          [pad.x - w / 2, above], [pad.x - w / 2, below],
          [pad.x < width / 2 ? right : left, pad.y - h / 2],
          [pad.x - w, above], [pad.x, above], [pad.x - w, below], [pad.x, below],
          [pad.x - w / 2, above - 32], [pad.x - w / 2, below + 32],
          [pad.x - w / 2, margin], [pad.x - w / 2, height - margin - h],
        ];
        for (const { rect } of calls) {
          options.push([rect.x - w - gap, above], [rect.x + rect.width + gap, above],
            [pad.x - w / 2, rect.y - h - gap], [pad.x - w / 2, rect.y + rect.height + gap]);
        }
        let rect;
        let bestCost = Infinity;
        for (const [px, py] of options) {
          const x = Math.round(clamp(px, margin, Math.max(margin, width - w - margin)));
          const y = Math.round(clamp(py, margin, Math.max(margin, height - h - margin)));
          const candidate = { x, y, width: w, height: h };
          const distance = Math.hypot(x + w / 2 - pad.x, y + h / 2 - pad.y);
          const collisions = obstacles.reduce((total, obstacle) => total + overlapArea(candidate, obstacle), 0);
          const cost = collisions * 8 + distance + (y > pad.y ? 9 : 0);
          if (cost >= bestCost) continue;
          bestCost = cost;
          rect = candidate;
        }
        obstacles.push(rect);
        calls.push({ pad, rect, rows, branch });
      }
      return calls;
    }

    drawBranchLabels(scale, opacity) {
      const { ctx, width, height, ratio, branches } = this;
      const fontSize = width < 500 ? 14 : 15;
      const lineHeight = fontSize + 4;
      ctx.save();
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      ctx.globalAlpha = opacity;
      ctx.font = `700 ${fontSize}px "Microsoft YaHei", "PingFang SC", sans-serif`;
      // Cache positions as well as text. Tied candidates must never swap
      // sides between frames, even if the aim or highlight changes.
      const cache = this.labelCache;
      if (cache?.branches !== branches || cache.width !== width || cache.height !== height || cache.ratio !== ratio) {
        this.labelCache = { branches, width, height, ratio, calls: this.layoutBranchLabels(scale, lineHeight) };
      }
      const { calls } = this.labelCache;
      for (const { pad, rect, branch } of calls) {
        const selected = branch === this.selectedBranch;
        const x = clamp(pad.x, rect.x + 5, rect.x + rect.width - 5);
        const y = clamp(pad.y, rect.y + 4, rect.y + rect.height - 4);
        const offsetX = x - pad.x;
        const offsetY = y - pad.y;
        const radius = Math.hypot(offsetX / pad.rx, offsetY / pad.ry);
        if (radius <= 1) continue;
        ctx.strokeStyle = selected ? '#fff2b1' : this.palette.label + 'b8';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(pad.x + offsetX / radius, pad.y + offsetY / radius);
        ctx.lineTo(x, y);
        ctx.stroke();
      }
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (const { rect, rows, branch } of calls) {
        const selected = branch === this.selectedBranch;
        ctx.beginPath();
        ctx.roundRect(rect.x, rect.y, rect.width, rect.height, 9);
        ctx.fillStyle = selected ? '#fff0b9' : this.palette.label;
        ctx.fill();
        ctx.strokeStyle = selected ? '#a27736' : this.palette.outline;
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.fillStyle = selected ? '#283e2d' : '#fffbed';
        for (const [index, row] of rows.entries()) {
          ctx.fillText(row, rect.x + rect.width / 2, rect.y + 6 + lineHeight * (index + 0.5));
        }
      }
      ctx.restore();
    }

    drawFeedback(scale) {
      const { ctx, feedback, camera } = this;
      const { age, quality, precision, name } = feedback;
      const missed = quality === 'miss';
      const label = { center: '中心命中', edge: '擦边落地', miss: '落水，原地重跳' }[quality];
      const characters = Array.from(String(name ?? ''));
      const title = characters.length > 10 ? `${characters.slice(0, 10).join('')}…` : characters.join('');
      const details = `${precision} 分 · ${label}`;
      const text = this.endless || missed || !title ? details : `${title} · ${details}`;
      ctx.save();
      ctx.font = '700 15px "Microsoft YaHei", "PingFang SC", sans-serif';
      const width = ctx.measureText(text).width + 30;
      const height = 34;
      const fade = Math.min(age / 90, (FEEDBACK_DURATION - age) / 250, 1);
      const jump = Math.sin(Math.min(1, age / 330) * Math.PI) * 9;
      const left = camera.x - this.width / (2 * scale);
      const right = left + this.width / scale;
      const top = camera.y - this.height * 0.69 / scale;
      const x = clamp(feedback.x, left + width / 2 + 8, right - width / 2 - 8);
      const y = Math.max(top + height / 2 + 8, feedback.y - (missed ? 34 : 79) - jump - age / 68);
      const ink = { center: '#214f38', edge: '#6e501d', miss: '#754738' }[quality];
      const fill = { center: '#fffde6', edge: '#fff2c7', miss: '#fff0e5' }[quality];
      ctx.globalAlpha = fade;
      ctx.translate(x, y);
      ctx.beginPath();
      ctx.roundRect(-width / 2, -height / 2, width, height, 17);
      ctx.fillStyle = fill;
      ctx.shadowColor = 'rgba(36, 77, 49, .19)';
      ctx.shadowBlur = 9;
      ctx.shadowOffsetY = 3;
      ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.fillStyle = ink;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, 0, 0);
      ctx.restore();
    }

    drawFrog() {
      const { ctx, frog, flight, squash } = this;
      const compression = this.landing / 265;
      const airborne = Boolean(flight);
      const stretch = airborne ? Math.sin(Math.PI * clamp(flight.elapsed / (flight.duration * 0.36), 0, 1)) : 0;
      const time = this.sceneTime / 500;
      ellipse(ctx, frog.x, frog.y + 1.5, 21 + squash * 11 - (airborne ? 4 : 0), 7,
        `rgba(30, 66, 45, ${airborne ? 0.13 : 0.24})`);
      ctx.save();
      ctx.translate(frog.x, frog.y - frog.lift);
      if (airborne) ctx.rotate(clamp((flight.end.x - flight.start.x) * 0.001, -0.09, 0.09));
      ctx.globalAlpha = 1 - 0.45 * this.recoveryFade / RECOVERY_FADE;
      ctx.scale(
        1 + squash * 0.68 + compression * 0.12 - stretch * 0.10,
        1 - squash * 0.57 - compression * 0.19 + stretch * 0.20,
      );
      const spriteHeight = 69 + Math.sin(time) * (airborne ? 0 : 0.9);
      if (this.sprite.complete && this.sprite.naturalWidth) {
        const spriteWidth = spriteHeight * this.sprite.naturalWidth / this.sprite.naturalHeight;
        ctx.drawImage(this.sprite, -spriteWidth * 0.43, -spriteHeight - 1, spriteWidth, spriteHeight);
      } else {
        this.drawFallbackFrog();
      }
      ctx.restore();
    }

    drawFallbackFrog() {
      const { ctx } = this;
      const yellow = ctx.createLinearGradient(0, -62, 16, 0);
      yellow.addColorStop(0, '#ffe782');
      yellow.addColorStop(1, '#df9b2f');
      ellipse(ctx, -11, -4, 15, 5, '#d39535');
      ellipse(ctx, 14, -4, 15, 5, '#d39535');
      ellipse(ctx, 0, -23, 26, 22, yellow);
      ellipse(ctx, 0, -15, 17, 13, '#ffe6a1');
      ellipse(ctx, 0, -42, 23, 21, yellow);
      for (const x of [-12, 12]) {
        ellipse(ctx, x, -48, 7, 8, '#85a45f');
        ellipse(ctx, x + 0.5, -48, 4.1, 5.1, '#243728');
        ellipse(ctx, x - 1, -50, 1.2, 1.4, '#fff7d9');
      }
      ctx.beginPath();
      ctx.moveTo(-5, -34);
      ctx.quadraticCurveTo(0, -30, 7, -34);
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = '#99632d';
      ctx.stroke();
    }

    drawRipples() {
      const { ctx } = this;
      for (const ripple of this.ripples) {
        const time = ripple.age / ripple.duration;
        const size = ripple.size * (12 + time * 51);
        ellipse(ctx, ripple.x, ripple.y + 7, size, size * 0.39, null, `rgba(250, 254, 226, ${0.63 * (1 - time)})`, 1.7);
        ellipse(ctx, ripple.x, ripple.y + 7, size * 0.78, size * 0.3, null, `rgba(242, 253, 222, ${0.38 * (1 - time)})`);
      }
    }

    drawSplash() {
      const { ctx, splash } = this;
      if (splash.age > 650) return;
      const time = splash.age / 650;
      ctx.save();
      ctx.globalAlpha = 0.85 * (1 - time);
      for (let index = 0; index < 9; index += 1) {
        const angle = index / 9 * TAU;
        const x = splash.x + Math.cos(angle) * time * (40 + index * 2.1);
        const jump = 4 * time * (1 - time) * (17 + index * 2.7);
        const y = splash.y + Math.sin(angle) * time * 19 - jump;
        ellipse(ctx, x, y, 2.25, 3.3, '#f4fadc');
      }
      ctx.restore();
    }
  }

  window.FrogJump = FrogJump;
})();
