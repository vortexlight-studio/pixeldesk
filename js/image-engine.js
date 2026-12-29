/**
 * PixelDesk · Local Image Processing & Binary Codec Engine
 * Zero external dependencies. Runs 100% locally in browser (and testable in Node).
 */

function clampByte(v) {
  return v < 0 ? 0 : v > 255 ? 255 : (v + 0.5) | 0;
}

/**
 * Separable 1D horizontal + vertical box blur on a single Float32 channel.
 */
export function blurChannelFloat(src, width, height, radius) {
  const r = Math.max(1, Math.min(24, Math.round(radius)));
  const tmp = new Float32Array(width * height);
  const dst = new Float32Array(width * height);
  const win = r * 2 + 1;

  // Horizontal pass
  for (let y = 0; y < height; y++) {
    const rowOffset = y * width;
    let sum = 0;
    for (let i = -r; i <= r; i++) {
      const x = i < 0 ? 0 : i >= width ? width - 1 : i;
      sum += src[rowOffset + x];
    }
    for (let x = 0; x < width; x++) {
      tmp[rowOffset + x] = sum / win;
      const leftIdx = Math.max(0, x - r);
      const rightIdx = Math.min(width - 1, x + r + 1);
      sum += src[rowOffset + rightIdx] - src[rowOffset + leftIdx];
    }
  }

  // Vertical pass
  for (let x = 0; x < width; x++) {
    let sum = 0;
    for (let i = -r; i <= r; i++) {
      const y = i < 0 ? 0 : i >= height ? height - 1 : i;
      sum += tmp[y * width + x];
    }
    for (let y = 0; y < height; y++) {
      dst[y * width + x] = sum / win;
      const topIdx = Math.max(0, y - r);
      const botIdx = Math.min(height - 1, y + r + 1);
      sum += tmp[botIdx * width + x] - tmp[topIdx * width + x];
    }
  }
  return dst;
}

/**
 * Post-resample Luminance-only Edge-Aware Unsharp Mask + Denoise + Micro-Clarity.
 * Operates in YCbCr so sharpening never introduces RGB color fringes.
 */
export function enhanceUpscaledPixels(data, width, height, opts = {}) {
  const sharpness = (opts.sharpness ?? 58) / 100;
  const denoise = (opts.denoise ?? 25) / 100;
  const clarity = (opts.clarity ?? 18) / 100;
  const preset = opts.preset || "photo";

  const n = width * height;
  const Y = new Float32Array(n);
  const Cb = new Float32Array(n);
  const Cr = new Float32Array(n);

  for (let i = 0, p = 0; i < n; i++, p += 4) {
    const r = data[p];
    const g = data[p + 1];
    const b = data[p + 2];
    Y[i] = 0.299 * r + 0.587 * g + 0.114 * b;
    Cb[i] = 128 - 0.168736 * r - 0.331264 * g + 0.5 * b;
    Cr[i] = 128 + 0.5 * r - 0.418688 * g - 0.081312 * b;
  }

  // Optional mild pre-smoothing for noisy compressed inputs
  let baseY = Y;
  if (denoise > 0.03) {
    const smooth1 = blurChannelFloat(Y, width, height, 1);
    const edgeGate = preset === "text" ? 26 : 18;
    baseY = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const diff = Math.abs(Y[i] - smooth1[i]);
      const weight = diff < edgeGate ? denoise * (1 - diff / edgeGate) : 0;
      baseY[i] = Y[i] * (1 - weight) + smooth1[i] * weight;
    }
  }

  // Fine & medium radius blur for adaptive unsharp mask + local clarity
  const fineBlur = blurChannelFloat(baseY, width, height, 1);
  const medBlur = clarity > 0.01 || preset !== "photo"
    ? blurChannelFloat(fineBlur, width, height, 3)
    : fineBlur;

  const gainMultiplier = preset === "text" ? 2.35 : preset === "ui" ? 1.95 : 1.55;
  const amount = sharpness * gainMultiplier;
  const noiseFloor = preset === "text" ? 1.5 : 2.5 + denoise * 5;

  for (let i = 0, p = 0; i < n; i++, p += 4) {
    let yVal = baseY[i];
    const highFreq = yVal - fineBlur[i];
    const absHF = Math.abs(highFreq);

    if (absHF > noiseFloor && amount > 0) {
      // Soft halo limiter near extreme highlights/shadows
      const headroom = 1 - Math.pow(Math.abs(yVal - 127.5) / 145, 2) * 0.45;
      const effectiveDetail = Math.sign(highFreq) * (absHF - noiseFloor);
      yVal += effectiveDetail * amount * Math.max(0.35, headroom);
    }

    if (clarity > 0.01) {
      const midFreq = baseY[i] - medBlur[i];
      yVal += midFreq * clarity * 0.85;
    }

    if (preset === "text") {
      // Gentle S-curve acutance boost for crisp glyph edges
      const norm = Math.max(0, Math.min(1, yVal / 255));
      yVal = (norm < 0.5
        ? 0.5 * Math.pow(2 * norm, 1.08)
        : 1 - 0.5 * Math.pow(2 * (1 - norm), 1.08)) * 255;
    }

    const cb = Cb[i] - 128;
    const cr = Cr[i] - 128;
    data[p] = clampByte(yVal + 1.402 * cr);
    data[p + 1] = clampByte(yVal - 0.344136 * cb - 0.714136 * cr);
    data[p + 2] = clampByte(yVal + 1.772 * cb);
  }

  return data;
}

/**
 * In-place 1D Radix-2 Cooley-Tukey FFT (length N must be power of 2).
 */
function fft1d(re, im, inverse = false) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      let t = re[i]; re[i] = re[j]; re[j] = t;
      t = im[i]; im[i] = im[j]; im[j] = t;
    }
  }
  const sign = inverse ? 1 : -1;
  for (let len = 2; len <= n; len <<= 1) {
    const half = len >> 1;
    const ang = (sign * 2 * Math.PI) / len;
    const wLenRe = Math.cos(ang);
    const wLenIm = Math.sin(ang);
    for (let i = 0; i < n; i += len) {
      let wRe = 1;
      let wIm = 0;
      for (let j = 0; j < half; j++) {
        const u = i + j;
        const v = u + half;
        const tRe = re[v] * wRe - im[v] * wIm;
        const tIm = re[v] * wIm + im[v] * wRe;
        re[v] = re[u] - tRe;
        im[v] = im[u] - tIm;
        re[u] += tRe;
        im[u] += tIm;
        const nextWRe = wRe * wLenRe - wIm * wLenIm;
        wIm = wRe * wLenIm + wIm * wLenRe;
        wRe = nextWRe;
      }
    }
  }
  if (inverse) {
    for (let i = 0; i < n; i++) {
      re[i] /= n;
      im[i] /= n;
    }
  }
}

/**
 * 2D Overlapping-Tile FFT Frequency-Domain Notch Filter for Periodic Moiré Removal.
 * Automatically detects off-DC periodic spectral peaks (screen grids & halftone carriers)
 * and attenuates them with smooth conjugate-symmetric Gaussian notches while preserving
 * DC lighting, broad gradients, and sharp axis-aligned text edges.
 */
export function fftNotchDemoireChannel(src, width, height, strength = 0.75) {
  const s = Math.max(0, Math.min(1, strength));
  if (s <= 0.02 || width < 32 || height < 32) return new Float32Array(src);

  const N = 128;
  const HALF = N >> 1;
  const STEP = 96;
  const PAD = 3;
  const PW = N + PAD * 2;
  const win1d = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    win1d[i] = 0.5 - 0.5 * Math.cos((2 * Math.PI * (i + 0.5)) / N);
  }
  const win2d = new Float32Array(N * N);
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) win2d[y * N + x] = win1d[x] * win1d[y];
  }

  const out = new Float32Array(width * height);
  const wSum = new Float32Array(width * height);

  const re = new Float32Array(N * N);
  const im = new Float32Array(N * N);
  const colRe = new Float32Array(N);
  const colIm = new Float32Array(N);
  const logMag = new Float32Array(N * N);
  const sat = new Float32Array((PW + 1) * (PW + 1));
  const atten = new Float32Array(N * N);

  const xs = [];
  for (let x = 0; x < width; x += STEP) {
    const start = Math.max(0, Math.min(x, width - N));
    if (!xs.length || xs[xs.length - 1] !== start) xs.push(start);
    if (start + N >= width) break;
  }
  const ys = [];
  for (let y = 0; y < height; y += STEP) {
    const start = Math.max(0, Math.min(y, height - N));
    if (!ys.length || ys[ys.length - 1] !== start) ys.push(start);
    if (start + N >= height) break;
  }

  const peakThresh = 1.28 - s * 0.48;
  const notchDepth = Math.min(0.95, 0.35 + s * 0.62);
  const SW = PW + 1;

  for (const ty of ys) {
    for (const tx of xs) {
      // 1) Compute tile mean DC to prevent low-frequency leakage
      let mean = 0;
      for (let y = 0; y < N; y++) {
        const sy = Math.min(height - 1, ty + y);
        const row = sy * width;
        for (let x = 0; x < N; x++) {
          const sx = Math.min(width - 1, tx + x);
          mean += src[row + sx];
        }
      }
      mean /= N * N;

      for (let y = 0; y < N; y++) {
        const sy = Math.min(height - 1, ty + y);
        const row = sy * width;
        const tRow = y * N;
        for (let x = 0; x < N; x++) {
          const sx = Math.min(width - 1, tx + x);
          re[tRow + x] = (src[row + sx] - mean) * win2d[tRow + x];
          im[tRow + x] = 0;
        }
      }

      // 2) Forward 2D FFT (rows then columns)
      for (let y = 0; y < N; y++) {
        const off = y * N;
        fft1d(re.subarray(off, off + N), im.subarray(off, off + N), false);
      }
      for (let x = 0; x < N; x++) {
        for (let y = 0; y < N; y++) {
          colRe[y] = re[y * N + x];
          colIm[y] = im[y * N + x];
        }
        fft1d(colRe, colIm, false);
        for (let y = 0; y < N; y++) {
          re[y * N + x] = colRe[y];
          im[y * N + x] = colIm[y];
        }
      }

      // 3) Log-magnitude spectrum + O(1) 2D Summed-Area Table for fast ring-average peak detection
      for (let i = 0; i < N * N; i++) {
        logMag[i] = Math.log1p(Math.hypot(re[i], im[i]));
        atten[i] = 1;
      }
      sat.fill(0);
      for (let py = 0; py < PW; py++) {
        const sy = (py - PAD + N) & (N - 1);
        const sRow = sy * N;
        const satRow = (py + 1) * SW;
        const prevRow = py * SW;
        let rowSum = 0;
        for (let px = 0; px < PW; px++) {
          const sx = (px - PAD + N) & (N - 1);
          rowSum += logMag[sRow + sx];
          sat[satRow + px + 1] = sat[prevRow + px + 1] + rowSum;
        }
      }

      for (let v = 0; v < N; v++) {
        const dv = v <= HALF ? v : v - N;
        const absDv = Math.abs(dv);
        if (absDv <= 1) continue;
        const cy = v + PAD;
        const y0o = cy - 3, y1o = cy + 4;
        const y0i = cy - 1, y1i = cy + 2;
        for (let u = 0; u < N; u++) {
          const du = u <= HALF ? u : u - N;
          const absDu = Math.abs(du);
          if (absDu <= 1 || du * du + dv * dv < 25) continue;

          const cx = u + PAD;
          const x0o = cx - 3, x1o = cx + 4;
          const x0i = cx - 1, x1i = cx + 2;
          const outer = sat[y1o * SW + x1o] - sat[y0o * SW + x1o] - sat[y1o * SW + x0o] + sat[y0o * SW + x0o];
          const inner = sat[y1i * SW + x1i] - sat[y0i * SW + x1i] - sat[y1i * SW + x0i] + sat[y0i * SW + x0i];
          const localAvg = (outer - inner) * 0.025; // 1 / (49 - 9) = 1/40
          const prominence = logMag[v * N + u] - localAvg;

          if (prominence > peakThresh) {
            for (let oy = -2; oy <= 2; oy++) {
              const ny = (v + oy + N) & (N - 1);
              const nRow = ny * N;
              for (let ox = -2; ox <= 2; ox++) {
                const nx = (u + ox + N) & (N - 1);
                const r2 = ox * ox + oy * oy;
                const g = Math.exp(-r2 / 2.2);
                const keep = 1 - notchDepth * g;
                const idx = nRow + nx;
                if (keep < atten[idx]) atten[idx] = keep;
              }
            }
          }
        }
      }

      for (let i = 0; i < N * N; i++) {
        re[i] *= atten[i];
        im[i] *= atten[i];
      }

      // 4) Inverse 2D FFT (columns then rows)
      for (let x = 0; x < N; x++) {
        for (let y = 0; y < N; y++) {
          colRe[y] = re[y * N + x];
          colIm[y] = im[y * N + x];
        }
        fft1d(colRe, colIm, true);
        for (let y = 0; y < N; y++) {
          re[y * N + x] = colRe[y];
          im[y * N + x] = colIm[y];
        }
      }
      for (let y = 0; y < N; y++) {
        const off = y * N;
        fft1d(re.subarray(off, off + N), im.subarray(off, off + N), true);
      }

      // 5) Overlap-add reconstruction
      for (let y = 0; y < N; y++) {
        const sy = ty + y;
        if (sy >= height) break;
        const row = sy * width;
        const tRow = y * N;
        for (let x = 0; x < N; x++) {
          const sx = tx + x;
          if (sx >= width) break;
          const w = win2d[tRow + x] + 1e-4;
          out[row + sx] += (re[tRow + x] + mean * win2d[tRow + x]) * w;
          wSum[row + sx] += win2d[tRow + x] * w;
        }
      }
    }
  }

  for (let i = 0; i < out.length; i++) {
    out[i] = wSum[i] > 1e-6 ? out[i] / wSum[i] : src[i];
  }
  return out;
}

/**
 * Multi-stage Moiré Pattern Removal:
 * 1) 2D FFT Frequency-Domain Notch Filter strips periodic screen/halftone luminance waves.
 * 2) Guided Chroma Low-Pass eliminates rainbow RGB interference from screen captures.
 * 3) Edge-Preserving Spatial Luma damping suppresses residual beat ripples while protecting text.
 */
export function removeMoirePixels(data, width, height, opts = {}) {
  const fftStrength = (opts.fft ?? 76) / 100;
  const chromaStrength = (opts.chroma ?? 82) / 100;
  const lumaStrength = (opts.luma ?? 54) / 100;
  const radius = Math.max(1, Math.min(12, Math.round(opts.radius ?? 5)));
  const edgePreserve = (opts.edge ?? 70) / 100;

  const n = width * height;
  const Y = new Float32Array(n);
  const Cb = new Float32Array(n);
  const Cr = new Float32Array(n);

  for (let i = 0, p = 0; i < n; i++, p += 4) {
    const r = data[p];
    const g = data[p + 1];
    const b = data[p + 2];
    Y[i] = 0.299 * r + 0.587 * g + 0.114 * b;
    Cb[i] = 128 - 0.168736 * r - 0.331264 * g + 0.5 * b;
    Cr[i] = 128 + 0.5 * r - 0.418688 * g - 0.081312 * b;
  }

  // Stage 1: 2D FFT periodic notch suppression on luminance channel
  const cleanY = fftStrength > 0.05 && width >= 32 && height >= 32
    ? fftNotchDemoireChannel(Y, width, height, fftStrength)
    : Y;

  // Stage 2: Two-pass pyramid blur on chroma & residual luma
  const chromaRadius = Math.min(16, Math.max(2, Math.round(radius * 1.45)));
  let smoothCb = blurChannelFloat(Cb, width, height, chromaRadius);
  smoothCb = blurChannelFloat(smoothCb, width, height, Math.max(1, chromaRadius >> 1));

  let smoothCr = blurChannelFloat(Cr, width, height, chromaRadius);
  smoothCr = blurChannelFloat(smoothCr, width, height, Math.max(1, chromaRadius >> 1));

  const lumaRadius = Math.max(1, Math.round(radius * 0.75));
  const lumaPass1 = blurChannelFloat(cleanY, width, height, lumaRadius);
  const lumaPass2 = blurChannelFloat(lumaPass1, width, height, Math.max(1, lumaRadius >> 1));

  // Local gradient magnitude to protect true structural edges & typography
  const edgeThreshold = Math.max(10, 68 - edgePreserve * 52);

  for (let y = 0; y < height; y++) {
    const row = y * width;
    const upRow = Math.max(0, y - 1) * width;
    const dnRow = Math.min(height - 1, y + 1) * width;

    for (let x = 0; x < width; x++) {
      const i = row + x;
      const p = i * 4;

      const gx = Math.abs(cleanY[row + Math.min(width - 1, x + 1)] - cleanY[row + Math.max(0, x - 1)]);
      const gy = Math.abs(cleanY[dnRow + x] - cleanY[upRow + x]);
      const grad = (gx + gy) * 0.5;
      const bandDiff = Math.abs(cleanY[i] - lumaPass2[i]);

      // Smooth step edge protection weight: 1 on periodic flat/textured regions, drops near sharp contours
      const structureRatio = (grad * 0.65 + bandDiff * 0.55) / edgeThreshold;
      const smoothMask = 1 / (1 + Math.pow(structureRatio, 2.4));

      const finalY = cleanY[i] + (lumaPass2[i] - cleanY[i]) * lumaStrength * smoothMask;

      // Chroma rainbow moiré has much broader spatial period than true object color edges
      const chromaEdgeGate = 1 / (1 + Math.pow(bandDiff / (edgeThreshold * 1.9), 2));
      const cMix = chromaStrength * (0.35 + 0.65 * chromaEdgeGate);

      const finalCb = Cb[i] + (smoothCb[i] - Cb[i]) * cMix - 128;
      const finalCr = Cr[i] + (smoothCr[i] - Cr[i]) * cMix - 128;

      data[p] = clampByte(finalY + 1.402 * finalCr);
      data[p + 1] = clampByte(finalY - 0.344136 * finalCb - 0.714136 * finalCr);
      data[p + 2] = clampByte(finalY + 1.772 * finalCb);
    }
  }

  return data;
}

/**
 * Multi-step progressive Canvas upscaling + YCbCr edge sharpening.
 * Caps output max edge at 7680px (8K) to guarantee safe browser memory usage.
 */
export function processUpscaleCanvas(sourceCanvas, scale, opts = {}) {
  const MAX_EDGE = 7680;
  const srcW = sourceCanvas.width;
  const srcH = sourceCanvas.height;
  const rawW = Math.round(srcW * scale);
  const rawH = Math.round(srcH * scale);
  const clampFactor = Math.min(1, MAX_EDGE / Math.max(rawW, rawH));

  const targetW = Math.max(1, Math.round(rawW * clampFactor));
  const targetH = Math.max(1, Math.round(rawH * clampFactor));

  // Progressive 2x stepping gives cleaner bicubic interpolation than a single 4x jump
  let curCanvas = sourceCanvas;
  let curW = srcW;
  let curH = srcH;

  while (curW * 1.75 < targetW || curH * 1.75 < targetH) {
    const nextW = Math.min(targetW, Math.round(curW * 1.8));
    const nextH = Math.min(targetH, Math.round(curH * 1.8));
    const stepCanvas = document.createElement("canvas");
    stepCanvas.width = nextW;
    stepCanvas.height = nextH;
    const sCtx = stepCanvas.getContext("2d");
    sCtx.imageSmoothingEnabled = true;
    sCtx.imageSmoothingQuality = "high";
    sCtx.drawImage(curCanvas, 0, 0, nextW, nextH);
    curCanvas = stepCanvas;
    curW = nextW;
    curH = nextH;
  }

  const outCanvas = document.createElement("canvas");
  outCanvas.width = targetW;
  outCanvas.height = targetH;
  const ctx = outCanvas.getContext("2d", { willReadFrequently: true });
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(curCanvas, 0, 0, targetW, targetH);

  const imgData = ctx.getImageData(0, 0, targetW, targetH);
  enhanceUpscaledPixels(imgData.data, targetW, targetH, opts);
  ctx.putImageData(imgData, 0, 0);

  return outCanvas;
}

export function processMoireCanvas(sourceCanvas, opts = {}) {
  const w = sourceCanvas.width;
  const h = sourceCanvas.height;
  const outCanvas = document.createElement("canvas");
  outCanvas.width = w;
  outCanvas.height = h;
  const ctx = outCanvas.getContext("2d", { willReadFrequently: true });
  ctx.drawImage(sourceCanvas, 0, 0);
  const imgData = ctx.getImageData(0, 0, w, h);
  removeMoirePixels(imgData.data, w, h, opts);
  ctx.putImageData(imgData, 0, 0);
  return outCanvas;
}

/**
 * Binary Windows .ICO encoder (PNG-in-ICO specification, Vista+ & all modern browsers/OSes).
 * @param {Array<{size: number, pngBytes: Uint8Array}>} entries
 * @returns {Uint8Array}
 */
export function encodeICO(entries) {
  const count = entries.length;
  const headerSize = 6 + count * 16;
  let totalSize = headerSize;
  for (const e of entries) totalSize += e.pngBytes.byteLength;

  const out = new Uint8Array(totalSize);
  const view = new DataView(out.buffer);

  // ICONDIR header
  view.setUint16(0, 0, true);     // Reserved
  view.setUint16(2, 1, true);     // Type 1 = ICO
  view.setUint16(4, count, true); // Image count

  let dataOffset = headerSize;
  entries.forEach((entry, idx) => {
    const dirPos = 6 + idx * 16;
    const dimByte = entry.size >= 256 ? 0 : entry.size;
    out[dirPos] = dimByte;        // Width
    out[dirPos + 1] = dimByte;    // Height
    out[dirPos + 2] = 0;          // Palette colors
    out[dirPos + 3] = 0;          // Reserved
    view.setUint16(dirPos + 4, 1, true);  // Color planes
    view.setUint16(dirPos + 6, 32, true); // Bits per pixel
    view.setUint32(dirPos + 8, entry.pngBytes.byteLength, true);
    view.setUint32(dirPos + 12, dataOffset, true);

    out.set(entry.pngBytes, dataOffset);
    dataOffset += entry.pngBytes.byteLength;
  });

  return out;
}

/**
 * Binary 24-bit Uncompressed BMP encoder.
 */
export function encodeBMP(rgba, width, height) {
  const rowStride = Math.ceil((width * 3) / 4) * 4;
  const pixelBytes = rowStride * height;
  const fileSize = 54 + pixelBytes;
  const out = new Uint8Array(fileSize);
  const view = new DataView(out.buffer);

  // BITMAPFILEHEADER (14 bytes)
  out[0] = 0x42; // 'B'
  out[1] = 0x4d; // 'M'
  view.setUint32(2, fileSize, true);
  view.setUint32(10, 54, true);

  // BITMAPINFOHEADER (40 bytes)
  view.setUint32(14, 40, true);
  view.setInt32(18, width, true);
  view.setInt32(22, height, true); // bottom-up
  view.setUint16(26, 1, true);     // planes
  view.setUint16(28, 24, true);    // 24-bit BGR
  view.setUint32(34, pixelBytes, true);
  view.setInt32(38, 2835, true);   // 72 DPI
  view.setInt32(42, 2835, true);

  for (let y = 0; y < height; y++) {
    const srcRow = (height - 1 - y) * width * 4;
    const dstRow = 54 + y * rowStride;
    for (let x = 0; x < width; x++) {
      const s = srcRow + x * 4;
      const d = dstRow + x * 3;
      out[d] = rgba[s + 2];     // B
      out[d + 1] = rgba[s + 1]; // G
      out[d + 2] = rgba[s];     // R
    }
  }
  return out;
}

// Precomputed CRC32 lookup table for ZIP archive bundling
const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    }
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(bytes) {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

/**
 * Dependency-free Stored ZIP archive encoder (UTF-8 filenames supported).
 * @param {Array<{name: string, data: Uint8Array}>} files
 * @returns {Uint8Array}
 */
export function encodeStoredZip(files) {
  const encoder = new TextEncoder();
  const entries = files.map((f) => {
    const nameBytes = encoder.encode(f.name);
    return {
      nameBytes,
      data: f.data,
      crc: crc32(f.data),
      offset: 0
    };
  });

  let localSize = 0;
  let centralSize = 0;
  for (const e of entries) {
    localSize += 30 + e.nameBytes.length + e.data.length;
    centralSize += 46 + e.nameBytes.length;
  }

  const out = new Uint8Array(localSize + centralSize + 22);
  const view = new DataView(out.buffer);
  let pos = 0;

  for (const e of entries) {
    e.offset = pos;
    view.setUint32(pos, 0x04034b50, true); // Local file header signature
    view.setUint16(pos + 4, 20, true);     // Version needed
    view.setUint16(pos + 6, 0x0800, true); // UTF-8 flag
    view.setUint16(pos + 8, 0, true);      // Method 0 = Stored (already compressed images)
    view.setUint16(pos + 10, 0, true);
    view.setUint16(pos + 12, 0x5921, true);
    view.setUint32(pos + 14, e.crc, true);
    view.setUint32(pos + 18, e.data.length, true);
    view.setUint32(pos + 22, e.data.length, true);
    view.setUint16(pos + 26, e.nameBytes.length, true);
    view.setUint16(pos + 28, 0, true);
    out.set(e.nameBytes, pos + 30);
    pos += 30 + e.nameBytes.length;
    out.set(e.data, pos);
    pos += e.data.length;
  }

  const centralStart = pos;
  for (const e of entries) {
    view.setUint32(pos, 0x02014b50, true); // Central directory header
    view.setUint16(pos + 4, 20, true);
    view.setUint16(pos + 6, 20, true);
    view.setUint16(pos + 8, 0x0800, true); // UTF-8
    view.setUint16(pos + 10, 0, true);
    view.setUint16(pos + 12, 0, true);
    view.setUint16(pos + 14, 0x5921, true);
    view.setUint32(pos + 16, e.crc, true);
    view.setUint32(pos + 20, e.data.length, true);
    view.setUint32(pos + 24, e.data.length, true);
    view.setUint16(pos + 28, e.nameBytes.length, true);
    view.setUint16(pos + 30, 0, true);
    view.setUint16(pos + 32, 0, true);
    view.setUint16(pos + 34, 0, true);
    view.setUint16(pos + 36, 0, true);
    view.setUint32(pos + 38, 0, true);
    view.setUint32(pos + 42, e.offset, true);
    out.set(e.nameBytes, pos + 46);
    pos += 46 + e.nameBytes.length;
  }

  const centralLen = pos - centralStart;
  view.setUint32(pos, 0x06054b50, true); // End of central directory
  view.setUint16(pos + 4, 0, true);
  view.setUint16(pos + 6, 0, true);
  view.setUint16(pos + 8, entries.length, true);
  view.setUint16(pos + 10, entries.length, true);
  view.setUint32(pos + 12, centralLen, true);
  view.setUint32(pos + 16, centralStart, true);
  view.setUint16(pos + 20, 0, true);

  return out;
}

/**
 * Dependency-free binary PDF 1.4 encoder embedding one or more JPEG image pages.
 * @param {Array<{jpegBytes: Uint8Array, width: number, height: number, pageW?: number, pageH?: number}>} pages
 * @returns {Uint8Array}
 */
export function encodeImagesToPDF(pages) {
  const enc = new TextEncoder();
  const chunks = [];
  let offset = 0;

  const pushStr = (s) => {
    const b = enc.encode(s);
    chunks.push(b);
    offset += b.byteLength;
  };
  const pushBytes = (b) => {
    chunks.push(b);
    offset += b.byteLength;
  };

  // Header with binary marker comment
  pushStr("%PDF-1.4\n%\xFF\xFF\xFF\xFF\n");

  const objOffsets = [0]; // 1-based PDF object offsets
  const startObj = (id) => {
    objOffsets[id] = offset;
    pushStr(`${id} 0 obj\n`);
  };

  // Object 1: Catalog, Object 2: Pages
  // Each page uses 3 objects: Page (3 + i*3), Image XObject (4 + i*3), Content Stream (5 + i*3)
  const pageIds = pages.map((_, i) => 3 + i * 3);

  startObj(1);
  pushStr("<< /Type /Catalog /Pages 2 0 R >>\nendobj\n");

  startObj(2);
  pushStr(`<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(" ")}] /Count ${pages.length} >>\nendobj\n`);

  pages.forEach((pg, i) => {
    const pageId = 3 + i * 3;
    const imgId = 4 + i * 3;
    const contentId = 5 + i * 3;

    // Default page size in PDF points (72pt/in; 1px ≈ 0.75pt) or supplied A4 box
    const pw = +(pg.pageW || pg.width * 0.75).toFixed(2);
    const ph = +(pg.pageH || pg.height * 0.75).toFixed(2);

    // Fit image proportionally centered inside page box
    const scale = Math.min(pw / pg.width, ph / pg.height);
    const drawW = +(pg.width * scale).toFixed(2);
    const drawH = +(pg.height * scale).toFixed(2);
    const dx = +((pw - drawW) / 2).toFixed(2);
    const dy = +((ph - drawH) / 2).toFixed(2);

    const streamCmd = `q\n${drawW} 0 0 ${drawH} ${dx} ${dy} cm\n/Im0 Do\nQ\n`;
    const streamBytes = enc.encode(streamCmd);

    startObj(pageId);
    pushStr(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pw} ${ph}] ` +
      `/Resources << /XObject << /Im0 ${imgId} 0 R >> >> /Contents ${contentId} 0 R >>\nendobj\n`
    );

    startObj(imgId);
    pushStr(
      `<< /Type /XObject /Subtype /Image /Width ${pg.width} /Height ${pg.height} ` +
      `/ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${pg.jpegBytes.byteLength} >>\nstream\n`
    );
    pushBytes(pg.jpegBytes);
    pushStr("\nendstream\nendobj\n");

    startObj(contentId);
    pushStr(`<< /Length ${streamBytes.byteLength} >>\nstream\n`);
    pushBytes(streamBytes);
    pushStr("endstream\nendobj\n");
  });

  const xrefOffset = offset;
  const totalObjs = 2 + pages.length * 3;
  pushStr(`xref\n0 ${totalObjs + 1}\n0000000000 65535 f \n`);
  for (let id = 1; id <= totalObjs; id++) {
    pushStr(`${String(objOffsets[id]).padStart(10, "0")} 00000 n \n`);
  }
  pushStr(`trailer\n<< /Size ${totalObjs + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`);

  const out = new Uint8Array(offset);
  let pos = 0;
  for (const c of chunks) {
    out.set(c, pos);
    pos += c.byteLength;
  }
  return out;
}

/**
 * Generates realistic synthetic specimen canvases so visitors can immediately test
 * HD Upscaling, Moiré Removal, and Batch Format Conversion in one click.
 */
export function createDemoSpecimenCanvas(kind = "upscale") {
  if (kind === "moire") {
    const w = 680;
    const h = 440;
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });

    // Clean studio specimen background
    ctx.fillStyle = "#F4F3EE";
    ctx.fillRect(0, 0, w, h);

    // Graphic composition blocks
    ctx.fillStyle = "#181A1F";
    ctx.fillRect(38, 36, 260, 368);

    const grad = ctx.createLinearGradient(320, 36, 640, 260);
    grad.addColorStop(0, "#E4E1D6");
    grad.addColorStop(1, "#CFCBC0");
    ctx.fillStyle = grad;
    ctx.fillRect(320, 36, 322, 230);

    // Crisp geometric rings & typography
    ctx.strokeStyle = "#D84324";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(480, 150, 66, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = "#F4F3EE";
    ctx.font = "700 28px sans-serif";
    ctx.fillText("屏摄摩尔纹样张", 62, 98);
    ctx.font = "500 15px sans-serif";
    ctx.fillStyle = "#C0C4CC";
    ctx.fillText("Synthetic Screen Capture", 62, 128);
    ctx.fillText("RGB Subpixel Interference", 62, 152);

    ctx.fillStyle = "#D84324";
    ctx.fillRect(62, 184, 72, 6);

    ctx.fillStyle = "#181A1F";
    ctx.font = "700 22px sans-serif";
    ctx.fillText("拖动中间滑块对比去纹效果", 332, 316);
    ctx.font = "400 14px sans-serif";
    ctx.fillStyle = "#4C515B";
    ctx.fillText("消除彩色波纹同时保留文字与几何边缘清晰度", 332, 346);

    // Inject realistic RGB screen-photo rainbow + mesh interference fringes
    const img = ctx.getImageData(0, 0, w, h);
    const d = img.data;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const p = (y * w + x) * 4;
        // Curved interference beat wave typical of camera sensor vs LCD subpixels
        const dx = x - 290;
        const dy = y - 190;
        const radial = Math.sqrt(dx * dx + dy * dy) * 0.24;
        const diagA = (x * 0.85 + y * 0.52) * 0.95;
        const rainbowR = Math.sin(radial + x * 0.14) * 34;
        const rainbowG = Math.sin(radial + x * 0.14 + 2.09) * 28;
        const rainbowB = Math.sin(radial + x * 0.14 + 4.18) * 36;
        const gridMesh = (Math.sin(diagA) + Math.cos((x * 0.45 - y * 0.88) * 1.1)) * 13;

        d[p] = clampByte(d[p] + rainbowR + gridMesh);
        d[p + 1] = clampByte(d[p + 1] + rainbowG + gridMesh * 0.8);
        d[p + 2] = clampByte(d[p + 2] + rainbowB + gridMesh);
      }
    }
    ctx.putImageData(img, 0, 0);
    return canvas;
  }

  // Low-res softened specimen for HD Upscale demo (420 x 276 -> 2x/4x)
  const hiW = 840;
  const hiH = 552;
  const hi = document.createElement("canvas");
  hi.width = hiW;
  hi.height = hiH;
  const hctx = hi.getContext("2d");

  hctx.fillStyle = "#F7F6F1";
  hctx.fillRect(0, 0, hiW, hiH);

  // Studio grid frame
  hctx.strokeStyle = "#D4D3C8";
  hctx.lineWidth = 2;
  hctx.strokeRect(32, 32, hiW - 64, hiH - 64);

  // Bold vermilion & charcoal geometric mark
  hctx.fillStyle = "#17191C";
  hctx.fillRect(68, 72, 240, 240);
  hctx.fillStyle = "#D84324";
  hctx.beginPath();
  hctx.arc(228, 232, 92, 0, Math.PI * 2);
  hctx.fill();

  hctx.strokeStyle = "#F7F6F1";
  hctx.lineWidth = 5;
  hctx.strokeRect(104, 108, 120, 120);

  // Typography specimen lines to show sharpening contrast clearly
  hctx.fillStyle = "#17191C";
  hctx.font = "700 44px sans-serif";
  hctx.fillText("像素工坊 · 超清样张", 364, 134);

  hctx.fillStyle = "#4A4F58";
  hctx.font = "500 22px sans-serif";
  hctx.fillText("2× / 4× 边缘自适应锐化对比测试 (演示数据)", 364, 182);

  hctx.fillStyle = "#176E50";
  hctx.fillRect(364, 214, 168, 36);
  hctx.fillStyle = "#FFFFFF";
  hctx.font = "700 18px monospace";
  hctx.fillText("420×276 SOURCE", 378, 238);

  // Fine calibration lines
  hctx.strokeStyle = "#17191C";
  for (let i = 0; i < 9; i++) {
    hctx.lineWidth = 1 + (i % 3);
    hctx.beginPath();
    hctx.moveTo(364 + i * 42, 290);
    hctx.lineTo(364 + i * 42, 368);
    hctx.stroke();
  }

  hctx.fillStyle = "#17191C";
  hctx.font = "600 24px sans-serif";
  hctx.fillText("开启右上「2.5× 检片镜」悬停查看文字与线条锐度", 68, 456);

  // Downsample to 420x276 with slight softness to simulate a real low-res asset
  const lo = document.createElement("canvas");
  lo.width = 420;
  lo.height = 276;
  const lctx = lo.getContext("2d");
  lctx.imageSmoothingEnabled = true;
  lctx.drawImage(hi, 0, 0, 420, 276);
  return lo;
}
