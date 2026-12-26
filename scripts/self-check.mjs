import assert from "node:assert/strict";
import {
  enhanceUpscaledPixels,
  removeMoirePixels,
  encodeICO,
  encodeBMP,
  encodeStoredZip
} from "../js/image-engine.js";
import { DIRECTORY_CATEGORIES, CURATED_SITES, AI_GLOSSARY } from "../js/nav-data.js";

// 1. Validate directory dataset & AI glossary integrity
const catIds = new Set(DIRECTORY_CATEGORIES.map((c) => c.id));
const siteIds = new Set();
assert.ok(CURATED_SITES.length >= 40, "Expected >= 40 curated sites");
for (const site of CURATED_SITES) {
  assert.ok(!siteIds.has(site.id), `Duplicate site id: ${site.id}`);
  siteIds.add(site.id);
  assert.ok(catIds.has(site.category) && site.category !== "all", `Invalid category on ${site.id}`);
  assert.match(site.url, /^https?:\/\//, `Invalid URL on ${site.id}`);
}
assert.ok(AI_GLOSSARY.length >= 16, "Expected >= 16 AI glossary terms");
for (const entry of AI_GLOSSARY) {
  assert.ok(entry.id && entry.term && entry.zh && entry.desc, `Incomplete glossary entry: ${entry.id}`);
}

// 2. Validate edge sharpening increases edge contrast without corrupting bounds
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
const leftEdgeVal = sharpBuf[(8 * w + 7) * 4];
const rightEdgeVal = sharpBuf[(8 * w + 8) * 4];
assert.ok(rightEdgeVal - leftEdgeVal > 115, "Unsharp mask must increase acutance across step edge");

// 3. Validate Moiré chroma suppression reduces high-frequency RGB variance on uniform luma
const moireBuf = new Uint8ClampedArray(w * h * 4);
let initialChromaDiff = 0;
for (let i = 0; i < w * h; i++) {
  const p = i * 4;
  const alt = i % 2 === 0 ? 45 : -45;
  moireBuf[p] = 128 + alt;
  moireBuf[p + 1] = 128;
  moireBuf[p + 2] = 128 - alt;
  moireBuf[p + 3] = 255;
  initialChromaDiff += Math.abs(moireBuf[p] - moireBuf[p + 2]);
}
removeMoirePixels(moireBuf, w, h, { chroma: 90, luma: 50, radius: 4, edge: 70 });
let postChromaDiff = 0;
for (let i = 0; i < w * h; i++) {
  postChromaDiff += Math.abs(moireBuf[i * 4] - moireBuf[i * 4 + 2]);
}
assert.ok(postChromaDiff < initialChromaDiff * 0.35, "Chroma moiré filter must significantly attenuate alternating RGB fringes");

// 4. Validate binary ICO, BMP, and Stored ZIP headers
const fakePng = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);
const ico = encodeICO([{ size: 32, pngBytes: fakePng }]);
assert.equal(ico[2], 1, "ICO type must equal 1");
assert.equal(ico[4], 1, "ICO count must equal 1");
assert.equal(ico.byteLength, 6 + 16 + fakePng.byteLength);

const bmp = encodeBMP(new Uint8ClampedArray(4 * 4 * 4), 4, 4);
assert.equal(String.fromCharCode(bmp[0], bmp[1]), "BM");
assert.equal(bmp.byteLength, 54 + 12 * 4);

const zip = encodeStoredZip([{ name: "test.txt", data: new TextEncoder().encode("hello pixeldesk") }]);
assert.equal(zip[0], 0x50); // 'P'
assert.equal(zip[1], 0x4b); // 'K'
assert.ok(zip.byteLength > 60);

console.log("All PixelDesk self-checks passed.");
