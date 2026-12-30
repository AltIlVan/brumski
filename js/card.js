import { PAL } from './palette.js';
import {
  drawBramSprite,
  drawFarellSprite,
  drawTikaSprite,
  drawNaqiSprite,
  drawCake,
} from './sprites.js';

/**
 * Render 1080x1920 IG Story card respecting safe margins:
 * Top >= 269 px, Bottom >= 672 px, Left & Right >= 65 px
 */
export function renderIgCard(canvas, story, bramOpts, stats) {
  const ctx = canvas.getContext('2d');
  const W = 1080;
  const H = 1920;
  ctx.imageSmoothingEnabled = false;

  // Warm dusk -> castle night background
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#3D2E52');
  bg.addColorStop(0.5, '#2A2139');
  bg.addColorStop(1, '#1F1824');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Pixel stars across canvas
  ctx.fillStyle = PAL.glow;
  for (let i = 0; i < 42; i++) {
    const sx = (i * 197 + 40) % (W - 80) + 40;
    const sy = (i * 131 + 60) % (H - 120) + 60;
    const sz = i % 3 === 0 ? 8 : 5;
    ctx.fillRect(sx, sy, sz, sz);
  }

  // Safe zone frame: x=65..1015 (w=950), y=270..1248 (h=978)
  const fx = 65;
  const fy = 275;
  const fw = 950;
  const fh = 965;

  // Card backing
  ctx.fillStyle = '#332944';
  ctx.fillRect(fx, fy, fw, fh);
  ctx.lineWidth = 10;
  ctx.strokeStyle = PAL.ink;
  ctx.strokeRect(fx, fy, fw, fh);

  // Inner gold accent border
  ctx.lineWidth = 4;
  ctx.strokeStyle = PAL.gold;
  ctx.strokeRect(fx + 18, fy + 18, fw - 36, fh - 36);

  // Header Badge
  ctx.fillStyle = PAL.sunset;
  ctx.fillRect(fx + 275, fy + 58, 400, 52);
  ctx.lineWidth = 4;
  ctx.strokeStyle = PAL.ink;
  ctx.strokeRect(fx + 275, fy + 58, 400, 52);

  ctx.fillStyle = PAL.ink;
  ctx.font = 'bold 26px "Silkscreen", monospace';
  ctx.textAlign = 'center';
  ctx.fillText('29 DESEMBER 2004', W / 2, fy + 94);

  // Main Title
  ctx.fillStyle = PAL.cream;
  ctx.font = 'bold 64px "Pixelify Sans", sans-serif';
  ctx.fillText(`HBD ${story.meta.birthdayName.toUpperCase()}!`, W / 2, fy + 190);

  ctx.fillStyle = PAL.gold;
  ctx.font = 'bold 34px "Pixelify Sans", sans-serif';
  ctx.fillText(`${story.meta.age} tahun • ${story.meta.cardSubtitle}`, W / 2, fy + 242);

  // Stage Floor for pixel characters
  ctx.fillStyle = '#251D33';
  ctx.fillRect(fx + 48, fy + 290, fw - 96, 330);
  ctx.fillStyle = PAL.stone;
  ctx.fillRect(fx + 48, fy + 575, fw - 96, 45);
  ctx.fillStyle = PAL.ink;
  ctx.fillRect(fx + 48, fy + 570, fw - 96, 6);

  // Draw the 4 friends + cake (pixel scale 9)
  const sp = 9;
  const charY = fy + 356;
  drawTikaSprite(ctx, fx + 88, charY, sp);
  drawNaqiSprite(ctx, fx + 278, charY, sp);
  drawBramSprite(ctx, fx + 478, charY, sp, bramOpts, 0);
  drawFarellSprite(ctx, fx + 678, charY, sp, true);
  drawCake(ctx, fx + 422, fy + 482, 5);

  // Character labels
  ctx.font = 'bold 22px "Silkscreen", monospace';
  ctx.fillStyle = PAL.cream;
  ctx.fillText('TIKA', fx + 178, fy + 602);
  ctx.fillText('NAQI', fx + 368, fy + 602);
  ctx.fillText('BRAM', fx + 568, fy + 602);
  ctx.fillText('FARELL*', fx + 768, fy + 602);

  // Stats 2x2 grid
  const boxes = [
    { label: 'KOIN', value: `${stats.coins}` },
    { label: 'JATUH', value: `${stats.falls}x` },
    { label: 'CLUE MAKEUP', value: `${stats.clues}/2` },
    { label: 'LEVEL KAGET', value: '100%' },
  ];
  const bw = 410;
  const bh = 110;
  boxes.forEach((b, i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const bx = fx + 52 + col * (bw + 26);
    const by = fy + 656 + row * (bh + 22);
    ctx.fillStyle = '#403454';
    ctx.fillRect(bx, by, bw, bh);
    ctx.lineWidth = 4;
    ctx.strokeStyle = PAL.ink;
    ctx.strokeRect(bx, by, bw, bh);

    ctx.textAlign = 'left';
    ctx.fillStyle = PAL.peach;
    ctx.font = 'bold 22px "Silkscreen", monospace';
    ctx.fillText(b.label, bx + 24, by + 40);

    ctx.fillStyle = PAL.cream;
    ctx.font = 'bold 42px "Pixelify Sans", sans-serif';
    ctx.fillText(b.value, bx + 24, by + 88);
  });

  // Footer note inside safe zone
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(247, 241, 229, 0.72)';
  ctx.font = '24px "Pixelify Sans", sans-serif';
  ctx.fillText('*totalitas pake wig & lipstik demi surprise', W / 2, fy + 932);
}

export async function shareOrDownloadCard(canvas, feedbackEl) {
  const showMsg = (msg) => {
    feedbackEl.textContent = msg;
    feedbackEl.classList.remove('hidden');
  };

  canvas.toBlob(async (blob) => {
    if (!blob) return;
    const file = new File([blob], 'hbd-bram-22.png', { type: 'image/png' });

    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({
          files: [file],
          title: '', // Empty title prevents iOS Safari share sheet issues
        });
        showMsg('Siap dipost ke IG Story!');
        return;
      } catch (err) {
        if (err && err.name === 'AbortError') return;
      }
    }
    downloadCard(canvas);
    showMsg('Gambar disimpan. Tinggal upload ke IG Story!');
  }, 'image/png');
}

export function downloadCard(canvas) {
  const link = document.createElement('a');
  link.download = 'hbd-bram-22.png';
  link.href = canvas.toDataURL('image/png');
  link.click();
}
