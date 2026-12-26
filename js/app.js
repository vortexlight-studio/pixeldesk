import {
  processUpscaleCanvas,
  processMoireCanvas,
  encodeICO,
  encodeBMP,
  encodeStoredZip,
  createDemoSpecimenCanvas
} from "./image-engine.js";
import { DIRECTORY_CATEGORIES, CURATED_SITES, AI_GLOSSARY } from "./nav-data.js";

/* ==========================================================================
   Persistence & Global State
   ========================================================================== */
const STORAGE_KEYS = {
  theme: "pixeldesk_theme",
  favorites: "pixeldesk_favorites_v1",
  customSites: "pixeldesk_custom_sites_v1"
};

const UPSCALE_PRESETS = {
  photo: { sharpness: 58, denoise: 25, clarity: 18 },
  ui: { sharpness: 72, denoise: 15, clarity: 24 },
  text: { sharpness: 86, denoise: 12, clarity: 32 }
};

const MOIRE_PRESETS = {
  screen: { chroma: 82, luma: 54, radius: 5, edge: 70 },
  print: { chroma: 48, luma: 78, radius: 4, edge: 62 },
  fabric: { chroma: 64, luma: 42, radius: 3, edge: 82 }
};

const state = {
  activeTool: "upscale", // "upscale" | "moire" | "convert"
  // Single-image workbench state (upscale & moire)
  sourceCanvas: null,
  resultCanvas: null,
  sourceName: "sample.png",
  splitRatio: 0.5,
  splitEnabled: true,
  loupeEnabled: false,
  upscaleScale: 2,
  upscalePreset: "photo",
  moirePreset: "screen",

  // Batch converter state
  batchFormat: "webp",
  batchItems: [], // { id, file, name, sourceCanvas, origBytes, thumbUrl, outBlob, outBytes, outExt, outName }

  // Directory state
  activeCategory: "all",
  searchQuery: "",
  favOnly: false,
  directOnly: false,
  favorites: new Set(),
  customSites: []
};

/* ==========================================================================
   Utilities
   ========================================================================== */
const $ = (id) => document.getElementById(id);

function formatBytes(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function getDomain(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

function attachMultiSourceFavicon(boxEl, imgEl, fallbackEl, domain) {
  const sources = [
    `https://favicon.im/${encodeURIComponent(domain)}?larger=true`,
    `https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=64`,
    `https://icons.duckduckgo.com/ip3/${encodeURIComponent(domain)}.ico`
  ];
  let idx = 0;

  const tryNext = () => {
    if (idx >= sources.length) {
      imgEl.hidden = true;
      fallbackEl.hidden = false;
      boxEl.classList.remove("has-favicon");
      return;
    }
    imgEl.src = sources[idx++];
  };

  imgEl.addEventListener("load", () => {
    if (imgEl.naturalWidth >= 16 && imgEl.naturalHeight >= 16) {
      imgEl.classList.remove("is-pending");
      fallbackEl.hidden = true;
      boxEl.classList.add("has-favicon");
    } else {
      tryNext();
    }
  });
  imgEl.addEventListener("error", tryNext);
  tryNext();
}

function getSiteBrandColor(site) {
  const FIXED_COLORS = {
    squoosh: "#F0437E",
    photopea: "#18A497",
    bigjpg: "#2F6DF6",
    tinypng: "#56B452",
    removebg: "#44546A",
    qingtools: "#2B74F5",
    convertio: "#DF3A33",
    vectorpea: "#1E88E5",
    unsplash: "#14161A",
    pexels: "#05A081",
    pixabay: "#2EC66D",
    splitshire: "#2E6CF6",
    kaboompics: "#C9527A",
    foodiesfeed: "#E06B26",
    hippopx: "#3B82F6",
    jimeng: "#1C1E26",
    liblib: "#5458F7",
    upscayl: "#6448F5",
    krea: "#1A1D24",
    recraft: "#181B22",
    clipdrop: "#2563EB",
    huaban: "#E63946",
    behance: "#1769FF",
    dribbble: "#EA4C89",
    pinterest: "#E60023",
    godly: "#181A20",
    mobbin: "#14161A",
    zcool: "#F5A623",
    coolors: "#2563EB",
    zhongguose: "#C0392B",
    nipponcolors: "#335C67",
    adobecolor: "#1473E6",
    webgradients: "#6C63FF",
    realtimecolors: "#2B59C3",
    iconfont: "#FF6A00",
    lucide: "#F56565",
    remixicon: "#2563EB",
    maoken: "#D9483B",
    zishe: "#2F54EB",
    googlefonts: "#4285F4",
    phosphor: "#1F2937",
    figma: "#0ACF83",
    "apple-hig": "#1D1D1F",
    "ant-design": "#1677FF",
    tdesign: "#0052D9",
    "component-gallery": "#4F46E5",
    mockupworld: "#0EA5E9",
    lsgraphics: "#181A1F"
  };
  if (FIXED_COLORS[site.id]) return FIXED_COLORS[site.id];
  const palette = ["#3B6EF6", "#05A081", "#2EC66D", "#E06B26", "#6448F5", "#EA4C89", "#0EA5E9"];
  let hash = 0;
  for (const ch of site.name || "P") hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return palette[hash % palette.length];
}

function getStudioSpecimenMark(site) {
  const FIXED_MARKS = {
    squoosh: "SQ",
    photopea: "PS",
    bigjpg: "BJ",
    tinypng: "TP",
    removebg: "RB",
    qingtools: "轻工",
    convertio: "CV",
    vectorpea: "SV",
    unsplash: "UN",
    pexels: "PX",
    pixabay: "PB",
    splitshire: "SS",
    kaboompics: "KB",
    foodiesfeed: "FD",
    hippopx: "HP",
    jimeng: "即梦",
    liblib: "LB",
    upscayl: "UP",
    krea: "KR",
    recraft: "RC",
    clipdrop: "CD",
    huaban: "花瓣",
    behance: "BE",
    dribbble: "DR",
    pinterest: "PI",
    godly: "GD",
    mobbin: "MB",
    zcool: "站酷",
    coolors: "CO",
    zhongguose: "中色",
    nipponcolors: "和色",
    adobecolor: "AC",
    webgradients: "WG",
    realtimecolors: "RT",
    iconfont: "阿里",
    lucide: "LU",
    remixicon: "RX",
    maoken: "猫啃",
    zishe: "字由",
    googlefonts: "GF",
    phosphor: "PH",
    figma: "FG",
    "apple-hig": "AP",
    "ant-design": "AD",
    tdesign: "TD",
    "component-gallery": "CG",
    mockupworld: "MW",
    lsgraphics: "LS"
  };
  if (FIXED_MARKS[site.id]) return FIXED_MARKS[site.id];
  const clean = (site.name || "").trim();
  const cjk = clean.match(/[\u4e00-\u9fa5]{2}/);
  if (cjk) return cjk[0];
  const words = clean.split(/[\s.-]+/).filter(Boolean);
  if (words.length >= 2) return (words[0][0] + words[1][0]).toUpperCase();
  return clean.slice(0, 2).toUpperCase() || "PD";
}

function syncRadioGroup(buttons, activeBtn) {
  buttons.forEach((b) => {
    const isAct = b === activeBtn;
    b.classList.toggle("is-active", isAct);
    b.setAttribute("aria-checked", String(isAct));
  });
}
function baseNameWithoutExt(filename) {
  return filename.replace(/\.[^.]+$/, "") || "image";
}

function showToast(message) {
  const region = $("toastRegion");
  const item = document.createElement("div");
  item.className = "toast-item";
  item.textContent = message;
  region.appendChild(item);
  setTimeout(() => {
    item.remove();
  }, 2400);
}

function triggerDownload(blobOrBytes, filename, mime = "application/octet-stream") {
  const blob = blobOrBytes instanceof Blob ? blobOrBytes : new Blob([blobOrBytes], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

function canvasToBlob(canvas, mime, quality) {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), mime, quality);
  });
}

async function fileToCanvas(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.decoding = "async";
    await new Promise((resolve, reject) => {
      img.onload = resolve;
      img.onerror = () => reject(new Error("无法解码该图片格式"));
      img.src = url;
    });
    const w = img.naturalWidth || img.width || 512;
    const h = img.naturalHeight || img.height || 512;
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    ctx.drawImage(img, 0, 0, w, h);
    return canvas;
  } finally {
    URL.revokeObjectURL(url);
  }
}

/* ==========================================================================
   Theme & LocalStorage Init
   ========================================================================== */
function loadSavedState() {
  try {
    const savedTheme = localStorage.getItem(STORAGE_KEYS.theme);
    const prefersDark = window.matchMedia?.("(prefers-color-scheme: dark)").matches;
    const theme = savedTheme || (prefersDark ? "dark" : "light");
    document.documentElement.setAttribute("data-theme", theme);

    const favRaw = JSON.parse(localStorage.getItem(STORAGE_KEYS.favorites) || "[]");
    if (Array.isArray(favRaw)) state.favorites = new Set(favRaw);

    const customRaw = JSON.parse(localStorage.getItem(STORAGE_KEYS.customSites) || "[]");
    if (Array.isArray(customRaw)) state.customSites = customRaw;
  } catch {
    // Ignore storage restriction errors in private iframes
  }

  const isMac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
  $("shortcutHint").textContent = isMac ? "⌘K" : "Ctrl K";
}

function saveFavorites() {
  try {
    localStorage.setItem(STORAGE_KEYS.favorites, JSON.stringify([...state.favorites]));
  } catch {}
}

function saveCustomSites() {
  try {
    localStorage.setItem(STORAGE_KEYS.customSites, JSON.stringify(state.customSites));
  } catch {}
}

/* ==========================================================================
   Top Workbench: Tab Switching & Single-Image Processing
   ========================================================================== */
let processTimer = null;
let renderSeq = 0;

function switchTool(toolId) {
  state.activeTool = toolId;

  document.querySelectorAll(".tool-tab").forEach((btn) => {
    const active = btn.dataset.tool === toolId;
    btn.classList.toggle("is-active", active);
    btn.setAttribute("aria-selected", String(active));
    if (active) $("panel-workbench").setAttribute("aria-labelledby", btn.id);
  });

  document.querySelectorAll("[data-jump-tool]").forEach((btn) => {
    btn.classList.toggle("is-tool-active", btn.dataset.jumpTool === toolId);
  });

  $("controls-upscale").hidden = toolId !== "upscale";
  $("controls-moire").hidden = toolId !== "moire";
  $("controls-convert").hidden = toolId !== "convert";

  const isBatch = toolId === "convert";
  $("singleStageView").hidden = isBatch;
  $("batchStageView").hidden = !isBatch;

  if (!isBatch) {
    $("dropzoneTitle").textContent = toolId === "upscale"
      ? "拖入图片高清放大，或点击选择本地文件"
      : "拖入屏摄或扫描图，一键消除彩色摩尔纹";
    $("plateCodeLabel").textContent = toolId === "upscale"
      ? "LOCAL YCbCr UPSCALER"
      : "LOCAL MOIRE NOTCH FILTER";
    if (state.sourceCanvas) {
      scheduleSingleProcess();
    }
  }
}

function updateSplitUI(ratio) {
  state.splitRatio = Math.max(0.02, Math.min(0.98, ratio));
  const pct = (state.splitRatio * 100).toFixed(2);
  $("beforeClip").style.clipPath = state.splitEnabled
    ? `inset(0 ${(100 - state.splitRatio * 100).toFixed(2)}% 0 0)`
    : "inset(0 100% 0 0)";
  $("splitHandle").style.left = `${pct}%`;
  $("splitHandle").setAttribute("aria-valuenow", String(Math.round(state.splitRatio * 100)));
  $("splitHandle").hidden = !state.splitEnabled;
  $("tagBefore").hidden = !state.splitEnabled;
}

function scheduleSingleProcess() {
  if (!state.sourceCanvas || state.activeTool === "convert") return;
  clearTimeout(processTimer);

  const pill = $("processingPill");
  $("processingText").textContent = state.activeTool === "upscale"
    ? "正在进行重采样与边缘锐化..."
    : "正在抑制彩纹与周期网格纹...";
  pill.hidden = false;

  const seq = ++renderSeq;
  processTimer = setTimeout(() => {
    requestAnimationFrame(() => {
      if (seq !== renderSeq || !state.sourceCanvas) return;

      let outCanvas;
      if (state.activeTool === "upscale") {
        outCanvas = processUpscaleCanvas(state.sourceCanvas, state.upscaleScale, {
          preset: state.upscalePreset,
          sharpness: Number($("upscaleSharpness").value),
          denoise: Number($("upscaleDenoise").value),
          clarity: Number($("upscaleClarity").value)
        });
        $("tagAfter").textContent = `${state.upscaleScale}× 高清锐化`;
        $("downloadUpscaleBtn").disabled = false;
      } else {
        outCanvas = processMoireCanvas(state.sourceCanvas, {
          chroma: Number($("moireChroma").value),
          luma: Number($("moireLuma").value),
          radius: Number($("moireRadius").value),
          edge: Number($("moireEdge").value)
        });
        $("tagAfter").textContent = "已去摩尔纹";
        $("downloadMoireBtn").disabled = false;
      }

      state.resultCanvas = outCanvas;

      // Render both before & after at matching display coordinate resolution
      const afterEl = $("afterCanvas");
      const beforeEl = $("beforeCanvas");
      afterEl.width = outCanvas.width;
      afterEl.height = outCanvas.height;
      afterEl.getContext("2d").drawImage(outCanvas, 0, 0);

      beforeEl.width = outCanvas.width;
      beforeEl.height = outCanvas.height;
      const bCtx = beforeEl.getContext("2d");
      bCtx.imageSmoothingEnabled = state.activeTool !== "upscale";
      bCtx.drawImage(state.sourceCanvas, 0, 0, outCanvas.width, outCanvas.height);

      $("metaFilename").textContent = state.sourceName;
      $("metaDimensions").textContent = state.activeTool === "upscale"
        ? `${state.sourceCanvas.width} × ${state.sourceCanvas.height} → ${outCanvas.width} × ${outCanvas.height}`
        : `${outCanvas.width} × ${outCanvas.height} px`;

      const wasHidden = $("compareWorkspace").hidden;
      $("emptyDropzone").hidden = true;
      $("compareWorkspace").hidden = false;
      pill.hidden = true;

      if (wasHidden && state.splitEnabled) {
        updateSplitUI(0.66);
        requestAnimationFrame(() => {
          $("beforeClip").classList.add("is-calibrating");
          $("splitHandle").classList.add("is-calibrating");
          updateSplitUI(0.5);
          setTimeout(() => {
            $("beforeClip").classList.remove("is-calibrating");
            $("splitHandle").classList.remove("is-calibrating");
          }, 440);
        });
      } else {
        updateSplitUI(state.splitRatio);
      }
    });
  }, 45);
}

async function loadSingleFile(file) {
  try {
    const canvas = await fileToCanvas(file);
    state.sourceCanvas = canvas;
    state.sourceName = file.name || "clipboard-image.png";
    scheduleSingleProcess();
  } catch (err) {
    showToast(err.message || "图片读取失败，请更换有效图片文件");
  }
}

function loadSingleDemo() {
  const kind = state.activeTool === "moire" ? "moire" : "upscale";
  state.sourceCanvas = createDemoSpecimenCanvas(kind);
  state.sourceName = kind === "moire" ? "screen-moire-demo.png" : "lowres-poster-demo.png";
  scheduleSingleProcess();
  showToast(kind === "moire" ? "已载入屏摄摩尔纹样张，拖动中间红线对比" : "已载入低清样张，可开启 2.5× 检片镜对比细节");
}

async function exportCurrentSingleResult() {
  if (!state.resultCanvas) return;
  const selectEl = state.activeTool === "upscale" ? $("upscaleOutFormat") : $("moireOutFormat");
  const mime = selectEl.value;
  const ext = mime === "image/webp" ? "webp" : mime === "image/jpeg" ? "jpg" : "png";
  const suffix = state.activeTool === "upscale" ? `${state.upscaleScale}x-hd` : "clean";

  let exportCanvas = state.resultCanvas;
  if (mime === "image/jpeg") {
    exportCanvas = document.createElement("canvas");
    exportCanvas.width = state.resultCanvas.width;
    exportCanvas.height = state.resultCanvas.height;
    const ctx = exportCanvas.getContext("2d");
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, exportCanvas.width, exportCanvas.height);
    ctx.drawImage(state.resultCanvas, 0, 0);
  }

  const blob = await canvasToBlob(exportCanvas, mime, 0.94);
  if (!blob) {
    showToast("导出失败，请尝试切换 PNG 格式");
    return;
  }
  const filename = `${baseNameWithoutExt(state.sourceName)}-${suffix}.${ext}`;
  triggerDownload(blob, filename, mime);
  showToast(`已下载 ${filename} (${formatBytes(blob.size)})`);
}

/* ==========================================================================
   Batch Format Converter Engine
   ========================================================================== */
function updateFormatControlVisibility() {
  const fmt = state.batchFormat;
  $("qualityGroup").hidden = fmt === "png" || fmt === "ico" || fmt === "bmp";
  $("icoSizeGroup").hidden = fmt !== "ico";
  $("resizeCapGroup").hidden = fmt === "ico";
  $("bgFillGroup").hidden = fmt !== "jpeg" && fmt !== "bmp";
}

async function convertSingleBatchItem(item) {
  const fmt = state.batchFormat;
  const quality = Number($("convertQuality").value) / 100;
  const maxDim = Number($("convertMaxDim").value);
  const bgColor = $("convertBgColor").value || "#ffffff";

  const src = item.sourceCanvas;
  let outW = src.width;
  let outH = src.height;

  if (fmt !== "ico" && maxDim > 0 && Math.max(outW, outH) > maxDim) {
    const ratio = maxDim / Math.max(outW, outH);
    outW = Math.max(1, Math.round(outW * ratio));
    outH = Math.max(1, Math.round(outH * ratio));
  }

  if (fmt === "ico") {
    const icoSpec = $("convertIcoSize").value;
    const sizes = icoSpec === "multi" ? [16, 32, 48] : [Number(icoSpec)];
    const entries = [];
    for (const sz of sizes) {
      const c = document.createElement("canvas");
      c.width = sz;
      c.height = sz;
      const ctx = c.getContext("2d");
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      // Fit centered preserving aspect ratio
      const scale = Math.min(sz / src.width, sz / src.height);
      const dw = Math.round(src.width * scale);
      const dh = Math.round(src.height * scale);
      ctx.drawImage(src, Math.round((sz - dw) / 2), Math.round((sz - dh) / 2), dw, dh);
      const pngBlob = await canvasToBlob(c, "image/png");
      const pngBytes = new Uint8Array(await pngBlob.arrayBuffer());
      entries.push({ size: sz, pngBytes });
    }
    const icoBytes = encodeICO(entries);
    item.outBlob = new Blob([icoBytes], { type: "image/x-icon" });
    item.outBytes = icoBytes.byteLength;
    item.outExt = "ico";
    item.outDims = icoSpec === "multi" ? "16/32/48 px" : `${icoSpec}×${icoSpec}`;
    item.outName = `${baseNameWithoutExt(item.name)}.ico`;
    return;
  }

  const work = document.createElement("canvas");
  work.width = outW;
  work.height = outH;
  const wCtx = work.getContext("2d", { willReadFrequently: fmt === "bmp" });
  wCtx.imageSmoothingEnabled = true;
  wCtx.imageSmoothingQuality = "high";

  if (fmt === "jpeg" || fmt === "bmp") {
    wCtx.fillStyle = bgColor;
    wCtx.fillRect(0, 0, outW, outH);
  }
  wCtx.drawImage(src, 0, 0, outW, outH);

  if (fmt === "bmp") {
    const rgba = wCtx.getImageData(0, 0, outW, outH).data;
    const bmpBytes = encodeBMP(rgba, outW, outH);
    item.outBlob = new Blob([bmpBytes], { type: "image/bmp" });
    item.outBytes = bmpBytes.byteLength;
    item.outExt = "bmp";
  } else {
    const mime = fmt === "webp" ? "image/webp" : fmt === "jpeg" ? "image/jpeg" : "image/png";
    const blob = await canvasToBlob(work, mime, quality);
    item.outBlob = blob;
    item.outBytes = blob ? blob.size : 0;
    item.outExt = fmt === "jpeg" ? "jpg" : fmt;
  }

  item.outDims = `${outW}×${outH}`;
  item.outName = `${baseNameWithoutExt(item.name)}.${item.outExt}`;
}

let batchConvertTimer = null;
function scheduleBatchReconvert() {
  clearTimeout(batchConvertTimer);
  batchConvertTimer = setTimeout(async () => {
    for (const item of state.batchItems) {
      await convertSingleBatchItem(item);
    }
    renderBatchQueue();
  }, 60);
}

function renderBatchQueue() {
  const listEl = $("batchList");
  const hasItems = state.batchItems.length > 0;
  $("batchEmptyGuide").hidden = hasItems;
  $("batchQueueHeader").hidden = !hasItems;
  $("downloadBatchZipBtn").disabled = !hasItems;

  if (!hasItems) {
    listEl.innerHTML = "";
    $("downloadBatchBtnText").textContent = "打包下载全部 (ZIP)";
    return;
  }

  let totalOrig = 0;
  let totalOut = 0;
  listEl.innerHTML = "";

  state.batchItems.forEach((item) => {
    totalOrig += item.origBytes;
    totalOut += item.outBytes || 0;

    const li = document.createElement("li");
    li.className = "batch-item";

    const ratioDiff = item.origBytes > 0
      ? Math.round(((item.outBytes - item.origBytes) / item.origBytes) * 100)
      : 0;
    const deltaText = ratioDiff <= 0 ? `${ratioDiff}%` : `+${ratioDiff}%`;
    const deltaClass = ratioDiff <= 0 ? "delta-good" : "delta-neutral";

    li.innerHTML = `
      <img class="batch-thumb" src="${item.thumbUrl}" alt="" />
      <div class="batch-meta">
        <div class="batch-name"></div>
        <div class="batch-stats">
          <span>${item.outDims || ""}</span>
          <span>·</span>
          <span>${formatBytes(item.origBytes)} → ${formatBytes(item.outBytes)}</span>
          <span class="${deltaClass}">(${deltaText})</span>
        </div>
      </div>
      <div class="batch-item-actions">
        <button type="button" class="btn btn-secondary btn-sm js-dl-one">下载 .${item.outExt.toUpperCase()}</button>
        <button type="button" class="icon-close-btn js-rm-one" aria-label="移除该图片">
          <svg class="icon icon-xs" viewBox="0 0 24 24" aria-hidden="true">
            <line x1="18" y1="6" x2="6" y2="18"></line>
            <line x1="6" y1="6" x2="18" y2="18"></line>
          </svg>
        </button>
      </div>
    `;
    li.querySelector(".batch-name").textContent = item.outName;
    li.querySelector(".js-dl-one").addEventListener("click", () => {
      if (item.outBlob) triggerDownload(item.outBlob, item.outName);
    });
    li.querySelector(".js-rm-one").addEventListener("click", () => {
      URL.revokeObjectURL(item.thumbUrl);
      state.batchItems = state.batchItems.filter((x) => x.id !== item.id);
      renderBatchQueue();
    });
    listEl.appendChild(li);
  });

  $("batchSummaryText").textContent =
    `共 ${state.batchItems.length} 张 · 总计 ${formatBytes(totalOrig)} → ${formatBytes(totalOut)}`;
  $("downloadBatchBtnText").textContent = state.batchItems.length === 1
    ? `下载转换后文件 (.${state.batchItems[0].outExt.toUpperCase()})`
    : `打包下载全部 ${state.batchItems.length} 张 (ZIP)`;
}

async function addFilesToBatch(fileList) {
  const files = [...fileList].filter((f) => f.type.startsWith("image/") || /\.(png|jpe?g|webp|svg|bmp|gif|avif)$/i.test(f.name));
  if (!files.length) {
    showToast("未检测到支持的图片文件");
    return;
  }

  for (const file of files) {
    try {
      const sourceCanvas = await fileToCanvas(file);
      const thumbCanvas = document.createElement("canvas");
      thumbCanvas.width = 84;
      thumbCanvas.height = 84;
      const tCtx = thumbCanvas.getContext("2d");
      const scale = Math.max(84 / sourceCanvas.width, 84 / sourceCanvas.height);
      const dw = sourceCanvas.width * scale;
      const dh = sourceCanvas.height * scale;
      tCtx.drawImage(sourceCanvas, (84 - dw) / 2, (84 - dh) / 2, dw, dh);
      const thumbBlob = await canvasToBlob(thumbCanvas, "image/webp", 0.8);

      const item = {
        id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        name: file.name || "image.png",
        sourceCanvas,
        origBytes: file.size || 0,
        thumbUrl: URL.createObjectURL(thumbBlob || file),
        outBlob: null,
        outBytes: 0,
        outExt: state.batchFormat,
        outName: ""
      };
      await convertSingleBatchItem(item);
      state.batchItems.push(item);
    } catch {
      showToast(`跳过无法解析的文件: ${file.name}`);
    }
  }
  renderBatchQueue();
}

async function loadBatchSampleItems() {
  const c1 = createDemoSpecimenCanvas("upscale");
  const c2 = createDemoSpecimenCanvas("moire");
  const b1 = await canvasToBlob(c1, "image/png");
  const b2 = await canvasToBlob(c2, "image/png");
  const f1 = new File([b1], "brand-banner-poster.png", { type: "image/png" });
  const f2 = new File([b2], "product-showcase-card.png", { type: "image/png" });
  await addFilesToBatch([f1, f2]);
  showToast("已载入 2 张示例图片，可切换右侧 WebP / PNG / JPG / ICO 对比体积");
}

async function downloadAllBatch() {
  if (!state.batchItems.length) return;
  if (state.batchItems.length === 1) {
    const only = state.batchItems[0];
    triggerDownload(only.outBlob, only.outName);
    return;
  }

  const usedNames = new Map();
  const zipEntries = [];
  for (const item of state.batchItems) {
    if (!item.outBlob) continue;
    let finalName = item.outName;
    if (usedNames.has(finalName)) {
      const idx = usedNames.get(finalName) + 1;
      usedNames.set(finalName, idx);
      finalName = `${baseNameWithoutExt(item.outName)}-${idx}.${item.outExt}`;
    } else {
      usedNames.set(finalName, 1);
    }
    const bytes = new Uint8Array(await item.outBlob.arrayBuffer());
    zipEntries.push({ name: finalName, data: bytes });
  }

  const zipBytes = encodeStoredZip(zipEntries);
  triggerDownload(zipBytes, `pixeldesk-${state.batchFormat}-batch.zip`, "application/zip");
  showToast(`已打包下载 ${zipEntries.length} 个文件 (${formatBytes(zipBytes.byteLength)})`);
}

/* ==========================================================================
   Split-Curtain Pointer/Keyboard & 2.5x Pixel Inspection Loupe
   ========================================================================== */
function bindStageInteractions() {
  const stack = $("canvasStack");
  const handle = $("splitHandle");
  const loupe = $("loupeCanvas");
  let dragging = false;

  const updateFromClientX = (clientX) => {
    const rect = stack.getBoundingClientRect();
    if (!rect.width) return;
    updateSplitUI((clientX - rect.left) / rect.width);
  };

  handle.addEventListener("pointerdown", (e) => {
    dragging = true;
    handle.setPointerCapture(e.pointerId);
    updateFromClientX(e.clientX);
  });

  handle.addEventListener("pointermove", (e) => {
    if (dragging) updateFromClientX(e.clientX);
  });

  handle.addEventListener("pointerup", () => {
    dragging = false;
  });

  handle.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      updateSplitUI(state.splitRatio - 0.05);
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      updateSplitUI(state.splitRatio + 0.05);
    }
  });

  // 2.5x Pixel Loupe
  stack.addEventListener("pointermove", (e) => {
    if (!state.loupeEnabled || !state.resultCanvas) {
      loupe.hidden = true;
      return;
    }
    const rect = stack.getBoundingClientRect();
    const relX = (e.clientX - rect.left) / rect.width;
    const relY = (e.clientY - rect.top) / rect.height;
    if (relX < 0 || relX > 1 || relY < 0 || relY > 1) {
      loupe.hidden = true;
      return;
    }

    loupe.hidden = false;
    const size = 176;
    const zoom = 2.5;
    loupe.style.left = `${Math.min(rect.width - size / 2, Math.max(-size / 2, e.clientX - rect.left - size / 2))}px`;
    loupe.style.top = `${Math.min(rect.height - size / 2, Math.max(-size / 2, e.clientY - rect.top - size / 2))}px`;

    const lCtx = loupe.getContext("2d");
    lCtx.clearRect(0, 0, size, size);

    const canvasW = state.resultCanvas.width;
    const canvasH = state.resultCanvas.height;
    const sampleW = (size / rect.width) * canvasW / zoom;
    const sampleH = (size / rect.height) * canvasH / zoom;
    const sx = relX * canvasW - sampleW / 2;
    const sy = relY * canvasH - sampleH / 2;

    // Show split inside loupe matching where cursor sits relative to split curtain
    lCtx.imageSmoothingEnabled = false;
    if (state.splitEnabled && relX < state.splitRatio) {
      lCtx.drawImage($("beforeCanvas"), sx, sy, sampleW, sampleH, 0, 0, size, size);
    } else {
      lCtx.drawImage($("afterCanvas"), sx, sy, sampleW, sampleH, 0, 0, size, size);
    }

    // Subtle crosshair ticks
    lCtx.strokeStyle = "rgba(216, 67, 36, 0.55)";
    lCtx.lineWidth = 1;
    lCtx.beginPath();
    lCtx.moveTo(size / 2 - 10, size / 2);
    lCtx.lineTo(size / 2 + 10, size / 2);
    lCtx.moveTo(size / 2, size / 2 - 10);
    lCtx.lineTo(size / 2, size / 2 + 10);
    lCtx.stroke();
  });

  stack.addEventListener("pointerleave", () => {
    loupe.hidden = true;
  });
}

/* ==========================================================================
   Design Resource Directory Rendering & Custom Bookmarks
   ========================================================================== */
function getAllSites() {
  return [...state.customSites, ...CURATED_SITES];
}

function matchesSiteFilter(site) {
  if (state.activeCategory !== "all" && site.category !== state.activeCategory) {
    return false;
  }
  if (state.favOnly && !state.favorites.has(site.id)) {
    return false;
  }
  if (state.directOnly && !(site.tags || []).includes("国内直连")) {
    return false;
  }
  if (state.searchQuery) {
    const q = state.searchQuery.toLowerCase();
    const hay = `${site.name} ${site.desc} ${site.url} ${(site.tags || []).join(" ")}`.toLowerCase();
    if (!hay.includes(q)) return false;
  }
  return true;
}

function renderCategoryNav() {
  const nav = $("categoryNav");
  const allSites = getAllSites();
  nav.innerHTML = "";

  DIRECTORY_CATEGORIES.forEach((cat) => {
    const count = cat.id === "all"
      ? allSites.length + AI_GLOSSARY.length
      : cat.id === "ai-glossary"
        ? AI_GLOSSARY.length
        : allSites.filter((s) => s.category === cat.id).length;

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `cat-tab${state.activeCategory === cat.id ? " is-active" : ""}`;
    btn.innerHTML = `<span>${cat.name}</span><span class="cat-count">${count}</span>`;
    btn.addEventListener("click", () => {
      state.activeCategory = cat.id;
      renderCategoryNav();
      renderDirectory();
      const dirSec = document.querySelector(".directory-section");
      if (dirSec && cat.id !== "all") {
        dirSec.scrollIntoView({ behavior: "smooth", block: "start" });
      }
      const sb = $("sidebar");
      if (sb.classList.contains("is-open")) {
        sb.classList.remove("is-open");
        $("sidebarBackdrop").hidden = true;
      }
    });
    nav.appendChild(btn);
  });

  // Populate category select in Add Custom Site dialog
  const sel = $("siteCategorySelect");
  if (!sel.options.length) {
    DIRECTORY_CATEGORIES.filter((c) => c.id !== "all" && c.id !== "ai-glossary").forEach((cat) => {
      const opt = document.createElement("option");
      opt.value = cat.id;
      opt.textContent = cat.name;
      sel.appendChild(opt);
    });
  }
}

function createSiteCardElement(site) {
  const article = document.createElement("article");
  article.className = "site-entry";

  const domain = getDomain(site.url);
  const specimenMark = getStudioSpecimenMark(site);
  const brandColor = getSiteBrandColor(site);
  const isFav = state.favorites.has(site.id);

  article.innerHTML = `
    <div>
      <div class="site-entry-top">
        <div class="site-favicon-box" style="background-color:${brandColor}">
          <img class="is-pending" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" />
          <span class="favicon-mark">${specimenMark}</span>
        </div>
        <a class="site-main-link" href="${site.url}" target="_blank" rel="noopener noreferrer">
          <span class="site-name"></span>
          <div class="site-tags"></div>
        </a>
        <div class="site-actions-top">
          ${site.isCustom ? `
            <button type="button" class="delete-custom-btn" title="删除自定义站点" aria-label="删除自定义站点">
              <svg class="icon icon-xs" viewBox="0 0 24 24" aria-hidden="true">
                <polyline points="3 6 5 6 21 6"></polyline>
                <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"></path>
              </svg>
            </button>
          ` : ""}
          <button type="button" class="star-btn${isFav ? " is-fav" : ""}" title="${isFav ? "取消收藏" : "收藏站点"}" aria-label="${isFav ? "取消收藏" : "收藏站点"}">
            <svg class="icon icon-xs" viewBox="0 0 24 24" aria-hidden="true">
              <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon>
            </svg>
          </button>
        </div>
      </div>
      <p class="site-desc"></p>
    </div>
    <div class="site-entry-foot">
      <span class="site-domain"></span>
    </div>
  `;

  article.querySelector(".site-name").textContent = site.name;
  article.querySelector(".site-desc").textContent = site.desc || domain;
  article.querySelector(".site-domain").textContent = domain;

  attachMultiSourceFavicon(
    article.querySelector(".site-favicon-box"),
    article.querySelector("img"),
    article.querySelector(".favicon-mark"),
    domain
  );

  const tagsWrap = article.querySelector(".site-tags");
  if (site.isCustom) {
    const badge = document.createElement("span");
    badge.className = "site-tag tag-custom";
    badge.textContent = "自建";
    tagsWrap.appendChild(badge);
  }
  (site.tags || []).slice(0, 3).forEach((t) => {
    const span = document.createElement("span");
    span.className = `site-tag${t === "国内直连" ? " tag-direct" : ""}`;
    span.textContent = t;
    tagsWrap.appendChild(span);
  });

  article.querySelector(".star-btn").addEventListener("click", (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (state.favorites.has(site.id)) {
      state.favorites.delete(site.id);
    } else {
      state.favorites.add(site.id);
    }
    saveFavorites();
    renderDirectory();
  });

  const delBtn = article.querySelector(".delete-custom-btn");
  if (delBtn) {
    delBtn.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      state.customSites = state.customSites.filter((x) => x.id !== site.id);
      state.favorites.delete(site.id);
      saveCustomSites();
      saveFavorites();
      renderCategoryNav();
      renderDirectory();
      showToast(`已移除站点「${site.name}」`);
    });
  }

  return article;
}

function matchesGlossaryFilter(entry) {
  if (state.activeCategory !== "all" && state.activeCategory !== "ai-glossary") {
    return false;
  }
  if (state.favOnly || state.directOnly) {
    return state.activeCategory === "ai-glossary" && !state.favOnly && !state.directOnly;
  }
  if (state.searchQuery) {
    const q = state.searchQuery.toLowerCase();
    const hay = `${entry.term} ${entry.zh} ${entry.group} ${entry.desc} ${entry.tip}`.toLowerCase();
    return hay.includes(q);
  }
  return true;
}

function createGlossaryCardElement(entry) {
  const card = document.createElement("article");
  card.className = "glossary-card";
  card.id = entry.id;
  card.innerHTML = `
    <div>
      <div class="glossary-head">
        <span class="glossary-term"></span>
        <span class="glossary-group"></span>
      </div>
      <div class="glossary-zh"></div>
      <p class="glossary-desc"></p>
    </div>
    <p class="glossary-tip"></p>
  `;
  card.querySelector(".glossary-term").textContent = entry.term;
  card.querySelector(".glossary-group").textContent = entry.group;
  card.querySelector(".glossary-zh").textContent = entry.zh;
  card.querySelector(".glossary-desc").textContent = entry.desc;
  card.querySelector(".glossary-tip").textContent = entry.tip;
  return card;
}

function renderDirectory() {
  const container = $("directoryContainer");
  const allSites = getAllSites();
  const filteredSites = allSites.filter(matchesSiteFilter);
  const filteredGlossary = AI_GLOSSARY.filter(matchesGlossaryFilter);
  const totalMatches = filteredSites.length + filteredGlossary.length;

  $("directoryTotalCount").textContent = `${totalMatches}`;
  $("favCountBadge").textContent = String(state.favorites.size);
  $("filterFavOnly").classList.toggle("is-active", state.favOnly);
  $("filterFavOnly").setAttribute("aria-pressed", String(state.favOnly));
  $("filterDirectOnly").classList.toggle("is-active", state.directOnly);
  $("filterDirectOnly").setAttribute("aria-pressed", String(state.directOnly));

  container.innerHTML = "";
  $("directoryEmptyState").hidden = totalMatches > 0;

  if (!totalMatches) return;

  const groupsToRender = state.activeCategory === "all"
    ? DIRECTORY_CATEGORIES.filter((c) => c.id !== "all")
    : DIRECTORY_CATEGORIES.filter((c) => c.id === state.activeCategory);

  groupsToRender.forEach((cat) => {
    if (cat.id === "ai-glossary") {
      if (!filteredGlossary.length) return;
      const section = document.createElement("div");
      section.className = "cat-group";
      section.id = "section-ai-glossary";

      const header = document.createElement("div");
      header.className = "cat-group-header";
      header.innerHTML = `
        <h3 class="cat-group-title">${cat.name}</h3>
        <span class="cat-group-line" aria-hidden="true"></span>
        <span class="cat-group-meta">${String(filteredGlossary.length).padStart(2, "0")}</span>
      `;

      const grid = document.createElement("div");
      grid.className = "glossary-grid";
      filteredGlossary.forEach((entry) => grid.appendChild(createGlossaryCardElement(entry)));

      section.appendChild(header);
      section.appendChild(grid);
      container.appendChild(section);
      return;
    }

    const items = filteredSites.filter((s) => s.category === cat.id);
    if (!items.length) return;

    const section = document.createElement("div");
    section.className = "cat-group";

    const header = document.createElement("div");
    header.className = "cat-group-header";
    header.innerHTML = `
      <h3 class="cat-group-title">${cat.name}</h3>
      <span class="cat-group-line" aria-hidden="true"></span>
      <span class="cat-group-meta">${String(items.length).padStart(2, "0")}</span>
    `;

    const grid = document.createElement("div");
    grid.className = "site-ledger";
    items.forEach((site) => grid.appendChild(createSiteCardElement(site)));

    section.appendChild(header);
    section.appendChild(grid);
    container.appendChild(section);
  });
}

/* ==========================================================================
   Instant Search Dropdown (Tools + Sites + AI Glossary)
   ========================================================================== */
const BUILTIN_TOOLS = [
  { id: "upscale", name: "高清放大", sub: "2×/3×/4× 边缘锐化重采样 · 分屏对比与放大镜", keywords: "高清放大 超分 锐化 upscale 放大 清晰", badge: "置顶工具" },
  { id: "moire", name: "清除摩尔纹", sub: "手机拍屏幕彩纹消除与印刷扫描网点抑制", keywords: "清除摩尔纹 去摩尔纹 摩尔纹 屏摄 彩纹 网点 moire", badge: "置顶工具" },
  { id: "convert", name: "格式转换", sub: "WebP / PNG / JPG / ICO / BMP 批量本地转换打包", keywords: "格式转换 转换 webp png jpg ico bmp zip 批量 压缩", badge: "置顶工具" }
];

let searchFocusIndex = -1;
let searchResultActions = [];

function closeSearchDropdown() {
  $("searchDropdown").hidden = true;
  $("globalSearch").setAttribute("aria-expanded", "false");
  searchFocusIndex = -1;
}

function renderSearchDropdown() {
  const q = state.searchQuery.trim().toLowerCase();
  const dropdown = $("searchDropdown");
  $("clearSearchBtn").hidden = !q;

  if (!q) {
    closeSearchDropdown();
    return;
  }

  const matchedTools = BUILTIN_TOOLS.filter((t) =>
    `${t.name} ${t.sub} ${t.keywords}`.toLowerCase().includes(q)
  );
  const matchedSites = getAllSites().filter((s) =>
    `${s.name} ${s.desc} ${s.url} ${(s.tags || []).join(" ")}`.toLowerCase().includes(q)
  ).slice(0, 8);
  const matchedTerms = AI_GLOSSARY.filter((g) =>
    `${g.term} ${g.zh} ${g.group} ${g.desc} ${g.tip}`.toLowerCase().includes(q)
  ).slice(0, 6);

  dropdown.innerHTML = "";
  searchResultActions = [];
  searchFocusIndex = -1;

  if (!matchedTools.length && !matchedSites.length && !matchedTerms.length) {
    dropdown.innerHTML = `<div class="search-empty-row">未找到与「${state.searchQuery}」相关的工具、网站或 AI 名词</div>`;
    dropdown.hidden = false;
    $("globalSearch").setAttribute("aria-expanded", "true");
    return;
  }

  const addGroup = (title, countText) => {
    const g = document.createElement("div");
    g.className = "search-group-title";
    g.innerHTML = `<span>${title}</span><span>${countText}</span>`;
    dropdown.appendChild(g);
  };

  if (matchedTools.length) {
    addGroup("常用图像工作台", `${matchedTools.length}`);
    matchedTools.forEach((tool) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "search-result-item";
      btn.setAttribute("role", "option");
      btn.innerHTML = `
        <span class="search-result-icon" style="background-color:#3B6EF6">工</span>
        <div class="search-result-body">
          <div class="search-result-name"></div>
          <div class="search-result-sub"></div>
        </div>
        <span class="search-result-badge">${tool.badge}</span>
      `;
      btn.querySelector(".search-result-name").textContent = tool.name;
      btn.querySelector(".search-result-sub").textContent = tool.sub;
      const run = () => {
        switchTool(tool.id);
        closeSearchDropdown();
        window.scrollTo({ top: 0, behavior: "smooth" });
      };
      btn.addEventListener("click", run);
      dropdown.appendChild(btn);
      searchResultActions.push({ el: btn, run });
    });
  }

  if (matchedSites.length) {
    addGroup("精选设计网站", `${matchedSites.length}`);
    matchedSites.forEach((site) => {
      const domain = getDomain(site.url);
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "search-result-item";
      btn.setAttribute("role", "option");
      btn.innerHTML = `
        <span class="search-result-icon" style="background-color:${getSiteBrandColor(site)}">
          <img class="is-pending" alt="" referrerpolicy="no-referrer" />
          <span class="favicon-mark">${getStudioSpecimenMark(site)}</span>
        </span>
        <div class="search-result-body">
          <div class="search-result-name"></div>
          <div class="search-result-sub"></div>
        </div>
        <span class="search-result-badge">${domain}</span>
      `;
      btn.querySelector(".search-result-name").textContent = site.name;
      btn.querySelector(".search-result-sub").textContent = site.desc || domain;
      attachMultiSourceFavicon(
        btn.querySelector(".search-result-icon"),
        btn.querySelector("img"),
        btn.querySelector(".favicon-mark"),
        domain
      );
      const run = () => {
        window.open(site.url, "_blank", "noopener,noreferrer");
        closeSearchDropdown();
      };
      btn.addEventListener("click", run);
      dropdown.appendChild(btn);
      searchResultActions.push({ el: btn, run });
    });
  }

  if (matchedTerms.length) {
    addGroup("AI 名词解释", `${matchedTerms.length}`);
    matchedTerms.forEach((term) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "search-result-item";
      btn.setAttribute("role", "option");
      btn.innerHTML = `
        <span class="search-result-icon" style="background-color:#137A56">AI</span>
        <div class="search-result-body">
          <div class="search-result-name"></div>
          <div class="search-result-sub"></div>
        </div>
        <span class="search-result-badge">${term.group}</span>
      `;
      btn.querySelector(".search-result-name").textContent = `${term.term} · ${term.zh}`;
      btn.querySelector(".search-result-sub").textContent = term.desc;
      const run = () => {
        state.activeCategory = "ai-glossary";
        state.searchQuery = "";
        $("globalSearch").value = "";
        $("clearSearchBtn").hidden = true;
        closeSearchDropdown();
        renderCategoryNav();
        renderDirectory();
        requestAnimationFrame(() => {
          const target = $(term.id);
          if (target) {
            target.scrollIntoView({ behavior: "smooth", block: "center" });
            target.classList.add("is-highlighted");
            setTimeout(() => target.classList.remove("is-highlighted"), 2000);
          }
        });
      };
      btn.addEventListener("click", run);
      dropdown.appendChild(btn);
      searchResultActions.push({ el: btn, run });
    });
  }

  dropdown.hidden = false;
  $("globalSearch").setAttribute("aria-expanded", "true");
}

/* ==========================================================================
   Event Wiring
   ========================================================================== */
function initEvents() {
  // Theme toggle
  $("themeToggleBtn").addEventListener("click", () => {
    const cur = document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light";
    const next = cur === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", next);
    try {
      localStorage.setItem(STORAGE_KEYS.theme, next);
    } catch {}
  });

  // Sidebar mobile drawer & tool jump links
  const sidebarEl = $("sidebar");
  const backdropEl = $("sidebarBackdrop");
  const closeSidebar = () => {
    sidebarEl.classList.remove("is-open");
    backdropEl.hidden = true;
  };
  $("openSidebarBtn").addEventListener("click", () => {
    sidebarEl.classList.add("is-open");
    backdropEl.hidden = false;
  });
  $("closeSidebarBtn").addEventListener("click", closeSidebar);
  backdropEl.addEventListener("click", closeSidebar);

  document.querySelectorAll("[data-jump-tool]").forEach((btn) => {
    btn.addEventListener("click", () => {
      switchTool(btn.dataset.jumpTool);
      closeSidebar();
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  });

  // Top 3 Tool Tabs (with ArrowLeft / ArrowRight roving keyboard focus)
  const toolTabs = [...document.querySelectorAll(".tool-tab")];
  toolTabs.forEach((btn, idx) => {
    btn.addEventListener("click", () => switchTool(btn.dataset.tool));
    btn.addEventListener("keydown", (e) => {
      if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
      e.preventDefault();
      const dir = e.key === "ArrowRight" ? 1 : -1;
      const nextBtn = toolTabs[(idx + dir + toolTabs.length) % toolTabs.length];
      nextBtn.focus();
      switchTool(nextBtn.dataset.tool);
    });
  });

  // Single image dropzone & buttons
  const singleDrop = $("emptyDropzone");
  $("pickSingleBtn").addEventListener("click", (e) => {
    e.stopPropagation();
    $("fileInputSingle").click();
  });
  $("loadSampleBtn").addEventListener("click", (e) => {
    e.stopPropagation();
    loadSingleDemo();
  });
  singleDrop.addEventListener("click", () => $("fileInputSingle").click());
  singleDrop.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      $("fileInputSingle").click();
    }
  });

  $("replaceImageBtn").addEventListener("click", () => $("fileInputSingle").click());
  $("fileInputSingle").addEventListener("change", (e) => {
    if (e.target.files?.[0]) loadSingleFile(e.target.files[0]);
    e.target.value = "";
  });

  // Drag-and-drop on whole workbench stage
  const stageCol = document.querySelector(".stage-column");
  stageCol.addEventListener("dragover", (e) => {
    e.preventDefault();
    singleDrop.classList.add("is-dragover");
    $("batchDropzone").classList.add("is-dragover");
  });
  stageCol.addEventListener("dragleave", () => {
    singleDrop.classList.remove("is-dragover");
    $("batchDropzone").classList.remove("is-dragover");
  });
  stageCol.addEventListener("drop", (e) => {
    e.preventDefault();
    singleDrop.classList.remove("is-dragover");
    $("batchDropzone").classList.remove("is-dragover");
    const files = e.dataTransfer?.files;
    if (!files?.length) return;
    if (state.activeTool === "convert") {
      addFilesToBatch(files);
    } else {
      loadSingleFile(files[0]);
    }
  });

  // Global clipboard image paste (Ctrl/Cmd + V)
  window.addEventListener("paste", (e) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    const imgFiles = [];
    for (const item of items) {
      if (item.type.startsWith("image/")) {
        const f = item.getAsFile();
        if (f) imgFiles.push(f);
      }
    }
    if (!imgFiles.length) return;
    if (state.activeTool === "convert") {
      addFilesToBatch(imgFiles);
    } else {
      loadSingleFile(imgFiles[0]);
    }
    showToast("已从剪贴板载入图片");
  });

  // Split & Loupe toggles
  $("toggleSplitBtn").addEventListener("click", () => {
    state.splitEnabled = !state.splitEnabled;
    $("toggleSplitBtn").classList.toggle("is-active", state.splitEnabled);
    $("toggleSplitBtn").setAttribute("aria-pressed", String(state.splitEnabled));
    updateSplitUI(state.splitRatio);
  });

  $("toggleLoupeBtn").addEventListener("click", () => {
    state.loupeEnabled = !state.loupeEnabled;
    $("toggleLoupeBtn").classList.toggle("is-active", state.loupeEnabled);
    $("toggleLoupeBtn").setAttribute("aria-pressed", String(state.loupeEnabled));
    if (!state.loupeEnabled) $("loupeCanvas").hidden = true;
  });

  // Upscale controls
  const scaleBtns = [...document.querySelectorAll("[data-scale]")];
  scaleBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      state.upscaleScale = Number(btn.dataset.scale);
      syncRadioGroup(scaleBtns, btn);
      scheduleSingleProcess();
    });
  });

  const upscalePresetBtns = [...document.querySelectorAll("[data-upscale-preset]")];
  upscalePresetBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const pKey = btn.dataset.upscalePreset;
      state.upscalePreset = pKey;
      syncRadioGroup(upscalePresetBtns, btn);
      const p = UPSCALE_PRESETS[pKey];
      $("upscaleSharpness").value = p.sharpness;
      $("upscaleDenoise").value = p.denoise;
      $("upscaleClarity").value = p.clarity;
      $("valUpscaleSharpness").textContent = `${p.sharpness}%`;
      $("valUpscaleDenoise").textContent = `${p.denoise}%`;
      $("valUpscaleClarity").textContent = `${p.clarity}%`;
      scheduleSingleProcess();
    });
  });

  [
    ["upscaleSharpness", "valUpscaleSharpness", "%"],
    ["upscaleDenoise", "valUpscaleDenoise", "%"],
    ["upscaleClarity", "valUpscaleClarity", "%"]
  ].forEach(([inputId, outId, unit]) => {
    $(inputId).addEventListener("input", (e) => {
      $(outId).textContent = `${e.target.value}${unit}`;
      scheduleSingleProcess();
    });
  });

  $("downloadUpscaleBtn").addEventListener("click", exportCurrentSingleResult);

  // Moiré controls
  const moirePresetBtns = [...document.querySelectorAll("[data-moire-preset]")];
  moirePresetBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const pKey = btn.dataset.moirePreset;
      state.moirePreset = pKey;
      syncRadioGroup(moirePresetBtns, btn);
      const p = MOIRE_PRESETS[pKey];
      $("moireChroma").value = p.chroma;
      $("moireLuma").value = p.luma;
      $("moireRadius").value = p.radius;
      $("moireEdge").value = p.edge;
      $("valMoireChroma").textContent = `${p.chroma}%`;
      $("valMoireLuma").textContent = `${p.luma}%`;
      $("valMoireRadius").textContent = `${p.radius} px`;
      $("valMoireEdge").textContent = `${p.edge}%`;
      scheduleSingleProcess();
    });
  });

  [
    ["moireChroma", "valMoireChroma", "%"],
    ["moireLuma", "valMoireLuma", "%"],
    ["moireRadius", "valMoireRadius", " px"],
    ["moireEdge", "valMoireEdge", "%"]
  ].forEach(([inputId, outId, unit]) => {
    $(inputId).addEventListener("input", (e) => {
      $(outId).textContent = `${e.target.value}${unit}`;
      scheduleSingleProcess();
    });
  });

  $("downloadMoireBtn").addEventListener("click", exportCurrentSingleResult);

  // Batch Converter controls
  $("pickBatchBtn").addEventListener("click", (e) => {
    e.stopPropagation();
    $("fileInputBatch").click();
  });
  $("loadBatchSampleBtn").addEventListener("click", (e) => {
    e.stopPropagation();
    loadBatchSampleItems();
  });
  $("batchDropzone").addEventListener("click", () => $("fileInputBatch").click());
  $("fileInputBatch").addEventListener("change", (e) => {
    if (e.target.files?.length) addFilesToBatch(e.target.files);
    e.target.value = "";
  });

  $("clearBatchBtn").addEventListener("click", () => {
    state.batchItems.forEach((x) => URL.revokeObjectURL(x.thumbUrl));
    state.batchItems = [];
    renderBatchQueue();
  });

  const formatBtns = [...document.querySelectorAll("[data-format]")];
  formatBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      state.batchFormat = btn.dataset.format;
      syncRadioGroup(formatBtns, btn);
      updateFormatControlVisibility();
      scheduleBatchReconvert();
    });
  });

  $("convertQuality").addEventListener("input", (e) => {
    $("valConvertQuality").textContent = `${e.target.value}%`;
    scheduleBatchReconvert();
  });
  $("convertMaxDim").addEventListener("change", scheduleBatchReconvert);
  $("convertIcoSize").addEventListener("change", scheduleBatchReconvert);
  $("convertBgColor").addEventListener("input", (e) => {
    $("convertBgHex").textContent = e.target.value.toUpperCase();
    scheduleBatchReconvert();
  });
  $("downloadBatchZipBtn").addEventListener("click", downloadAllBatch);

  // Directory Search, Instant Dropdown & Keyboard Navigation
  const searchInput = $("globalSearch");
  searchInput.addEventListener("input", (e) => {
    state.searchQuery = e.target.value.trim();
    renderDirectory();
    renderSearchDropdown();
  });

  searchInput.addEventListener("focus", () => {
    if (state.searchQuery) renderSearchDropdown();
  });

  searchInput.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      closeSearchDropdown();
      searchInput.blur();
      return;
    }
    if (e.key === "ArrowDown" && searchResultActions.length) {
      e.preventDefault();
      searchFocusIndex = (searchFocusIndex + 1) % searchResultActions.length;
      searchResultActions.forEach((item, idx) => item.el.classList.toggle("is-focused", idx === searchFocusIndex));
      searchResultActions[searchFocusIndex].el.scrollIntoView({ block: "nearest" });
      return;
    }
    if (e.key === "ArrowUp" && searchResultActions.length) {
      e.preventDefault();
      searchFocusIndex = (searchFocusIndex - 1 + searchResultActions.length) % searchResultActions.length;
      searchResultActions.forEach((item, idx) => item.el.classList.toggle("is-focused", idx === searchFocusIndex));
      searchResultActions[searchFocusIndex].el.scrollIntoView({ block: "nearest" });
      return;
    }
    if (e.key === "Enter") {
      e.preventDefault();
      if (searchFocusIndex >= 0 && searchResultActions[searchFocusIndex]) {
        searchResultActions[searchFocusIndex].run();
      } else if (searchResultActions.length === 1) {
        searchResultActions[0].run();
      } else if (state.searchQuery) {
        closeSearchDropdown();
        document.querySelector(".directory-section")?.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }
  });

  $("clearSearchBtn").addEventListener("click", () => {
    state.searchQuery = "";
    searchInput.value = "";
    closeSearchDropdown();
    $("clearSearchBtn").hidden = true;
    renderDirectory();
    searchInput.focus();
  });

  document.addEventListener("click", (e) => {
    if (!e.target.closest(".search-box")) {
      closeSearchDropdown();
    }
  });

  window.addEventListener("keydown", (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      searchInput.focus();
      searchInput.select();
      if (state.searchQuery) renderSearchDropdown();
    }
  });

  $("filterFavOnly").addEventListener("click", () => {
    state.favOnly = !state.favOnly;
    renderDirectory();
  });

  $("filterDirectOnly").addEventListener("click", () => {
    state.directOnly = !state.directOnly;
    renderDirectory();
  });

  $("resetFiltersBtn").addEventListener("click", () => {
    state.activeCategory = "all";
    state.searchQuery = "";
    state.favOnly = false;
    state.directOnly = false;
    $("globalSearch").value = "";
    $("clearSearchBtn").hidden = true;
    closeSearchDropdown();
    renderCategoryNav();
    renderDirectory();
  });

  // Add Custom Site Dialog
  const addDialog = $("addSiteDialog");
  const openAdd = () => {
    closeSidebar();
    addDialog.showModal();
  };
  $("openAddSiteBtn").addEventListener("click", openAdd);
  $("emptyAddSiteBtn").addEventListener("click", openAdd);
  $("closeAddDialogBtn").addEventListener("click", () => addDialog.close());
  $("cancelAddDialogBtn").addEventListener("click", () => addDialog.close());

  $("addSiteForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const name = $("siteNameInput").value.trim();
    let url = $("siteUrlInput").value.trim();
    if (!name || !url) return;
    if (!/^https?:\/\//i.test(url)) url = `https://${url}`;

    const tags = $("siteTagsInput").value
      .split(/[,，]/)
      .map((s) => s.trim())
      .filter(Boolean);

    const newSite = {
      id: `custom_${Date.now()}`,
      category: $("siteCategorySelect").value || "quick-tools",
      name,
      url,
      desc: $("siteDescInput").value.trim() || getDomain(url),
      tags,
      isCustom: true
    };

    state.customSites.unshift(newSite);
    saveCustomSites();
    $("addSiteForm").reset();
    addDialog.close();
    renderCategoryNav();
    renderDirectory();
    showToast(`已收录「${name}」`);
  });

  // Backup / Restore JSON Dialog
  const backupDialog = $("backupDialog");
  $("exportDataBtn").addEventListener("click", () => {
    $("backupStatusMsg").textContent = "";
    backupDialog.showModal();
  });
  $("closeBackupDialogBtn").addEventListener("click", () => backupDialog.close());

  $("downloadBackupJsonBtn").addEventListener("click", () => {
    const payload = {
      app: "PixelDesk",
      version: 1,
      exportedAt: new Date().toISOString(),
      favorites: [...state.favorites],
      customSites: state.customSites
    };
    const bytes = new TextEncoder().encode(JSON.stringify(payload, null, 2));
    triggerDownload(bytes, "pixeldesk-bookmarks-backup.json", "application/json");
    $("backupStatusMsg").textContent = "已导出 JSON 备份文件。";
  });

  $("triggerImportJsonBtn").addEventListener("click", () => $("importJsonInput").click());
  $("importJsonInput").addEventListener("change", async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      if (Array.isArray(parsed.favorites)) {
        parsed.favorites.forEach((id) => state.favorites.add(String(id)));
        saveFavorites();
      }
      if (Array.isArray(parsed.customSites)) {
        const existingUrls = new Set(state.customSites.map((s) => s.url));
        parsed.customSites.forEach((s) => {
          if (s && s.name && s.url && !existingUrls.has(s.url)) {
            state.customSites.push({ ...s, isCustom: true });
          }
        });
        saveCustomSites();
      }
      renderCategoryNav();
      renderDirectory();
      $("backupStatusMsg").textContent = "备份恢复成功，已合并收藏与自定义站点。";
    } catch {
      $("backupStatusMsg").textContent = "JSON 文件格式无效，请检查备份文件。";
    }
  });

  // Back to top button
  window.addEventListener("scroll", () => {
    $("backToTopBtn").hidden = window.scrollY < 420;
  }, { passive: true });
  $("backToTopBtn").addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  });
}

/* ==========================================================================
   Bootstrap
   ========================================================================== */
loadSavedState();
updateFormatControlVisibility();
bindStageInteractions();
renderCategoryNav();
renderDirectory();
initEvents();
