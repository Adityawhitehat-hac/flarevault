/**
 * Trench Flare - Core Game Engine
 * Features:
 * - Procedural/Structured WWI Trench Network with duckboards, sandbags, and craters
 * - Dynamic Darkness & Flashlight Vision Cone (2D Canvas compositing)
 * - Magnesium Aerial Flares with physics, smoke trails, and massive sector illumination
 * - Mortar Artillery System with incoming whistling audio, telegraph countdown rings,
 *   explosions, shrapnel, screen shake, and crater scorch marks
 * - Pure Procedural Web Audio API Sound Synthesizer (Zero audio asset dependencies)
 * - Full desktop & touch drag integration
 */

(function () {
  'use strict';

  // ============================================================================
  // Procedural Web Audio API Sound Synthesizer
  // ============================================================================
  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.masterGain = null;
      this.isMuted = false;
      this.isInitialized = false;
    }

    init() {
      if (this.isInitialized) return;
      try {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.setValueAtTime(0.35, this.ctx.currentTime);
        this.masterGain.connect(this.ctx.destination);
        this.isInitialized = true;
      } catch (err) {
        console.warn('Web Audio API not supported or blocked:', err);
      }
    }

    resume() {
      if (!this.isInitialized) this.init();
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume();
      }
    }

    toggleMute() {
      this.isMuted = !this.isMuted;
      if (this.masterGain && this.ctx) {
        this.masterGain.gain.setValueAtTime(
          this.isMuted ? 0 : 0.35,
          this.ctx.currentTime
        );
      }
      return this.isMuted;
    }

    // Helper: Create a short buffer of white noise
    _createNoiseBuffer(duration = 0.5) {
      if (!this.ctx) return null;
      const bufferSize = this.ctx.sampleRate * duration;
      const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      return buffer;
    }

    // Footstep squelch in trench mud / duckboard
    playFootstep(isWood = false) {
      if (this.isMuted || !this.ctx) return;
      this.resume();
      const now = this.ctx.currentTime;

      const noise = this.ctx.createBufferSource();
      noise.buffer = this._createNoiseBuffer(0.08);

      const filter = this.ctx.createBiquadFilter();
      filter.type = isWood ? 'bandpass' : 'lowpass';
      filter.frequency.setValueAtTime(isWood ? 650 : 280, now);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);

      noise.start(now);
      noise.stop(now + 0.08);
    }

    // Flare launch: Rising pitch sweep + noise hiss
    playFlareLaunch() {
      if (this.isMuted || !this.ctx) return;
      this.resume();
      const now = this.ctx.currentTime;

      // Pitch sweep oscillator
      const osc = this.ctx.createOscillator();
      const oscGain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(220, now);
      osc.frequency.exponentialRampToValueAtTime(1100, now + 0.35);

      oscGain.gain.setValueAtTime(0.2, now);
      oscGain.gain.exponentialRampToValueAtTime(0.01, now + 0.35);

      osc.connect(oscGain);
      oscGain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.36);

      // White noise rocket hiss
      const noise = this.ctx.createBufferSource();
      noise.buffer = this._createNoiseBuffer(0.4);
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'highpass';
      filter.frequency.setValueAtTime(1000, now);
      filter.frequency.linearRampToValueAtTime(3000, now + 0.35);

      const noiseGain = this.ctx.createGain();
      noiseGain.gain.setValueAtTime(0.15, now);
      noiseGain.gain.linearRampToValueAtTime(0.001, now + 0.38);

      noise.connect(filter);
      filter.connect(noiseGain);
      noiseGain.connect(this.masterGain);
      noise.start(now);
      noise.stop(now + 0.4);
    }

    // Flare burst pop overhead
    playFlareBurst() {
      if (this.isMuted || !this.ctx) return;
      this.resume();
      const now = this.ctx.currentTime;

      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(450, now);
      osc.frequency.exponentialRampToValueAtTime(120, now + 0.25);

      gain.gain.setValueAtTime(0.25, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);

      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.26);
    }

    // Mortar incoming whistle: Sliding down pitch
    playMortarWhistle(duration = 2.2) {
      if (this.isMuted || !this.ctx) return;
      this.resume();
      const now = this.ctx.currentTime;

      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'sine';
      // Classic incoming artillery whistle
      osc.frequency.setValueAtTime(1350, now);
      osc.frequency.exponentialRampToValueAtTime(260, now + duration);

      gain.gain.setValueAtTime(0.01, now);
      gain.gain.linearRampToValueAtTime(0.18, now + duration * 0.7);
      gain.gain.linearRampToValueAtTime(0.25, now + duration);

      osc.connect(gain);
      gain.connect(this.masterGain);

      osc.start(now);
      osc.stop(now + duration + 0.05);
    }

    // Staccato warning beep for telegraph countdown
    playTelegraphBeep(freq = 880) {
      if (this.isMuted || !this.ctx) return;
      this.resume();
      const now = this.ctx.currentTime;

      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);

      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);

      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.07);
    }

    // Heavy mortar explosion: Sub-bass shockwave + rumble noise
    playExplosion(intensity = 1.0) {
      if (this.isMuted || !this.ctx) return;
      this.resume();
      const now = this.ctx.currentTime;

      // Sub-bass thump
      const sub = this.ctx.createOscillator();
      const subGain = this.ctx.createGain();
      sub.type = 'triangle';
      sub.frequency.setValueAtTime(80, now);
      sub.frequency.exponentialRampToValueAtTime(22, now + 0.6);

      subGain.gain.setValueAtTime(0.45 * intensity, now);
      subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.6);

      sub.connect(subGain);
      subGain.connect(this.masterGain);
      sub.start(now);
      sub.stop(now + 0.65);

      // Lowpass resonant noise burst
      const noise = this.ctx.createBufferSource();
      noise.buffer = this._createNoiseBuffer(0.9);

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(750, now);
      filter.frequency.exponentialRampToValueAtTime(80, now + 0.85);

      const noiseGain = this.ctx.createGain();
      noiseGain.gain.setValueAtTime(0.4 * intensity, now);
      noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.85);

      noise.connect(filter);
      filter.connect(noiseGain);
      noiseGain.connect(this.masterGain);

      noise.start(now);
      noise.stop(now + 0.9);
    }

    // Item pickup chime (cheerful arpeggio)
    playPickup() {
      if (this.isMuted || !this.ctx) return;
      this.resume();
      const now = this.ctx.currentTime;
      const notes = [523.25, 659.25, 783.99]; // C5, E5, G5

      notes.forEach((freq, i) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        const t = now + i * 0.07;

        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, t);

        gain.gain.setValueAtTime(0.18, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.12);

        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(t);
        osc.stop(t + 0.13);
      });
    }

    // Player hurt buzz
    playHurt() {
      if (this.isMuted || !this.ctx) return;
      this.resume();
      const now = this.ctx.currentTime;

      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(140, now);
      osc.frequency.linearRampToValueAtTime(80, now + 0.22);

      gain.gain.setValueAtTime(0.28, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);

      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.23);
    }

    // Heartbeat for close calls
    playHeartbeat() {
      if (this.isMuted || !this.ctx) return;
      this.resume();
      const now = this.ctx.currentTime;
      [0, 0.15].forEach(t => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(60, now + t);
        osc.frequency.exponentialRampToValueAtTime(30, now + t + 0.1);
        gain.gain.setValueAtTime(0.3, now + t);
        gain.gain.exponentialRampToValueAtTime(0.001, now + t + 0.1);
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(now + t);
        osc.stop(now + t + 0.11);
      });
    }

    // Sizzle sound for toxic gas
    playToxicSizzle() {
      if (this.isMuted || !this.ctx) return;
      this.resume();
      const now = this.ctx.currentTime;
      const noise = this.ctx.createBufferSource();
      noise.buffer = this._createNoiseBuffer(0.15);
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'highpass';
      filter.frequency.setValueAtTime(2500, now);
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      noise.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);
      noise.start(now);
    }

    // Game over descending somber tones
    playGameOver() {
      if (this.isMuted || !this.ctx) return;
      this.resume();
      const now = this.ctx.currentTime;
      const notes = [440, 392, 349.23, 293.66]; // A4, G4, F4, D4

      notes.forEach((freq, i) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        const t = now + i * 0.24;

        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, t);

        gain.gain.setValueAtTime(0.22, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.35);

        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(t);
        osc.stop(t + 0.38);
      });
    }

    // Radio morse beeps for telegraph transmissions
    playMorseBeeps() {
      if (this.isMuted || !this.ctx) return;
      this.resume();
      const now = this.ctx.currentTime;
      const beeps = [0, 0.08, 0.18, 0.26, 0.4];

      beeps.forEach((dt) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        const t = now + dt;

        osc.type = 'sine';
        osc.frequency.setValueAtTime(1046.5, t); // C6 morse tone

        gain.gain.setValueAtTime(0.12, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.05);

        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(t);
        osc.stop(t + 0.06);
      });
    }
  }

  // ============================================================================
  // Particle System
  // ============================================================================
  class ParticleSystem {
    constructor() {
      this.particles = [];
      this.maxParticles = 300;
    }

    spawn(x, y, vx, vy, color, size, life, decay, type = 'normal') {
      if (this.particles.length >= this.maxParticles) {
        this.particles.shift();
      }
      this.particles.push({
        x, y, vx, vy, color, size, life, maxLife: life, decay, type
      });
    }

    // Create explosion debris & smoke
    explode(x, y, count = 28) {
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = Math.random() * 220 + 40;
        const vx = Math.cos(angle) * speed;
        const vy = Math.sin(angle) * speed;
        const life = Math.random() * 0.6 + 0.4;
        const size = Math.random() * 6 + 3;
        const isFire = Math.random() < 0.65;
        const color = isFire ? (Math.random() < 0.5 ? '#ff4411' : '#ffaa22') : '#555555';
        this.spawn(x, y, vx, vy, color, size, life, 1.0, isFire ? 'fire' : 'smoke');
      }
    }

    // Sparks from burning magnesium flare
    flareSparks(x, y, count = 3) {
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = Math.random() * 40 + 10;
        const vx = Math.cos(angle) * speed;
        const vy = Math.sin(angle) * speed + 20; // gravity drift
        const life = Math.random() * 0.4 + 0.2;
        const color = Math.random() < 0.5 ? '#fff4cc' : '#ffbb33';
        this.spawn(x, y, vx, vy, color, Math.random() * 2 + 1, life, 1.2, 'spark');
      }
    }

    update(dt) {
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.life -= dt * p.decay;
        if (p.life <= 0) {
          this.particles.splice(i, 1);
          continue;
        }

        p.x += p.vx * dt;
        p.y += p.vy * dt;

        // Friction and gravity
        if (p.type === 'fire' || p.type === 'smoke') {
          p.vx *= 0.94;
          p.vy *= 0.94;
        } else if (p.type === 'spark') {
          p.vy += 60 * dt; // gravity
        }
      }
    }

    draw(ctx, camera) {
      ctx.save();
      for (let i = 0; i < this.particles.length; i++) {
        const p = this.particles[i];
        const screenX = p.x - camera.x;
        const screenY = p.y - camera.y;

        const alpha = Math.max(0, p.life / p.maxLife);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;

        ctx.beginPath();
        ctx.arc(screenX, screenY, p.size * (p.type === 'fire' ? alpha : 1), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  // ============================================================================
  // Trench World Map & Navigation
  // ============================================================================
  class TrenchWorld {
    constructor(width = 2400, height = 2400) {
      this.width = width;
      this.height = height;
      this.tileSize = 100;
      this.cols = Math.floor(width / this.tileSize);
      this.rows = Math.floor(height / this.tileSize);

      // Tile Types: 0: No-man's-land Mud, 1: Trench Corridor, 2: Sandbag Wall / Bunker Wall, 3: Duckboard walk
      this.grid = [];
      this.craters = []; // Scorch marks / shell craters
      this.obstacles = []; // Barbed wire and sandbag colliders
      this.items = []; // Supply crates, intel, health
      this.telegraphStations = []; // Interactive radio bunkers

      this._generateLayout();
    }

    _generateLayout() {
      // Initialize with walls/outer ground
      this.grid = Array.from({ length: this.rows }, () => Array(this.cols).fill(0));

      // Carve primary trench corridors in a strategic grid with revetments
      // Main horizontal trench arteries
      const hLines = [4, 8, 12, 16, 20];
      // Vertical communication saps
      const vLines = [4, 8, 12, 16, 20];

      // Mark trench paths
      for (let r = 2; r < this.rows - 2; r++) {
        for (let c = 2; c < this.cols - 2; c++) {
          const isH = hLines.includes(r);
          const isV = vLines.includes(c);
          if (isH || isV) {
            this.grid[r][c] = 1; // Trench
          }
        }
      }

      // Add diagonal zig-zags (authentic anti-blast trench traverses)
      for (let c = 4; c < this.cols - 4; c += 4) {
        for (let r = 4; r < this.rows - 4; r += 4) {
          this.grid[r + 1][c + 1] = 1;
          this.grid[r + 2][c + 2] = 1;
          this.grid[r + 1][c + 2] = 1;
        }
      }

      // Place sandbag wall colliders bordering trenches
      this.obstacles = [];
      for (let r = 1; r < this.rows - 1; r++) {
        for (let c = 1; c < this.cols - 1; c++) {
          if (this.grid[r][c] === 0) {
            // Check if adjacent to trench
            const hasTrenchNeighbor =
              this.grid[r - 1][c] === 1 ||
              this.grid[r + 1][c] === 1 ||
              this.grid[r][c - 1] === 1 ||
              this.grid[r][c + 1] === 1;

            if (hasTrenchNeighbor) {
              // Mark as sandbag wall obstacle
              this.obstacles.push({
                x: c * this.tileSize,
                y: r * this.tileSize,
                w: this.tileSize,
                h: this.tileSize,
                type: 'sandbag'
              });
            }
          }
        }
      }

      // Pre-seed some historic craters in No-Man's-Land
      for (let i = 0; i < 16; i++) {
        this.craters.push({
          x: Math.random() * (this.width - 200) + 100,
          y: Math.random() * (this.height - 200) + 100,
          radius: Math.random() * 45 + 30,
          scorchAlpha: 0.85
        });
      }

      // Pre-seed Telegraph Radio Bunkers at trench intersections
      this.telegraphStations = [
        { x: 4 * this.tileSize + 50, y: 4 * this.tileSize + 50, radius: 40, active: true, transmitTimer: 0 },
        { x: 20 * this.tileSize + 50, y: 4 * this.tileSize + 50, radius: 40, active: true, transmitTimer: 0 },
        { x: 12 * this.tileSize + 50, y: 12 * this.tileSize + 50, radius: 40, active: true, transmitTimer: 0 },
        { x: 4 * this.tileSize + 50, y: 20 * this.tileSize + 50, radius: 40, active: true, transmitTimer: 0 },
        { x: 20 * this.tileSize + 50, y: 20 * this.tileSize + 50, radius: 40, active: true, transmitTimer: 0 }
      ];

      // Spawn initial supply items
      this._seedSupplies();
    }

    _seedSupplies() {
      this.items = [];
      const types = ['flare', 'flare', 'health', 'intel', 'intel'];

      for (let i = 0; i < 18; i++) {
        // Find a random trench cell
        const emptyTrenchCells = [];
        for (let r = 2; r < this.rows - 2; r++) {
          for (let c = 2; c < this.cols - 2; c++) {
            if (this.grid[r][c] === 1) {
              emptyTrenchCells.push({ x: c * this.tileSize + 50, y: r * this.tileSize + 50 });
            }
          }
        }

        if (emptyTrenchCells.length > 0) {
          const spot = emptyTrenchCells[Math.floor(Math.random() * emptyTrenchCells.length)];
          const type = types[Math.floor(Math.random() * types.length)];
          this.items.push({
            x: spot.x + (Math.random() * 30 - 15),
            y: spot.y + (Math.random() * 30 - 15),
            type,
            radius: 14,
            pulse: Math.random() * Math.PI * 2
          });
        }
      }
    }

    addCrater(x, y, radius = 55, permanent = false) {
      this.craters.push({ x, y, radius, scorchAlpha: 1.0, permanent });
      if (this.craters.length > 45) {
        // Evict the oldest non-permanent scorch mark first.
        const idx = this.craters.findIndex((c) => !c.permanent);
        this.craters.splice(idx >= 0 ? idx : 0, 1);
      }
    }

    checkWallCollision(px, py, pradius) {
      for (let i = 0; i < this.obstacles.length; i++) {
        const obs = this.obstacles[i];
        // Closest point on box to circle
        const closestX = Math.max(obs.x, Math.min(px, obs.x + obs.w));
        const closestY = Math.max(obs.y, Math.min(py, obs.y + obs.h));
        const dx = px - closestX;
        const dy = py - closestY;
        const distSq = dx * dx + dy * dy;

        if (distSq < pradius * pradius) {
          return true; // Collision detected
        }
      }
      return false;
    }

    draw(ctx, camera) {
      ctx.save();

      // 1. Base mud terrain
      ctx.fillStyle = '#11150f';
      ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);

      // Visible tile bounds in view
      const startCol = Math.max(0, Math.floor(camera.x / this.tileSize));
      const endCol = Math.min(this.cols - 1, Math.floor((camera.x + ctx.canvas.width) / this.tileSize) + 1);
      const startRow = Math.max(0, Math.floor(camera.y / this.tileSize));
      const endRow = Math.min(this.rows - 1, Math.floor((camera.y + ctx.canvas.height) / this.tileSize) + 1);

      // Render trench corridors and duckboards
      for (let r = startRow; r <= endRow; r++) {
        for (let c = startCol; c <= endCol; c++) {
          const screenX = c * this.tileSize - camera.x;
          const screenY = r * this.tileSize - camera.y;

          if (this.grid[r][c] === 1) {
            // Trench floor (deeper excavated mud)
            ctx.fillStyle = '#1c1f17';
            ctx.fillRect(screenX, screenY, this.tileSize, this.tileSize);

            // Trench duckboards (wooden planks along center)
            ctx.fillStyle = '#2b2319';
            ctx.fillRect(screenX + 32, screenY, 36, this.tileSize);
            ctx.fillStyle = '#1e1811';
            for (let p = 0; p < this.tileSize; p += 16) {
              ctx.fillRect(screenX + 30, screenY + p, 40, 3);
            }
          }
        }
      }

      // Draw historic and fresh craters
      for (let i = 0; i < this.craters.length; i++) {
        const cr = this.craters[i];
        const screenX = cr.x - camera.x;
        const screenY = cr.y - camera.y;

        // Skip if outside viewport
        if (screenX + cr.radius < 0 || screenX - cr.radius > ctx.canvas.width ||
            screenY + cr.radius < 0 || screenY - cr.radius > ctx.canvas.height) {
          continue;
        }

        // Charred outer crater rim
        ctx.fillStyle = `rgba(10, 8, 5, ${cr.scorchAlpha * 0.9})`;
        ctx.beginPath();
        ctx.arc(screenX, screenY, cr.radius, 0, Math.PI * 2);
        ctx.fill();

        // Inner crater pit (muddy water puddle)
        ctx.fillStyle = `rgba(18, 22, 16, ${cr.scorchAlpha * 0.95})`;
        ctx.beginPath();
        ctx.arc(screenX, screenY, cr.radius * 0.65, 0, Math.PI * 2);
        ctx.fill();
      }

      // Render sandbag wall obstacles
      for (let i = 0; i < this.obstacles.length; i++) {
        const obs = this.obstacles[i];
        const screenX = obs.x - camera.x;
        const screenY = obs.y - camera.y;

        if (screenX + obs.w < 0 || screenX > ctx.canvas.width ||
            screenY + obs.h < 0 || screenY > ctx.canvas.height) {
          continue;
        }

        // Sandbag wall appearance
        ctx.fillStyle = '#2f3825';
        ctx.fillRect(screenX, screenY, obs.w, obs.h);

        // Sandbag stitching texture
        ctx.strokeStyle = '#22291b';
        ctx.lineWidth = 2;
        ctx.strokeRect(screenX + 3, screenY + 3, obs.w - 6, obs.h - 6);
        ctx.beginPath();
        ctx.moveTo(screenX, screenY + obs.h / 2);
        ctx.lineTo(screenX + obs.w, screenY + obs.h / 2);
        ctx.stroke();
      }

      // Render Telegraph Stations
      for (let i = 0; i < this.telegraphStations.length; i++) {
        const st = this.telegraphStations[i];
        const screenX = st.x - camera.x;
        const screenY = st.y - camera.y;

        ctx.fillStyle = '#3e3522';
        ctx.beginPath();
        ctx.arc(screenX, screenY, 26, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = '#c9ad6a';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(screenX, screenY, 26, 0, Math.PI * 2);
        ctx.stroke();

        // Radio antenna icon
        ctx.fillStyle = '#ffe484';
        ctx.font = 'bold 16px monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('📡', screenX, screenY);
      }

      // Render Items / Supply Crates
      for (let i = 0; i < this.items.length; i++) {
        const item = this.items[i];
        const screenX = item.x - camera.x;
        const screenY = item.y - camera.y;

        item.pulse = (item.pulse || 0) + 0.05;
        const bob = Math.sin(item.pulse) * 2;

        if (item.type === 'flare') {
          // Flare Ammo Box
          ctx.fillStyle = '#553c18';
          ctx.fillRect(screenX - 10, screenY - 10 + bob, 20, 20);
          ctx.strokeStyle = '#ffbb33';
          ctx.lineWidth = 2;
          ctx.strokeRect(screenX - 10, screenY - 10 + bob, 20, 20);

          ctx.fillStyle = '#ffbb33';
          ctx.font = 'bold 12px monospace';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('▲', screenX, screenY + bob);
        } else if (item.type === 'health') {
          // Field Dressing Kit
          ctx.fillStyle = '#3a1a1a';
          ctx.fillRect(screenX - 10, screenY - 10 + bob, 20, 20);
          ctx.strokeStyle = '#ff4747';
          ctx.lineWidth = 2;
          ctx.strokeRect(screenX - 10, screenY - 10 + bob, 20, 20);

          ctx.fillStyle = '#ff4747';
          ctx.font = 'bold 13px monospace';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('♥', screenX, screenY + bob);
        } else {
          // Intelligence Satchel
          ctx.fillStyle = '#263321';
          ctx.fillRect(screenX - 10, screenY - 10 + bob, 20, 20);
          ctx.strokeStyle = '#c9ad6a';
          ctx.lineWidth = 2;
          ctx.strokeRect(screenX - 10, screenY - 10 + bob, 20, 20);

          ctx.fillStyle = '#c9ad6a';
          ctx.font = 'bold 11px monospace';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('★', screenX, screenY + bob);
        }
      }

      ctx.restore();
    }
  }

  // ============================================================================
  // Magnesium Aerial Flare Projectile
  // ============================================================================
  class FlareProjectile {
    constructor(startX, startY, targetAngle, soundEngine) {
      this.soundEngine = soundEngine;
      this.x = startX;
      this.y = startY;
      this.targetAngle = targetAngle;

      // Rocket speed and trajectory
      const launchSpeed = 380;
      this.vx = Math.cos(targetAngle) * launchSpeed;
      this.vy = Math.sin(targetAngle) * launchSpeed;

      // Altitude and lifetime
      this.altitude = 0; // Simulated Z height
      this.verticalVelocity = 350; // Launches skyward
      this.gravity = -380;
      this.isBurst = false;
      this.burstTime = 0;
      this.maxBurnTime = 8.5; // Seconds of glorious illumination
      this.burnTimer = 0;
      this.lightRadius = 0;
      this.targetLightRadius = 650;
      this.dead = false;

      // Gentle parachute sway
      this.swayAngle = Math.random() * Math.PI * 2;
    }

    update(dt, particles) {
      if (!this.isBurst) {
        // Rocket phase
        this.x += this.vx * dt;
        this.y += this.vy * dt;
        this.altitude += this.verticalVelocity * dt;
        this.verticalVelocity += this.gravity * dt;

        // Trail smoke while ascending
        particles.spawn(
          this.x, this.y,
          -this.vx * 0.1 + (Math.random() * 20 - 10),
          -this.vy * 0.1 + (Math.random() * 20 - 10),
          '#666666',
          Math.random() * 4 + 2,
          0.3,
          1.5,
          'smoke'
        );

        // Burst at apex or when vertical velocity flips downward
        if (this.verticalVelocity <= 0 || this.altitude >= 180) {
          this.isBurst = true;
          this.soundEngine.playFlareBurst();
          particles.explode(this.x, this.y, 16);
        }
      } else {
        // Floating parachute flare phase
        this.burnTimer += dt;
        if (this.burnTimer >= this.maxBurnTime) {
          this.dead = true;
          return;
        }

        // Slow wind drift and parachute sway
        this.swayAngle += dt * 2.5;
        this.x += Math.sin(this.swayAngle) * 22 * dt + 12 * dt;
        this.y += 18 * dt; // Slow descent

        // Dynamic light radius expansion and gentle flicker
        const progress = this.burnTimer / this.maxBurnTime;
        const flicker = (Math.random() * 0.08 - 0.04);
        if (progress < 0.15) {
          this.lightRadius = (progress / 0.15) * this.targetLightRadius;
        } else if (progress > 0.8) {
          this.lightRadius = (1 - (progress - 0.8) / 0.2) * this.targetLightRadius;
        } else {
          this.lightRadius = this.targetLightRadius * (1 + flicker);
        }

        // Sparks dropping from burning magnesium flare
        if (Math.random() < 0.45) {
          particles.flareSparks(this.x, this.y, 2);
        }
      }
    }

    draw(ctx, camera) {
      const screenX = this.x - camera.x;
      const screenY = this.y - camera.y;

      ctx.save();
      if (!this.isBurst) {
        // Glowing rocket projectile
        ctx.fillStyle = '#ffffff';
        ctx.shadowColor = '#ffbb33';
        ctx.shadowBlur = 15;
        ctx.beginPath();
        ctx.arc(screenX, screenY, 4, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Parachute and burning magnesium payload
        // Parachute canopy
        ctx.strokeStyle = '#c9ad6a';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(screenX, screenY - 14, 12, Math.PI, 0, false);
        ctx.stroke();

        // Suspension lines
        ctx.strokeStyle = '#888888';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(screenX - 12, screenY - 14);
        ctx.lineTo(screenX, screenY);
        ctx.moveTo(screenX + 12, screenY - 14);
        ctx.lineTo(screenX, screenY);
        ctx.stroke();

        // Intense burning flare core
        ctx.fillStyle = '#ffffff';
        ctx.shadowColor = '#ffe484';
        ctx.shadowBlur = 24;
        ctx.beginPath();
        ctx.arc(screenX, screenY, 5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  // ============================================================================
  // Mortar Telegraph Artillery Danger Zone
  // ============================================================================
  class MortarTelegraph {
    constructor(x, y, radius = 90, countdown = 2.2, soundEngine) {
      this.soundEngine = soundEngine;
      this.x = x;
      this.y = y;
      this.radius = radius;
      this.totalTime = countdown;
      this.timeLeft = countdown;
      this.isDetonated = false;
      this.lastBeepTime = countdown;
      this.whistleTriggered = false;

      // Start incoming mortar whistle audio
      if (this.soundEngine) {
        this.soundEngine.playMortarWhistle(this.totalTime);
      }
    }

    update(dt) {
      this.timeLeft -= dt;

      // Telegraph audio warning beeps that accelerate as detonation approaches
      const interval = Math.max(0.12, (this.timeLeft / this.totalTime) * 0.45);
      if (this.lastBeepTime - this.timeLeft >= interval && this.timeLeft > 0.05) {
        this.lastBeepTime = this.timeLeft;
        // Frequency shifts higher as danger mounts
        const freq = 750 + (1 - this.timeLeft / this.totalTime) * 450;
        this.soundEngine.playTelegraphBeep(freq);
      }

      if (this.timeLeft <= 0) {
        this.isDetonated = true;
      }
    }

    draw(ctx, camera) {
      const screenX = this.x - camera.x;
      const screenY = this.y - camera.y;

      // Skip if offscreen
      if (screenX + this.radius < 0 || screenX - this.radius > ctx.canvas.width ||
          screenY + this.radius < 0 || screenY - this.radius > ctx.canvas.height) {
        return;
      }

      ctx.save();
      const progress = Math.max(0, 1 - (this.timeLeft / this.totalTime));
      const pulse = Math.sin(progress * Math.PI * 10) * 0.2 + 0.8;

      // 1. Semi-transparent red danger zone base
      ctx.fillStyle = `rgba(255, 40, 20, ${0.12 + progress * 0.25})`;
      ctx.beginPath();
      ctx.arc(screenX, screenY, this.radius, 0, Math.PI * 2);
      ctx.fill();

      // 2. Dashed warning perimeter circle
      ctx.strokeStyle = `rgba(255, 60, 40, ${pulse})`;
      ctx.lineWidth = 3;
      ctx.setLineDash([8, 6]);
      ctx.lineDashOffset = -this.timeLeft * 25;
      ctx.beginPath();
      ctx.arc(screenX, screenY, this.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]); // Reset dash

      // 3. Expanding inner countdown ring indicating exact impact moment
      const fillRadius = this.radius * progress;
      ctx.strokeStyle = `rgba(255, 220, 120, ${0.85 + pulse * 0.15})`;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(screenX, screenY, fillRadius, 0, Math.PI * 2);
      ctx.stroke();

      // 4. Center artillery crosshairs and hazard marker (amber if flare-spotted)
      ctx.strokeStyle = this.flareSpotted ? 'rgba(255, 228, 132, 0.95)' : 'rgba(255, 50, 30, 0.9)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(screenX - 14, screenY);
      ctx.lineTo(screenX + 14, screenY);
      ctx.moveTo(screenX, screenY - 14);
      ctx.lineTo(screenX, screenY + 14);
      ctx.stroke();

      // 5. Digital countdown timer display
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 13px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.shadowColor = '#ff2211';
      ctx.shadowBlur = 6;
      ctx.fillText(`⚠ ${Math.max(0, this.timeLeft).toFixed(1)}s`, screenX, screenY - this.radius - 12);

      ctx.restore();
    }
  }

  // ============================================================================
  // Player Entity
  // ============================================================================
  class Player {
    constructor(x, y) {
      this.x = x;
      this.y = y;
      this.radius = 14;
      this.baseSpeed = 195;
      this.speed = this.baseSpeed;
      this.aimAngle = 0;

      this.maxHealth = 3;
      this.health = 3;
      this.maxFlares = 3;
      this.flares = 3;

      this.isInvulnerable = false;
      this.invulnerableTimer = 0;
      this.invulnerableDuration = 1.3;

      // Footstep audio cadence timer
      this.footstepTimer = 0;
      this.footstepInterval = 0.24;
      this.isMoving = false;
    }

    update(dt, input, world, soundEngine) {
      // Movement
      const mx = input.moveX;
      const my = input.moveY;
      const moving = Math.hypot(mx, my) > 0.05;
      this.isMoving = moving;

      if (moving) {
        const dx = mx * this.speed * dt;
        const dy = my * this.speed * dt;

        // X collision check
        if (!world.checkWallCollision(this.x + dx, this.y, this.radius)) {
          this.x += dx;
        }
        // Y collision check
        if (!world.checkWallCollision(this.x, this.y + dy, this.radius)) {
          this.y += dy;
        }

        // Clamp to world bounds
        this.x = Math.max(this.radius + 10, Math.min(world.width - this.radius - 10, this.x));
        this.y = Math.max(this.radius + 10, Math.min(world.height - this.radius - 10, this.y));

        // Rhythmic footstep audio
        this.footstepTimer -= dt;
        if (this.footstepTimer <= 0) {
          this.footstepTimer = this.footstepInterval;
          soundEngine.playFootstep();
        }
      } else {
        this.footstepTimer = 0.05;
      }

      // Update aim angle from input
      this.aimAngle = input.aimAngle;

      // Invulnerability blink timer
      if (this.isInvulnerable) {
        this.invulnerableTimer -= dt;
        if (this.invulnerableTimer <= 0) {
          this.isInvulnerable = false;
        }
      }
    }

    takeDamage(amount = 1) {
      if (this.isInvulnerable || this.health <= 0) return false;
      this.health -= amount;
      this.isInvulnerable = true;
      this.invulnerableTimer = this.invulnerableDuration;
      return true;
    }

    draw(ctx, camera) {
      const screenX = this.x - camera.x;
      const screenY = this.y - camera.y;

      // Blinking when invulnerable
      if (this.isInvulnerable && Math.floor(Date.now() / 80) % 2 === 0) {
        return;
      }

      ctx.save();
      ctx.translate(screenX, screenY);
      ctx.rotate(this.aimAngle);

      // Trench Soldier Model
      // Trench Coat / Body
      ctx.fillStyle = '#39432e';
      ctx.beginPath();
      ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#252c1e';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Brodie Steel Helmet (WWI silhouette)
      ctx.fillStyle = '#4f5e40';
      ctx.beginPath();
      ctx.ellipse(-2, 0, 10, 8, 0, 0, Math.PI * 2);
      ctx.fill();

      // Flashlight / Flare Gun Barrel in hand
      ctx.fillStyle = '#1c1b18';
      ctx.fillRect(8, 4, 14, 5);

      // Lantern lens glow
      ctx.fillStyle = '#ffe484';
      ctx.beginPath();
      ctx.arc(22, 6.5, 3, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }
  }

  // ============================================================================
  // Core Game Controller
  // ============================================================================
  class Game {
    constructor() {
      this.canvas = document.getElementById('gameCanvas');
      this.ctx = this.canvas.getContext('2d');

      // Modular Subsystems
      this.sound = new SoundEngine();
      this.input = new window.InputManager();
      this.ui = new window.UIManager();
      this.particles = new ParticleSystem();
      this.world = null;
      this.player = null;

      // Active Entities
      this.flares = [];
      this.mortars = [];
      this.toxicPockets = []; // {x,y,radius,timeLeft,totalTime}
      this.flareCadenceTimer = 0; // brief mortar-cadence bump after a flare scan spot
      this.toxicSizzleTimer = 0;
      this.wasInToxic = false;

      // Camera
      this.camera = { x: 0, y: 0 };
      this.screenShake = 0;

      // Game States: 'START', 'PLAYING', 'PAUSED', 'GAMEOVER'
      this.state = 'START';

      // Statistics & Progression
      this.survivalTime = 0;
      this.score = 0;
      this.mortarsDodged = 0;
      this.flaresUsed = 0;
      this.flaresHit = 0;
      this.combo = 1.0;
      this.streak = 0;
      this.longestStreak = 0;
      // Radio relay loop state
      this.intelRequired = 3;
      this.intelCachesRequired = 3;
      this.intelCollected = 0;
      this.radioRelayActive = false;
      this.relayActive = false;
      this.relayHoldTime = 2.5;
      this.lastMortarSpawnTime = 0;
      this.mortarInterval = 4.0; // Escalates over time

      // Offscreen darkness canvas for 2D lighting composite
      this.darknessCanvas = document.createElement('canvas');
      this.darknessCtx = this.darknessCanvas.getContext('2d');

      // Rain weather particles
      this.rainDrops = [];
      this.maxRain = 140;

      this.lastTime = 0;
    }

    init() {
      this._handleResize();
      window.addEventListener('resize', () => this._handleResize());

      this.input.init(this.canvas);
      this.ui.init();

      this._bindUICallbacks();
      this._initRain();

      // Setup initial world & player
      this.world = new TrenchWorld(2400, 2400);
      this.player = new Player(1250, 1250);
      this._spawnIntelCaches(3);

      // Audio unlock on user interaction
      const unlockAudio = () => {
        this.sound.resume();
        window.removeEventListener('click', unlockAudio);
        window.removeEventListener('touchstart', unlockAudio);
        window.removeEventListener('keydown', unlockAudio);
      };
      window.addEventListener('click', unlockAudio);
      window.addEventListener('touchstart', unlockAudio);
      window.addEventListener('keydown', unlockAudio);

      this.lastTime = performance.now();
      requestAnimationFrame((t) => this.loop(t));
    }

    _handleResize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = window.innerWidth * dpr;
      this.canvas.height = window.innerHeight * dpr;
      this.ctx.scale(dpr, dpr);

      this.darknessCanvas.width = window.innerWidth;
      this.darknessCanvas.height = window.innerHeight;
    }

    _bindUICallbacks() {
      this.ui.onStart = () => this.startGame();
      this.ui.onResume = () => this.togglePause();
      this.ui.onRestart = () => this.restartGame();
      this.ui.onToggleAudio = () => {
        const muted = this.sound.toggleMute();
        this.ui.setAudioMuted(muted);
      };
      this.ui.onTogglePause = () => this.togglePause();
    }

    _initRain() {
      this.rainDrops = [];
      for (let i = 0; i < this.maxRain; i++) {
        this.rainDrops.push({
          x: Math.random() * window.innerWidth,
          y: Math.random() * window.innerHeight,
          speed: Math.random() * 400 + 350,
          length: Math.random() * 12 + 8
        });
      }
    }

    // Spawn the 2-3 Intel caches gating the radio relay (exactly 3, on trench tiles).
    _spawnIntelCaches(count = 3) {
      if (!this.world) return;
      this.intelRequired = count;
      this.intelCachesRequired = count;
      this.intelCollected = 0;
      this.radioRelayActive = false;
      this.relayActive = false;
      this.world.items = this.world.items.filter((it) => it.type !== 'intel');
      const cells = [];
      for (let r = 2; r < this.world.rows - 2; r++) {
        for (let c = 2; c < this.world.cols - 2; c++) {
          if (this.world.grid[r][c] === 1) {
            cells.push({ x: c * this.world.tileSize + 50, y: r * this.world.tileSize + 50 });
          }
        }
      }
      for (let i = 0; i < count && cells.length; i++) {
        const spot = cells.splice(Math.floor(Math.random() * cells.length), 1)[0];
        this.world.items.push({
          x: spot.x + (Math.random() * 30 - 15),
          y: spot.y + (Math.random() * 30 - 15),
          type: 'intel', radius: 14, pulse: Math.random() * Math.PI * 2
        });
      }
      for (const st of this.world.telegraphStations || []) {
        st.active = false; st.transmitTimer = 0;
      }
    }

    _activateRadioRelay() {
      this.radioRelayActive = true;
      this.relayActive = true;
      for (const st of this.world.telegraphStations || []) {
        st.active = true; st.transmitTimer = 0;
      }
      this.ui.showAlert('RADIO RELAY ACTIVATED — HOLD POSITION TO TRANSMIT!', 3000);
    }

    startGame() {
      this.sound.resume();
      this.state = 'PLAYING';
      this.ui.hideStartScreen();
      this.survivalTime = 0;
      this.score = 0;
      this.mortarsDodged = 0;
      this.flaresUsed = 0;
      this.flaresHit = 0;
      this.combo = 1.0;
      this.streak = 0;
      this.longestStreak = 0;
      if (this.ui.updateCombo) this.ui.updateCombo(this.combo);
      this.mortars = [];
      this.flares = [];
      this.toxicPockets = [];
      this.flareCadenceTimer = 0;
      this.toxicSizzleTimer = 0;
      this.wasInToxic = false;
      this.world = new TrenchWorld(2400, 2400);
      this.player = new Player(1250, 1250);
      this._spawnIntelCaches(3);
      this.ui.showAlert('PATROL COMMENCED • WATCH FOR TELEGRAPHS', 3000);
    }

    togglePause() {
      if (this.state === 'PLAYING') {
        this.state = 'PAUSED';
        this.ui.showPauseScreen();
      } else if (this.state === 'PAUSED') {
        this.state = 'PLAYING';
        this.ui.hidePauseScreen();
      }
    }

    restartGame() {
      this.ui.hideGameOver();
      this.startGame();
    }

    gameOver(cause = 'Eliminated by heavy mortar shrapnel.') {
      this.state = 'GAMEOVER';
      this.sound.playGameOver();
      this.ui.showGameOver({
        time: this.survivalTime,
        score: this.score,
        dodged: this.mortarsDodged,
        flaresUsed: this.flaresUsed,
        flaresHit: this.flaresHit,
        streak: this.longestStreak,
        cause
      });
    }

    // Launch a magnesium aerial flare
    launchFlare() {
      if (this.player.flares <= 0) {
        this.ui.showAlert('OUT OF FLARES! SCAVENGE SUPPLY CRATES', 2000);
        return;
      }
      this.player.flares--;
      this.flaresUsed++;
      this.ui.updateFlares(this.player.flares, this.player.maxFlares);
      this.sound.playFlareLaunch();

      const flare = new FlareProjectile(
        this.player.x,
        this.player.y,
        this.player.aimAngle,
        this.sound
      );
      this.flares.push(flare);
      this.ui.showAlert('FLARE DEPLOYED', 1800);
    }

    // Spawn an incoming mortar shell with telegraph warning
    spawnMortar(targetX, targetY) {
      const radius = Math.random() * 25 + 75; // 75-100px blast zone
      const countdown = Math.max(1.8, 2.4 - (this.survivalTime / 120)); // Escalates speed
      const mortar = new MortarTelegraph(targetX, targetY, radius, countdown, this.sound);
      this.mortars.push(mortar);
    }

    // Spawns a walking artillery barrage in a line
    spawnWalkingBarrage() {
      this.ui.showAlert('WALKING BARRAGE INCOMING!', 2500);
      const angle = Math.random() * Math.PI * 2;
      const startX = this.player.x + (Math.random() * 100 - 50);
      const startY = this.player.y + (Math.random() * 100 - 50);
      const step = 90;

      for (let i = 0; i < 4; i++) {
        setTimeout(() => {
          if (this.state === 'PLAYING') {
            const mx = startX + Math.cos(angle) * (i * step);
            const my = startY + Math.sin(angle) * (i * step);
            this.spawnMortar(mx, my);
          }
        }, i * 750);
      }
    }

    // Main Game Loop
    loop(currentTime) {
      const dt = Math.min((currentTime - this.lastTime) / 1000, 0.1);
      this.lastTime = currentTime;

      this.update(dt);
      this.render();

      requestAnimationFrame((t) => this.loop(t));
    }

    update(dt) {
      // Global input consumption
      if (this.input.consumePauseRequest()) {
        this.togglePause();
      }
      if (this.input.consumeToggleMuteRequest()) {
        const muted = this.sound.toggleMute();
        this.ui.setAudioMuted(muted);
      }
      if (this.input.consumeRestartRequest()) {
        if (this.state === 'GAMEOVER') this.restartGame();
        else if (this.state === 'START') this.startGame();
      }

      if (this.state !== 'PLAYING') return;

      // Update survival time & score
      this.survivalTime += dt;
      this.score += dt * 10;
      this.ui.updateTime(this.survivalTime);
      this.ui.updateScore(this.score);

      // Camera coordinates relative to player on screen
      const screenCenterX = window.innerWidth / 2;
      const screenCenterY = window.innerHeight / 2;

      // Update Input state with screen player position
      this.input.update(screenCenterX, screenCenterY);

      // Consume flare launch request
      if (this.input.consumeFlareRequest()) {
        this.launchFlare();
      }

      // Update player
      this.player.update(dt, this.input, this.world, this.sound);
      this.ui.updateHealth(this.player.health, this.player.maxHealth);

      // Smooth Camera follow
      this.camera.x += (this.player.x - screenCenterX - this.camera.x) * 8 * dt;
      this.camera.y += (this.player.y - screenCenterY - this.camera.y) * 8 * dt;

      // Update Rain particles
      for (let i = 0; i < this.rainDrops.length; i++) {
        const drop = this.rainDrops[i];
        drop.y += drop.speed * dt;
        drop.x -= drop.speed * 0.25 * dt; // Wind slant
        if (drop.y > window.innerHeight) {
          drop.y = -10;
          drop.x = Math.random() * (window.innerWidth + 200);
        }
      }

      // Update Flares + signal scan: a burst flare spots unspotted mortars in its radius.
      for (let i = this.flares.length - 1; i >= 0; i--) {
        const flare = this.flares[i];
        flare.update(dt, this.particles);
        if (flare.isBurst) {
          const scanRadius = flare.lightRadius > 10 ? flare.lightRadius : (flare.targetLightRadius || 0);
          let spottedAny = false;
          for (const mortar of this.mortars) {
            if (!mortar.flareSpotted &&
                Math.hypot(mortar.x - flare.x, mortar.y - flare.y) <= scanRadius) {
              mortar.flareSpotted = true;
              this.score += 100;
              this.sound.playTelegraphBeep(1568); // bonus intel ping
              this.flareCadenceTimer = 4; // brief cadence bump (risk-reward)
              spottedAny = true;
            }
          }
          if (spottedAny) {
            if (!flare.scanHitCounted) { flare.scanHitCounted = true; this.flaresHit++; }
            this.ui.showAlert('SIGNAL FLARE SPOTTED MORTAR! +100', 2000);
          }
        }
        if (flare.dead) {
          this.flares.splice(i, 1);
        }
      }

      // Mortar Artillery Spawner Logic (flare scan briefly bumps cadence)
      this.lastMortarSpawnTime += dt;
      if (this.flareCadenceTimer > 0) this.flareCadenceTimer = Math.max(0, this.flareCadenceTimer - dt);
      const currentInterval = Math.max(1.6, this.mortarInterval - (this.survivalTime / 60) * 0.8) *
        (this.flareCadenceTimer > 0 ? 0.6 : 1);

      if (this.lastMortarSpawnTime >= currentInterval) {
        this.lastMortarSpawnTime = 0;

        // Chance for walking barrage after 30 seconds
        if (this.survivalTime > 30 && Math.random() < 0.22) {
          this.spawnWalkingBarrage();
        } else {
          // Target player's general vicinity with slight inaccuracy
          const spread = Math.random() * 180 + 30;
          const angle = Math.random() * Math.PI * 2;
          const tx = this.player.x + Math.cos(angle) * spread;
          const ty = this.player.y + Math.sin(angle) * spread;
          this.spawnMortar(tx, ty);
        }
      }

      // Update Mortars and handle telegraph detonations
      for (let i = this.mortars.length - 1; i >= 0; i--) {
        const mortar = this.mortars[i];
        mortar.update(dt);

        if (mortar.isDetonated) {
          // Detonation explosion!
          this.particles.explode(mortar.x, mortar.y, 35);
          this.world.addCrater(mortar.x, mortar.y, mortar.radius * 0.7);

          // Calculate distance to player
          const distToPlayer = Math.hypot(this.player.x - mortar.x, this.player.y - mortar.y);

          // Screen shake
          const shakeFactor = Math.max(0, 1 - distToPlayer / 700);
          this.screenShake = Math.max(this.screenShake, 18 * shakeFactor);
          this.sound.playExplosion(Math.max(0.4, shakeFactor));

          // Damage check
          if (distToPlayer <= mortar.radius + this.player.radius) {
            const damaged = this.player.takeDamage(1);
            if (damaged) {
              this.streak = 0;
              this.combo = 1.0;
              if (this.ui.updateCombo) this.ui.updateCombo(this.combo);
              this.sound.playHurt();
              this.ui.updateHealth(this.player.health, this.player.maxHealth);
              if (this.player.health <= 0) {
                this.gameOver('Eliminated by heavy mortar shrapnel.');
                return;
              }
            }
          } else if (distToPlayer <= mortar.radius * 1.8) {
            // Near miss: outside blast, but close enough to feel it.
            this.mortarsDodged++;
            this.streak++;
            this.longestStreak = Math.max(this.longestStreak, this.streak);
            this.combo = Math.min(5.0, 1.0 + this.streak * 0.5);
            this.score += 75 * this.combo; // Close call bonus, combo-multiplied
            this.sound.playHeartbeat();
            this.ui.showAlert(`CLOSE CALL! ${this.combo.toFixed(1)}x COMBO`, 2000);
            if (this.ui.updateCombo) this.ui.updateCombo(this.combo);
          }

          // Select impacts leave a temporary toxic/smoke pocket.
          if (Math.random() < 0.25) {
            if (!this.toxicPockets) this.toxicPockets = [];
            this.toxicPockets.push({
              x: mortar.x, y: mortar.y, radius: mortar.radius,
              timeLeft: 8, totalTime: 8, duration: 8
            });
            this.ui.showAlert('TOXIC GAS POCKET!', 2000);
          }

          this.mortars.splice(i, 1);
        }
      }

      // Toxic/smoke pockets: linger = HP drain + sizzle (bypasses blast i-frames).
      if (!this.toxicPockets) this.toxicPockets = [];
      let inToxic = false;
      for (let i = this.toxicPockets.length - 1; i >= 0; i--) {
        const pocket = this.toxicPockets[i];
        pocket.radius = pocket.radius || pocket.r || 70;
        if (pocket.timeLeft == null) pocket.timeLeft = pocket.life ?? pocket.duration ?? 8;
        pocket.timeLeft -= dt;
        if (pocket.duration != null) pocket.duration = Math.max(0, pocket.timeLeft);
        if (pocket.timeLeft <= 0) { this.toxicPockets.splice(i, 1); continue; }
        if (Math.random() < 0.3) {
          this.particles.spawn(
            pocket.x + (Math.random() * 2 - 1) * pocket.radius * 0.6,
            pocket.y + (Math.random() * 2 - 1) * pocket.radius * 0.6,
            Math.random() * 10 - 5, -12, '#7d9b4a', Math.random() * 5 + 4, 0.9, 0.7, 'smoke');
        }
        if (Math.hypot(this.player.x - pocket.x, this.player.y - pocket.y) <= pocket.radius) {
          inToxic = true;
          this.player.health -= dt * 0.5; // ~2s per heart while inside
        }
      }
      if (inToxic) {
        if (!this.wasInToxic) { // entering gas counts as a hit for combo
          this.streak = 0; this.combo = 1.0;
          if (this.ui.updateCombo) this.ui.updateCombo(this.combo);
        }
        this.toxicSizzleTimer -= dt;
        if (this.toxicSizzleTimer <= 0) {
          this.sound.playToxicSizzle();
          this.toxicSizzleTimer = 0.25;
        }
        this.ui.updateHealth(this.player.health, this.player.maxHealth);
        if (this.player.health <= 0) {
          this.player.health = 0;
          this.gameOver('Eliminated by toxic gas.');
          return;
        }
      }
      this.wasInToxic = inToxic;

      // Check Item Pickups
      for (let i = this.world.items.length - 1; i >= 0; i--) {
        const item = this.world.items[i];
        const dist = Math.hypot(this.player.x - item.x, this.player.y - item.y);

        if (dist < this.player.radius + item.radius) {
          this.sound.playPickup();
          if (item.type === 'flare') {
            this.player.flares = Math.min(this.player.maxFlares, this.player.flares + 2);
            this.ui.updateFlares(this.player.flares, this.player.maxFlares);
            this.ui.showAlert('+2 FLARES ACQUIRED', 1800);
            this.score += 150;
          } else if (item.type === 'health') {
            this.player.health = Math.min(this.player.maxHealth, this.player.health + 1);
            this.ui.updateHealth(this.player.health, this.player.maxHealth);
            this.ui.showAlert('FIELD DRESSING USED (+1 HP)', 1800);
            this.score += 200;
          } else {
            // Intel cache: collecting all required caches activates the radio relay.
            this.score += 450;
            this.intelCollected++;
            if (this.intelCollected >= (this.intelRequired || 3) &&
                !this.radioRelayActive && !this.relayActive) {
              this._activateRadioRelay();
            } else {
              this.ui.showAlert(`SECRET DISPATCH RECOVERED (+450 INTEL) ${this.intelCollected}/${this.intelRequired || 3}`, 2000);
            }
          }
          this.world.items.splice(i, 1);
        }
      }

      // Radio relay: inactive until all Intel collected; hold in zone to transmit.
      const relayReady = this.radioRelayActive || this.relayActive;
      for (let i = 0; i < (this.world.telegraphStations || []).length; i++) {
        const st = this.world.telegraphStations[i];
        const dist = Math.hypot(this.player.x - st.x, this.player.y - st.y);

        if (relayReady && st.active && dist <= (st.radius || 40)) {
          st.transmitTimer = (st.transmitTimer || 0) + dt;
          const step = Math.floor(st.transmitTimer * 2);
          if (step !== st._morseStep) { st._morseStep = step; this.sound.playMorseBeeps(); }

          if (st.transmitTimer >= (this.relayHoldTime || 2.5)) {
            st.transmitTimer = 0; st._morseStep = -1;
            this.radioRelayActive = false; this.relayActive = false;
            for (const s of this.world.telegraphStations) { s.active = false; s.transmitTimer = 0; }
            // Wave clear: cleared mortars leave permanent scorch marks.
            for (const m of this.mortars) {
              this.world.addCrater(m.x, m.y, (m.radius || 80) * 0.7, true);
            }
            this.mortars = [];
            this.world.addCrater(st.x, st.y, 55, true);
            this.score += 1200;
            this.player.flares = this.player.maxFlares;
            this.ui.updateFlares(this.player.flares, this.player.maxFlares);
            this.sound.playMorseBeeps();
            this.ui.showAlert('RADIO CODE TRANSMITTED: BARRAGE CLEARED, FLARES REPLENISHED!', 3500);
          }
        } else {
          st.transmitTimer = 0; st._morseStep = -1; // leaving the zone loses progress
        }
      }

      // Screen shake decay
      if (this.screenShake > 0) {
        this.screenShake -= dt * 28;
        if (this.screenShake < 0) this.screenShake = 0;
      }

      // Update particles
      this.particles.update(dt);
    }

    render() {
      const ctx = this.ctx;
      const width = window.innerWidth;
      const height = window.innerHeight;

      ctx.clearRect(0, 0, width, height);

      // Screen shake offset
      let shakeX = 0;
      let shakeY = 0;
      if (this.screenShake > 0) {
        shakeX = (Math.random() * 2 - 1) * this.screenShake;
        shakeY = (Math.random() * 2 - 1) * this.screenShake;
      }

      const renderCamera = {
        x: this.camera.x + shakeX,
        y: this.camera.y + shakeY
      };

      // 1. Draw World (Trenches, walls, duckboards, craters, crates)
      if (this.world) {
        this.world.draw(ctx, renderCamera);
      }

      // 1b. Draw Toxic Gas Pockets (under darkness; flare light reveals edges)
      this._renderToxicPockets(ctx, renderCamera);
      this._renderRadioRelay(ctx, renderCamera);

      // 2. Draw Mortar Telegraph Danger Circles
      for (let i = 0; i < this.mortars.length; i++) {
        this.mortars[i].draw(ctx, renderCamera);
      }

      // 3. Draw Player
      if (this.player) {
        this.player.draw(ctx, renderCamera);
      }

      // 4. Draw Flares & Particles
      for (let i = 0; i < this.flares.length; i++) {
        this.flares[i].draw(ctx, renderCamera);
      }
      this.particles.draw(ctx, renderCamera);

      // 5. Draw Dynamic Vision Cone & Darkness Overlay
      this._renderDarknessAndLighting(ctx, renderCamera, width, height);

      // 6. Draw Ambient Rain overlay
      this._renderRain(ctx);
    }

    /**
     * Composites pitch darkness fog with player vision cone & flare illumination
     */
    _renderDarknessAndLighting(ctx, camera, width, height) {
      const dctx = this.darknessCtx;

      // Clear offscreen darkness buffer
      dctx.clearRect(0, 0, width, height);

      // Fill with near-pitch darkness
      dctx.fillStyle = 'rgba(7, 9, 6, 0.94)';
      dctx.fillRect(0, 0, width, height);

      // Cut out light sources using destination-out
      dctx.globalCompositeOperation = 'destination-out';

      const playerScreenX = this.player.x - camera.x;
      const playerScreenY = this.player.y - camera.y;

      // A. Small personal lantern aura around player (75px)
      const personalGrad = dctx.createRadialGradient(
        playerScreenX, playerScreenY, 10,
        playerScreenX, playerScreenY, 78
      );
      personalGrad.addColorStop(0, 'rgba(0, 0, 0, 1.0)');
      personalGrad.addColorStop(0.65, 'rgba(0, 0, 0, 0.8)');
      personalGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');

      dctx.fillStyle = personalGrad;
      dctx.beginPath();
      dctx.arc(playerScreenX, playerScreenY, 78, 0, Math.PI * 2);
      dctx.fill();

      // B. Directional Flashlight Vision Cone
      const coneAngle = 0.58; // ~66 degrees wide
      const coneLength = 320; // Flashlight reach
      const startAngle = this.player.aimAngle - coneAngle / 2;
      const endAngle = this.player.aimAngle + coneAngle / 2;

      const coneGrad = dctx.createRadialGradient(
        playerScreenX, playerScreenY, 20,
        playerScreenX, playerScreenY, coneLength
      );
      coneGrad.addColorStop(0, 'rgba(0, 0, 0, 1.0)');
      coneGrad.addColorStop(0.7, 'rgba(0, 0, 0, 0.85)');
      coneGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');

      dctx.fillStyle = coneGrad;
      dctx.beginPath();
      dctx.moveTo(playerScreenX, playerScreenY);
      dctx.arc(playerScreenX, playerScreenY, coneLength, startAngle, endAngle);
      dctx.closePath();
      dctx.fill();

      // C. Active Flares (Massive ambient light circle illuminating the dark battlefield)
      for (let i = 0; i < this.flares.length; i++) {
        const flare = this.flares[i];
        if (flare.lightRadius > 10) {
          const fx = flare.x - camera.x;
          const fy = flare.y - camera.y;

          const flareGrad = dctx.createRadialGradient(
            fx, fy, 20,
            fx, fy, flare.lightRadius
          );
          flareGrad.addColorStop(0, 'rgba(0, 0, 0, 1.0)');
          flareGrad.addColorStop(0.5, 'rgba(0, 0, 0, 0.9)');
          flareGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');

          dctx.fillStyle = flareGrad;
          dctx.beginPath();
          dctx.arc(fx, fy, flare.lightRadius, 0, Math.PI * 2);
          dctx.fill();
        }
      }

      // D. Flare light clarifies toxic pocket edges it touches.
      for (const pocket of this.toxicPockets || []) {
        const pr = pocket.radius || pocket.r || 70;
        const px = pocket.x - camera.x, py = pocket.y - camera.y;
        for (const flare of this.flares) {
          if (flare.lightRadius > 10 &&
              Math.hypot(px - (flare.x - camera.x), py - (flare.y - camera.y)) <= flare.lightRadius + pr) {
            const g = dctx.createRadialGradient(px, py, pr * 0.4, px, py, pr);
            g.addColorStop(0, 'rgba(0,0,0,0.55)');
            g.addColorStop(1, 'rgba(0,0,0,0)');
            dctx.fillStyle = g;
            dctx.beginPath(); dctx.arc(px, py, pr, 0, Math.PI * 2); dctx.fill();
          }
        }
      }

      // Reset composite operation on darkness context
      dctx.globalCompositeOperation = 'source-over';

      // Blit darkness canvas onto main canvas
      ctx.drawImage(this.darknessCanvas, 0, 0, width, height);

      // Warm flare ambient lighting pass
      for (let i = 0; i < this.flares.length; i++) {
        const flare = this.flares[i];
        if (flare.lightRadius > 10) {
          const fx = flare.x - camera.x;
          const fy = flare.y - camera.y;

          ctx.save();
          ctx.globalCompositeOperation = 'screen';
          const warmGrad = ctx.createRadialGradient(fx, fy, 10, fx, fy, flare.lightRadius * 0.9);
          warmGrad.addColorStop(0, 'rgba(255, 230, 160, 0.35)');
          warmGrad.addColorStop(0.7, 'rgba(255, 170, 60, 0.12)');
          warmGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');

          ctx.fillStyle = warmGrad;
          ctx.beginPath();
          ctx.arc(fx, fy, flare.lightRadius, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }
    }

    _renderRadioRelay(ctx, camera) {
      if (!this.radioRelayActive && !this.relayActive) return;
      ctx.save();
      for (const st of this.world?.telegraphStations || []) {
        if (!st.active) continue;
        const sx = st.x - camera.x, sy = st.y - camera.y, r = st.radius || 40;
        const pulse = 0.7 + Math.sin(performance.now() / 180) * 0.3;
        ctx.strokeStyle = `rgba(255, 228, 132, ${pulse})`;
        ctx.lineWidth = 3; ctx.setLineDash([8, 6]);
        ctx.beginPath(); ctx.arc(sx, sy, r, 0, Math.PI * 2); ctx.stroke();
        ctx.setLineDash([]);
        const progress = Math.min(1, (st.transmitTimer || 0) / (this.relayHoldTime || 2.5));
        if (progress > 0) {
          ctx.strokeStyle = '#ffe484'; ctx.lineWidth = 4;
          ctx.beginPath(); ctx.arc(sx, sy, r + 6, -Math.PI / 2, -Math.PI / 2 + progress * Math.PI * 2); ctx.stroke();
        }
        ctx.fillStyle = '#ffe484'; ctx.font = 'bold 11px monospace';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('RADIO RELAY — HOLD', sx, sy - r - 12);
      }
      ctx.restore();
    }

    _renderToxicPockets(ctx, camera) {
      ctx.save();
      for (const pocket of this.toxicPockets || []) {
        const radius = pocket.radius || pocket.r || 70;
        const fade = Math.max(0, Math.min(1, (pocket.timeLeft ?? pocket.duration ?? 8) / (pocket.totalTime || 8)));
        const sx = pocket.x - camera.x, sy = pocket.y - camera.y;
        if (sx + radius < 0 || sx - radius > ctx.canvas.width ||
            sy + radius < 0 || sy - radius > ctx.canvas.height) continue;
        ctx.fillStyle = `rgba(125, 155, 74, ${0.22 * fade})`;
        ctx.beginPath(); ctx.arc(sx, sy, radius, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = `rgba(90, 110, 50, ${0.18 * fade})`;
        for (const [ox, oy, r] of [[-0.3, 0.1, 0.6], [0.3, -0.15, 0.5], [0.05, 0.3, 0.45]]) {
          ctx.beginPath(); ctx.arc(sx + ox * radius, sy + oy * radius, r * radius, 0, Math.PI * 2); ctx.fill();
        }
        ctx.strokeStyle = `rgba(180, 220, 90, ${0.7 * fade})`;
        ctx.lineWidth = 2; ctx.setLineDash([6, 6]);
        ctx.beginPath(); ctx.arc(sx, sy, radius, 0, Math.PI * 2); ctx.stroke();
        ctx.setLineDash([]);
      }
      ctx.restore();
    }

    _renderRain(ctx) {
      ctx.save();
      ctx.strokeStyle = 'rgba(180, 200, 210, 0.18)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let i = 0; i < this.rainDrops.length; i++) {
        const drop = this.rainDrops[i];
        ctx.moveTo(drop.x, drop.y);
        ctx.lineTo(drop.x - drop.length * 0.25, drop.y + drop.length);
      }
      ctx.stroke();
      ctx.restore();
    }
  }

  // Launch Game on DOMContentLoaded
  window.addEventListener('DOMContentLoaded', () => {
    window.game = new Game();
    window.game.init();
  });
})();
