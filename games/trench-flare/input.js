/**
 * Trench Flare - Input Manager
 * Handles Keyboard (WASD, Arrows, Space, P, R, M), Mouse (Aim, Click),
 * and Mobile Touch (Virtual Joystick, Dragging, Touch Flare Button).
 */

(function () {
  'use strict';

  class InputManager {
    constructor() {
      // Raw key states
      this.keys = {};

      // Movement vector (-1 to 1)
      this.moveX = 0;
      this.moveY = 0;

      // Mouse / Aim coordinates (viewport relative)
      this.mouseX = window.innerWidth / 2;
      this.mouseY = window.innerHeight / 2;
      this.aimAngle = 0; // In radians

      // Flags for one-shot actions
      this.flareRequested = false;
      this.pauseRequested = false;
      this.restartRequested = false;
      this.toggleMuteRequested = false;

      // Touch joystick state
      this.touchActive = false;
      this.touchOriginX = 0;
      this.touchOriginY = 0;
      this.touchCurrentX = 0;
      this.touchCurrentY = 0;
      this.touchIdentifier = null;
      this.joystickRadius = 45; // Max thumb travel distance

      // References to DOM elements
      this.canvas = null;
      this.joystickZone = null;
      this.joystickBase = null;
      this.joystickThumb = null;
      this.touchFlareBtn = null;

      // Whether user has used touch
      this.isTouchDevice = false;
    }

    init(canvasElement) {
      this.canvas = canvasElement || document.getElementById('gameCanvas');
      this.joystickZone = document.getElementById('touch-joystick-zone');
      this.joystickBase = document.getElementById('joystick-base');
      this.joystickThumb = document.getElementById('joystick-thumb');
      this.touchFlareBtn = document.getElementById('touch-flare-btn');

      this._bindKeyboardEvents();
      this._bindMouseEvents();
      this._bindTouchEvents();
      this._bindUIButtons();
    }

    _bindKeyboardEvents() {
      window.addEventListener('keydown', (e) => {
        // Prevent page scrolling on Space / Arrows
        if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
          e.preventDefault();
        }

        this.keys[e.code] = true;
        this.keys[e.key.toLowerCase()] = true;

        if (e.code === 'Space' || e.code === 'KeyF') {
          this.flareRequested = true;
        }

        if (e.code === 'KeyP' || e.code === 'Escape') {
          this.pauseRequested = true;
        }

        if (e.code === 'KeyR' || (e.code === 'Enter' && !this.keys['ShiftLeft'])) {
          this.restartRequested = true;
        }

        if (e.code === 'KeyM') {
          this.toggleMuteRequested = true;
        }
      });

      window.addEventListener('keyup', (e) => {
        this.keys[e.code] = false;
        this.keys[e.key.toLowerCase()] = false;
      });
    }

    _bindMouseEvents() {
      window.addEventListener('mousemove', (e) => {
        this.mouseX = e.clientX;
        this.mouseY = e.clientY;
      });

      if (this.canvas) {
        this.canvas.addEventListener('mousedown', (e) => {
          if (e.button === 0) {
            // Left click triggers flare
            this.flareRequested = true;
          }
        });
      }
    }

    _bindTouchEvents() {
      const enableTouchControls = () => {
        this.isTouchDevice = true;
        const touchContainer = document.getElementById('touch-controls');
        if (touchContainer) touchContainer.style.display = 'block';
      };

      window.addEventListener('touchstart', enableTouchControls, { once: true, passive: true });

      // Virtual Joystick Zone events
      if (this.joystickZone) {
        this.joystickZone.addEventListener('touchstart', (e) => {
          e.preventDefault();
          const touch = e.changedTouches[0];
          this.touchIdentifier = touch.identifier;
          const rect = this.joystickBase.getBoundingClientRect();
          this.touchOriginX = rect.left + rect.width / 2;
          this.touchOriginY = rect.top + rect.height / 2;
          this.touchCurrentX = touch.clientX;
          this.touchCurrentY = touch.clientY;
          this.touchActive = true;
          this._updateJoystickVisual();
        }, { passive: false });

        this.joystickZone.addEventListener('touchmove', (e) => {
          e.preventDefault();
          for (let i = 0; i < e.changedTouches.length; i++) {
            const touch = e.changedTouches[i];
            if (touch.identifier === this.touchIdentifier) {
              this.touchCurrentX = touch.clientX;
              this.touchCurrentY = touch.clientY;
              this._updateJoystickVisual();
              break;
            }
          }
        }, { passive: false });

        const endJoystickTouch = (e) => {
          for (let i = 0; i < e.changedTouches.length; i++) {
            if (e.changedTouches[i].identifier === this.touchIdentifier) {
              this.touchActive = false;
              this.touchIdentifier = null;
              this._resetJoystickVisual();
              break;
            }
          }
        };

        this.joystickZone.addEventListener('touchend', endJoystickTouch, { passive: false });
        this.joystickZone.addEventListener('touchcancel', endJoystickTouch, { passive: false });
      }

      // Allow dragging on the left half of canvas as alternative touch control
      if (this.canvas) {
        let canvasTouchId = null;
        let cOriginX = 0;
        let cOriginY = 0;

        this.canvas.addEventListener('touchstart', (e) => {
          for (let i = 0; i < e.changedTouches.length; i++) {
            const touch = e.changedTouches[i];
            // If touch on left half and not already using joystick
            if (!this.touchActive && touch.clientX < window.innerWidth * 0.6) {
              e.preventDefault();
              canvasTouchId = touch.identifier;
              cOriginX = touch.clientX;
              cOriginY = touch.clientY;
              this.touchOriginX = cOriginX;
              this.touchOriginY = cOriginY;
              this.touchCurrentX = cOriginX;
              this.touchCurrentY = cOriginY;
              this.touchActive = true;
            } else if (touch.clientX >= window.innerWidth * 0.6) {
              // Right half tap/drag aims cone
              this.mouseX = touch.clientX;
              this.mouseY = touch.clientY;
            }
          }
        }, { passive: false });

        this.canvas.addEventListener('touchmove', (e) => {
          for (let i = 0; i < e.changedTouches.length; i++) {
            const touch = e.changedTouches[i];
            if (touch.identifier === canvasTouchId) {
              e.preventDefault();
              this.touchCurrentX = touch.clientX;
              this.touchCurrentY = touch.clientY;
            } else {
              this.mouseX = touch.clientX;
              this.mouseY = touch.clientY;
            }
          }
        }, { passive: false });

        const endCanvasTouch = (e) => {
          for (let i = 0; i < e.changedTouches.length; i++) {
            if (e.changedTouches[i].identifier === canvasTouchId) {
              this.touchActive = false;
              canvasTouchId = null;
              this._resetJoystickVisual();
              break;
            }
          }
        };

        this.canvas.addEventListener('touchend', endCanvasTouch, { passive: false });
        this.canvas.addEventListener('touchcancel', endCanvasTouch, { passive: false });
      }
    }

    _bindUIButtons() {
      // Touch Flare Button
      if (this.touchFlareBtn) {
        this.touchFlareBtn.addEventListener('touchstart', (e) => {
          e.preventDefault();
          this.flareRequested = true;
        }, { passive: false });

        this.touchFlareBtn.addEventListener('click', (e) => {
          e.preventDefault();
          this.flareRequested = true;
        });
      }
    }

    _updateJoystickVisual() {
      if (!this.joystickThumb) return;
      const dx = this.touchCurrentX - this.touchOriginX;
      const dy = this.touchCurrentY - this.touchOriginY;
      const dist = Math.hypot(dx, dy);
      const angle = Math.atan2(dy, dx);

      const clampedDist = Math.min(dist, this.joystickRadius);
      const thumbX = Math.cos(angle) * clampedDist;
      const thumbY = Math.sin(angle) * clampedDist;

      this.joystickThumb.style.transform = `translate(${thumbX}px, ${thumbY}px)`;
    }

    _resetJoystickVisual() {
      if (this.joystickThumb) {
        this.joystickThumb.style.transform = 'translate(0px, 0px)';
      }
    }

    /**
     * Updates movement vector and calculates aim angle based on player position on screen
     * @param {number} playerScreenX - Player's current X coordinate on the screen
     * @param {number} playerScreenY - Player's current Y coordinate on the screen
     */
    update(playerScreenX, playerScreenY) {
      let kx = 0;
      let ky = 0;

      // Keyboard input
      if (this.keys['KeyW'] || this.keys['ArrowUp'] || this.keys['w']) ky -= 1;
      if (this.keys['KeyS'] || this.keys['ArrowDown'] || this.keys['s']) ky += 1;
      if (this.keys['KeyA'] || this.keys['ArrowLeft'] || this.keys['a']) kx -= 1;
      if (this.keys['KeyD'] || this.keys['ArrowRight'] || this.keys['d']) kx += 1;

      // Touch joystick input
      let tx = 0;
      let ty = 0;
      if (this.touchActive) {
        const dx = this.touchCurrentX - this.touchOriginX;
        const dy = this.touchCurrentY - this.touchOriginY;
        const dist = Math.hypot(dx, dy);
        const deadzone = 8;

        if (dist > deadzone) {
          const normDist = Math.min(1, (dist - deadzone) / (this.joystickRadius - deadzone));
          const angle = Math.atan2(dy, dx);
          tx = Math.cos(angle) * normDist;
          ty = Math.sin(angle) * normDist;
        }
      }

      // Combine keyboard and touch
      let totalX = kx + tx;
      let totalY = ky + ty;

      const len = Math.hypot(totalX, totalY);
      if (len > 1) {
        totalX /= len;
        totalY /= len;
      }

      this.moveX = totalX;
      this.moveY = totalY;

      // Calculate aim angle
      if (playerScreenX !== undefined && playerScreenY !== undefined) {
        const aimDx = this.mouseX - playerScreenX;
        const aimDy = this.mouseY - playerScreenY;

        // If mouse hasn't moved or on mobile without touch aim, aim in movement direction
        if (Math.hypot(aimDx, aimDy) > 10) {
          this.aimAngle = Math.atan2(aimDy, aimDx);
        } else if (Math.hypot(this.moveX, this.moveY) > 0.1) {
          this.aimAngle = Math.atan2(this.moveY, this.moveX);
        }
      }
    }

    /**
     * Consume the flare launch request (one-shot)
     */
    consumeFlareRequest() {
      if (this.flareRequested) {
        this.flareRequested = false;
        return true;
      }
      return false;
    }

    /**
     * Consume pause request
     */
    consumePauseRequest() {
      if (this.pauseRequested) {
        this.pauseRequested = false;
        return true;
      }
      return false;
    }

    /**
     * Consume restart request
     */
    consumeRestartRequest() {
      if (this.restartRequested) {
        this.restartRequested = false;
        return true;
      }
      return false;
    }

    /**
     * Consume mute toggle request
     */
    consumeToggleMuteRequest() {
      if (this.toggleMuteRequested) {
        this.toggleMuteRequested = false;
        return true;
      }
      return false;
    }

    reset() {
      this.keys = {};
      this.moveX = 0;
      this.moveY = 0;
      this.flareRequested = false;
      this.pauseRequested = false;
      this.restartRequested = false;
      this.touchActive = false;
      this._resetJoystickVisual();
    }
  }

  // Export to window
  window.InputManager = InputManager;
})();
