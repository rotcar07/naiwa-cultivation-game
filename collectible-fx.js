(() => {
  'use strict';

  const DURATION = 7200;
  const PIXEL_LIMIT = 4_000_000;
  const TAU = 2 * Math.PI;
  const THEMES = {
    plum: { glow: '241, 188, 255', paper: ['#f2d7ff', '#cb9df7', '#9872dc', '#ffd895', '#f8a4c5', '#b4efe3'] },
    moss: { glow: '216, 249, 179', paper: ['#efffd8', '#acca8e', '#6cbba0', '#f8d88a', '#a5e9e0', '#ffd0b8'] },
    amber: { glow: '255, 220, 145', paper: ['#fff0c5', '#ffce6d', '#ee9f67', '#e79f91', '#d6aff8', '#b0ebdc'] },
    blue: { glow: '179, 226, 255', paper: ['#def5ff', '#93d7ff', '#779be9', '#c8aff8', '#ffdd9f', '#9ceadb'] },
    rose: { glow: '255, 192, 219', paper: ['#ffe6ee', '#ffabc6', '#e77b9e', '#ffd8a2', '#cdaef5', '#abe9e0'] },
  };

  const CONSTELLATIONS = [
    [[0.065, 0.29], [0.118, 0.19], [0.205, 0.24], [0.237, 0.13]],
    [[0.768, 0.15], [0.833, 0.22], [0.922, 0.17], [0.958, 0.30]],
    [[0.082, 0.69], [0.144, 0.78], [0.219, 0.70], [0.261, 0.84]],
    [[0.757, 0.78], [0.824, 0.70], [0.893, 0.83], [0.948, 0.74]],
  ];

  const BURSTS = [
    { at: 955, x: 0.5, y: 0.49, count: 34, sparks: 1, speed: 1.1 },
    { at: 1080, x: 0.5, y: 0.49, count: 77, sparks: 0.18, speed: 1.45 },
    { at: 1210, x: 0.22, y: 0.55, count: 27, sparks: 0.24, speed: 0.85 },
    { at: 1260, x: 0.78, y: 0.55, count: 27, sparks: 0.24, speed: 0.85 },
    { at: 1530, x: 0.29, y: 0.21, count: 15, sparks: 0.76, speed: 0.62 },
    { at: 1590, x: 0.71, y: 0.21, count: 15, sparks: 0.76, speed: 0.62 },
  ];

  const clamp = (value, min = 0, max = 1) => Math.max(min, Math.min(max, value));
  const between = (min, max) => min + Math.random() * (max - min);
  const tint = (rgb, alpha) => `rgba(${rgb}, ${alpha})`;

  function glint(ctx, x, y, size, color, alpha) {
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x, y - size);
    ctx.quadraticCurveTo(x + size * 0.15, y - size * 0.15, x + size * 0.76, y);
    ctx.quadraticCurveTo(x + size * 0.15, y + size * 0.15, x, y + size);
    ctx.quadraticCurveTo(x - size * 0.15, y + size * 0.15, x - size * 0.76, y);
    ctx.quadraticCurveTo(x - size * 0.15, y - size * 0.15, x, y - size);
    ctx.fill();
  }

  function createStars(density, colors) {
    return Array.from({ length: Math.round(42 * density) }, (_, index) => ({
      x: between(0.025, 0.975), y: between(0.06, 0.94), size: between(1.4, 4.2),
      phase: between(0, TAU), delay: between(0, 1100), color: colors[index % colors.length],
    }));
  }

  function createParticles(density, colors) {
    return BURSTS.flatMap((burst) => Array.from({ length: Math.round(burst.count * density) }, (_, index) => {
      const angle = (index + between(-0.43, 0.43)) / (burst.count * density) * TAU;
      const speed = burst.speed * between(0.39, 1.23);
      const sparks = Math.random() < burst.sparks;
      const kind = sparks ? 'spark' : Math.random() < 0.28 ? 'diamond' : 'paper';
      return {
        x: burst.x, y: burst.y, born: burst.at + between(0, 150), kind,
        vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - (sparks ? 0 : 0.25),
        size: sparks ? between(1, 2.6) : between(3.1, 6.8),
        life: sparks ? between(0.43, 1.47) : between(2.0, 4.65),
        phase: between(0, TAU), spin: between(-8, 8), roll: between(4, 11),
        color: colors[index % colors.length], bright: colors[(index + 1) % colors.length],
      };
    }));
  }

  class CollectibleFX {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.width = 0;
      this.height = 0;
      this.frame = null;
      this.startedAt = null;
      this.measure = this.measure.bind(this);
      this.tick = this.tick.bind(this);
    }

    play(theme) {
      this.stop();
      if (!this.ctx || window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches) return;
      this.theme = Object.hasOwn(THEMES, theme) ? THEMES[theme] : THEMES.plum;
      this.startedAt = performance.now();
      this.measure();
      if (typeof ResizeObserver === 'function') {
        this.observer = new ResizeObserver(this.measure);
        this.observer.observe(this.canvas);
      } else {
        window.addEventListener('resize', this.measure, { passive: true });
        this.listening = true;
      }
      this.tick(this.startedAt);
    }

    stop() {
      if (this.frame !== null) cancelAnimationFrame(this.frame);
      this.observer?.disconnect();
      this.observer = null;
      if (this.listening) window.removeEventListener('resize', this.measure);
      this.listening = false;
      this.frame = null;
      this.startedAt = null;
      this.stars = null;
      this.particles = null;
      this.width = 0;
      this.height = 0;
      if (this.ctx) {
        this.ctx.resetTransform();
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
      }
    }

    measure() {
      if (this.startedAt === null) return;
      const { width, height } = this.canvas.getBoundingClientRect();
      this.width = width;
      this.height = height;
      if (!width || !height) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(PIXEL_LIMIT / (width * height)));
      const pixelWidth = Math.max(1, Math.floor(width * dpr));
      const pixelHeight = Math.max(1, Math.floor(height * dpr));
      if (this.canvas.width !== pixelWidth) this.canvas.width = pixelWidth;
      if (this.canvas.height !== pixelHeight) this.canvas.height = pixelHeight;
      if (!this.particles) {
        const density = clamp(Math.sqrt(width * height) / 920, 0.64, 1.14);
        this.stars = createStars(density, this.theme.paper);
        this.particles = createParticles(density, this.theme.paper);
      }
    }

    tick(now) {
      if (this.startedAt === null) return;
      this.frame = null;
      const age = Math.max(0, now - this.startedAt);
      if (age >= DURATION) {
        this.stop();
        return;
      }
      if (!this.width || !this.height) this.measure();
      if (this.width && this.height) this.draw(age);
      this.frame = requestAnimationFrame(this.tick);
    }

    draw(age) {
      const { ctx, width, height } = this;
      ctx.setTransform(this.canvas.width / width, 0, 0, this.canvas.height / height, 0, 0);
      ctx.clearRect(0, 0, width, height);
      ctx.lineCap = 'round';
      const unit = Math.min(width, height);
      this.drawSky(age, unit);
      this.drawReveal(age, unit);
      this.drawParticles(age, unit);
      ctx.globalAlpha = 1;
    }

    drawSky(age, unit) {
      const { ctx, width, height, theme } = this;
      const fade = clamp(age / 260) * clamp((DURATION - age) / 1360);
      const scale = clamp(unit / 570, 0.73, 1.35);
      for (const star of this.stars) {
        const light = 0.22 + 0.78 * Math.pow((1 + Math.sin(star.phase + age / 235)) / 2, 3);
        const strength = fade * light * clamp((age - star.delay + 135) / 420);
        if (strength < 0.04) continue;
        const y = star.y * height - Math.sin(star.phase + age / 880) * 6 * scale;
        glint(ctx, star.x * width, y, star.size * scale, star.color, strength * 0.78);
      }

      const constellation = clamp(age / 240) * clamp((2400 - age) / 1000);
      if (constellation <= 0) return;
      ctx.strokeStyle = tint(theme.glow, 0.37);
      ctx.lineWidth = 0.8 * scale;
      for (const points of CONSTELLATIONS) {
        ctx.globalAlpha = constellation;
        ctx.beginPath();
        points.forEach(([x, y], index) => {
          if (index === 0) ctx.moveTo(x * width, y * height);
          else ctx.lineTo(x * width, y * height);
        });
        ctx.stroke();
        for (const [index, [x, y]] of points.entries()) {
          const light = 0.63 + 0.37 * Math.sin(age / 195 + index);
          glint(ctx, x * width, y * height, (index === 1 ? 6.1 : 3.5) * scale,
            theme.paper[index], constellation * light);
        }
      }
    }

    drawReveal(age, unit) {
      const { ctx, width, height, theme } = this;
      const x = width * 0.5;
      const y = height * 0.49;
      const flare = clamp(1 - Math.abs(age - 1110) / 220);
      ctx.globalAlpha = 1;
      if (flare > 0) {
        const radius = unit * 0.76;
        const glow = ctx.createRadialGradient(x, y, unit * 0.04, x, y, radius);
        glow.addColorStop(0, tint(theme.glow, flare * 0.38));
        glow.addColorStop(0.47, tint(theme.glow, flare * 0.14));
        glow.addColorStop(1, tint(theme.glow, 0));
        ctx.fillStyle = glow;
        ctx.fillRect(0, 0, width, height);
      }

      for (const [start, thick, pace] of [[935, 1.3, 0.89], [1080, 3.1, 1.07], [1195, 1.05, 1.15]]) {
        const progress = (age - start) / 930;
        if (progress < 0 || progress >= 1) continue;
        const radius = unit * (0.11 + 0.88 * (1 - (1 - progress) ** 2)) * pace;
        const aspect = clamp(width / height, 0.8, 1.52);
        ctx.globalAlpha = 0.8 * (1 - progress) ** 2;
        ctx.strokeStyle = theme.paper[0];
        ctx.lineWidth = thick;
        ctx.beginPath();
        ctx.ellipse(x, y, radius * aspect, radius * 0.88, -0.05, 0, TAU);
        ctx.stroke();
      }

      const scan = (age - 1020) / 470;
      if (scan < 0 || scan >= 1) return;
      const scanY = y + height * (0.205 - 0.41 * scan);
      const half = Math.max(11, unit * 0.027);
      const pulse = Math.sin(Math.PI * scan);
      ctx.globalAlpha = 1;
      const sweep = ctx.createLinearGradient(0, scanY - half, 0, scanY + half);
      sweep.addColorStop(0, tint(theme.glow, 0));
      sweep.addColorStop(0.5, tint(theme.glow, 0.20 * pulse));
      sweep.addColorStop(1, tint(theme.glow, 0));
      ctx.fillStyle = sweep;
      ctx.fillRect(0, scanY - half, width, half * 2);
      const edge = ctx.createLinearGradient(0, 0, width, 0);
      edge.addColorStop(0, tint(theme.glow, 0));
      edge.addColorStop(0.32, tint(theme.glow, 0.78 * pulse));
      edge.addColorStop(0.66, tint(theme.glow, 0.78 * pulse));
      edge.addColorStop(1, tint(theme.glow, 0));
      ctx.fillStyle = edge;
      ctx.fillRect(0, scanY, width, 1.55);
    }

    drawParticles(age, unit) {
      const { ctx, width, height } = this;
      const scale = clamp(unit / 570, 0.74, 1.45);
      for (const particle of this.particles) {
        const seconds = (age - particle.born) / 1000;
        if (seconds < 0 || seconds >= particle.life) continue;
        const progress = seconds / particle.life;
        const spark = particle.kind === 'spark';
        const distance = (1 - Math.exp(-1.54 * seconds)) / 1.54;
        const drift = Math.sin(particle.phase + 3.2 * seconds) * seconds * 0.027;
        const x = particle.x * width + (particle.vx * distance + drift) * unit;
        const gravity = spark ? 0.025 : 0.145;
        const y = particle.y * height + (particle.vy * distance + gravity * seconds ** 2) * unit;
        if (x < -75 || x > width + 75 || y < -75 || y > height + 75) continue;
        const alpha = clamp(0.32 + seconds * 12) * (1 - progress) ** (spark ? 1.5 : 0.8);
        const size = particle.size * scale;

        if (spark) {
          const tail = unit * Math.exp(-1.54 * seconds) * (0.023 + 0.02 * (1 - progress));
          ctx.globalAlpha = alpha * 0.77;
          ctx.strokeStyle = particle.color;
          ctx.lineWidth = size * 0.83;
          ctx.beginPath();
          ctx.moveTo(x - tail * particle.vx, y - tail * particle.vy);
          ctx.lineTo(x, y);
          ctx.stroke();
          glint(ctx, x, y, size * 1.52, particle.bright, alpha);
          continue;
        }

        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(particle.phase + particle.spin * seconds);
        const roll = Math.cos(particle.phase + particle.roll * seconds);
        ctx.scale(0.24 + 0.76 * Math.abs(roll), 1);
        ctx.fillStyle = roll >= 0 ? particle.color : particle.bright;
        ctx.globalAlpha = alpha;
        if (particle.kind === 'diamond') {
          ctx.beginPath();
          ctx.moveTo(0, -size);
          ctx.lineTo(size * 0.75, 0);
          ctx.lineTo(0, size);
          ctx.lineTo(-size * 0.75, 0);
          ctx.closePath();
          ctx.fill();
        } else {
          ctx.fillRect(-size * 0.58, -size, size * 1.16, size * 1.91);
          ctx.globalAlpha = alpha * 0.45;
          ctx.fillStyle = '#fff8e8';
          ctx.fillRect(-size * 0.58, -size, size * 1.16, size * 0.21);
        }
        ctx.restore();
      }
    }
  }

  window.CollectibleFX = CollectibleFX;
})();
