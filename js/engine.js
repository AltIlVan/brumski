import { PAL } from './palette.js';
import { sfx } from './audio.js';
import {
  drawBramSprite,
  drawFarellSprite,
  drawTikaSprite,
  drawNaqiSprite,
  drawSilhouette,
  drawCake,
  drawPipeItem,
} from './sprites.js';
import { drawPortrait, drawFarellRevealPortrait } from './portraits.js';
import { createStages } from './levels.js';

export class GameEngine {
  constructor(story, bramOpts, photobooth, onComplete) {
    this.story = story;
    this.bramOpts = bramOpts;
    this.photobooth = photobooth;
    this.onComplete = onComplete;

    this.canvas = document.getElementById('game-canvas');
    this.ctx = this.canvas.getContext('2d');
    this.hudCoins = document.getElementById('hud-coins');
    this.hudStage = document.getElementById('hud-stage');
    this.hudClues = document.getElementById('hud-clues');
    this.toastEl = document.getElementById('game-toast');
    this.flashEl = document.getElementById('reveal-flash');

    this.dialogBox = document.getElementById('dialog-box');
    this.dialogName = document.getElementById('dialog-name');
    this.dialogText = document.getElementById('dialog-text');
    this.dialogPortrait = document.getElementById('dialog-portrait');

    this.revealOverlay = document.getElementById('reveal-overlay');
    this.revealPortrait = document.getElementById('reveal-portrait');
    this.revealCaption = document.getElementById('reveal-caption');

    this.btnLeft = document.getElementById('btn-left');
    this.btnRight = document.getElementById('btn-right');
    this.btnUp = document.getElementById('btn-up');
    this.btnDown = document.getElementById('btn-down');
    this.btnA = document.getElementById('btn-a');
    this.btnB = document.getElementById('btn-b');
    this.revealClose = null;
    this.camTriggered = {};

    this.stages = createStages();
    this.stageIdx = 0;
    this.stats = { coins: 0, falls: 0, clues: 0 };

    this.input = { left: false, right: false };
    this.player = {
      x: 40, y: 205, w: 30, h: 44,
      vx: 0, vy: 0,
      grounded: false,
      coyote: 0,
      jumpBuffer: 0,
      frame: 0,
      animTimer: 0,
      onLadder: false,
      hasPipe: false,
    };
    this.camX = 0;
    this.camY = 0;
    this.shake = 0;
    this.time = 0;
    this.particles = [];
    this.confetti = [];
    this.dialogQueue = [];
    this.dialogCallback = null;
    this.locked = false;
    this.running = false;
    this.rafId = null;
    this.lastTime = 0;

    // World-space interactable alert (tappable directly on canvas!)
    this.interactTarget = null; // { x, y, label, action }
    this.alertScreenRect = null;

    this._bindEvents();
    this.resize();
  }

  _bindEvents() {
    window.addEventListener('resize', () => this.resize());

    const bindHold = (el, key) => {
      if (!el) return;
      const start = (e) => {
        e.preventDefault();
        sfx.unlock();
        if (this.photobooth && this.photobooth.active) {
          if (key === 'left' || key === 'right') this.photobooth.handleInput(key);
          return;
        }
        this.input[key] = true;
        el.classList.add('pressed');
      };
      const end = (e) => {
        e.preventDefault();
        this.input[key] = false;
        el.classList.remove('pressed');
      };
      el.addEventListener('pointerdown', start);
      el.addEventListener('pointerup', end);
      el.addEventListener('pointercancel', end);
      el.addEventListener('pointerleave', end);
    };
    bindHold(this.btnLeft, 'left');
    bindHold(this.btnRight, 'right');

    if (this.btnUp) {
      this.btnUp.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        sfx.unlock();
        if (this.player.onLadder) this.player.vy = -220;
        else if (!this.locked) this.player.jumpBuffer = 0.14;
        this.btnUp.classList.add('pressed');
      });
      this.btnUp.addEventListener('pointerup', () => this.btnUp.classList.remove('pressed'));
    }

    if (this.btnA) {
      this.btnA.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        sfx.unlock();
        if (navigator.vibrate) navigator.vibrate(10);
        if (this.photobooth && this.photobooth.active) {
          this.photobooth.handleInput('a');
          return;
        }
        if (this.revealClose) {
          this.revealClose();
          return;
        }
        if (this.dialogQueue.length > 0) {
          this.advanceDialog();
          return;
        }
        if (this.player.onLadder) this.player.vy = -220;
        else this.player.jumpBuffer = 0.14;
        this.btnA.classList.add('pressed');
      });
      this.btnA.addEventListener('pointerup', () => this.btnA.classList.remove('pressed'));
      this.btnA.addEventListener('pointercancel', () => this.btnA.classList.remove('pressed'));
    }

    if (this.btnB) {
      this.btnB.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        sfx.unlock();
        if (navigator.vibrate) navigator.vibrate(10);
        if (this.photobooth && this.photobooth.active) {
          this.photobooth.handleInput('b');
          return;
        }
        if (this.revealClose) {
          this.revealClose();
          return;
        }
        if (this.dialogQueue.length > 0) this.advanceDialog();
        else if (this.interactTarget && !this.locked) {
          sfx.tap();
          this.interactTarget.action();
        }
        this.btnB.classList.add('pressed');
      });
      this.btnB.addEventListener('pointerup', () => this.btnB.classList.remove('pressed'));
    }

    // Tap directly on the floating alert bubble above NPC / Switch / Ladder / Silhouette
    this.canvas.addEventListener('pointerdown', (e) => {
      if (!this.running || this.locked || !this.interactTarget || !this.alertScreenRect) return;
      const rect = this.canvas.getBoundingClientRect();
      const px = e.clientX - rect.left;
      const py = e.clientY - rect.top;
      const r = this.alertScreenRect;
      // Generous padding around alert bubble for comfortable thumb tapping
      if (px >= r.x - 24 && px <= r.x + r.w + 24 && py >= r.y - 24 && py <= r.y + r.h + 44) {
        sfx.unlock();
        sfx.tap();
        this.interactTarget.action();
      }
    });

    window.addEventListener('keydown', (e) => {
      if (!this.running) return;
      if (this.photobooth && this.photobooth.active) {
        if (e.code === 'ArrowLeft' || e.code === 'KeyA') this.photobooth.handleInput('left');
        if (e.code === 'ArrowRight' || e.code === 'KeyD') this.photobooth.handleInput('right');
        if (e.code === 'KeyZ' || e.code === 'Enter' || e.code === 'Space') this.photobooth.handleInput('a');
        if (e.code === 'KeyX' || e.code === 'Escape') this.photobooth.handleInput('b');
        return;
      }
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') this.input.left = true;
      if (e.code === 'ArrowRight' || e.code === 'KeyD') this.input.right = true;
      if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW' || e.code === 'KeyZ') {
        if (this.dialogQueue.length > 0) {
          this.advanceDialog();
        } else if (this.player.onLadder) {
          this.player.vy = -220;
        } else {
          this.player.jumpBuffer = 0.14;
        }
      }
      if (e.code === 'KeyE' || e.code === 'Enter' || e.code === 'KeyX') {
        if (this.revealClose) {
          this.revealClose();
          return;
        }
        if (this.dialogQueue.length > 0) this.advanceDialog();
        else if (this.interactTarget && !this.locked) this.interactTarget.action();
      }
    });
    window.addEventListener('keyup', (e) => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') this.input.left = false;
      if (e.code === 'ArrowRight' || e.code === 'KeyD') this.input.right = false;
    });

    this.dialogBox.addEventListener('click', () => this.advanceDialog());
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = this.canvas.clientWidth || window.innerWidth;
    const h = this.canvas.clientHeight || window.innerHeight;
    this.canvas.width = Math.max(1, Math.floor(w * dpr));
    this.canvas.height = Math.max(1, Math.floor(h * dpr));
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.ctx.imageSmoothingEnabled = false;
    this.viewW = w;
    this.viewH = h;
  }

  start(stageIndex = 0, autoReveal = false) {
    this.stages = createStages();
    this.stats = { coins: 0, falls: 0, clues: 0 };
    this.running = true;
    this.loadStage(stageIndex);
    if (autoReveal) {
      this.player.x = 390;
      setTimeout(() => this.triggerReveal(), 350);
    }
    this.lastTime = performance.now();
    const loop = (now) => {
      if (!this.running) return;
      const dt = Math.min(0.05, (now - this.lastTime) / 1000);
      this.lastTime = now;
      this.time += dt;
      this.update(dt);
      this.render();
      this.rafId = requestAnimationFrame(loop);
    };
    this.rafId = requestAnimationFrame(loop);
  }

  stop() {
    this.running = false;
    if (this.rafId) cancelAnimationFrame(this.rafId);
  }

  loadStage(idx) {
    this.stageIdx = idx;
    const st = this.stages[idx];
    this.player.x = st.spawn.x;
    this.player.y = st.spawn.y;
    this.player.vx = 0;
    this.player.vy = 0;
    this.player.hasPipe = false;
    this.player.onLadder = false;
    this.respawnPos = { x: st.spawn.x, y: st.spawn.y };
    this.camX = 0;
    this.camY = 0;
    this.particles = [];
    this.confetti = [];
    this.interactTarget = null;
    this.hudStage.textContent = st.label;
    this.updateHud();

    if (idx === 0) this.showDialog(this.story.stage1.intro);
    else if (idx === 1) this.showDialog(this.story.stage2.intro);
    else if (idx === 2) this.showDialog(this.story.stage3.intro);
  }

  updateHud() {
    this.hudCoins.textContent = String(this.stats.coins);
    this.hudClues.textContent = `${this.stats.clues}/2`;
  }

  showToast(msg, ms = 2300) {
    this.toastEl.textContent = msg;
    this.toastEl.classList.remove('hidden');
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => this.toastEl.classList.add('hidden'), ms);
  }

  showDialog(lines, onDone = null) {
    if (!lines || !lines.length) {
      if (onDone) onDone();
      return;
    }
    this.dialogQueue = [...lines];
    this.dialogCallback = onDone;
    this.locked = true;
    this.dialogBox.classList.remove('hidden');
    this._renderCurrentDialog();
  }

  _renderCurrentDialog() {
    const line = this.dialogQueue[0];
    if (!line) return;
    this.dialogName.textContent = line.name;
    this.dialogText.textContent = line.text;
    drawPortrait(this.dialogPortrait, line.speaker, this.bramOpts);
    sfx.blip(line.speaker);
  }

  advanceDialog() {
    if (this.dialogQueue.length === 0) return;
    this.dialogQueue.shift();
    if (this.dialogQueue.length === 0) {
      this.dialogBox.classList.add('hidden');
      this.locked = false;
      const cb = this.dialogCallback;
      this.dialogCallback = null;
      if (cb) cb();
    } else {
      this._renderCurrentDialog();
    }
  }

  spawnDust(x, y, count = 4) {
    for (let i = 0; i < count; i++) {
      this.particles.push({
        x, y,
        vx: (Math.random() - 0.5) * 60,
        vy: -Math.random() * 40 - 10,
        life: 0.35,
        color: PAL.cream,
      });
    }
  }

  spawnConfetti() {
    const colors = [PAL.gold, PAL.pink, PAL.sky, PAL.cream, PAL.sunset];
    for (let i = 0; i < 65; i++) {
      this.confetti.push({
        x: Math.random() * 640,
        y: -Math.random() * 140,
        vx: (Math.random() - 0.5) * 40,
        vy: 50 + Math.random() * 90,
        color: colors[i % colors.length],
        size: 4 + Math.floor(Math.random() * 4),
      });
    }
  }

  triggerPhotoQuest(label, onAfter) {
    if (!this.photobooth || this.camTriggered[label]) {
      if (onAfter) onAfter();
      return;
    }
    this.camTriggered[label] = true;
    this.locked = true;
    this.photobooth.open(label, () => {
      this.locked = false;
      this.showToast(`${label} SAVED!`, 1200);
      if (onAfter) onAfter();
    });
  }

  triggerReveal() {
    const st = this.stages[2];
    if (st.revealSpot.triggered) return;
    st.revealSpot.triggered = true;
    this.locked = true;
    this.interactTarget = null;

    sfx.lightClick();
    st.lightsOn = true;
    this.shake = 6;
    this.flashEl.classList.remove('hidden');
    setTimeout(() => this.flashEl.classList.add('hidden'), 650);

    // Mandatory unskippable ~0.8s comedic silence
    setTimeout(() => {
      drawFarellRevealPortrait(this.revealPortrait);
      this.revealCaption.textContent = this.story.stage3.revealCaption;
      this.revealOverlay.classList.remove('hidden');
      sfx.blip('farell_makeup');

      const closeReveal = () => {
        if (!this.revealClose) return;
        this.revealClose = null;
        this.revealOverlay.removeEventListener('click', closeReveal);
        this.revealOverlay.classList.add('hidden');
        this.showDialog(this.story.stage3.revealDialog, () => {
          // Animated entrance cutscene: Tika & Naqi walk in smoothly from the left!
          st.partyShown = true;
          st.partyEnterT = 0;
          this.spawnConfetti();
          sfx.birthdayFanfare();
          setTimeout(() => {
            this.showDialog(this.story.stage3.partyDialog, () => {
              this.showToast('Foto dulu buat kenang-kenangan 22 thn!', 1800);
              this.triggerPhotoQuest('BDAY PHOTO', () => {
                this.running = false;
                this.onComplete(this.stats);
              });
            });
          }, 1100);
        });
      };
      this.revealClose = closeReveal;
      this.revealOverlay.addEventListener('click', closeReveal);
    }, 800);
  }

  update(dt) {
    const st = this.stages[this.stageIdx];
    const p = this.player;

    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 20);

    // Update moving platforms (horizontal & vertical)
    for (const plat of st.platforms) {
      if (plat.type === 'moving') {
        const prevX = plat.x;
        plat.x = plat.baseX + Math.sin(this.time * plat.speed) * plat.range;
        plat.dx = plat.x - prevX;
      } else if (plat.type === 'moving_y') {
        const prevY = plat.y;
        plat.y = plat.baseY + Math.sin(this.time * plat.speed) * plat.range;
        plat.dy = plat.y - prevY;
      }
    }

    // Stage 3 party entrance animation
    if (this.stageIdx === 2 && st.partyShown && st.partyEnterT < 1) {
      st.partyEnterT = Math.min(1, st.partyEnterT + dt * 1.1);
    }

    // Particles
    this.particles = this.particles.filter((pt) => {
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.life -= dt;
      return pt.life > 0;
    });
    this.confetti.forEach((c) => {
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      if (c.y > 380) c.y = -10;
    });

    if (!this.locked) {
      const move = (this.input.right ? 1 : 0) - (this.input.left ? 1 : 0);
      p.vx = move * 195;
      if (move !== 0) {
        p.animTimer += dt;
        if (p.animTimer > 0.14) {
          p.animTimer = 0;
          p.frame = (p.frame + 1) % 2;
        }
      } else {
        p.frame = 0;
      }

      // Check ladder overlap
      p.onLadder = false;
      if (st.ladders) {
        for (const lad of st.ladders) {
          if (
            p.x + p.w > lad.x &&
            p.x < lad.x + lad.w &&
            p.y + p.h > lad.y &&
            p.y < lad.y + lad.h
          ) {
            p.onLadder = true;
          }
        }
      }

      p.coyote = (p.grounded || p.onLadder) ? 0.1 : Math.max(0, p.coyote - dt);
      p.jumpBuffer = Math.max(0, p.jumpBuffer - dt);
      if (p.jumpBuffer > 0 && p.coyote > 0) {
        p.vy = -345;
        p.grounded = false;
        p.coyote = 0;
        p.jumpBuffer = 0;
        sfx.jump();
        this.spawnDust(p.x + p.w / 2, p.y + p.h, 5);
      }

      if (p.onLadder) {
        // Gentle damped gravity on ladder so climbing feels super responsive on mobile
        p.vy *= 0.86;
        p.vy += 180 * dt;
      } else {
        p.vy += 900 * dt;
      }

      p.x += p.vx * dt;
      p.y += p.vy * dt;

      if (p.x < 8) p.x = 8;
      if (p.x + p.w > st.width - 8) p.x = st.width - p.w - 8;

      // Locked gate collision (Stage 2)
      if (st.gate && !st.gate.open) {
        if (p.x + p.w > st.gate.x && p.x < st.gate.x + st.gate.w && p.y + p.h > st.gate.y) {
          p.x = st.gate.x - p.w;
          if (!this._gateToastLock) {
            this._gateToastLock = true;
            this.showToast(this.story.stage2.gateLocked, 1900);
            sfx.wrong();
            setTimeout(() => (this._gateToastLock = false), 1900);
          }
        }
      }

      // Platform collision (including solid side walls + vertical moving platforms)
      p.grounded = false;
      for (const plat of st.platforms) {
        if (plat.hiddenUntilPipe && !st.pipeDelivered) continue;

        if (plat.solid) {
          if (
            p.x + p.w > plat.x &&
            p.x < plat.x + plat.w &&
            p.y + p.h > plat.y + 4 &&
            p.y < plat.y + plat.h
          ) {
            if (p.vx > 0) p.x = plat.x - p.w;
            else if (p.vx < 0) p.x = plat.x + plat.w;
          }
          continue;
        }

        // Landing on top
        if (
          p.x + p.w > plat.x &&
          p.x < plat.x + plat.w &&
          p.vy >= 0 &&
          p.y + p.h >= plat.y &&
          p.y + p.h - p.vy * dt <= plat.y + 22
        ) {
          p.y = plat.y - p.h;
          p.vy = 0;
          p.grounded = true;
          if (plat.type === 'moving' && plat.dx) p.x += plat.dx;
          if (plat.type === 'moving_y' && plat.dy) p.y += plat.dy;
        }
      }

      // Checkpoints
      if (st.checkpoints) {
        for (const cp of st.checkpoints) {
          if (!cp.reached && Math.abs(p.x - cp.x) < 32 && Math.abs(p.y - cp.y) < 55) {
            cp.reached = true;
            this.respawnPos = { x: cp.x, y: cp.y - 10 };
            sfx.switchOk();
            this.showToast('Checkpoint!', 1200);
          }
        }
      }

      // Fall respawn (returns to latest checkpoint!)
      const fallLimit = st.fallLimit || 420;
      if (p.y > fallLimit) {
        this.stats.falls += 1;
        sfx.respawn();
        const lines = this.story.respawnLines;
        this.showToast(lines[Math.floor(Math.random() * lines.length)], 1400);
        const rp = this.respawnPos || st.spawn;
        p.x = rp.x;
        p.y = rp.y;
        p.vy = 0;
        this.shake = 4;
      }

      // Coins
      for (const c of st.coins) {
        if (c.collected) continue;
        if (Math.hypot(p.x + p.w / 2 - c.x, p.y + p.h / 2 - c.y) < 26) {
          c.collected = true;
          this.stats.coins += 1;
          sfx.coin();
          this.updateHud();
        }
      }

      // Pipe item pickup (Stage 1 underground)
      if (st.pipeItem && !st.pipeItem.collected) {
        if (Math.hypot(p.x + p.w / 2 - st.pipeItem.x, p.y + p.h / 2 - st.pipeItem.y) < 34) {
          st.pipeItem.collected = true;
          p.hasPipe = true;
          sfx.clue();
          this.showToast(this.story.stage1.pipePickup.toast, 2500);
          this.showDialog(this.story.stage1.pipePickup.dialog);
        }
      }

      // Clue pickup
      if (st.clue && !st.clue.collected) {
        if (Math.hypot(p.x + p.w / 2 - st.clue.x, p.y + p.h / 2 - st.clue.y) < 30) {
          st.clue.collected = true;
          this.stats.clues += 1;
          sfx.clue();
          this.updateHud();
          const data = this.stageIdx === 0 ? this.story.stage1.clue : this.story.stage2.clue;
          this.showToast(data.toast, 2600);
          this.showDialog(data.dialog);
        }
      }

      // Determine single active world-space interactable alert bubble
      this.interactTarget = null;

      if (st.npc && Math.abs(p.x - st.npc.x) < 62 && Math.abs(p.y - st.npc.y) < 58) {
        const label = st.npc.id === 'tika' ? (p.hasPipe && !st.pipeDelivered ? 'KASIH PIPA !' : 'TIKA !') : 'FARELL !';
        this.interactTarget = {
          x: st.npc.x + 20,
          y: st.npc.y - 12,
          label,
          action: () => {
            if (st.npc.id === 'tika') {
              if (st.pipeDelivered) {
                this.showDialog(this.story.stage1.tikaRepeat);
              } else if (p.hasPipe) {
                st.pipeDelivered = true;
                st.npc.talked = true;
                sfx.switchOk();
                this.shake = 5;
                this.showDialog(this.story.stage1.tikaBuild, () => {
                  this.showToast('Jembatan pipa tersambung!');
                });
              } else if (!st.npc.talked) {
                st.npc.talked = true;
                this.showDialog(this.story.stage1.tikaNeedPipe);
              } else {
                this.showDialog(this.story.stage1.tikaWaiting);
              }
            } else {
              const dlg = st.npc.talked ? this.story.stage2.farellRepeat : this.story.stage2.farellFirst;
              st.npc.talked = true;
              this.showDialog(dlg, () => this.showToast('Dapat senter lilin!'));
            }
          },
        };
      } else if (st.valve && !st.pipeDelivered && Math.abs(p.x - st.valve.x) < 52 && Math.abs(p.y - st.valve.y) < 55) {
        this.interactTarget = {
          x: st.valve.x + 12,
          y: st.valve.y - 12,
          label: p.hasPipe ? 'PASANG PIPA !' : 'BUTUH PIPA',
          action: () => {
            if (p.hasPipe) {
              st.pipeDelivered = true;
              sfx.switchOk();
              this.shake = 6;
              this.showDialog(this.story.stage1.tikaBuild, () => {
                this.showToast('Jembatan pipa tersambung!');
              });
            } else {
              this.showDialog(this.story.stage1.tikaWaiting);
            }
          },
        };
      } else if (st.terminal && Math.abs(p.x - st.terminal.x) < 48 && Math.abs(p.y - st.terminal.y) < 65) {
        this.interactTarget = {
          x: st.terminal.x + 12,
          y: st.terminal.y - 12,
          label: 'CEK LOG !',
          action: () => this.showDialog(this.story.stage2.terminalHint),
        };
      } else if (st.switches && !st.puzzleSolved) {
        for (const sw of st.switches) {
          if (Math.abs(p.x + p.w / 2 - sw.x) < 34 && Math.abs(p.y + p.h - (sw.y + 18)) < 38 && !sw.on) {
            this.interactTarget = {
              x: sw.x,
              y: sw.y - 12,
              label: `NODE ${sw.label} !`,
              action: () => {
                sw.on = true;
                st.switchProgress.push(sw.id);
                const idx = st.switchProgress.length - 1;
                if (st.switchOrder[idx] !== sw.id) {
                  sfx.wrong();
                  this.shake = 4;
                  this.showToast(this.story.stage2.switchWrong, 1900);
                  st.switchProgress = [];
                  st.switches.forEach((s) => (s.on = false));
                } else {
                  sfx.switchOk();
                  if (st.switchProgress.length === st.switchOrder.length) {
                    st.puzzleSolved = true;
                    if (st.gate) st.gate.open = true;
                    this.shake = 6;
                    this.showToast(this.story.stage2.switchOk, 2200);
                    this.stats.coins += 2;
                    this.updateHud();
                  }
                }
              },
            };
          }
        }
      } else if (st.revealSpot && !st.revealSpot.triggered && Math.abs(p.x - st.revealSpot.x) < 82) {
        this.interactTarget = {
          x: st.revealSpot.x + 22,
          y: st.revealSpot.y - 14,
          label: 'CEK !',
          action: () => this.triggerReveal(),
        };
      }

      // Goal transition
      if (st.goal && p.x + p.w > st.goal.x && p.x < st.goal.x + st.goal.w && Math.abs(p.y + p.h - (st.goal.y + st.goal.h)) < 40) {
        if (this.stageIdx < this.stages.length - 1) {
          this.loadStage(this.stageIdx + 1);
        }
      }
    }

    // Smooth X & Y camera follow scaled to virtual height 360
    const scale = this.viewH / 360;
    const visW = this.viewW / scale;
    const visH = 360;
    const targetCamX = Math.max(0, Math.min(st.width - visW, p.x - visW * 0.38));
    const targetCamY = Math.max(0, Math.min(st.height - visH, p.y - visH * 0.52));
    this.camX += (targetCamX - this.camX) * Math.min(1, dt * 8);
    this.camY += (targetCamY - this.camY) * Math.min(1, dt * 7);
  }

  render() {
    const ctx = this.ctx;
    const st = this.stages[this.stageIdx];
    const scale = this.viewH / 360;

    ctx.imageSmoothingEnabled = false;
    ctx.save();

    // Sky gradient
    const grad = ctx.createLinearGradient(0, 0, 0, this.viewH);
    grad.addColorStop(0, st.skyTop);
    grad.addColorStop(1, st.skyBot);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, this.viewW, this.viewH);

    const sx = (Math.random() - 0.5) * this.shake;
    const sy = (Math.random() - 0.5) * this.shake;
    const camX = Math.round(this.camX);
    const camY = Math.round(this.camY);

    ctx.scale(scale, scale);
    ctx.translate(-camX + sx, -camY + sy);

    // Underground backdrop in Stage 1
    if (st.undergroundY) {
      ctx.fillStyle = '#241B2E';
      ctx.fillRect(225, st.undergroundY, 690, st.height - st.undergroundY);
      ctx.fillStyle = '#332842';
      ctx.fillRect(250, st.undergroundY + 10, 640, st.height - st.undergroundY - 20);
      // Label hint for manhole & ladder
      ctx.fillStyle = PAL.gold;
      ctx.font = 'bold 10px "Silkscreen", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('↓ GORONG2', 342, 248);
      ctx.fillText('↑ NAIK', 763, 442);
    }

    // Subtle blueprint grid on Stage 3 (Naqi = Arsitek!)
    if (this.stageIdx === 2) {
      ctx.strokeStyle = 'rgba(105, 192, 224, 0.14)';
      ctx.lineWidth = 1;
      for (let gx = 0; gx < st.width; gx += 32) {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, st.height);
        ctx.stroke();
      }
      for (let gy = 0; gy < st.height; gy += 32) {
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(st.width, gy);
        ctx.stroke();
      }
    }

    // Stars on dusk / castle
    if (this.stageIdx >= 1) {
      ctx.fillStyle = PAL.glow;
      for (let i = 0; i < 18; i++) {
        ctx.fillRect((i * 77) % st.width, 24 + (i * 23) % 90, 3, 3);
      }
    }

    // Ladders
    if (st.ladders) {
      for (const lad of st.ladders) {
        ctx.fillStyle = PAL.ink;
        ctx.fillRect(lad.x, lad.y, 6, lad.h);
        ctx.fillRect(lad.x + lad.w - 6, lad.y, 6, lad.h);
        ctx.fillStyle = PAL.wood;
        ctx.fillRect(lad.x + 1, lad.y, 4, lad.h);
        ctx.fillRect(lad.x + lad.w - 5, lad.y, 4, lad.h);
        for (let ry = lad.y + 12; ry < lad.y + lad.h; ry += 18) {
          ctx.fillStyle = PAL.ink;
          ctx.fillRect(lad.x, ry - 1, lad.w, 6);
          ctx.fillStyle = PAL.gold;
          ctx.fillRect(lad.x + 2, ry, lad.w - 4, 4);
        }
      }
    }

    // Platforms
    for (const plat of st.platforms) {
      if (plat.hiddenUntilPipe && !st.pipeDelivered) continue;
      if (plat.type === 'pipe_bridge') {
        // Connected industrial environmental-engineering pipe bridge!
        ctx.fillStyle = PAL.ink;
        ctx.fillRect(plat.x, plat.y, plat.w, plat.h);
        ctx.fillStyle = PAL.sky;
        ctx.fillRect(plat.x + 2, plat.y + 3, plat.w - 4, plat.h - 6);
        ctx.fillStyle = PAL.cream;
        ctx.fillRect(plat.x + 2, plat.y + 5, plat.w - 4, 4);
        for (let j = plat.x; j < plat.x + plat.w; j += 45) {
          ctx.fillStyle = PAL.grass;
          ctx.fillRect(j, plat.y - 3, 10, plat.h + 6);
          ctx.strokeStyle = PAL.ink;
          ctx.lineWidth = 2;
          ctx.strokeRect(j, plat.y - 3, 10, plat.h + 6);
        }
      } else if (plat.type === 'moving' || plat.type === 'moving_y' || plat.type === 'wood') {
        ctx.fillStyle = PAL.ink;
        ctx.fillRect(plat.x, plat.y, plat.w, plat.h);
        ctx.fillStyle = (plat.type === 'moving' || plat.type === 'moving_y') ? PAL.sunset : PAL.wood;
        ctx.fillRect(plat.x + 2, plat.y + 2, plat.w - 4, plat.h - 4);
      } else if (plat.type === 'stone') {
        ctx.fillStyle = PAL.ink;
        ctx.fillRect(plat.x, plat.y, plat.w, plat.h);
        ctx.fillStyle = PAL.stone;
        ctx.fillRect(plat.x + 2, plat.y + 2, plat.w - 4, 18);
        ctx.fillStyle = PAL.stoneDk;
        ctx.fillRect(plat.x + 2, plat.y + 20, plat.w - 4, Math.max(0, plat.h - 20));
      } else {
        ctx.fillStyle = PAL.ink;
        ctx.fillRect(plat.x, plat.y, plat.w, plat.h);
        ctx.fillStyle = PAL.grass;
        ctx.fillRect(plat.x + 2, plat.y + 2, plat.w - 4, 14);
        ctx.fillStyle = PAL.grassDk;
        ctx.fillRect(plat.x + 2, plat.y + 16, plat.w - 4, 6);
        ctx.fillStyle = PAL.dirt;
        ctx.fillRect(plat.x + 2, plat.y + 22, plat.w - 4, Math.max(0, plat.h - 22));
      }
    }

    // Checkpoints
    if (st.checkpoints) {
      for (const cp of st.checkpoints) {
        ctx.fillStyle = PAL.ink;
        ctx.fillRect(cp.x, cp.y, 4, 44);
        ctx.fillStyle = cp.reached ? PAL.grass : PAL.cream;
        ctx.fillRect(cp.x + 4, cp.y, 16, 12);
      }
    }

    // Pipe Valve station (Stage 1)
    if (st.valve) {
      ctx.fillStyle = PAL.ink;
      ctx.fillRect(st.valve.x, st.valve.y, 24, 38);
      ctx.fillStyle = st.pipeDelivered ? PAL.grass : PAL.sky;
      ctx.fillRect(st.valve.x + 3, st.valve.y + 3, 18, 32);
      ctx.fillStyle = PAL.gold;
      ctx.fillRect(st.valve.x + 5, st.valve.y + 8, 14, 14);
    }

    // Terminal Sifo (Stage 2)
    if (st.terminal) {
      ctx.fillStyle = PAL.ink;
      ctx.fillRect(st.terminal.x, st.terminal.y, 26, 48);
      ctx.fillStyle = PAL.stoneDk;
      ctx.fillRect(st.terminal.x + 3, st.terminal.y + 3, 20, 42);
      ctx.fillStyle = st.puzzleSolved ? PAL.grass : PAL.sky;
      ctx.fillRect(st.terminal.x + 5, st.terminal.y + 6, 16, 14);
    }

    // Switches (Stage 2)
    if (st.switches) {
      st.switches.forEach((sw) => {
        ctx.fillStyle = PAL.ink;
        ctx.fillRect(sw.x - 12, sw.y, 24, 18);
        ctx.fillStyle = sw.on ? PAL.gold : PAL.pink;
        ctx.fillRect(sw.x - 9, sw.y + 3, 18, 12);
        ctx.fillStyle = PAL.ink;
        ctx.font = 'bold 10px "Silkscreen", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(sw.label, sw.x, sw.y + 13);
      });
    }

    // Locked Electric Gate (Stage 2)
    if (st.gate && !st.gate.open) {
      ctx.fillStyle = PAL.ink;
      ctx.fillRect(st.gate.x, st.gate.y, st.gate.w, st.gate.h);
      ctx.fillStyle = PAL.pink;
      for (let gy = st.gate.y + 8; gy < st.gate.y + st.gate.h - 8; gy += 18) {
        ctx.fillRect(st.gate.x + 4, gy, st.gate.w - 8, 8);
      }
    }

    // Coins
    for (const c of st.coins) {
      if (c.collected) continue;
      ctx.fillStyle = PAL.ink;
      ctx.fillRect(c.x - 7, c.y - 7, 14, 14);
      ctx.fillStyle = PAL.gold;
      ctx.fillRect(c.x - 5, c.y - 5, 10, 10);
      ctx.fillStyle = PAL.glow;
      ctx.fillRect(c.x - 3, c.y - 3, 3, 3);
    }

    // Pipe collectible (Stage 1 underground)
    if (st.pipeItem && !st.pipeItem.collected) {
      const bob = Math.sin(this.time * 4) * 3;
      drawPipeItem(ctx, st.pipeItem.x - 16, st.pipeItem.y - 12 + bob, 1.8);
    }

    // Clue pickup
    if (st.clue && !st.clue.collected) {
      ctx.fillStyle = PAL.ink;
      ctx.fillRect(st.clue.x - 8, st.clue.y - 8, 16, 16);
      ctx.fillStyle = PAL.pink;
      ctx.fillRect(st.clue.x - 6, st.clue.y - 6, 12, 12);
      ctx.fillStyle = PAL.cream;
      ctx.fillRect(st.clue.x - 2, st.clue.y - 2, 4, 4);
    }

    // Goal door
    if (st.goal) {
      ctx.fillStyle = PAL.ink;
      ctx.fillRect(st.goal.x, st.goal.y, st.goal.w, st.goal.h);
      ctx.fillStyle = PAL.wood;
      ctx.fillRect(st.goal.x + 4, st.goal.y + 4, st.goal.w - 8, st.goal.h - 4);
      ctx.fillStyle = PAL.gold;
      ctx.fillRect(st.goal.x + st.goal.w - 14, st.goal.y + 34, 6, 6);
    }

    // NPCs
    if (st.npc) {
      if (st.npc.id === 'tika') drawTikaSprite(ctx, st.npc.x, st.npc.y, 2);
      else drawFarellSprite(ctx, st.npc.x, st.npc.y, 2, false);
    }

    // Stage 3 reveal & party
    if (this.stageIdx === 2) {
      if (!st.lightsOn) {
        drawSilhouette(ctx, st.revealSpot.x, st.revealSpot.y, 2.2);
      } else {
        drawFarellSprite(ctx, st.revealSpot.x, st.revealSpot.y, 2, true);
        if (st.partyShown) {
          const p = st.partyEnterT ?? 1;
          const ease = 1 - Math.pow(1 - p, 2);
          const naqiX = 110 + ease * (290 - 110);
          const tikaX = 60 + ease * (240 - 60);
          const bounce = p < 1 ? Math.abs(Math.sin(this.time * 14)) * -6 : 0;
          drawNaqiSprite(ctx, naqiX, 212 + bounce, 2);
          drawTikaSprite(ctx, tikaX, 212 + bounce, 2);
          drawCake(ctx, naqiX + 55, 228 + bounce, 2);
        }
      }
    }

    // Player (Bram custom or uploaded photo face!)
    drawBramSprite(ctx, this.player.x - 5, this.player.y - 4, 2, this.bramOpts, this.player.frame);

    // Dust & Confetti
    this.particles.forEach((pt) => {
      ctx.fillStyle = pt.color;
      ctx.fillRect(pt.x, pt.y, 4, 4);
    });
    this.confetti.forEach((c) => {
      ctx.fillStyle = c.color;
      ctx.fillRect(c.x, c.y, c.size, c.size);
    });

    // Dark castle spotlight mask when lights are off
    if (st.dark && !st.lightsOn) {
      const lx = this.player.x + this.player.w / 2;
      const ly = this.player.y + this.player.h / 2;
      const mask = ctx.createRadialGradient(lx, ly, 36, lx, ly, 165);
      mask.addColorStop(0, 'rgba(255, 243, 196, 0.08)');
      mask.addColorStop(0.55, 'rgba(31, 24, 36, 0.72)');
      mask.addColorStop(1, 'rgba(20, 15, 26, 0.96)');
      ctx.fillStyle = mask;
      ctx.fillRect(0, 0, st.width, st.height);
    }

    // World-space floating alert bubble directly above interactable object/NPC!
    this.alertScreenRect = null;
    if (this.interactTarget && !this.locked) {
      const bob = Math.sin(this.time * 6) * 3;
      const ax = this.interactTarget.x;
      const ay = this.interactTarget.y - 16 + bob;
      ctx.font = 'bold 10px "Silkscreen", monospace';
      const tw = ctx.measureText(this.interactTarget.label).width;
      const bw = tw + 16;
      const bh = 22;
      const bx = ax - bw / 2;
      const by = ay - bh / 2;

      ctx.fillStyle = PAL.ink;
      ctx.fillRect(bx - 2, by - 2, bw + 4, bh + 4);
      ctx.fillStyle = PAL.gold;
      ctx.fillRect(bx, by, bw, bh);
      // Small pointer triangle
      ctx.fillStyle = PAL.gold;
      ctx.fillRect(ax - 3, by + bh, 6, 4);

      ctx.fillStyle = PAL.ink;
      ctx.textAlign = 'center';
      ctx.fillText(this.interactTarget.label, ax, by + 14);

      // Save screen-space rect for direct canvas tapping
      this.alertScreenRect = {
        x: (bx - camX) * scale,
        y: (by - camY) * scale,
        w: bw * scale,
        h: bh * scale,
      };
    }

    ctx.restore();
  }
}
