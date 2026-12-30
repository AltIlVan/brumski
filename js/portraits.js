import { PAL } from './palette.js';

function px(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

/**
 * Draw 48x48 dialog portrait
 */
export function drawPortrait(canvas, speaker, bramOpts = {}) {
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Soft background per character
  const bg = {
    bram: '#3A314C',
    tika: '#2F4359',
    farell: '#4A312C',
    farell_makeup: '#592B3D',
    naqi: '#4C3346',
  };
  ctx.fillStyle = bg[speaker] || '#3A314C';
  ctx.fillRect(0, 0, 48, 48);

  if (speaker === 'bram') {
    const { hair = 'short', acc = 'none', shirt = 'cream', expr = 'flat', photoImg = null } = bramOpts;
    const shirtC = shirt === 'green' ? PAL.grass : shirt === 'plum' ? PAL.dusk : PAL.cream;
    px(ctx, 10, 34, 28, 14, PAL.ink);
    px(ctx, 12, 36, 24, 12, shirtC);

    if (photoImg && photoImg.complete && photoImg.naturalWidth > 0) {
      px(ctx, 9, 6, 30, 30, PAL.ink);
      const iw = photoImg.naturalWidth;
      const ih = photoImg.naturalHeight;
      const sq = Math.min(iw, ih);
      ctx.drawImage(photoImg, (iw - sq) / 2, (ih - sq) / 2, sq, sq, 11, 8, 26, 26);
      return;
    }

    px(ctx, 12, 10, 24, 26, PAL.ink);
    px(ctx, 14, 12, 20, 22, PAL.skin);
    // Hair
    px(ctx, 10, 6, 28, 9, PAL.hairDk);
    if (hair === 'messy') {
      px(ctx, 14, 3, 6, 4, PAL.hairDk);
      px(ctx, 26, 4, 8, 4, PAL.hairDk);
    } else if (hair === 'side') {
      px(ctx, 10, 12, 6, 8, PAL.hairDk);
    }
    // Eyes
    if (expr === 'sleepy') {
      px(ctx, 18, 22, 4, 2, PAL.ink);
      px(ctx, 26, 22, 4, 2, PAL.ink);
    } else {
      px(ctx, 18, 20, 4, 4, PAL.ink);
      px(ctx, 26, 20, 4, 4, PAL.ink);
      px(ctx, 19, 20, 2, 2, PAL.cream);
      px(ctx, 27, 20, 2, 2, PAL.cream);
    }
    // Mouth
    if (expr === 'smirk') {
      px(ctx, 20, 29, 8, 2, PAL.ink);
      px(ctx, 28, 27, 2, 2, PAL.ink);
    } else {
      px(ctx, 20, 29, 8, 2, PAL.ink);
    }
    if (acc === 'glasses') {
      px(ctx, 16, 19, 8, 6, PAL.ink);
      px(ctx, 24, 19, 8, 6, PAL.ink);
      px(ctx, 18, 21, 4, 2, PAL.cream);
      px(ctx, 26, 21, 4, 2, PAL.cream);
    } else if (acc === 'cap') {
      px(ctx, 8, 4, 32, 7, PAL.sunset);
      px(ctx, 8, 9, 36, 3, PAL.ink);
    }
  } else if (speaker === 'tika') {
    // Hijab
    px(ctx, 8, 6, 32, 34, PAL.ink);
    px(ctx, 10, 8, 28, 30, '#8AD0EB');
    px(ctx, 10, 36, 28, 12, PAL.sky);
    // Face
    px(ctx, 14, 13, 20, 19, PAL.skin);
    // Sweet eyes + glasses
    px(ctx, 15, 19, 8, 6, PAL.ink);
    px(ctx, 25, 19, 8, 6, PAL.ink);
    px(ctx, 23, 21, 2, 2, PAL.ink);
    px(ctx, 17, 21, 4, 2, PAL.cream);
    px(ctx, 27, 21, 4, 2, PAL.cream);
    px(ctx, 15, 25, 3, 2, PAL.pink);
    px(ctx, 30, 25, 3, 2, PAL.pink);
    px(ctx, 20, 27, 8, 2, PAL.pink);
  } else if (speaker === 'naqi') {
    // Long cute hair
    px(ctx, 7, 6, 34, 40, PAL.ink);
    px(ctx, 9, 8, 30, 36, PAL.dirt);
    px(ctx, 11, 36, 26, 12, PAL.sunset);
    px(ctx, 14, 12, 20, 22, PAL.skin);
    // Bangs + clip
    px(ctx, 12, 8, 24, 6, PAL.dirt);
    px(ctx, 29, 8, 6, 3, PAL.gold);
    // Eyes
    px(ctx, 17, 20, 4, 5, PAL.ink);
    px(ctx, 27, 20, 4, 5, PAL.ink);
    px(ctx, 18, 20, 2, 2, PAL.cream);
    px(ctx, 28, 20, 2, 2, PAL.cream);
    // Cute bratty smirk
    px(ctx, 20, 29, 8, 2, PAL.pink);
    px(ctx, 28, 27, 2, 2, PAL.pink);
  } else if (speaker === 'farell' || speaker === 'farell_makeup') {
    const mk = speaker === 'farell_makeup';
    // Outfit
    px(ctx, 8, 35, 32, 13, PAL.ink);
    if (mk) {
      px(ctx, 10, 37, 28, 11, PAL.pink);
      px(ctx, 16, 37, 16, 4, PAL.cream);
    } else {
      px(ctx, 10, 37, 10, 11, PAL.orangeDk);
      px(ctx, 28, 37, 10, 11, PAL.orangeDk);
      px(ctx, 20, 37, 8, 11, PAL.dirt);
    }
    // Hair / wig
    px(ctx, 8, 5, 32, 30, PAL.hairDk);
    if (mk) {
      px(ctx, 12, 4, 8, 4, PAL.pink); // bow
    }
    // Face
    px(ctx, 13, 12, 22, 22, PAL.skin);
    if (mk) {
      // Heavy eyeshadow, blush, overlined lipstick
      px(ctx, 15, 17, 8, 3, PAL.sky);
      px(ctx, 25, 17, 8, 3, PAL.sky);
      px(ctx, 13, 25, 5, 4, PAL.pink);
      px(ctx, 30, 25, 5, 4, PAL.pink);
      px(ctx, 18, 28, 12, 4, PAL.pink);
      px(ctx, 20, 29, 8, 1, PAL.cream);
    } else {
      px(ctx, 20, 29, 8, 2, PAL.ink);
    }
    // Glasses
    px(ctx, 14, 19, 9, 6, PAL.ink);
    px(ctx, 25, 19, 9, 6, PAL.ink);
    px(ctx, 23, 21, 2, 2, PAL.ink);
    px(ctx, 16, 21, 5, 2, PAL.cream);
    px(ctx, 27, 21, 5, 2, PAL.cream);
  }
}

/**
 * Special 64x64 close-up reveal portrait: Farell full makeup!
 */
export function drawFarellRevealPortrait(canvas) {
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, 64, 64);

  // Warm spotlight bg
  ctx.fillStyle = PAL.glow;
  ctx.fillRect(0, 0, 64, 64);

  // Subtle sunburst stripes
  ctx.fillStyle = '#FCE6A2';
  for (let i = 0; i < 64; i += 16) {
    ctx.fillRect(i, 0, 6, 64);
  }

  // Shoulders / cute dress
  px(ctx, 10, 46, 44, 18, PAL.ink);
  px(ctx, 13, 49, 38, 15, PAL.pink);
  px(ctx, 20, 49, 24, 6, PAL.cream);

  // Slightly askew long wig
  px(ctx, 8, 6, 48, 42, PAL.ink);
  px(ctx, 10, 8, 44, 38, PAL.hairDk);
  // Big pink bow on side
  px(ctx, 10, 4, 14, 8, PAL.ink);
  px(ctx, 12, 6, 10, 4, PAL.pink);
  px(ctx, 16, 6, 2, 4, PAL.gold);

  // Face
  px(ctx, 16, 16, 32, 30, PAL.ink);
  px(ctx, 18, 18, 28, 26, PAL.skin);

  // Too much blue eyeshadow
  px(ctx, 20, 23, 10, 4, PAL.sky);
  px(ctx, 34, 23, 10, 4, PAL.sky);
  // Lashes
  px(ctx, 19, 25, 2, 2, PAL.ink);
  px(ctx, 43, 25, 2, 2, PAL.ink);

  // Glasses (still Farell!)
  px(ctx, 19, 26, 12, 8, PAL.ink);
  px(ctx, 33, 26, 12, 8, PAL.ink);
  px(ctx, 31, 29, 2, 2, PAL.ink);
  px(ctx, 21, 28, 8, 4, PAL.cream);
  px(ctx, 35, 28, 8, 4, PAL.cream);
  // Deadpan pupils
  px(ctx, 24, 29, 3, 3, PAL.ink);
  px(ctx, 38, 29, 3, 3, PAL.ink);

  // Heavy circular blush
  px(ctx, 19, 35, 6, 5, PAL.pink);
  px(ctx, 39, 35, 6, 5, PAL.pink);

  // Overlined bright lipstick smile
  px(ctx, 24, 39, 16, 5, PAL.pink);
  px(ctx, 26, 40, 12, 1, PAL.cream);
  px(ctx, 40, 38, 2, 2, PAL.pink);
}
