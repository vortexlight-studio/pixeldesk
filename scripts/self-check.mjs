import assert from "node:assert/strict";
import {
  enhanceUpscaledPixels,
  fftNotchDemoireChannel,
  removeMoirePixels,
  encodeICO,
  encodeBMP,
  encodeStoredZip,
  encodeImagesToPDF
} from "../js/image-engine.js";
import {
  DATA,
  GLOSSARY,
  ICONS,
  TOTAL_ITEMS,
  tileStyle,
  host
} from "../js/nav-data.js";

// 1. Validate original Search World DATA, ICONS, and GLOSSARY integrity
assert.equal(DATA.length, 5, "Expected exact 5 original categories (设计灵感/素材资源/工具箱/AI 实验室/字体字库)");
assert.ok(TOTAL_ITEMS >= 137, `Expected >= 137 curated sites, got ${TOTAL_ITEMS}`);
assert.ok(Object.keys(ICONS).length >= 130, "Expected >= 130 original embedded brand icons");

for (const sec of DATA) {
  assert.ok(sec.id && sec.title && Array.isArray(sec.groups));
  for (const g of sec.groups) {
    for (const [name, url] of g.items) {
      assert.ok(name && /^https?:\/\//i.test(url), `Invalid site entry: ${name} -> ${url}`);
      const t = tileStyle(host(url), name, sec.color);
      assert.ok(t.src && t.tb, `tileStyle failed for ${name}`);
    }
  }
}

const glosCount = GLOSSARY.reduce((n, g) => n + g.items.length, 0);
assert.equal(GLOSSARY.length, 4, "Expected 4 original AI Glossary groups");
assert.equal(glosCount, 24, "Expected 24 original AI Glossary terms");

// 2. Validate edge sharpening increases edge contrast
const w = 16;
const h = 16;
const sharpBuf = new Uint8ClampedArray(w * h * 4);
for (let y = 0; y < h; y++) {
  for (let x = 0; x < w; x++) {
    const p = (y * w + x) * 4;
    const v = x < 8 ? 70 : 185;
    sharpBuf[p] = v;
    sharpBuf[p + 1] = v;
    sharpBuf[p + 2] = v;
    sharpBuf[p + 3] = 255;
  }
}
enhanceUpscaledPixels(sharpBuf, w, h, { sharpness: 75, denoise: 10, clarity: 20, preset: "ui" });
assert.ok(sharpBuf[(8 * w + 8) * 4] - sharpBuf[(8 * w + 7) * 4] > 115);

// 3. Validate Moiré chroma suppression reduces alternating RGB interference
const moireBuf = new Uint8ClampedArray(w * h * 4);
let initialDiff = 0;
for (let i = 0; i < w * h; i++) {
  const p = i * 4;
  const alt = i % 2 === 0 ? 45 : -45;
  moireBuf[p] = 128 + alt;
  moireBuf[p + 1] = 128;
  moireBuf[p + 2] = 128 - alt;
  moireBuf[p + 3] = 255;
  initialDiff += Math.abs(moireBuf[p] - moireBuf[p + 2]);
}
removeMoirePixels(moireBuf, w, h, { chroma: 90, luma: 50, radius: 4, edge: 70 });
let postDiff = 0;
for (let i = 0; i < w * h; i++) postDiff += Math.abs(moireBuf[i * 4] - moireBuf[i * 4 + 2]);
assert.ok(postDiff < initialDiff * 0.35);

// 4. Validate binary ICO, BMP, Stored ZIP, and PDF 1.4 encoders
const fakePng = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);
assert.equal(encodeICO([{ size: 32, pngBytes: fakePng }])[2], 1);
assert.equal(String.fromCharCode(...encodeBMP(new Uint8ClampedArray(4 * 4 * 4), 4, 4).slice(0, 2)), "BM");
assert.equal(encodeStoredZip([{ name: "a.txt", data: new Uint8Array([65]) }])[0], 0x50);

const fakeJpg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0xff, 0xd9]);
const pdf = encodeImagesToPDF([{ jpegBytes: fakeJpg, width: 800, height: 600 }]);
const pdfText = new TextDecoder("latin1").decode(pdf);
assert.ok(pdfText.startsWith("%PDF-1.4\n"), "PDF must start with %PDF-1.4 header");
assert.ok(pdfText.includes("/Subtype /Image") && pdfText.includes("/DCTDecode"), "PDF must embed DCTDecode image XObject");
assert.ok(pdfText.trim().endsWith("%%EOF"), "PDF must terminate with %%EOF");

// 5. Validate 2D FFT notch filter suppresses periodic diagonal moiré wave while keeping sharp edge intact
const fw = 128;
const fh = 128;
const fftIn = new Float32Array(fw * fh);
for (let y = 0; y < fh; y++) {
  for (let x = 0; x < fw; x++) {
    const base = x < 64 ? 95 : 175;
    const wave = 28 * Math.sin(2 * Math.PI * (x / 8 + y / 10));
    fftIn[y * fw + x] = base + wave;
  }
}
const fftOut = fftNotchDemoireChannel(fftIn, fw, fh, 0.85);
let preErr = 0;
let postErr = 0;
for (let y = 20; y < 108; y++) {
  for (let x = 16; x < 50; x++) {
    preErr += Math.abs(fftIn[y * fw + x] - 95);
    postErr += Math.abs(fftOut[y * fw + x] - 95);
  }
}
assert.ok(postErr < preErr * 0.45, `2D FFT notch should suppress periodic ripple by >55% (got ${(postErr / preErr).toFixed(2)})`);
const edgeDelta = fftOut[64 * fw + 68] - fftOut[64 * fw + 60];
assert.ok(edgeDelta > 65, `2D FFT notch must preserve sharp edge contrast (got ${edgeDelta.toFixed(1)})`);

console.log(`All PixelDesk · Search World checks passed (${TOTAL_ITEMS} sites, ${Object.keys(ICONS).length} brand icons, ${glosCount} AI glossary terms).`);
