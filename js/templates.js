import { PAL } from './palette.js';
import {
  drawBramSprite,
  drawFarellSprite,
  drawTikaSprite,
  drawNaqiSprite,
  drawCake,
} from './sprites.js';

// Offscreen 270x480 low-res pixel canvas (upscaled 4x integer scale -> 1080x1920)
const off = document.createElement('canvas');
off.width = 270;
off.height = 480;
const octx = off.getContext('2d');

// Helper: cover-crop image/canvas into a pixel slot
function drawCoverPhoto(ctx, photo, x, y, w, h, crtOn = true) {
  ctx.fillStyle = '#1F1824';
  ctx.fillRect(x, y, w, h);
  const src = photo && (photo.canvas || (photo.img && photo.img.complete && photo.img.naturalWidth > 0 ? photo.img : null));
  if (src) {
    const sw = src.width || src.naturalWidth;
    const sh = src.height || src.naturalHeight;
    const tr = w / h;
    let cw = sw, ch = sh, sx = 0, sy = 0;
    if (sw / sh > tr) {
      cw = sh * tr;
      sx = (sw - cw) / 2;
    } else {
      ch = sw / tr;
      sy = (sh - ch) / 2;
    }
    ctx.drawImage(src, sx, sy, cw, ch, x, y, w, h);
  } else {
    ctx.fillStyle = '#332944';
    ctx.fillRect(x + 2, y + 2, w - 4, h - 4);
    ctx.fillStyle = PAL.gold;
    ctx.font = 'bold 8px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('NO CAM', x + w / 2, y + h / 2 + 3);
  }
  if (crtOn) {
    ctx.fillStyle = 'rgba(31, 24, 36, 0.16)';
    for (let sy = y; sy < y + h; sy += 2) {
      ctx.fillRect(x, sy, w, 1);
    }
  }
}

// Bayer 2x2 ordered dither helper for authentic Y2K silver CRT housing
function fillDitherSilver(ctx, x, y, w, h) {
  for (let py = y; py < y + h; py += 2) {
    for (let px = x; px < x + w; px += 2) {
      ctx.fillStyle = ((px + py) / 2) % 2 === 0 ? '#B8BDC4' : '#9AA0A8';
      ctx.fillRect(px, py, 2, 2);
    }
  }
}

/**
 * Render one frame of an animated pixel-art IG template.
 * `t` = elapsed time in seconds (loop 0..7.5s).
 * Stepped animation (~9 fps inside 30 fps output).
 */
export function renderTemplateFrame(outCanvas, tplId, config, story, bramOpts, stats, photos, t, opts = {}) {
  const { crtOn = true, debugSlots = false } = opts;
  const W = config.canvas.lowW; // 270
  const H = config.canvas.lowH; // 480
  const b = config.branding;
  const step = Math.floor(t * 9); // stepped retro animation
  const bob = step % 2 === 0 ? 0 : -1;

  octx.imageSmoothingEnabled = false;
  octx.clearRect(0, 0, W, H);

  if (tplId === 'bramtv') {
    // 1. BRAM·TV (Y2K Silver CRT)
    octx.fillStyle = '#2A2139';
    octx.fillRect(0, 0, W, H);
    // Subtle background grid
    octx.fillStyle = '#362B47';
    for (let i = 0; i < W; i += 12) octx.fillRect(i, 0, 1, H);
    for (let j = 0; j < H; j += 12) octx.fillRect(0, j, W, 1);

    // Header inside safe zone (y >= 68)
    octx.fillStyle = PAL.gold;
    octx.font = 'bold 12px "Silkscreen", monospace';
    octx.textAlign = 'left';
    octx.fillText(b.header, 22, 82);
    octx.textAlign = 'right';
    octx.fillStyle = PAL.peach;
    octx.fillText(b.dateTag, 248, 82);

    // Silver CRT Housing (Bayer 2x2 dither!)
    fillDitherSilver(octx, 20, 90, 230, 210);
    octx.strokeStyle = PAL.ink;
    octx.lineWidth = 3;
    octx.strokeRect(20, 90, 230, 210);
    // Top-left bevel highlight
    octx.fillStyle = '#E6EAF0';
    octx.fillRect(22, 92, 226, 3);
    octx.fillRect(22, 92, 3, 206);
    // Bottom-right shadow
    octx.fillStyle = '#5E6470';
    octx.fillRect(22, 294, 226, 4);

    // Inner dark screen bezel
    octx.fillStyle = PAL.ink;
    octx.fillRect(32, 98, 206, 162);

    // 2x2 CCTV photo grid
    const slots = config.templates.bramtv.slots;
    slots.forEach((s, i) => {
      drawCoverPhoto(octx, photos[i] || photos[0], s.x, s.y, s.w, s.h, crtOn);
      octx.fillStyle = 'rgba(31,24,36,0.75)';
      octx.fillRect(s.x + 2, s.y + 2, 34, 9);
      octx.fillStyle = PAL.gold;
      octx.font = 'bold 6px monospace';
      octx.textAlign = 'left';
      octx.fillText(s.id, s.x + 4, s.y + 9);
    });

    // Moving scanline bar
    if (crtOn) {
      const scanY = 100 + ((step * 6) % 156);
      octx.fillStyle = 'rgba(255, 243, 196, 0.14)';
      octx.fillRect(36, scanY, 198, 4);
    }

    // Blinking REC dot
    if (Math.floor(t * 2) % 2 === 0) {
      octx.fillStyle = '#FF4655';
      octx.fillRect(216, 102, 5, 5);
    }

    // Speaker grille + Emboss BRAM·TV
    octx.fillStyle = '#5E6470';
    for (let sx = 34; sx < 76; sx += 5) octx.fillRect(sx, 272, 2, 16);
    octx.fillStyle = PAL.ink;
    octx.font = 'bold 11px "Silkscreen", monospace';
    octx.textAlign = 'center';
    octx.fillText(b.tvName, 136, 284);
    // Tiny knobs
    octx.fillStyle = '#E6EAF0';
    octx.fillRect(204, 272, 10, 10);
    octx.fillRect(220, 272, 10, 10);

    // Die-cut pixel stickers with 2-frame wiggle
    octx.fillStyle = PAL.pink;
    octx.fillRect(24, 248 + bob, 56, 14);
    octx.strokeStyle = PAL.ink;
    octx.lineWidth = 2;
    octx.strokeRect(24, 248 + bob, 56, 14);
    octx.fillStyle = PAL.cream;
    octx.font = 'bold 7px monospace';
    octx.fillText('PRANKED!', 52, 258 + bob);

    // Mini animated cake
    drawCake(octx, 210, 232 - bob, 1.5);
  } else if (tplId === 'bramboy') {
    // Full-bleed warm yellow diagonal gradient flow (no boxy inner frame!)
    const gradColors = ['#FFD530', '#FFE066', '#FFC145', '#FF9F68', '#FFD530', '#F4D35E'];
    const bgGrad = octx.createLinearGradient(0, 0, W, H);
    const safeT = Number.isFinite(t) && t >= 0 ? t : 0;
    const len = gradColors.length;
    const offset = Math.floor(safeT * 2);
    for (let i = 0; i <= 5; i++) {
      const idx = ((i + offset) % len + len) % len;
      bgGrad.addColorStop(i / 5, gradColors[idx]);
    }
    octx.fillStyle = bgGrad;
    octx.fillRect(0, 0, W, H);

    // Subtle retro diagonal stripes moving gently
    octx.fillStyle = 'rgba(255, 255, 255, 0.12)';
    const stripeOff = (step * 4) % 24;
    for (let d = -H; d < W + H; d += 24) {
      octx.fillRect(d + stripeOff, 0, 6, H);
    }

    // Subtle retro pixel dots across full background
    octx.fillStyle = 'rgba(31, 24, 36, 0.06)';
    for (let y = 8; y < H; y += 16) {
      for (let x = 8; x < W; x += 16) octx.fillRect(x, y, 2, 2);
    }

    // Animated pixel confetti
    const confColors = [PAL.pink, PAL.sky, PAL.grass, PAL.sunset, PAL.cream];
    for (let i = 0; i < 24; i++) {
      const cx = (i * 37 + 14) % (W - 10);
      const cy = ((i * 53) + step * 5) % H;
      octx.fillStyle = confColors[i % confColors.length];
      octx.fillRect(cx, cy, 4, 4);
    }

    // Fun Header Banner inside safe zone (y >= 68)
    octx.fillStyle = PAL.ink;
    octx.fillRect(28, 68, 214, 22);
    octx.fillStyle = PAL.pink;
    octx.fillRect(30, 70, 210, 18);
    octx.fillStyle = PAL.cream;
    octx.font = 'bold 10px "Silkscreen", monospace';
    octx.textAlign = 'center';
    octx.fillText('HAPPY BDAY BRAM!', 135, 83);

    // Sub-tagline
    octx.fillStyle = '#7A5E04';
    octx.font = 'bold 7px "Silkscreen", monospace';
    octx.fillText(`LVL ${b.age} • 29 DES 2004 • QUEST CLEAR`, 135, 100);

    // Black Game Boy screen bezel (curved bottom like real handheld!)
    octx.fillStyle = '#1B1821';
    octx.fillRect(24, 106, 222, 162);
    octx.strokeStyle = PAL.ink;
    octx.lineWidth = 3;
    octx.strokeRect(24, 106, 222, 162);

    // Tiny power LED
    octx.fillStyle = Math.floor(t * 3) % 2 === 0 ? '#FF4655' : '#8A222B';
    octx.fillRect(31, 160, 4, 4);

    // Exact 4:3 LCD screen slot (168x126):
    // 0.0..2.4s = Animated MINI-GAMEPLAY intro (Bram runs, jumps & grabs coin!)
    // 2.4..7.5s = Retro pixelated photobooth selfie + PRANKED! sticker + cake
    const sx = 51;
    const sy = 113;
    const sw = 168;
    const sh = 126;

    if (t < 2.4) {
      // Mini sky & grass stage
      octx.fillStyle = PAL.peach;
      octx.fillRect(sx, sy, sw, sh);
      octx.fillStyle = PAL.sunset;
      octx.fillRect(sx, sy + 64, sw, 62);
      octx.fillStyle = PAL.ink;
      octx.fillRect(sx, sy + 96, sw, 30);
      octx.fillStyle = PAL.grass;
      octx.fillRect(sx, sy + 98, sw, 10);
      octx.fillStyle = PAL.dirt;
      octx.fillRect(sx, sy + 108, sw, 18);

      // Tiny HUD
      octx.fillStyle = PAL.ink;
      octx.font = 'bold 6px "Silkscreen", monospace';
      octx.textAlign = 'left';
      octx.fillText('STAGE 1', sx + 6, sy + 12);
      const gotCoin = t > 1.25;
      octx.textAlign = 'right';
      octx.fillText(gotCoin ? 'COIN: 1' : 'COIN: 0', sx + sw - 6, sy + 12);

      // Bram running & jumping
      const prog = t / 2.4;
      const bx = sx + 12 + prog * 96;
      const jumpPhase = t > 0.85 && t < 1.65 ? Math.sin(((t - 0.85) / 0.8) * Math.PI) : 0;
      const by = sy + 50 - jumpPhase * 28;
      drawBramSprite(octx, bx, by, 2, bramOpts, step % 2);

      // Gold coin (pops when collected!)
      const coinX = sx + 104;
      const coinY = sy + 44;
      if (!gotCoin) {
        octx.fillStyle = PAL.ink;
        octx.fillRect(coinX - 5, coinY - 5 + bob, 10, 10);
        octx.fillStyle = PAL.gold;
        octx.fillRect(coinX - 4, coinY - 4 + bob, 8, 8);
      } else if (t < 1.75) {
        octx.fillStyle = PAL.glow;
        octx.font = 'bold 7px monospace';
        octx.textAlign = 'center';
        octx.fillText('+1!', coinX, coinY - 4 - (t - 1.25) * 14);
      }

      // Farell waiting on the right waving
      drawFarellSprite(octx, sx + 128, sy + 50, 2, false);
    } else {
      const pIdx = photos.length > 0 ? Math.floor((t - 2.4) / 2.2) % photos.length : 0;
      drawCoverPhoto(octx, photos[pIdx], sx, sy, sw, sh, crtOn);

      // Corner sticker on photo
      octx.fillStyle = PAL.gold;
      octx.fillRect(55, 117, 48, 11);
      octx.fillStyle = PAL.ink;
      octx.font = 'bold 6px monospace';
      octx.textAlign = 'left';
      octx.fillText('PRANKED!', 59, 125);

      // Animated cake on bottom right of photo
      drawCake(octx, 194, 212 - bob, 1.25);
    }

    // Typewriter quote inside bezel below photo
    const quote = t < 3.6 ? 'hehe surprise bram,' : 'gapapa totalitas muah';
    const chars = Math.min(quote.length, Math.floor((t % 3.6) * 14));
    octx.fillStyle = '#0E0C12';
    octx.fillRect(38, 241, 194, 14);
    octx.fillStyle = PAL.gold;
    octx.font = 'bold 7px monospace';
    octx.textAlign = 'center';
    octx.fillText(quote.slice(0, chars), 135, 250);

    // Bezel brand row (cleanly inside bottom of black bezel — NO overlap!)
    octx.fillStyle = '#C4C2CC';
    octx.font = 'bold 7px "Silkscreen", monospace';
    octx.fillText('BRAM BOY COLOR • FARELL·LAB', 135, 264);

    // Bouncing squad lineup with clear NAME LABELS below each sprite!
    const squad = [
      { name: 'TIKA', draw: (y) => drawTikaSprite(octx, 38, y, 2), x: 58, j: step % 4 === 0 ? -3 : 0 },
      { name: 'NAQI', draw: (y) => drawNaqiSprite(octx, 88, y, 2), x: 108, j: step % 4 === 1 ? -3 : 0 },
      { name: 'BRAM', draw: (y) => drawBramSprite(octx, 138, y, 2, bramOpts, step % 2), x: 158, j: step % 4 === 2 ? -3 : 0 },
      { name: 'FARELL*', draw: (y) => drawFarellSprite(octx, 188, y, 2, true), x: 208, j: step % 4 === 3 ? -3 : 0 },
    ];
    squad.forEach((m) => {
      m.draw(276 + m.j);
      octx.fillStyle = PAL.ink;
      octx.font = 'bold 6px "Silkscreen", monospace';
      octx.textAlign = 'center';
      octx.fillText(m.name, m.x, 332);
    });

    // Real RPG game stats pill strip
    octx.fillStyle = '#1B1821';
    octx.fillRect(24, 340, 222, 18);
    octx.fillStyle = PAL.gold;
    octx.font = 'bold 6px "Silkscreen", monospace';
    octx.textAlign = 'center';
    octx.fillText(`KOIN: ${stats.coins}   •   JATUH: ${stats.falls}   •   CLUE: ${stats.clues}/2`, 135, 352);

    // Decorative pixel Game Boy controls in lower yellow body (screams "playable game!")
    // Blue D-pad
    octx.fillStyle = PAL.ink;
    octx.fillRect(52, 376, 16, 44);
    octx.fillRect(38, 390, 44, 16);
    octx.fillStyle = '#3B6FD4';
    octx.fillRect(54, 378, 12, 40);
    octx.fillRect(40, 392, 40, 12);
    octx.fillStyle = '#2A4D96';
    octx.fillRect(56, 394, 8, 8);

    // Red A & Green B buttons
    octx.fillStyle = PAL.ink;
    octx.fillRect(204, 378, 22, 22);
    octx.fillRect(174, 396, 22, 22);
    octx.fillStyle = '#E04545';
    octx.fillRect(206, 380, 18, 18);
    octx.fillStyle = '#3CA35B';
    octx.fillRect(176, 398, 18, 18);
    octx.fillStyle = PAL.cream;
    octx.font = 'bold 8px monospace';
    octx.fillText('A', 215, 392);
    octx.fillText('B', 185, 410);

    // Speaker vents & credit badge
    octx.fillStyle = 'rgba(31, 24, 36, 0.35)';
    for (let sv = 0; sv < 5; sv++) octx.fillRect(116 + sv * 8, 434, 4, 10);
    octx.fillStyle = '#7A5E04';
    octx.font = 'bold 6px "Silkscreen", monospace';
    octx.fillText('MINI-GAME BY FARELL • 2026', 135, 456);
  } else {
    // 3. QUEST LOG (Struk RPG / Arcade)
    octx.fillStyle = '#2A2139';
    octx.fillRect(0, 0, W, H);
    // Receipt paper inside safe zone
    octx.fillStyle = PAL.cream;
    octx.fillRect(22, 70, 226, 240);
    octx.strokeStyle = PAL.ink;
    octx.lineWidth = 3;
    octx.strokeRect(22, 70, 226, 240);

    octx.fillStyle = PAL.ink;
    octx.font = 'bold 9px "Silkscreen", monospace';
    octx.textAlign = 'center';
    octx.fillText(`${b.header} // ${b.estTag}`, 135, 88);
    octx.font = 'bold 8px monospace';
    octx.fillText(`PLAYER: ${b.playerName} (LVL ${b.age})`, 135, 102);

    // Dashed divider
    octx.fillRect(30, 108, 210, 1);

    // Vertical strip of 3 photos
    const slots = config.templates.questlog.slots;
    slots.forEach((s, i) => {
      drawCoverPhoto(octx, photos[i] || photos[0], s.x, s.y, s.w, s.h, crtOn);
    });

    // Stats block right of photo strip
    octx.textAlign = 'left';
    octx.fillStyle = PAL.ink;
    octx.font = 'bold 8px monospace';
    const sx = 98;
    octx.fillText(`KOIN   : ${stats.coins}`, sx, 128);
    octx.fillText(`JATUH  : ${stats.falls}x`, sx, 144);
    octx.fillText(`CLUE   : ${stats.clues}/2`, sx, 160);
    octx.fillText(`FOTO   : ${photos.length}`, sx, 176);

    // Animated XP bar LVL 21 -> 22
    const fillPct = Math.min(1, t / 3.2);
    octx.fillText('XP 21->22', sx, 198);
    octx.fillStyle = '#C9C2B6';
    octx.fillRect(sx, 204, 132, 12);
    octx.fillStyle = PAL.grass;
    octx.fillRect(sx, 204, Math.floor(132 * fillPct), 12);
    octx.strokeStyle = PAL.ink;
    octx.lineWidth = 2;
    octx.strokeRect(sx, 204, 132, 12);

    // Dropping red stamp after t >= 2.2s
    if (t >= 2.2) {
      const drop = t < 2.6 ? (2.6 - t) * 20 : 0;
      octx.save();
      octx.translate(164, 244 - drop);
      octx.rotate(-0.12);
      octx.strokeStyle = PAL.pink;
      octx.lineWidth = 2;
      octx.strokeRect(-56, -12, 112, 24);
      octx.fillStyle = PAL.pink;
      octx.font = 'bold 7px "Silkscreen", monospace';
      octx.textAlign = 'center';
      octx.fillText('TERKENA PRANK', 0, -1);
      octx.fillText('TOTALITAS', 0, 8);
      octx.restore();
    }

    // Mini sprites bottom right
    drawBramSprite(octx, 172, 260 + bob, 1.8, bramOpts, 0);
    drawFarellSprite(octx, 206, 260 - bob, 1.8, true);
  }

  // Optional debug slot outlines (?debugSlots=1)
  if (debugSlots) {
    const slots = config.templates[tplId]?.slots || [];
    octx.strokeStyle = '#00FF88';
    octx.lineWidth = 1;
    slots.forEach((s) => {
      octx.strokeRect(s.x, s.y, s.w, s.h);
    });
    octx.strokeStyle = '#FF00AA';
    octx.strokeRect(config.safeZone.x1, config.safeZone.y1, config.safeZone.x2 - config.safeZone.x1, config.safeZone.y2 - config.safeZone.y1);
  }

  // Upscale EXACT 4x integer scale -> 1080x1920 with zero smoothing!
  const ctx = outCanvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, outCanvas.width, outCanvas.height);
  ctx.drawImage(off, 0, 0, W, H, 0, 0, outCanvas.width, outCanvas.height);
}
