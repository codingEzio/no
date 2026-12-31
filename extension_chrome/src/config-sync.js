// config-sync/schema.ts
var browsers = [
  "chrome",
  "ego-lite",
  "safari"
];
var ids = {
  focus: "ipimcmoigjapgpphommmgdcnljgadikb",
  bookmark: "oeoppceaikmaglbagcoihajcglncnkcc",
  collector: "lcdkopnibgmhkbjbgdaflbjphmmclhok",
  journal: "lomeglokkpimkdcclfdeimepfieagdpl",
  blocklist: "ldndgmehimhaofljeaifbopfbgddjido",
  tabs: "ghblmligghdjladgiknambpkkmpdobml",
  telegram: "ogbcmonolpchhpjocnpfoahcnmeilbji",
  vidboost: "vidboost"
};
var marker = "calmly.siteStorage.v1";
var globalKey = "calmly.globalEnabled";
var sites = [
  "x",
  "youtube",
  "bilibili",
  "google",
  "chatgpt",
  "fourchan",
  "reddit",
  "fontDefaults"
];
var keys = {
  [ids.focus]: [
    globalKey,
    marker,
    ...sites.map((s) => "calmly.site.v1." + s)
  ],
  [ids.bookmark]: [
    "livelife.bookmark.settings.v1"
  ],
  [ids.journal]: [
    "livelife.journal.settings.v1"
  ],
  [ids.collector]: [
    "livelife.collector.settings.v1"
  ],
  [ids.blocklist]: [
    "settings"
  ],
  [ids.tabs]: [
    "sortBy"
  ],
  [ids.vidboost]: [
    "hover"
  ]
};
function requireValue(condition, reason) {
  if (!condition) throw new Error(reason);
}
function record(v) {
  return !!v && typeof v === "object" && !Array.isArray(v) && (Object.getPrototypeOf(v) === Object.prototype || Object.getPrototypeOf(v) === null);
}
function browserName(value) {
  requireValue(browsers.some((b) => b === value), "unknown browser");
  return value;
}
function checkIdentity(id, browser) {
  requireValue(typeof id === "string" && Object.hasOwn(keys, id), "unsupported extension");
  requireValue(browserName(browser) !== "safari" || id === ids.bookmark, "no matching Safari settings port");
}
function canonical(value) {
  if (Array.isArray(value)) return "[" + value.map(canonical).join(",") + "]";
  if (record(value)) {
    return "{" + Object.keys(value).sort().map((k) => JSON.stringify(k) + ":" + canonical(value[k])).join(",") + "}";
  }
  requireValue(value === null || typeof value === "boolean" || typeof value === "string" || Number.isFinite(value), "invalid JSON");
  return JSON.stringify(value);
}
async function hash(value) {
  const bytes = new TextEncoder().encode(canonical(value));
  return Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)), (b) => b.toString(16).padStart(2, "0")).join("");
}
var denied = /cookie|auth|token|session|secret|pass(word|wd|phrase)?$|api[_-]?key|private[_-]?key|credential|bearer|csrf|xsrf|access[_-]?key|signature|^(__proto__|constructor|prototype)$/i;
var sensitive = /(?:cookie|auth(?:orization)?|token|session|secret|password|api[ _-]?key|credential|bearer|private[ _-]?key)|[:=@/?#\\]|\p{Cc}|[\w-]{32,}|[\w-]{10,}\.[\w-]{8,}\.[\w-]+/iu;
var toggles = new Set(`quickActions hideAds hideDiscover dimNavigation hideSpaces hidePremium hideGrokDrawer hideChatDrawer removeEmoji showReply showRepost showLike showViews showBookmark showShare showGrok showMore
defaultTheater webFullscreen hideShorts hideMembersOnly blurWatchComments blurRecommendations removeTitleEmoji removeTitlePunctuation hideCreate hideNotifications hideVoiceSearch hideRatings hideShare hideAsk hideSubscribe hideJoin hideMembersFilter iconOnlySidebar hideGuideExtras compactBrand
focusHome hideDanmaku repairPlaylist repairThumbnails chatDownloads chatHover chatBlockViewer chatQuick chatLibrary chatCapture hideForums hideShortVideos hideModerators hideSubmit hideTopLinks hideNewReddit hidePostActions hideFooter monospaceBody focusReading hideHomeBrand hideHomeIntro hideHomeExtras hideBoardHeader catalogLinks uniformCatalog hidePostText hideEmptyReplies mediaDownload focusMedia highlightHighRes`.split(/\s+/));
var choices = {
  caseMode: [
    "original",
    "lower",
    "title",
    "upper"
  ],
  titleCase: [
    "original",
    "lower",
    "title",
    "upper"
  ],
  commentMode: [
    "show",
    "fade",
    "remove"
  ],
  homeSearchPosition: [
    "top",
    "center"
  ],
  defaultQuality: [
    "auto",
    "144",
    "240",
    "360",
    "480",
    "720",
    "1080",
    "1440",
    "2160",
    "4320"
  ]
};
function focusOption(k, v) {
  if (toggles.has(k)) return typeof v === "boolean";
  if (k === "tweetTextSize") {
    return v === "native" || typeof v === "number" && Number.isInteger(v) && v >= 12 && v <= 28;
  }
  if (/^(replyDim|navDim|defaultVolume|commentDim|recommendationDim|avatarDim|emojiDim|uploaderDim)$/.test(k)) return typeof v === "number" && Number.isInteger(v) && v >= 0 && v <= 100;
  if (/^(font(Body|Headings|Nav|Input|Code)|answers|prompts|headings|history|composer|code)$/.test(k)) {
    return typeof v === "string" && /^(native|auto|inherit|reddit|Light|Regular|Italic|Bold|BoldItalic|Header|Sidebar|SidebarTight|Mono)$/.test(v);
  }
  return Object.hasOwn(choices, k) && typeof v === "string" && choices[k].includes(v);
}
function pick(raw, allow) {
  const out = {};
  if (record(raw)) {
    for (const [k, v] of Object.entries(raw)) {
      if (!denied.test(k) && allow(k, v)) out[k] = v;
    }
  }
  return out;
}
function focus(raw) {
  const site = pick(raw, (k, v) => [
    "focusEnabled",
    "startVolumeAtZero"
  ].includes(k) && typeof v === "boolean");
  for (const field of [
    "focusOptions",
    "focusSidebar",
    "calm"
  ]) {
    const item = pick(raw[field], (k, v) => field === "focusOptions" ? focusOption(k, v) : typeof v === "boolean" && (field === "calm" ? k === "replies" : [
      "news",
      "happening",
      "follow"
    ].includes(k)));
    if (Object.keys(item).length) site[field] = item;
  }
  return site;
}
function presetList(raw, bookmark) {
  requireValue(Array.isArray(raw) && raw.length <= 500, "invalid presets");
  const result = raw.map((row) => {
    requireValue(record(row) && typeof row.category === "string" && row.category.trim() && row.category.length <= 128 && !sensitive.test(row.category) && typeof row.archived === "boolean", "unsafe preset");
    const item = {
      category: row.category,
      archived: row.archived
    };
    if (bookmark) {
      requireValue(typeof row.priority === "string" && [
        "normal",
        "top",
        "bottom"
      ].includes(row.priority), "invalid priority");
      item.priority = row.priority;
    }
    return item;
  });
  requireValue(new Set(result.map(canonical)).size === result.length, "duplicate presets");
  return result;
}
function project(id, raw) {
  requireValue(Object.hasOwn(keys, id) && record(raw), "unknown settings owner");
  const out = {};
  for (const k of keys[id]) {
    if (denied.test(k) || !Object.hasOwn(raw, k) || k === marker) continue;
    const v = raw[k];
    if (k === globalKey || k === "hover") {
      requireValue(typeof v === "boolean", "invalid switch");
      out[k] = v;
    } else if (k === "sortBy") {
      requireValue(v === "url" || v === "title", "invalid sort");
      out[k] = v;
    } else {
      requireValue(record(v), "invalid preference group");
      if (id === ids.focus) {
        if (record(v.settings)) {
          const settings = focus(v.settings);
          if (Object.keys(settings).length) out[k] = {
            settings
          };
        }
      } else if (id === ids.collector) {
        if (v.selected === void 0) continue;
        requireValue(Array.isArray(v.selected) && v.selected.every((s) => [
          "x-bookmarks",
          "x-likes",
          "bilibili"
        ].includes(s)) && new Set(v.selected).size === v.selected.length, "invalid sources");
        out[k] = {
          selected: [
            ...v.selected
          ]
        };
      } else if (id === ids.blocklist) {
        requireValue(Array.isArray(v.domains) && v.domains.length <= 1e3, "invalid domains");
        const domains = v.domains.map((row) => {
          requireValue(record(row) && typeof row.enabled === "boolean" && typeof row.domain === "string" && row.domain.length <= 253 && !sensitive.test(row.domain) && !/^[\d.]+$/.test(row.domain) && row.domain.includes(".") && row.domain.split(".").every((part) => /^[a-z\d](?:[a-z\d-]{0,61}[a-z\d])?$/.test(part)), "invalid domain");
          return {
            domain: row.domain,
            enabled: row.enabled
          };
        });
        requireValue(new Set(domains.map((d) => d.domain)).size === domains.length, "duplicate domains");
        out[k] = {
          domains
        };
      } else if (v.presets !== void 0) {
        out[k] = {
          presets: presetList(v.presets, id === ids.bookmark)
        };
      }
    }
  }
  return out;
}
async function envelope(extensionId, browser, raw, updatedAt = (/* @__PURE__ */ new Date()).toISOString()) {
  checkIdentity(extensionId, browser);
  requireValue(typeof updatedAt === "string" && Number.isFinite(Date.parse(updatedAt)) && new Date(updatedAt).toISOString() === updatedAt, "invalid timestamp");
  const body = {
    version: 1,
    extensionId,
    browser,
    updatedAt,
    settings: project(extensionId, raw)
  };
  requireValue(new TextEncoder().encode(canonical(body)).length <= 384 * 1024, "snapshot too large");
  return {
    ...body,
    sha256: await hash(body)
  };
}
async function verify(input) {
  requireValue(record(input) && input.version === 1 && record(input.settings) && typeof input.updatedAt === "string", "invalid envelope");
  const browser = browserName(input.browser);
  checkIdentity(input.extensionId, browser);
  const checked = await envelope(input.extensionId, browser, input.settings, input.updatedAt);
  requireValue(canonical(checked) === canonical(input), "corrupt or non-portable envelope");
  return checked;
}

// config-sync/adapter.ts
var defaultLoopbackEndpoint = "http://127.0.0.1:9000/api/ext-sync";
var defaultLoopbackTimeoutMs = 4e3;
var LoopbackUnavailableError = class extends Error {
  constructor(message) {
    super(message);
    this.name = "LoopbackUnavailableError";
  }
};
function validateLoopbackEndpoint(raw) {
  let url;
  try {
    url = new URL(raw);
  } catch {
    throw new Error("invalid loopback endpoint");
  }
  requireValue(url.protocol === "http:", "loopback endpoint must use http");
  requireValue(url.hostname === "127.0.0.1" || url.hostname === "localhost", "loopback endpoint must target 127.0.0.1 or localhost");
  requireValue(!url.username && !url.password, "loopback endpoint must not contain credentials");
  return url.href;
}
var replyStatuses = /* @__PURE__ */ new Set([
  "observed",
  "pending",
  "confirmed",
  "conflict"
]);
function parseReply(value) {
  requireValue(record(value) && typeof value.received === "string" && typeof value.status === "string" && replyStatuses.has(value.status), "invalid loopback reply");
  return value;
}
function nativeTransport(runtime, host) {
  return async (message) => await runtime.sendNativeMessage(host, message);
}
function loopbackTransport(options = {}) {
  const endpoint = validateLoopbackEndpoint(options.endpoint ?? defaultLoopbackEndpoint);
  const timeoutMs = options.timeoutMs ?? defaultLoopbackTimeoutMs;
  requireValue(Number.isInteger(timeoutMs) && timeoutMs > 0 && timeoutMs <= 6e4, "invalid loopback timeout");
  const fetchImpl = options.fetch ?? globalThis.fetch;
  return async (message) => {
    let response;
    try {
      response = await fetchImpl(endpoint, {
        method: "POST",
        headers: {
          "content-type": "application/json"
        },
        body: JSON.stringify({
          type: message.type,
          browser: message.snapshot.browser,
          snapshot: message.snapshot
        }),
        signal: AbortSignal.timeout(timeoutMs)
      });
    } catch (error) {
      const name = error instanceof Error ? error.name : "";
      if (name === "TimeoutError" || name === "AbortError") {
        throw new LoopbackUnavailableError("loopback sync timed out");
      }
      throw new LoopbackUnavailableError("loopback sync offline");
    }
    if (response.status === 404 || response.status >= 500) {
      throw new LoopbackUnavailableError(`loopback sync unavailable (${response.status})`);
    }
    if (!response.ok) {
      throw new Error(`loopback sync rejected (${response.status})`);
    }
    return parseReply(await response.json());
  };
}
function autoTransport(options = {}) {
  const primary = loopbackTransport(options);
  const { fallback } = options;
  return async (message) => {
    try {
      return await primary(message);
    } catch (error) {
      if (fallback && error instanceof LoopbackUnavailableError) {
        return await fallback(message);
      }
      throw error;
    }
  };
}
async function read(ctx) {
  const { extensionId: id, browser } = ctx;
  checkIdentity(id, browser);
  const area = ctx.area ?? "local";
  requireValue(area === "local" || area === "sync" && browser !== "safari" && ![
    ids.blocklist,
    ids.bookmark,
    ids.journal
  ].some((i) => i === id), "unsupported storage area");
  const storage = ctx.storage[area];
  requireValue(storage, "storage unavailable");
  const raw = await storage.get([
    ...keys[id]
  ]);
  const key = keys[id][0];
  if (id === ids.bookmark || id === ids.journal) {
    requireValue(ctx.presets, "preset owner required");
    raw[key] = {
      presets: await ctx.presets.list()
    };
  }
  if (id === ids.blocklist) {
    requireValue(ctx.blocklist, "rule owner required");
    const current = await ctx.blocklist.handle({
      type: "get"
    });
    requireValue(!current.pending, "rule reconciliation pending");
    raw[key] = current.settings;
  }
  if (id === ids.focus && raw[marker] !== true) {
    for (const k of keys[id].slice(2)) delete raw[k];
  }
  return {
    storage,
    raw,
    key,
    snapshot: await envelope(id, browser, raw)
  };
}
async function exportSettings(ctx) {
  return (await read(ctx)).snapshot;
}
function same(a, b) {
  return a.extensionId === b.extensionId && a.browser === b.browser && canonical(a.settings) === canonical(b.settings);
}
function replace(raw, before, after) {
  const result = {
    ...raw
  };
  for (const k of /* @__PURE__ */ new Set([
    ...Object.keys(before),
    ...Object.keys(after)
  ])) {
    const previous = before[k], next = after[k], original = raw[k];
    if (record(previous) || record(next)) {
      requireValue(original === void 0 || record(original), "invalid local record");
      const child = replace(original ?? {}, record(previous) ? previous : {}, record(next) ? next : {});
      if (Object.keys(child).length) result[k] = child;
      else delete result[k];
    } else if (next === void 0) delete result[k];
    else result[k] = next;
  }
  return result;
}
async function importSettings(ctx, offer) {
  const expected = await verify(offer.expected);
  const desired = await verify(offer.desired);
  const id = ctx.extensionId;
  for (const v of [
    expected,
    desired
  ]) {
    requireValue(v.browser === ctx.browser && v.extensionId === id, "misrouted offer");
  }
  const { raw, key, snapshot, storage } = await read(ctx);
  if (same(snapshot, desired)) return snapshot;
  requireValue(same(snapshot, expected), "conflict: storage changed");
  const group = desired.settings[key];
  if (id === ids.bookmark || id === ids.journal) {
    const current = raw[key];
    requireValue(ctx.presets && record(current) && Array.isArray(current.presets) && record(group) && Array.isArray(group.presets), "invalid preset update");
    await ctx.presets.save({
      previous: current.presets,
      presets: group.presets
    });
  } else if (id === ids.blocklist) {
    const current = raw[key];
    requireValue(ctx.blocklist && record(current) && record(group), "invalid rule update");
    await ctx.blocklist.handle({
      type: "save",
      baseRevision: current.revision,
      settings: group
    });
  } else {
    if (id === ids.focus && Object.keys(desired.settings).some((k) => k.startsWith("calmly.site."))) {
      requireValue(raw[marker] === true, "migrate Focus preferences first");
    }
    const next = replace(raw, snapshot.settings, desired.settings);
    const write = {};
    const remove = [];
    for (const k of keys[id]) {
      if (k === marker) continue;
      if (!(k in next)) {
        if (k in raw) remove.push(k);
      } else if (!(k in raw) || canonical(next[k]) !== canonical(raw[k])) {
        write[k] = next[k];
      }
    }
    requireValue(canonical(project(id, next)) === canonical(desired.settings), "unsafe merge");
    requireValue(!remove.length || !Object.keys(write).length, "mixed reset requires product owner");
    if (remove.length) await storage.remove(remove);
    else await storage.set(write);
  }
  const actual = await exportSettings(ctx);
  requireValue(same(actual, desired), "storage readback differs");
  return actual;
}
async function exchange(ctx, send) {
  const publish = async (snapshot) => {
    const reply2 = await send({
      type: "config-sync.v1",
      snapshot
    });
    requireValue(reply2?.received === snapshot.sha256, "missing host receipt");
    requireValue(reply2.status !== "conflict", "conflict: refresh exports");
    return reply2;
  };
  const local = await exportSettings(ctx);
  const reply = await publish(local);
  if (reply.status === "observed" || reply.status === "confirmed") {
    return reply.status;
  }
  requireValue(reply.status === "pending" && reply.offer, "invalid host reply");
  const actual = await importSettings(ctx, reply.offer);
  const ack = await publish(actual);
  requireValue(ack.status === "confirmed", "confirmation pending");
  return "confirmed";
}

// config-sync/browser.ts
function detectBrowser() {
  const g = globalThis;
  if (g.location?.protocol === "safari-web-extension:" || g.browser?.runtime?.getURL?.("").startsWith("safari-web-extension://")) {
    return "safari";
  }
  const brands = g.navigator?.userAgentData?.brands?.map((b) => b.brand ?? "").join(" ") ?? "";
  const ua = g.navigator?.userAgent ?? "";
  if (/\bego\b/i.test(brands) || /\bego\b/i.test(ua)) {
    return "ego-lite";
  }
  return "chrome";
}
function createSyncScheduler(getContext, transport, options = {}) {
  const defaultDelayMs = options.defaultDelayMs ?? 1500;
  const runLocked = options.withLock ?? ((fn) => fn());
  let running = false;
  let queued = false;
  let timer;
  async function runNow() {
    if (timer !== void 0) {
      clearTimeout(timer);
      timer = void 0;
    }
    if (running) {
      queued = true;
      return null;
    }
    running = true;
    try {
      return await runLocked(async () => {
        const ctx = await getContext();
        return await exchange(ctx, transport);
      });
    } catch (error) {
      if (!(error instanceof LoopbackUnavailableError)) {
        options.onError?.(error);
      }
      return null;
    } finally {
      running = false;
      if (queued) {
        queued = false;
        trigger(defaultDelayMs);
      }
    }
  }
  function trigger(delayMs = defaultDelayMs) {
    if (running) {
      queued = true;
      return;
    }
    if (timer !== void 0) clearTimeout(timer);
    timer = setTimeout(() => {
      timer = void 0;
      void runNow();
    }, delayMs);
  }
  return {
    trigger,
    runNow,
    isRunning: () => running
  };
}
export {
  LoopbackUnavailableError,
  autoTransport,
  createSyncScheduler,
  defaultLoopbackEndpoint,
  defaultLoopbackTimeoutMs,
  detectBrowser,
  exchange,
  exportSettings,
  ids,
  importSettings,
  keys,
  loopbackTransport,
  nativeTransport,
  same,
  validateLoopbackEndpoint
};
