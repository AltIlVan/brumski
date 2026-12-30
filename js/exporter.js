// Client-side MP4 exporter:
// 1. Primary: mediabunny (CanvasSource + WebCodecs VideoEncoder -> Output / Mp4OutputFormat) via ESM CDN
// 2. Fallback: MediaRecorder ONLY if video/mp4 is natively supported
// 3. Always-safe fallback: Static PNG (1080x1920)
export async function exportVideoMp4(canvas, drawFrameAt, durationSec, onProgress, onStatus) {
  const fps = 30;
  const totalFrames = Math.floor(durationSec * fps);

  // Attempt mediabunny via ESM CDN
  try {
    onStatus('Memuat encoder MP4 (mediabunny)...');
    const mb = await import('https://esm.sh/mediabunny');
    if (mb && mb.Output && mb.Mp4OutputFormat && mb.BufferTarget && mb.CanvasSource) {
      const target = new mb.BufferTarget();
      const output = new mb.Output({
        format: new mb.Mp4OutputFormat(),
        target,
      });
      const source = new mb.CanvasSource(canvas, {
        codec: 'avc',
        bitrate: 6_500_000,
      });
      output.addVideoTrack(source);
      await output.start();

      for (let i = 0; i < totalFrames; i++) {
        const t = i / fps;
        drawFrameAt(t);
        await source.add(t, 1 / fps);
        if (i % 5 === 0) {
          onProgress((i + 1) / totalFrames);
          await new Promise((r) => setTimeout(r, 0));
        }
      }

      await output.finalize();
      const blob = new Blob([target.buffer], { type: 'video/mp4' });
      onProgress(1);
      return blob;
    }
  } catch {
    // Fall through to MediaRecorder check
  }

  // Fallback 1: MediaRecorder ONLY if video/mp4 is supported
  if (typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported('video/mp4')) {
    onStatus('Merekam MP4...');
    const stream = canvas.captureStream(fps);
    const recorder = new MediaRecorder(stream, { mimeType: 'video/mp4', videoBitsPerSecond: 6_000_000 });
    const chunks = [];
    recorder.ondataavailable = (e) => { if (e.data && e.data.size > 0) chunks.push(e.data); };

    return new Promise((resolve) => {
      recorder.onstop = () => {
        onProgress(1);
        resolve(new Blob(chunks, { type: 'video/mp4' }));
      };
      recorder.start();
      const start = performance.now();
      const step = () => {
        const elapsed = (performance.now() - start) / 1000;
        if (elapsed >= durationSec) {
          recorder.stop();
          return;
        }
        drawFrameAt(elapsed);
        onProgress(elapsed / durationSec);
        requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
  }

  // Neither WebCodecs mediabunny nor MP4 MediaRecorder available
  return null;
}

export async function shareOrDownloadBlob(blob, filename, feedbackEl) {
  const showMsg = (m) => {
    feedbackEl.textContent = m;
    feedbackEl.classList.remove('hidden');
  };
  const file = new File([blob], filename, { type: blob.type });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({
        title: '', // Intentionally empty for iOS Safari -> IG compatibility
        files: [file],
      });
      showMsg('Siap dipost ke IG Story!');
      return;
    } catch (err) {
      if (err && err.name === 'AbortError') return;
    }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
  showMsg(`${filename} berhasil di-download!`);
}

export function downloadStaticPng(canvas, feedbackEl) {
  const a = document.createElement('a');
  a.download = 'bram-boy-hbd-22.png';
  a.href = canvas.toDataURL('image/png');
  a.click();
  feedbackEl.textContent = 'PNG 1080×1920 tersimpan!';
  feedbackEl.classList.remove('hidden');
}
