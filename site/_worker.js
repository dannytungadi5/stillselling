const MONID = "https://api.monid.ai";
const RP_PER_USD = 16700;
const POLL_MS = 400;
const POLL_TRIES = 40;
const CACHE_TTL = 600;
const EXAMPLE_TTL = 2592000;
const MAPS_TOKEN_TTL = 600000;
const EXAMPLE_SHOPS = ["wardahofficial", "tokoberkah.sembako", "butikbumil_bigsize"];
const EXAMPLE_IDS = { "59763733": "wardahofficial", "104640957": "tokoberkah.sembako", "27811775": "butikbumil_bigsize" };
const IP_HOUR_LIMIT = 12;
const GLOBAL_DAY_LIMIT = 300;
const TZ = "Asia/Jakarta";
const TZ_LABEL = "WIB (UTC+7)";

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
    if (url.pathname === "/api/stats") return handleStats(url, env, request);
    if (url.pathname.startsWith("/api/share/")) return handleShare(url, env);
    if (url.pathname.startsWith("/api/history/")) return handleHistory(url, env);
    if (/^\/(v-[abc]|v-icons-[ab]|icon-set-[ab]\.html)\/?$/.test(url.pathname)) {
      return new Response("Not found", { status: 404, headers: Object.assign({ "content-type": "text/plain; charset=utf-8" }, SEC_HEADERS) });
    }
    const shareMatch = url.pathname.match(/^\/s\/([^/]+)\/?$/);
    if (shareMatch) return sharePage(shareMatch[1], url, env);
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
    if (!/^(?:[a-z0-9-]+\.)*shopee\.[a-z.]+$/i.test(u.hostname)) {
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
    const bad = new Error("Monid did not answer properly (" + r.status + ").");
    bad.started = "unknown";
    throw bad;
  }
  if (r.status !== 202 && r.status !== 200) {
    const msg = (start && (start.message || (start.error && (start.error.message || start.error)))) || "no message";
    console.warn("stillselling: Monid refused the run (" + r.status + "): " + String(msg).slice(0, 300));
    const refused = new Error("Monid refused that call before it started, so nothing was charged for it.");
    refused.started = false;
    throw refused;
  }
  if (!start.runId) {
    const noId = new Error("Monid did not return a run id, so whether that call ran is unknown.");
    noId.started = "unknown";
    throw noId;
  }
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
      /* A failed status is not a refund: Monid ran the call, and whether it
         charged for it is not something this code can see. The receipt says so. */
      const e = new Error("That source came back with a failed status. Monid may still have charged for that call.");
      e.failed = true;
      e.started = true;
      e.runId = runId;
      throw e;
    }
  }
  const e = new Error("That source did not finish within " + Math.round(budget / 1000) + " seconds. Monid may still charge for that call.");
  e.timedOut = true;
  e.started = true;
  e.runId = runId;
  throw e;
}

/* The run id and the amount are kept the moment the provider gives them, and a
   missing or malformed price is recorded as unknown rather than as zero. */
function amountOf(run) {
  const raw = run && run.cost && typeof run.cost.value === "number"
    ? run.cost.value
    : run && run.price && run.price.amount && typeof run.price.amount.value === "number"
    ? run.price.amount.value
    : null;
  return raw !== null && isFinite(raw) && raw >= 0 ? raw : null;
}

function sourceRow(source, provider, endpoint, runId, amount, state) {
  return {
    source,
    provider,
    endpoint,
    runId: runId || null,
    amount,
    amountText: amount === null ? "unknown" : usd(amount),
    state,
  };
}

async function call(env, provider, endpoint, body, maxMs) {
  const t0 = Date.now();
  const start = await startRun(env, provider, endpoint, body);
  const run = await pollRun(env, start.runId, maxMs, t0);
  const amount = amountOf(run);
  return { run, amount, cost: amount === null ? 0 : amount, ms: Date.now() - t0, runId: (run && (run.id || run.runId)) || start.runId || null };
}

/* ---------- rate limit ---------- */

function today() {
  return new Date().toISOString().slice(0, 10);
}

/* One hourly bucket per mode and IP, so a Maps lookup cannot outrun the same
   per-IP limit a check has. Read-then-write on KV, not atomic: a burst of
   parallel requests from one IP can slip past the count by a few. */
async function rateLimit(env, request, mode) {
  /* No counter, no check: an unmetered deployment is the one that can burn the
     provider limit, so this fails closed rather than open. */
  if (!env.RATE) return { ok: false, error: "The check counter is not available on this deployment, so no check can run right now." };
  const ip = request.headers.get("cf-connecting-ip") || "unknown";
  const hourKey = "h:" + mode + ":" + ip + ":" + Math.floor(Date.now() / 3600000);
  const gKey = "g:" + today();
  const [h, g] = await Promise.all([env.RATE.get(hourKey), env.RATE.get(gKey)]);
  const hn = Number(h || 0);
  const gn = Number(g || 0);
  if (gn >= GLOBAL_DAY_LIMIT) return { ok: false, error: "StillSelling has run its checks for today. Try again tomorrow." };
  if (hn >= IP_HOUR_LIMIT) {
    return {
      ok: false,
      error: mode === "maps"
        ? "This page allows " + IP_HOUR_LIMIT + " Maps lookups an hour from one connection, and you have used them. Try again in a bit."
        : "This page allows " + IP_HOUR_LIMIT + " checks an hour from one connection, and you have used them. Try again in a bit.",
    };
  }
  try {
    await Promise.all([
      env.RATE.put(gKey, String(gn + 1), { expirationTtl: 86400 }),
      env.RATE.put(hourKey, String(hn + 1), { expirationTtl: 3600 }),
    ]);
  } catch (e) {
    /* The reservation could not be written, so the call is not made. */
    return { ok: false, error: "The check counter could not be written, so no check was started and nothing was charged." };
  }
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

  const riskClauses = [];
  if (canc !== null && canc >= 5) riskClauses.push("it cancels " + canc + "% of orders");
  if (resp !== null && resp < 10) riskClauses.push("it barely answers chats (" + resp + "% reply rate)");
  else if (resp !== null && resp < 50) riskClauses.push("it answers only " + resp + "% of chats");
  if (canc === null && resp === null) riskClauses.push("the record carries no cancellation rate and no reply rate");
  else if (canc === null) riskClauses.push("the record carries no cancellation rate");
  else if (resp === null) riskClauses.push("the record carries no reply rate");

  const parts = [];
  if (hasCreated) parts.push(madePhrase(daysBetween(created, nowMs), created));
  if (hasActive) parts.push(activePhrase(Math.max(0, (nowMs - active) / 60000)));
  if (resp !== null && resp >= 50) parts.push("answers " + resp + "% of chats");
  if (canc !== null && canc < 5) parts.push("cancels " + canc + "% of orders");
  const facts = cap(parts.join(", "));
  const ageDays = hasCreated ? daysBetween(created, nowMs) : null;
  const activeDays = hasActive ? (nowMs - active) / 86400000 : null;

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
  /* With no field to report there is no facts clause to hang the tail on, so the
     tail stands as its own sentence instead of starting with a comma. */
  const riskText = risky ? ", and the risk is that " + riskClauses.join(" and ") : "";
  const head = facts ? facts.replace(/\.$/, "") + ", " + base.tail : cap(base.tail.replace(/^so\s+/i, ""));
  const sentence = head + riskText + ".";
  return { tone, facts, tail: base.tail, risk: { level: risky ? "high" : "none", clauses: riskClauses }, sentence };
}

function usd(v) {
  return "$" + Number(v).toFixed(6);
}

function rupiah(v) {
  const rp = v * RP_PER_USD;
  if (!v) return "Rp0";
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
  const amount = c && c.amount !== undefined ? c.amount : (c && typeof c.cost === "number" ? c.cost : null);
  const money = amount === null || amount === undefined ? "amount unknown" : usd(amount);
  return provider + " " + endpoint + " · " + money + " · " + ((c && c.ms || 0) / 1000).toFixed(1) + "s";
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

/* ---------- cache keys, tokens, records ---------- */

function mapsKey(name) {
  return "https://cache.stillselling.internal/maps?name=" + encodeURIComponent(String(name || ""));
}

async function sha256hex(s) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(String(s)));
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

/* A check hands the page a signed token for its own record. /api/maps only
   searches the name and folds a card into the record that token names, so
   nobody can attach a card and a receipt row to someone else's shop, and the
   shop id, stamp and name cannot be swapped for someone else's. */
/* A Maps capability: it names one check, one stamp, one purpose and one expiry,
   and it is signed with the Monid key so it cannot be minted by a caller. */
async function mapsToken(env, checkId, stamp, exp) {
  return (await sha256hex(String(env.MONID_KEY || "") + "|maps|" + String(checkId) + "|" + String(stamp) + "|" + String(exp))).slice(0, 32);
}

/* The verdict is recomputed from the record's own four fields, against the
   moment the record was checked, so an unchanged record reads the same on a
   share page, a cached check and a fresh load instead of keeping a sentence a
   different code version wrote. */
function restate(p) {
  if (!p || !p.timeline || !p.stats) return p;
  const at = Date.parse(p.timeline.now) || Date.now();
  const v = verdict({
    created_at: p.timeline.created,
    last_active_at: p.timeline.lastActive,
    response_rate: p.stats.response,
    cancellation_rate: p.stats.cancel,
  }, at);
  p.tone = v.tone;
  p.sentence = v.sentence;
  p.facts = v.facts;
  p.tail = v.tail;
  p.risk = v.risk;
  return p;
}

/* A record whose Maps pass never came back would otherwise say "starting now"
   for ever. Read later, that call may have been charged, so it is unknown. */
function settlePendingMaps(p) {
  if (!p) return p;
  /* A record read back later is a stored record: any Maps row still marked
     pending becomes unknown, and the note that was only true while the call was
     starting is dropped. This holds whether or not the Maps card says pending,
     so a record written mid-flight reads the same way for whoever opens it. */
  if (p.receipt) {
    if (Array.isArray(p.receipt.sources)) {
      let touched = false;
      p.receipt.sources = p.receipt.sources.map((x) => {
        if (x && x.source === "Google Maps" && x.state === "pending") {
          touched = true;
          return Object.assign({}, x, { state: "unknown", amount: null, amountText: "unknown" });
        }
        return x;
      });
      if (touched) p.receipt.partial = p.receipt.sources.some((x) => x && (x.state === "unknown" || x.state === "pending"));
    }
    if (Array.isArray(p.receipt.notes)) {
      p.receipt.notes = p.receipt.notes.filter((n) => !/about to be read/i.test(String(n)));
    }
  }
  if (p.evidence && p.evidence.maps && p.evidence.maps.state === "pending") {
    p.evidence.maps = {
      state: "unread",
      note: "This record was stored before Google Maps answered, so its card carries no Maps evidence and the Maps call may have been charged.",
    };
  }
  return p;
}

/* A stored check served again: the record is the one kept from the earlier
   check, so this run made no Monid call and the receipt says so. */
function cachedResponse(rec) {
  const out = settlePendingMaps(restate(JSON.parse(JSON.stringify(rec))));
  out.cached = true;
  out.servedAt = Date.now();
  out.example = EXAMPLE_SHOPS.includes(String(out.shop && out.shop.username || ""));
  if (out.evidence && out.evidence.maps && out.evidence.maps.state === "pending") {
    out.evidence.maps = {
      state: "unread",
      note: "This record was stored before Google Maps answered, so this card carries no Maps evidence. The sentence above comes from the shop record alone.",
    };
  }
  out.receipt = {
    rows: [],
    calls: 0,
    total: 0,
    totalText: usd(0),
    rupiah: rupiah(0),
    rate: RP_PER_USD,
    notes: [],
    cached: true,
    cachedLabel: out.checkedAtLabel || "",
  };
  return out;
}

/* The three example shops are frozen fixtures: written once, with no expiry,
   and never touched by a later check. A click on one costs nothing, and if the
   fixture is missing the page says so instead of running a paid check. */
function exampleId(shop) {
  const key = String(shop || "");
  if (EXAMPLE_IDS[key]) return key;
  const hit = Object.keys(EXAMPLE_IDS).find((id) => EXAMPLE_IDS[id] === key);
  return hit || "";
}

async function exampleRecord(env, shop) {
  if (!env.RATE) return null;
  const id = exampleId(shop);
  if (!id) return null;
  try {
    let rec = null;
    const frozen = await env.RATE.get("fixture:" + id);
    if (frozen) {
      rec = JSON.parse(frozen);
    } else {
      /* Seed the fixture from the record this shop already has, once, and only
         when that record is complete. Nothing is called to make it. */
      const raw = await env.RATE.get(SHARE_PREFIX + id + ":latest");
      if (!raw) return null;
      rec = JSON.parse(raw);
      if (!rec || !rec.shop) return null;
      if (!rec.evidence) return null;
      if (!rec.evidence.maps || rec.evidence.maps.state === "pending") {
        rec.evidence.maps = {
          state: "unread",
          note: "This stored example was kept before Google Maps answered, so its card carries no Maps evidence. The sentence comes from the shop record alone.",
        };
      }
      await env.RATE.put("fixture:" + id, JSON.stringify(rec));
    }
    if (!rec || !rec.shop) return null;
    /* A frozen example has to be shareable: its link reads the stamped key, so
       the fixture is mirrored there once. The fixture stays the authority, it
       never expires, and nothing is called to make it. */
    const stamp = String(rec.shareStamp || "");
    if (validStamp(stamp) && validId(id)) {
      const key = SHARE_PREFIX + id + ":" + stamp;
      try {
        const there = await env.RATE.get(key);
        if (!there) await env.RATE.put(key, JSON.stringify(rec));
      } catch (e) {}
    }
    return rec;
  } catch (e) {
    return null;
  }
}

async function examplePut(env, payload) {
  const u = String(payload && payload.shop && payload.shop.username || "");
  if (!env.RATE || !EXAMPLE_SHOPS.includes(u)) return;
  try {
    await env.RATE.put("ex:" + u, JSON.stringify(payload), { expirationTtl: SHARE_TTL });
  } catch (e) {}
}

/* A finished check is kept in KV as well as in the edge cache. The edge cache
   alone could miss on an identical request (its put is best-effort and silent),
   which made a repeat check pay twice; KV is the record that has to hit. */
function checkKey(shop, ig) {
  return "chk:" + String(shop) + "|" + String(ig || "");
}

async function checkGet(env, key) {
  const hit = await cacheGet("https://cache.stillselling.internal/" + encodeURIComponent(key));
  if (hit) return hit;
  if (!env.RATE) return null;
  try {
    const raw = await env.RATE.get(key);
    return raw ? JSON.parse(raw) : null;
  } catch (e) {
    return null;
  }
}

async function checkPut(env, key, payload, ttl) {
  await cachePut("https://cache.stillselling.internal/" + encodeURIComponent(key), payload, ttl);
  if (!env.RATE) return;
  try {
    await env.RATE.put(key, JSON.stringify(payload), { expirationTtl: Math.max(60, ttl) });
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

  if (!igNorm.ig && exampleId(norm.shop)) {
    const kept = await exampleRecord(env, norm.shop);
    if (kept) {
      const out = cachedResponse(kept);
      out.shareReady = await shareReadyFor(env, out);
      return json(out);
    }
    return json({
      ok: false,
      kind: "fixture",
      error: "This is one of the stored examples and its record is not on this deployment, so the page will not spend a Monid call on it. Paste your own Shopee shop link to run a check.",
    }, 200);
  }

  const cacheKey = checkKey(norm.shop, igNorm.ig || "");
  const cached = await checkGet(env, cacheKey);
  if (cached) {
    /* The stamped record is the authority, so a cached answer is served from it
       when it is still there: that record carries the Maps card the check ended
       with. The cache copy is only a fallback for a record that is gone, and
       nothing is written here. */
    const stored = cached.checkId ? await shareRecord(env, cached.checkId) : null;
    const out = cachedResponse(stored || cached);
    if (igNorm.ig && out.checkId && out.evidence) {
      /* The record drops the Instagram association; the card kept beside it is
         what lets a repeat check with the same handle show it again. */
      let kept = null;
      try {
        const raw = env.RATE ? await env.RATE.get("ig:" + out.checkId) : null;
        if (raw) kept = JSON.parse(raw);
      } catch (e) { kept = null; }
      if (kept && kept.state === "match") {
        out.evidence.ig = kept;
      } else if (!out.evidence.ig || out.evidence.ig.state !== "match") {
        out.evidence.ig = { state: "unread", note: "This record was served from an earlier check that did not keep the Instagram card, so no profile is shown for the handle you typed. Nothing was charged for one." };
      }
    }
    out.shareReady = await shareReadyFor(env, out);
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
    /* A call that failed may still have been charged, and the Instagram call
       may already have run alongside it. Both belong on the receipt even
       though there is no verdict to show. */
    const started = e && e.started;
    const state = started === false ? "not-run" : "unknown";
    const sources = [sourceRow("Shopee shop record", "everyinfra", "/shopee/shop_info", (e && e.runId) || null, null, state)];
    const rows = [];
    let calls = 0;
    let partial = started !== false;
    const notes = [];
    if (started === false) {
      notes.push("Monid refused the shop call before it started, so nothing was charged for it.");
    } else {
      rows.push("everyinfra /shopee/shop_info · amount unknown · " + ((e && e.ms) || 0) + "ms");
      calls = 1;
      notes.push("The shop record call did not return a usable answer, and Monid may still have charged for it, so this total is partial.");
    }
    if (igPromise) {
      const got = await igPromise;
      if (got && got.ok) {
        const igAmt = got.r.amount === undefined ? null : got.r.amount;
        sources.push(sourceRow("Instagram profile", "crawl4ai", "/instagram/profile", got.r.runId || null, igAmt, igAmt === null ? "unknown" : "charged"));
        rows.push(rowText("crawl4ai", "/instagram/profile", { cost: got.r.cost, ms: got.r.ms, amount: igAmt }));
        calls += 1;
        if (igAmt === null) partial = true;
      } else {
        sources.push(sourceRow("Instagram profile", "crawl4ai", "/instagram/profile", null, null, "unknown"));
        partial = true;
        notes.push("The Instagram call did not answer, and Monid may still have charged for it.");
      }
    }
    sources.push(sourceRow("Google Maps", "dataforseo", "/serp/google-maps", null, null, "not-run"));
    return json({
      ok: false,
      kind: "call",
      error: e.message,
      receipt: {
        rows,
        calls,
        total: 0,
        totalText: usd(0),
        rupiah: rupiah(0),
        rate: RP_PER_USD,
        notes,
        cached: false,
        partial,
        sources,
      },
    }, 200);
  }

  const out = shopRes.run.output || {};
  const r = (out.results && (out.results.results || out.results)) || {};
  if (!r || !r.shop_name) {
    /* The Instagram call was started beside the shop call, so it is awaited and
       put on the receipt here too: it may already have been charged. */
    const eRows = [rowText("everyinfra", "/shopee/shop_info", { cost: shopRes.cost, ms: shopRes.ms, amount: shopRes.amount })];
    const eSources = [sourceRow("Shopee shop record", "everyinfra", "/shopee/shop_info", shopRes.runId, shopRes.amount, shopRes.amount === null ? "unknown" : "charged")];
    const eNotes = ["The shop record came back without a shop, so there is no sentence. The call is still on the receipt."];
    let eCalls = 1;
    let eTotal = shopRes.cost || 0;
    let ePartial = shopRes.amount === null;
    if (shopRes.amount === null) eNotes.push("Monid did not report what that call cost, so the amount is unknown.");
    if (igPromise) {
      const got = await igPromise;
      if (got && got.ok) {
        const igAmt = got.r.amount === undefined ? null : got.r.amount;
        eRows.push(rowText("crawl4ai", "/instagram/profile", { cost: got.r.cost, ms: got.r.ms, amount: igAmt }));
        eSources.push(sourceRow("Instagram profile", "crawl4ai", "/instagram/profile", got.r.runId || null, igAmt, igAmt === null ? "unknown" : "charged"));
        eCalls += 1;
        eTotal = Number((eTotal + (igAmt === null ? 0 : igAmt)).toFixed(6));
        if (igAmt === null) {
          ePartial = true;
          eNotes.push("Monid did not report what the Instagram call cost, so the amount is unknown.");
        }
      } else {
        eSources.push(sourceRow("Instagram profile", "crawl4ai", "/instagram/profile", null, null, "unknown"));
        ePartial = true;
        eNotes.push("The Instagram call did not answer, and Monid may still have charged for it.");
      }
    }
    eSources.push(sourceRow("Google Maps", "dataforseo", "/serp/google-maps", null, null, "not-run"));
    return json({
      ok: false,
      kind: "empty",
      error: "Shopee returned no shop for that. Check the link, or try the username instead of the link.",
      receipt: {
        rows: eRows,
        calls: eCalls,
        total: eTotal,
        totalText: usd(eTotal),
        rupiah: rupiah(eTotal),
        rate: RP_PER_USD,
        notes: eNotes,
        cached: false,
        partial: ePartial,
        sources: eSources,
      },
    }, 200);
  }

  let ig = { state: "absent", note: "" };
  const calls = [{ provider: "everyinfra", endpoint: "/shopee/shop_info", cost: shopRes.cost, ms: shopRes.ms, amount: shopRes.amount }];
  const sources = [sourceRow("Shopee shop record", "everyinfra", "/shopee/shop_info", shopRes.runId, shopRes.amount, shopRes.amount === null ? "unknown" : "charged")];
  const notes = [];
  if (igPromise) {
    const got = await igPromise;
    if (got.ok) {
      calls.push({ provider: "crawl4ai", endpoint: "/instagram/profile", cost: got.r.cost, ms: got.r.ms, amount: got.r.amount });
      sources.push(sourceRow("Instagram profile", "crawl4ai", "/instagram/profile", got.r.runId, got.r.amount, got.r.amount === null ? "unknown" : "charged"));
      ig = igEvidence(got.r.run);
    } else {
      notes.push("Instagram did not answer in time, and Monid may still have charged for that call, so this total is partial.");
      sources.push(sourceRow("Instagram profile", "crawl4ai", "/instagram/profile", null, null, "unknown"));
      ig = { state: "error", note: "Instagram did not answer in time for this check." };
    }
  }

  const nowMs = Date.now();
  const v = verdict(r, nowMs);
  const total = calls.reduce((s, c) => s + (c.cost || 0), 0);
  const unknown = sources.some((x) => x.state === "unknown");
  /* If Maps is about to be called, this first receipt must not say "not run":
     the call is starting, and a screenshot taken now would understate the cost.
     It is marked pending and the total is partial until Maps answers. */
  const shopNameForMaps = String(r.shop_name || "").trim();
  const mapsPlanned = /^[0-9]+$/.test(String(r.shop_id === undefined || r.shop_id === null ? "" : r.shop_id).trim()) && !!shopNameForMaps && shopNameForMaps !== "no data";
  sources.push(sourceRow("Google Maps", "dataforseo", "/serp/google-maps", null, null, mapsPlanned ? "pending" : "not-run"));
  const partialFirst = unknown || mapsPlanned;

  const payload = {
    ok: true,
    cached: false,
    shop: {
      name: r.shop_name || "no data",
      username: r.username || "no data",
      url: r.shop_id !== undefined && r.shop_id !== null && /^[0-9]+$/.test(String(r.shop_id).trim()) ? "https://shopee.co.id/shop/" + String(r.shop_id).trim() : "",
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
      notes: mapsPlanned
        ? notes.concat(["Google Maps is about to be read, so this total is what the check has spent so far."])
        : notes,
      cached: false,
      partial: partialFirst,
      sources,
    },
    checkedAt: new Date(nowMs).toISOString(),
    checkedAtLabel: stampLabel(nowMs),
  };

  const ttl = EXAMPLE_SHOPS.includes(String(r.username || "")) ? EXAMPLE_TTL : CACHE_TTL;
  /* The stamped record is written first and is the authority. The cache copy is
     only a fast path, and the share button is gated on `stored`. */
  payload.checkId = crypto.randomUUID();
  payload.shareStamp = String(Date.parse(payload.checkedAt) || Date.now());
  const shopId = payload.shop && payload.shop.id;
  if (validId(shopId)) {
    payload.stored = await shareStore(env, shopId, payload);
    if (payload.stored) await shareLatest(env, shopId, payload);
    payload.mapsTokenExp = Date.now() + MAPS_TOKEN_TTL;
    payload.mapsToken = await mapsToken(env, payload.checkId, payload.shareStamp, payload.mapsTokenExp);
  } else {
    payload.stored = false;
  }
  /* The stamped record drops the Instagram association on purpose, so the
     profile is kept beside it: a repeat check with the same handle can show
     the card it already paid for. */
  if (payload.checkId && ig && ig.state === "match" && env.RATE) {
    try { await env.RATE.put("ig:" + payload.checkId, JSON.stringify(ig), { expirationTtl: SHARE_TTL }); } catch (e) {}
  }
  payload.shareReady = payload.stored === true && !!payload.checkId;
  await checkPut(env, cacheKey, payload, ttl);
  return json(payload);
}

const SHARE_PREFIX = "share:";
const SHARE_TTL = 31536000;

/* Ids and stamps are checked whole, never trimmed to digits: a malformed link
   is a missing record, not somebody else's record. */
function validId(v) { return /^[0-9]{1,20}$/.test(String(v == null ? "" : v)); }
function validStamp(v) { return /^[0-9]{10,16}$/.test(String(v == null ? "" : v)); }

/* The handle the requester typed is theirs, not the shop's: a stored record
   keeps the Shopee evidence and drops the Instagram association. */
function sharedShape(payload) {
  if (!payload || !payload.evidence) return payload;
  return Object.assign({}, payload, { evidence: Object.assign({}, payload.evidence, { ig: { state: "absent", note: "" } }) });
}

/* The stamped record is the authority. It is written first, keyed by the check
   id and the stamp, and every later step rewrites that same record. */
async function shareStore(env, id, payload) {
  if (!env.RATE || !validId(id) || !payload || !payload.checkId || !validStamp(payload.shareStamp)) return false;
  try {
    const body = JSON.stringify(sharedShape(payload));
    await env.RATE.put(SHARE_PREFIX + String(id) + ":" + payload.shareStamp, body, { expirationTtl: SHARE_TTL });
    await env.RATE.put("rec:" + payload.checkId, body, { expirationTtl: SHARE_TTL });
    return true;
  } catch (e) {
    return false;
  }
}

/* Latest moves forward only. KV has no compare-and-swap, so this reads, writes
   and reads back, and retries while another writer got in between. Best effort,
   never a guarantee: a newer check can still lose a race, and the stamped link
   is what stays exact. */
async function shareLatest(env, id, payload) {
  if (!env.RATE || !validId(id) || !validStamp(payload && payload.shareStamp)) return;
  const key = SHARE_PREFIX + String(id) + ":latest";
  const body = JSON.stringify(sharedShape(payload));
  for (let i = 0; i < 3; i++) {
    let prev = 0;
    try {
      const raw = await env.RATE.get(key);
      if (raw) prev = Number(JSON.parse(raw).shareStamp) || 0;
    } catch (e) {
      /* The current value could not be read, so an older record must not
         overwrite it. Best effort, and this is the safe side of it. */
      return;
    }
    if (prev && prev > Number(payload.shareStamp)) return;
    await env.RATE.put(key, body, { expirationTtl: SHARE_TTL });
    try {
      const after = await env.RATE.get(key);
      if (after && Number(JSON.parse(after).shareStamp) === Number(payload.shareStamp)) break;
    } catch (e) { break; }
  }
  try {
    const idxKey = SHARE_PREFIX + String(id) + ":index";
    const raw = await env.RATE.get(idxKey);
    let idx = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(idx)) idx = [];
    if (idx.indexOf(payload.shareStamp) === -1) idx.push(payload.shareStamp);
    idx = idx.slice(-12);
    await env.RATE.put(idxKey, JSON.stringify(idx), { expirationTtl: SHARE_TTL });
  } catch (e) {}
}

async function shareRecord(env, checkId) {
  if (!env.RATE || !checkId || !/^[A-Za-z0-9-]{8,64}$/.test(String(checkId))) return null;
  try {
    const raw = await env.RATE.get("rec:" + String(checkId));
    return raw ? JSON.parse(raw) : null;
  } catch (e) {
    return null;
  }
}

/* Finalising a check rewrites exactly that check's record: its own stamped key
   and its own check id. Nothing else is touched. */
async function finaliseRecord(env, id, checkId, maps, row, cost, partial, source) {
  const p = await shareRecord(env, checkId);
  if (!p || !p.evidence) return false;
  if (p.evidence.maps && p.evidence.maps.state === "match" && maps && maps.state !== "match") return false;
  p.evidence.maps = maps;
  if (p.receipt && !p.receipt.cached) {
    if (source) {
      const list = Array.isArray(p.receipt.sources) ? p.receipt.sources : [];
      const at = list.findIndex((x) => x && x.source === source.source);
      if (at >= 0) list[at] = source; else list.push(source);
      p.receipt.sources = list;
      if (source.state === "unknown") p.receipt.partial = true;
    }
    if (partial) {
      p.receipt.partial = true;
      const notes = Array.isArray(p.receipt.notes) ? p.receipt.notes : [];
      const note = "Google Maps did not answer, and Monid may still have charged for that call, so this total is partial.";
      if (notes.indexOf(note) === -1) notes.push(note);
      p.receipt.notes = notes;
    }
    if (row) {
      const rows = Array.isArray(p.receipt.rows) ? p.receipt.rows : [];
      if (rows.indexOf(row) === -1) rows.push(row);
      p.receipt.rows = rows;
      p.receipt.calls = (Number(p.receipt.calls) || 0) + 1;
      p.receipt.total = Number(((Number(p.receipt.total) || 0) + (Number(cost) || 0)).toFixed(6));
      p.receipt.totalText = usd(p.receipt.total);
      p.receipt.rupiah = rupiah(p.receipt.total);
    }
  }
  /* Partial is a fact about the sources, not a flag to leave set: once every
     source is charged or not run, the total is final. */
  const srcs = Array.isArray(p.receipt.sources) ? p.receipt.sources : [];
  p.receipt.partial = srcs.some((x) => x && (x.state === "unknown" || x.state === "pending"));
  /* The phase-1 note belongs to the moment before Maps answered. Once the Maps
     source is settled it is replaced, not stacked under a final total. */
  if (Array.isArray(p.receipt.notes) && srcs.every((x) => !x || x.state !== "pending")) {
    p.receipt.notes = p.receipt.notes.filter((n) => !/about to be read/i.test(String(n)));
  }
  const ok = await shareStore(env, id, p);
  if (ok) await shareLatest(env, id, p);
  return ok;
}

async function shareGet(env, id, stamp) {
  if (!env.RATE || !validId(id)) return null;
  try {
    if (stamp) {
      /* A stamped link keeps the record it was made with. If that record is
         gone, say so; never show a newer check in its place. */
      if (!validStamp(stamp)) return null;
      const v = await env.RATE.get(SHARE_PREFIX + String(id) + ":" + String(stamp));
      return v ? JSON.parse(v) : null;
    }
    const latest = await env.RATE.get(SHARE_PREFIX + String(id) + ":latest");
    return latest ? JSON.parse(latest) : null;
  } catch (e) {
    return null;
  }
}

/* Whether a served record can honestly be offered as a share link. A record
   written by this build answers with its own stored flag: true only when the
   write that just happened succeeded. A record from before check ids existed,
   or a frozen example, is offered only when its stamped key actually reads
   back, so a link that would 404 is never handed out. */
async function shareReadyFor(env, payload) {
  if (!payload || !validStamp(payload.shareStamp)) return false;
  const id = payload.shop && payload.shop.id;
  if (!validId(id)) return false;
  if (typeof payload.stored === "boolean") return payload.stored === true && !!payload.checkId;
  return !!(await shareGet(env, id, payload.shareStamp));
}

/* Every check is stored on its own key, so a shop keeps its history and an
   old share link keeps the record it was made with. This returns the last few. */
async function handleHistory(url, env) {
  const id = String(url.pathname.split("/").pop() || "");
  if (!validId(id)) return json({ ok: false, error: "That is not a shop id, so there is no history to read." }, 400);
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

async function handleStats(url, env, request) {
  const key = "https://cache.stillselling.internal/stats";
  const fresh = url && url.searchParams.get("fresh");
  const cached = await cacheGet(key);
  if (cached && !fresh) return json(Object.assign({ ok: true, cached: true }, cached));
  /* A fresh read is a call to Monid, so it is held to one every 15 seconds no
     matter how often the page asks, and to one a minute per connection. */
  if (fresh && env.RATE) {
    const ip = (request && request.headers.get("cf-connecting-ip")) || "unknown";
    const minKey = "st:" + ip + ":" + Math.floor(Date.now() / 60000);
    try {
      if (await env.RATE.get(minKey)) return cached ? json(Object.assign({ ok: true, cached: true }, cached)) : json({ ok: false, error: "Usage was read a moment ago. Try again in a minute." }, 429);
      await env.RATE.put(minKey, "1", { expirationTtl: 120 });
    } catch (e) {
      if (cached) return json(Object.assign({ ok: true, cached: true }, cached));
    }
  }
  if (cached && fresh) {
    const at = Number(cached.readAt || 0);
    if (at && Date.now() - at < 15000) return json(Object.assign({ ok: true, cached: true }, cached));
  }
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
    await cachePut(key, Object.assign({}, out, { readAt: Date.now() }), 60);
    return json(Object.assign({ ok: true, cached: false }, out));
  } catch (e) {
    return json({ ok: false, error: "Monid usage did not answer." }, 502);
  }
}

async function handleShare(url, env) {
  const id = String(url.pathname.split("/").pop() || "");
  if (!validId(id)) return json({ ok: false, error: "That is not a shop id, so there is no stored check to read." }, 400);
  const stampRaw = String(url.searchParams.get("c") || "");
  if (stampRaw && !validStamp(stampRaw)) {
    /* A truncated or edited snapshot id is not a request for the latest check. */
    return json({
      ok: false,
      missing: true,
      snapshot: true,
      unreadable: true,
      error: "This link's snapshot id is malformed, so the snapshot cannot be read. A full link looks like /s/<shop id>?c=<snapshot id>.",
    }, 404);
  }
  const stamp = stampRaw;
  const p = settlePendingMaps(restate(await shareGet(env, id, stamp)));
  if (!p) {
    return json({
      ok: false,
      missing: true,
      snapshot: !!stamp,
      error: stamp ? "That snapshot is no longer stored." : "No stored check for that link.",
    }, 404);
  }
  /* This record was just read from KV, so its link is real: the share card on
     this page must offer it even when the record predates check ids. */
  p.shareReady = true;
  /* A bare link reads the latest record; a stamped one names one check. The page
     says which of the two the reader is looking at. */
  const latest = stamp ? await shareGet(env, id, "") : p;
  const isLatest = !!(latest && String(latest.shareStamp) === String(p.shareStamp));
  return json({ ok: true, payload: p, pinned: !!stamp, isLatest });
}

function esc(t) {
  return String(t == null ? "" : t)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

async function sharePage(rawId, url, env) {
  const id = validId(rawId) ? String(rawId) : "";
  const res = await env.ASSETS.fetch(new Request(new URL("/index.html", url).toString(), { method: "GET" }));
  let html = await res.text();
  const stampRaw = String(url.searchParams.get("c") || "");
  const badStamp = !!stampRaw && !validStamp(stampRaw);
  const stamp = badStamp ? "" : stampRaw;
  const p = badStamp ? null : restate(await shareGet(env, id, stamp));
  const clean = "https://stillselling.pages.dev/s/" + id;
  html = html.replace(/<link rel="canonical"[^>]*>\s*/i, "");
  if (!p) {
    const bare = clean + (stamp ? "?c=" + stamp : "");
    html = html.replace(/<meta property="og:url"[^>]*>/, () => '<meta property="og:url" content="' + bare + '">');
  }
  if (p && p.sentence) {
    const title = esc(p.shop.name + ": " + p.sentence);
    const riskN = p.risk && Array.isArray(p.risk.clauses) ? p.risk.clauses.length : 0;
    let shortTail = String(p.tail || "").replace(/^so\s+/i, "").replace(/^this seller\s+/i, "");
    if (shortTail) shortTail = shortTail.charAt(0).toLowerCase() + shortTail.slice(1);
    const short = shortTail + (riskN === 0 ? "" : riskN === 1 ? ", one risk" : ", " + riskN + " risks");
    const ogTitle = esc(p.shop.name + ": " + short);
    const desc = esc(p.sentence + " Checked " + (p.checkedAtLabel || "") + ". About Rp43 a check, receipt on the page.");
    html = html.replace(/<title>[^<]*<\/title>/, () => "<title>" + title + "</title>");
    html = html.replace(/<meta name="description"[^>]*>/, () => '<meta name="description" content="' + desc + '">');
    html = html.replace(/<meta property="og:title"[^>]*>/, () => '<meta property="og:title" content="' + ogTitle + '">');
    html = html.replace(/<meta property="og:description"[^>]*>/, () => '<meta property="og:description" content="' + desc + '">');
    const ogUrl = clean + (p.shareStamp ? "?c=" + p.shareStamp : "");
    html = html.replace(/<meta property="og:url"[^>]*>/, () => '<meta property="og:url" content="' + ogUrl + '">');
  }
  html = html.replace("</head>", () => '<link rel="canonical" href="' + clean + '">\n</head>');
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
  const checkId = String((body && body.checkId) || "");
  const stamp = String((body && body.stamp) || "");
  const token = String((body && body.token) || "");
  const exp = Number((body && body.exp) || 0);
  if (!checkId || !validStamp(stamp) || !exp) {
    return json({ ok: false, kind: "origin", error: "There is no stored check to attach a Maps card to." }, 400);
  }
  const rec = await shareRecord(env, checkId);
  if (!rec) {
    return json({ ok: false, kind: "origin", error: "That check's record is not stored, so Google Maps was not called and nothing was charged." }, 400);
  }
  if (String(rec.shareStamp) !== stamp) {
    return json({ ok: false, kind: "origin", error: "This Maps request does not match the stored check, so it was not made." }, 400);
  }
  if (exp < Date.now()) {
    return json({ ok: false, kind: "origin", error: "This Maps pass has expired, so no call was made and nothing was charged. Run the check again." }, 400);
  }
  const expect = await mapsToken(env, checkId, stamp, exp);
  if (!token || token !== expect) {
    return json({ ok: false, kind: "origin", error: "This Maps lookup did not come from this check, so it was not made." }, 400);
  }
  const name = String((rec.shop && rec.shop.name) || "").trim();
  const shopId = rec.shop && rec.shop.id;
  if (!name || name === "no data" || !validId(shopId)) {
    return json({ ok: false, kind: "origin", error: "That record carries no shop name to look up, so Google Maps was not called." }, 400);
  }
  if (rec.evidence && rec.evidence.maps && rec.evidence.maps.state !== "pending") {
    return json({ ok: true, cached: true, already: true, maps: Object.assign({}, rec.evidence.maps, { fromCache: true }), source: null });
  }

  /* One paid Maps run per check. The claim is written before the run starts, so
     a replay of the same check joins the run in flight instead of buying a
     second one; if a run already started and cannot be read back, this refuses
     rather than starting another. */
  const runKey = "mapsrun:" + checkId;
  const readRun = async () => {
    try {
      const raw = env.RATE ? await env.RATE.get(runKey) : null;
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  };
  const finish = async (priorRec) => {
    const run = await pollRun(env, priorRec.runId, 5000, Date.now());
    const maps = mapsEvidence(name, run);
    const cost = run.cost && typeof run.cost.value === "number" ? run.cost.value : 0;
    const amount = amountOf(run);
    const row = rowText("dataforseo", "/serp/google-maps", { cost, ms: Date.now() - (priorRec.startedAt || Date.now()), amount });
    const source = sourceRow("Google Maps", "dataforseo", "/serp/google-maps", (run && (run.id || run.runId)) || priorRec.runId, amount, amount === null ? "unknown" : "charged");
    await finaliseRecord(env, shopId, checkId, maps, row, cost, false, source);
    return { maps, row, cost, source };
  };

  let prior = await readRun();
  if (prior && prior.runId) {
    try {
      const done = await finish(prior);
      return json({ ok: true, cached: false, reconciled: true, maps: done.maps, row: done.row, cost: done.cost, source: done.source });
    } catch (e) {
      /* The record has to agree with the tab: the share link for this check must
         not read "Google Maps not run" while the tab says the charge is unknown. */
      const source = sourceRow("Google Maps", "dataforseo", "/serp/google-maps", (e && e.runId) || prior.runId || null, null, "unknown");
      await finaliseRecord(env, shopId, checkId, { state: "error", note: "Google Maps did not answer. Monid may still have charged for that call, so this receipt may understate the cost." }, null, 0, true, source);
      return json({
        ok: false,
        kind: "maps",
        partial: true,
        error: "A Google Maps read for this check already started, and its result could not be read back, so no second call was made. Monid may still have charged for the first one.",
        source,
      });
    }
  }
  if (prior && prior.claim && !prior.runId) {
    /* Somebody else is starting this run: wait for its run id instead of paying again. */
    for (let i = 0; i < 8; i++) {
      await sleep(500);
      const now = await readRun();
      if (now && now.runId) {
        try {
          const done = await finish(now);
          return json({ ok: true, cached: false, reconciled: true, maps: done.maps, row: done.row, cost: done.cost, source: done.source });
        } catch (e) {
          break;
        }
      }
      if (!now || !now.claim) break;
    }
    {
      const source = sourceRow("Google Maps", "dataforseo", "/serp/google-maps", null, null, "unknown");
      await finaliseRecord(env, shopId, checkId, { state: "error", note: "Google Maps did not answer. Monid may still have charged for that call, so this receipt may understate the cost." }, null, 0, true, source);
      return json({
        ok: false,
        kind: "maps",
        partial: true,
        error: "A Google Maps read for this check is already starting, so this request did not start a second one. Monid may still charge for that read.",
        source,
      });
    }
  }

  const rl = await rateLimit(env, request, "maps");
  if (!rl.ok) return json({ ok: false, kind: "limit", error: rl.error }, 429);

  const claim = crypto.randomUUID();
  try {
    if (env.RATE) await env.RATE.put(runKey, JSON.stringify({ claim, startedAt: Date.now() }), { expirationTtl: 3600 });
  } catch (e) {
    return json({ ok: false, kind: "maps", error: "The Maps run could not be recorded, so no call was made and nothing was charged." });
  }
  const held = await readRun();
  if (held && held.claim && held.claim !== claim && !held.runId) {
    return json({
      ok: false,
      kind: "maps",
      partial: true,
      error: "Another Maps read claimed this check first, so this request did not start a second one.",
    });
  }
  try {
    const start = await startRun(env, "dataforseo", "/serp/google-maps", {
      keyword: name,
      location_name: "Indonesia",
      language_name: "Indonesian",
      depth: 5,
    });
    try {
      if (env.RATE) await env.RATE.put(runKey, JSON.stringify({ runId: start.runId, startedAt: Date.now() }), { expirationTtl: 3600 });
    } catch (e) {}
    const t0 = Date.now();
    const run = await pollRun(env, start.runId, 5000, t0);
    const maps = mapsEvidence(name, run);
    const cost = run.cost && typeof run.cost.value === "number" ? run.cost.value : 0;
    const amount = amountOf(run);
    const row = rowText("dataforseo", "/serp/google-maps", { cost, ms: Date.now() - t0, amount });
    const source = sourceRow("Google Maps", "dataforseo", "/serp/google-maps", (run && (run.id || run.runId)) || start.runId, amount, amount === null ? "unknown" : "charged");
    await finaliseRecord(env, shopId, checkId, maps, row, cost, false, source);
    return json({ ok: true, cached: false, maps, row, cost, source });
  } catch (e) {
    const source = sourceRow("Google Maps", "dataforseo", "/serp/google-maps", (e && e.runId) || null, null, "unknown");
    await finaliseRecord(env, shopId, checkId, { state: "error", note: "Google Maps did not answer in time. Monid may still charge for that call, so this receipt may understate the cost." }, null, 0, true, source);
    return json({
      ok: true,
      cached: false,
      partial: true,
      maps: { state: "error", note: "Google Maps did not answer in time. Monid may still charge for that call, so this receipt may understate the cost." },
      row: null,
      cost: 0,
      source,
    });
  }
}
