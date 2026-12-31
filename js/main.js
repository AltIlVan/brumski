import { sfx } from './audio.js';
import { drawBramSprite } from './sprites.js';
import { runPhoneScene } from './phone.js';
import { GameEngine } from './engine.js';
import { Photobooth } from './camera.js';
import { renderTemplateFrame } from './templates.js';
import { exportVideoMp4, shareOrDownloadBlob, downloadStaticPng } from './exporter.js';

const scenes = {
  customize: document.getElementById('scene-customize'),
  phone: document.getElementById('scene-phone'),
  game: document.getElementById('scene-game'),
  ending: document.getElementById('scene-ending'),
};
const wipeEl = document.getElementById('iris-wipe');
const muteBtn = document.getElementById('mute-btn');
const shareFeedback = document.getElementById('share-feedback');

let story = null;
let tplConfig = null;
let engine = null;
let photobooth = null;
let endingRaf = null;
let activeTpl = 'bramboy';
let crtOn = true;
let lastStats = { coins: 10, falls: 1, clues: 2 };
const params = new URLSearchParams(window.location.search);
const debugSlots = params.get('debugSlots') === '1';

const bramOpts = {
  hair: 'short',
  acc: 'none',
  shirt: 'cream',
  expr: 'flat',
  photoImg: null,
};

function showScene(name) {
  Object.entries(scenes).forEach(([k, el]) => {
    el.classList.toggle('hidden', k !== name);
  });
}

function transitionTo(name, onShown) {
  wipeEl.classList.remove('hidden');
  requestAnimationFrame(() => {
    wipeEl.classList.add('active');
    setTimeout(() => {
      showScene(name);
      if (onShown) onShown();
      wipeEl.classList.remove('active');
      setTimeout(() => wipeEl.classList.add('hidden'), 350);
    }, 320);
  });
}

function createDummyPhotos() {
  return ['CAM 01', 'CAM 02', 'CAM 03', 'CAM 04'].map((label, i) => {
    const c = document.createElement('canvas');
    c.width = 240;
    c.height = 180;
    const ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    const bgs = ['#3D2E52', '#4A3F6B', '#2F4359', '#592B3D'];
    ctx.fillStyle = bgs[i % bgs.length];
    ctx.fillRect(0, 0, 240, 180);
    drawBramSprite(ctx, 80, 32, 4, bramOpts, i % 2);
    ctx.fillStyle = '#F4D35E';
    ctx.font = 'bold 14px monospace';
    ctx.fillText(label, 12, 22);
    return { label, canvas: c };
  });
}

function initCustomize() {
  const preview = document.getElementById('customize-preview');
  const pCtx = preview.getContext('2d');

  const renderPreview = () => {
    pCtx.imageSmoothingEnabled = false;
    pCtx.clearRect(0, 0, preview.width, preview.height);
    drawBramSprite(pCtx, 10, 12, 5, bramOpts, 0);
  };

  Object.entries(story.customize).forEach(([group, items]) => {
    const wrap = document.querySelector(`.custom-opts[data-group="${group}"]`);
    if (!wrap) return;
    wrap.innerHTML = '';
    items.forEach((item) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `opt-btn${bramOpts[group] === item.id ? ' selected' : ''}`;
      btn.textContent = item.label;
      btn.onclick = () => {
        sfx.tap();
        bramOpts[group] = item.id;
        wrap.querySelectorAll('.opt-btn').forEach((b) => b.classList.remove('selected'));
        btn.classList.add('selected');
        renderPreview();
      };
      wrap.appendChild(btn);
    });
  });

  renderPreview();

  document.getElementById('btn-start-phone').onclick = () => {
    sfx.unlock();
    sfx.tap();
    transitionTo('phone', () => {
      runPhoneScene(story, () => startGame(0, false));
    });
  };
}

function startGame(stageIdx = 0, autoReveal = false) {
  if (engine) engine.stop();
  if (endingRaf) cancelAnimationFrame(endingRaf);
  photobooth = new Photobooth(bramOpts);
  transitionTo('game', () => {
    sfx.bootChime();
    engine = new GameEngine(story, bramOpts, photobooth, (stats) => {
      lastStats = stats;
      openEnding();
    });
    engine.resize();
    engine.start(stageIdx, autoReveal);
  });
}

function openEnding(useDummy = false) {
  if (endingRaf) cancelAnimationFrame(endingRaf);
  transitionTo('ending', () => setupEndingUI(useDummy));
}

function setupEndingUI(useDummy = false) {
  const cardCanvas = document.getElementById('ig-card-canvas');
  const tabsWrap = document.getElementById('tpl-tabs');
  const crtToggle = document.getElementById('toggle-crt');
  const progWrap = document.getElementById('export-progress-wrap');
  const progBar = document.getElementById('export-progress-bar');
  const exportBtn = document.getElementById('btn-export-mp4');
  const replayBtn = document.getElementById('btn-replay');

  const photos = (photobooth && photobooth.photos.length > 0 && !useDummy)
    ? photobooth.photos
    : createDummyPhotos();

  const drawAt = (t) => {
    renderTemplateFrame(cardCanvas, activeTpl, tplConfig, story, bramOpts, lastStats, photos, t, {
      crtOn,
      debugSlots,
    });
  };

  let startTime = performance.now();
  const loop = (now) => {
    try {
      const elapsed = Math.max(0, (now - startTime) / 1000);
      const t = elapsed % 7.5;
      drawAt(t);
    } catch (err) {
      shareFeedback.textContent = `Render error: ${err.message}`;
      shareFeedback.classList.remove('hidden');
      return;
    }
    endingRaf = requestAnimationFrame(loop);
  };
  endingRaf = requestAnimationFrame(loop);

  if (tabsWrap) {
    tabsWrap.querySelectorAll('.tpl-tab').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.tpl === activeTpl);
      btn.onclick = () => {
        sfx.tap();
        activeTpl = btn.dataset.tpl;
        tabsWrap.querySelectorAll('.tpl-tab').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        startTime = performance.now();
      };
    });
  }

  crtToggle.checked = crtOn;
  crtToggle.onchange = () => {
    crtOn = crtToggle.checked;
  };

  exportBtn.onclick = async () => {
    sfx.tap();
    exportBtn.disabled = true;
    progWrap.classList.remove('hidden');
    progBar.style.width = '5%';
    shareFeedback.textContent = 'Menyiapkan render MP4...';
    shareFeedback.classList.remove('hidden');

    const blob = await exportVideoMp4(
      cardCanvas,
      drawAt,
      7.2,
      (p) => { progBar.style.width = `${Math.round(p * 100)}%`; },
      (msg) => { shareFeedback.textContent = msg; }
    );

    exportBtn.disabled = false;
    progWrap.classList.add('hidden');

    if (blob) {
      await shareOrDownloadBlob(blob, `bram-boy-${activeTpl}.mp4`, shareFeedback);
    } else {
      shareFeedback.textContent = 'Browser tidak mendukung export MP4 — silakan pakai Download PNG Statis.';
    }
  };

  replayBtn.onclick = () => {
    sfx.tap();
    if (endingRaf) cancelAnimationFrame(endingRaf);
    shareFeedback.classList.add('hidden');
    transitionTo('customize', () => initCustomize());
  };
}

async function boot() {
  const [storyRes, tplRes] = await Promise.all([
    fetch('data/story.json'),
    fetch('data/template.config.json'),
  ]);
  story = await storyRes.json();
  tplConfig = await tplRes.json();

  muteBtn.onclick = () => {
    sfx.unlock();
    const muted = sfx.toggleMute();
    muteBtn.classList.toggle('muted', muted);
  };

  initCustomize();

  // Debug / Review scene jumper: ?scene=chat | stage1 | stage2 | reveal | card | ending
  const sceneParam = params.get('scene');
  if (sceneParam === 'chat') {
    showScene('phone');
    runPhoneScene(story, () => startGame(0, false));
  } else if (sceneParam === 'stage1') {
    photobooth = new Photobooth(bramOpts);
    showScene('game');
    engine = new GameEngine(story, bramOpts, photobooth, (stats) => { lastStats = stats; openEnding(); });
    engine.resize();
    engine.start(0, false);
  } else if (sceneParam === 'stage2') {
    photobooth = new Photobooth(bramOpts);
    showScene('game');
    engine = new GameEngine(story, bramOpts, photobooth, (stats) => { lastStats = stats; openEnding(); });
    engine.resize();
    engine.start(1, false);
  } else if (sceneParam === 'reveal') {
    photobooth = new Photobooth(bramOpts);
    showScene('game');
    engine = new GameEngine(story, bramOpts, photobooth, (stats) => { lastStats = stats; openEnding(); });
    engine.resize();
    engine.start(2, true);
  } else if (sceneParam === 'photo') {
    photobooth = new Photobooth(bramOpts);
    showScene('game');
    engine = new GameEngine(story, bramOpts, photobooth, (stats) => { lastStats = stats; openEnding(); });
    engine.resize();
    engine.running = true;
    engine.locked = true;
    photobooth.open('BDAY PHOTO', () => {
      engine.running = false;
      openEnding();
    });
  } else if (sceneParam === 'card' || sceneParam === 'ending') {
    showScene('ending');
    setupEndingUI(true);
  } else {
    showScene('customize');
  }
}

boot();
