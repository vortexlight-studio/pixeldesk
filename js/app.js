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
  encodeImagesToPDF,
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
function toast(msg, durationMs = 3200) {
  const t = $("#toast");
  if (!t) return;
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove("show"), durationMs);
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
  el.innerHTML = `
    <div>
      <div class="term-h">
        <span class="term-name"></span>
        <span class="term-tag"></span>
      </div>
      <div class="term-en"></div>
      <p class="term-def"></p>
    </div>
    ${item.more ? `<p class="term-more"></p>` : ""}
  `;
  el.querySelector(".term-name").textContent = item.term;
  el.querySelector(".term-tag").textContent = item.tag;
  el.querySelector(".term-en").textContent = item.en;
  el.querySelector(".term-def").textContent = item.core;
  if (item.more) el.querySelector(".term-more").textContent = item.more;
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
  const bpDate = $("#bpDate");
  if (bpDate) {
    const mm = String(now.getMonth() + 1).padStart(2, "0");
    const dd = String(now.getDate()).padStart(2, "0");
    bpDate.textContent = `${now.getFullYear()}.${mm}.${dd} ${WD_CN[now.getDay()]}`;
  }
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
  const statusEl = $("#bdStatus");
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
          if (statusEl) statusEl.hidden = true;
          render();
        }
      })
      .catch(() => {
        if (statusEl) statusEl.hidden = false;
      });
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
        if (statusEl) statusEl.hidden = true;
        render();
        toast("已更新当日 AI 新闻");
      } else {
        toast("暂无更新");
      }
    } catch {
      if (statusEl) statusEl.hidden = false;
      toast("刷新失败，已显示离线缓存内容");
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
if (kbdEl) kbdEl.textContent = "/";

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

/* 点击左侧 Logo 直达三大图像工作台（无需单独分类） */
$("#brandStudioLink")?.addEventListener("click", (e) => {
  e.preventDefault();
  exitSearch();
  if (viewMode) setView(null);
  else apply();
  openStudioTool(studio.tool || "upscale", false);
  setNav("all");
  window.scrollTo({ top: 0, behavior: "smooth" });
});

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
  a.href = vid === "fav" ? "#viewFav" : "#viewRecent";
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
  if (foot) foot.appendChild(a);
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
    const DEF = ["Figma", "Behance", "Dribbble", "花瓣", "小红书", "ChatGPT"];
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
  if (shown === 0 && query) {
    const qEnc = encodeURIComponent(query);
    const gl = $("#emptyGoogleLink");
    const bl = $("#emptyBingLink");
    if (gl) gl.href = `https://www.google.com/search?q=${qEnc}`;
    if (bl) bl.href = `https://www.bing.com/search?q=${qEnc}`;
  }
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
  syncClearBtn();
  apply();
  searchInput.focus({ preventScroll: true });
}

/* Execute explicit search click without any blocking dropdown overlay */
function executeExplicitSearch() {
  const val = searchInput.value.trim().toLowerCase();
  if (!val) {
    searchInput.focus();
    toast("请输入关键词（可搜工具、设计站点、域名或 AI 名词）");
    return;
  }
  query = val;
  flatKey = null;
  apply();
  const count = countSearchMatches();
  const target = count > 0 ? $("#searchFlat") : $("#empty");
  if (target) {
    const y = target.getBoundingClientRect().top + window.scrollY - 108;
    if (window.scrollY > y || y - window.scrollY > 220) {
      window.scrollTo({ top: Math.max(0, y), behavior: "smooth" });
    }
  }
}

searchInput.addEventListener("input", () => {
  query = searchInput.value.trim().toLowerCase();
  syncClearBtn();
  apply();
});
clearBtn.addEventListener("click", resetSearch);
$("#emptyResetBtn")?.addEventListener("click", resetSearch);
searchBtn?.addEventListener("click", executeExplicitSearch);
searchGoBtn?.addEventListener("click", executeExplicitSearch);
const goHome = (e) => {
  e.preventDefault();
  exitSearch();
  if (viewMode) setView(null);
  else apply();
  showAllCats();
  setNav("all");
  window.scrollTo({ top: 0, behavior: "smooth" });
};
$("#topBrandLink")?.addEventListener("click", goHome);
$("#mobBrandLink")?.addEventListener("click", goHome);

/* ==========================================================================
   10. Favorites, Recent History, Custom Site Modal, Scroll Spy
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

/* Keyboard shortcuts */
document.addEventListener("keydown", (e) => {
  const tag = (document.activeElement?.tagName || "").toLowerCase();
  const inField = tag === "input" || tag === "textarea" || tag === "select";

  if (e.key === "/" && !e.metaKey && !e.ctrlKey && !e.altKey && !inField && document.activeElement !== searchInput) {
    e.preventDefault();
    searchInput.focus();
    searchInput.select();
    return;
  }
  if (e.key === "Enter" && document.activeElement === searchInput) {
    e.preventDefault();
    executeExplicitSearch();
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
      searchInput.blur();
    } else if (query) {
      e.preventDefault();
      resetSearch();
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
function alignSidebarGlossary() {
  const foot = document.querySelector(".side-foot");
  const glosLink = foot?.querySelector(".navglos");
  const nav = $("#navlist");
  const bar = $("#catChips");
  if (!foot || !glosLink || !nav || !bar || !sidebar) return;
  if (window.innerWidth <= 860) {
    foot.style.marginTop = "";
    return;
  }
  const barRect = bar.getBoundingClientRect();
  if (!barRect.height) return;
  const barDocCenter = barRect.top + window.scrollY + barRect.height / 2;
  const sideRect = sidebar.getBoundingClientRect();
  const navBottom = nav.getBoundingClientRect().bottom - sideRect.top;
  const footPadTop = parseFloat(getComputedStyle(foot).paddingTop) || 12;
  const glosHalf = glosLink.offsetHeight / 2 || 20;
  const desired = Math.round(barDocCenter - navBottom - footPadTop - glosHalf);
  const maxFit = Math.max(24, Math.floor(sidebar.clientHeight - navBottom - foot.offsetHeight - 12));
  foot.style.marginTop = `${Math.max(24, Math.min(desired, maxFit))}px`;
}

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
window.addEventListener(
  "resize",
  () => {
    syncScrollUI();
    alignSidebarGlossary();
  },
  { passive: true }
);
if ("ResizeObserver" in window && toolbar) {
  new ResizeObserver(() => {
    syncScrollUI();
    alignSidebarGlossary();
  }).observe(toolbar);
}

/* ==========================================================================
   11. Top Pinned 3-Tool Local Image Studio (高清放大 · 清除摩尔纹 · 格式转换)
   ========================================================================== */
const UPSCALE_PRESETS = {
  photo: { sharpness: 58, denoise: 25, clarity: 18 },
  ui: { sharpness: 72, denoise: 15, clarity: 24 },
  text: { sharpness: 86, denoise: 12, clarity: 32 }
};
const MOIRE_PRESETS = {
  screen: { fft: 76, chroma: 82, luma: 46, radius: 5, edge: 74 },
  print: { fft: 88, chroma: 48, luma: 68, radius: 4, edge: 66 },
  fabric: { fft: 42, chroma: 64, luma: 38, radius: 3, edge: 82 }
};

const studio = {
  open: true,
  tool: "upscale",
  upscaleEngine: "fast",
  moireEngine: "fast",
  sourceCanvas: null,
  resultCanvas: null,
  sourceName: "sample.png",
  splitRatio: 0.5,
  splitEnabled: true,
  loupeEnabled: false,
  zoom: 1,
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

function updateFlapTelemetry(modeText, dimText) {
  const mEl = $("#flapModeCell");
  const dEl = $("#flapDimCell");
  const tick = (el, txt) => {
    if (!el || txt == null || el.textContent === txt) return;
    el.textContent = txt;
    el.classList.remove("is-flipping");
    void el.offsetWidth;
    el.classList.add("is-flipping");
  };
  if (modeText) tick(mEl, modeText);
  if (dimText) tick(dEl, dimText);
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
    updateFlapTelemetry(`CONVERT · ${studio.batchFormat.toUpperCase()}`, `${studio.batchItems.length} FILES`);
  } else {
    $("#dropzoneTitle").textContent =
      toolId === "upscale" ? "拖入需要高清放大的图片，或点击选择文件" : "拖入需要清除摩尔纹的屏摄 / 扫描图片";
    if (studio.isDemo) {
      const kind = toolId === "moire" ? "moire" : "upscale";
      studio.sourceCanvas = createDemoSpecimenCanvas(kind);
      studio.sourceName = kind === "moire" ? "screen-moire-demo.png" : "lowres-poster-demo.png";
    }
    updateFlapTelemetry(toolId === "upscale" ? `UPSCALE · ${studio.scale}×` : "DEMOIRE · FFT", null);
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
  const handle = $("#splitHandle");
  handle.style.left = `${pct}%`;
  handle.setAttribute("aria-valuenow", String(Math.round(studio.splitRatio * 100)));
  handle.hidden = !studio.splitEnabled;
  $("#tagBefore").hidden = !studio.splitEnabled;
}

const loadedScripts = new Map();
function loadExternalScript(src) {
  if (loadedScripts.has(src)) return loadedScripts.get(src);
  const p = new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = src;
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => {
      loadedScripts.delete(src);
      reject(new Error(`加载失败: ${src}`));
    };
    document.head.appendChild(s);
  });
  loadedScripts.set(src, p);
  return p;
}

const esrganInstances = new Map();
async function getEsrganUpscaler(scale, onStatus) {
  const s = scale === 3 ? 3 : scale === 4 ? 4 : 2;
  if (esrganInstances.has(s)) return esrganInstances.get(s);

  onStatus?.("正在加载 TensorFlow.js 与 UpscalerJS...");
  if (!window.tf) {
    await loadExternalScript("https://cdn.jsdelivr.net/npm/@tensorflow/tfjs@4.22.0/dist/tf.min.js");
  }
  if (!window.Upscaler) {
    await loadExternalScript("https://cdn.jsdelivr.net/npm/upscaler@latest/dist/browser/umd/upscaler.min.js");
  }

  const globalKey = `ESRGANSlim${s}x`;
  if (!window[globalKey]) {
    onStatus?.(`正在下载 ESRGAN Slim ${s}× 权重 (~2 MB)...`);
    await loadExternalScript(`https://cdn.jsdelivr.net/npm/@upscalerjs/esrgan-slim@latest/dist/umd/${s}x.min.js`);
  }
  const model = window[globalKey];
  if (!window.Upscaler || !model) {
    throw new Error("ESRGAN Slim 模型初始化失败");
  }
  const inst = new window.Upscaler({ model });
  esrganInstances.set(s, inst);
  return inst;
}

async function upscaleWithEsrganSlim(sourceCanvas, scale, onStatus) {
  const upscaler = await getEsrganUpscaler(scale, onStatus);
  onStatus?.(`ESRGAN Slim ${scale}× 推理中 0%...`);
  const result = await upscaler.upscale(sourceCanvas, {
    output: "base64",
    patchSize: 64,
    padding: 4,
    progress: (pct) => {
      const p = Math.max(0, Math.min(100, Math.round(pct * 100)));
      onStatus?.(`ESRGAN Slim ${scale}× 推理中 ${p}%...`);
    }
  });
  if (result instanceof HTMLCanvasElement) return result;
  const img = new Image();
  img.decoding = "async";
  await new Promise((res, rej) => {
    img.onload = res;
    img.onerror = () => rej(new Error("AI 输出解码失败"));
    img.src = result;
  });
  const out = document.createElement("canvas");
  out.width = img.naturalWidth || sourceCanvas.width * scale;
  out.height = img.naturalHeight || sourceCanvas.height * scale;
  out.getContext("2d").drawImage(img, 0, 0);
  return out;
}

function applyCanvasZoom(nextZoom) {
  studio.zoom = Math.max(0.5, Math.min(4, Math.round(nextZoom * 100) / 100));
  const vp = document.querySelector(".pds-viewport");
  const afterEl = $("#afterCanvas");
  const beforeEl = $("#beforeCanvas");
  const valEl = $("#zoomResetBtn");
  if (valEl) valEl.textContent = `${Math.round(studio.zoom * 100)}%`;
  if (!vp || !afterEl || !beforeEl || !studio.resultCanvas) return;

  if (Math.abs(studio.zoom - 1) < 0.01) {
    vp.classList.remove("is-zoomed");
    afterEl.style.width = "";
    afterEl.style.height = "";
    beforeEl.style.width = "";
    beforeEl.style.height = "";
    return;
  }
  const baseW = Math.min(vp.clientWidth - 24, studio.resultCanvas.width);
  const baseH = Math.min(vp.clientHeight - 24, studio.resultCanvas.height);
  const fitScale = Math.min(baseW / studio.resultCanvas.width, baseH / studio.resultCanvas.height, 1);
  const w = Math.max(60, Math.round(studio.resultCanvas.width * fitScale * studio.zoom));
  const h = Math.max(60, Math.round(studio.resultCanvas.height * fitScale * studio.zoom));
  vp.classList.add("is-zoomed");
  afterEl.style.width = `${w}px`;
  afterEl.style.height = `${h}px`;
  beforeEl.style.width = `${w}px`;
  beforeEl.style.height = `${h}px`;
}

const ESDNET_MODEL_URLS = [
  "./models/esdnet.onnx",
  "https://cdn.jsdelivr.net/gh/vortexlight-studio/pixeldesk@main/models/esdnet.onnx"
];
let esdnetSessionPromise = null;
let esdnetBackendName = "WebGPU";

async function getEsdnetSession(onStatus) {
  if (esdnetSessionPromise) return esdnetSessionPromise;
  esdnetSessionPromise = (async () => {
    onStatus?.("正在加载 ONNX Runtime Web...");
    if (!window.ort) {
      await loadExternalScript("https://cdn.jsdelivr.net/npm/onnxruntime-web@1.20.1/dist/ort.webgpu.min.js");
    }
    const ort = window.ort;
    if (!ort) throw new Error("ONNX Runtime Web 初始化失败");
    ort.env.wasm.wasmPaths = "https://cdn.jsdelivr.net/npm/onnxruntime-web@1.20.1/dist/";

    onStatus?.("正在下载 ESDNet 模型 (~11.5 MB)...");
    let modelBuf = null;
    for (const url of ESDNET_MODEL_URLS) {
      try {
        const res = await fetch(url);
        if (res.ok) {
          modelBuf = new Uint8Array(await res.arrayBuffer());
          break;
        }
      } catch {}
    }
    if (!modelBuf) throw new Error("ESDNet 模型下载失败");

    onStatus?.("正在编译 WebGPU / WASM 推理图...");
    const hasWebGpu = typeof navigator !== "undefined" && !!navigator.gpu;
    if (hasWebGpu) {
      try {
        const sess = await ort.InferenceSession.create(modelBuf, { executionProviders: ["webgpu", "wasm"] });
        esdnetBackendName = "WebGPU";
        return sess;
      } catch {}
    }
    esdnetBackendName = "WASM";
    return await ort.InferenceSession.create(modelBuf, { executionProviders: ["wasm"] });
  })().catch((err) => {
    esdnetSessionPromise = null;
    throw err;
  });
  return esdnetSessionPromise;
}

async function demoireWithEsdnet(sourceCanvas, onStatus, isStale) {
  const sess = await getEsdnetSession(onStatus);
  if (isStale?.()) return null;
  const ort = window.ort;
  const origW = sourceCanvas.width;
  const origH = sourceCanvas.height;

  // Full-frame single-pass inference (avoids CSAF global-pooling color blocks from tiling!)
  // Cap inference long edge at 1024px so WebGPU finishes in ~1-3s, then transfer moire residual to full-res.
  const MAX_INFER_EDGE = 1024;
  const scaleDown = Math.min(1, MAX_INFER_EDGE / Math.max(origW, origH));
  const infW = Math.max(32, Math.round(origW * scaleDown));
  const infH = Math.max(32, Math.round(origH * scaleDown));

  const workCanvas = document.createElement("canvas");
  workCanvas.width = infW;
  workCanvas.height = infH;
  const wCtx = workCanvas.getContext("2d", { willReadFrequently: true });
  wCtx.imageSmoothingQuality = "high";
  wCtx.drawImage(sourceCanvas, 0, 0, infW, infH);
  const infRgba = wCtx.getImageData(0, 0, infW, infH).data;

  // Pad to multiple of 32 with official FHDMi mean RGB [0.3827, 0.4141, 0.3912]
  const padW = Math.ceil(infW / 32) * 32;
  const padH = Math.ceil(infH / 32) * 32;
  const wPadL = Math.floor((padW - infW) / 2);
  const hPadT = Math.floor((padH - infH) / 2);
  const plane = padW * padH;
  const inputArr = new Float32Array(3 * plane);
  inputArr.fill(0.3827, 0, plane);
  inputArr.fill(0.4141, plane, 2 * plane);
  inputArr.fill(0.3912, 2 * plane, 3 * plane);

  for (let y = 0; y < infH; y++) {
    const dstRow = (y + hPadT) * padW + wPadL;
    const srcRow = y * infW;
    for (let x = 0; x < infW; x++) {
      const p = (srcRow + x) * 4;
      const idx = dstRow + x;
      inputArr[idx] = infRgba[p] / 255;
      inputArr[plane + idx] = infRgba[p + 1] / 255;
      inputArr[2 * plane + idx] = infRgba[p + 2] / 255;
    }
  }

  onStatus?.(`ESDNet AI 全图推理中 (${infW}×${infH} · ${esdnetBackendName})...`);
  await new Promise((r) => setTimeout(r, 0));
  if (isStale?.()) return null;

  const tensor = new ort.Tensor("float32", inputArr, [1, 3, padH, padW]);
  const results = await sess.run({ [sess.inputNames[0]]: tensor });
  const outData = results[sess.outputNames[0]].data;
  if (typeof tensor.dispose === "function") tensor.dispose();
  if (isStale?.()) return null;

  // Unpad AI output at inference resolution
  const aiCanvas = document.createElement("canvas");
  aiCanvas.width = infW;
  aiCanvas.height = infH;
  const aiCtx = aiCanvas.getContext("2d", { willReadFrequently: true });
  const aiImg = aiCtx.createImageData(infW, infH);
  const ad = aiImg.data;
  for (let y = 0; y < infH; y++) {
    const sRow = (y + hPadT) * padW + wPadL;
    const dRow = y * infW;
    for (let x = 0; x < infW; x++) {
      const sIdx = sRow + x;
      const p = (dRow + x) * 4;
      ad[p] = Math.max(0, Math.min(255, Math.round(outData[sIdx] * 255)));
      ad[p + 1] = Math.max(0, Math.min(255, Math.round(outData[plane + sIdx] * 255)));
      ad[p + 2] = Math.max(0, Math.min(255, Math.round(outData[2 * plane + sIdx] * 255)));
      ad[p + 3] = infRgba[p + 3];
    }
  }
  aiCtx.putImageData(aiImg, 0, 0);

  if (scaleDown >= 0.999) return aiCanvas;

  // High-res residual transfer: apply (aiClean - workIn) delta onto full-resolution source
  // so original garment fabric, stitching, and logos stay crisp at full resolution!
  const upAi = document.createElement("canvas");
  upAi.width = origW;
  upAi.height = origH;
  const upAiCtx = upAi.getContext("2d", { willReadFrequently: true });
  upAiCtx.imageSmoothingQuality = "high";
  upAiCtx.drawImage(aiCanvas, 0, 0, origW, origH);

  const upIn = document.createElement("canvas");
  upIn.width = origW;
  upIn.height = origH;
  const upInCtx = upIn.getContext("2d", { willReadFrequently: true });
  upInCtx.imageSmoothingQuality = "high";
  upInCtx.drawImage(workCanvas, 0, 0, origW, origH);

  const outCanvas = document.createElement("canvas");
  outCanvas.width = origW;
  outCanvas.height = origH;
  const outCtx = outCanvas.getContext("2d", { willReadFrequently: true });
  outCtx.drawImage(sourceCanvas, 0, 0);

  const dstImg = outCtx.getImageData(0, 0, origW, origH);
  const dst = dstImg.data;
  const aBuf = upAiCtx.getImageData(0, 0, origW, origH).data;
  const iBuf = upInCtx.getImageData(0, 0, origW, origH).data;
  for (let p = 0; p < dst.length; p += 4) {
    dst[p] = Math.max(0, Math.min(255, dst[p] + (aBuf[p] - iBuf[p])));
    dst[p + 1] = Math.max(0, Math.min(255, dst[p + 1] + (aBuf[p + 1] - iBuf[p + 1])));
    dst[p + 2] = Math.max(0, Math.min(255, dst[p + 2] + (aBuf[p + 2] - iBuf[p + 2])));
  }
  outCtx.putImageData(dstImg, 0, 0);
  return outCanvas;
}

function renderSingleResult(out, afterLabel) {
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

  $("#tagAfter").textContent = afterLabel;
  if (studio.tool === "upscale") $("#downloadUpscaleBtn").disabled = false;
  else $("#downloadMoireBtn").disabled = false;

  $("#metaFilename").textContent = studio.sourceName;
  const dimText =
    studio.tool === "upscale"
      ? `${studio.sourceCanvas.width}×${studio.sourceCanvas.height} → ${out.width}×${out.height}`
      : `${out.width}×${out.height} px`;
  $("#metaDimensions").textContent = dimText;
  updateFlapTelemetry(
    studio.tool === "upscale"
      ? `UPSCALE · ${studio.scale}×`
      : studio.moireEngine === "ai"
        ? "DEMOIRE · AI"
        : "DEMOIRE · FFT",
    dimText
  );
  const demoBanner = $("#demoBanner");
  if (demoBanner) demoBanner.hidden = !studio.isDemo;

  $("#emptyDropzone").hidden = true;
  $("#compareWorkspace").hidden = false;
  $("#processingPill").hidden = true;
  const cancelBtn = $("#cancelProcBtn");
  if (cancelBtn) cancelBtn.hidden = true;
  applyCanvasZoom(studio.zoom);
  updateSplitUI(studio.splitRatio);
}

let procTimer = null;
let procSeq = 0;
function scheduleSingleProcess() {
  if (!studio.sourceCanvas || studio.tool === "convert") return;
  clearTimeout(procTimer);
  const pill = $("#processingPill");
  const msgEl = $("#processingMsg");
  const cancelBtn = $("#cancelProcBtn");
  if (msgEl) msgEl.textContent = "正在处理图像像素...";
  if (cancelBtn) cancelBtn.hidden = true;
  pill.hidden = false;
  const seq = ++procSeq;

  procTimer = setTimeout(() => {
    requestAnimationFrame(async () => {
      if (seq !== procSeq || !studio.sourceCanvas) return;
      if (studio.tool === "upscale" && studio.upscaleEngine === "ai") {
        if (cancelBtn) cancelBtn.hidden = false;
        const aiStatus = $("#upscaleAiStatus");
        const setMsg = (msg) => {
          if (seq !== procSeq) return;
          if (msgEl) msgEl.textContent = msg;
          if (aiStatus) aiStatus.textContent = msg;
        };
        try {
          const out = await upscaleWithEsrganSlim(studio.sourceCanvas, studio.scale, setMsg);
          if (seq !== procSeq || !studio.sourceCanvas) return;
          if (aiStatus) aiStatus.textContent = `完成 · ESRGAN Slim ${studio.scale}× (${out.width}×${out.height})`;
          renderSingleResult(out, `ESRGAN ${studio.scale}× AI`);
        } catch (err) {
          if (seq !== procSeq) return;
          if (aiStatus) aiStatus.textContent = "AI 模型加载失败，已自动回退极速锐化";
          toast("ESRGAN Slim 加载失败（请检查网络或显卡 WebGL），已回退极速锐化", 4800);
          const out = processUpscaleCanvas(studio.sourceCanvas, studio.scale, {
            preset: studio.upscalePreset,
            sharpness: Number($("#upscaleSharpness").value),
            denoise: Number($("#upscaleDenoise").value),
            clarity: Number($("#upscaleClarity").value)
          });
          renderSingleResult(out, `${studio.scale}× 高清锐化`);
        }
        return;
      }

      let out;
      if (studio.tool === "upscale") {
        out = processUpscaleCanvas(studio.sourceCanvas, studio.scale, {
          preset: studio.upscalePreset,
          sharpness: Number($("#upscaleSharpness").value),
          denoise: Number($("#upscaleDenoise").value),
          clarity: Number($("#upscaleClarity").value)
        });
        renderSingleResult(out, `${studio.scale}× 高清锐化`);
      } else if (studio.moireEngine === "ai") {
        if (cancelBtn) cancelBtn.hidden = false;
        const aiStatus = $("#moireAiStatus");
        const setMsg = (msg) => {
          if (seq !== procSeq) return;
          if (msgEl) msgEl.textContent = msg;
          if (aiStatus) aiStatus.textContent = msg;
        };
        try {
          const aiOut = await demoireWithEsdnet(studio.sourceCanvas, setMsg, () => seq !== procSeq);
          if (!aiOut || seq !== procSeq || !studio.sourceCanvas) return;
          if (aiStatus) aiStatus.textContent = `完成 · ESDNet AI (${esdnetBackendName} · ${aiOut.width}×${aiOut.height})`;
          renderSingleResult(aiOut, `ESDNet AI (${esdnetBackendName})`);
        } catch (err) {
          if (seq !== procSeq) return;
          if (aiStatus) aiStatus.textContent = "AI 模型加载失败，已自动回退 FFT 频域去纹";
          toast("ESDNet AI 模型加载失败，已自动回退 FFT 频域去纹", 4800);
          out = processMoireCanvas(studio.sourceCanvas, {
            fft: Number($("#moireFft")?.value ?? 76),
            chroma: Number($("#moireChroma").value),
            luma: Number($("#moireLuma").value),
            radius: Number($("#moireRadius").value),
            edge: Number($("#moireEdge").value)
          });
          renderSingleResult(out, "FFT 频域去纹");
        }
      } else {
        if (msgEl) msgEl.textContent = "2D FFT 频域分析与去摩尔纹...";
        out = processMoireCanvas(studio.sourceCanvas, {
          fft: Number($("#moireFft")?.value ?? 76),
          chroma: Number($("#moireChroma").value),
          luma: Number($("#moireLuma").value),
          radius: Number($("#moireRadius").value),
          edge: Number($("#moireEdge").value)
        });
        renderSingleResult(out, "FFT 频域去纹");
      }
    });
  }, 40);
}

async function loadSingleImageFile(file) {
  try {
    studio.sourceCanvas = await fileToCanvas(file);
    studio.sourceName = file.name || "pasted-image.png";
    studio.isDemo = false;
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

/* Batch Format Converter (Images + Bidirectional PDF) */
function syncFormatUI() {
  const fmt = studio.batchFormat;
  $("#qualityGroup").hidden = fmt === "png" || fmt === "ico" || fmt === "bmp";
  $("#icoSizeGroup").hidden = fmt !== "ico";
  $("#pdfPageGroup").hidden = fmt !== "pdf";
  $("#resizeCapGroup").hidden = fmt === "ico";
  $("#bgFillGroup").hidden = fmt !== "jpeg" && fmt !== "bmp" && fmt !== "pdf";
}

function getPdfPageBox() {
  const mode = $("#convertPdfPage")?.value || "fit";
  if (mode === "a4") return { pageW: 595.28, pageH: 841.89 };
  if (mode === "a4-land") return { pageW: 841.89, pageH: 595.28 };
  return {};
}

async function renderCanvasToJpegBytes(src, w, h, quality, bg) {
  const work = document.createElement("canvas");
  work.width = w;
  work.height = h;
  const ctx = work.getContext("2d");
  ctx.imageSmoothingQuality = "high";
  ctx.fillStyle = bg || "#ffffff";
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(src, 0, 0, w, h);
  const blob = await canvasToBlob(work, "image/jpeg", quality);
  return { jpegBytes: new Uint8Array(await blob.arrayBuffer()), width: w, height: h };
}

let pdfjsLibPromise = null;
async function getPdfJs() {
  if (!pdfjsLibPromise) {
    pdfjsLibPromise = import("https://cdn.jsdelivr.net/npm/pdfjs-dist@4.8.69/build/pdf.min.mjs").then((lib) => {
      lib.GlobalWorkerOptions.workerSrc = "https://cdn.jsdelivr.net/npm/pdfjs-dist@4.8.69/build/pdf.worker.min.mjs";
      return lib;
    });
  }
  return pdfjsLibPromise;
}

async function pdfFileToPageEntries(file) {
  toast(`正在解析 PDF：${file.name}...`);
  const pdfjs = await getPdfJs();
  const data = new Uint8Array(await file.arrayBuffer());
  const doc = await pdfjs.getDocument({ data }).promise;
  const maxPages = Math.min(doc.numPages, 30);
  const pages = [];
  for (let p = 1; p <= maxPages; p++) {
    const page = await doc.getPage(p);
    const viewport = page.getViewport({ scale: 2.0 });
    const c = document.createElement("canvas");
    c.width = Math.round(viewport.width);
    c.height = Math.round(viewport.height);
    await page.render({ canvasContext: c.getContext("2d"), viewport }).promise;
    pages.push({
      name: `${baseName(file.name)}-p${String(p).padStart(2, "0")}.png`,
      canvas: c,
      origBytes: Math.round(file.size / maxPages)
    });
  }
  if (doc.numPages > maxPages) toast(`PDF 共 ${doc.numPages} 页，已载入前 ${maxPages} 页`);
  return pages;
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

  if (fmt === "pdf") {
    const jpg = await renderCanvasToJpegBytes(src, w, h, quality, bg);
    const pdfBytes = encodeImagesToPDF([{ ...jpg, ...getPdfPageBox() }]);
    item.outBlob = new Blob([pdfBytes], { type: "application/pdf" });
    item.outBytes = pdfBytes.byteLength;
    item.outExt = "pdf";
    item.outName = `${baseName(item.name)}.pdf`;
    item._pdfPage = jpg;
    return;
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
  studio.batchItems.forEach((it, idx) => {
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
      <button type="button" class="pds-qdel js-del" title="移除此项" aria-label="移除此项">×</button>
    `;
    li.querySelector(".pds-qname").textContent = it.outName;
    li.querySelector(".js-dl").addEventListener("click", () => downloadBlob(it.outBlob, it.outName));
    li.querySelector(".js-del").addEventListener("click", () => {
      URL.revokeObjectURL(it.thumbUrl);
      studio.batchItems.splice(idx, 1);
      renderBatchList();
    });
    list.appendChild(li);
  });

  $("#batchSummaryText").textContent = `共 ${studio.batchItems.length} 项 · ${formatBytes(origSum)} → ${formatBytes(outSum)}`;
  $("#downloadBatchBtnText").textContent =
    studio.batchItems.length === 1
      ? `下载 .${studio.batchItems[0].outExt.toUpperCase()}`
      : `打包下载全部 ${studio.batchItems.length} 项 (ZIP)`;
  const mergeBtn = $("#mergePdfBtn");
  if (mergeBtn) mergeBtn.hidden = !(studio.batchFormat === "pdf" && studio.batchItems.length >= 2);
}

async function addBatchFiles(files) {
  const list = [...files];
  if (!list.length) return;
  let added = 0;

  const pushCanvasEntry = async (name, sc, origBytes) => {
    const tc = document.createElement("canvas");
    tc.width = 76;
    tc.height = 76;
    const side = Math.min(sc.width, sc.height);
    const sx = Math.floor((sc.width - side) / 2);
    const sy = Math.floor((sc.height - side) / 2);
    tc.getContext("2d").drawImage(sc, sx, sy, side, side, 0, 0, 76, 76);
    const tb = await canvasToBlob(tc, "image/webp", 0.8);
    const item = {
      id: `${Date.now()}_${Math.random()}`,
      name: name || "image.png",
      sourceCanvas: sc,
      origBytes: origBytes || 0,
      thumbUrl: URL.createObjectURL(tb),
      outBlob: null,
      outBytes: 0,
      outExt: studio.batchFormat,
      outName: ""
    };
    await convertOneItem(item);
    studio.batchItems.push(item);
    added++;
  };

  let failed = 0;
  for (const f of list) {
    const isPdf = f.type === "application/pdf" || /\.pdf$/i.test(f.name);
    const isImg = f.type.startsWith("image/") || /\.(png|jpe?g|webp|svg|bmp|gif|avif)$/i.test(f.name);
    if (isPdf) {
      try {
        const pages = await pdfFileToPageEntries(f);
        for (const pg of pages) await pushCanvasEntry(pg.name, pg.canvas, pg.origBytes);
      } catch {
        failed++;
        toast("PDF 解析需要网络加载 pdf.js，离线时可使用右下角 CloudConvert / Alltoall", 4800);
      }
    } else if (isImg) {
      try {
        const sc = await fileToCanvas(f);
        await pushCanvasEntry(f.name, sc, f.size);
      } catch {
        failed++;
      }
    }
  }
  if (!added) toast("未识别到支持的图片或 PDF 文件", 4200);
  else if (failed > 0) toast(`已载入 ${added} 项，另有 ${failed} 个文件解析失败已跳过`, 4200);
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
    studio.isDemo = true;
    scheduleSingleProcess();
    toast(kind === "moire" ? "已载入屏摄摩尔纹样张，拖动中线对比" : "已载入高清放大样张，可开启 2.5× 放大镜查看");
  });

  $("#toggleBackdropBtn")?.addEventListener("click", (e) => {
    const vp = $("#pdsViewport");
    if (!vp) return;
    const isDark = vp.classList.toggle("is-dark-bg");
    e.currentTarget.classList.toggle("on", isDark);
    e.currentTarget.textContent = isDark ? "浅底" : "深底";
  });

  $("#resetUpscaleBtn")?.addEventListener("click", () => {
    const p = UPSCALE_PRESETS[studio.upscalePreset || "photo"];
    $("#upscaleSharpness").value = p.sharpness;
    $("#upscaleDenoise").value = p.denoise;
    $("#upscaleClarity").value = p.clarity;
    $("#valUpscaleSharpness").textContent = `${p.sharpness}%`;
    $("#valUpscaleDenoise").textContent = `${p.denoise}%`;
    $("#valUpscaleClarity").textContent = `${p.clarity}%`;
    scheduleSingleProcess();
    toast("已恢复默认放大参数");
  });

  $("#resetMoireBtn")?.addEventListener("click", () => {
    const p = MOIRE_PRESETS[studio.moirePreset || "screen"];
    $("#moireFft").value = p.fft;
    $("#moireChroma").value = p.chroma;
    $("#moireLuma").value = p.luma;
    $("#moireRadius").value = p.radius;
    $("#moireEdge").value = p.edge;
    $("#valMoireFft").textContent = `${p.fft}%`;
    $("#valMoireChroma").textContent = `${p.chroma}%`;
    $("#valMoireLuma").textContent = `${p.luma}%`;
    $("#valMoireRadius").textContent = `${p.radius} px`;
    $("#valMoireEdge").textContent = `${p.edge}%`;
    scheduleSingleProcess();
    toast("已恢复默认去纹参数");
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
  handle.addEventListener("pointercancel", () => {
    dragging = false;
  });
  handle.addEventListener("lostpointercapture", () => {
    dragging = false;
  });
  handle.addEventListener("keydown", (e) => {
    const step = e.shiftKey ? 0.1 : 0.02;
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      updateSplitUI(studio.splitRatio - step);
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      updateSplitUI(studio.splitRatio + step);
    } else if (e.key === "Home") {
      e.preventDefault();
      updateSplitUI(0.02);
    } else if (e.key === "End") {
      e.preventDefault();
      updateSplitUI(0.98);
    }
  });

  $("#cancelProcBtn")?.addEventListener("click", () => {
    procSeq++;
    $("#processingPill").hidden = true;
    $("#cancelProcBtn").hidden = true;
    toast("已取消本次 AI 推理");
  });

  $("#sendToConvertBtn")?.addEventListener("click", async () => {
    if (!studio.resultCanvas) return;
    const blob = await canvasToBlob(studio.resultCanvas, "image/png");
    if (!blob) return;
    const suffix = studio.tool === "upscale" ? `${studio.scale}x` : "demoire";
    const file = new File([blob], `${baseName(studio.sourceName)}-${suffix}.png`, { type: "image/png" });
    openStudioTool("convert", false);
    await addBatchFiles([file]);
    toast("已将处理结果发送至格式转换队列");
  });

  $("#zoomInBtn")?.addEventListener("click", () => applyCanvasZoom(studio.zoom + 0.25));
  $("#zoomOutBtn")?.addEventListener("click", () => applyCanvasZoom(studio.zoom - 0.25));
  $("#zoomResetBtn")?.addEventListener("click", () => applyCanvasZoom(1));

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
  document.querySelectorAll("[data-upscale-engine]").forEach((b) => {
    b.addEventListener("click", () => {
      studio.upscaleEngine = b.dataset.upscaleEngine;
      document.querySelectorAll("[data-upscale-engine]").forEach((x) => x.classList.toggle("on", x === b));
      const isAi = studio.upscaleEngine === "ai";
      $("#upscaleFastFields").hidden = isAi;
      $("#upscaleAiInfo").hidden = !isAi;
      scheduleSingleProcess();
    });
  });

  document.querySelectorAll("[data-moire-engine]").forEach((b) => {
    b.addEventListener("click", () => {
      studio.moireEngine = b.dataset.moireEngine;
      document.querySelectorAll("[data-moire-engine]").forEach((x) => x.classList.toggle("on", x === b));
      const isAi = studio.moireEngine === "ai";
      $("#moireFastFields").hidden = isAi;
      $("#moireAiInfo").hidden = !isAi;
      scheduleSingleProcess();
    });
  });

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
    ["moireFft", "valMoireFft", "%"],
    ["moireChroma", "valMoireChroma", "%"],
    ["moireLuma", "valMoireLuma", "%"],
    ["moireRadius", "valMoireRadius", " px"],
    ["moireEdge", "valMoireEdge", "%"]
  ].forEach(([inId, outId, u]) => {
    $(`#${inId}`)?.addEventListener("input", (e) => {
      $(`#${outId}`).textContent = `${e.target.value}${u}`;
      scheduleSingleProcess();
    });
  });

  document.querySelectorAll("[data-moire-preset]").forEach((b) => {
    b.addEventListener("click", () => {
      studio.moirePreset = b.dataset.moirePreset;
      document.querySelectorAll("[data-moire-preset]").forEach((x) => x.classList.toggle("on", x === b));
      const p = MOIRE_PRESETS[studio.moirePreset];
      $("#moireFft").value = p.fft;
      $("#moireChroma").value = p.chroma;
      $("#moireLuma").value = p.luma;
      $("#moireRadius").value = p.radius;
      $("#moireEdge").value = p.edge;
      $("#valMoireFft").textContent = `${p.fft}%`;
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
  $("#convertPdfPage")?.addEventListener("change", scheduleBatchReconvert);
  $("#convertBgColor").addEventListener("input", scheduleBatchReconvert);
  $("#mergePdfBtn")?.addEventListener("click", async () => {
    if (!studio.batchItems.length) return;
    const box = getPdfPageBox();
    const pages = studio.batchItems.map((it) => ({ ...it._pdfPage, ...box })).filter((p) => p.jpegBytes);
    if (!pages.length) return;
    const pdfBytes = encodeImagesToPDF(pages);
    downloadBlob(pdfBytes, `pixeldesk-merged-${pages.length}p.pdf`, "application/pdf");
    toast(`已合并导出 ${pages.length} 页 PDF`);
  });
  $("#downloadBatchZipBtn").addEventListener("click", async () => {
    if (!studio.batchItems.length) return;
    if (studio.batchItems.length === 1) {
      downloadBlob(studio.batchItems[0].outBlob, studio.batchItems[0].outName);
      return;
    }
    const entries = [];
    const usedNames = new Map();
    for (const it of studio.batchItems) {
      let name = it.outName;
      const key = name.toLowerCase();
      if (usedNames.has(key)) {
        const count = usedNames.get(key) + 1;
        usedNames.set(key, count);
        const dot = name.lastIndexOf(".");
        name = dot > 0 ? `${name.slice(0, dot)}-${count}${name.slice(dot)}` : `${name}-${count}`;
      } else {
        usedNames.set(key, 1);
      }
      entries.push({ name, data: new Uint8Array(await it.outBlob.arrayBuffer()) });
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
studio.isDemo = true;
studio.sourceCanvas = createDemoSpecimenCanvas("upscale");
studio.sourceName = "lowres-poster-demo.png";
openStudioTool("upscale", false);
syncFormatUI();
updatePinCount();
apply();
prepareCards();
syncScrollUI();
alignSidebarGlossary();
navReady = true;
setNav("all");
