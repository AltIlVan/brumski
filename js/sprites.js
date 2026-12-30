import { PAL } from './palette.js';

// Helper to draw a pixel rect cleanly on any context
function px(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

function shirtColor(id) {
  if (id === 'green') return PAL.grass;
  if (id === 'plum') return PAL.dusk;
  return PAL.cream;
}

/**
 * Draw Bram (20x24 logical grid scaled by `s`)
 * Supports optional uploaded photo (`opts.photoImg`) clipped cleanly onto his head!
 */
export function drawBramSprite(ctx, x, y, s = 1, opts = {}, frame = 0) {
  const { hair = 'short', acc = 'none', shirt = 'cream', expr = 'flat', photoImg = null } = opts;
  const o = (dx, dy, w, h, c) => px(ctx, x + dx * s, y + dy * s, w * s, h * s, c);
  const step = frame % 2 === 1 ? 1 : 0;

  // Legs / shoes
  o(5, 19, 4, 4 - step, PAL.ink);
  o(11, 19, 4, 3 + step, PAL.ink);
  o(5, 22 - step, 4, 2, PAL.stoneDk);
  o(11, 21 + step, 4, 2, PAL.stoneDk);

  // Body outline + shirt
  o(4, 12, 12, 8, PAL.ink);
  o(5, 13, 10, 6, shirtColor(shirt));
  // Arms
  o(3, 13, 2, 5, PAL.ink);
  o(15, 13, 2, 5, PAL.ink);
  o(3, 17, 2, 2, PAL.skin);
  o(15, 17, 2, 2, PAL.skin);

  if (photoImg && photoImg.complete && photoImg.naturalWidth > 0) {
    // Draw rounded photo head with crisp outline
    const hx = x + 3 * s;
    const hy = y + 1 * s;
    const hw = 14 * s;
    const hh = 13 * s;
    ctx.save();
    ctx.fillStyle = PAL.ink;
    ctx.fillRect(Math.round(hx - s), Math.round(hy - s), Math.round(hw + 2 * s), Math.round(hh + 2 * s));
    ctx.beginPath();
    ctx.rect(Math.round(hx), Math.round(hy), Math.round(hw), Math.round(hh));
    ctx.clip();
    // Cover-crop photo center square
    const iw = photoImg.naturalWidth;
    const ih = photoImg.naturalHeight;
    const sq = Math.min(iw, ih);
    const sx = (iw - sq) / 2;
    const sy = (ih - sq) / 2;
    ctx.drawImage(photoImg, sx, sy, sq, sq, Math.round(hx), Math.round(hy), Math.round(hw), Math.round(hh));
    ctx.restore();
    return;
  }

  // Head outline + skin
  o(4, 3, 12, 10, PAL.ink);
  o(5, 4, 10, 8, PAL.skin);

  // Hair styles
  if (hair === 'short') {
    o(4, 2, 12, 3, PAL.hairDk);
    o(4, 4, 2, 3, PAL.hairDk);
    o(14, 4, 2, 2, PAL.hairDk);
  } else if (hair === 'messy') {
    o(3, 1, 14, 4, PAL.hairDk);
    o(5, 0, 3, 2, PAL.hairDk);
    o(11, 1, 4, 2, PAL.hairDk);
    o(3, 4, 2, 4, PAL.hairDk);
    o(15, 4, 2, 3, PAL.hairDk);
  } else {
    // side part
    o(4, 2, 12, 3, PAL.hairDk);
    o(4, 4, 3, 4, PAL.hairDk);
    o(10, 4, 6, 2, PAL.hairDk);
  }

  // Eyes & expression
  if (expr === 'sleepy') {
    o(7, 8, 2, 1, PAL.ink);
    o(11, 8, 2, 1, PAL.ink);
  } else {
    o(7, 7, 2, 2, PAL.ink);
    o(11, 7, 2, 2, PAL.ink);
  }
  if (expr === 'smirk') {
    o(8, 10, 4, 1, PAL.ink);
    o(12, 9, 1, 1, PAL.ink);
  } else {
    o(8, 10, 4, 1, PAL.ink);
  }

  // Accessories
  if (acc === 'glasses') {
    o(6, 7, 4, 3, PAL.ink);
    o(10, 7, 4, 3, PAL.ink);
    o(7, 8, 2, 1, PAL.cream);
    o(11, 8, 2, 1, PAL.cream);
    o(9, 8, 2, 1, PAL.ink);
  } else if (acc === 'cap') {
    o(3, 1, 14, 3, PAL.sunset);
    o(3, 3, 16, 1, PAL.ink);
    o(4, 1, 12, 1, PAL.ink);
  }
}

/**
 * Draw Farell (glasses, semi-wolfcut, brown shirt + dark orange jacket)
 */
export function drawFarellSprite(ctx, x, y, s = 1, makeup = false) {
  const o = (dx, dy, w, h, c) => px(ctx, x + dx * s, y + dy * s, w * s, h * s, c);

  // Legs
  o(5, 19, 4, 5, PAL.ink);
  o(11, 19, 4, 5, PAL.ink);

  if (makeup) {
    // Cute pink dress silhouette
    o(3, 12, 14, 8, PAL.ink);
    o(4, 13, 12, 6, PAL.pink);
    o(6, 13, 8, 2, PAL.cream);
    o(2, 13, 2, 5, PAL.skin);
    o(16, 13, 2, 5, PAL.skin);
  } else {
    // Dark orange jacket + brown inner shirt
    o(3, 12, 14, 8, PAL.ink);
    o(4, 13, 4, 6, PAL.orangeDk);
    o(12, 13, 4, 6, PAL.orangeDk);
    o(8, 13, 4, 6, PAL.dirt);
    o(2, 13, 2, 5, PAL.orangeDk);
    o(16, 13, 2, 5, PAL.orangeDk);
    o(2, 17, 2, 2, PAL.skin);
    o(16, 17, 2, 2, PAL.skin);
  }

  // Head
  o(4, 3, 12, 10, PAL.ink);
  o(5, 4, 10, 8, PAL.skin);

  if (makeup) {
    // Long wig slightly askew
    o(3, 1, 14, 4, PAL.hairDk);
    o(2, 4, 3, 10, PAL.hairDk);
    o(15, 4, 3, 9, PAL.hairDk);
    o(5, 1, 4, 2, PAL.pink); // bow clip
    // Heavy eyeshadow + blush + overlined lipstick
    o(6, 6, 3, 1, PAL.sky);
    o(11, 6, 3, 1, PAL.sky);
    o(5, 9, 2, 2, PAL.pink);
    o(13, 9, 2, 2, PAL.pink);
    o(8, 10, 4, 2, PAL.pink);
  } else {
    // Semi-wolfcut hair (longer wispy ends at sides/back)
    o(3, 1, 14, 4, PAL.hairDk);
    o(2, 4, 3, 6, PAL.hairDk);
    o(15, 4, 3, 6, PAL.hairDk);
    o(4, 9, 2, 3, PAL.hairDk);
    o(14, 9, 2, 3, PAL.hairDk);
  }

  // Eyes + glasses
  o(6, 7, 4, 3, PAL.ink);
  o(10, 7, 4, 3, PAL.ink);
  o(7, 8, 2, 1, PAL.cream);
  o(11, 8, 2, 1, PAL.cream);
  if (!makeup) {
    o(8, 10, 4, 1, PAL.ink);
  }
}

/**
 * Draw Tika (hijab / kerudung, glasses, sweet eyes, light blue modest outfit)
 */
export function drawTikaSprite(ctx, x, y, s = 1) {
  const o = (dx, dy, w, h, c) => px(ctx, x + dx * s, y + dy * s, w * s, h * s, c);

  // Modest light blue dress/tunic
  o(4, 12, 12, 11, PAL.ink);
  o(5, 13, 10, 9, PAL.sky);
  o(5, 22, 10, 2, PAL.ink);
  // Hijab drape
  o(3, 2, 14, 12, PAL.ink);
  o(4, 3, 12, 10, '#8AD0EB');
  // Face opening
  o(6, 5, 8, 6, PAL.skin);
  // Sweet eyes + glasses
  o(6, 7, 3, 2, PAL.ink);
  o(11, 7, 3, 2, PAL.ink);
  o(9, 7, 2, 1, PAL.ink);
  o(7, 8, 1, 1, PAL.cream);
  o(12, 8, 1, 1, PAL.cream);
  // Soft smile
  o(8, 10, 4, 1, PAL.pink);
  // Hands
  o(3, 14, 2, 4, PAL.sky);
  o(15, 14, 2, 4, PAL.sky);
}

/**
 * Draw Naqi (long cute hair, slightly bratty but polite)
 */
export function drawNaqiSprite(ctx, x, y, s = 1) {
  const o = (dx, dy, w, h, c) => px(ctx, x + dx * s, y + dy * s, w * s, h * s, c);

  // Legs
  o(6, 19, 3, 5, PAL.ink);
  o(11, 19, 3, 5, PAL.ink);

  // Cute cream/peach outfit
  o(4, 12, 12, 8, PAL.ink);
  o(5, 13, 10, 6, PAL.sunset);
  o(6, 13, 8, 2, PAL.cream);
  o(3, 13, 2, 5, PAL.skin);
  o(15, 13, 2, 5, PAL.skin);

  // Long hair behind & around face
  o(3, 2, 14, 12, PAL.ink);
  o(4, 3, 12, 10, PAL.dirt);
  o(2, 6, 3, 9, PAL.dirt);
  o(15, 6, 3, 9, PAL.dirt);

  // Face
  o(5, 4, 10, 8, PAL.skin);
  // Bangs
  o(5, 3, 10, 2, PAL.dirt);
  // Eyes (cute)
  o(7, 7, 2, 2, PAL.ink);
  o(11, 7, 2, 2, PAL.ink);
  o(7, 7, 1, 1, PAL.cream);
  o(11, 7, 1, 1, PAL.cream);
  // Slight bratty smirk
  o(8, 10, 4, 1, PAL.pink);
  // Tiny hair clip
  o(12, 3, 2, 1, PAL.gold);
}

/**
 * Draw hunched silhouette for the dark castle reveal
 */
export function drawSilhouette(ctx, x, y, s = 1) {
  const o = (dx, dy, w, h, c) => px(ctx, x + dx * s, y + dy * s, w * s, h * s, c);
  o(2, 12, 16, 10, '#140F1A');
  o(4, 8, 11, 7, '#140F1A');
  o(1, 15, 4, 6, '#140F1A');
  o(14, 14, 5, 7, '#140F1A');
}

/**
 * Draw Birthday Cake sprite
 */
export function drawCake(ctx, x, y, s = 1) {
  const o = (dx, dy, w, h, c) => px(ctx, x + dx * s, y + dy * s, w * s, h * s, c);
  // Plate
  o(1, 14, 18, 2, PAL.cream);
  // Cake base
  o(3, 8, 14, 6, PAL.ink);
  o(4, 9, 12, 4, PAL.peach);
  o(4, 9, 12, 2, PAL.cream);
  o(5, 11, 2, 1, PAL.pink);
  o(9, 11, 2, 1, PAL.pink);
  o(13, 11, 2, 1, PAL.pink);
  // Candles "2" "2" vibe
  o(6, 4, 2, 4, PAL.sky);
  o(12, 4, 2, 4, PAL.sky);
  // Flames
  o(6, 2, 2, 2, PAL.gold);
  o(12, 2, 2, 2, PAL.gold);
}

/**
 * Draw collectible industrial Pipe segment (Teknik Lingkungan)
 */
export function drawPipeItem(ctx, x, y, s = 1) {
  const o = (dx, dy, w, h, c) => px(ctx, x + dx * s, y + dy * s, w * s, h * s, c);
  o(0, 4, 4, 10, PAL.ink);
  o(1, 5, 2, 8, PAL.grass);
  o(3, 5, 14, 8, PAL.ink);
  o(4, 6, 12, 6, PAL.sky);
  o(4, 6, 12, 2, PAL.cream);
  o(16, 4, 4, 10, PAL.ink);
  o(17, 5, 2, 8, PAL.grass);
}
