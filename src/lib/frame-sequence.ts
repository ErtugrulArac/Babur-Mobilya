// Scroll ile oynatılan kare dizileri (canvas) için ortak yükleyici.
//
// Eski yöntem tüm kareleri (~190 görsel) aynı anda indiriyordu; bu hem ağı
// tıkıyor hem de ana thread'i decode işiyle kilitliyordu. Burada:
//  - kareler kademeli sırayla yüklenir (1, sonra her 16., 8., 4., 2., hepsi)
//    böylece kısa sürede tüm scroll aralığı kaba da olsa kapsanır,
//  - aynı anda en fazla `concurrency` istek açılır,
//  - her kare çizilmeden önce decode edilir (scroll sırasında takılma olmaz),
//  - istenen kare henüz gelmediyse en yakın yüklü kare çizilir.

export type FrameSequence = {
  frames: (HTMLImageElement | null)[];
  /** İstenen kareye en yakın yüklü kareyi döndürür. */
  nearest: (index: number) => HTMLImageElement | null;
  /** Yüklemeyi başlatır (birden fazla çağrı güvenlidir). */
  start: () => void;
  destroy: () => void;
};

function progressiveOrder(total: number): number[] {
  const order: number[] = [];
  const seen = new Uint8Array(total);
  const push = (i: number) => {
    if (i >= 0 && i < total && !seen[i]) { seen[i] = 1; order.push(i); }
  };
  push(0);
  push(total - 1);
  for (let step = 16; step >= 1; step = step / 2) {
    for (let i = 0; i < total; i += step) push(i);
  }
  return order;
}

export function createFrameSequence(
  urls: string[],
  opts: { concurrency?: number; onFirstFrame?: () => void; onFrame?: (index: number) => void } = {},
): FrameSequence {
  const total = urls.length;
  const frames: (HTMLImageElement | null)[] = new Array(total).fill(null);
  const order = progressiveOrder(total);
  const concurrency = opts.concurrency ?? 6;
  let cursor = 0;
  let active = 0;
  let started = false;
  let destroyed = false;
  let firstDone = false;
  const pending = new Set<HTMLImageElement>();

  const pump = () => {
    while (!destroyed && active < concurrency && cursor < order.length) {
      const idx = order[cursor++]!;
      const img = new Image();
      img.decoding = "async";
      pending.add(img);
      active++;
      const finish = (ok: boolean) => {
        pending.delete(img);
        active--;
        if (destroyed) return;
        if (ok) {
          frames[idx] = img;
          if (!firstDone) { firstDone = true; opts.onFirstFrame?.(); }
          opts.onFrame?.(idx);
        }
        pump();
      };
      img.onload = () => {
        if (typeof img.decode === "function") img.decode().then(() => finish(true), () => finish(true));
        else finish(true);
      };
      img.onerror = () => finish(false);
      img.src = urls[idx]!;
    }
  };

  const nearest = (index: number) => {
    const i = Math.min(Math.max(index, 0), total - 1);
    if (frames[i]) return frames[i];
    for (let d = 1; d < total; d++) {
      const a = i - d, b = i + d;
      if (a >= 0 && frames[a]) return frames[a];
      if (b < total && frames[b]) return frames[b];
      if (a < 0 && b >= total) break;
    }
    return null;
  };

  return {
    frames,
    nearest,
    start: () => {
      if (started || destroyed) return;
      started = true;
      pump();
    },
    destroy: () => {
      destroyed = true;
      pending.forEach((img) => { img.onload = null; img.onerror = null; img.src = ""; });
      pending.clear();
    },
  };
}

/** Canvas çözünürlüğü: retina'da gereksiz büyük (3x) tuval oluşmasını önler. */
export function canvasDpr(mobile: boolean) {
  const dpr = typeof window === "undefined" ? 1 : window.devicePixelRatio || 1;
  return Math.min(dpr, mobile ? 1.5 : 2);
}

/** Görseli tuvale "object-fit: cover" mantığıyla çizer. */
export function drawCover(
  ctx: CanvasRenderingContext2D,
  canvas: HTMLCanvasElement,
  img: HTMLImageElement,
) {
  const { width: cw, height: ch } = canvas;
  const s = Math.max(cw / img.naturalWidth, ch / img.naturalHeight);
  ctx.drawImage(
    img,
    (cw - img.naturalWidth * s) / 2,
    (ch - img.naturalHeight * s) / 2,
    img.naturalWidth * s,
    img.naturalHeight * s,
  );
}
