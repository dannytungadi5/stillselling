const MONID = "https://api.monid.ai";
const RP_PER_USD = 16700;
const POLL_MS = 400;
const POLL_TRIES = 40;
const CACHE_TTL = 600;
const EXAMPLE_TTL = 3600;
const EXAMPLE_SHOPS = ["wardahofficial", "tokoberkah.sembako", "butikbumil_bigsize"];
const IP_HOUR_LIMIT = 12;
const GLOBAL_DAY_LIMIT = 300;
const TZ = "Asia/Jakarta";
const TZ_LABEL = "WIB (UTC+7)";

const PAGE_ROUTES = {
  "/v-a": "/index.html", "/v-a/": "/index.html",
  "/v-b": "/index.html", "/v-b/": "/index.html",
  "/v-c": "/index.html", "/v-c/": "/index.html",
  "/v-icons-a": "/icon-set-a.html", "/v-icons-a/": "/icon-set-a.html",
  "/v-icons-b": "/icon-set-b.html", "/v-icons-b/": "/icon-set-b.html",
};

function withSec(res) {
  const ct = res.headers.get("content-type") || "";
  if (!/text\/html|application\/json/.test(ct)) return res;
  const h = new Headers(res.headers);
  Object.keys(SEC_HEADERS).forEach((k) => h.set(k, SEC_HEADERS[k]));
  return new Response(res.body, { status: res.status, statusText: res.statusText, headers: h });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/api/check") return handleCheck(request, env);
    if (url.pathname === "/api/maps") return handleMaps(request, env);
    if (url.pathname === "/api/health") return json({ ok: true });
    if (url.pathname === "/api/stats") return handleStats(env);
    if (url.pathname.startsWith("/api/share/")) return handleShare(url, env);
    if (url.pathname.startsWith("/api/history/")) return handleHistory(url, env);
    const shareMatch = url.pathname.match(/^\/s\/(\d+)\/?$/);
    if (shareMatch) return sharePage(shareMatch[1], url, env);
    const route = PAGE_ROUTES[url.pathname];
    if (route) {
      const target = new URL(route, url).toString();
      const first = await env.ASSETS.fetch(new Request(target, { method: "GET", redirect: "manual" }));
      if (first.status >= 300 && first.status < 400) {
        const followed = await env.ASSETS.fetch(new Request(target, { method: "GET", redirect: "follow" }));
        const body = await followed.text();
        return withSec(new Response(body, { status: 200, headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-cache" } }));
      }
      return withSec(first);
    }
    return withSec(await env.ASSETS.fetch(request));
  },
};

const SEC_HEADERS = {
  "x-content-type-options": "nosniff",
  "referrer-policy": "strict-origin-when-cross-origin",
  "x-frame-options": "DENY",
  "content-security-policy": "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'",
  "strict-transport-security": "max-age=31536000; includeSubDomains",
  "permissions-policy": "geolocation=(), microphone=(), camera=()",
};

function json(obj, status) {
  return new Response(JSON.stringify(obj), {
    status: status || 200,
    headers: Object.assign({
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
    }, SEC_HEADERS),
  });
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

/* ---------- input ---------- */

function normalizeShop(raw) {
  let s = String(raw == null ? "" : raw).trim();
  if (!s) return { error: "Paste a Shopee shop link, a username, or a shop id." };
  if (/^https?:\/\//i.test(s) || /^www\./i.test(s) || /shopee\./i.test(s)) {
    let u;
    try {
      u = new URL(/^https?:\/\//i.test(s) ? s : "https://" + s);
    } catch (e) {
      return { error: "That link did not parse. A shop link looks like https://shopee.co.id/tokoberkah.sembako" };
    }
    if (!/shopee\./i.test(u.hostname)) {
      return { error: "That is not a Shopee link. Paste a Shopee shop link, a username, or a shop id." };
    }
    const parts = u.pathname.split("/").filter(Boolean);
    if (parts[0] === "shop" && parts[1] && /^\d+$/.test(parts[1])) return { shop: parts[1] };
    if (parts[0] && /^[A-Za-z0-9._-]+$/.test(parts[0]) && !["product", "search", "cart"].includes(parts[0])) return { shop: parts[0] };
    return { error: "That link has no shop in it. Paste the shop page link, the username, or the shop id." };
  }
  if (/\s/.test(s)) {
    return { error: "That looks like a shop name. Shopee does not look shops up by display name, so paste the shop link, the username, or the shop id." };
  }
  if (/^@?[A-Za-z0-9._-]+$/.test(s) || /^\d+$/.test(s)) return { shop: s.replace(/^@/, "") };
  return { error: "That does not look like a shop link, username, or shop id." };
}

function normalizeIg(raw) {
  let s = String(raw == null ? "" : raw).trim();
  if (!s) return { skip: true };
  s = s.replace(/^https?:\/\/(www\.)?instagram\.com\//i, "").replace(/[/?#].*$/, "").replace(/^@/, "");
  if (!/^[A-Za-z0-9._]{2,40}$/.test(s)) return { error: "That Instagram handle does not look right. Use the handle only, like wardahbeauty." };
  return { ig: s };
}

/* ---------- monid ---------- */

async function startRun(env, provider, endpoint, body) {
  const r = await fetch(MONID + "/v1/run", {
    method: "POST",
    headers: { authorization: "Bearer " + env.MONID_KEY, "content-type": "application/json" },
    body: JSON.stringify({ provider, endpoint, input: { body } }),
  });
  const text = await r.text();
  let start;
  try {
    start = JSON.parse(text);
  } catch (e) {
    throw new Error("Monid did not answer properly (" + r.status + ").");
  }
  if (r.status !== 202 && r.status !== 200) {
    const msg = (start && (start.message || (start.error && (start.error.message || start.error)))) || "Monid refused the run (" + r.status + ").";
    throw new Error(typeof msg === "string" ? msg : "Monid refused the run (" + r.status + ").");
  }
  if (!start.runId) throw new Error("Monid did not return a run id.");
  return start;
}

async function pollRun(env, runId, maxMs, t0) {
  const budget = maxMs || POLL_MS * POLL_TRIES;
  const start = t0 || Date.now();
  while (Date.now() - start < budget) {
    await sleep(POLL_MS);
    const p = await fetch(MONID + "/v1/runs/" + encodeURIComponent(runId), {
      headers: { authorization: "Bearer " + env.MONID_KEY },
    });
    if (!p.ok) continue;
    const run = await p.json();
    if (run.status === "COMPLETED" || run.status === "SUCCEEDED") return run;
    if (["FAILED", "ERROR", "CANCELLED", "CANCELED", "TIMEOUT", "EXPIRED"].includes(run.status)) {
      const e = new Error("That source did not answer, so it was not charged.");
      e.failed = true;
      throw e;
    }
  }
  const e = new Error("That source did not finish within " + Math.round(budget / 1000) + " seconds. Monid may still charge for that call.");
  e.timedOut = true;
  throw e;
}

async function call(env, provider, endpoint, body, maxMs) {
  const t0 = Date.now();
  const start = await startRun(env, provider, endpoint, body);
  const run = await pollRun(env, start.runId, maxMs, t0);
  const cost = run.cost && typeof run.cost.value === "number" ? run.cost.value : (run.price && run.price.amount && run.price.amount.value) || 0;
  return { run, cost, ms: Date.now() - t0 };
}

/* ---------- rate limit ---------- */

function today() {
  return new Date().toISOString().slice(0, 10);
}

async function rateLimit(env, request, mode) {
  if (!env.RATE) return { ok: true };
  const ip = request.headers.get("cf-connecting-ip") || "unknown";
  const hourKey = "h:" + ip + ":" + Math.floor(Date.now() / 3600000);
  const gKey = "g:" + today();
  const [h, g] = await Promise.all([env.RATE.get(hourKey), env.RATE.get(gKey)]);
  const hn = Number(h || 0);
  const gn = Number(g || 0);
  if (gn >= GLOBAL_DAY_LIMIT) return { ok: false, error: "StillSelling has run its checks for today. Try again tomorrow." };
  if (mode === "check" && hn >= IP_HOUR_LIMIT) {
    return { ok: false, error: "This page allows " + IP_HOUR_LIMIT + " checks an hour from one connection, and you have used them. Try again in a bit." };
  }
  const writes = [env.RATE.put(gKey, String(gn + 1), { expirationTtl: 86400 })];
  if (mode === "check") writes.push(env.RATE.put(hourKey, String(hn + 1), { expirationTtl: 3600 }));
  await Promise.all(writes);
  return { ok: true };
}

/* ---------- helpers ---------- */

function daysBetween(a, b) {
  return Math.max(0, (b - a) / 86400000);
}

function madePhrase(days, createdMs) {
  if (days < 1) return "made today";
  if (days < 60) return "made " + Math.round(days) + " day" + (Math.round(days) === 1 ? "" : "s") + " ago";
  const months = Math.round(days / 30.44);
  if (months < 24) return "made " + months + " months ago";
  return "made in " + new Date(createdMs).getUTCFullYear();
}

function activePhrase(mins) {
  if (mins < 1) return "last active just now";
  if (mins < 60) return "last active " + Math.round(mins) + " minute" + (Math.round(mins) === 1 ? "" : "s") + " ago";
  const h = Math.round(mins / 60);
  if (h < 36) return "last active " + h + " hour" + (h === 1 ? "" : "s") + " ago";
  const d = Math.round(mins / 1440);
  if (d < 60) return "last active " + d + " day" + (d === 1 ? "" : "s") + " ago";
  const mo = Math.round(d / 30.44);
  if (mo < 24) return "last active " + mo + " months ago";
  return "last active " + Math.floor(d / 365.25) + " years ago";
}

function num(v) {
  return typeof v === "number" && isFinite(v) ? v : null;
}

function cap(s) {
  return s ? s.charAt(0).toUpperCase() + s.slice(1) : s;
}

function stampLabel(ms) {
  const d = new Date(ms);
  const day = new Intl.DateTimeFormat("en-GB", { timeZone: TZ, day: "2-digit", month: "short", year: "numeric" }).format(d);
  const time = new Intl.DateTimeFormat("en-GB", { timeZone: TZ, hour: "2-digit", minute: "2-digit", hour12: false }).format(d);
  return day + ", " + time + " " + TZ_LABEL;
}

function verdict(r, nowMs) {
  const created = r.created_at ? Date.parse(r.created_at) : NaN;
  const active = r.last_active_at ? Date.parse(r.last_active_at) : NaN;
  const hasCreated = isFinite(created);
  const hasActive = isFinite(active);
  const resp = num(r.response_rate);
  const canc = num(r.cancellation_rate);
  const parts = [];
  if (hasCreated) parts.push(madePhrase(daysBetween(created, nowMs), created));
  if (hasActive) parts.push(activePhrase(Math.max(0, (nowMs - active) / 60000)));
  if (resp !== null) parts.push("answers " + resp + "% of chats");
  if (canc !== null && canc < 5) parts.push("cancels " + canc + "% of orders");
  const facts = cap(parts.join(", "));
  const ageDays = hasCreated ? daysBetween(created, nowMs) : null;
  const activeDays = hasActive ? (nowMs - active) / 86400000 : null;

  const riskClauses = [];
  if (canc !== null && canc >= 5) riskClauses.push("it cancels " + canc + "% of orders");
  if (canc === null && resp === null) riskClauses.push("the record carries no cancellation rate and no reply rate");
  else if (canc === null) riskClauses.push("the record carries no cancellation rate");
  else if (resp === null) riskClauses.push("the record carries no reply rate");
  const base =
    !hasCreated && !hasActive
      ? { tone: "thin", tail: "so there is not enough data to say whether this seller is still alive" }
      : hasActive && activeDays !== null && activeDays <= 30
      ? (ageDays !== null && ageDays < 30
          ? { tone: "young", tail: "so this shop is new and recently active, and it looks alive" }
          : { tone: "alive", tail: "so this seller looks alive" })
      : hasActive && activeDays !== null && activeDays > 90
      ? { tone: "dormant", tail: "so this seller looks dormant" }
      : { tone: "thin", tail: "so there is not enough movement to say either way" };
  const risky = riskClauses.length > 0;
  const tone = risky ? "risk" : base.tone;
  let sentence = facts.replace(/\.$/, "") + ", " + base.tail;
  if (risky) sentence += ", and the risk is that " + riskClauses.join(" and ");
  return { tone, facts, tail: base.tail, risk: { level: risky ? "high" : "none", clauses: riskClauses }, sentence: sentence + "." };
}

function usd(v) {
  return "$" + Number(v).toFixed(6);
}

function rupiah(v) {
  const rp = v * RP_PER_USD;
  if (rp < 1) return "under Rp1";
  return "Rp" + Math.round(rp).toLocaleString("en-US");
}

function val(v) {
  if (v === null || v === undefined || v === "") return "no data";
  if (typeof v === "number") return v.toLocaleString("en-US");
  return String(v);
}

function humanSeconds(s) {
  if (s < 90) return Math.round(s) + " seconds";
  if (s < 5400) return Math.round(s / 60) + " minutes";
  if (s < 172800) return Math.round(s / 3600) + " hours";
  return Math.round(s / 86400) + " days";
}

function normName(s) {
  return String(s || "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\b(official shop|official store|official|shop|store|toko online|toko|id)\b/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function shopeeEvidence(r) {
  return [
    ["Followers", val(num(r.follower_count))],
    ["Items on sale", val(num(r.item_count))],
    ["Ratings", num(r.good_rating_count) === null ? "no data" : num(r.good_rating_count).toLocaleString("en-US") + " good · " + val(num(r.neutral_rating_count)) + " neutral · " + val(num(r.bad_rating_count)) + " bad"],
    ["Chat reply rate", num(r.response_rate) === null ? "no data" : num(r.response_rate) + "%"],
    ["Reply time", num(r.response_time_seconds) === null ? "no data" : humanSeconds(num(r.response_time_seconds))],
    ["Orders cancelled", num(r.cancellation_rate) === null ? "no data" : num(r.cancellation_rate) + "%"],
    ["Official shop", typeof r.is_official_shop === "boolean" ? (r.is_official_shop ? "yes, Shopee marks it official" : "no") : "no data"],
    ["Shop location", r.shop_location ? String(r.shop_location) : "no data"],
  ];
}

function mapsEvidence(shopName, run) {
  const items = [];
  const out = run && run.output;
  const arr = Array.isArray(out) ? out[0] && out[0].items : out && out.items;
  if (Array.isArray(arr)) items.push(...arr);
  const want = normName(shopName);
  const hit = want.length >= 4 ? items.find((it) => normName(it.title) === want) : null;
  if (!hit) {
    return {
      state: "none",
      note: items.length
        ? "Google Maps returned places with a similar name, but none matched this shop's name exactly, so none is shown. Two shops can share a name."
        : "Google Maps returned no place with this shop's name.",
    };
  }
  const info = hit.address_info || {};
  const where = [info.city, info.region].filter(Boolean).join(", ") || "no data";
  return {
    state: "match",
    title: hit.title || "no data",
    category: hit.category || "no data",
    address: where,
    rating: hit.rating && typeof hit.rating.value === "number" ? hit.rating.value : null,
    votes: hit.rating && typeof hit.rating.votes_count === "number" ? hit.rating.votes_count : null,
    claimed: typeof hit.is_claimed === "boolean" ? hit.is_claimed : null,
    photos: typeof hit.total_photos === "number" ? hit.total_photos : null,
    hours: hit.work_hours && hit.work_hours.current_status ? hit.work_hours.current_status : null,
    cid: hit.cid || null,
    note: "Same name on Google Maps, and only the district and city are shown. A same name is not the same seller, and it is not proof of anything about a transfer.",
  };
}

function igEvidence(run) {
  const row = run && run.output && run.output.rows && run.output.rows[0];
  if (!row) return { state: "none", note: "Instagram returned nothing for that handle." };
  return {
    state: "match",
    username: row.username || "no data",
    fullName: row.full_name || "no data",
    followers: num(row.followers),
    posts: num(row.posts),
    isPrivate: typeof row.is_private === "boolean" ? row.is_private : null,
    isVerified: typeof row.is_verified === "boolean" ? row.is_verified : null,
    bio: row.biography ? String(row.biography).replace(/\s+/g, " ").slice(0, 180) : "no data",
    note: "You gave this handle. StillSelling reads the public profile and does not prove it belongs to the same person who runs the shop.",
  };
}

function rowText(provider, endpoint, c) {
  return provider + " " + endpoint + " · " + usd(c.cost || 0) + " · " + ((c.ms || 0) / 1000).toFixed(1) + "s";
}

/* ---------- cache ---------- */

async function cacheGet(key) {
  try {
    const c = caches.default;
    const hit = await c.match(new Request(key));
    if (!hit) return null;
    return await hit.json();
  } catch (e) {
    return null;
  }
}

async function cachePut(key, body, ttl) {
  try {
    const c = caches.default;
    const res = new Response(JSON.stringify(body), {
      headers: { "content-type": "application/json", "cache-control": "max-age=" + ttl },
    });
    await c.put(new Request(key), res);
  } catch (e) {}
}

/* ---------- handlers ---------- */

async function handleCheck(request, env) {
  if (request.method !== "POST") return json({ ok: false, error: "Use POST." }, 405);
  if (!env.MONID_KEY) return json({ ok: false, error: "The Monid key is not set on this deployment." }, 500);
  let body;
  try {
    body = await request.json();
  } catch (e) {
    return json({ ok: false, error: "Bad request body." }, 400);
  }
  const norm = normalizeShop(body && body.shop);
  if (norm.error) return json({ ok: false, kind: "input", error: norm.error }, 400);
  const igNorm = normalizeIg(body && body.ig);
  if (igNorm.error) return json({ ok: false, kind: "input", error: igNorm.error }, 400);

  const cacheKey = "https://cache.stillselling.internal/check?shop=" + encodeURIComponent(norm.shop) + "&ig=" + encodeURIComponent(igNorm.ig || "");
  const cached = await cacheGet(cacheKey);
  if (cached) {
    if (cached.shop && cached.shop.id && cached.shop.id !== "no data") {
      await sharePut(env, cached.shop.id, cached);
    }
    const out = JSON.parse(JSON.stringify(cached));
    out.cached = true;
    out.servedAt = Date.now();
    out.receipt = {
      rows: [],
      calls: 0,
      total: 0,
      totalText: usd(0),
      rupiah: rupiah(0),
      rate: RP_PER_USD,
      notes: [],
      cached: true,
      cachedLabel: out.checkedAtLabel,
    };
    return json(out);
  }

  const rl = await rateLimit(env, request, "check");
  if (!rl.ok) return json({ ok: false, kind: "limit", error: rl.error }, 429);

  let igPromise = null;
  if (igNorm.ig) {
    igPromise = call(env, "crawl4ai", "/instagram/profile", { username: igNorm.ig }, 4000)
      .then((r) => ({ ok: true, r }))
      .catch((e) => ({ ok: false, e }));
  }

  let shopRes;
  try {
    shopRes = await call(env, "everyinfra", "/shopee/shop_info", { shop: norm.shop, country: "id" }, 11000);
  } catch (e) {
    return json({ ok: false, kind: "call", error: e.message }, 200);
  }

  const out = shopRes.run.output || {};
  const r = (out.results && (out.results.results || out.results)) || {};
  if (!r || !r.shop_name) {
    return json({
      ok: false,
      kind: "empty",
      error: "Shopee returned no shop for that. Check the link, or try the username instead of the link.",
    }, 200);
  }

  let ig = { state: "absent", note: "" };
  const calls = [{ provider: "everyinfra", endpoint: "/shopee/shop_info", cost: shopRes.cost, ms: shopRes.ms }];
  const notes = [];
  if (igPromise) {
    const got = await igPromise;
    if (got.ok) {
      calls.push({ provider: "crawl4ai", endpoint: "/instagram/profile", cost: got.r.cost, ms: got.r.ms });
      ig = igEvidence(got.r.run);
    } else {
      notes.push("Instagram did not answer in time.");
      ig = { state: "error", note: "Instagram did not answer in time for this check." };
    }
  }

  const nowMs = Date.now();
  const v = verdict(r, nowMs);
  const total = calls.reduce((s, c) => s + (c.cost || 0), 0);

  const payload = {
    ok: true,
    cached: false,
    shop: {
      name: r.shop_name || "no data",
      username: r.username || "no data",
      url: r.url || "",
      id: r.shop_id === undefined || r.shop_id === null ? "no data" : r.shop_id,
      official: typeof r.is_official_shop === "boolean" ? r.is_official_shop : null,
    },
    sentence: v.sentence,
    facts: v.facts,
    tail: v.tail,
    tone: v.tone,
    risk: v.risk,
    stats: {
      followers: num(r.follower_count),
      ratings: num(r.good_rating_count) === null && num(r.bad_rating_count) === null ? null : (num(r.good_rating_count) || 0) + (num(r.neutral_rating_count) || 0) + (num(r.bad_rating_count) || 0),
      items: num(r.item_count),
      response: num(r.response_rate),
      cancel: num(r.cancellation_rate),
      lastActiveText: isFinite(Date.parse(r.last_active_at)) ? activePhrase(Math.max(0, (nowMs - Date.parse(r.last_active_at)) / 60000)) : "no data",
    },
    timeline: {
      created: r.created_at || null,
      lastActive: r.last_active_at || null,
      now: new Date(nowMs).toISOString(),
    },
    evidence: { shopee: shopeeEvidence(r), maps: { state: "pending", note: "Google Maps is still being read." }, ig },
    receipt: {
      rows: calls.map((c) => rowText(c.provider, c.endpoint, c)),
      calls: calls.length,
      total,
      totalText: usd(total),
      rupiah: rupiah(total),
      rate: RP_PER_USD,
      notes,
      cached: false,
    },
    checkedAt: new Date(nowMs).toISOString(),
    checkedAtLabel: stampLabel(nowMs),
  };

  const ttl = EXAMPLE_SHOPS.includes(String(r.username || "")) ? EXAMPLE_TTL : CACHE_TTL;
  await cachePut(cacheKey, payload, ttl);
  if (payload.shop && payload.shop.id && payload.shop.id !== "no data") {
    await sharePut(env, payload.shop.id, payload);
  }
  return json(payload);
}

const SHARE_PREFIX = "share:";
const SHARE_TTL = 31536000;

async function sharePut(env, id, payload) {
  if (!id || id === "no data") return;
  if (!env.RATE) {
    console.warn("stillselling: the RATE KV binding is missing, so share records and rate limits are not stored.");
    return;
  }
  try {
    const stamp = String(payload && payload.checkedAt ? Date.parse(payload.checkedAt) || Date.now() : Date.now());
    payload.shareStamp = stamp;
    const body = JSON.stringify(payload);
    await env.RATE.put(SHARE_PREFIX + String(id) + ":" + stamp, body, { expirationTtl: SHARE_TTL });
    await env.RATE.put(SHARE_PREFIX + String(id) + ":latest", body, { expirationTtl: SHARE_TTL });
    const idxKey = SHARE_PREFIX + String(id) + ":index";
    let idx = [];
    try {
      const raw = await env.RATE.get(idxKey);
      if (raw) idx = JSON.parse(raw);
    } catch (e) {
      idx = [];
    }
    if (!Array.isArray(idx)) idx = [];
    if (idx.indexOf(stamp) === -1) idx.push(stamp);
    idx = idx.slice(-12);
    await env.RATE.put(idxKey, JSON.stringify(idx), { expirationTtl: SHARE_TTL });
  } catch (e) {
    console.warn("stillselling: share write failed.");
  }
}

/* A share page keeps the Maps card the live check ended with: when the Maps run
   for a shared shop finishes, fold that card and its cost into the stored record. */
async function mergeShareMaps(env, id, maps, row, cost) {
  if (!id || id === "no data") return;
  try {
    const p = await shareGet(env, id);
    if (!p || !p.evidence) return;
    if (p.evidence.maps && p.evidence.maps.state === "match" && maps.state !== "match") return;
    p.evidence.maps = maps;
    if (row && p.receipt && !p.receipt.cached) {
      const rows = Array.isArray(p.receipt.rows) ? p.receipt.rows : [];
      if (rows.indexOf(row) === -1) rows.push(row);
      p.receipt.rows = rows;
      p.receipt.calls = (Number(p.receipt.calls) || 0) + 1;
      p.receipt.total = Number(((Number(p.receipt.total) || 0) + (Number(cost) || 0)).toFixed(6));
      p.receipt.totalText = usd(p.receipt.total);
      p.receipt.rupiah = rupiah(p.receipt.total);
    }
    await sharePut(env, id, p);
  } catch (e) {}
}

async function shareGet(env, id, stamp) {
  try {
    if (env.RATE) {
      if (stamp) {
        /* A stamped link keeps the record it was made with. If that record is
           gone, say so; never show a newer check in its place. */
        const v = await env.RATE.get(SHARE_PREFIX + String(id) + ":" + String(stamp));
        return v ? JSON.parse(v) : null;
      }
      const latest = await env.RATE.get(SHARE_PREFIX + String(id) + ":latest");
      if (latest) return JSON.parse(latest);
    }
  } catch (e) {}
  return await cacheGet("https://cache.stillselling.internal/share?id=" + id);
}

/* Every check is stored on its own key, so a shop keeps its history and an
   old share link keeps the record it was made with. This returns the last few. */
async function handleHistory(url, env) {
  const id = String(url.pathname.split("/").pop() || "").replace(/[^0-9]/g, "");
  if (!id) return json({ ok: false, error: "No shop id." }, 400);
  if (!env.RATE) return json({ ok: true, records: [], configured: false });
  try {
    const raw = await env.RATE.get(SHARE_PREFIX + id + ":index");
    const idx = raw ? JSON.parse(raw) : [];
    const stamps = (Array.isArray(idx) ? idx : []).slice(-8);
    const records = [];
    for (const st of stamps) {
      const v = await env.RATE.get(SHARE_PREFIX + id + ":" + st);
      if (!v) continue;
      const r = JSON.parse(v);
      records.push({
        stamp: String(st),
        checkedAt: r.checkedAtLabel || r.checkedAt || "",
        tone: r.tone || "thin",
        sentence: r.sentence || "",
        cancel: r.stats && r.stats.cancel !== undefined ? r.stats.cancel : null,
        response: r.stats && r.stats.response !== undefined ? r.stats.response : null,
        calls: r.receipt ? r.receipt.calls : null,
        totalText: r.receipt ? r.receipt.totalText : null,
      });
    }
    return json({ ok: true, records, configured: true });
  } catch (e) {
    return json({ ok: false, error: "The history could not be read." }, 502);
  }
}

async function handleStats(env) {
  const key = "https://cache.stillselling.internal/stats";
  const cached = await cacheGet(key);
  if (cached) return json(Object.assign({ ok: true, cached: true }, cached));
  if (!env.MONID_KEY) return json({ ok: false, error: "The Monid key is not set on this deployment." }, 500);
  try {
    const res = await fetch(MONID + "/v1/usage", { headers: { authorization: "Bearer " + env.MONID_KEY } });
    if (!res.ok) return json({ ok: false, error: "Monid usage did not answer." }, 502);
    const d = await res.json();
    const out = {
      runs: d && d.totals ? d.totals.runs : null,
      cost: d && d.totals ? d.totals.cost : null,
      providers: d && Array.isArray(d.providers) ? d.providers.length : null,
      from: d ? d.from : null,
      to: d ? d.to : null,
    };
    await cachePut(key, out, 300);
    return json(Object.assign({ ok: true, cached: false }, out));
  } catch (e) {
    return json({ ok: false, error: "Monid usage did not answer." }, 502);
  }
}

async function handleShare(url, env) {
  const id = String(url.pathname.split("/").pop() || "").replace(/[^0-9]/g, "");
  if (!id) return json({ ok: false, error: "No shop id." }, 400);
  const stamp = String(url.searchParams.get("c") || "").replace(/[^0-9]/g, "");
  const p = await shareGet(env, id, stamp);
  if (!p) {
    return json({
      ok: false,
      missing: true,
      snapshot: !!stamp,
      error: stamp ? "That snapshot is no longer stored." : "No stored check for that link.",
    }, 404);
  }
  return json({ ok: true, payload: p });
}

function esc(t) {
  return String(t == null ? "" : t)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

async function sharePage(id, url, env) {
  const res = await env.ASSETS.fetch(new Request(new URL("/index.html", url).toString(), { method: "GET" }));
  let html = await res.text();
  const stamp = String(url.searchParams.get("c") || "").replace(/[^0-9]/g, "");
  const p = await shareGet(env, id, stamp);
  const clean = "https://stillselling.pages.dev/s/" + id;
  html = html.replace(/<link rel="canonical"[^>]*>\s*/i, "");
  if (!p) {
    const bare = clean + (stamp ? "?c=" + stamp : "");
    html = html.replace(/<meta property="og:url"[^>]*>/, '<meta property="og:url" content="' + bare + '">');
  }
  if (p && p.sentence) {
    const title = esc(p.shop.name + ": " + p.sentence);
    const riskN = p.risk && Array.isArray(p.risk.clauses) ? p.risk.clauses.length : 0;
    let shortTail = String(p.tail || "").replace(/^so\s+/i, "").replace(/^this seller\s+/i, "");
    if (shortTail) shortTail = shortTail.charAt(0).toLowerCase() + shortTail.slice(1);
    const short = shortTail + (riskN === 0 ? "" : riskN === 1 ? ", one risk" : ", " + riskN + " risks");
    const ogTitle = esc(p.shop.name + ": " + short);
    const desc = esc(p.sentence + " Checked " + (p.checkedAtLabel || "") + ". About Rp43 a check, receipt on the page.");
    html = html.replace(/<title>[^<]*<\/title>/, "<title>" + title + "</title>");
    html = html.replace(/<meta name="description"[^>]*>/, '<meta name="description" content="' + desc + '">');
    html = html.replace(/<meta property="og:title"[^>]*>/, '<meta property="og:title" content="' + ogTitle + '">');
    html = html.replace(/<meta property="og:description"[^>]*>/, '<meta property="og:description" content="' + desc + '">');
    const ogUrl = clean + (p.shareStamp ? "?c=" + p.shareStamp : "");
    html = html.replace(/<meta property="og:url"[^>]*>/, '<meta property="og:url" content="' + ogUrl + '">');
  }
  html = html.replace("</head>", '<link rel="canonical" href="' + clean + '">\n</head>');
  return new Response(html, {
    headers: Object.assign({
      "content-type": "text/html; charset=utf-8",
      "cache-control": "no-cache, must-revalidate",
    }, SEC_HEADERS),
  });
}

async function handleMaps(request, env) {
  if (request.method !== "POST") return json({ ok: false, error: "Use POST." }, 405);
  if (!env.MONID_KEY) return json({ ok: false, error: "The Monid key is not set on this deployment." }, 500);
  let body;
  try {
    body = await request.json();
  } catch (e) {
    return json({ ok: false, error: "Bad request body." }, 400);
  }
  const name = String((body && body.name) || "").trim();
  const username = String((body && body.username) || "").trim();
  const shopId = String((body && body.shopId) || "").replace(/[^0-9]/g, "");
  if (!name) return json({ ok: false, error: "No shop name to search." }, 400);

  const key = "https://cache.stillselling.internal/maps?name=" + encodeURIComponent(name);
  const cached = await cacheGet(key);
  if (cached) {
    const fromCache = Object.assign({}, cached.maps, { fromCache: true });
    await mergeShareMaps(env, shopId, fromCache, null, 0);
    return json({ ok: true, cached: true, maps: fromCache });
  }

  const rl = await rateLimit(env, request, "maps");
  if (!rl.ok) return json({ ok: false, kind: "limit", error: rl.error }, 429);

  try {
    const res = await call(env, "dataforseo", "/serp/google-maps", {
      keyword: name,
      location_name: "Indonesia",
      language_name: "Indonesian",
      depth: 5,
    }, 5000);
    const maps = mapsEvidence(name, res.run);
    const ttl = EXAMPLE_SHOPS.includes(username) ? EXAMPLE_TTL : CACHE_TTL;
    await cachePut(key, { maps }, ttl);
    await mergeShareMaps(env, shopId, maps, rowText("dataforseo", "/serp/google-maps", res), res.cost);
    return json({
      ok: true,
      cached: false,
      maps,
      row: rowText("dataforseo", "/serp/google-maps", res),
      cost: res.cost,
    });
  } catch (e) {
    return json({
      ok: true,
      cached: false,
      maps: { state: "error", note: "Google Maps did not answer in time. Monid may still charge for that call, so this receipt may understate the cost." },
      row: null,
      cost: 0,
    });
  }
}
