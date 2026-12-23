/**
 * Trench Flare - UI Manager
 * Handles HUD state updates, Modals (Start, Pause, GameOver), Highscore persistence,
 * audio status toggling, and alerts.
 */

(function () {
  'use strict';

  class UIManager {
    constructor() {
      // DOM Elements - HUD
      this.healthUnits = document.querySelectorAll('#health-units .heart');
      this.flareUnits = document.querySelectorAll('#flare-units .flare-pip');
      this.flareCountText = document.getElementById('flare-count-text');
      this.scoreVal = document.getElementById('score-val');
      this.comboVal = document.getElementById('combo-val');
      this.timeVal = document.getElementById('time-val');
      this.alertBanner = document.getElementById('alert-banner');
      this.alertText = document.getElementById('alert-text');
      this.audioToggleBtn = document.getElementById('audio-toggle-btn');
      this.audioIcon = document.getElementById('audio-icon');
      this.pauseBtn = document.getElementById('pause-btn');

      // DOM Elements - Modals
      this.startModal = document.getElementById('start-modal');
      this.pauseModal = document.getElementById('pause-modal');
      this.gameoverModal = document.getElementById('gameover-modal');

      // Modal Buttons
      this.startBtn = document.getElementById('start-btn');
      this.resumeBtn = document.getElementById('resume-btn');
      this.restartBtn = document.getElementById('restart-btn');

      // Game Over Stats
      this.statTime = document.getElementById('stat-time');
      this.statScore = document.getElementById('stat-score');
      this.statDodged = document.getElementById('stat-dodged');
      this.statFlares = document.getElementById('stat-flares');
      this.statStreak = document.getElementById('stat-streak');
      this.statHighscore = document.getElementById('stat-highscore');
      this.gameoverCause = document.getElementById('gameover-cause');

      // Callbacks
      this.onStart = null;
      this.onResume = null;
      this.onRestart = null;
      this.onToggleAudio = null;
      this.onTogglePause = null;

      this.alertTimer = null;
      this.storageKey = 'trench_flare_highscore';
    }

    init() {
      this._bindEvents();
    }

    _bindEvents() {
      if (this.startBtn) {
        this.startBtn.addEventListener('click', () => {
          if (this.onStart) this.onStart();
        });
      }

      if (this.resumeBtn) {
        this.resumeBtn.addEventListener('click', () => {
          if (this.onResume) this.onResume();
        });
      }

      if (this.restartBtn) {
        this.restartBtn.addEventListener('click', () => {
          if (this.onRestart) this.onRestart();
        });
      }

      if (this.audioToggleBtn) {
        this.audioToggleBtn.addEventListener('click', () => {
          if (this.onToggleAudio) this.onToggleAudio();
        });
      }

      if (this.pauseBtn) {
        this.pauseBtn.addEventListener('click', () => {
          if (this.onTogglePause) this.onTogglePause();
        });
      }
    }

    /**
     * Updates health hearts
     * @param {number} current - Current health (0-3)
     * @param {number} max - Max health
     */
    updateHealth(current, max = 3) {
      this.healthUnits.forEach((heart, index) => {
        if (index < current) {
          heart.classList.add('active');
        } else {
          heart.classList.remove('active');
        }
      });
    }

    /**
     * Updates flare indicators
     * @param {number} current - Current flares
     * @param {number} max - Max flares
     */
    updateFlares(current, max = 3) {
      this.flareUnits.forEach((pip, index) => {
        if (index < current) {
          pip.classList.add('active');
        } else {
          pip.classList.remove('active');
        }
      });
      if (this.flareCountText) {
        this.flareCountText.textContent = `${current}/${max}`;
      }
    }

    /**
     * Updates score counter
     * @param {number} score
     */
    updateScore(score) {
      if (this.scoreVal) {
        this.scoreVal.textContent = String(Math.floor(score)).padStart(5, '0');
      }
    }

    /**
     * Updates combo multiplier
     * @param {number} combo
     */
    updateCombo(combo) {
      if (this.comboVal) {
        this.comboVal.textContent = combo.toFixed(1) + 'x';
        if (combo > 1.0) {
          this.comboVal.style.color = '#ffbb33';
          this.comboVal.style.textShadow = '0 0 8px rgba(255,187,51,0.6)';
        } else {
          this.comboVal.style.color = '#fff';
          this.comboVal.style.textShadow = 'none';
        }
      }
    }

    /**
     * Updates elapsed survival time
     * @param {number} totalSeconds
     */
    updateTime(totalSeconds) {
      if (!this.timeVal) return;
      const mins = Math.floor(totalSeconds / 60);
      const secs = Math.floor(totalSeconds % 60);
      this.timeVal.textContent = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    }

    /**
     * Displays an alert banner across center HUD
     * @param {string} text - Alert text
     * @param {number} durationMs - How long to show banner
     */
    showAlert(text, durationMs = 2500) {
      if (!this.alertBanner) return;
      this.alertText.textContent = text;
      this.alertBanner.classList.remove('hidden');

      if (this.alertTimer) clearTimeout(this.alertTimer);
      this.alertTimer = setTimeout(() => {
        this.alertBanner.classList.add('hidden');
      }, durationMs);
    }

    /**
     * Updates audio mute icon
     * @param {boolean} isMuted
     */
    setAudioMuted(isMuted) {
      if (this.audioIcon) {
        this.audioIcon.textContent = isMuted ? '🔇' : '🔊';
      }
    }

    showStartScreen() {
      this.startModal.classList.remove('hidden');
      this.pauseModal.classList.add('hidden');
      this.gameoverModal.classList.add('hidden');
    }

    hideStartScreen() {
      this.startModal.classList.add('hidden');
    }

    showPauseScreen() {
      this.pauseModal.classList.remove('hidden');
      if (this.pauseBtn) this.pauseBtn.innerHTML = '<span>▶</span>';
    }

    hidePauseScreen() {
      this.pauseModal.classList.add('hidden');
      if (this.pauseBtn) this.pauseBtn.innerHTML = '<span>⏸</span>';
    }

    /**
     * Displays Game Over modal with score breakdown and high score
     * @param {Object} stats - { time, score, dodged, flaresUsed, flaresHit, streak, cause }
     */
    showGameOver(stats) {
      const { time, score, dodged, flaresUsed, flaresHit, streak, cause } = stats;

      const mins = Math.floor(time / 60);
      const secs = Math.floor(time % 60);
      const formattedTime = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

      // Highscore
      let highscore = 0;
      try {
        highscore = parseInt(localStorage.getItem(this.storageKey), 10) || 0;
      } catch (e) {
        highscore = 0;
      }

      if (score > highscore) {
        highscore = Math.floor(score);
        try {
          localStorage.setItem(this.storageKey, highscore.toString());
        } catch (e) {}
      }

      if (this.statTime) this.statTime.textContent = formattedTime;
      if (this.statScore) this.statScore.textContent = Math.floor(score).toString();
      if (this.statDodged) this.statDodged.textContent = dodged.toString();
      if (this.statFlares) this.statFlares.textContent = `${flaresUsed || 0} / ${flaresHit || 0}`;
      if (this.statStreak) this.statStreak.textContent = (streak || 0).toString();
      if (this.statHighscore) this.statHighscore.textContent = highscore.toString();
      if (this.gameoverCause && cause) this.gameoverCause.textContent = cause;

      this.gameoverModal.classList.remove('hidden');
      this.pauseModal.classList.add('hidden');
      this.startModal.classList.add('hidden');
    }

    hideGameOver() {
      this.gameoverModal.classList.add('hidden');
    }
  }

  // Export to window
  window.UIManager = UIManager;
})();
