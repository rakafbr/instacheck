// ==================== CORE ==================== //
const tabs = document.querySelectorAll(".tab");
const sections = {
  batsearch: document.getElementById("tab-batsearch"),
  cleanink: document.getElementById("tab-cleanink"),
  redupe: document.getElementById("tab-redupe"),
  findrep: document.getElementById("tab-findrep"),
  folsync: document.getElementById("tab-folsync"),
  numbering: document.getElementById("tab-numbering"),
  compare: document.getElementById("tab-compare"),
  exceljson: document.getElementById("tab-exceljson"),
};

tabs.forEach((t) => {
  t.addEventListener("click", () => {
    tabs.forEach((x) => x.classList.remove("tab--active"));
    t.classList.add("tab--active");
    Object.values(sections).forEach((s) => s.classList.add("is-hidden"));
    sections[t.dataset.tab].classList.remove("is-hidden");
  });
});

const TOAST_MS = 1250;
let toastTimer = null;

function ensureToast() {
  let el = document.getElementById("toast");
  if (el) return el;

  el = document.createElement("div");
  el.id = "toast";
  el.className = "toast";
  el.innerHTML = `
    <div class="toast__row">
      <div class="toast__text" id="toastText">Text copied to clipboard</div>
    </div>
    <div class="toast__bar">
      <div class="toast__fill" id="toastFill"></div>
    </div>
  `;
  document.body.appendChild(el);
  return el;
}

function showToast(text = "Content copied to clipboard") {
  const toast = ensureToast();
  const textEl = document.getElementById("toastText");
  const fillEl = document.getElementById("toastFill");

  textEl.textContent = text;
  toast.classList.add("is-show");

  fillEl.style.transition = "none";
  fillEl.style.transform = "scaleX(1)";
  void fillEl.offsetWidth;
  fillEl.style.transition = `transform ${TOAST_MS}ms linear`;
  fillEl.style.transform = "scaleX(0)";

  clearTimeout(toastTimer);
  toastTimer = setTimeout(hideToast, TOAST_MS);
}

function hideToast() {
  const toast = document.getElementById("toast");
  if (toast) toast.classList.remove("is-show");
  clearTimeout(toastTimer);
  toastTimer = null;
}

// ==================== UTILS ==================== //
function normalize(v) {
  return String(v ?? "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
}
function normalizeAccount(v) {
  return normalize(v).replace(/^@/, "");
}
function normalizeLink(v) {
  return normalize(v)
    .replace(/^https?:\/\//, "")
    .replace(/^www\./, "")
    .replace(/\/+$/, "");
}
function escapeHtml(str) {
  return String(str ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}
function getLinesFromTextarea(id) {
  return document
    .getElementById(id)
    .value.split(/\r?\n/)
    .map((v) => v.trim())
    .filter(Boolean);
}

async function copyText(text) {
  if (!text) return;
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
    } else {
      const ta = document.createElement("textarea");
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
    }
    showToast("Content copied to clipboard");
  } catch (e) {
    console.error(e);
  }
}

function isInstagramLike(input) {
  const s = String(input ?? "").toLowerCase();
  return (
    s.includes("instagram.com") ||
    s.startsWith("http://") ||
    s.startsWith("https://")
  );
}
function extractUsernameFromMaybeLink(input) {
  const raw = String(input ?? "").trim();
  if (!raw) return "";
  if (!raw.includes("instagram.com")) return normalizeAccount(raw);

  const cleaned = raw.split("?")[0].split("#")[0].replace(/\/+$/, "");
  const parts = cleaned.split("/").filter(Boolean);
  const last = parts[parts.length - 1] || "";
  const bad = new Set(["explore", "p", "reel", "reels", "tv", "accounts"]);
  if (bad.has(last.toLowerCase())) return "";
  return normalizeAccount(last);
}
function displayAtUsername(username) {
  const u = normalizeAccount(username);
  return u ? `@${u}` : "@";
}
function displayIgLink(usernameOrLink) {
  const u = isInstagramLike(usernameOrLink)
    ? extractUsernameFromMaybeLink(usernameOrLink)
    : normalizeAccount(usernameOrLink);
  return u ? `instagram.com/${u}` : "instagram.com/";
}
function directIgUrl(usernameOrLink) {
  const u = isInstagramLike(usernameOrLink)
    ? extractUsernameFromMaybeLink(usernameOrLink)
    : normalizeAccount(usernameOrLink);
  return u ? `https://www.instagram.com/${u}/` : "https://www.instagram.com/";
}

// ==================== USER INTERFACE ==================== //
let DATASET_MAP = new Map();

async function loadDataset() {
  const pill = document.getElementById("statusPill");
  try {
    const res = await fetch("dataset.json");
    const data = await res.json();

    DATASET_MAP.clear();

    (Array.isArray(data) ? data : []).forEach((item) => {
      if (!item?.account || !item?.link) return;

      const acc = normalizeAccount(item.account);
      const linkNorm = normalizeLink(item.link);
      const value = { account: acc, linkUrl: directIgUrl(item.link) };

      DATASET_MAP.set(acc, value);
      DATASET_MAP.set(linkNorm, value);
      DATASET_MAP.set(`instagram.com/${acc}`, value);
    });

    pill.className = "pill pill--ok";
    pill.textContent = `📑 ${Math.floor(DATASET_MAP.size/2)}`;
  } catch (e) {
    pill.className = "pill pill--muted";
    pill.textContent = "Dataset error";
    console.error(e);
  }
}
const datasetReady = loadDataset();

function renderCard({ statusBadge, title, sub, actions = [] }) {
  const card = document.createElement("div");
  card.className = "card";

  const left = document.createElement("div");
  left.className = "card__left";

  if (statusBadge) {
    const badge = document.createElement("div");
    badge.className = `badge ${
      statusBadge === "ok" ? "badge--ok" : "badge--no"
    }`;
    badge.innerHTML =
      statusBadge === "ok"
        ? `<span class="material-symbols-outlined result-icon">check</span>`
        : `<span class="material-symbols-outlined result-icon">close</span>`;
    left.appendChild(badge);
  }

  const text = document.createElement("div");
  text.className = "card__text";
  text.innerHTML = `
    <div class="card__title">${escapeHtml(title)}</div>
    ${sub ? `<div class="card__sub">${escapeHtml(sub)}</div>` : ""}
  `;
  left.appendChild(text);

  const actionBox = document.createElement("div");
  actionBox.className = "card__actions";

  actions.forEach((a) => {
    if (a.type === "link") {
      const btn = document.createElement("a");
      btn.className = "btn btn--secondary btn--tiny";
      btn.href = a.value;
      btn.target = "_blank";
      btn.rel = "noopener noreferrer";
      btn.textContent = a.label;
      actionBox.appendChild(btn);
    } else if (a.type === "copy") {
      const btn = document.createElement("button");
      btn.className = "btn btn--secondary btn--tiny";
      btn.type = "button";
      btn.textContent = a.label;
      btn.addEventListener("click", () => copyText(a.value));
      actionBox.appendChild(btn);
    }
  });

  card.appendChild(left);
  card.appendChild(actionBox);
  return card;
}

// ==================== FEATURES - BATCH SEARCH ==================== //
const searchResults = document.getElementById("batsearchResults");
const searchStat = document.getElementById("batsearchStat");
const searchResultsBlock = document.getElementById("batsearchResultsBlock");

document.getElementById("btnBatsearch").addEventListener("click", () => {
  if (searchResultsBlock) searchResultsBlock.classList.remove("is-hidden");
  runSearch();
});

document.getElementById("btnBatsearchClear").addEventListener("click", () => {
  document.getElementById("batsearchInput").value = "";
  searchResults.innerHTML = "";
  searchStat.textContent = "";
  if (searchResultsBlock) searchResultsBlock.classList.add("is-hidden");
});

function runSearch() {
  const inputs = getLinesFromTextarea("batsearchInput");
  searchResults.innerHTML = "";

  if (!inputs.length) {
    searchStat.textContent = "Oops! Looks like your input field is still empty 😅";
    return;
  }

  let match = 0;
  let notMatch = 0;

  inputs.forEach((raw) => {
    const key1 = isInstagramLike(raw)
      ? normalizeLink(raw)
      : normalizeAccount(raw);
    const key2 = isInstagramLike(raw)
      ? displayIgLink(raw)
      : `instagram.com/${normalizeAccount(raw)}`;
    const found = DATASET_MAP.get(key1) || DATASET_MAP.get(key2);

    if (found) match++;
    else notMatch++;

    const username = found
      ? found.account
      : extractUsernameFromMaybeLink(raw) || normalizeAccount(raw);
    const title = displayAtUsername(username);
    const sub = displayIgLink(username);

    const viewUrl = found ? found.linkUrl : directIgUrl(username);

    searchResults.appendChild(
      renderCard({
        statusBadge: found ? "ok" : "no",
        title,
        sub,
        actions: [
          { label: "View", type: "link", value: viewUrl },
          { label: "Copy", type: "copy", value: username || raw },
        ],
      })
    );
  });

  searchStat.textContent = `${match} Account match ┆ ${notMatch} Account not match`;
}

// ==================== FEATURES - LINK CLEANER ==================== //
function cleanInstagramToList(raw) {

  const text = String(raw ?? "").trim();
  if (!text) return "";

  const re = /(?:https?:\/\/)?(?:www\.)?instagram\.com\/([a-zA-Z0-9._]+)(?:\/)?/g;

  const blocked = new Set(["p", "reel", "reels", "tv", "stories", "explore", "accounts", "about"]);

  const out = [];
  const seen = new Set();
  let m;

  while ((m = re.exec(text)) !== null) {
    const u = (m[1] || "").trim();
    if (!u) continue;
    if (blocked.has(u.toLowerCase())) continue;

    const line = `instagram.com/${u}`;
    const key = line.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(line);
  }

  if (out.length === 0) {
    const lines = text.split(/\r?\n/).map(s => s.trim()).filter(Boolean);
    for (const l of lines) {
      const u = l.replace(/^@/, "");
      if (!u) continue;
      const line = `instagram.com/${u}`;
      const key = line.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(line);
    }
  }

  return out.join("\n");
}

const cleaninkInput = document.getElementById("cleaninkInput");
const cleaninkOutput = document.getElementById("cleaninkOutput");
const cleaninkResultWrap = document.getElementById("cleaninkResultWrap");

const btnCleanink = document.getElementById("btnCleanink");
const btnKeeplink = document.getElementById("btnKeeplink");
const btnCleaninkClear = document.getElementById("btnCleaninkClear");
const copyCleaninkOutput = document.getElementById("copyCleaninkOutput");

copyCleaninkOutput.onclick = () => copyText(cleaninkOutput.value);

// Transfer cleaned output, copy it, and run Batch Search.
document.getElementById("sendCleaninkToBatsearch").addEventListener("click", async () => {
  const text = cleaninkOutput.value;
  if (!text.trim()) {
    showToast("No data to send");
    return;
  }
  const copying = copyText(text);
  document.getElementById("batsearchInput").value = text;
  document.querySelector('.tab[data-tab="batsearch"]').click();
  await datasetReady;
  document.getElementById("btnBatsearch").click();
  await copying;
});

btnCleanink.addEventListener("click", () => {
  const cleaned = cleanInstagramToList(cleaninkInput.value);
  cleaninkOutput.value = cleaned;
  cleaninkResultWrap.classList.remove("is-hidden");
});

btnKeeplink?.addEventListener("click", () => {
  const lines = (cleaninkInput?.value || "")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => /^instagram\.com\/\S+$/i.test(l));

  cleaninkOutput.value = lines.join("\n");
  cleaninkResultWrap.classList.remove("is-hidden");
});

btnCleaninkClear.addEventListener("click", () => {
  cleaninkInput.value = "";
  cleaninkOutput.value = "";
  cleaninkResultWrap.classList.add("is-hidden");
});

// ==================== FEATURES - REMOVE DUPLICATE ==================== //
document.getElementById("btnredupe").addEventListener("click", () => {
  const lines = getLinesFromTextarea("redupeInput");
  const seen = new Set();
  const unique = [];
  const removed = [];

  for (const l of lines) {
    if (seen.has(l)) removed.push(l);
    else {
      seen.add(l);
      unique.push(l);
    }
  }

  redupeOutput.value = unique.join("\n");
  removedData.value = removed.join("\n");
  redupeStat.textContent = `${lines.length} Original ┆ ${removed.length} Removed ┆ ${unique.length} Remaining`;

  redupeOutputWrap.classList.remove("is-hidden");
  removedDataWrap.classList.remove("is-hidden");
});

const redupeOutputWrap = document.getElementById("redupeOutputWrap");
const removedDataWrap = document.getElementById("removedDataWrap");

btnredupeClear.onclick = () => {
  redupeInput.value = "";
  redupeOutput.value = "";
  removedData.value = "";
  redupeStat.textContent = "";

  redupeOutputWrap.classList.add("is-hidden");
  removedDataWrap.classList.add("is-hidden");
};

copyredupeInput.onclick = () => copyText(redupeInput.value);
copyredupeOutput.onclick = () => copyText(redupeOutput.value);
copyRemovedData.onclick = () => copyText(removedData.value);

// ==================== FEATURES - REPLACE AND CONVERT TEXT ==================== //
let frCaseMode = "";
let frReplacedText = null;
const frCaseTabs = document.querySelectorAll("#tab-findrep .case-tab");
function setFrCaseMode(mode) {
  frCaseMode = mode;
  frCaseTabs.forEach(btn => btn.setAttribute("aria-pressed", String(btn.dataset.case === mode)));
}
frCaseTabs.forEach(btn => btn.addEventListener("click", () => {
  setFrCaseMode(frCaseMode === btn.dataset.case ? "" : btn.dataset.case);
  renderFrOutput();
}));

function convertFrCase(text, mode) {
  if (mode === "upper") return text.toUpperCase();
  if (mode === "lower") return text.toLowerCase();
  if (mode === "pascal") return (text.match(/[\p{L}\p{N}][\p{L}\p{M}\p{N}]*/gu) || []).map(word => word.toLowerCase().replace(/^\p{L}/u, ch => ch.toUpperCase())).join("");
  if (mode === "train") return (text.match(/[\p{L}\p{N}][\p{L}\p{M}\p{N}]*/gu) || []).map(word => word.toLowerCase().replace(/^\p{L}/u, ch => ch.toUpperCase())).join("-");
  if (mode === "dot") return (text.match(/[\p{L}\p{N}][\p{L}\p{M}\p{N}]*/gu) || []).map(word => word.toLowerCase()).join(".");

  if (mode === "capitalized" || mode === "title") {
    const small = new Set(["a", "an", "the", "and", "or", "but", "for", "nor", "as", "at", "by", "in", "of", "on", "to", "up", "via", "per", "with", "from", "dan", "atau", "di", "ke", "dari", "yang", "untuk", "dengan", "pada"]);
    return text.split(/(\r?\n)/).map(line => {
      const words = [...line.matchAll(/\p{L}[\p{L}\p{M}\p{N}]*(?:['’][\p{L}\p{M}]+)*/gu)];
      let index = 0;
      return line.replace(/\p{L}[\p{L}\p{M}\p{N}]*(?:['’][\p{L}\p{M}]+)*/gu, word => {
        const lower = word.toLowerCase();
        const i = index++;
        if (mode === "title" && i > 0 && i < words.length - 1 && small.has(lower)) return lower;
        return lower.replace(/^\p{L}/u, ch => ch.toUpperCase());
      });
    }).join("");
  }
  if (mode === "sentence") {
    let first = true;
    return text.toLowerCase().replace(/[\p{L}.!?\n\r]/gu, ch => {
      if (/[.!?\n\r]/u.test(ch)) { first = true; return ch; }
      if (first) { first = false; return ch.toUpperCase(); }
      return ch;
    });
  }
  return text;
}

function renderFrOutput() {
  const source = frReplacedText ?? frInput.value;
  frOutput.value = convertFrCase(source, frCaseMode);
  findrepOutputWrap.classList.toggle("is-hidden", source === "" && frReplacedText === null);
}

frInput.addEventListener("input", () => {
  frReplacedText = null;
  if (frCaseMode) {
    renderFrOutput();
  } else {
    frOutput.value = "";
    findrepOutputWrap.classList.add("is-hidden");
  }
});

document.getElementById("btnFindrep").addEventListener("click", () => {
  const input = document.getElementById("frInput").value;

  const pairs = [
    { f: find1.value, r: rep1.value },
  ].filter((p) => p.f);

  let out = input;
  for (const p of pairs) {
    const esc = p.f.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    out = out.replace(new RegExp(esc, "g"), p.r ?? "");
  }
  frReplacedText = input === "" ? null : out;
  renderFrOutput();
});

document.getElementById("btnFindrepClear").addEventListener("click", () => {
  frInput.value = "";
  frOutput.value = "";
  find1.value = rep1.value = "";
  frReplacedText = null;
  setFrCaseMode("");

  findrepOutputWrap.classList.add("is-hidden");
});

const findrepOutputWrap = document.getElementById("findrepOutputWrap");

copyFrInput.onclick = () => copyText(frInput.value);
copyFrOutput.onclick = () => copyText(frOutput.value);

// ==================== FEATURES - FOLLOWERS SYNC ==================== //
let followersMap = new Map();
let followingMap = new Map();

const folsyncResults = document.getElementById("folsyncResults");
const folsyncSideStat = document.getElementById("folsyncSideStat");
const folsyncResultsBlock = document.getElementById("folsyncResultsBlock");

const fileFollowers = document.getElementById("fileFollowers");
const fileFollowing = document.getElementById("fileFollowing");

const followersName = document.getElementById("followersName");
const followersCount = document.getElementById("followersCount");
const followingName = document.getElementById("followingName");
const followingCount = document.getElementById("followingCount");

document
  .getElementById("btnPickFollowers")
  .addEventListener("click", () => fileFollowers.click());
document
  .getElementById("btnPickFollowing")
  .addEventListener("click", () => fileFollowing.click());

function setFileUI(which, file, count) {
  if (which === "followers") {
    followersName.textContent = file ? file.name : "No file chosen";
    followersCount.textContent = file ? `${count} Account` : "";
  } else {
    followingName.textContent = file ? file.name : "No file chosen";
    followingCount.textContent = file ? `${count} Account` : "";
  }
}

function parseFromUsername(username) {
  const u = String(username ?? "")
    .replace(/^@/, "")
    .trim();
  if (!u) return null;
  return { username: u, url: directIgUrl(u) };
}

function readFileAsText(file) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onerror = () => reject(new Error("FileReader error"));
    r.onload = () => resolve(String(r.result ?? ""));
    r.readAsText(file);
  });
}

function parseInstagramJSON(obj) {
  const map = new Map();
  const pushUser = (username, href) => {
    const parsed = parseFromUsername(username);
    if (!parsed) return;
    map.set(parsed.username.toLowerCase(), {
      username: parsed.username,
      url: href ? directIgUrl(href) : parsed.url,
    });
  };

  const walk = (x) => {
    if (!x) return;
    if (Array.isArray(x)) return x.forEach(walk);
    if (typeof x === "string") return pushUser(x);
    if (typeof x === "object") {
      if (Array.isArray(x.string_list_data)) {
        for (const s of x.string_list_data) {
          const val = s?.value || s?.string || s?.name;
          const href = s?.href;
          if (val) pushUser(val, href);
        }
      }
      for (const k of Object.keys(x)) walk(x[k]);
    }
  };

  walk(obj);
  return map;
}

function parseInstagramHTML(text) {
  const doc = new DOMParser().parseFromString(text, "text/html");
  const map = new Map();

  const anchors = Array.from(doc.querySelectorAll("a[href]"))
    .map((a) => a.getAttribute("href"))
    .filter(Boolean);

  for (const href0 of anchors) {
    if (!href0.includes("instagram.com")) continue;

    const cleaned = href0.split("?")[0].split("#")[0].replace(/\/+$/, "");
    const parts = cleaned.split("/").filter(Boolean);
    const username = parts[parts.length - 1];

    const bad = new Set(["explore", "p", "reel", "reels", "tv", "accounts"]);
    if (!username || bad.has(username.toLowerCase())) continue;

    const parsed = parseFromUsername(username);
    if (!parsed) continue;

    map.set(parsed.username.toLowerCase(), parsed);
  }

  if (map.size === 0) {
    const h2s = Array.from(doc.querySelectorAll("h2"))
      .map((x) => x.textContent?.trim())
      .filter(Boolean);
    for (const t of h2s) {
      const parsed = parseFromUsername(t);
      if (!parsed) continue;
      map.set(parsed.username.toLowerCase(), parsed);
    }
  }

  return map;
}

async function parseInstagramFile(file) {
  if (!file) return new Map();
  const ext = (file.name.split(".").pop() || "").toLowerCase();
  const txt = await readFileAsText(file);
  if (ext === "json") return parseInstagramJSON(JSON.parse(txt));
  return parseInstagramHTML(txt);
}

async function loadFollowersFile(file) {
  followersMap = await parseInstagramFile(file);
  setFileUI("followers", file, followersMap.size);
}

async function loadFollowingFile(file) {
  followingMap = await parseInstagramFile(file);
  setFileUI("following", file, followingMap.size);
}

fileFollowers.addEventListener("change", async () => {
  if (folsyncResultsBlock) folsyncResultsBlock.classList.add("is-hidden");
  folsyncResults.innerHTML = "";
  folsyncSideStat.textContent = "";
  const f = fileFollowers.files?.[0];
  if (!f) return;
  try {
    await loadFollowersFile(f);
  } catch (e) {
    console.error(e);
    setFileUI("followers", f, 0);
  }
});

fileFollowing.addEventListener("change", async () => {
  if (folsyncResultsBlock) folsyncResultsBlock.classList.add("is-hidden");
  folsyncResults.innerHTML = "";
  folsyncSideStat.textContent = "";
  const f = fileFollowing.files?.[0];
  if (!f) return;
  try {
    await loadFollowingFile(f);
  } catch (e) {
    console.error(e);
    setFileUI("following", f, 0);
  }
});

function setupDropzone(zoneId, onFile) {
  const zone = document.getElementById(zoneId);
  if (!zone) return;

  const stop = (e) => {
    e.preventDefault();
    e.stopPropagation();
  };

  ["dragenter", "dragover"].forEach((ev) => {
    zone.addEventListener(ev, (e) => {
      stop(e);
      zone.classList.add("is-dragover");
    });
  });

  ["dragleave", "drop"].forEach((ev) => {
    zone.addEventListener(ev, (e) => {
      stop(e);
      zone.classList.remove("is-dragover");
    });
  });

  zone.addEventListener("drop", async (e) => {
    const file = e.dataTransfer?.files?.[0];
    if (!file || !/\.(html|json)$/i.test(file.name)) return;

    if (folsyncResultsBlock) folsyncResultsBlock.classList.add("is-hidden");
    folsyncResults.innerHTML = "";
    folsyncSideStat.textContent = "";
    await onFile(file);
  });
}
setupDropzone("dropFollowers", loadFollowersFile);
setupDropzone("dropFollowing", loadFollowingFile);

function ensureIgMapsLoaded() {
  return followersMap.size > 0 && followingMap.size > 0;
}

function renderIgResults(items, title) {
  folsyncResults.innerHTML = "";

  if (!items.length) {
    folsyncResults.appendChild(
      renderCard({
        statusBadge: null,
        title: "Tidak ada hasil 🎉",
        sub: "",
        actions: [],
      })
    );
    folsyncSideStat.textContent = `┆ 0 account ${title}`;
    return;
  }

  items.forEach((it) => {
    folsyncResults.appendChild(
      renderCard({
        statusBadge: null,
        title: displayAtUsername(it.username),
        sub: displayIgLink(it.username),
        actions: [
          { label: "View", type: "link", value: directIgUrl(it.username) },
          { label: "Copy", type: "copy", value: it.username },
        ],
      })
    );
  });

  folsyncSideStat.textContent = `┆ ${items.length} ${title}`;
}

document.getElementById("btnNotFollowMe").addEventListener("click", () => {
  if (folsyncResultsBlock) folsyncResultsBlock.classList.remove("is-hidden");
  folsyncResults.innerHTML = "";
  folsyncSideStat.textContent = "";

  if (!ensureIgMapsLoaded()) {
    folsyncSideStat.textContent =
      "Start by uploading your data to unlock your followers list 😉";
    return;
  }

  const out = [];
  for (const [k, v] of followingMap.entries()) {
    if (!followersMap.has(k)) out.push(v);
  }
  out.sort((a, b) => a.username.localeCompare(b.username));
  renderIgResults(out, "Accounts not following you");
});

document.getElementById("btnINotFollow").addEventListener("click", () => {
  if (folsyncResultsBlock) folsyncResultsBlock.classList.remove("is-hidden");
  folsyncResults.innerHTML = "";
  folsyncSideStat.textContent = "";

  if (!ensureIgMapsLoaded()) {
    folsyncSideStat.textContent =
      "Start by uploading your data to unlock your followers list 😉";
    return;
  }

  const out = [];
  for (const [k, v] of followersMap.entries()) {
    if (!followingMap.has(k)) out.push(v);
  }
  out.sort((a, b) => a.username.localeCompare(b.username));
  renderIgResults(out, "Accounts you don't follow back");
});

document.getElementById("btnFolsyncClear").addEventListener("click", () => {
  fileFollowers.value = "";
  fileFollowing.value = "";
  followersMap = new Map();
  followingMap = new Map();

  setFileUI("followers", null, 0);
  setFileUI("following", null, 0);

  folsyncResults.innerHTML = "";
  folsyncSideStat.textContent = "";
  if (folsyncResultsBlock) folsyncResultsBlock.classList.add("is-hidden");
});

// ==================== DARK MODE ==================== //
document
  .getElementById("darkModeToggle")
  .addEventListener("click", function () {
    const currentTheme = document.documentElement.getAttribute("data-theme");
    const moonIcon = document.querySelector("#darkModeToggle .moon");
    const sunIcon = document.querySelector("#darkModeToggle .sun");

    if (currentTheme === "dark") {
      document.documentElement.setAttribute("data-theme", "light");
      sunIcon.style.animation = "fadeOut 0.5s ease-out forwards";
      moonIcon.style.animation = "fadeIn 0.5s ease-out forwards";
    } else {
      document.documentElement.setAttribute("data-theme", "dark");
      moonIcon.style.animation = "fadeOut 0.5s ease-out forwards";
      sunIcon.style.animation = "fadeIn 0.5s ease-out forwards";
    }
  });

// ==================== FEATURES - SHARED TOOLS ==================== //
(() => {
  const el = id => document.getElementById(id);
  const click = (id, fn) => el(id).addEventListener('click', fn);

  // ==================== FEATURES - NUMBERING LINE ==================== //
    const hideNum = () => { el('numResult').classList.add('is-hidden'); el('numOutput').value = ''; };
  function formatNumber(n, style) { if (style === 'decimal')
    return String(n); if (style === 'decimal2' || style === 'decimal3')
    return String(n).padStart(style === 'decimal2' ? 2 : 3, '0'); if (style === 'upper' || style === 'lower') {
    let s = '';
    while (n > 0) {
      n--;
      s = String.fromCharCode(65 + n % 26) + s;
      n = Math.floor(n / 26);
    }
    return style === 'lower' ? s.toLowerCase() : s;
  } let s = ''; for (const [v, c] of [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']])
    while (n >= v) {
      s += c;
      n -= v;
    } return style === 'romanLower' ? s.toLowerCase() : s; }
  click('numRun', () => { const start = Number(el('numStart').value), input = el('numInput').value, style = el('numStyle').value; if (!input) {
    hideNum();
    return;
  } const lines = input.split('\n'), end = start + lines.length - 1; if (!Number.isSafeInteger(start) || start < 1 || !Number.isSafeInteger(end))
    return alert('Enter a valid positive starting integer.'); if (style.startsWith('roman') && end > 3999)
    return alert('Roman numerals support 1–3999.'); el('numOutput').value = lines.map((line, i) => { const n = formatNumber(start + i, style); const tag = el('numPrefix').value + n + el('numConfix').value; return el('numPosition').value === 'before' ? tag + line : line + tag; }).join('\n'); el('numResult').classList.remove('is-hidden'); });
  click('numClear', () => { el('numInput').value = ''; hideNum(); });
  click('numCopy', () => copyText(el('numOutput').value));

  // ==================== FEATURES - COMPARE TEXT ==================== //
    const resetDiff = () => { el('cmpResult').classList.add('is-hidden'); el('cmpDiff').replaceChildren(); };
  for (const side of ['A', 'B'])
    el('cmp' + side).addEventListener('input', resetDiff);
  click('cmpClear', () => { el('cmpA').value = el('cmpB').value = ''; resetDiff(); });
  click('cmpRun', () => {
    const a = el('cmpA').value ? el('cmpA').value.split('\n') : [], b = el('cmpB').value ? el('cmpB').value.split('\n') : [];
    if ((a.length + 1) * (b.length + 1) > 4000000)
      return alert('Texts are too large for this comparison. Compare smaller sections.');
    const d = Array.from({ length: a.length + 1 }, () => new Uint32Array(b.length + 1));
    for (let i = a.length - 1; i >= 0; i--)
      for (let j = b.length - 1; j >= 0; j--)
        d[i][j] = a[i] === b[j] ? 1 + d[i + 1][j + 1] : Math.max(d[i + 1][j], d[i][j + 1]);
    const frag = document.createDocumentFragment();
    let i = 0, k = 0, added = 0, removed = 0;
    function cell(text, number, kind, other) { const n = document.createElement('div'); n.className = 'diff-cell ' + kind; const ln = document.createElement('span'); ln.className = 'diff-number'; ln.textContent = number ?? ''; const t = document.createElement('span'); t.className = 'diff-text'; if (other !== undefined && text !== other) {
      let p = 0, s = 0;
      while (p < text.length && p < other.length && text[p] === other[p])
        p++;
      while (s < text.length - p && s < other.length - p && text[text.length - 1 - s] === other[other.length - 1 - s])
        s++;
      t.append(document.createTextNode(text.slice(0, p)));
      const m = document.createElement('mark');
      m.textContent = text.slice(p, text.length - s);
      t.append(m, document.createTextNode(text.slice(text.length - s)));
    }
    else
      t.textContent = text; n.append(ln, t); return n; }
    function row(left, right) { const r = document.createElement('div'); r.className = 'diff-pair'; r.append(left, right); frag.append(r); }
    const head = document.createElement('div');
    head.className = 'diff-pair diff-head';
    for (const title of ['Original Text', 'Modified Text']) {
      const n = document.createElement('div');
      n.textContent = title;
      head.append(n);
    }
    frag.append(head);
    while (i < a.length || k < b.length) {
      if (i < a.length && k < b.length && a[i] === b[k]) {
        row(cell(a[i], i + 1, 'same'), cell(b[k], k + 1, 'same'));
        i++;
        k++;
        continue;
      }
      const del = [], ins = [];
      while ((i < a.length || k < b.length) && !(i < a.length && k < b.length && a[i] === b[k])) {
        if (k < b.length && (i === a.length || d[i][k + 1] > d[i + 1][k])) {
          ins.push([b[k], ++k]);
          added++;
        }
        else {
          del.push([a[i], ++i]);
          removed++;
        }
      }
      for (let x = 0; x < Math.max(del.length, ins.length); x++) {
        const l = del[x], r = ins[x];
        row(l ? cell(l[0], l[1], 'removed', r?.[0]) : cell('', null, 'empty'), r ? cell(r[0], r[1], 'added', l?.[0]) : cell('', null, 'empty'));
      }
    }
    el('cmpDiff').replaceChildren(frag);
    el('cmpStat').textContent = added || removed ? `${added} added · ${removed} removed` : 'Texts are identical';
    el('cmpResult').classList.remove('is-hidden');
  });

  // ==================== FEATURES - CONVERT EXCEL TO JSON ==================== //
    let loadVersion = 0;
  function parseTable(text) {
    const delimiter = text.includes('\t') ? '\t' : ',';
    const rows = [];
    let row = [], cell = '', quoted = false;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (c === '"') {
        if (quoted && text[i + 1] === '"') {
          cell += '"';
          i++;
        }
        else if (quoted || cell === '')
          quoted = !quoted;
        else
          cell += c;
      }
      else if (!quoted && c === delimiter) {
        row.push(cell);
        cell = '';
      }
      else if (!quoted && (c === '\n' || c === '\r')) {
        if (c === '\r' && text[i + 1] === '\n')
          i++;
        row.push(cell);
        rows.push(row);
        row = [];
        cell = '';
      }
      else
        cell += c;
    }
    if (quoted)
      throw Error('Unclosed quoted cell.');
    if (cell !== '' || row.length) {
      row.push(cell);
      rows.push(row);
    }
    return rows;
  }
  function convert() {
    const rows = parseTable(el('xlInput').value);
    const preview = el('xlPreview');
    preview.replaceChildren();
    el('xlOutput').value = '';
    if (!rows.length) {
      el('xlStatus').textContent = 'No data';
      return;
    }
    const width = rows.reduce((n, r) => Math.max(n, r.length), 0), used = new Set();
    const headers = Array.from({ length: width }, (_, i) => { const base = (rows[0][i] || '').trim() || `Column_${i + 1}`; let k = base, n = 2; while (used.has(k))
      k = base + '_' + n++; used.add(k); return k; });
    const data = rows.slice(1).filter(r => r.some(v => v !== ''));
    el('xlOutput').value = JSON.stringify(data.map(r => Object.fromEntries(headers.map((k, i) => [k, r[i] ?? '']))), null, 2);
    const table = document.createElement('table');
    for (const [i, r] of [headers, ...data.slice(0, 100)].entries()) {
      const tr = table.insertRow();
      for (let j = 0; j < width; j++) {
        const td = document.createElement(i ? 'td' : 'th');
        td.textContent = r[j] ?? '';
        tr.append(td);
      }
    }
    preview.append(table);
    el('xlStatus').textContent = `${data.length} rows · ${width} columns${data.length > 100 ? ' · Preview first 100 rows' : ''}`;
  }
  function showResults(show) { for (const id of ['xlTableBlock', 'xlJsonBlock'])
    el(id).classList.toggle('is-hidden', !show); }
  function showError(message = '') { el('xlError').textContent = message; el('xlError').classList.toggle('is-hidden', !message); }
  function safeConvert() { showError(); if (!el('xlInput').value.trim()) {
    el('xlOutput').value = '';
    el('xlPreview').replaceChildren();
    showResults(false);
    return;
  } try {
    convert();
    showResults(true);
  }
  catch (e) {
    el('xlOutput').value = '';
    el('xlPreview').replaceChildren();
    showResults(false);
    showError(e.message);
  } }
  function showEditor() { el('xlDrop').classList.add('is-hidden'); el('xlEditor').classList.remove('is-hidden'); el('xlReplace').classList.remove('is-hidden'); el('xlClear').classList.remove('is-hidden'); showError(); }
  async function loadFile(file) { if (!file)
    return; const version = ++loadVersion; try {
    if (!/\.(xlsx|xls|csv|tsv)$/i.test(file.name))
      throw Error('Choose an Excel, CSV or TSV file.');
    let value;
    if (/\.(csv|tsv)$/i.test(file.name)) {
      value = await file.text();
    }
    else {
      if (typeof XLSX === 'undefined')
        throw Error('Excel reader unavailable. Connect to the internet or paste your table.');
      const workbook = XLSX.read(await file.arrayBuffer(), { type: 'array' });
      value = XLSX.utils.sheet_to_csv(workbook.Sheets[workbook.SheetNames[0]], { FS: '\t', blankrows: false });
    }
    if (version !== loadVersion)
      return;
    el('xlInput').value = value;
    showEditor(file.name);
    safeConvert();
  }
  catch (e) {
    if (version === loadVersion)
      showError(e.message);
  }
  finally {
    el('xlFile').value = '';
  } }
  click('xlPick', () => el('xlFile').click());
  click('xlReplace', () => el('xlFile').click());
  click('xlPaste', () => { showEditor(); el('xlInput').focus(); });
  el('xlFile').addEventListener('change', () => loadFile(el('xlFile').files[0]));
  const source = el('xlDrop');
  for (const event of ['dragenter', 'dragover', 'dragleave', 'drop'])
    source.addEventListener(event, e => { e.preventDefault(); e.stopPropagation(); source.classList.toggle('is-dragover', event === 'dragenter' || event === 'dragover'); if (event === 'drop')
      loadFile(e.dataTransfer.files[0]); });
  source.addEventListener('paste', e => { const value = e.clipboardData?.getData('text/plain'); if (value) {
    e.preventDefault();
    showEditor();
    el('xlInput').value = value;
    safeConvert();
  } });
  source.tabIndex = 0;
  el('xlInput').addEventListener('input', safeConvert);
  click('xlCopy', () => copyText(el('xlOutput').value));
  click('xlClear', () => { loadVersion++; for (const id of ['xlFile', 'xlInput', 'xlOutput'])
    el(id).value = ''; el('xlEditor').classList.add('is-hidden'); el('xlReplace').classList.add('is-hidden'); el('xlDrop').classList.remove('is-hidden'); el('xlPreview').replaceChildren(); el('xlStatus').textContent = ''; el('xlClear').classList.add('is-hidden'); showResults(false); showError(); });
  click('xlDownload', () => { if (!el('xlOutput').value)
    return; const url = URL.createObjectURL(new Blob([el('xlOutput').value], { type: 'application/json' })); const a = document.createElement('a'); a.href = url; a.download = 'converted.json'; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000); });
})();
