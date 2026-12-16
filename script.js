// ---------- Storage ----------
const STORAGE_KEY = "flashcards-data-v2";
const OLD_STORAGE_KEY = "flashcards-data-v1"; // before folders existed

// Rich text settings (used while loading saved data, so they live up here)
const COLOR_RE = /^(#[0-9a-f]{3}|#[0-9a-f]{6}|rgb\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}\s*\))$/i;
const DROP_TAGS = { script: 1, style: 1, noscript: 1, template: 1, iframe: 1, object: 1, embed: 1, title: 1, head: 1, textarea: 1, select: 1 };
const MAX_RICH_LENGTH = 50000;
const INK_COLOR = "rgb(26, 34, 48)";   // the card's normal text colour: not worth storing


function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

function defaultData() {
  const deckId = uid();
  return {
    version: 2,
    currentDeckId: deckId,
    folders: [
      {
        id: uid(),
        name: "My folder",
        collapsed: false,
        decks: [{ id: deckId, name: "My first deck", cards: [] }]
      }
    ]
  };
}

// A deck's star is just true or missing.
function cleanStars(decks) {
  decks.forEach(function (d) { if (d.starred !== true) delete d.starred; });
  return decks;
}

// Image ids on a card are optional lists of strings. Drop anything else.
function cleanImageLists(decks) {
  decks.forEach(function (d) {
    d.cards.forEach(function (c) {
      ["frontImages", "backImages"].forEach(function (key) {
        if (key in c) {
          const ok = Array.isArray(c[key]) && c[key].every(function (id) { return typeof id === "string"; });
          if (!ok || c[key].length === 0) delete c[key];
        }
      });
    });
  });
  return decks;
}

function validDeck(d) {
  return !!d && typeof d.id === "string" && typeof d.name === "string" && Array.isArray(d.cards) &&
    d.cards.every(function (c) {
      return !!c && typeof c.id === "string" && typeof c.front === "string" && typeof c.back === "string";
    });
}

// Accepts the current format, or the older format (decks with no folders),
// and returns valid current-format data. Returns null if the input is unusable.
function normalizeData(parsed) {
  if (!parsed || typeof parsed !== "object") return null;

  if (Array.isArray(parsed.folders)) {
    const ok = parsed.folders.every(function (f) {
      return !!f && typeof f.id === "string" && typeof f.name === "string" &&
        Array.isArray(f.decks) && f.decks.every(validDeck);
    });
    if (!ok) return null;
    return {
      version: 2,
      currentDeckId: typeof parsed.currentDeckId === "string" ? parsed.currentDeckId : null,
      folders: parsed.folders.map(function (f) {
        const folder = { id: f.id, name: f.name, collapsed: !!f.collapsed, decks: cleanStars(cleanRichText(cleanImageLists(f.decks))) };
        if (f.starred === true) folder.starred = true;
        return folder;
      })
    };
  }

  if (Array.isArray(parsed.decks) && parsed.decks.every(validDeck)) {
    return {
      version: 2,
      currentDeckId: typeof parsed.currentDeckId === "string" ? parsed.currentDeckId : null,
      folders: [{ id: uid(), name: "My decks", collapsed: false, decks: cleanRichText(cleanImageLists(parsed.decks)) }]
    };
  }

  return null;
}

function loadData() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const current = normalizeData(JSON.parse(raw));
      if (current) return current;
    }
    // First visit since folders were added: move saved decks into a folder.
    const old = localStorage.getItem(OLD_STORAGE_KEY);
    if (old) {
      const migrated = normalizeData(JSON.parse(old));
      if (migrated) return migrated;
    }
  } catch (e) {
    // fall through to the default
  }
  return defaultData();
}

let warnedAboutStorage = false;

function saveData() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (e) {
    if (!warnedAboutStorage) {
      warnedAboutStorage = true;
      alert("Could not save. Your browser may be blocking storage.");
    }
  }
}

// ---------- State ----------
let data = loadData();
let queue = [];          // card ids still to study this round
let showingBack = false;
let simplePos = 0;      // position in this round while "Skip review times" is on
let simpleList = [];    // card ids in this round, in deck order
let simpleResult = [];  // "right" or "wrong" for each card answered so far this round
let simpleRound = 1;
let editing = false;   // true while the edit view is open
let emptyAction = null;

function findDeck(id) {
  for (let i = 0; i < data.folders.length; i++) {
    const folder = data.folders[i];
    for (let j = 0; j < folder.decks.length; j++) {
      if (folder.decks[j].id === id) return { folder: folder, deck: folder.decks[j] };
    }
  }
  return null;
}

function currentDeck() {
  const found = findDeck(data.currentDeckId);
  return found ? found.deck : null;
}

// Make sure a real deck is selected whenever one exists.
function ensureCurrent() {
  if (findDeck(data.currentDeckId)) return;
  data.currentDeckId = null;
  for (let i = 0; i < data.folders.length; i++) {
    if (data.folders[i].decks.length > 0) {
      data.currentDeckId = data.folders[i].decks[0].id;
      return;
    }
  }
}

function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = a[i]; a[i] = a[j]; a[j] = tmp;
  }
  return a;
}

ensureCurrent();

// ---------- Elements ----------
const $ = function (id) { return document.getElementById(id); };

const sidebarEl = $("sidebar");
const scrimEl = $("scrim");
const folderTree = $("folderTree");
const cardImages = $("cardImages");
const searchInput = $("searchInput");
const searchClear = $("searchClear");
const searchStatus = $("searchStatus");
let searchQuery = "";   // what is typed in the sidebar search box (trimmed)
const deckTitle = $("deckTitle");
const moveSelect = $("moveSelect");
const deckView = $("deckView");
const emptyState = $("emptyState");
const studyView = $("studyView");
const cardEl = $("card");
const cardLabel = $("cardLabel");
const cardText = $("cardText");
const progressEl = $("progress");
const barFill = $("barFill");
const flipBtn = $("flipBtn");
const intervalWrap = $("intervalWrap");
const intervalBtns = document.querySelectorAll(".interval-btn");
const resizer = $("resizer");
const settingsDialog = $("settingsDialog");
const settingsForm = $("settingsForm");
const settingsError = $("settingsError");
const midnightToggle = $("midnightToggle");
const simpleToggle = $("simpleToggle");
const imagesAboveToggle = $("imagesAboveToggle");
const wrongBtn = $("wrongBtn");
const rightBtn = $("rightBtn");
const restartBtn = $("restartBtn");
const darkToggle = $("darkToggle");
const intervalValues = document.querySelectorAll(".interval-input");
const intervalUnits = document.querySelectorAll(".interval-unit");
const editView = $("editView");
const editBtn = $("editBtn");
const editList = $("editList");
const addCardBtn = $("addCardBtn");

const dialogEl = $("dialog");
const dialogForm = $("dialogForm");
const dialogTitle = $("dialogTitle");
const dialogMessage = $("dialogMessage");
const dialogInput = $("dialogInput");
const dialogOk = $("dialogOk");
const dialogCancel = $("dialogCancel");

// ---------- Icons (fixed markup, no user text) ----------
const ICONS = {
  chevron: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>',
  folder: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7z"/></svg>',
  edit: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16v4z"/></svg>',
  trash: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/></svg>',
  star: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 16.9l-5.2 2.8 1-5.9L3.5 9.7l5.9-.8z"/></svg>',
  plus: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>'
};

function iconSpan(className, svg) {
  const span = document.createElement("span");
  span.className = className;
  span.innerHTML = svg;
  return span;
}

function iconButton(icon, label, handler) {
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "icon-btn";
  btn.title = label;
  btn.setAttribute("aria-label", label);
  btn.innerHTML = ICONS[icon];
  btn.addEventListener("click", function (e) {
    e.stopPropagation();
    handler();
  });
  return btn;
}

// ---------- Images ----------
// Pictures are stored in the browser's IndexedDB (localStorage is too small for them).
// A card only keeps a list of image ids: card.frontImages and card.backImages.
const IMG_STORE = "images";
const MAX_IMAGES_PER_SIDE = 6;
const MAX_IMAGE_SIDE = 1600;          // pictures are shrunk to fit this many pixels
const MAX_IMAGE_FILE = 30 * 1024 * 1024;
const IMG_GC_AGE = 24 * 60 * 60 * 1000;
let imgDbPromise = null;

function openImgDb() {
  if (!imgDbPromise) {
    imgDbPromise = new Promise(function (resolve, reject) {
      if (!window.indexedDB) { reject(new Error("no indexedDB")); return; }
      let req;
      try { req = indexedDB.open("flashcards-images", 1); } catch (e) { reject(e); return; }
      req.onupgradeneeded = function () { req.result.createObjectStore(IMG_STORE, { keyPath: "id" }); };
      req.onsuccess = function () { resolve(req.result); };
      req.onerror = function () { reject(req.error); };
    });
    imgDbPromise.catch(function () { imgDbPromise = null; });
  }
  return imgDbPromise;
}

function imgRequest(mode, run) {
  return openImgDb().then(function (db) {
    return new Promise(function (resolve, reject) {
      const tx = db.transaction(IMG_STORE, mode);
      const req = run(tx.objectStore(IMG_STORE));
      tx.oncomplete = function () { resolve(req.result); };
      tx.onerror = function () { reject(tx.error); };
      tx.onabort = function () { reject(tx.error); };
    });
  });
}

function putImage(id, blob) {
  return imgRequest("readwrite", function (store) { return store.put({ id: id, blob: blob, created: Date.now() }); });
}
function getImageRecord(id) {
  return imgRequest("readonly", function (store) { return store.get(id); });
}
function deleteImage(id) {
  const url = imageURLs.get(id);
  if (url) { URL.revokeObjectURL(url); imageURLs.delete(id); }
  return imgRequest("readwrite", function (store) { return store.delete(id); }).catch(function () {});
}

const imageURLs = new Map();      // image id -> object URL
const imageLoading = new Map();   // image id -> promise, so one image is read once

// Resolves to a URL for the picture, or null if it is not stored here.
function getImageURL(id) {
  if (imageURLs.has(id)) return Promise.resolve(imageURLs.get(id));
  if (!imageLoading.has(id)) {
    imageLoading.set(id, getImageRecord(id).then(function (rec) {
      imageLoading.delete(id);
      if (!rec || !rec.blob) return null;
      const url = URL.createObjectURL(rec.blob);
      imageURLs.set(id, url);
      return url;
    }).catch(function () {
      imageLoading.delete(id);
      return null;
    }));
  }
  return imageLoading.get(id);
}

function sideImages(card, side) {
  return card[side + "Images"] || [];
}

// Shows the pictures with the given ids inside a container.
// build(url, index) makes the element for a loaded picture; missing ones get a note.
function fillImages(container, ids, build, missingEl) {
  container.textContent = "";
  ids.forEach(function (id, i) {
    const slot = document.createElement("span");
    slot.style.display = "contents";
    container.appendChild(slot);
    const show = function (url) {
      if (!slot.isConnected) return;
      slot.textContent = "";
      slot.appendChild(url ? build(url, i) : missingEl(i));
    };
    if (imageURLs.has(id)) show(imageURLs.get(id));
    else getImageURL(id).then(show);
  });
}

function decodeImage(file) {
  if (window.createImageBitmap) {
    return createImageBitmap(file).catch(function () { return decodeWithImgTag(file); });
  }
  return decodeWithImgTag(file);
}

function decodeWithImgTag(file) {
  return new Promise(function (resolve, reject) {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = function () { URL.revokeObjectURL(url); resolve(img); };
    img.onerror = function () { URL.revokeObjectURL(url); reject(new Error("decode")); };
    img.src = url;
  });
}

// Shrinks a picture file to a JPEG that is small enough to keep many of.
async function prepareImage(file) {
  if (file.size > MAX_IMAGE_FILE) throw new Error('"' + file.name + '" is larger than 30 MB.');
  let source;
  try {
    source = await decodeImage(file);
  } catch (e) {
    throw new Error('"' + file.name + '" could not be read as a picture.');
  }
  const w = source.width, h = source.height;
  const scale = Math.min(1, MAX_IMAGE_SIDE / Math.max(w, h));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(w * scale));
  canvas.height = Math.max(1, Math.round(h * scale));
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#ffffff";           // transparent areas become white
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
  if (source.close) source.close();
  const blob = await new Promise(function (resolve) { canvas.toBlob(resolve, "image/jpeg", 0.86); });
  if (!blob) throw new Error('"' + file.name + '" could not be converted.');
  return blob;
}

let askedForPersistence = false;
function askForPersistentStorage() {
  if (askedForPersistence) return;
  askedForPersistence = true;
  try {
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist();
  } catch (e) { /* optional */ }
}

function sideImagesAll(card) {
  return sideImages(card, "front").concat(sideImages(card, "back"));
}

function allImageIds() {
  const ids = new Set();
  data.folders.forEach(function (f) {
    f.decks.forEach(function (d) {
      d.cards.forEach(function (c) {
        sideImages(c, "front").concat(sideImages(c, "back")).forEach(function (id) { ids.add(id); });
      });
    });
  });
  return ids;
}

// Pictures that no card uses any more (deleted cards, decks or folders) are removed
// after a day. The wait keeps a second open tab from losing a picture it just added.
function cleanUpImages() {
  imgRequest("readonly", function (store) { return store.getAll(); }).then(function (records) {
    const used = allImageIds();
    records.forEach(function (rec) {
      if (!used.has(rec.id) && Date.now() - (rec.created || 0) > IMG_GC_AGE) deleteImage(rec.id);
    });
  }).catch(function () { /* images are not available in this browser */ });
}

function blobToDataURL(blob) {
  return new Promise(function (resolve, reject) {
    const r = new FileReader();
    r.onload = function () { resolve(r.result); };
    r.onerror = function () { reject(r.error); };
    r.readAsDataURL(blob);
  });
}

function dataURLToBlob(url) {
  const m = /^data:(image\/[a-z0-9.+-]+);base64,(.*)$/i.exec(url);
  if (!m) return null;
  const bin = atob(m[2]);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new Blob([bytes], { type: m[1] });
}

// ---------- Rich text ----------
// A card side keeps its plain text in card.front / card.back (used for checks and as the
// fallback), and, only when it has formatting, a cleaned copy as HTML in card.frontHtml / card.backHtml.
// Nothing from outside is ever inserted as raw HTML: it is rebuilt element by element
// from a short list of allowed tags before it is stored or shown.
function normColor(value) {
  const v = String(value || "").trim();
  if (!COLOR_RE.test(v)) return "";
  const probe = document.createElement("span");
  probe.style.color = v;
  return probe.style.color;            // browsers return rgb(r, g, b)
}

function isBlockTag(tag) { return tag === "div" || tag === "p" || tag === "ul" || tag === "ol" || tag === "li"; }

function cleanChildren(src, out, inList) {
  const kids = src.childNodes;
  for (let i = 0; i < kids.length; i++) {
    const n = kids[i];
    if (n.nodeType === 3) {
      const t = n.nodeValue;
      if (/^\s*$/.test(t) && (t.indexOf("\n") !== -1 || inList)) continue;   // layout whitespace
      out.appendChild(document.createTextNode(t));
    } else if (n.nodeType === 1) {
      cleanElement(n, out, inList);
    }
  }
}

function cleanElement(n, out, inList) {
  const tag = n.tagName.toLowerCase();
  if (DROP_TAGS[tag]) return;

  if (tag === "br") { out.appendChild(document.createElement("br")); return; }
  if (tag === "ul" || tag === "ol") {
    const ul = document.createElement("ul");
    cleanChildren(n, ul, true);
    if (ul.childNodes.length) out.appendChild(ul);
    return;
  }
  if (tag === "li" && inList) {
    const li = document.createElement("li");
    cleanChildren(n, li, false);
    out.appendChild(li);
    return;
  }
  if (isBlockTag(tag)) {                         // div, p, and a stray li
    const div = document.createElement("div");
    cleanChildren(n, div, false);
    out.appendChild(div);
    return;
  }

  // Inline: work out the look, then wrap the content in the matching allowed tags.
  let bold = tag === "b" || tag === "strong";
  let italic = tag === "i" || tag === "em";
  let underline = tag === "u";
  let color = "";
  let back = "";
  if (tag === "font" && n.getAttribute("color")) color = normColor(n.getAttribute("color"));
  if (n.style) {
    const st = n.style;
    const weight = st.fontWeight;
    if (weight === "bold" || weight === "bolder" || parseInt(weight, 10) >= 600) bold = true;
    if (st.fontStyle === "italic") italic = true;
    if ((st.textDecorationLine || st.textDecoration || "").indexOf("underline") !== -1) underline = true;
    if (st.color) color = normColor(st.color);
    if (st.backgroundColor && st.backgroundColor !== "transparent") back = normColor(st.backgroundColor);
  }
  if (color === INK_COLOR) color = "";
  if (back === "rgba(0, 0, 0, 0)") back = "";

  let target = out;
  [["b", bold], ["i", italic], ["u", underline]].forEach(function (pair) {
    if (!pair[1]) return;
    const el = document.createElement(pair[0]);
    target.appendChild(el);
    target = el;
  });
  if (color || back) {
    const span = document.createElement("span");
    if (color) span.style.color = color;
    if (back) span.style.backgroundColor = back;
    target.appendChild(span);
    target = span;
  }
  cleanChildren(n, target, false);
}

// Removes empty lines at the start and end.
function trimFragment(frag) {
  function empty(n) {
    if (n.nodeType === 3) return /^\s*$/.test(n.nodeValue);
    if (n.nodeType !== 1) return true;
    const tag = n.tagName.toLowerCase();
    if (tag === "br") return true;
    if (tag === "div") return Array.prototype.every.call(n.childNodes, empty);
    return false;
  }
  while (frag.firstChild && empty(frag.firstChild)) frag.removeChild(frag.firstChild);
  while (frag.lastChild && empty(frag.lastChild)) frag.removeChild(frag.lastChild);
  return frag;
}

// Turns any HTML (or editor contents) into a clean fragment.
function sanitizeToFragment(html) {
  const frag = document.createDocumentFragment();
  if (typeof html !== "string" || html.length > MAX_RICH_LENGTH) return frag;
  const doc = new DOMParser().parseFromString("<body>" + html + "</body>", "text/html");
  cleanChildren(doc.body, frag, false);
  return trimFragment(frag);
}

function fragmentToHTML(frag) {
  const box = document.createElement("div");
  box.appendChild(frag.cloneNode(true));
  return box.innerHTML;
}

// Plain text of a clean fragment: line breaks for blocks and <br>, a dash-free "• " for list items.
function fragmentToText(frag) {
  let out = "";
  function newline() { if (out !== "" && out[out.length - 1] !== "\n") out += "\n"; }
  function walk(node) {
    for (let i = 0; i < node.childNodes.length; i++) {
      const n = node.childNodes[i];
      if (n.nodeType === 3) { out += n.nodeValue; continue; }
      const tag = n.tagName.toLowerCase();
      if (tag === "br") { out += "\n"; continue; }
      if (tag === "li") { newline(); out += "• "; walk(n); newline(); continue; }
      if (tag === "div" || tag === "ul") { newline(); walk(n); newline(); continue; }
      walk(n);
    }
  }
  walk(frag);
  return out.replace(/\n+$/, "");
}

// Does the fragment contain anything beyond plain lines?
function hasFormatting(frag) {
  return !!(frag.querySelector && frag.querySelector("b, i, u, ul, span"));
}

// Reads an editor's contents into the card: plain text always, HTML only when formatted.
function storeRich(card, side, html) {
  const frag = sanitizeToFragment(html);
  const text = fragmentToText(frag).trim();   // stray spaces at the ends are not kept
  card[side] = text;
  if (hasFormatting(frag) && text.trim() !== "") card[side + "Html"] = fragmentToHTML(frag);
  else delete card[side + "Html"];
}

// What to put in an editor for a card side.
function editorHTML(card, side) {
  const html = card[side + "Html"];
  if (typeof html === "string" && html !== "") return fragmentToHTML(sanitizeToFragment(html));
  const lines = card[side].split("\n");
  return lines.map(function (line) {
    const div = document.createElement("div");
    if (line === "") div.appendChild(document.createElement("br"));
    else div.textContent = line;
    return div.outerHTML;
  }).join("");
}

// Shows a card side in the study view.
function showRichText(el, card, side) {
  el.textContent = "";
  const html = card[side + "Html"];
  if (typeof html === "string" && html !== "") el.appendChild(sanitizeToFragment(html));
  else el.textContent = card[side];
}

// Cleans the HTML copies in data that was loaded or imported.
function cleanRichText(decks) {
  decks.forEach(function (d) {
    d.cards.forEach(function (c) {
      ["front", "back"].forEach(function (side) {
        const key = side + "Html";
        if (!(key in c)) return;
        if (typeof c[key] !== "string") { delete c[key]; return; }
        storeRich(c, side, c[key]);
      });
    });
  });
  return decks;
}

// ---------- Dialog (naming and confirming) ----------
let dialogResolve = null;

// options: title, message, input (bool), value, placeholder, okLabel, danger, hideCancel
// Resolves with the typed text (input dialogs), true (confirm dialogs), or null if cancelled.
function openDialog(options) {
  return new Promise(function (resolve) {
    dialogResolve = resolve;
    dialogTitle.textContent = options.title;
    dialogMessage.textContent = options.message || "";
    dialogMessage.classList.toggle("hidden", !options.message);
    dialogInput.classList.toggle("hidden", !options.input);
    dialogInput.value = options.value || "";
    dialogInput.placeholder = options.placeholder || "";
    dialogOk.textContent = options.okLabel || "OK";
    dialogOk.classList.toggle("danger-solid", !!options.danger);
    dialogOk.classList.toggle("primary", !options.danger);
    dialogCancel.classList.toggle("hidden", !!options.hideCancel);
    dialogEl.showModal();
    if (options.input) {
      dialogInput.focus();
      dialogInput.select();
    }
  });
}

function closeDialog(result) {
  if (dialogEl.open) dialogEl.close();
  const resolve = dialogResolve;
  dialogResolve = null;
  if (resolve) resolve(result);
}

dialogForm.addEventListener("submit", function (e) {
  e.preventDefault();
  if (dialogInput.classList.contains("hidden")) {
    closeDialog(true);
    return;
  }
  const value = dialogInput.value.trim();
  if (!value) {
    dialogInput.focus();
    return;
  }
  closeDialog(value);
});

dialogCancel.addEventListener("click", function () { closeDialog(null); });

dialogEl.addEventListener("cancel", function (e) {
  e.preventDefault();
  closeDialog(null);
});

// ---------- Sidebar drawer (small screens) ----------
function openSidebar() {
  sidebarEl.classList.add("open");
  scrimEl.classList.add("show");
}

function closeSidebar() {
  sidebarEl.classList.remove("open");
  scrimEl.classList.remove("show");
}

$("menuBtn").addEventListener("click", openSidebar);
scrimEl.addEventListener("click", closeSidebar);

// ---------- Sidebar: folders and decks ----------
// A star button for a folder or deck. Starred items are also listed under Favorites at the top.
function starButton(kind, item, favorite) {
  const on = item.starred === true;
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "icon-btn star-btn" + (on ? " on" : "");
  btn.dataset.key = (favorite ? "fav-star:" : "star:") + kind + ":" + item.id;
  btn.innerHTML = ICONS.star;
  btn.setAttribute("aria-pressed", on ? "true" : "false");
  const label = on ? "Remove " + item.name + " from favorites" : "Add " + item.name + " to favorites";
  btn.title = on ? "Remove from favorites" : "Add to favorites";
  btn.setAttribute("aria-label", label);
  btn.addEventListener("click", function (e) {
    e.stopPropagation();
    if (on) delete item.starred; else item.starred = true;
    saveData();
    renderSidebar();
  });
  return btn;
}

// Opens a folder in the full list and moves to it.
function revealFolder(folder) {
  folder.collapsed = false;
  saveData();
  renderSidebar();
  const keyed = folderTree.querySelectorAll("[data-key]");
  for (let i = 0; i < keyed.length; i++) {
    if (keyed[i].dataset.key === "f:" + folder.id) {
      keyed[i].focus();
      keyed[i].scrollIntoView({ block: "nearest" });
      break;
    }
  }
}

// The Favorites list at the top: starred folders first, then starred decks.
function buildFavorites() {
  const folders = data.folders.filter(function (f) { return f.starred === true; });
  const decks = [];
  data.folders.forEach(function (f) {
    f.decks.forEach(function (d) { if (d.starred === true) decks.push({ folder: f, deck: d }); });
  });
  if (folders.length === 0 && decks.length === 0) return null;

  const box = document.createElement("section");
  box.className = "favorites";
  box.setAttribute("aria-labelledby", "favTitle");
  const title = document.createElement("h2");
  title.id = "favTitle";
  title.className = "fav-title";
  title.textContent = "Favorites";
  box.appendChild(title);

  folders.forEach(function (folder) {
    const row = document.createElement("div");
    row.className = "row fav-row";
    const main = document.createElement("button");
    main.type = "button";
    main.className = "row-main";
    main.dataset.key = "sf:" + folder.id;
    main.title = "Show this folder in the list";
    main.appendChild(iconSpan("folder-ico", ICONS.folder));
    const name = document.createElement("span");
    name.className = "row-name";
    name.textContent = folder.name;
    main.appendChild(name);
    main.addEventListener("click", function () { revealFolder(folder); });
    row.appendChild(main);
    row.appendChild(starButton("f", folder, true));
    box.appendChild(row);
  });

  decks.forEach(function (pair) {
    const isActive = pair.deck.id === data.currentDeckId;
    const row = document.createElement("div");
    row.className = "row fav-row" + (isActive ? " active" : "");
    const main = document.createElement("button");
    main.type = "button";
    main.className = "row-main";
    main.dataset.key = "sd:" + pair.deck.id;
    if (isActive) main.setAttribute("aria-current", "true");
    const name = document.createElement("span");
    name.className = "row-name";
    name.textContent = pair.deck.name;
    main.appendChild(name);
    const where = document.createElement("span");
    where.className = "fav-where";
    where.textContent = pair.folder.name;
    main.appendChild(where);
    main.addEventListener("click", function () { selectDeck(pair.deck.id); });
    row.appendChild(main);
    row.appendChild(starButton("d", pair.deck, true));
    box.appendChild(row);
  });
  return box;
}

// Writes text into an element, wrapping the part that matches the search in <mark>.
function setNameText(el, text) {
  el.textContent = "";
  const q = searchQuery.toLowerCase();
  const at = q ? text.toLowerCase().indexOf(q) : -1;
  if (at < 0) {
    el.textContent = text;
    return;
  }
  el.appendChild(document.createTextNode(text.slice(0, at)));
  const mark = document.createElement("mark");
  mark.textContent = text.slice(at, at + q.length);
  el.appendChild(mark);
  el.appendChild(document.createTextNode(text.slice(at + q.length)));
}

function matchesSearch(text) {
  return text.toLowerCase().indexOf(searchQuery.toLowerCase()) !== -1;
}

function renderSidebar() {
  const focused = document.activeElement;
  const focusKey = focused && focused.dataset ? focused.dataset.key : null;

  folderTree.innerHTML = "";

  if (data.folders.length === 0) {
    const p = document.createElement("p");
    p.className = "tree-empty";
    p.textContent = "No folders yet. Select New folder to create one.";
    folderTree.appendChild(p);
    return;
  }

  // While searching, show only folders that match, or that hold a deck that matches.
  // A matching folder shows all of its decks; otherwise just the matching decks.
  const searching = searchQuery !== "";
  let shownFolders = 0;
  let shownDecks = 0;
  if (!searching) {
    const favs = buildFavorites();
    if (favs) folderTree.appendChild(favs);
  }

  data.folders.forEach(function (folder) {
    const folderMatches = searching && matchesSearch(folder.name);
    const decksToShow = !searching || folderMatches
      ? folder.decks
      : folder.decks.filter(function (d) { return matchesSearch(d.name); });
    if (searching && !folderMatches && decksToShow.length === 0) return;
    shownFolders++;
    shownDecks += searching ? decksToShow.length : 0;

    const group = document.createElement("div");
    group.className = "folder";

    // Folder row
    const row = document.createElement("div");
    const folderCollapsed = searching ? false : folder.collapsed;
    row.className = "row folder-row" + (folderCollapsed ? "" : " open");

    const main = document.createElement("button");
    main.type = "button";
    main.className = "row-main";
    main.dataset.key = "f:" + folder.id;
    main.setAttribute("aria-expanded", folderCollapsed ? "false" : "true");
    main.appendChild(iconSpan("chev", ICONS.chevron));
    main.appendChild(iconSpan("folder-ico", ICONS.folder));

    const name = document.createElement("span");
    name.className = "row-name";
    setNameText(name, folder.name);
    main.appendChild(name);

    const count = document.createElement("span");
    count.className = "row-count";
    count.textContent = String(folder.decks.length);
    main.appendChild(count);

    const actions = document.createElement("div");
    actions.className = "row-actions";
    actions.appendChild(iconButton("edit", "Rename folder", function () { renameFolder(folder); }));
    actions.appendChild(iconButton("trash", "Delete folder", function () { deleteFolder(folder); }));

    row.appendChild(main);
    row.appendChild(starButton("f", folder, false));
    row.appendChild(actions);
    group.appendChild(row);

    // Decks in this folder
    const list = document.createElement("div");
    list.className = "deck-list" + (folderCollapsed ? " hidden" : "");

    decksToShow.forEach(function (deck) {
      const isActive = deck.id === data.currentDeckId;

      const drow = document.createElement("div");
      drow.className = "row deck-row" + (isActive ? " active" : "");

      const dmain = document.createElement("button");
      dmain.type = "button";
      dmain.className = "row-main";
      dmain.dataset.key = "d:" + deck.id;
      if (isActive) dmain.setAttribute("aria-current", "true");

      const dname = document.createElement("span");
      dname.className = "row-name";
      setNameText(dname, deck.name);
      dmain.appendChild(dname);

      const dcount = document.createElement("span");
      dcount.className = "row-count";
      dcount.textContent = String(liveCards(deck).length);
      dmain.appendChild(dcount);

      dmain.addEventListener("click", function () { selectDeck(deck.id); });

      const dactions = document.createElement("div");
      dactions.className = "row-actions";
      dactions.appendChild(iconButton("edit", "Rename deck", function () { renameDeck(deck); }));
      dactions.appendChild(iconButton("trash", "Delete deck", function () { deleteDeck(folder, deck); }));

      drow.appendChild(dmain);
      drow.appendChild(starButton("d", deck, false));
      drow.appendChild(dactions);
      list.appendChild(drow);
    });

    const add = document.createElement("button");
    add.type = "button";
    add.className = "add-deck";
    add.innerHTML = ICONS.plus;
    add.appendChild(document.createTextNode("Add deck"));
    add.addEventListener("click", function () { addDeck(folder); });
    if (!searching) list.appendChild(add);

    group.appendChild(list);

    // Expand or collapse without redrawing, so keyboard focus stays put
    main.addEventListener("click", function () {
      if (searching) {
        // Open this folder: clear the search and show the folder expanded in the full list.
        folder.collapsed = false;
        saveData();
        setSearch("");
        const keyed = folderTree.querySelectorAll("[data-key]");
        for (let i = 0; i < keyed.length; i++) {
          if (keyed[i].dataset.key === "f:" + folder.id) {
            keyed[i].focus();
            keyed[i].scrollIntoView({ block: "nearest" });
            break;
          }
        }
        return;
      }
      folder.collapsed = !folder.collapsed;
      row.classList.toggle("open", !folder.collapsed);
      main.setAttribute("aria-expanded", folder.collapsed ? "false" : "true");
      list.classList.toggle("hidden", folder.collapsed);
      saveData();
    });

    folderTree.appendChild(group);
  });

  if (searching && shownFolders === 0) {
    const none = document.createElement("p");
    none.className = "tree-empty";
    none.setAttribute("role", "status");
    none.textContent = 'No folders or decks match "' + searchQuery + '".';
    folderTree.appendChild(none);
    searchStatus.textContent = "No matches";
  } else {
    searchStatus.textContent = searching
      ? plural(shownFolders, "folder") + " and " + plural(shownDecks, "deck") + " shown"
      : "";
  }

  if (focusKey) {
    // A starred item's Favorites row can disappear; then focus goes to the same item in the list.
    const tries = [focusKey];
    if (focusKey.indexOf("fav-star:") === 0) tries.push("star:" + focusKey.slice(9));
    const keyed = folderTree.querySelectorAll("[data-key]");
    outer: for (let t = 0; t < tries.length; t++) {
      for (let i = 0; i < keyed.length; i++) {
        if (keyed[i].dataset.key === tries[t]) {
          keyed[i].focus();
          break outer;
        }
      }
    }
  }
}

// ---------- Sidebar search ----------
function setSearch(value) {
  searchInput.value = value;
  searchQuery = value.trim();
  searchClear.classList.toggle("hidden", value === "");
  renderSidebar();
}

searchInput.addEventListener("input", function () { setSearch(searchInput.value); });
searchInput.addEventListener("keydown", function (e) {
  if (e.key === "Escape" && searchInput.value !== "") {
    e.preventDefault();
    e.stopPropagation();
    setSearch("");
  } else if (e.key === "Enter") {
    // Enter opens the first deck in the results, if there is one.
    const first = folderTree.querySelector(".deck-row .row-main");
    if (first) first.click();
  }
});
searchClear.addEventListener("click", function () {
  setSearch("");
  searchInput.focus();
});

function selectDeck(id) {
  data.currentDeckId = id;
  saveData();
  closeEditor();
  startSession();
  renderAll();
  closeSidebar();
}

async function newFolder() {
  const name = await openDialog({
    title: "New folder",
    input: true,
    placeholder: "Folder name",
    okLabel: "Create folder"
  });
  if (!name) return;
  data.folders.push({ id: uid(), name: name, collapsed: false, decks: [] });
  saveData();
  renderAll();
}

async function renameFolder(folder) {
  const name = await openDialog({
    title: "Rename folder",
    input: true,
    value: folder.name,
    okLabel: "Save"
  });
  if (!name) return;
  folder.name = name;
  saveData();
  renderAll();
}

async function deleteFolder(folder) {
  const n = folder.decks.length;
  const message = n === 0
    ? 'Delete the folder "' + folder.name + '"?'
    : 'Delete the folder "' + folder.name + '" and its ' + n + (n === 1 ? " deck" : " decks") + "? This can't be undone.";
  const ok = await openDialog({ title: "Delete folder?", message: message, okLabel: "Delete folder", danger: true });
  if (!ok) return;
  data.folders = data.folders.filter(function (f) { return f.id !== folder.id; });
  ensureCurrent();
  saveData();
  closeEditor();
  startSession();
  renderAll();
}

async function addDeck(folder) {
  const name = await openDialog({
    title: 'New deck in "' + folder.name + '"',
    input: true,
    placeholder: "Deck name",
    okLabel: "Create deck"
  });
  if (!name) return;
  const deck = { id: uid(), name: name, cards: [] };
  folder.decks.push(deck);
  folder.collapsed = false;
  data.currentDeckId = deck.id;
  saveData();
  closeEditor();
  startSession();
  renderAll();
  closeSidebar();
}

async function renameDeck(deck) {
  const name = await openDialog({
    title: "Rename deck",
    input: true,
    value: deck.name,
    okLabel: "Save"
  });
  if (!name) return;
  deck.name = name;
  saveData();
  renderAll();
}

async function deleteDeck(folder, deck) {
  const n = deck.cards.length;
  const message = n === 0
    ? 'Delete the deck "' + deck.name + '"?'
    : 'Delete the deck "' + deck.name + '" and its ' + n + (n === 1 ? " card" : " cards") + "? This can't be undone.";
  const ok = await openDialog({ title: "Delete deck?", message: message, okLabel: "Delete deck", danger: true });
  if (!ok) return;
  folder.decks = folder.decks.filter(function (d) { return d.id !== deck.id; });
  ensureCurrent();
  saveData();
  closeEditor();
  startSession();
  renderAll();
}

$("newFolderBtn").addEventListener("click", newFolder);

// ---------- Main area ----------
function renderMain() {
  const found = findDeck(data.currentDeckId);
  const hasDeck = !!found;

  deckView.classList.toggle("hidden", !hasDeck);
  emptyState.classList.toggle("hidden", hasDeck);
  editBtn.classList.toggle("hidden", !hasDeck);

  if (!hasDeck) {
    editing = false;
    deckTitle.textContent = "Flashcards";
    document.title = "Flashcards";
    if (data.folders.length === 0) {
      $("emptyTitle").textContent = "No folders yet";
      $("emptyText").textContent = "Create a folder to group your decks by class or topic.";
      $("emptyBtn").textContent = "New folder";
      emptyAction = newFolder;
    } else {
      const first = data.folders[0];
      $("emptyTitle").textContent = "No decks yet";
      $("emptyText").textContent = "Add a deck, then add the cards you want to study.";
      $("emptyBtn").textContent = 'Add deck to "' + first.name + '"';
      emptyAction = function () { addDeck(first); };
    }
    return;
  }

  deckTitle.textContent = found.deck.name;
  document.title = found.deck.name + " - Flashcards";

  moveSelect.innerHTML = "";
  data.folders.forEach(function (f) {
    const opt = document.createElement("option");
    opt.value = f.id;
    opt.textContent = f.name;
    if (f.id === found.folder.id) opt.selected = true;
    moveSelect.appendChild(opt);
  });
}

$("emptyBtn").addEventListener("click", function () {
  if (emptyAction) emptyAction();
});

moveSelect.addEventListener("change", function () {
  const found = findDeck(data.currentDeckId);
  if (!found) return;
  const target = data.folders.find(function (f) { return f.id === moveSelect.value; });
  if (!target || target === found.folder) return;
  found.folder.decks = found.folder.decks.filter(function (d) { return d.id !== found.deck.id; });
  target.decks.push(found.deck);
  target.collapsed = false;
  saveData();
  renderAll();
});

function renderAll() {
  renderSidebar();
  renderMain();
  renderMode();
  renderEditor();
  renderStudy();
}

// ---------- Study ----------
// Every card remembers when it is next due (card.due, in milliseconds).
// A card with no due time is new and counts as due right now.
// The queue holds the ids of the cards that are due, in the order they will show.

// A card needs text on both sides to be studied.
// A side has something when it has text or at least one picture.
function hasSide(card, side) {
  return card[side].trim() !== "" || sideImages(card, side).length > 0;
}

function isComplete(card) {
  return hasSide(card, "front") && hasSide(card, "back");
}

function liveCards(deck) {
  return deck.cards.filter(isComplete);
}

// The time the person picked for this card, or 0 for a card with no review time.
function pickedDueAt(card) {
  return typeof card.due === "number" && isFinite(card.due) ? card.due : 0;
}

// The first local midnight after the given time.
function nextMidnightAfter(time) {
  const d = new Date(time);
  d.setHours(24, 0, 0, 0);
  return d.getTime();
}

// When the card really comes back. With the midnight setting on, that is the picked time
// or the first midnight after the card was reviewed, whichever is sooner.
function dueAt(card) {
  const picked = pickedDueAt(card);
  if (picked === 0 || !settings.midnightReset) return picked;
  if (typeof card.rated !== "number" || !isFinite(card.rated)) return picked;
  return Math.min(picked, nextMidnightAfter(card.rated));
}

function isDue(card) {
  return dueAt(card) <= Date.now();
}

function plural(n, word) {
  return n + " " + word + (n === 1 ? "" : "s");
}

// "45 seconds", "12 minutes", "3 hours 20 minutes", "1 day 2 hours"
function formatWait(ms) {
  const totalSec = Math.max(1, Math.ceil(ms / 1000));
  if (totalSec < 60) return plural(totalSec, "second");

  const totalMin = Math.ceil(totalSec / 60);
  if (totalMin < 60) return plural(totalMin, "minute");

  const totalHr = Math.floor(totalMin / 60);
  const min = totalMin % 60;
  if (totalHr < 24) return plural(totalHr, "hour") + (min ? " " + plural(min, "minute") : "");

  const days = Math.floor(totalHr / 24);
  const hr = totalHr % 24;
  return plural(days, "day") + (hr ? " " + plural(hr, "hour") : "");
}

function nextDueMs(deck) {
  const now = Date.now();
  let next = Infinity;
  liveCards(deck).forEach(function (c) {
    const d = dueAt(c);
    if (d > now && d < next) next = d;
  });
  return next === Infinity ? null : next - now;
}

function startSession() {
  const deck = currentDeck();
  simplePos = 0;
  simpleRound = 1;
  simpleResult = [];
  simpleList = deck ? liveCards(deck).map(function (c) { return c.id; }) : [];
  const ids = deck ? liveCards(deck).filter(isDue).map(function (c) { return c.id; }) : [];
  queue = $("shuffleBox").checked ? shuffle(ids) : ids;
  showingBack = false;
  renderStudy();
}

// Adds cards that have just come due to the end of the queue.
// Returns true if any were added.
function refreshQueue() {
  const deck = currentDeck();
  if (!deck) return false;
  const known = new Set(queue);
  const fresh = liveCards(deck)
    .filter(function (c) { return isDue(c) && !known.has(c.id); })
    .sort(function (a, b) { return dueAt(a) - dueAt(b); });
  fresh.forEach(function (c) { queue.push(c.id); });
  return fresh.length > 0;
}

function currentCard() {
  const deck = currentDeck();
  if (deck && settings.simpleMode) {
    const id = simpleList[simplePos];
    return liveCards(deck).find(function (c) { return c.id === id; }) || null;
  }
  if (!deck || queue.length === 0) return null;
  return liveCards(deck).find(function (c) { return c.id === queue[0]; }) || null;
}

// Shows the pictures for the side of the card that is facing up.
function showCardImages(card) {
  const side = showingBack ? "back" : "front";
  fillImages(cardImages, sideImages(card, side), function (url, i) {
    const img = document.createElement("img");
    img.src = url;
    img.alt = "Picture " + (i + 1) + " on the " + side + " of the card";
    img.draggable = false;
    return img;
  }, function () {
    const note = document.createElement("span");
    note.className = "img-missing";
    note.textContent = "Picture not available on this device.";
    return note;
  });
}

function applyImageOrder() {
  cardEl.classList.toggle("images-above", settings.imagesAbove);
}

function renderStudy() {
  const deck = currentDeck();
  updateUndoBtn();
  cardImages.textContent = "";

  intervalWrap.classList.add("hidden");
  flipBtn.classList.remove("hidden");
  wrongBtn.classList.add("hidden");
  rightBtn.classList.add("hidden");
  restartBtn.classList.add("hidden");
  $("resetBtn").classList.toggle("hidden", settings.simpleMode);
  $("shuffleBox").disabled = settings.simpleMode;
  $("shuffleBox").title = settings.simpleMode ? "Cards stay in deck order while review times are skipped" : "";
  $("studyHint").textContent = settings.simpleMode
    ? "Keyboard: Space flips the card. Then press the right arrow if you got it right, or the left arrow if you missed it."
    : "Keyboard: Space flips the card. Then press 1 to 4 to pick a time.";

  if (!deck) return;

  const total = liveCards(deck).length;
  const scheduled = liveCards(deck).filter(function (c) { return !isDue(c); }).length;
  const card = currentCard();

  barFill.style.width = (total > 0 ? (scheduled / total) * 100 : 0) + "%";

  if (total === 0) {
    progressEl.textContent = "";
    cardLabel.textContent = "";
    cardText.textContent = "This deck has no cards yet. Select Edit to add some.";
    flipBtn.classList.add("hidden");
    return;
  }

  if (settings.simpleMode) {
    const count = simpleList.length;
    barFill.style.width = (count > 0 ? Math.min(100, (simplePos / count) * 100) : 0) + "%";
    if (!card) {
      const missed = simpleMissedIds();
      cardLabel.textContent = "";
      flipBtn.classList.add("hidden");
      restartBtn.classList.remove("hidden");
      if (missed.length === 0) {
        progressEl.textContent = simpleRound === 1 ? "Done" : "Done after " + simpleRound + " rounds";
        cardText.textContent = "Every card answered correctly. Nice work.";
        restartBtn.textContent = "Start over";
      } else {
        progressEl.textContent = "Round " + simpleRound + " finished";
        cardText.textContent = (count - missed.length) + " correct, " + missed.length + " to try again.";
        restartBtn.textContent = "Retry " + plural(missed.length, "missed card");
      }
      return;
    }
    progressEl.textContent = (simpleRound > 1 ? "Retry round " + simpleRound + ": " : "") + "Card " + (simplePos + 1) + " of " + count;
    cardLabel.textContent = showingBack ? "Back" : "Front";
    showRichText(cardText, card, showingBack ? "back" : "front");
    showCardImages(card);
    if (showingBack) {
      flipBtn.classList.add("hidden");
      wrongBtn.classList.remove("hidden");
      rightBtn.classList.remove("hidden");
    }
    return;
  }

  if (!card) {
    const wait = nextDueMs(deck);
    progressEl.textContent = plural(scheduled, "card") + " scheduled for later";
    cardLabel.textContent = "";
    cardText.textContent = wait === null
      ? "No cards are due right now."
      : "You're caught up. The next card is due in " + formatWait(wait) + ".";
    flipBtn.classList.add("hidden");
    return;
  }

  progressEl.textContent = queue.length + " due now, " + scheduled + " scheduled for later";
  cardLabel.textContent = showingBack ? "Back" : "Front";
  showRichText(cardText, card, showingBack ? "back" : "front");
  showCardImages(card);

  if (showingBack) {
    flipBtn.classList.add("hidden");
    intervalWrap.classList.remove("hidden");
  }
}

function flip() {
  if (!currentCard()) return;
  const fromButton = document.activeElement === flipBtn;
  showingBack = !showingBack;
  renderStudy();
  // The Flip button hides once the card is flipped, so keep keyboard focus on the card.
  if (fromButton) cardEl.focus({ preventScroll: true });
}

// ---- Undo: remembers the last ratings so a wrong button can be taken back ----
const undoBtn = $("undoBtn");
let undoStack = [];   // newest last: { deckId, cardId, due, rated }
const UNDO_LIMIT = 30;

// Ratings that can still be undone in the deck on screen.
function undoEntries() {
  const deck = currentDeck();
  if (!deck) return [];
  return undoStack.filter(function (u) {
    return u.deckId === deck.id && liveCards(deck).some(function (c) { return c.id === u.cardId; });
  });
}

function updateUndoBtn() {
  $("undoLabel").textContent = settings.simpleMode ? "Previous" : "Undo";
  undoBtn.title = settings.simpleMode ? "Go back to the previous card" : "Go back to the card you just rated (Ctrl+Z)";
  undoBtn.disabled = settings.simpleMode ? simplePos === 0 : undoEntries().length === 0;
}

// Skip-review-times mode: mark a card right or wrong, and go back one card.
function simpleMissedIds() {
  return simpleList.filter(function (id, i) { return simpleResult[i] === "wrong"; });
}

function markCard(right) {
  if (!settings.simpleMode || !showingBack || !currentCard()) return;
  const fromButton = document.activeElement === wrongBtn || document.activeElement === rightBtn;
  simpleResult[simplePos] = right ? "right" : "wrong";
  simplePos++;
  showingBack = false;
  renderStudy();
  // The two buttons hide again, so keep keyboard focus on the card (or the button at the end of a round).
  if (fromButton) (currentCard() ? cardEl : restartBtn).focus({ preventScroll: true });
}

// After the last card of a round: retry the missed ones, or start over when none were missed.
function simpleNextRound() {
  const missed = simpleMissedIds();
  if (missed.length === 0) {
    startSession();
  } else {
    simpleList = missed;
    simpleResult = [];
    simplePos = 0;
    simpleRound++;
    showingBack = false;
    renderStudy();
  }
  cardEl.focus({ preventScroll: true });
}

function simpleBack() {
  if (simplePos === 0) return;
  simplePos--;
  simpleResult.length = simplePos;   // forget the answer for the card we are returning to
  showingBack = false;
  renderStudy();
  cardEl.focus({ preventScroll: true });
}

function undo() {
  if (settings.simpleMode) { simpleBack(); return; }
  const entries = undoEntries();
  if (entries.length === 0) return;
  const deck = currentDeck();
  const entry = entries[entries.length - 1];
  undoStack.splice(undoStack.indexOf(entry), 1);
  const card = deck.cards.find(function (c) { return c.id === entry.cardId; });

  // Put the card back exactly as it was before it was rated.
  if (typeof entry.due === "number") card.due = entry.due; else delete card.due;
  if (typeof entry.rated === "number") card.rated = entry.rated; else delete card.rated;

  // Show it again right away, on its back, so the right time can be picked.
  queue = queue.filter(function (id) { return id !== card.id; });
  queue.unshift(card.id);
  showingBack = true;
  saveData();
  renderStudy();
  intervalBtns[0].focus({ preventScroll: true });
}

// Called when the person picks how long until they see this card again.
function schedule(ms) {
  const card = currentCard();
  if (settings.simpleMode || !card || !showingBack) return;
  const active = document.activeElement;
  const fromButton = !!active && active.classList.contains("interval-btn");
  const now = Date.now();
  const deckNow = currentDeck();
  undoStack.push({ deckId: deckNow.id, cardId: card.id, due: card.due, rated: card.rated });
  if (undoStack.length > UNDO_LIMIT) undoStack.shift();
  card.due = now + ms;
  card.rated = now;
  queue.shift();
  showingBack = false;
  saveData();
  renderStudy();
  // The time buttons hide after a choice, so keep keyboard focus on the card.
  if (fromButton) cardEl.focus({ preventScroll: true });
}

// Once a second: bring back cards whose time is up, and keep the countdown fresh.
function tick() {
  if (!currentDeck() || settings.simpleMode) return;
  const added = refreshQueue();
  if (added || !currentCard()) renderStudy();
}

async function resetSchedule() {
  const deck = currentDeck();
  if (!deck) return;
  const waiting = liveCards(deck).filter(function (c) { return !isDue(c); }).length;
  if (waiting === 0) {
    startSession();
    return;
  }
  const ok = await openDialog({
    title: "Reset review times?",
    message: 'Every card in "' + deck.name + '" will be due right now. The times you picked are cleared.',
    okLabel: "Reset times",
    danger: true
  });
  if (!ok) return;
  undoStack = undoStack.filter(function (u) { return u.deckId !== deck.id; });
  deck.cards.forEach(function (c) { delete c.due; delete c.rated; });
  saveData();
  startSession();
}

cardEl.addEventListener("click", flip);
flipBtn.addEventListener("click", flip);
intervalBtns.forEach(function (btn) {
  btn.addEventListener("click", function () { schedule(Number(btn.dataset.ms)); });
});
$("resetBtn").addEventListener("click", resetSchedule);
undoBtn.addEventListener("click", undo);
wrongBtn.addEventListener("click", function () { markCard(false); });
rightBtn.addEventListener("click", function () { markCard(true); });
restartBtn.addEventListener("click", simpleNextRound);
$("shuffleBox").addEventListener("change", startSession);

setInterval(tick, 1000);
document.addEventListener("visibilitychange", function () {
  if (!document.hidden) tick();
});

document.addEventListener("keydown", function (e) {
  if (e.key === "Escape" && !dialogEl.open && sidebarEl.classList.contains("open")) {
    closeSidebar();
    return;
  }
  if (dialogEl.open || settingsDialog.open) return;

  const tag = (e.target.tagName || "").toLowerCase();
  if (tag === "input" || tag === "textarea" || tag === "select") return;
  if (e.target === resizer) return;
  if (!currentDeck() || studyView.classList.contains("hidden")) return;

  if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === "z") {
    e.preventDefault();
    undo();
  } else if (e.ctrlKey || e.metaKey || e.altKey) {
    return;
  } else if (e.key === " " && tag !== "button") {
    e.preventDefault();
    flip();
  } else if (e.key === "Enter" && e.target === cardEl) {
    e.preventDefault();
    flip();
  } else if (settings.simpleMode && showingBack && (e.key === "ArrowRight" || e.key === "ArrowLeft") && tag !== "select") {
    e.preventDefault();
    markCard(e.key === "ArrowRight");
  } else if (!settings.simpleMode && /^[1-4]$/.test(e.key) && showingBack) {
    schedule(Number(intervalBtns[Number(e.key) - 1].dataset.ms));
  }
});

// ---------- Edit view ----------
// The Edit button swaps the study screen for a list of every card in the deck.
// Each card's front and back can be changed in place, and changes save as you type.
let editDeckId = null;   // the deck the edit view is showing
let saveTimer = null;

function editDeck() {
  const found = editDeckId ? findDeck(editDeckId) : null;
  return found ? found.deck : null;
}

function isBlank(card) {
  return !hasSide(card, "front") && !hasSide(card, "back");
}

// Cards with no text on either side are leftovers from "Add flashcard"; drop them.
function pruneBlankCards() {
  let changed = false;
  data.folders.forEach(function (folder) {
    folder.decks.forEach(function (deck) {
      const kept = deck.cards.filter(function (c) { return !isBlank(c); });
      if (kept.length !== deck.cards.length) {
        deck.cards = kept;
        changed = true;
      }
    });
  });
  if (changed) saveData();
}

function queueSave() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(flushSave, 300);
}

function flushSave() {
  if (saveTimer === null) return;
  clearTimeout(saveTimer);
  saveTimer = null;
  saveData();
  renderSidebar();
}

function saveNow() {
  clearTimeout(saveTimer);
  saveTimer = null;
  saveData();
  renderSidebar();
}

function updateRowWarning(li, card) {
  const hasFront = hasSide(card, "front");
  const hasBack = hasSide(card, "back");
  li.querySelector(".edit-warn").classList.toggle("hidden", hasFront === hasBack);
}

function buildCardRow(card, number) {
  const li = document.createElement("li");
  li.className = "edit-card";
  li.dataset.id = card.id;

  // A small handle at the top of the card: drag it to move the card, or use the arrow keys on it.
  const grip = document.createElement("button");
  grip.type = "button";
  grip.className = "drag-handle";
  grip.title = "Drag to reorder";
  grip.setAttribute("aria-label", "Move card " + number + ". Drag it, or press the up and down arrow keys.");
  grip.innerHTML = '<svg width="22" height="10" viewBox="0 0 22 10" aria-hidden="true"><circle cx="4" cy="2.5" r="1.4"/><circle cx="11" cy="2.5" r="1.4"/><circle cx="18" cy="2.5" r="1.4"/><circle cx="4" cy="7.5" r="1.4"/><circle cx="11" cy="7.5" r="1.4"/><circle cx="18" cy="7.5" r="1.4"/></svg>';
  li.appendChild(grip);

  const head = document.createElement("div");
  head.className = "edit-card-head";
  const title = document.createElement("span");
  title.textContent = "Card " + number;
  head.appendChild(title);
  head.appendChild(iconButton("trash", "Delete card " + number, function () { removeCard(card.id); }));
  li.appendChild(head);

  const sides = document.createElement("div");
  sides.className = "edit-sides";
  [["front", "Front"], ["back", "Back"]].forEach(function (pair) {
    const side = pair[0];
    const field = document.createElement("div");
    field.className = "edit-field";

    const id = "edit-" + card.id + "-" + side;
    const label = document.createElement("div");
    label.className = "edit-label";
    label.textContent = pair[1];

    // A small rich-text box (contenteditable). Plain typing works as before; the toolbar adds formatting.
    const editor = document.createElement("div");
    editor.id = id;
    editor.className = "rich-editor";
    editor.contentEditable = "true";
    editor.setAttribute("role", "textbox");
    editor.setAttribute("aria-multiline", "true");
    editor.dataset.side = side;
    editor.innerHTML = editorHTML(card, side);
    editor.setAttribute("aria-label", pair[1] + " of card " + number);

    field.appendChild(label);
    field.appendChild(editor);

    const pics = document.createElement("div");
    pics.className = "edit-images";
    pics.dataset.side = side;
    const thumbs = document.createElement("div");
    thumbs.className = "thumbs";
    thumbs.setAttribute("role", "list");
    pics.appendChild(thumbs);
    const add = document.createElement("button");
    add.type = "button";
    add.className = "btn small add-image-btn";
    add.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>';
    add.appendChild(document.createTextNode("Add image"));
    add.setAttribute("aria-label", "Add image to " + pair[1].toLowerCase() + " of card " + number);
    const file = document.createElement("input");
    file.type = "file";
    file.accept = "image/*";
    file.multiple = true;
    file.className = "hidden";
    file.tabIndex = -1;
    file.setAttribute("aria-hidden", "true");
    pics.appendChild(add);
    pics.appendChild(file);
    field.appendChild(pics);
    sides.appendChild(field);
  });
  li.appendChild(sides);

  const warn = document.createElement("p");
  warn.className = "edit-warn hidden";
  warn.textContent = "Add text or an image to both sides for this card to appear when you study.";
  li.appendChild(warn);

  const imgError = document.createElement("p");
  imgError.className = "edit-img-error hidden";
  imgError.setAttribute("role", "alert");
  li.appendChild(imgError);

  updateRowWarning(li, card);
  renderThumbs(li, card, "front", number);
  renderThumbs(li, card, "back", number);
  return li;
}

// The little pictures under a side's text box, each with a remove button.
function renderThumbs(li, card, side, number) {
  const box = li.querySelector('.edit-images[data-side="' + side + '"]');
  const thumbs = box.querySelector(".thumbs");
  const ids = sideImages(card, side);
  if (!number) number = Array.prototype.indexOf.call(editList.children, li) + 1;
  const sideName = side === "front" ? "front" : "back";
  fillImages(thumbs, ids, function (url, i) {
    const item = document.createElement("div");
    item.className = "thumb";
    item.setAttribute("role", "listitem");
    const img = document.createElement("img");
    img.src = url;
    img.alt = "Picture " + (i + 1) + " on the " + sideName + " of card " + number;
    const rm = document.createElement("button");
    rm.type = "button";
    rm.className = "thumb-remove";
    rm.dataset.imageId = ids[i];
    rm.title = "Remove picture";
    rm.setAttribute("aria-label", "Remove picture " + (i + 1) + " from the " + sideName + " of card " + number);
    rm.innerHTML = '<svg width="12" height="12" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
    item.appendChild(img);
    item.appendChild(rm);
    return item;
  }, function (i) {
    const item = document.createElement("div");
    item.className = "thumb";
    item.setAttribute("role", "listitem");
    const note = document.createElement("span");
    note.className = "thumb-missing";
    note.textContent = "Not available";
    const rm = document.createElement("button");
    rm.type = "button";
    rm.className = "thumb-remove";
    rm.dataset.imageId = ids[i];
    rm.title = "Remove picture";
    rm.setAttribute("aria-label", "Remove missing picture " + (i + 1) + " from the " + sideName + " of card " + number);
    rm.innerHTML = '<svg width="12" height="12" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
    item.appendChild(note);
    item.appendChild(rm);
    return item;
  });
}

function rowCard(li) {
  const deck = editDeck();
  return deck && li ? deck.cards.find(function (c) { return c.id === li.dataset.id; }) || null : null;
}

function showImageError(li, message) {
  const p = li.querySelector(".edit-img-error");
  p.textContent = message;
  p.classList.toggle("hidden", message === "");
}

// Picking files: shrink each one, store it, and add it to the card.
async function addImagesToCard(li, side, files) {
  const card = rowCard(li);
  if (!card || files.length === 0) return;
  const box = li.querySelector('.edit-images[data-side="' + side + '"]');
  const button = box.querySelector(".add-image-btn");
  const idleLabel = button.lastChild.textContent;
  button.disabled = true;
  button.lastChild.textContent = "Adding…";
  showImageError(li, "");
  const problems = [];

  for (let i = 0; i < files.length; i++) {
    const list = card[side + "Images"] || [];
    if (list.length >= MAX_IMAGES_PER_SIDE) {
      problems.push("Only " + MAX_IMAGES_PER_SIDE + " pictures fit on one side. Some were not added.");
      break;
    }
    try {
      const blob = await prepareImage(files[i]);
      const id = uid() + Math.random().toString(36).slice(2, 6);
      try {
        await putImage(id, blob);
      } catch (e) {
        throw new Error("This browser would not store the picture. Private browsing can cause this.");
      }
      if (!editing || !rowCard(li) || rowCard(li) !== card) {
        deleteImage(id);       // the card was deleted while the picture was being added
        return;
      }
      card[side + "Images"] = (card[side + "Images"] || []).concat(id);
      askForPersistentStorage();
      saveNow();
      updateRowWarning(li, card);
      renderThumbs(li, card, side);
    } catch (e) {
      problems.push(e.message);
    }
  }

  button.disabled = false;
  button.lastChild.textContent = idleLabel;
  if (problems.length) showImageError(li, problems.join(" "));
}

function removeImageFromCard(li, side, id) {
  const card = rowCard(li);
  if (!card) return;
  const rest = sideImages(card, side).filter(function (x) { return x !== id; });
  if (rest.length) card[side + "Images"] = rest; else delete card[side + "Images"];
  deleteImage(id);
  showImageError(li, "");
  saveNow();
  updateRowWarning(li, card);
  renderThumbs(li, card, side);
}

editList.addEventListener("click", function (e) {
  const li = e.target.closest(".edit-card");
  if (!li) return;
  const addBtn = e.target.closest(".add-image-btn");
  if (addBtn) {
    addBtn.closest(".edit-images").querySelector('input[type="file"]').click();
    return;
  }
  const rm = e.target.closest(".thumb-remove");
  if (rm) {
    const side = rm.closest(".edit-images").dataset.side;
    // keep keyboard focus nearby once the picture is gone
    const focusTarget = rm.closest(".edit-images").querySelector(".add-image-btn");
    removeImageFromCard(li, side, rm.dataset.imageId);
    focusTarget.focus();
  }
});

editList.addEventListener("change", function (e) {
  if (e.target.type !== "file") return;
  const li = e.target.closest(".edit-card");
  const side = e.target.closest(".edit-images").dataset.side;
  const files = Array.prototype.slice.call(e.target.files);
  e.target.value = "";
  addImagesToCard(li, side, files);
});

function renderMode() {
  studyView.classList.toggle("hidden", editing);
  editView.classList.toggle("hidden", !editing);
  editBtn.textContent = editing ? "Done" : "Edit";
  editBtn.classList.toggle("primary", editing);
}

function renderEditor() {
  const deck = editDeck();
  if (!editing || !deck) return;

  editList.innerHTML = "";
  if (activeEditor && !activeEditor.isConnected) forgetEditor();
  deck.cards.forEach(function (card, i) {
    editList.appendChild(buildCardRow(card, i + 1));
  });
  $("cardCount").textContent = plural(deck.cards.length, "card");
}

function openEditor() {
  const deck = currentDeck();
  if (!deck) return;
  editing = true;
  editDeckId = deck.id;
  renderMode();
  renderEditor();
}

// Leaves the edit view and tidies up. Safe to call when it is not open.
function closeEditor() {
  if (!editing) return;
  editing = false;

  const deck = editDeck();
  if (deck) {
    deck.cards.forEach(function (c) {
      c.front = c.front.trim();
      c.back = c.back.trim();
    });
    deck.cards = deck.cards.filter(function (c) { return !isBlank(c); });
  }
  editDeckId = null;
  forgetEditor();

  saveNow();
  renderMode();
}

function addCard() {
  const deck = editDeck();
  if (!deck) return;

  const card = { id: uid(), front: "", back: "" };
  deck.cards.push(card);
  queueSave();

  const row = buildCardRow(card, deck.cards.length);
  editList.appendChild(row);
  $("cardCount").textContent = plural(deck.cards.length, "card");
  row.querySelector(".rich-editor").focus();
  row.scrollIntoView({ block: "nearest" });
}

async function removeCard(id) {
  const deck = editDeck();
  if (!deck) return;
  const card = deck.cards.find(function (c) { return c.id === id; });
  if (!card) return;

  if (!isBlank(card)) {
    const ok = await openDialog({
      title: "Delete card?",
      message: "This card will be removed from the deck.",
      okLabel: "Delete card",
      danger: true
    });
    if (!ok) return;
  }

  deck.cards = deck.cards.filter(function (c) { return c.id !== id; });
  saveNow();
  renderEditor();
  addCardBtn.focus();
}

// Typing in any field updates that card.
editList.addEventListener("input", function (e) {
  const editor = e.target.closest ? e.target.closest(".rich-editor") : null;
  if (!editor) return;
  const li = editor.closest(".edit-card");
  const card = rowCard(li);
  if (!card) return;

  storeRich(card, editor.dataset.side, editor.innerHTML);
  updateRowWarning(li, card);
  queueSave();
});

// Paste and drop bring in plain text only, so nothing odd from other pages gets into a card.
editList.addEventListener("paste", function (e) {
  if (!e.target.closest || !e.target.closest(".rich-editor")) return;
  e.preventDefault();
  const text = (e.clipboardData || window.clipboardData).getData("text/plain");
  if (text) document.execCommand("insertText", false, text);
});
editList.addEventListener("dragover", function (e) {
  if (e.target.closest && e.target.closest(".rich-editor")) e.preventDefault();
});
editList.addEventListener("drop", function (e) {
  if (!e.target.closest || !e.target.closest(".rich-editor")) return;
  e.preventDefault();
  const text = e.dataTransfer ? e.dataTransfer.getData("text/plain") : "";
  if (text) document.execCommand("insertText", false, text);
});


// ---- Formatting toolbar ----
// One toolbar for the whole edit view. It formats whichever card box you last used.
const formatBar = $("formatBar");
const fmtButtons = Array.prototype.slice.call(formatBar.querySelectorAll("button"));
// A colour grid: a row of greys from white to black, then ten hues with seven shades each.
const HUES = [
  ["Red", 2, 85], ["Orange", 26, 95], ["Yellow", 50, 100], ["Lime", 90, 70], ["Green", 140, 65],
  ["Teal", 175, 75], ["Blue", 215, 80], ["Indigo", 245, 70], ["Purple", 280, 60], ["Pink", 330, 80]
];
const SHADE_LIGHTNESS = [92, 80, 68, 56, 44, 33, 22];   // lightest first

function hslToHex(h, s, l) {
  s /= 100; l /= 100;
  const k = function (n) { return (n + h / 30) % 12; };
  const a = s * Math.min(l, 1 - l);
  const f = function (n) { return l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1))); };
  const hex = function (x) { return ("0" + Math.round(x * 255).toString(16)).slice(-2); };
  return "#" + hex(f(0)) + hex(f(8)) + hex(f(4));
}

function colorGrid() {
  const grays = [];
  for (let i = 0; i < 10; i++) {
    const v = Math.round(255 - (255 * i) / 9);
    const hex = "#" + ("0" + v.toString(16)).slice(-2).repeat(3);
    grays.push([i === 0 ? "White" : i === 9 ? "Black" : "Gray " + i, hex]);
  }
  const rows = [grays];
  SHADE_LIGHTNESS.forEach(function (light, r) {
    rows.push(HUES.map(function (hue) {
      return [hue[0] + " " + (r + 1), hslToHex(hue[1], hue[2], light)];
    }));
  });
  return rows;
}

let activeEditor = null;     // the card box that was last used
let savedRange = null;       // where the cursor or selection was in it
let lastText = "#d93025";    // the colour the main buttons apply
let lastHilite = "#fff176";

function placeSelection() {
  if (!activeEditor || !activeEditor.isConnected) return false;
  activeEditor.focus({ preventScroll: true });
  if (savedRange) {
    const sel = window.getSelection();
    sel.removeAllRanges();
    sel.addRange(savedRange);
  }
  return true;
}

function runFormat(command, value, useCss) {
  if (!placeSelection()) return;
  document.execCommand("styleWithCSS", false, !!useCss);
  document.execCommand(command, false, value);
  const sel = window.getSelection();
  if (sel.rangeCount) savedRange = sel.getRangeAt(0).cloneRange();
  // make sure the change is stored even if the browser sent no input event
  activeEditor.dispatchEvent(new Event("input", { bubbles: true }));
  refreshFormatState();
}

function refreshFormatState() {
  const ready = !!activeEditor && activeEditor.isConnected;
  fmtButtons.forEach(function (b) { b.disabled = !ready; });
  $("fmtHint").classList.toggle("hidden", ready);
  if (!ready) return;
  const inside = document.activeElement === activeEditor;
  fmtButtons.forEach(function (b) {
    if (!b.dataset.cmd) return;
    let on = false;
    if (inside) { try { on = document.queryCommandState(b.dataset.cmd); } catch (e) { on = false; } }
    b.setAttribute("aria-pressed", on ? "true" : "false");
    b.classList.toggle("on", on);
  });
}

function closeFormatMenus(except) {
  ["hilite", "color"].forEach(function (name) {
    if (name === except) return;
    $(name + "Pop").classList.add("hidden");
    $(name + "Btn").setAttribute("aria-expanded", "false");
  });
}

// Builds the grid inside a popover: a "No color" button on top, then the swatches.
function buildPalette(pop, noneLabel, onPick) {
  const none = document.createElement("button");
  none.type = "button";
  none.className = "fmt-none";
  none.textContent = noneLabel;
  none.addEventListener("click", function () { onPick(""); });
  pop.appendChild(none);

  const grid = document.createElement("div");
  grid.className = "swatch-grid";
  grid.setAttribute("role", "group");
  colorGrid().forEach(function (row, r) {
    row.forEach(function (pair, c) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "swatch";
      b.title = pair[0];
      b.setAttribute("aria-label", pair[0]);
      b.dataset.row = String(r);
      b.dataset.col = String(c);
      b.style.backgroundColor = pair[1];
      b.dataset.color = pair[1];
      b.addEventListener("click", function () { onPick(pair[1]); });
      grid.appendChild(b);
    });
  });
  pop.appendChild(grid);
}

// Arrow keys move around the grid.
function gridKeys(e) {
  const sw = e.target.closest ? e.target.closest(".swatch") : null;
  if (!sw) return;
  const moves = { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0] };
  const m = moves[e.key];
  if (!m) return;
  e.preventDefault();
  const grid = sw.parentNode;
  const target = grid.querySelector('[data-row="' + (Number(sw.dataset.row) + m[0]) + '"][data-col="' + (Number(sw.dataset.col) + m[1]) + '"]');
  if (target) target.focus();
  else if (m[0] === -1) grid.parentNode.querySelector(".fmt-none").focus();
}

// Keeps a popover on screen.
function placePopover(pop) {
  pop.style.transform = "";
  const r = pop.getBoundingClientRect();
  let dx = 0;
  const vw = document.documentElement.clientWidth;
  if (r.right > vw - 8) dx = vw - 8 - r.right;
  if (r.left + dx < 8) dx = 8 - r.left;
  if (dx) pop.style.transform = "translateX(" + Math.round(dx) + "px)";
}

buildPalette($("colorPop"), "No color", function (color) {
  runFormat("foreColor", color || "#1a2230", true);
  if (color) { lastText = color; $("colorBar").style.backgroundColor = color; }
  closeFormatMenus();
  $("colorBtn").focus();
});
buildPalette($("hilitePop"), "No color", function (color) {
  runFormat("hiliteColor", color || "transparent", true);
  if (color) { lastHilite = color; $("hiliteBar").style.backgroundColor = color; }
  closeFormatMenus();
  $("hiliteBtn").focus();
});
$("colorBar").style.backgroundColor = lastText;
$("hiliteBar").style.backgroundColor = lastHilite;
$("colorPop").addEventListener("keydown", gridKeys);
$("hilitePop").addEventListener("keydown", gridKeys);

// Keep the text selection when a toolbar button is pressed with the mouse.
formatBar.addEventListener("mousedown", function (e) {
  if (e.target.closest("button")) e.preventDefault();
});

formatBar.addEventListener("click", function (e) {
  const btn = e.target.closest("button");
  if (!btn || btn.disabled) return;
  if (btn.dataset.cmd) {
    closeFormatMenus();
    runFormat(btn.dataset.cmd, null, false);
  } else if (btn.dataset.menu) {
    const pop = $(btn.dataset.menu + "Pop");
    const open = pop.classList.contains("hidden");
    closeFormatMenus(btn.dataset.menu);
    pop.classList.toggle("hidden", !open);
    btn.setAttribute("aria-expanded", open ? "true" : "false");
    if (open) {
      placePopover(pop);
      pop.querySelector("button").focus();
    }
  }
});

formatBar.addEventListener("keydown", function (e) {
  if (e.key === "Escape") {
    const open = formatBar.querySelector(".fmt-pop:not(.hidden)");
    if (open) {
      e.preventDefault();
      e.stopPropagation();
      closeFormatMenus();
      open.parentNode.querySelector("[data-menu]").focus();
    }
  }
});

document.addEventListener("mousedown", function (e) {
  if (!e.target.closest || !e.target.closest(".fmt-menu-wrap")) closeFormatMenus();
});

// Remember which box is in use and where the cursor is.
editList.addEventListener("focusin", function (e) {
  const editor = e.target.closest ? e.target.closest(".rich-editor") : null;
  if (!editor) return;
  activeEditor = editor;
  refreshFormatState();
});

document.addEventListener("selectionchange", function () {
  if (!editing) return;
  const sel = window.getSelection();
  if (activeEditor && sel.rangeCount && activeEditor.contains(sel.anchorNode)) {
    savedRange = sel.getRangeAt(0).cloneRange();
    refreshFormatState();
  }
});

// Leaving the edit view or redrawing the list forgets the box.
function forgetEditor() {
  activeEditor = null;
  savedRange = null;
  closeFormatMenus();
  refreshFormatState();
}


// ---- Reordering cards ----
// Dragging the handle lifts the card and slides a gap to where it would land.
let drag = null;

function announceMove(text) {
  const el = $("reorderStatus");
  el.textContent = "";
  setTimeout(function () { el.textContent = text; }, 30);
}

function placeGap(y) {
  const rows = Array.prototype.filter.call(editList.children, function (c) { return c !== drag.li && c !== drag.ph; });
  let before = null;
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i].getBoundingClientRect();
    if (y < r.top + r.height / 2) { before = rows[i]; break; }
  }
  if (drag.ph.nextSibling !== before) editList.insertBefore(drag.ph, before);
}

function dragAutoScroll() {
  if (!drag) return;
  const edge = 90;
  let step = 0;
  if (drag.y < edge) step = -Math.ceil((edge - drag.y) / 6);
  else if (drag.y > window.innerHeight - edge) step = Math.ceil((drag.y - (window.innerHeight - edge)) / 6);
  if (step) {
    window.scrollBy(0, step);
    placeGap(drag.y);
  }
}

function endCardDrag(commit) {
  if (!drag) return;
  const d = drag;
  drag = null;
  clearInterval(d.timer);
  document.body.classList.remove("reordering");
  document.removeEventListener("keydown", dragEsc, true);
  try { d.grip.releasePointerCapture(d.pid); } catch (e) { /* already released */ }

  const order = Array.prototype.map.call(editList.children, function (c) {
    return c === d.ph ? d.li.dataset.id : c === d.li ? null : c.dataset.id;
  }).filter(Boolean);
  d.ph.remove();
  d.li.classList.remove("dragging");
  d.li.style.cssText = "";

  const deck = editDeck();
  if (!commit || !deck) return;
  const was = deck.cards.map(function (c) { return c.id; });
  if (order.join() === was.join()) return;

  const byId = {};
  deck.cards.forEach(function (c) { byId[c.id] = c; });
  deck.cards = order.map(function (id) { return byId[id]; });
  saveNow();
  renderEditor();
  const moved = editList.querySelector('.edit-card[data-id="' + d.li.dataset.id + '"] .drag-handle');
  if (moved) moved.focus({ preventScroll: true });
  announceMove("Card moved to position " + (order.indexOf(d.li.dataset.id) + 1) + " of " + order.length + ".");
}

function dragEsc(e) {
  if (e.key === "Escape") {
    e.preventDefault();
    e.stopPropagation();
    endCardDrag(false);
  }
}

editList.addEventListener("pointerdown", function (e) {
  const grip = e.target.closest ? e.target.closest(".drag-handle") : null;
  if (!grip || drag) return;
  if (e.button !== undefined && e.button !== 0) return;
  e.preventDefault();
  const li = grip.closest(".edit-card");
  const rect = li.getBoundingClientRect();
  const ph = document.createElement("li");
  ph.className = "edit-placeholder";
  ph.style.height = rect.height + "px";
  editList.insertBefore(ph, li);
  li.classList.add("dragging");
  li.style.width = rect.width + "px";
  li.style.left = rect.left + "px";
  li.style.top = rect.top + "px";
  drag = { li: li, ph: ph, grip: grip, pid: e.pointerId, offsetY: e.clientY - rect.top, y: e.clientY, timer: null };
  try { grip.setPointerCapture(e.pointerId); } catch (err) { /* fine without */ }
  document.body.classList.add("reordering");
  document.addEventListener("keydown", dragEsc, true);
  drag.timer = setInterval(dragAutoScroll, 16);
});

editList.addEventListener("pointermove", function (e) {
  if (!drag || e.pointerId !== drag.pid) return;
  drag.y = e.clientY;
  drag.li.style.top = (e.clientY - drag.offsetY) + "px";
  placeGap(e.clientY);
});
editList.addEventListener("pointerup", function (e) {
  if (drag && e.pointerId === drag.pid) endCardDrag(true);
});
editList.addEventListener("pointercancel", function () { endCardDrag(false); });
editList.addEventListener("lostpointercapture", function () { if (drag) endCardDrag(true); });

// Keyboard: up and down arrows on the handle move the card one place.
editList.addEventListener("keydown", function (e) {
  const grip = e.target.closest ? e.target.closest(".drag-handle") : null;
  if (!grip || (e.key !== "ArrowUp" && e.key !== "ArrowDown")) return;
  e.preventDefault();
  const deck = editDeck();
  const id = grip.closest(".edit-card").dataset.id;
  const i = deck ? deck.cards.findIndex(function (c) { return c.id === id; }) : -1;
  const j = i + (e.key === "ArrowUp" ? -1 : 1);
  if (i < 0 || j < 0 || j >= deck.cards.length) return;
  const tmp = deck.cards[i];
  deck.cards[i] = deck.cards[j];
  deck.cards[j] = tmp;
  saveNow();
  renderEditor();
  const again = editList.querySelector('.edit-card[data-id="' + id + '"] .drag-handle');
  if (again) again.focus();
  announceMove("Card moved to position " + (j + 1) + " of " + deck.cards.length + ".");
});

addCardBtn.addEventListener("click", addCard);

editBtn.addEventListener("click", function () {
  if (editing) {
    closeEditor();
    startSession();
  } else {
    openEditor();
  }
});

// Make sure the last keystrokes are saved when the page is closed or hidden.
window.addEventListener("pagehide", flushSave);
document.addEventListener("visibilitychange", function () {
  if (document.hidden) flushSave();
});


// ---------- Backup ----------
$("exportBtn").addEventListener("click", async function () {
  // The backup carries the pictures too, as text inside the file.
  const out = JSON.parse(JSON.stringify(data));
  const images = {};
  const ids = Array.from(allImageIds());
  for (let i = 0; i < ids.length; i++) {
    try {
      const rec = await getImageRecord(ids[i]);
      if (rec && rec.blob) images[ids[i]] = await blobToDataURL(rec.blob);
    } catch (e) { /* a missing picture is skipped */ }
  }
  if (ids.length) out.images = images;

  const blob = new Blob([JSON.stringify(out)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "flashcards-backup.json";
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
});

$("importBtn").addEventListener("click", function () { $("importFile").click(); });

$("importFile").addEventListener("change", function (e) {
  const file = e.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = async function () {
    let imported = null;
    let backupImages = {};
    try {
      const parsed = JSON.parse(reader.result);
      imported = normalizeData(parsed);
      if (imported && parsed && parsed.images && typeof parsed.images === "object") backupImages = parsed.images;
    } catch (err) {
      imported = null;
    }

    if (!imported) {
      await openDialog({
        title: "Can't import this file",
        message: "It doesn't look like a flashcards backup. Choose a file you exported from this site.",
        okLabel: "OK",
        hideCancel: true
      });
      return;
    }

    const ok = await openDialog({
      title: "Replace everything?",
      message: "Importing replaces all current folders, decks and cards with the ones in this backup.",
      okLabel: "Replace",
      danger: true
    });
    if (!ok) return;

    // Store the backup's pictures first, so the cards can show them straight away.
    let imageTrouble = false;
    const wanted = new Set();
    imported.folders.forEach(function (f) {
      f.decks.forEach(function (d) {
        d.cards.forEach(function (c) {
          sideImagesAll(c).forEach(function (id) { wanted.add(id); });
        });
      });
    });
    const ids = Array.from(wanted);
    for (let i = 0; i < ids.length; i++) {
      const blob = typeof backupImages[ids[i]] === "string" ? dataURLToBlob(backupImages[ids[i]]) : null;
      if (!blob) { imageTrouble = true; continue; }
      try { await putImage(ids[i], blob); } catch (err) { imageTrouble = true; }
      const old = imageURLs.get(ids[i]);
      if (old) { URL.revokeObjectURL(old); imageURLs.delete(ids[i]); }
    }

    data = imported;
    undoStack = [];
    backfillRated();
    ensureCurrent();
    saveData();
    closeEditor();
    startSession();
    renderAll();
    if (imageTrouble) {
      await openDialog({
        title: "Some pictures are missing",
        message: "Your cards were imported, but one or more pictures were not in the backup or could not be saved in this browser.",
        okLabel: "OK",
        hideCancel: true
      });
    }
  };
  reader.readAsText(file);
  e.target.value = "";
});

// ---------- Settings ----------
const SETTINGS_KEY = "flashcards-settings-v1";
const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const DEFAULT_INTERVALS = [MINUTE, 30 * MINUTE, HOUR, DAY];
const MIN_INTERVAL = MINUTE;
const MAX_INTERVAL = 365 * DAY;

function validInterval(ms) {
  return typeof ms === "number" && isFinite(ms) && ms >= MIN_INTERVAL && ms <= MAX_INTERVAL;
}

function loadSettings() {
  const result = { intervals: DEFAULT_INTERVALS.slice(), midnightReset: false, darkMode: false, simpleMode: false, imagesAbove: false };
  try {
    const parsed = JSON.parse(localStorage.getItem(SETTINGS_KEY));
    if (parsed && Array.isArray(parsed.intervals) && parsed.intervals.length === 4 &&
        parsed.intervals.every(validInterval)) {
      result.intervals = parsed.intervals.map(function (ms) {
        return Math.round(ms / MINUTE) * MINUTE;
      });
    }
    if (parsed && parsed.midnightReset === true) result.midnightReset = true;
    if (parsed && parsed.darkMode === true) result.darkMode = true;
    if (parsed && parsed.simpleMode === true) result.simpleMode = true;
    if (parsed && parsed.imagesAbove === true) result.imagesAbove = true;
  } catch (e) {
    // fall back to the defaults
  }
  return result;
}

function saveSettings() {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch (e) {
    // the settings just won't be remembered
  }
}

let settings = loadSettings();

// "1 minute", "90 minutes", "12 hours", "1 day"
function intervalLabel(ms) {
  if (ms % DAY === 0) return plural(ms / DAY, "day");
  if (ms % HOUR === 0) return plural(ms / HOUR, "hour");
  return plural(Math.round(ms / MINUTE), "minute");
}

// Puts the chosen times on the four buttons that appear after flipping a card.
function applyIntervals() {
  intervalBtns.forEach(function (btn, i) {
    btn.dataset.ms = String(settings.intervals[i]);
    btn.textContent = intervalLabel(settings.intervals[i]);
  });
}

function fillSettingsForm(intervals) {
  intervals.forEach(function (ms, i) {
    let unit = MINUTE;
    if (ms % DAY === 0) unit = DAY;
    else if (ms % HOUR === 0) unit = HOUR;
    intervalValues[i].value = String(ms / unit);
    intervalUnits[i].value = String(unit);
  });
  settingsError.classList.add("hidden");
}

function showSettingsError(message, input) {
  settingsError.textContent = message;
  settingsError.classList.remove("hidden");
  if (input) input.focus();
}

$("settingsBtn").addEventListener("click", function () {
  fillSettingsForm(settings.intervals);
  midnightToggle.checked = settings.midnightReset;
  darkToggle.checked = settings.darkMode;
  simpleToggle.checked = settings.simpleMode;
  imagesAboveToggle.checked = settings.imagesAbove;
  settingsDialog.showModal();
});

$("settingsCancel").addEventListener("click", function () { settingsDialog.close(); });

$("restoreDefaultsBtn").addEventListener("click", function () {
  fillSettingsForm(DEFAULT_INTERVALS);
});

settingsForm.addEventListener("submit", function (e) {
  e.preventDefault();
  const next = [];

  for (let i = 0; i < 4; i++) {
    const raw = intervalValues[i].value.trim();
    const value = Number(raw);
    const total = value * Number(intervalUnits[i].value);
    const name = "Button " + (i + 1);

    if (raw === "" || !isFinite(value) || total < MIN_INTERVAL) {
      showSettingsError(name + ": enter a time of at least 1 minute.", intervalValues[i]);
      return;
    }
    if (total > MAX_INTERVAL) {
      showSettingsError(name + ": enter a time of 365 days or less.", intervalValues[i]);
      return;
    }
    next.push(Math.round(total / MINUTE) * MINUTE);
  }

  const midnightChanged = midnightToggle.checked !== settings.midnightReset;
  const simpleChanged = simpleToggle.checked !== settings.simpleMode;
  settings.intervals = next;
  settings.midnightReset = midnightToggle.checked;
  settings.darkMode = darkToggle.checked;
  settings.simpleMode = simpleToggle.checked;
  settings.imagesAbove = imagesAboveToggle.checked;
  saveSettings();
  applyImageOrder();
  applyIntervals();
  settingsDialog.close();
  // Turning the midnight setting on or off changes which cards are due, so rebuild the queue.
  if (midnightChanged || simpleChanged) startSession();
});

// Cards scheduled before the midnight setting existed have no "reviewed at" time.
// Count them as reviewed now, so the midnight rule has a starting point.
function backfillRated() {
  const now = Date.now();
  let changed = false;
  data.folders.forEach(function (folder) {
    folder.decks.forEach(function (deck) {
      deck.cards.forEach(function (card) {
        if (typeof card.due === "number" && card.due > now && typeof card.rated !== "number") {
          card.rated = now;
          changed = true;
        }
      });
    });
  });
  if (changed) saveData();
}

// Dark mode: colours switch with a data-theme attribute on <html>.
// A small script in the page head applies the saved choice before the first paint.
function applyTheme(dark) {
  if (dark) document.documentElement.setAttribute("data-theme", "dark");
  else document.documentElement.removeAttribute("data-theme");
}

// Preview the choice while the settings dialog is open.
darkToggle.addEventListener("change", function () { applyTheme(darkToggle.checked); });

// However the dialog closes (Save, Cancel or Escape), show the saved choice.
settingsDialog.addEventListener("close", function () { applyTheme(settings.darkMode); });

applyTheme(settings.darkMode);

applyIntervals();
backfillRated();

// ---------- Resizable sidebar ----------
const SIDEBAR_KEY = "flashcards-sidebar-width";
const SIDEBAR_MIN = 220;
const SIDEBAR_MAX = 520;
const SIDEBAR_DEFAULT = 280;

const appEl = document.querySelector(".app");
let sidebarWidth = SIDEBAR_DEFAULT;   // the width the person chose

try {
  const stored = Number(localStorage.getItem(SIDEBAR_KEY));
  if (stored >= SIDEBAR_MIN && stored <= SIDEBAR_MAX) sidebarWidth = stored;
} catch (e) {
  // keep the default width
}

// Shows the chosen width, shrunk if the window is too narrow for it.
function applySidebarWidth() {
  const shown = Math.min(sidebarWidth, Math.max(SIDEBAR_MIN, Math.floor(window.innerWidth * 0.6)));
  appEl.style.setProperty("--side-w", shown + "px");
  resizer.setAttribute("aria-valuenow", String(shown));
}

function setSidebarWidth(width, save) {
  sidebarWidth = Math.max(SIDEBAR_MIN, Math.min(SIDEBAR_MAX, Math.round(width)));
  applySidebarWidth();
  if (save) {
    try {
      localStorage.setItem(SIDEBAR_KEY, String(sidebarWidth));
    } catch (e) {
      // the width just won't be remembered
    }
  }
}

let dragging = false;
let dragStartX = 0;
let dragStartWidth = 0;

resizer.addEventListener("pointerdown", function (e) {
  if (e.button !== undefined && e.button !== 0) return;
  dragging = true;
  dragStartX = e.clientX;
  dragStartWidth = sidebarEl.getBoundingClientRect().width;
  resizer.setPointerCapture(e.pointerId);
  document.body.classList.add("resizing");
  e.preventDefault();
});

resizer.addEventListener("pointermove", function (e) {
  if (!dragging) return;
  setSidebarWidth(dragStartWidth + (e.clientX - dragStartX), false);
});

function endDrag(e) {
  if (!dragging) return;
  dragging = false;
  document.body.classList.remove("resizing");
  try { resizer.releasePointerCapture(e.pointerId); } catch (err) { /* already released */ }
  setSidebarWidth(sidebarWidth, true);
}

resizer.addEventListener("pointerup", endDrag);
resizer.addEventListener("pointercancel", endDrag);

resizer.addEventListener("keydown", function (e) {
  if (e.key === "ArrowLeft") {
    e.preventDefault();
    setSidebarWidth(sidebarWidth - 16, true);
  } else if (e.key === "ArrowRight") {
    e.preventDefault();
    setSidebarWidth(sidebarWidth + 16, true);
  }
});

resizer.addEventListener("dblclick", function () {
  setSidebarWidth(SIDEBAR_DEFAULT, true);
});

window.addEventListener("resize", applySidebarWidth);
applySidebarWidth();

// ---------- Hide / show the whole sidebar (wide screens) ----------
const SIDE_HIDDEN_KEY = "flashcards-sidebar-hidden";
const collapseBtn = $("collapseBtn");
const expandBtn = $("expandBtn");

function setSidebarHidden(hidden, focusAfter) {
  // Animate only the hide/show itself, never a drag-resize.
  appEl.classList.add("animating");
  setTimeout(function () { appEl.classList.remove("animating"); }, 300);
  if (hidden) document.documentElement.setAttribute("data-side", "hidden");
  else document.documentElement.removeAttribute("data-side");
  expandBtn.hidden = !hidden;
  expandBtn.setAttribute("aria-expanded", "false");
  collapseBtn.setAttribute("aria-expanded", "true");
  try {
    localStorage.setItem(SIDE_HIDDEN_KEY, hidden ? "1" : "0");
  } catch (e) {
    // just won't be remembered
  }
  if (focusAfter) (hidden ? expandBtn : collapseBtn).focus();
}

// Show the arrow only while the sidebar is hidden (also on first load).
expandBtn.hidden = document.documentElement.getAttribute("data-side") !== "hidden";

collapseBtn.addEventListener("click", function () { setSidebarHidden(true, true); });
expandBtn.addEventListener("click", function () { setSidebarHidden(false, true); });

// ---------- Start ----------
applyImageOrder();
setTimeout(cleanUpImages, 4000);
pruneBlankCards();
startSession();
renderAll();
