import { sfx } from './audio.js';
import { drawBramSprite } from './sprites.js';

const FILTERS = [
  { id: 'pixel', label: 'Retro Pixel', css: 'contrast(1.12) saturate(1.18)' },
  { id: 'warm', label: 'Pixel Warm', css: 'sepia(0.32) saturate(1.25) contrast(1.08)' },
  { id: 'gb', label: 'GB Green', css: 'grayscale(1) sepia(1) hue-rotate(48deg) saturate(1.8) contrast(1.15)' },
  { id: 'normal', label: 'Normal', css: 'none' },
];

function pixelateInto(srcCanvas, w, h, pixelW = 96, pixelH = 72) {
  const tiny = document.createElement('canvas');
  tiny.width = pixelW;
  tiny.height = pixelH;
  const tctx = tiny.getContext('2d');
  tctx.imageSmoothingEnabled = false;
  tctx.drawImage(srcCanvas, 0, 0, pixelW, pixelH);

  const out = document.createElement('canvas');
  out.width = w;
  out.height = h;
  const octx = out.getContext('2d');
  octx.imageSmoothingEnabled = false;
  octx.drawImage(tiny, 0, 0, pixelW, pixelH, 0, 0, w, h);
  return out;
}

export class Photobooth {
  constructor(bramOpts) {
    this.bramOpts = bramOpts;
    this.overlay = document.getElementById('photobooth-overlay');
    this.video = document.getElementById('pb-video');
    this.previewImg = document.getElementById('pb-preview-img');
    this.camLabel = document.getElementById('pb-cam-label');
    this.filterName = document.getElementById('pb-filter-name');
    this.countdownEl = document.getElementById('pb-countdown');
    this.savedBadge = document.getElementById('pb-saved-badge');

    this.active = false;
    this.stream = null;
    this.facingMode = 'user';
    this.filterIdx = 0;
    this.counting = false;
    this.confirming = false;
    this.pendingCanvas = null;
    this.pendingLabel = null;
    this.onDone = null;

    this.photos = []; // Kept in memory only (never localStorage!)
  }

  async open(label, onDone) {
    this.active = true;
    this.onDone = onDone;
    this.counting = false;
    this.camLabel.textContent = label;
    this.savedBadge.classList.add('hidden');
    this.countdownEl.classList.add('hidden');
    this.previewImg.classList.add('hidden');
    this.video.classList.remove('hidden');
    this.overlay.classList.remove('hidden');
    this._applyFilter();

    await this._startStream();
  }

  async _startStream() {
    this._stopStream();
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      this.video.classList.add('hidden');
      return;
    }
    try {
      this.stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: this.facingMode, width: { ideal: 720 }, height: { ideal: 720 } },
        audio: false,
      });
      this.video.srcObject = this.stream;
      this.video.classList.toggle('mirrored', this.facingMode === 'user');
      await this.video.play();
    } catch {
      // Camera denied or unavailable -> user can use Gallery or Skip (Sprite)
      this.video.classList.add('hidden');
    }
  }

  _stopStream() {
    if (this.stream) {
      this.stream.getTracks().forEach((t) => t.stop());
      this.stream = null;
    }
    this.video.srcObject = null;
  }

  _applyFilter() {
    const f = FILTERS[this.filterIdx];
    this.filterName.textContent = f.label;
    this.video.style.filter = f.css;
  }

  handleInput(cmd) {
    if (!this.active || this.counting) return;
    if (this.confirming) {
      if (cmd === 'a') {
        sfx.tap();
        this.confirming = false;
        this._finishPhoto(this.pendingCanvas, this.pendingLabel);
      } else if (cmd === 'b') {
        sfx.tap();
        this.confirming = false;
        this.pendingCanvas = null;
        this.previewImg.classList.add('hidden');
        this.video.classList.remove('hidden');
        this.camLabel.textContent = this.pendingLabel;
        this._applyFilter();
        this._startStream();
      }
      return;
    }
    if (cmd === 'left') {
      sfx.tap();
      this.filterIdx = (this.filterIdx - 1 + FILTERS.length) % FILTERS.length;
      this._applyFilter();
    } else if (cmd === 'right') {
      sfx.tap();
      this.filterIdx = (this.filterIdx + 1) % FILTERS.length;
      this._applyFilter();
    } else if (cmd === 'b') {
      sfx.tap();
      this.facingMode = this.facingMode === 'user' ? 'environment' : 'user';
      this._startStream();
    } else if (cmd === 'a') {
      if (this.stream && this.video.readyState >= 2) {
        this._startCountdown();
      } else {
        this._saveSpriteFallback(this.camLabel.textContent);
      }
    }
  }

  _startCountdown() {
    this.counting = true;
    let n = 3;
    this.countdownEl.textContent = String(n);
    this.countdownEl.classList.remove('hidden');
    sfx.tap();

    const tick = setInterval(() => {
      n -= 1;
      if (n <= 0) {
        clearInterval(tick);
        this.countdownEl.classList.add('hidden');
        this._captureVideo();
      } else {
        this.countdownEl.textContent = String(n);
        sfx.tap();
      }
    }, 650);
  }

  _captureVideo() {
    sfx.shutter();
    const out = document.createElement('canvas');
    out.width = 720;
    out.height = 540;
    const ctx = out.getContext('2d');
    const f = FILTERS[this.filterIdx];
    ctx.filter = f.css;

    const vw = this.video.videoWidth || 720;
    const vh = this.video.videoHeight || 540;
    const targetRatio = 720 / 540;
    let sw = vw, sh = vh, sx = 0, sy = 0;
    if (vw / vh > targetRatio) {
      sw = vh * targetRatio;
      sx = (vw - sw) / 2;
    } else {
      sh = vw / targetRatio;
      sy = (vh - sh) / 2;
    }

    ctx.save();
    if (this.facingMode === 'user') {
      ctx.translate(720, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(this.video, sx, sy, sw, sh, 0, 0, 720, 540);
    ctx.restore();
    ctx.filter = 'none';

    const finalCanvas = f.id === 'normal' ? out : pixelateInto(out, 720, 540, 96, 72);
    this._showPreview(finalCanvas, this.camLabel.textContent);
  }

  _showPreview(canvas, label) {
    this._stopStream();
    this.counting = false;
    this.confirming = true;
    this.pendingCanvas = canvas;
    this.pendingLabel = label;
    this.previewImg.src = canvas.toDataURL('image/jpeg', 0.85);
    this.video.classList.add('hidden');
    this.previewImg.classList.remove('hidden');
    this.camLabel.textContent = 'PREVIEW FOTO';
    this.filterName.textContent = 'A: PAKAI  •  B: ULANGI';
  }

  _saveImageElement(img, label) {
    sfx.shutter();
    const out = document.createElement('canvas');
    out.width = 720;
    out.height = 540;
    const ctx = out.getContext('2d');
    const ratio = 720 / 540;
    let sw = img.naturalWidth, sh = img.naturalHeight, sx = 0, sy = 0;
    if (sw / sh > ratio) {
      sw = sh * ratio;
      sx = (img.naturalWidth - sw) / 2;
    } else {
      sh = sw / ratio;
      sy = (img.naturalHeight - sh) / 2;
    }
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, 720, 540);
    const f = FILTERS[this.filterIdx];
    const finalCanvas = f.id === 'normal' ? out : pixelateInto(out, 720, 540, 96, 72);
    this._finishPhoto(finalCanvas, label);
  }

  _saveSpriteFallback(label) {
    const out = document.createElement('canvas');
    out.width = 240;
    out.height = 180;
    const ctx = out.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = '#3D2E52';
    ctx.fillRect(0, 0, 240, 180);
    ctx.fillStyle = '#2A2139';
    ctx.fillRect(0, 130, 240, 50);
    drawBramSprite(ctx, 80, 32, 4, this.bramOpts, 0);
    ctx.fillStyle = '#F4D35E';
    ctx.font = 'bold 14px "Silkscreen", monospace';
    ctx.fillText(label, 12, 22);
    this._finishPhoto(out, label);
  }

  _finishPhoto(canvas, label) {
    const dataUrl = canvas.toDataURL('image/jpeg', 0.82);
    const img = new Image();
    img.src = dataUrl;
    this.photos.push({ label, img, canvas });

    this._stopStream();
    this.savedBadge.classList.remove('hidden');
    setTimeout(() => {
      this.savedBadge.classList.add('hidden');
      this.overlay.classList.add('hidden');
      this.active = false;
      this.counting = false;
      if (this.onDone) this.onDone();
    }, 650);
  }
}
