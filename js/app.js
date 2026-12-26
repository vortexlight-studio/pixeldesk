import {
  DATA,
  SEC_ICON,
  GLOSS_ICO,
  GLOSSARY,
  host,
  SYN,
  favChain,
  tileStyle,
  whiteMark,
  initial,
  CN_HOSTS,
  BRIEF
} from "./nav-data.js";
import {
  processUpscaleCanvas,
  processMoireCanvas,
  encodeICO,
  encodeBMP,
  encodeStoredZip,
  createDemoSpecimenCanvas
} from "./image-engine.js";

const $ = (s) => document.querySelector(s);

/* ==========================================================================
   1. Storage Keys & State (compatible with original 设计导航 keys)
   ========================================================================== */
const LS_PIN = "dnav.pins.v1";
const LS_CUSTOM = "dnav.custom.v1";
const LS_RECENT = "dnav.recent.v1";
const LS_DENSITY = "dnav.density.v1";
const LS_BRIEF = "dnav.brief.v1";
try { localStorage.removeItem("dnav.theme.v1"); } catch {}
document.documentElement.removeAttribute("data-theme");

let viewMode = null;
let query = "";
let activeCat = "all";
let navReady = false;
let navSel = "all";
let navBeforeSearch = null;
let pinStripDirty = true;
let curTag = "全部";
let density = "comfort";

let pins = new Set();
try { pins = new Set(JSON.parse(localStorage.getItem(LS_PIN) || "[]")); } catch {}
try { density = localStorage.getItem(LS_DENSITY) === "compact" ? "compact" : "comfort"; } catch {}

/* Inject custom user-saved sites before computing totals */
try {
  (JSON.parse(localStorage.getItem(LS_CUSTOM) || "[]") || []).forEach((c) => {
    const sec = DATA.find((s) => s.id === c.cat);
    if (!sec || !c.url) return;
    let g = sec.groups.find((x) => x.name === "自定义收录");
    if (!g) {
      g = { name: "自定义收录", items: [] };
      sec.groups.push(g);
    }
    if (!g.items.some((it) => it[1] === c.url)) {
      g.items.push([String(c.name || "未命名"), String(c.url), String(c.desc || "")]);
    }
  });
} catch {}

const TOTAL_ITEMS = DATA.reduce((n, s) => n + s.groups.reduce((m, g) => m + g.items.length, 0), 0);

/* ==========================================================================
   2. Toast & Clipboard Helpers
   ========================================================================== */
let toastTimer = null;
function toast(msg) {
  const t = $("#toast");
  if (!t) return;
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove("show"), 1800);
}

function fallbackCopy(text, cb) {
  const ta = document.createElement("textarea");
  ta.value = text;
  ta.style.cssText = "position:fixed;top:-999px";
  document.body.appendChild(ta);
  ta.select();
  try {
    document.execCommand("copy");
    cb();
  } catch {
    toast("复制失败，请手动选择");
  }
  ta.remove();
}

/* ==========================================================================
   3. Original AI Glossary Builder + Flat Search Index
   ========================================================================== */
const FLAT_GLOSSARY = [];
(function buildGlossary() {
  const box = $("#glosGroups");
  if (!box) return;
  box.textContent = "";
  let total = 0;
  GLOSSARY.forEach((g) => {
    const wrap = document.createElement("div");
    wrap.className = "glos-group";
    const head = document.createElement("div");
    head.className = "glos-ghead";
    head.innerHTML = `<h3>${g.name}</h3><span class="ggen">${g.en}</span><span class="gline"></span><span class="gnum">${String(g.items.length).padStart(2, "0")}</span>`;
    const grid = document.createElement("div");
    grid.className = "glos-grid";
    g.items.forEach(([t, e, core, more, tag]) => {
      total++;
      const termId = `glos-term-${total}`;
      FLAT_GLOSSARY.push({ id: termId, term: t, en: e, core, more, tag, group: g.name });
      grid.appendChild(buildTermCard({ id: termId, term: t, en: e, core, more, tag }));
    });
    wrap.appendChild(head);
    wrap.appendChild(grid);
    box.appendChild(wrap);
  });
  const c = $("#glosCount");
  if (c) c.textContent = `${total} 个`;
})();

function buildTermCard(item) {
  const el = document.createElement("article");
  el.className = "term";
  if (item.id) el.id = item.id;
  el.innerHTML = `<div class="term-h"><span class="term-name"></span><span class="term-en"></span><span class="term-tag"></span></div><p class="term-def"><b></b><span></span></p>`;
  el.querySelector(".term-name").textContent = item.term;
  el.querySelector(".term-en").textContent = item.en;
  el.querySelector(".term-tag").textContent = item.tag;
  el.querySelector(".term-def b").textContent = item.core;
  el.querySelector(".term-def span").textContent = item.more ? ` ${item.more}` : "";
  return el;
}

/* ==========================================================================
   4. Card & Icon System (Original ICONS + Multi-CDN Fallback)
   ========================================================================== */
function deriveTags(url, desc, cat) {
  const tags = [];
  if (cat === "ai" || /\bAI\b|人工智能/i.test(desc || "")) tags.push("AI");
  if (CN_HOSTS.has(host(url))) tags.push("国内直连");
  if (/免费|Free/i.test(desc || "")) tags.push("免费");
  return tags.slice(0, 2);
}

function buildCard(name, url, desc, searchExtra, tint, num, cat, tag) {
  const tg = deriveTags(url, desc, cat);
  const dom = host(url);
  const t = tileStyle(dom, name, tint);
  const card = document.createElement("article");
  card.className = "card" + (pins.has(url) ? " pinned" : "");
  card.dataset.url = url;
  card._tags = tg;
  if (searchExtra !== undefined) {
    card.dataset.search = `${name} ${desc} ${dom} ${searchExtra}`.toLowerCase();
  }
  card.innerHTML = `
    <a class="card-link" href="${url}" target="_blank" rel="noopener noreferrer">
      <span class="crow">
        <span class="cico${t.cls || ""}" style="--tb:${t.tb}" aria-hidden="true">
          <span class="glyph">${initial(url)}</span>
          <img class="fav${t.full ? " full" : ""}"${t.src.startsWith("data:") ? "" : ' loading="lazy"'} alt="" src="${t.src}">
        </span>
        <span class="cinfo">
          <span class="nm"></span>
          ${tag ? `<span class="ctag"></span>` : ""}
          ${tg.length ? `<span class="ctags">${tg.map((x) => `<i>${x}</i>`).join("")}</span>` : ""}
        </span>
      </span>
      <span class="ds"></span>
      <span class="cfoot">
        <span class="cdom"></span>
        <svg class="copen" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 17 17 7"/><path d="M8 7h9v9"/></svg>
      </span>
    </a>
    <span class="acts">
      <button class="act copy" type="button" title="复制链接" aria-label="复制链接">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h8"/></svg>
      </button>
      <button class="act pin" type="button" title="收藏" aria-label="收藏">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 3l2.6 5.6 6.1.8-4.5 4.3 1.1 6-5.3-3-5.3 3 1.1-6L3.3 9.4l6.1-.8z"/></svg>
      </button>
    </span>`;

  card.querySelector(".nm").textContent = name;
  if (tag) card.querySelector(".ctag").textContent = tag;
  card.querySelector(".ds").textContent = desc || "";
  card.querySelector(".cdom").textContent = dom;

  const fav = card.querySelector("img.fav");
  const fallbacks = favChain(url);
  let fbIndex = 0;

  fav.addEventListener("load", () => {
    fav.classList.add("ready");
  });
  fav.addEventListener("error", () => {
    if (fbIndex < fallbacks.length) {
      fav.src = fallbacks[fbIndex++];
      return;
    }
    if (fav.dataset.fb) return;
    fav.dataset.fb = "1";
    fav.src = whiteMark(name, t.tb);
    fav.classList.add("ready");
  });
  return card;
}

/* ==========================================================================
   5. Build Category Panes, Tag Filter Bar, and Sidebar Navigation
   ========================================================================== */
const content = $("#content");
const ALL = [];

const catsSec = document.createElement("section");
catsSec.className = "cats";
catsSec.id = "cats";
catsSec.innerHTML = `
  <div class="catchips" id="catChips"></div>
  <div class="catpanel" id="catPanel">
    <div class="cp-head">
      <h2 class="cp-title" id="cpTitle"></h2>
      <span class="cp-en" id="cpEn"></span>
      <span class="cp-desc" id="cpDesc"></span>
      <span class="cp-meta" id="cpMeta"></span>
    </div>
    <div class="cp-body" id="cpBody"></div>
  </div>`;
content.appendChild(catsSec);

const cpBody = $("#cpBody");
const CATS = new Map();

DATA.forEach((sec) => {
  const count = sec.groups.reduce((a, g) => a + g.items.length, 0);
  const pane = document.createElement("div");
  pane.className = "cpane";
  pane.dataset.cat = sec.id;

  const phead = document.createElement("div");
  phead.className = "pane-head";
  phead.innerHTML = `<h2>${sec.title}</h2><span class="pen">${sec.en}</span><span class="pnum">${String(count).padStart(2, "0")}</span>`;
  pane.appendChild(phead);

  let rn = 0;
  sec.groups.forEach((g) => {
    const wrap = document.createElement("div");
    wrap.className = "group";
    wrap.innerHTML = `<div class="group-head"><h3>${g.name}</h3><span class="gline"></span><span class="gnum">${String(g.items.length).padStart(2, "0")}</span></div>`;
    const grid = document.createElement("div");
    grid.className = "grid";
    g.items.forEach(([name, url, desc]) => {
      const extra = `${sec.title} ${g.name}`;
      ALL.push({ name, url, desc, extra, tint: sec.color, cat: sec.id, tag: g.name });
      grid.appendChild(buildCard(name, url, desc, extra, sec.color, String(++rn).padStart(2, "0"), sec.id, g.name));
    });
    wrap.appendChild(grid);
    pane.appendChild(wrap);
  });
  cpBody.appendChild(pane);

  CATS.set(sec.id, {
    pane,
    title: sec.title,
    en: sec.en,
    desc: sec.desc,
    meta: `${String(count).padStart(2, "0")} ENTRIES`
  });
});

function setCat(id) {
  const hit = CATS.get(id);
  if (!hit) return;
  activeCat = id;
  CATS.forEach((v, k) => {
    v.pane.classList.toggle("on", k === id);
  });
  applyTagFilter();
  if (navReady && !viewMode && !query) setNav(id);
}

function showAllCats() {
  activeCat = "all";
  CATS.forEach((v) => v.pane.classList.add("on"));
  applyTagFilter();
}

const TAGS = ["全部", "AI", "国内直连", "免费"];
function visibleCardCount() {
  return [...document.querySelectorAll("#cpBody .cpane.on .card")].filter((c) => c.style.display !== "none").length;
}
function updateVisCount() {
  const el = $("#visCount");
  if (el) el.textContent = `共 ${visibleCardCount()} 个精选入口`;
}
function applyTagFilter() {
  document.querySelectorAll("#cpBody .card").forEach((c) => {
    const tags = c._tags || [];
    c.style.display = curTag === "全部" || tags.includes(curTag) ? "" : "none";
  });
  document.querySelectorAll("#cpBody .group").forEach((w) => {
    const any = [...w.querySelectorAll(".card")].some((c) => c.style.display !== "none");
    w.style.display = any ? "" : "none";
  });
  document.querySelectorAll("#cpBody .cpane").forEach((p) => {
    if (!p.classList.contains("on")) {
      p.style.display = "none";
      return;
    }
    const any = [...p.querySelectorAll(".card")].some((c) => c.style.display !== "none");
    p.style.display = any ? "" : "none";
  });
  updateVisCount();
}

(function buildTagBar() {
  const bar = $("#catChips");
  if (!bar) return;
  bar.textContent = "";
  TAGS.forEach((tg) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "catchip" + (curTag === tg ? " on" : "");
    b.textContent = tg;
    b.addEventListener("click", () => {
      curTag = tg;
      buildTagBar();
      applyTagFilter();
    });
    bar.appendChild(b);
  });
  const right = document.createElement("span");
  right.className = "tagbar-right";
  right.innerHTML = `<span class="vcount" id="visCount"></span>
    <span class="densetoggle"><button type="button" id="denC">舒适卡片</button><button type="button" id="denK">紧凑索引</button></span>`;
  bar.appendChild(right);
  const dc = right.querySelector("#denC");
  const dk = right.querySelector("#denK");
  const paint = () => {
    dc.classList.toggle("on", density === "comfort");
    dk.classList.toggle("on", density === "compact");
    document.body.classList.toggle("compact", density === "compact");
  };
  dc.addEventListener("click", () => {
    density = "comfort";
    try { localStorage.setItem(LS_DENSITY, "comfort"); } catch {}
    paint();
  });
  dk.addEventListener("click", () => {
    density = "compact";
    try { localStorage.setItem(LS_DENSITY, "compact"); } catch {}
    paint();
  });
  paint();
})();

/* ==========================================================================
   6. Masthead Date & Right-Side Daily Brief Drawer (AI HOT)
   ========================================================================== */
function bjToday() {
  const u = new Date(Date.now() + 480 * 60000);
  return `${u.getUTCFullYear()}-${String(u.getUTCMonth() + 1).padStart(2, "0")}-${String(u.getUTCDate()).padStart(2, "0")}`;
}
const TODAY_KEY = bjToday();

function relTime(t) {
  const d = new Date(t);
  if (isNaN(d)) return "";
  const u = new Date(d.getTime() + 480 * 60000);
  const day = `${u.getUTCFullYear()}-${String(u.getUTCMonth() + 1).padStart(2, "0")}-${String(u.getUTCDate()).padStart(2, "0")}`;
  const diff = Math.round((new Date(`${TODAY_KEY}T12:00:00Z`) - new Date(`${day}T12:00:00Z`)) / 86400000);
  const hm = `${String(u.getUTCHours()).padStart(2, "0")}:${String(u.getUTCMinutes()).padStart(2, "0")}`;
  if (diff === 0) return `今天 ${hm}`;
  if (diff === 1) return `昨天 ${hm}`;
  return `${day.slice(5).replace("-", ".")} ${hm}`;
}

(function initHeaderMeta() {
  const now = new Date();
  const WD_CN = ["星期日", "星期一", "星期二", "星期三", "星期四", "星期五", "星期六"];
  const y = now.getFullYear();
  const m = now.getMonth() + 1;
  const d = now.getDate();

  // 1. Solar date pill: 2026年12月26日 星期六
  const pillSolar = $("#pillSolar");
  if (pillSolar) pillSolar.textContent = `${y}年${m}月${d}日 ${WD_CN[now.getDay()]}`;

  // 2. Lunar date pill (1900-2100 table): 农历十一月十八
  const LUNAR = [
    0x04bd8,0x04ae0,0x0a570,0x054d5,0x0d260,0x0d950,0x16554,0x056a0,0x09ad0,0x055d2,
    0x04ae0,0x0a5b6,0x0a4d0,0x0d250,0x1d255,0x0b540,0x0d6a0,0x0ada2,0x095b0,0x14977,
    0x04970,0x0a4b0,0x0b4b5,0x06a50,0x06d40,0x1ab54,0x02b60,0x09570,0x052f2,0x04970,
    0x06566,0x0d4a0,0x0ea50,0x06e95,0x05ad0,0x02b60,0x186e3,0x092e0,0x1c8d7,0x0c950,
    0x0d4a0,0x1d8a6,0x0b550,0x056a0,0x1a5b4,0x025d0,0x092d0,0x0d2b2,0x0a950,0x0b557,
    0x06ca0,0x0b550,0x15355,0x04da0,0x0a5d0,0x14573,0x052d0,0x0a9a8,0x0e950,0x06aa0,
    0x0aea6,0x0ab50,0x04b60,0x0aae4,0x0a570,0x05260,0x0f263,0x0d950,0x05b57,0x056a0,
    0x096d0,0x04dd5,0x04ad0,0x0a4d0,0x0d4d4,0x0d250,0x0d558,0x0b540,0x0b6a0,0x195a6,
    0x095b0,0x049b0,0x0a974,0x0a4b0,0x0b27a,0x06a50,0x06d40,0x0af46,0x0ab60,0x09570,
    0x04af5,0x04970,0x064b0,0x074a3,0x0ea50,0x06b58,0x05ac0,0x0ab60,0x096d5,0x092e0,
    0x0c960,0x0d954,0x0d4a0,0x0da50,0x07552,0x056a0,0x0abb7,0x025d0,0x092d0,0x0cab5,
    0x0a950,0x0b4a0,0x0baa4,0x0ad50,0x055d9,0x04ba0,0x0a5b0,0x15176,0x052b0,0x0a930,
    0x07954,0x06aa0,0x0ad50,0x05b52,0x04b60,0x0a6e6,0x0a4e0,0x0d260,0x0ea65,0x0d530,
    0x05aa0,0x076a3,0x096d0,0x04afb,0x04ad0,0x0a4d0,0x1d0b6,0x0d250,0x0d520,0x0dd45,
    0x0b5a0,0x056d0,0x055b2,0x049b0,0x0a577,0x0a4b0,0x0aa50,0x1b255,0x06d20,0x0ada0,
    0x14b63,0x09370,0x049f8,0x04970,0x064b0,0x168a6,0x0ea50,0x06b20,0x1a6c4,0x0aae0,
    0x0a2e0,0x0d2e3,0x0c960,0x0d557,0x0d4a0,0x0da50,0x05d55,0x056a0,0x0a6d0,0x055d4,
    0x052d0,0x0a9b8,0x0a950,0x0b4a0,0x0b6a6,0x0ad50,0x055a0,0x0aba4,0x0a5b0,0x052b0,
    0x0b273,0x06930,0x07337,0x06aa0,0x0ad50,0x14b55,0x04b60,0x0a570,0x054e4,0x0d160,
    0x0e968,0x0d520,0x0daa0,0x16aa6,0x056d0,0x04ae0,0x0a9d4,0x0a2d0,0x0d150,0x0f252,
    0x0d520
  ];
  const CN_M = ["正","二","三","四","五","六","七","八","九","十","十一","十二"];
  const CN_D = ["初一","初二","初三","初四","初五","初六","初七","初八","初九","初十",
    "十一","十二","十三","十四","十五","十六","十七","十八","十九","二十",
    "廿一","廿二","廿三","廿四","廿五","廿六","廿七","廿八","廿九","三十"];
  const leapMonth = (yr) => LUNAR[yr - 1900] & 0xf;
  const leapDays = (yr) => (leapMonth(yr) ? ((LUNAR[yr - 1900] & 0x10000) ? 30 : 29) : 0);
  const monthDays = (yr, mo) => ((LUNAR[yr - 1900] & (0x10000 >> mo)) ? 30 : 29);
  const yearDays = (yr) => {
    let s = 348;
    for (let i = 0x8000; i > 0x8; i >>= 1) s += (LUNAR[yr - 1900] & i) ? 1 : 0;
    return s + leapDays(yr);
  };
  function solarToLunar(yr, mo, da) {
    let offset = Math.floor((Date.UTC(yr, mo - 1, da) - Date.UTC(1900, 0, 31)) / 86400000);
    let i = 1900;
    let temp = 0;
    for (; i < 2101 && offset > 0; i++) { temp = yearDays(i); offset -= temp; }
    if (offset < 0) { offset += temp; i--; }
    const ly = i;
    const leap = leapMonth(ly);
    let isLeap = false;
    let j = 1;
    for (; j < 13 && offset > 0; j++) {
      if (leap > 0 && j === leap + 1 && !isLeap) { --j; isLeap = true; temp = leapDays(ly); }
      else temp = monthDays(ly, j);
      if (isLeap && j === leap + 1) isLeap = false;
      offset -= temp;
    }
    if (offset === 0 && leap > 0 && j === leap + 1) {
      if (isLeap) isLeap = false;
      else { isLeap = true; --j; }
    }
    if (offset < 0) { offset += temp; --j; }
    return `农历${isLeap ? "闰" : ""}${CN_M[j - 1]}月${CN_D[offset]}`;
  }

  const pillLunar = $("#pillLunar");
  if (pillLunar && y >= 1900 && y <= 2100) pillLunar.textContent = solarToLunar(y, m, d);

  // 3. Solar term pill: 冬至 · 距小寒 10 天
  const D2R = Math.PI / 180;
  function jdFromDate(yr, mo, da) {
    if (mo <= 2) { mo += 12; yr -= 1; }
    const A = Math.floor(yr / 100);
    const B = 2 - A + Math.floor(A / 4);
    return Math.floor(365.25 * (yr + 4716)) + Math.floor(30.6001 * (mo + 1)) + da + B - 1524.5;
  }
  function dateFromJD(jd) {
    const z = Math.floor(jd + 0.5);
    const f = jd + 0.5 - z;
    let a = z;
    if (z >= 2299161) {
      const al = Math.floor((z - 1867216.25) / 36524.25);
      a = z + 1 + al - Math.floor(al / 4);
    }
    const b = a + 1524;
    const c = Math.floor((b - 122.1) / 365.25);
    const dd = Math.floor(365.25 * c);
    const e = Math.floor((b - dd) / 30.6001);
    const day = Math.floor(b - dd - Math.floor(30.6001 * e) + f);
    const month = e < 14 ? e - 1 : e - 13;
    const year = month > 2 ? c - 4716 : c - 4715;
    return Date.UTC(year, month - 1, day);
  }
  function sunLong(jd) {
    const T = (jd - 2451545) / 36525;
    const L0 = 280.46646 + 36000.76983 * T + 0.0003032 * T * T;
    const M = 357.52911 + 35999.05029 * T - 0.0001537 * T * T;
    const C = (1.914602 - 0.004817 * T - 0.000014 * T * T) * Math.sin(M * D2R)
      + (0.019993 - 0.000101 * T) * Math.sin(2 * M * D2R) + 0.000289 * Math.sin(3 * M * D2R);
    const w = 125.04 - 1934.136 * T;
    const app = L0 + C - 0.00569 - 0.00478 * Math.sin(w * D2R);
    return ((app % 360) + 360) % 360;
  }
  const DEGS = [285,300,315,330,345,0,15,30,45,60,75,90,105,120,135,150,165,180,195,210,225,240,255,270];
  const TNAMES = ["小寒","大寒","立春","雨水","惊蛰","春分","清明","谷雨","立夏","小满","芒种","夏至","小暑","大暑","立秋","处暑","白露","秋分","寒露","霜降","立冬","小雪","大雪","冬至"];
  function yearTerms(yr) {
    const list = [];
    for (let idx = 0; idx < 24; idx++) {
      const deg = DEGS[idx];
      const approxMonth = Math.floor(idx / 2) + 1;
      const approxDay = idx % 2 === 0 ? 6 : 21;
      let jd = jdFromDate(yr, approxMonth, approxDay);
      for (let k = 0; k < 7; k++) {
        const diff = ((deg - sunLong(jd) + 540) % 360) - 180;
        jd += diff / 0.985647;
      }
      list.push({ name: TNAMES[idx], utc: dateFromJD(jd + 8 / 24) });
    }
    return list;
  }
  const todayUTC = Date.UTC(y, m - 1, d);
  const allTerms = [...yearTerms(y - 1), ...yearTerms(y), ...yearTerms(y + 1)].sort((a, b) => a.utc - b.utc);
  let curTerm = allTerms[0];
  let nextTerm = allTerms[1];
  for (let i = 0; i < allTerms.length - 1; i++) {
    if (allTerms[i].utc <= todayUTC && todayUTC < allTerms[i + 1].utc) {
      curTerm = allTerms[i];
      nextTerm = allTerms[i + 1];
      break;
    }
  }
  const pillTerm = $("#pillTerm");
  if (pillTerm && curTerm && nextTerm) {
    if (curTerm.utc === todayUTC) {
      pillTerm.textContent = `今日${curTerm.name}`;
    } else {
      const daysLeft = Math.round((nextTerm.utc - todayUTC) / 86400000);
      pillTerm.textContent = `${curTerm.name} · 距${nextTerm.name} ${daysLeft} 天`;
    }
  }

  const bpDate = $("#bpDate");
  if (bpDate) bpDate.textContent = `${m}/${d} ${WD_CN[now.getDay()]}`;
  const lc = $("#ledeCount");
  if (lc) lc.textContent = String(TOTAL_ITEMS);
})();

function saveBriefCache() {
  try {
    localStorage.setItem(LS_BRIEF, JSON.stringify({ date: TODAY_KEY, domestic: BRIEF.domestic, ai: BRIEF.ai }));
  } catch {}
}
(function loadBriefCache() {
  try {
    const c = JSON.parse(localStorage.getItem(LS_BRIEF) || "null");
    if (c && c.date === TODAY_KEY && Array.isArray(c.ai) && c.ai.length) {
      BRIEF.ai = c.ai;
    }
  } catch {}
})();

async function fetchAI() {
  const r = await fetch("https://aihot.virxact.com/api/v1/items?mode=selected&window=24h&limit=20", {
    cache: "no-cache",
    headers: { Accept: "application/json" }
  });
  if (!r.ok) throw new Error(`ai http ${r.status}`);
  const j = await r.json();
  const items = (j.items || []).slice(0, 20).map((x) => ({
    t: x.title,
    s: (x.source && x.source.name) || "AI HOT",
    m: relTime(x.publishedAt || x.discoveredAt || Date.now()),
    u: (x.links && (x.links.aihot || x.links.original)) || "https://aihot.news/",
    d: String(x.summary || "").replace(/\s+/g, " ").slice(0, 110),
    a: (x.links && x.links.original) || ""
  }));
  if (!items.length) throw new Error("ai empty");
  return items;
}

(function initBriefDrawer() {
  const drawer = $("#briefDrawer");
  const scrim = $("#bdScrim");
  if (!drawer || !scrim) return;
  const scroll = $("#bdScroll");
  const cntEl = $("#bdCount");
  const dateEl = $("#bdDate");
  const refreshBtn = $("#bdRefresh");
  let opened = false;
  let lastFocus = null;

  const esc = (s) =>
    String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  function render() {
    const list = (BRIEF.ai || []).filter((x) => x && x.t);
    if (cntEl) cntEl.textContent = `${list.length} 条`;
    if (dateEl) dateEl.textContent = `${String(TODAY_KEY).replace(/-/g, ".")} 更新`;
    if (!scroll) return;
    if (!list.length) {
      scroll.innerHTML = `<div class="bd-empty">暂无 AI 新闻，点击右上角刷新重试。</div>`;
      return;
    }
    scroll.innerHTML = list
      .map((x, i) => {
        const addr = esc(x.a || x.u || "https://aihot.news/");
        return `<a class="bd-item" href="${esc(x.u || addr)}" target="_blank" rel="noopener noreferrer">
          <span class="bd-n">${String(i + 1).padStart(2, "0")}</span>
          <span class="bd-t">${esc(x.t)}</span>
          <span class="bd-src">${esc(x.s || "AI HOT")} · ${esc(x.m || "")}</span>
          ${x.d ? `<span class="bd-d">${esc(x.d)}</span>` : ""}
        </a>`;
      })
      .join("");
    scroll.scrollTop = 0;
  }

  function open() {
    if (opened) return;
    opened = true;
    lastFocus = document.activeElement;
    render();
    scrim.classList.add("open");
    drawer.classList.add("open");
    drawer.setAttribute("aria-hidden", "false");
    document.body.classList.add("bd-open");
    $("#bdClose")?.focus();
    fetchAI()
      .then((items) => {
        if (items && items.length) {
          BRIEF.ai = items;
          saveBriefCache();
          render();
        }
      })
      .catch(() => {});
  }

  function close() {
    if (!opened) return;
    opened = false;
    scrim.classList.remove("open");
    drawer.classList.remove("open");
    drawer.setAttribute("aria-hidden", "true");
    document.body.classList.remove("bd-open");
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  window.openBriefDrawer = open;
  window.closeBriefDrawer = close;

  $("#briefPill")?.addEventListener("click", open);
  $("#bdClose")?.addEventListener("click", close);
  scrim.addEventListener("click", close);

  refreshBtn?.addEventListener("click", async () => {
    if (refreshBtn.classList.contains("doing")) return;
    refreshBtn.classList.add("doing");
    try {
      const items = await fetchAI();
      if (items && items.length) {
        BRIEF.ai = items;
        saveBriefCache();
        render();
        toast("已更新当日 AI 新闻");
      } else {
        toast("暂无更新");
      }
    } catch {
      toast("刷新失败，已显示缓存内容");
    }
    refreshBtn.classList.remove("doing");
  });
})();

/* ==========================================================================
   7. Sidebar Navigation Construction & Active Sync
   ========================================================================== */
const navlist = $("#navlist");
const searchInput = $("#search");
const clearBtn = $("#clearBtn");
const searchBtn = $("#searchBtn");
const searchGoBtn = $("#searchGoBtn");
const wrapEl = document.querySelector(".searchwrap");
const kbdEl = $("#searchKbd");
if (kbdEl) kbdEl.textContent = "Ctrl K";

function linkKey(l) {
  return l.classList.contains("navall")
    ? "all"
    : l.classList.contains("navview")
      ? l.dataset.view || ""
      : (l.getAttribute("href") || "").replace(/^#/, "");
}
function navHas(key) {
  return key !== null && [...document.querySelectorAll(".navlink")].some((l) => linkKey(l) === key);
}
function navSync(key) {
  const links = [...document.querySelectorAll(".navlink")];
  if (key === null) {
    links.forEach((l) => l.classList.remove("on"));
    return;
  }
  if (!links.some((l) => linkKey(l) === key)) return;
  links.forEach((l) => l.classList.toggle("on", linkKey(l) === key));
}
function setNav(key) {
  navSel = key === null || navHas(key) ? key : navSel;
  navSync(navSel);
}
function syncSearchNav() {
  if (query) {
    if (navSel !== null) {
      navBeforeSearch = navSel;
      navSel = null;
    }
  } else if (navSel === null) {
    navSel = navBeforeSearch || (navHas(activeCat) ? activeCat : "all");
    if (!navHas(navSel)) navSel = "all";
    navBeforeSearch = null;
  }
  navSync(navSel);
}
function exitSearch() {
  if (!query && !searchInput.value) return false;
  query = "";
  searchInput.value = "";
  wrapEl?.classList.remove("has-value");
  clearBtn?.classList.remove("show");
  return true;
}

/* 全部资源 */
(function addAllNav() {
  const ALLICO =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3.4" y="4" width="7" height="7" rx="1.4"/><rect x="13.6" y="4" width="7" height="7" rx="1.4"/><rect x="3.4" y="13" width="7" height="7" rx="1.4"/><rect x="13.6" y="13" width="7" height="7" rx="1.4"/></svg>';
  const a = document.createElement("a");
  a.className = "navlink navall";
  a.href = "#";
  a.title = "全部资源";
  a.innerHTML = `<span class="nico">${ALLICO}</span><span class="dot"></span><span class="ntxt">全部资源</span><span class="cnt">${TOTAL_ITEMS}</span>`;
  a.addEventListener("click", (e) => {
    e.preventDefault();
    exitSearch();
    if (viewMode) setView(null);
    else apply();
    showAllCats();
    setNav("all");
    window.scrollTo({ top: 0, behavior: "smooth" });
  });
  navlist.appendChild(a);
})();

/* 5 大分类（设计灵感 / 素材资源 / 工具箱 / AI 实验室 / 字体字库） */
DATA.forEach((sec) => {
  const n = sec.groups.reduce((a, g) => a + g.items.length, 0);
  const a = document.createElement("a");
  a.className = "navlink";
  a.href = `#${sec.id}`;
  a.style.setProperty("--c", sec.color);
  a.title = sec.title;
  a.innerHTML = `<span class="nico">${SEC_ICON[sec.id] || ""}</span><span class="dot"></span><span class="ntxt">${sec.title}</span><span class="cnt">${n}</span>`;
  a.addEventListener("click", (e) => {
    e.preventDefault();
    exitSearch();
    if (viewMode) setView(null);
    else apply();
    setCat(sec.id);
    const t = $("#cats");
    if (t) window.scrollTo({ top: t.getBoundingClientRect().top + window.scrollY - 78, behavior: "smooth" });
  });
  navlist.appendChild(a);
});

/* 我的收藏 / 最近使用 */
const VIEW_ICONS = {
  fav: "<svg viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='1.9' stroke-linecap='round' stroke-linejoin='round'><path d='M12 3l2.6 5.6 6.1.8-4.5 4.3 1.1 6-5.3-3-5.3 3 1.1-6L3.3 9.4l6.1-.8z'/></svg>",
  recent: "<svg viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='1.9' stroke-linecap='round' stroke-linejoin='round'><circle cx='12' cy='12' r='8.6'/><path d='M12 7.4V12l3.2 2'/></svg>"
};
[
  ["fav", "我的收藏"],
  ["recent", "最近使用"]
].forEach(([vid, label]) => {
  if (vid === "fav") {
    const sep = document.createElement("div");
    sep.className = "navsep";
    navlist.appendChild(sep);
  }
  const a = document.createElement("a");
  a.className = "navlink navview";
  a.dataset.view = vid;
  a.title = label;
  a.innerHTML = `<span class="nico">${VIEW_ICONS[vid]}</span><span class="dot"></span><span class="ntxt">${label}</span><span class="cnt">0</span>`;
  a.addEventListener("click", (e) => {
    e.preventDefault();
    exitSearch();
    setView(viewMode === vid ? null : vid);
  });
  navlist.appendChild(a);
});

/* AI 名词解释（侧栏底部「收录自定义站点」正上方） */
(function addGlossaryNav() {
  const a = document.createElement("a");
  a.className = "navlink navglos";
  a.href = "#glossary";
  a.title = "AI 名词解释";
  a.innerHTML = `<span class="nico">${GLOSS_ICO}</span><span class="dot"></span><span class="ntxt">AI 名词解释</span><span class="cnt" id="glosNavCnt">${FLAT_GLOSSARY.length}</span>`;
  a.addEventListener("click", (e) => {
    e.preventDefault();
    exitSearch();
    if (viewMode) setView(null);
    else apply();
    setNav("glossary");
    const g = $("#glossary");
    if (g) window.scrollTo({ top: g.getBoundingClientRect().top + window.scrollY - 78, behavior: "smooth" });
  });
  const foot = document.querySelector(".side-foot");
  const addsite = $("#addSiteBtn");
  if (foot && addsite) foot.insertBefore(a, addsite);
})();

/* ==========================================================================
   8. Search Engine (Tools + 145 Sites + 24 AI Glossary Terms + Clickable Search Button)
   ========================================================================== */
const TOP_TOOLS_META = [
  {
    id: "upscale",
    name: "高清放大",
    tag: "2× / 3× / 4× HD UPSCALE",
    desc: "渐进式重采样与 YCbCr 边缘自适应锐化，支持分屏滑块与 2.5× 放大镜对比，附 Bigjpg / Topaz 直达。",
    keywords: "高清放大 放大 无损放大 超分 锐化 清晰 画质增强 upscale hd 2x 4x"
  },
  {
    id: "moire",
    name: "清除摩尔纹",
    tag: "CHROMA & LUMA DESPECKLE",
    desc: "针对手机翻拍屏幕彩虹纹与印刷品扫描网点纹，消除干涉彩纹并保护文字与轮廓锐度。",
    keywords: "清除摩尔纹 去摩尔纹 摩尔纹 屏摄 彩虹纹 网点 扫描 滤波 moire"
  },
  {
    id: "convert",
    name: "格式转换",
    tag: "BATCH FORMAT & ICO / ZIP",
    desc: "单张或多张批量本地转换 WebP、PNG、JPG、多尺寸 .ICO 图标与 BMP 位图，支持 ZIP 一键打包。",
    keywords: "格式转换 图片转换 转换 批量 webp png jpg jpeg ico bmp zip 压缩 图标"
  }
];

function renderPinStrip() {
  const strip = $("#pinStrip");
  if (!strip) return;
  strip.innerHTML = "";
  const mk = (name, url, desc) => {
    const a = document.createElement("a");
    a.className = "pinchip";
    a.href = url;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    a.title = desc ? `${name} · ${desc}` : name;
    a.textContent = name;
    strip.appendChild(a);
  };
  DATA.forEach((sec) =>
    sec.groups.forEach((g) =>
      g.items.forEach(([name, url, desc]) => {
        if (pins.has(url)) mk(name, url, desc);
      })
    )
  );
  if (!strip.children.length) {
    const DEF = ["Behance", "Dribbble", "Pinterest", "小红书", "花瓣", "ChatGPT"];
    DEF.forEach((n) => {
      const hit = ALL.find((it) => it.name === n);
      if (hit) mk(hit.name, hit.url, hit.desc);
    });
  }
}

let flatKey = null;
function renderFlat() {
  if (flatKey === query) return countSearchMatches();
  flatKey = query;

  const terms = query.split(/\s+/).filter(Boolean);

  // 1) Match top 3 tools
  const toolsGrid = $("#flatToolsGrid");
  toolsGrid.textContent = "";
  const hitTools = TOP_TOOLS_META.filter((t) => {
    const hay = `${t.name} ${t.tag} ${t.desc} ${t.keywords}`.toLowerCase();
    return terms.every((k) => hay.includes(k));
  });
  hitTools.forEach((t) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "pdesk-card";
    btn.dataset.tool = t.id;
    btn.innerHTML = `
      <div>
        <div class="pdc-top">
          <span class="pdc-titles">
            <span class="pdc-name">${t.name}</span>
            <span class="pdc-tag">${t.tag}</span>
          </span>
        </div>
        <p class="pdc-desc">${t.desc}</p>
      </div>
      <div class="pdc-foot"><span>立即打开内置工作台 →</span><span class="pdc-hint">置顶工具</span></div>
    `;
    btn.addEventListener("click", () => {
      resetSearch();
      openStudioTool(t.id, true);
    });
    toolsGrid.appendChild(btn);
  });
  $("#flatToolsBox").hidden = hitTools.length === 0;
  $("#flatToolsCnt").textContent = `${hitTools.length} 项`;

  // 2) Match curated & custom websites
  const sitesGrid = $("#flatGrid");
  sitesGrid.textContent = "";
  const siteFrag = document.createDocumentFragment();
  let siteHits = 0;
  ALL.forEach((it) => {
    const dom = host(it.url);
    const tg = deriveTags(it.url, it.desc, it.cat).join(" ");
    const hay = `${it.name} ${it.desc} ${dom} ${it.extra} ${tg} ${SYN[dom] || ""}`.toLowerCase();
    if (!terms.every((k) => hay.includes(k))) return;
    siteHits++;
    siteFrag.appendChild(buildCard(it.name, it.url, it.desc, it.extra, it.tint, String(siteHits).padStart(2, "0"), it.cat, it.tag));
  });
  sitesGrid.appendChild(siteFrag);
  $("#flatSitesBox").hidden = siteHits === 0;
  $("#flatSitesCnt").textContent = `${siteHits} 个`;

  // 3) Match AI Glossary terms
  const glosGrid = $("#flatGlosGrid");
  glosGrid.textContent = "";
  const glosFrag = document.createDocumentFragment();
  let glosHits = 0;
  FLAT_GLOSSARY.forEach((g) => {
    const hay = `${g.term} ${g.en} ${g.core} ${g.more} ${g.tag} ${g.group} ai名词`.toLowerCase();
    if (!terms.every((k) => hay.includes(k))) return;
    glosHits++;
    glosFrag.appendChild(buildTermCard({ ...g, id: "" }));
  });
  glosGrid.appendChild(glosFrag);
  $("#flatGlosBox").hidden = glosHits === 0;
  $("#flatGlosCnt").textContent = `${glosHits} 条`;

  return hitTools.length + siteHits + glosHits;
}

function countSearchMatches() {
  const t = $("#flatToolsBox").hidden ? 0 : $("#flatToolsGrid").children.length;
  const s = $("#flatSitesBox").hidden ? 0 : $("#flatGrid").children.length;
  const g = $("#flatGlosBox").hidden ? 0 : $("#flatGlosGrid").children.length;
  return t + s + g;
}

function syncClearBtn() {
  const on = searchInput.value.length > 0;
  clearBtn.classList.toggle("show", on);
  wrapEl?.classList.toggle("has-value", on);
}

function apply() {
  document.querySelectorAll(".grid .card").forEach((c) => c.classList.toggle("pinned", pins.has(c.dataset.url)));

  let shown = 0;
  const searching = !!query;
  const topSec = $("#topToolsSec");
  const catsEl = $("#cats");

  if (searching) {
    document.querySelectorAll(".sec").forEach((sec) => {
      sec.style.display = "none";
    });
    if (catsEl) catsEl.style.display = "none";
    if (topSec) topSec.style.display = "none";
    shown = renderFlat();
  } else {
    document.querySelectorAll(".sec").forEach((sec) => {
      sec.style.display = "";
    });
    if (topSec) topSec.style.display = "";
    if (viewMode) {
      if (catsEl) catsEl.style.display = "none";
      if (topSec) topSec.style.display = "none";
      const gl = $("#glossary");
      if (gl) gl.style.display = "none";
      renderView(viewMode);
      shown = 1;
    } else {
      if (catsEl) catsEl.style.display = "";
      $("#viewFav").hidden = true;
      $("#viewRecent").hidden = true;
      shown = TOTAL_ITEMS;
      applyTagFilter();
    }
    if (flatKey !== null) {
      $("#flatGrid").textContent = "";
      $("#flatToolsGrid").textContent = "";
      $("#flatGlosGrid").textContent = "";
      flatKey = null;
    }
  }

  $("#searchFlat").hidden = !searching;
  $("#empty").classList.toggle("show", shown === 0);
  $("#resultHint").textContent = query ? `找到 ${shown} 个结果` : "";
  syncClearBtn();

  if (pinStripDirty) {
    renderPinStrip();
    pinStripDirty = false;
  }
  const pinStrip = $("#pinStrip");
  const qaRow = $("#qaRow");
  if (pinStrip) pinStrip.hidden = pinStrip.children.length === 0;
  if (qaRow) qaRow.hidden = !pinStrip || pinStrip.children.length === 0;

  syncSearchNav();
  queueMicrotask(prepareCards);
}

function resetSearch() {
  searchInput.value = "";
  query = "";
  closePal();
  syncClearBtn();
  apply();
  searchInput.focus({ preventScroll: true });
}

/* Execute explicit search click ("点击搜索是能搜索到内容的") */
function executeExplicitSearch() {
  const val = searchInput.value.trim().toLowerCase();
  if (!val) {
    searchInput.focus();
    openPal();
    toast("请输入关键词（可搜工具、设计站点、域名或 AI 名词）");
    return;
  }
  query = val;
  flatKey = null; // Force fresh render
  closePal();     // Close floating palette so search results below are completely unobstructed
  apply();
  const count = countSearchMatches();
  const target = count > 0 ? $("#searchFlat") : $("#empty");
  if (target) {
    const y = target.getBoundingClientRect().top + window.scrollY - 88;
    if (window.scrollY > y || y - window.scrollY > 220) {
      window.scrollTo({ top: Math.max(0, y), behavior: "smooth" });
    }
  }
}

searchInput.addEventListener("input", () => {
  query = searchInput.value.trim().toLowerCase();
  syncClearBtn();
  apply();
  if (palOpen) renderPal();
});
clearBtn.addEventListener("click", resetSearch);
searchBtn?.addEventListener("click", executeExplicitSearch);
searchGoBtn?.addEventListener("click", executeExplicitSearch);

/* ==========================================================================
   9. Ctrl K Command Palette
   ========================================================================== */
const palette = $("#palette");
const PAL_ICO = {
  tool: "<svg viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-linecap='round' stroke-linejoin='round'><polyline points='15 3 21 3 21 9'/><polyline points='9 21 3 21 3 15'/><line x1='21' y1='3' x2='14' y2='10'/><line x1='3' y1='21' x2='10' y2='14'/></svg>",
  brief: "<svg viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-linecap='round' stroke-linejoin='round'><rect x='3.5' y='5' width='17' height='14' rx='2'/><path d='M7 9.5h6M7 13h10M7 16h10'/></svg>",
  fav: VIEW_ICONS.fav,
  recent: VIEW_ICONS.recent,
  all: "<svg viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-linecap='round' stroke-linejoin='round'><rect x='3.4' y='4' width='7' height='7' rx='1.4'/><rect x='13.6' y='4' width='7' height='7' rx='1.4'/><rect x='3.4' y='13' width='7' height='7' rx='1.4'/><rect x='13.6' y='13' width='7' height='7' rx='1.4'/></svg>"
};
let palOpen = false;
let palSel = 0;
let palItems = [];

function paintSel() {
  const els = palette.querySelectorAll(".pal-item");
  els.forEach((el) => el.classList.remove("sel"));
  if (els[palSel]) els[palSel].classList.add("sel");
}
function runPal(i) {
  const item = palItems[i];
  if (!item) return;
  if (item.type === "site") {
    window.open(item.url, "_blank", "noopener");
    recordRecent(item.url);
    closePal();
    searchInput.blur();
  } else {
    item.run();
  }
}
function renderPal() {
  const acts = [
    {
      ico: PAL_ICO.tool,
      label: "高清放大 · 清除摩尔纹 · 格式转换",
      dom: "Quick Studio",
      run() {
        exitSearch();
        apply();
        closePal();
        searchInput.blur();
        openStudioTool("upscale", true);
      }
    },
    {
      ico: PAL_ICO.brief,
      label: "打开今日简报",
      dom: "Daily Brief",
      run() {
        closePal();
        searchInput.blur();
        window.openBriefDrawer?.();
      }
    },
    {
      ico: PAL_ICO.fav,
      label: "我的收藏",
      dom: "Favorites",
      run() {
        exitSearch();
        setView(viewMode === "fav" ? null : "fav");
        closePal();
        searchInput.blur();
      }
    },
    {
      ico: PAL_ICO.recent,
      label: "最近使用",
      dom: "Recent",
      run() {
        exitSearch();
        setView(viewMode === "recent" ? null : "recent");
        closePal();
        searchInput.blur();
      }
    }
  ];

  const matchedTools = [];
  const sites = [];
  const glosHits = [];
  if (query) {
    const terms = query.split(/\s+/).filter(Boolean);
    TOP_TOOLS_META.forEach((t) => {
      const hay = `${t.name} ${t.tag} ${t.desc} ${t.keywords}`.toLowerCase();
      if (terms.every((x) => hay.includes(x))) matchedTools.push(t);
    });
    for (const it of ALL) {
      const dom = host(it.url);
      const hay = `${it.name} ${it.desc} ${dom} ${it.extra} ${SYN[dom] || ""}`.toLowerCase();
      if (terms.every((x) => hay.includes(x))) {
        sites.push(it);
        if (sites.length >= 6) break;
      }
    }
    for (const g of FLAT_GLOSSARY) {
      const hay = `${g.term} ${g.en} ${g.core} ${g.more} ${g.tag}`.toLowerCase();
      if (terms.every((x) => hay.includes(x))) {
        glosHits.push(g);
        if (glosHits.length >= 4) break;
      }
    }
  }

  palItems = [];
  const f = document.createDocumentFragment();
  const mk = (parent, className, txt) => {
    const d = document.createElement("div");
    d.className = className;
    d.textContent = txt;
    parent.appendChild(d);
    return d;
  };

  if (!query) {
    mk(f, "pal-g", "快捷动作 · Quick Actions");
    acts.forEach((a) => {
      const idx = palItems.length;
      palItems.push({ type: "act", run: a.run });
      const d = document.createElement("div");
      d.className = "pal-item";
      d.innerHTML = `<span class="pico">${a.ico}</span><span>${a.label}</span><span class="pdom">${a.dom}</span>`;
      d.addEventListener("pointerdown", (e) => e.preventDefault());
      d.addEventListener("click", () => runPal(idx));
      f.appendChild(d);
    });
  } else {
    if (matchedTools.length) {
      mk(f, "pal-g", "常用图像工具 · Studio");
      matchedTools.forEach((t) => {
        const idx = palItems.length;
        palItems.push({
          type: "act",
          run() {
            resetSearch();
            openStudioTool(t.id, true);
          }
        });
        const d = document.createElement("div");
        d.className = "pal-item";
        d.innerHTML = `<span class="pico">${PAL_ICO.tool}</span><span>${t.name}</span><span class="pdom">打开内置工具</span>`;
        d.addEventListener("pointerdown", (e) => e.preventDefault());
        d.addEventListener("click", () => runPal(idx));
        f.appendChild(d);
      });
    }
    if (sites.length) {
      mk(f, "pal-g", "匹配站点 · Websites");
      sites.forEach((it) => {
        const idx = palItems.length;
        palItems.push({ type: "site", url: it.url });
        const d = document.createElement("div");
        d.className = "pal-item";
        d.innerHTML = `<span class="pico">${SEC_ICON[it.cat] || PAL_ICO.all}</span><span>${it.name}</span><span class="pdom">${host(it.url)}</span>`;
        d.addEventListener("pointerdown", (e) => e.preventDefault());
        d.addEventListener("click", () => runPal(idx));
        f.appendChild(d);
      });
    }
    if (glosHits.length) {
      mk(f, "pal-g", "AI 名词解释 · Glossary");
      glosHits.forEach((g) => {
        const idx = palItems.length;
        palItems.push({
          type: "act",
          run() {
            closePal();
            searchInput.blur();
          }
        });
        const d = document.createElement("div");
        d.className = "pal-item";
        d.innerHTML = `<span class="pico">${GLOSS_ICO}</span><span>${g.term} · ${g.en}</span><span class="pdom">${g.tag}</span>`;
        d.addEventListener("pointerdown", (e) => e.preventDefault());
        d.addEventListener("click", () => runPal(idx));
        f.appendChild(d);
      });
    }
    if (!palItems.length) {
      mk(f, "pal-empty", "没有匹配的内容 — 换个关键词试试");
    }
  }

  palette.textContent = "";
  const hint = document.createElement("div");
  hint.className = "pal-hint";
  hint.innerHTML = "<span>即时匹配联想（下方已同步平铺完整结果）</span><span>↑↓ 选择 · Enter 打开 · Esc 关闭</span>";
  palette.appendChild(hint);
  palette.appendChild(f);
  palSel = 0;
  paintSel();
}

function openPal() {
  if (palOpen) return;
  palOpen = true;
  renderPal();
  palette.classList.add("open");
}
function closePal() {
  if (!palOpen) return;
  palOpen = false;
  palette.classList.remove("open");
}

searchInput.addEventListener("focus", openPal);
document.addEventListener("pointerdown", (e) => {
  if (palOpen && !e.target.closest(".searchwrap")) closePal();
});

/* ==========================================================================
   10. Favorites, Recent History, Custom Site Modal, Theme, Scroll Spy
   ========================================================================== */
const BY_URL = new Map(ALL.map((it) => [it.url, it]));
let recent = {};
try { recent = JSON.parse(localStorage.getItem(LS_RECENT) || "{}"); } catch {}

function updatePinCount() {
  try { localStorage.setItem(LS_PIN, JSON.stringify([...pins])); } catch {}
  const fc = document.querySelector('.navview[data-view="fav"] .cnt');
  if (fc) fc.textContent = String(pins.size);
}

function setView(mode) {
  viewMode = mode || null;
  setNav(viewMode || (navHas(activeCat) ? activeCat : "all"));
  apply();
  if (viewMode) window.scrollTo({ top: 0, behavior: "smooth" });
}

function renderView(mode) {
  const isFav = mode === "fav";
  const items = isFav
    ? ALL.filter((it) => pins.has(it.url))
    : Object.keys(recent)
        .sort((a, b) => recent[b] - recent[a])
        .map((u) => BY_URL.get(u))
        .filter(Boolean);
  const grid = isFav ? $("#favGrid") : $("#recGrid");
  grid.textContent = "";
  const f = document.createDocumentFragment();
  items.forEach((it, i) =>
    f.appendChild(buildCard(it.name, it.url, it.desc, it.extra, it.tint, String(i + 1).padStart(2, "0"), it.cat, it.tag))
  );
  grid.appendChild(f);
  (isFav ? $("#favCount") : $("#recCount")).textContent = `${items.length} 个`;
  (isFav ? $("#favEmpty") : $("#recEmpty")).classList.toggle("show", items.length === 0);
  $("#viewFav").hidden = !isFav;
  $("#viewRecent").hidden = isFav;
}

function recordRecent(url) {
  if (!BY_URL.has(url)) return;
  recent[url] = Date.now();
  Object.keys(recent)
    .sort((a, b) => recent[b] - recent[a])
    .slice(40)
    .forEach((k) => delete recent[k]);
  try { localStorage.setItem(LS_RECENT, JSON.stringify(recent)); } catch {}
  const rc = document.querySelector('.navview[data-view="recent"] .cnt');
  if (rc) rc.textContent = String(Object.keys(recent).length);
  if (viewMode === "recent") renderView("recent");
}

(function initRecentBadge() {
  const rc = document.querySelector('.navview[data-view="recent"] .cnt');
  if (rc) rc.textContent = String(Object.keys(recent).length);
})();

document.addEventListener(
  "click",
  (e) => {
    if (e.target.closest(".act")) return;
    const a = e.target.closest(".card-link, .pinchip");
    if (!a) return;
    const card = a.closest(".card");
    const url = card ? card.dataset.url : a.getAttribute("href");
    if (url) recordRecent(url);
  },
  true
);

function cardAction(e) {
  const pinBtn = e.target.closest(".pin");
  const copyBtn = e.target.closest(".copy");
  if (!pinBtn && !copyBtn) return;
  e.preventDefault();
  e.stopPropagation();
  const card = e.target.closest(".card");
  if (!card) return;
  const url = card.dataset.url;

  if (pinBtn) {
    if (pins.has(url)) {
      pins.delete(url);
      toast("已取消收藏");
    } else {
      pins.add(url);
      toast("已加入收藏");
    }
    updatePinCount();
    pinStripDirty = true;
    apply();
  }
  if (copyBtn) {
    const done = () => toast("链接已复制");
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(url).then(done).catch(() => fallbackCopy(url, done));
    } else {
      fallbackCopy(url, done);
    }
  }
}
content.addEventListener("click", cardAction);
$("#searchFlat")?.addEventListener("click", cardAction);
$("#viewFav")?.addEventListener("click", cardAction);
$("#viewRecent")?.addEventListener("click", cardAction);

/* 收录自定义站点 Modal */
(function initCustomSiteModal() {
  const btn = $("#addSiteBtn");
  if (!btn) return;
  const CAT_OPTS = [
    ["design", "设计灵感"],
    ["asset", "素材资源"],
    ["tool", "工具箱"],
    ["ai", "AI 实验室"],
    ["font", "字体字库"]
  ];
  const modal = document.createElement("div");
  modal.className = "addmodal";
  modal.hidden = true;
  modal.innerHTML = `
    <div class="addbox">
      <h3>收录自定义站点</h3>
      <p>保存到本地工作台，与内置站点同样支持搜索、图标与收藏</p>
      <label for="cusName">站点名称</label><input id="cusName" type="text" placeholder="例如：Lapa Ninja">
      <label for="cusUrl">网址 URL</label><input id="cusUrl" type="url" placeholder="https://">
      <label for="cusCat">所属分类</label><select id="cusCat">${CAT_OPTS.map(([v, n]) => `<option value="${v}">${n}</option>`).join("")}</select>
      <label for="cusDesc">一句话用途描述</label><input id="cusDesc" type="text" placeholder="精选高转化率着陆页设计灵感库">
      <div class="addfoot">
        <button type="button" id="cusCancel">取消</button>
        <button type="button" class="primary" id="cusSave">保存到工作台</button>
      </div>
    </div>`;
  document.body.appendChild(modal);
  btn.addEventListener("click", () => {
    modal.hidden = false;
    $("#cusName").focus();
  });
  modal.addEventListener("click", (e) => {
    if (e.target === modal) modal.hidden = true;
  });
  modal.querySelector("#cusCancel").addEventListener("click", () => {
    modal.hidden = true;
  });
  modal.querySelector("#cusSave").addEventListener("click", () => {
    const name = $("#cusName").value.trim();
    let url = $("#cusUrl").value.trim();
    const cat = $("#cusCat").value;
    const desc = $("#cusDesc").value.trim();
    if (url && !/^https?:\/\//i.test(url)) url = `https://${url}`;
    if (!name || !/^https?:\/\//i.test(url)) {
      toast("请填写站点名称与有效网址");
      return;
    }
    let list = [];
    try { list = JSON.parse(localStorage.getItem(LS_CUSTOM) || "[]"); } catch {}
    list.push({ name, url, desc, cat });
    try { localStorage.setItem(LS_CUSTOM, JSON.stringify(list)); } catch {}
    location.reload();
  });
})();

/* Keyboard shortcuts */
document.addEventListener("keydown", (e) => {
  const tag = (document.activeElement?.tagName || "").toLowerCase();
  const inField = tag === "input" || tag === "textarea" || tag === "select";

  if ((e.key === "/" || (e.key.toLowerCase() === "k" && (e.metaKey || e.ctrlKey))) && document.activeElement !== searchInput) {
    if (e.key === "/" && inField) return;
    e.preventDefault();
    searchInput.focus();
    searchInput.select();
    return;
  }
  if (palOpen && (e.key === "ArrowDown" || e.key === "ArrowUp") && document.activeElement === searchInput) {
    e.preventDefault();
    const n = palItems.length;
    if (n) {
      palSel = (palSel + (e.key === "ArrowDown" ? 1 : n - 1)) % n;
      paintSel();
    }
    return;
  }
  if (e.key === "Enter" && document.activeElement === searchInput) {
    e.preventDefault();
    if (palOpen && palItems.length && query && palSel > 0) {
      runPal(palSel);
    } else {
      executeExplicitSearch();
    }
    return;
  }
  if (e.key === "Escape") {
    const bd = $("#briefDrawer");
    if (bd && bd.getAttribute("aria-hidden") === "false") {
      e.preventDefault();
      window.closeBriefDrawer?.();
      return;
    }
    if (document.activeElement === searchInput && searchInput.value.length) {
      e.preventDefault();
      resetSearch();
    } else if (document.activeElement === searchInput) {
      closePal();
      searchInput.blur();
    } else if (query) {
      e.preventDefault();
      resetSearch();
    } else if (palOpen) {
      closePal();
    }
  }
});

/* Scroll to top & Scroll UI */
const toTop = $("#toTop");
toTop?.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));

const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const cardObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((en, i) => {
      if (!en.isIntersecting) return;
      const card = en.target;
      card.classList.remove("will-reveal");
      card.style.animationDelay = `${Math.min(i * 45, 200)}ms`;
      card.classList.add("card-reveal");
      card.addEventListener(
        "animationend",
        () => {
          card.classList.remove("card-reveal");
          card.style.animationDelay = "";
        },
        { once: true }
      );
      cardObserver.unobserve(card);
    });
  },
  { rootMargin: "0px 0px -5% 0px", threshold: 0.04 }
);

function prepareCards() {
  document.querySelectorAll(".card, .term").forEach((card) => {
    if (card.classList.contains("card-reveal")) return;
    if (reducedMotion.matches) {
      card.classList.remove("will-reveal");
      return;
    }
    card.classList.add("will-reveal");
    cardObserver.observe(card);
  });
}

const toolbar = $("#toolbar");
const sidebar = document.querySelector(".sidebar");
let scrollQueued = false;
function syncScrollUI() {
  toTop?.classList.toggle("show", window.scrollY > 420);
  if (toolbar && sidebar) {
    const rect = toolbar.getBoundingClientRect();
    toolbar.style.setProperty("--toolbar-h", `${rect.height}px`);
    toolbar.style.setProperty("--glass-left", `${window.innerWidth <= 860 ? 0 : sidebar.getBoundingClientRect().right}px`);
    toolbar.classList.toggle("stuck", rect.top <= 1);
  }
  scrollQueued = false;
}
window.addEventListener(
  "scroll",
  () => {
    if (scrollQueued) return;
    scrollQueued = true;
    requestAnimationFrame(syncScrollUI);
  },
  { passive: true }
);
window.addEventListener("resize", syncScrollUI, { passive: true });
if ("ResizeObserver" in window && toolbar) new ResizeObserver(syncScrollUI).observe(toolbar);

/* ==========================================================================
   11. Top Pinned 3-Tool Local Image Studio (高清放大 · 清除摩尔纹 · 格式转换)
   ========================================================================== */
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

const studio = {
  open: true,
  tool: "upscale",
  sourceCanvas: null,
  resultCanvas: null,
  sourceName: "sample.png",
  splitRatio: 0.5,
  splitEnabled: true,
  loupeEnabled: false,
  scale: 2,
  upscalePreset: "photo",
  moirePreset: "screen",
  batchFormat: "webp",
  batchItems: []
};

function formatBytes(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function baseName(fn) {
  return (fn || "image").replace(/\.[^.]+$/, "") || "image";
}

function downloadBlob(blobOrBytes, filename, mime = "application/octet-stream") {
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
  return new Promise((resolve) => canvas.toBlob((b) => resolve(b), mime, quality));
}

async function fileToCanvas(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.decoding = "async";
    await new Promise((res, rej) => {
      img.onload = res;
      img.onerror = () => rej(new Error("无法解析该图片文件"));
      img.src = url;
    });
    const c = document.createElement("canvas");
    c.width = img.naturalWidth || img.width || 512;
    c.height = img.naturalHeight || img.height || 512;
    c.getContext("2d", { willReadFrequently: true }).drawImage(img, 0, 0);
    return c;
  } finally {
    URL.revokeObjectURL(url);
  }
}

function openStudioTool(toolId, scrollIntoView = false) {
  studio.open = true;
  studio.tool = toolId;
  $("#pdeskStudio").hidden = false;

  document.querySelectorAll("[data-pds-tab]").forEach((t) => {
    const isOn = t.dataset.pdsTab === toolId;
    t.classList.toggle("on", isOn);
    t.setAttribute("aria-selected", String(isOn));
  });

  $("#controls-upscale").hidden = toolId !== "upscale";
  $("#controls-moire").hidden = toolId !== "moire";
  $("#controls-convert").hidden = toolId !== "convert";

  const isBatch = toolId === "convert";
  $("#batchStageView").hidden = !isBatch;
  if (isBatch) {
    $("#emptyDropzone").hidden = true;
    $("#compareWorkspace").hidden = true;
  } else {
    $("#dropzoneTitle").textContent =
      toolId === "upscale" ? "拖入需要高清放大的图片，或点击选择文件" : "拖入需要清除摩尔纹的屏摄 / 扫描图片";
    if (studio.sourceCanvas) {
      $("#emptyDropzone").hidden = true;
      $("#compareWorkspace").hidden = false;
      scheduleSingleProcess();
    } else {
      $("#emptyDropzone").hidden = false;
      $("#compareWorkspace").hidden = true;
    }
  }

  if (scrollIntoView) {
    $("#topToolsSec")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }
}

function closeStudio() {
  studio.open = false;
  $("#pdeskStudio").hidden = true;
  document.querySelectorAll("#topToolsSec > .pdesk-cards .pdesk-card").forEach((c) => c.classList.remove("on"));
}

function updateSplitUI(ratio) {
  studio.splitRatio = Math.max(0.02, Math.min(0.98, ratio));
  const pct = (studio.splitRatio * 100).toFixed(2);
  $("#beforeClip").style.clipPath = studio.splitEnabled
    ? `inset(0 ${(100 - studio.splitRatio * 100).toFixed(2)}% 0 0)`
    : "inset(0 100% 0 0)";
  $("#splitHandle").style.left = `${pct}%`;
  $("#splitHandle").hidden = !studio.splitEnabled;
  $("#tagBefore").hidden = !studio.splitEnabled;
}

let procTimer = null;
let procSeq = 0;
function scheduleSingleProcess() {
  if (!studio.sourceCanvas || studio.tool === "convert") return;
  clearTimeout(procTimer);
  $("#processingPill").hidden = false;
  const seq = ++procSeq;

  procTimer = setTimeout(() => {
    requestAnimationFrame(() => {
      if (seq !== procSeq || !studio.sourceCanvas) return;
      let out;
      if (studio.tool === "upscale") {
        out = processUpscaleCanvas(studio.sourceCanvas, studio.scale, {
          preset: studio.upscalePreset,
          sharpness: Number($("#upscaleSharpness").value),
          denoise: Number($("#upscaleDenoise").value),
          clarity: Number($("#upscaleClarity").value)
        });
        $("#tagAfter").textContent = `${studio.scale}× 高清锐化`;
        $("#downloadUpscaleBtn").disabled = false;
      } else {
        out = processMoireCanvas(studio.sourceCanvas, {
          chroma: Number($("#moireChroma").value),
          luma: Number($("#moireLuma").value),
          radius: Number($("#moireRadius").value),
          edge: Number($("#moireEdge").value)
        });
        $("#tagAfter").textContent = "已去摩尔纹";
        $("#downloadMoireBtn").disabled = false;
      }

      studio.resultCanvas = out;
      const afterEl = $("#afterCanvas");
      const beforeEl = $("#beforeCanvas");
      afterEl.width = out.width;
      afterEl.height = out.height;
      afterEl.getContext("2d").drawImage(out, 0, 0);

      beforeEl.width = out.width;
      beforeEl.height = out.height;
      const bCtx = beforeEl.getContext("2d");
      bCtx.imageSmoothingEnabled = studio.tool !== "upscale";
      bCtx.drawImage(studio.sourceCanvas, 0, 0, out.width, out.height);

      $("#metaFilename").textContent = studio.sourceName;
      $("#metaDimensions").textContent =
        studio.tool === "upscale"
          ? `${studio.sourceCanvas.width}×${studio.sourceCanvas.height} → ${out.width}×${out.height}`
          : `${out.width}×${out.height} px`;

      $("#emptyDropzone").hidden = true;
      $("#compareWorkspace").hidden = false;
      $("#processingPill").hidden = true;
      updateSplitUI(studio.splitRatio);
    });
  }, 40);
}

async function loadSingleImageFile(file) {
  try {
    studio.sourceCanvas = await fileToCanvas(file);
    studio.sourceName = file.name || "pasted-image.png";
    scheduleSingleProcess();
  } catch (err) {
    toast(err.message || "图片读取失败");
  }
}

async function exportSingleResult() {
  if (!studio.resultCanvas) return;
  const sel = studio.tool === "upscale" ? $("#upscaleOutFormat") : $("#moireOutFormat");
  const mime = sel.value;
  const ext = mime === "image/webp" ? "webp" : mime === "image/jpeg" ? "jpg" : "png";
  const suffix = studio.tool === "upscale" ? `${studio.scale}x-hd` : "clean";

  let outC = studio.resultCanvas;
  if (mime === "image/jpeg") {
    outC = document.createElement("canvas");
    outC.width = studio.resultCanvas.width;
    outC.height = studio.resultCanvas.height;
    const ctx = outC.getContext("2d");
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, outC.width, outC.height);
    ctx.drawImage(studio.resultCanvas, 0, 0);
  }
  const blob = await canvasToBlob(outC, mime, 0.94);
  if (!blob) return;
  const fn = `${baseName(studio.sourceName)}-${suffix}.${ext}`;
  downloadBlob(blob, fn, mime);
  toast(`已下载 ${fn}`);
}

/* Batch Format Converter */
function syncFormatUI() {
  const fmt = studio.batchFormat;
  $("#qualityGroup").hidden = fmt === "png" || fmt === "ico" || fmt === "bmp";
  $("#icoSizeGroup").hidden = fmt !== "ico";
  $("#resizeCapGroup").hidden = fmt === "ico";
  $("#bgFillGroup").hidden = fmt !== "jpeg" && fmt !== "bmp";
}

async function convertOneItem(item) {
  const fmt = studio.batchFormat;
  const quality = Number($("#convertQuality").value) / 100;
  const maxDim = Number($("#convertMaxDim").value);
  const bg = $("#convertBgColor").value || "#ffffff";
  const src = item.sourceCanvas;
  let w = src.width;
  let h = src.height;

  if (fmt !== "ico" && maxDim > 0 && Math.max(w, h) > maxDim) {
    const r = maxDim / Math.max(w, h);
    w = Math.max(1, Math.round(w * r));
    h = Math.max(1, Math.round(h * r));
  }

  if (fmt === "ico") {
    const spec = $("#convertIcoSize").value;
    const sizes = spec === "multi" ? [16, 32, 48] : [Number(spec)];
    const entries = [];
    for (const sz of sizes) {
      const c = document.createElement("canvas");
      c.width = sz;
      c.height = sz;
      const ctx = c.getContext("2d");
      ctx.imageSmoothingQuality = "high";
      const sc = Math.min(sz / src.width, sz / src.height);
      const dw = Math.round(src.width * sc);
      const dh = Math.round(src.height * sc);
      ctx.drawImage(src, Math.round((sz - dw) / 2), Math.round((sz - dh) / 2), dw, dh);
      const b = await canvasToBlob(c, "image/png");
      entries.push({ size: sz, pngBytes: new Uint8Array(await b.arrayBuffer()) });
    }
    const ico = encodeICO(entries);
    item.outBlob = new Blob([ico], { type: "image/x-icon" });
    item.outBytes = ico.byteLength;
    item.outExt = "ico";
    item.outName = `${baseName(item.name)}.ico`;
    return;
  }

  const work = document.createElement("canvas");
  work.width = w;
  work.height = h;
  const ctx = work.getContext("2d", { willReadFrequently: fmt === "bmp" });
  ctx.imageSmoothingQuality = "high";
  if (fmt === "jpeg" || fmt === "bmp") {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
  }
  ctx.drawImage(src, 0, 0, w, h);

  if (fmt === "bmp") {
    const bmp = encodeBMP(ctx.getImageData(0, 0, w, h).data, w, h);
    item.outBlob = new Blob([bmp], { type: "image/bmp" });
    item.outBytes = bmp.byteLength;
    item.outExt = "bmp";
  } else {
    const mime = fmt === "webp" ? "image/webp" : fmt === "jpeg" ? "image/jpeg" : "image/png";
    const blob = await canvasToBlob(work, mime, quality);
    item.outBlob = blob;
    item.outBytes = blob ? blob.size : 0;
    item.outExt = fmt === "jpeg" ? "jpg" : fmt;
  }
  item.outName = `${baseName(item.name)}.${item.outExt}`;
}

function renderBatchList() {
  const list = $("#batchList");
  const has = studio.batchItems.length > 0;
  $("#batchEmptyGuide").hidden = has;
  $("#batchQueueHeader").hidden = !has;
  $("#downloadBatchZipBtn").disabled = !has;
  list.textContent = "";
  if (!has) {
    $("#downloadBatchBtnText").textContent = "打包下载全部 (ZIP)";
    return;
  }

  let origSum = 0;
  let outSum = 0;
  studio.batchItems.forEach((it) => {
    origSum += it.origBytes;
    outSum += it.outBytes;
    const li = document.createElement("li");
    li.className = "pds-qitem";
    li.innerHTML = `
      <img src="${it.thumbUrl}" alt="">
      <div class="pds-qmeta">
        <div class="pds-qname"></div>
        <div class="pds-qstat">${formatBytes(it.origBytes)} → ${formatBytes(it.outBytes)}</div>
      </div>
      <button type="button" class="pds-chip js-dl">下载</button>
    `;
    li.querySelector(".pds-qname").textContent = it.outName;
    li.querySelector(".js-dl").addEventListener("click", () => downloadBlob(it.outBlob, it.outName));
    list.appendChild(li);
  });

  $("#batchSummaryText").textContent = `共 ${studio.batchItems.length} 张 · ${formatBytes(origSum)} → ${formatBytes(outSum)}`;
  $("#downloadBatchBtnText").textContent =
    studio.batchItems.length === 1
      ? `下载 .${studio.batchItems[0].outExt.toUpperCase()}`
      : `打包下载全部 ${studio.batchItems.length} 张 (ZIP)`;
}

async function addBatchFiles(files) {
  const valid = [...files].filter((f) => f.type.startsWith("image/") || /\.(png|jpe?g|webp|svg|bmp|gif|avif)$/i.test(f.name));
  if (!valid.length) {
    toast("未识别到支持的图片格式");
    return;
  }
  for (const f of valid) {
    try {
      const sc = await fileToCanvas(f);
      const tc = document.createElement("canvas");
      tc.width = 76;
      tc.height = 76;
      tc.getContext("2d").drawImage(sc, 0, 0, 76, 76);
      const tb = await canvasToBlob(tc, "image/webp", 0.8);
      const item = {
        id: `${Date.now()}_${Math.random()}`,
        name: f.name || "image.png",
        sourceCanvas: sc,
        origBytes: f.size || 0,
        thumbUrl: URL.createObjectURL(tb || f),
        outBlob: null,
        outBytes: 0,
        outExt: studio.batchFormat,
        outName: ""
      };
      await convertOneItem(item);
      studio.batchItems.push(item);
    } catch {}
  }
  renderBatchList();
}

let reconvTimer = null;
function scheduleBatchReconvert() {
  clearTimeout(reconvTimer);
  reconvTimer = setTimeout(async () => {
    for (const it of studio.batchItems) await convertOneItem(it);
    renderBatchList();
  }, 50);
}

(function wireTopStudioEvents() {
  document.querySelectorAll("[data-pds-tab]").forEach((t) => {
    t.addEventListener("click", () => openStudioTool(t.dataset.pdsTab, false));
  });

  // Single stage inputs
  $("#pickSingleBtn").addEventListener("click", (e) => {
    e.stopPropagation();
    $("#fileInputSingle").click();
  });
  $("#emptyDropzone").addEventListener("click", () => $("#fileInputSingle").click());
  $("#replaceImageBtn").addEventListener("click", () => $("#fileInputSingle").click());
  $("#fileInputSingle").addEventListener("change", (e) => {
    if (e.target.files?.[0]) loadSingleImageFile(e.target.files[0]);
    e.target.value = "";
  });

  $("#loadSampleBtn").addEventListener("click", (e) => {
    e.stopPropagation();
    const kind = studio.tool === "moire" ? "moire" : "upscale";
    studio.sourceCanvas = createDemoSpecimenCanvas(kind);
    studio.sourceName = kind === "moire" ? "screen-moire-demo.png" : "lowres-poster-demo.png";
    scheduleSingleProcess();
    toast(kind === "moire" ? "已载入屏摄摩尔纹样张，拖动蓝线对比" : "已载入高清放大样张，可开启 2.5× 放大镜查看");
  });

  const pdsStage = $("#pdsStage");
  pdsStage.addEventListener("dragover", (e) => {
    e.preventDefault();
    $("#emptyDropzone").classList.add("is-dragover");
    $("#batchDropzone").classList.add("is-dragover");
  });
  pdsStage.addEventListener("dragleave", () => {
    $("#emptyDropzone").classList.remove("is-dragover");
    $("#batchDropzone").classList.remove("is-dragover");
  });
  pdsStage.addEventListener("drop", (e) => {
    e.preventDefault();
    $("#emptyDropzone").classList.remove("is-dragover");
    $("#batchDropzone").classList.remove("is-dragover");
    const files = e.dataTransfer?.files;
    if (!files?.length) return;
    if (studio.tool === "convert") addBatchFiles(files);
    else loadSingleImageFile(files[0]);
  });

  // Global image clipboard paste
  window.addEventListener("paste", (e) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    const imgs = [];
    for (const it of items) {
      if (it.type.startsWith("image/")) {
        const f = it.getAsFile();
        if (f) imgs.push(f);
      }
    }
    if (!imgs.length) return;
    if (!studio.open) openStudioTool("upscale", true);
    if (studio.tool === "convert") addBatchFiles(imgs);
    else loadSingleImageFile(imgs[0]);
    toast("已从剪贴板载入图片");
  });

  // Split curtain & 2.5x loupe
  const stack = $("#canvasStack");
  const handle = $("#splitHandle");
  const loupe = $("#loupeCanvas");
  let dragging = false;
  const moveSplit = (clientX) => {
    const rect = stack.getBoundingClientRect();
    if (rect.width) updateSplitUI((clientX - rect.left) / rect.width);
  };
  handle.addEventListener("pointerdown", (e) => {
    dragging = true;
    handle.setPointerCapture(e.pointerId);
    moveSplit(e.clientX);
  });
  handle.addEventListener("pointermove", (e) => {
    if (dragging) moveSplit(e.clientX);
  });
  handle.addEventListener("pointerup", () => {
    dragging = false;
  });

  $("#toggleSplitBtn").addEventListener("click", () => {
    studio.splitEnabled = !studio.splitEnabled;
    $("#toggleSplitBtn").classList.toggle("on", studio.splitEnabled);
    updateSplitUI(studio.splitRatio);
  });
  $("#toggleLoupeBtn").addEventListener("click", () => {
    studio.loupeEnabled = !studio.loupeEnabled;
    $("#toggleLoupeBtn").classList.toggle("on", studio.loupeEnabled);
    if (!studio.loupeEnabled) loupe.hidden = true;
  });

  stack.addEventListener("pointermove", (e) => {
    if (!studio.loupeEnabled || !studio.resultCanvas) {
      loupe.hidden = true;
      return;
    }
    const rect = stack.getBoundingClientRect();
    const rx = (e.clientX - rect.left) / rect.width;
    const ry = (e.clientY - rect.top) / rect.height;
    if (rx < 0 || rx > 1 || ry < 0 || ry > 1) {
      loupe.hidden = true;
      return;
    }
    loupe.hidden = false;
    const sz = 168;
    loupe.style.left = `${e.clientX - rect.left - sz / 2}px`;
    loupe.style.top = `${e.clientY - rect.top - sz / 2}px`;
    const lCtx = loupe.getContext("2d");
    lCtx.clearRect(0, 0, sz, sz);
    const cw = studio.resultCanvas.width;
    const ch = studio.resultCanvas.height;
    const sw = ((sz / rect.width) * cw) / 2.5;
    const sh = ((sz / rect.height) * ch) / 2.5;
    lCtx.imageSmoothingEnabled = false;
    const targetC = studio.splitEnabled && rx < studio.splitRatio ? $("#beforeCanvas") : $("#afterCanvas");
    lCtx.drawImage(targetC, rx * cw - sw / 2, ry * ch - sh / 2, sw, sh, 0, 0, sz, sz);
  });
  stack.addEventListener("pointerleave", () => {
    loupe.hidden = true;
  });

  // Upscale & Moire parameter bindings
  document.querySelectorAll("[data-scale]").forEach((b) => {
    b.addEventListener("click", () => {
      studio.scale = Number(b.dataset.scale);
      document.querySelectorAll("[data-scale]").forEach((x) => x.classList.toggle("on", x === b));
      scheduleSingleProcess();
    });
  });

  document.querySelectorAll("[data-upscale-preset]").forEach((b) => {
    b.addEventListener("click", () => {
      studio.upscalePreset = b.dataset.upscalePreset;
      document.querySelectorAll("[data-upscale-preset]").forEach((x) => x.classList.toggle("on", x === b));
      const p = UPSCALE_PRESETS[studio.upscalePreset];
      $("#upscaleSharpness").value = p.sharpness;
      $("#upscaleDenoise").value = p.denoise;
      $("#upscaleClarity").value = p.clarity;
      $("#valUpscaleSharpness").textContent = `${p.sharpness}%`;
      $("#valUpscaleDenoise").textContent = `${p.denoise}%`;
      $("#valUpscaleClarity").textContent = `${p.clarity}%`;
      scheduleSingleProcess();
    });
  });

  [
    ["upscaleSharpness", "valUpscaleSharpness", "%"],
    ["upscaleDenoise", "valUpscaleDenoise", "%"],
    ["upscaleClarity", "valUpscaleClarity", "%"],
    ["moireChroma", "valMoireChroma", "%"],
    ["moireLuma", "valMoireLuma", "%"],
    ["moireRadius", "valMoireRadius", " px"],
    ["moireEdge", "valMoireEdge", "%"]
  ].forEach(([inId, outId, u]) => {
    $(`#${inId}`).addEventListener("input", (e) => {
      $(`#${outId}`).textContent = `${e.target.value}${u}`;
      scheduleSingleProcess();
    });
  });

  document.querySelectorAll("[data-moire-preset]").forEach((b) => {
    b.addEventListener("click", () => {
      studio.moirePreset = b.dataset.moirePreset;
      document.querySelectorAll("[data-moire-preset]").forEach((x) => x.classList.toggle("on", x === b));
      const p = MOIRE_PRESETS[studio.moirePreset];
      $("#moireChroma").value = p.chroma;
      $("#moireLuma").value = p.luma;
      $("#moireRadius").value = p.radius;
      $("#moireEdge").value = p.edge;
      $("#valMoireChroma").textContent = `${p.chroma}%`;
      $("#valMoireLuma").textContent = `${p.luma}%`;
      $("#valMoireRadius").textContent = `${p.radius} px`;
      $("#valMoireEdge").textContent = `${p.edge}%`;
      scheduleSingleProcess();
    });
  });

  $("#downloadUpscaleBtn").addEventListener("click", exportSingleResult);
  $("#downloadMoireBtn").addEventListener("click", exportSingleResult);

  // Batch controls
  $("#pickBatchBtn").addEventListener("click", (e) => {
    e.stopPropagation();
    $("#fileInputBatch").click();
  });
  $("#batchDropzone").addEventListener("click", () => $("#fileInputBatch").click());
  $("#fileInputBatch").addEventListener("change", (e) => {
    if (e.target.files?.length) addBatchFiles(e.target.files);
    e.target.value = "";
  });
  $("#loadBatchSampleBtn").addEventListener("click", async (e) => {
    e.stopPropagation();
    const b1 = await canvasToBlob(createDemoSpecimenCanvas("upscale"), "image/png");
    const b2 = await canvasToBlob(createDemoSpecimenCanvas("moire"), "image/png");
    await addBatchFiles([
      new File([b1], "poster-sample.png", { type: "image/png" }),
      new File([b2], "screen-photo-sample.png", { type: "image/png" })
    ]);
    toast("已载入 2 张示例图片");
  });
  $("#clearBatchBtn").addEventListener("click", () => {
    studio.batchItems.forEach((x) => URL.revokeObjectURL(x.thumbUrl));
    studio.batchItems = [];
    renderBatchList();
  });
  document.querySelectorAll("[data-format]").forEach((b) => {
    b.addEventListener("click", () => {
      studio.batchFormat = b.dataset.format;
      document.querySelectorAll("[data-format]").forEach((x) => x.classList.toggle("on", x === b));
      syncFormatUI();
      scheduleBatchReconvert();
    });
  });
  $("#convertQuality").addEventListener("input", (e) => {
    $("#valConvertQuality").textContent = `${e.target.value}%`;
    scheduleBatchReconvert();
  });
  $("#convertMaxDim").addEventListener("change", scheduleBatchReconvert);
  $("#convertIcoSize").addEventListener("change", scheduleBatchReconvert);
  $("#convertBgColor").addEventListener("input", scheduleBatchReconvert);
  $("#downloadBatchZipBtn").addEventListener("click", async () => {
    if (!studio.batchItems.length) return;
    if (studio.batchItems.length === 1) {
      downloadBlob(studio.batchItems[0].outBlob, studio.batchItems[0].outName);
      return;
    }
    const entries = [];
    for (const it of studio.batchItems) {
      entries.push({ name: it.outName, data: new Uint8Array(await it.outBlob.arrayBuffer()) });
    }
    const zip = encodeStoredZip(entries);
    downloadBlob(zip, `pixeldesk-${studio.batchFormat}-batch.zip`, "application/zip");
    toast(`已打包下载 ${entries.length} 个文件`);
  });
})();

/* ==========================================================================
   12. Initial Render Bootstrap
   ========================================================================== */
showAllCats();
openStudioTool("upscale", false);
syncFormatUI();
updatePinCount();
apply();
prepareCards();
syncScrollUI();
navReady = true;
setNav("all");
