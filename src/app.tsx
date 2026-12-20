import React from "react";
import { createRoot } from "react-dom/client";
import {
  action,
  createLibrary,
  defineComponent,
  reactive,
  Renderer,
  useRenderNode,
  useStateField,
  useTriggerAction,
} from "@openuidev/react-lang";
import { z } from "zod/v4";
import { program } from "./program";
import { CSS, LAYOUT, MOTION, STRUCTURE, WHY, FIX, AUDIT, LANG, PROOF, LANG2, RULES, RISK } from "./css";
import { BUILD } from "./build";
import { THEMES, ThemeId } from "./themes";

/* ------------------------------------------------------------------ */
/* helpers                                                             */
/* ------------------------------------------------------------------ */

type Payload = {
  shop: { name: string; username: string; url: string; id: string | number; official: boolean | null };
  sentence: string;
  facts: string;
  tail: string;
  tone: string;
  stats: { followers: number | null; ratings: number | null; items: number | null; response: number | null; lastActiveText: string };
  timeline: { created: string | null; lastActive: string | null; now: string; ratings: number | null };
  evidence: {
    shopee: Array<[string, string]>;
    maps: any;
    ig: any;
  };
  receipt: { rows: string[]; calls: number; total: number; totalText: string; rupiah: string; rate: number; notes: string[]; cached?: boolean; cachedLabel?: string; partial?: boolean; sources?: Array<{ source: string; provider: string; endpoint: string; runId: string | null; amount: number | null; amountText: string; state: string }> };
  checkedAt: string;
  checkedAtLabel?: string;
  cached?: boolean;
  example?: boolean;
  mapsToken?: string;
  mapsTokenExp?: number;
  shareStamp?: string;
  checkId?: string;
  stored?: boolean;
  shareReady?: boolean;
};

function readPayload(raw: string): Payload | null {
  if (!raw) return null;
  try {
    const d = JSON.parse(raw);
    return d && d.shop ? (d as Payload) : null;
  } catch (e) {
    return null;
  }
}

/* A receipt can exist without a shop: a call that failed still cost money. */
function readReceiptPayload(raw: string): any | null {
  if (!raw) return null;
  try {
    const d = JSON.parse(raw);
    return d && d.receipt ? d : null;
  } catch (e) {
    return null;
  }
}

/* A stored record read back later: any Maps row still pending becomes unknown,
   the phase-1 note is dropped, and a pending Maps card says it was not read.
   The worker does this too; the page does it so a payload it was handed
   directly reads the same way. */
function settleStoredRecord(pl: any): any {
  if (!pl) return pl;
  if (pl.receipt) {
    const list = Array.isArray(pl.receipt.sources) ? pl.receipt.sources.slice() : [];
    let touched = false;
    pl.receipt.sources = list.map((x: any) => {
      if (x && x.source === "Google Maps" && x.state === "pending") {
        touched = true;
        return Object.assign({}, x, { state: "unknown", amount: null, amountText: "unknown" });
      }
      return x;
    });
    if (touched) pl.receipt.partial = pl.receipt.sources.some((x: any) => x && (x.state === "unknown" || x.state === "pending"));
    if (Array.isArray(pl.receipt.notes)) {
      pl.receipt.notes = pl.receipt.notes.filter((n: any) => !/about to be read/i.test(String(n)));
    }
  }
  if (pl.evidence && pl.evidence.maps && pl.evidence.maps.state === "pending") {
    pl.evidence.maps = {
      state: "unread",
      note: "This record was stored before Google Maps answered, so its card carries no Maps evidence and the Maps call may have been charged.",
    };
  }
  return pl;
}

function stamp(d: any): string {
  if (d && typeof d.checkedAtLabel === "string" && d.checkedAtLabel) return d.checkedAtLabel;
  const iso = d && d.checkedAt;
  if (!iso) return "no data";
  const t = new Date(iso);
  if (isNaN(t.getTime())) return "no data";
  return t.toISOString();
}

function monthYear(iso: string | null): string {
  if (!iso) return "no data";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "no data";
  try {
    return d.toLocaleDateString(undefined, { month: "short", year: "numeric" });
  } catch (e) {
    return iso.slice(0, 7);
  }
}

function n(v: number | null, suffix?: string): string {
  if (v === null || v === undefined) return "no data";
  return v.toLocaleString("en-US") + (suffix || "");
}

function shopAgeYears(nowMs: number, createdMs: number): string {
  const years = (nowMs - createdMs) / 86400000 / 365.25;
  if (years >= 1.5) return Math.round(years) + " years";
  const months = Math.max(1, Math.round(years * 12));
  return months + " month" + (months === 1 ? "" : "s");
}

function ago(iso: string | null, nowMs: number): string {
  if (!iso) return "no data";
  const t = Date.parse(iso);
  if (isNaN(t)) return "no data";
  const mins = Math.max(0, (nowMs - t) / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return Math.round(mins) + " min ago";
  const h = Math.round(mins / 60);
  if (h < 36) return h + " h ago";
  const d = Math.round(mins / 1440);
  if (d < 60) return d + " days ago";
  const mo = Math.round(d / 30.44);
  if (mo < 24) return mo + " months ago";
  return Math.floor(d / 365.25) + " years ago";
}

/* ------------------------------------------------------------------ */
/* brand                                                               */
/* ------------------------------------------------------------------ */

function Mark({ size = 34 }: { size?: number }) {
  return (
    <svg className="mark" width={size} height={size} viewBox="0 0 40 40" role="img" aria-label="StillSelling mark" fill="none">
      <circle cx="20" cy="20" r="18" stroke="currentColor" strokeWidth="1.6" />
      <path d="M14 17.2l1.5-3.7h9l1.5 3.7M14 17.2h12M15.2 17.2V26h9.6v-8.8M18.2 26v-4h3.6v4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="20" cy="17.2" r="1.4" fill="#e8590c" />
    </svg>
  );
}


/* Jejak icon set: thin line, one dot where the action happens. */
const JEJAK: Record<string, [string, string]> = {
  shop: ["M3.5 9.5l2-5h13l2 5M3.5 9.5h17M5 9.5V20h14V9.5M9.5 20v-6h5v6", "12 9.5"],
  pulse: ["M2.5 12.5h4l2.2-6 3.2 12 2.4-8 1.6 2h5.6", "20 12.5"],
  clock: ["M12 3.5a8.5 8.5 0 100 17 8.5 8.5 0 000-17zM12 7.5V12l3.2 2", "12 12"],
  chat: ["M4 5.5h16v10H9.5L4 19.5v-14z", "8 10.5"],
  cancel: ["M6.5 6.5l11 11M17.5 6.5l-11 11", "12 12"],
  pin: ["M12 21c4.5-4.2 7-7.6 7-11a7 7 0 10-14 0c0 3.4 2.5 6.8 7 11zM12 12.5a2.5 2.5 0 100-5 2.5 2.5 0 000 5z", "12 10"],
  insta: ["M8 3.5h8a4.5 4.5 0 014.5 4.5v8a4.5 4.5 0 01-4.5 4.5H8A4.5 4.5 0 013.5 16V8A4.5 4.5 0 018 3.5zM12 8.2a3.8 3.8 0 100 7.6 3.8 3.8 0 000-7.6zM16.8 7.2h.01", "16.8 7.2"],
  receipt: ["M6.5 3.5h11V21l-2.8-1.8L12 21l-2.7-1.8L6.5 21V3.5zM9.5 8.5h5M9.5 12.5h5", "9.5 12.5"],
  shield: ["M12 3.2l7.5 2.8v5.6c0 4.6-3.2 7.4-7.5 8.4-4.3-1-7.5-3.8-7.5-8.4V6l7.5-2.8zM12 9v3.6", "12 9"],
  copy: ["M9.5 8.5h9v10h-9v-10zM5.5 15.5v-10h9", "14 13"],
  link: ["M10.5 13.5a3.5 3.5 0 005 0l2.5-2.5a3.5 3.5 0 00-5-5l-1 1M13.5 10.5a3.5 3.5 0 00-5 0L6 13a3.5 3.5 0 005 5l1-1", "12 12"],
  arrow: ["M4.5 12h14M13 6.5l5.5 5.5L13 17.5", "18 12"],
};

function Jejak({ name, size = 16 }: { name: string; size?: number }) {
  const ic = JEJAK[name];
  if (!ic) return null;
  const [x, y] = ic[1].split(" ");
  return (
    <svg className="jejak" width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true"
      stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round">
      <path d={ic[0]} />
      <circle cx={x} cy={y} r={1.3} fill="#e8590c" stroke="none" />
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* frame + input                                                       */
/* ------------------------------------------------------------------ */

const Page = defineComponent({
  name: "Page",
  description: "Page frame: brand header, then the children stacked, then a footer line.",
  props: z.object({ tagline: z.string(), children: z.array(z.any()), foot: z.string() }),
  component: ({ props }) => {
    const renderNode = useRenderNode();
    return (
      <div className="page">
        <a className="skip" href="#main">Skip to the check</a>
        <header className="brand">
          <Mark />
          <div className="brandText">
            <div className="wordmark">Still<span>Selling</span></div>
            <p className="tagline">{props.tagline}</p>
          </div>
        </header>
        <main className="stack" id="main">{renderNode(props.children)}</main>
        <footer className="foot">{props.foot}</footer>
      </div>
    );
  },
});

const Hero = defineComponent({
  name: "Hero",
  description: "The top of the page: what this is, and the promise in one line.",
  props: z.object({ kicker: z.string(), head: z.string(), promise: z.string() }),
  component: ({ props }) => (
    <section className="hero">
      <div className="heroLead">
        <p className="heroKicker">{props.kicker}</p>
        <h1 className="heroHead">{props.head}</h1>
        <p className="heroPromise">{props.promise}</p>
      </div>
    </section>
  ),
});

const CostRail = defineComponent({
  name: "CostRail",
  description: "What a check costs: an estimate before the check, the actual Monid total once the receipt exists.",
  props: z.object({ ig: reactive(z.string()), result: reactive(z.string()), s3: reactive(z.string()) }),
  component: ({ props }) => {
    const ig = useStateField<string>("ig", props.ig || "");
    const result = useStateField<string>("result", props.result || "");
    const s3 = useStateField<string>("s3", props.s3 || "no");
    const final = s3.value === "yes";
    const withIg = String(ig.value || "").trim().length > 0;
    let done: any = null;
    let example = false;
    try {
      const p = JSON.parse(String(result.value || ""));
      if (p && p.receipt && typeof p.receipt.total === "number" && (p.receipt.calls > 0 || p.receipt.cached)) done = p.receipt;
      example = !!(p && p.example);
    } catch (e) {
      done = null;
    }
    if (done) {
      const n = Number(done.calls) || 0;
      const sources: any[] = Array.isArray(done.sources) ? done.sources : [];
      const unknownNames = sources.filter((x) => x && (x.state === "unknown" || x.state === "pending")).map((x) => String(x.source));
      const mapsSource = sources.filter((x) => x && x.source === "Google Maps")[0];
      const mapsAsked = !!mapsSource && mapsSource.state !== "not-run";
      const partial = !!done.partial;
      const settled = final && !partial;
      const label = settled ? "This check cost" : "Cost so far";
      const big = !settled && n > 0 && !done.cached && Number(done.total) === 0 ? "unknown" : done.rupiah;
      let note = "";
      if (done.cached) {
        note = "Served from the record of an earlier check (" + String(done.cachedLabel || "") + "), so no new Monid call was made." +
          (example ? " This shop is one of the stored examples, kept so opening it costs nothing." : "");
      } else if (settled) {
        note = String(n) + " Monid call" + (n === 1 ? "" : "s") + " · " + String(done.totalText) + ", from the receipt below.";
      } else if (!final && mapsAsked) {
        note = "Google Maps is still running, so this is what the check has spent so far. The receipt replaces it when Maps answers.";
      } else if (!final && !mapsAsked) {
        note = "This check stopped before Google Maps was asked, so nothing was spent there. The receipt below is what it did cost.";
      } else {
        note = "This total is partial: " + (unknownNames.length ? unknownNames.join(", ") + " may still add to it" : "a source may still add to it") + ". The receipt below says which.";
      }
      return (
        <aside className="costRail" aria-label="What this check cost">
          <p className="costRailLabel">{label}</p>
          <p className="costRailBig">{big}</p>
          <p className="costRailNote">{note}</p>
        </aside>
      );
    }
    return (
      <aside className="costRail" aria-label="What a check costs">
        <p className="costRailLabel">What a check usually costs</p>
        <p className="costRailBig">About {withIg ? "Rp50" : "Rp43"}</p>
        <p className="costRailNote">
          An estimate, not a bill. Checks on this key have run from about Rp9 for the shop record alone to about Rp50
          with Maps and Instagram. The receipt on the page is the real charge for the check you run.
        </p>
        <p className="costRailNote">One to three Monid calls: the shop record always, Google Maps when there is a name to match, Instagram only if you add a handle.</p>
        <ul className="costRailList">
          <li>Shopee shop record</li>
          <li>Google Maps</li>
          {withIg ? <li>Instagram profile</li> : <li className="off">Instagram only if you add a handle</li>}
        </ul>
      </aside>
    );
  },
});

const Why = defineComponent({
  name: "Why",
  description: "The three reasons this exists, above the form.",
  props: z.object({ title: z.string(), children: z.array(z.any()) }),
  component: ({ props }) => {
    const renderNode = useRenderNode();
    return (
      <section className="why">
        <h2 className="whyTitle">{props.title}</h2>
        <div className="whyGrid">
          {renderNode(props.children)}
        </div>
        <div className="flowCard">
            <p className="flowTitle">The gap, in three steps</p>
            <div className="flow">
              <div className="flowStep"><span className="flowNum">1</span><span>Buyer pays outside the app</span></div>
              <span className="flowArrow" aria-hidden="true" />
              <div className="flowStep"><span className="flowNum">2</span><span>Shop has been quiet for months</span></div>
              <span className="flowArrow" aria-hidden="true" />
              <div className="flowStep bad"><span className="flowNum">3</span><span>No buyer protection left</span></div>
            </div>
          <p className="flowNote">This check reads step 2 off the shop's own record, before any transfer.</p>
        </div>
      </section>
    );
  },
});

const Reason = defineComponent({
  name: "Reason",
  description: "One reason, with a heading and a short paragraph.",
  props: z.object({ title: z.string(), body: z.string() }),
  component: ({ props }) => (
    <details className="reason">
      <summary>
        <span className="reasonClaim">{props.title}</span>
        <span className="chev" aria-hidden="true" />
      </summary>
      <p className="reasonBody accBody">{props.body}</p>
    </details>
  ),
});

const ShopInput = defineComponent({
  name: "ShopInput",
  description: "Shop link and optional Instagram handle, with the check button.",
  props: z.object({
    placeholder: z.string(),
    igLabel: z.string(),
    igPlaceholder: z.string(),
    button: z.string(),
    busyLabel: z.string(),
    hint: z.string(),
    state: reactive(z.string()),
    request: reactive(z.string()),
    ig: reactive(z.string()),
    pendingIg: reactive(z.string()),
    err: reactive(z.string()),
    s3: reactive(z.string()),
  }),
  component: ({ props }) => {
    const state = useStateField<string>("state", props.state || "idle");
    const s3 = useStateField<string>("s3", props.s3 || "no");
    const err = useStateField<string>("err", props.err || "");
    const request = useStateField<string>("request", props.request || "");
    const ig = useStateField<string>("ig", props.ig || "");
    const pendingIg = useStateField<string>("pendingIg", props.pendingIg || "");
    const [value, setValue] = React.useState("");
    const busy = state.value === "loading" || (state.value === "done" && s3.value !== "yes");
    const openReceipt = busy;

    React.useEffect(() => {
      if (!err.value) return;
      const el = document.getElementById("ssErr");
      if (el) {
        el.scrollIntoView({ block: "center", behavior: "smooth" });
        el.focus({ preventScroll: true });
      }
    }, [err.value]);

    React.useEffect(() => {
      const onAnother = () => {
        if (state.value === "loading" || (state.value === "done" && s3.value !== "yes")) return;
        setValue("");
        request.setValue("");
        state.setValue("idle");
        window.setTimeout(() => {
          const el = document.getElementById("shopInput") as HTMLInputElement | null;
          if (el) {
            el.focus();
            el.scrollIntoView({ block: "center", behavior: "smooth" });
          }
        }, 80);
      };
      window.addEventListener("ss:another", onAnother);
      return () => window.removeEventListener("ss:another", onAnother);
    }, []);

    const submit = (e?: React.FormEvent) => {
      if (e) e.preventDefault();
      if (busy) return;
      if (!String(value || "").trim()) {
        err.setValue("Paste a Shopee shop link, a username, or a shop id first. The field is empty.");
        window.setTimeout(() => {
          const el = document.getElementById("shopInput") as HTMLInputElement | null;
          if (el) { el.focus(); el.scrollIntoView({ block: "center", behavior: "smooth" }); }
        }, 60);
        return;
      }
      err.setValue("");
      pendingIg.setValue(ig.value || "");
      request.setValue(value);
    };
    const clearErr = () => { if (err.value) err.setValue(""); };
    const igErr = /instagram/i.test(String(err.value || ""));

    return (
      <section className="card form">
        <form onSubmit={submit}>
          <label className="fieldLabel" htmlFor="shopInput">Shopee shop link</label>
          <div className="row">
            <input
              id="shopInput"
              className="input"
              type="text"
              inputMode="url"
              autoComplete="off"
              autoCapitalize="off"
              spellCheck={false}
              placeholder={props.placeholder}
              value={value}
              onChange={(ev) => { setValue(ev.target.value); clearErr(); }}
              aria-invalid={!!err.value && !igErr}
              onKeyDown={(ev) => { if (ev.key === "Enter") { ev.preventDefault(); submit(); } }}
              disabled={busy}
            />
            <button className="go" type="submit" disabled={busy}>{busy ? props.busyLabel : props.button}</button>
          </div>
          {err.value && !igErr ? (
            <p className="err" id="ssErr" role="alert" tabIndex={-1}>{err.value}</p>
          ) : null}
          <div className="igRow">
            <label className="fieldLabel igLabel" htmlFor="igInput">{props.igLabel}</label>
            <input
              id="igInput"
              className="input igInput"
              type="text"
              autoComplete="off"
              autoCapitalize="off"
              spellCheck={false}
              placeholder={props.igPlaceholder}
              value={ig.value}
              onChange={(ev) => { ig.setValue(ev.target.value); clearErr(); }}
              aria-invalid={!!err.value && igErr}
              disabled={busy}
            />
          </div>
        </form>
        {err.value && igErr ? (
          <p className="err" id="ssErr" role="alert" tabIndex={-1}>{err.value}</p>
        ) : null}
        {!busy ? <p className="hint">{props.hint}</p> : null}
      </section>
    );
  },
});

const Chips = defineComponent({
  name: "Chips",
  description: "Row of ready-made examples.",
  props: z.object({ title: z.string(), children: z.array(z.any()) }),
  component: ({ props }) => {
    const renderNode = useRenderNode();
    return (
      <section className="chips">
        <p className="eyebrow tight">{props.title}</p>
        <div className="chipRow">{renderNode(props.children)}</div>
      </section>
    );
  },
});

const Chip = defineComponent({
  name: "Chip",
  description: "One example: a label, a one-line note, and the action that runs it.",
  props: z.object({
    label: z.string(),
    note: z.string().optional(),
    act: action().optional(),
    state: reactive(z.string()),
    s3: reactive(z.string()),
  }),
  component: ({ props }) => {
    const triggerAction = useTriggerAction();
    const state = useStateField<string>("state", props.state || "idle");
    const s3 = useStateField<string>("s3", props.s3 || "no");
    /* A chip during a running check would change the request and throw away the
       paid result, so the row is closed until the receipt has landed. */
    const busy = state.value === "loading" || (state.value === "done" && s3.value !== "yes");
    return (
      <button
        type="button"
        className="chip"
        disabled={busy}
        title={busy ? "Wait for this check to finish before starting another." : ""}
        onClick={() => { if (!busy) triggerAction(props.label, undefined, props.act); }}
      >
        <span className="chipLabel">{props.label}</span>
        {props.note ? <small>{props.note}</small> : null}
      </button>
    );
  },
});

const Runner = defineComponent({
  name: "Runner",
  description: "Runs the check when the request changes: the Shopee answer first, then Google Maps while the person reads.",
  props: z.object({
    request: reactive(z.string()),
    pendingIg: reactive(z.string()),
    state: reactive(z.string()),
    err: reactive(z.string()),
    result: reactive(z.string()),
    steps: reactive(z.array(z.string())),
    s1: reactive(z.string()),
    s2: reactive(z.string()),
    s3: reactive(z.string()),
    rc: reactive(z.string()),
  }),
  component: ({ props }) => {
    const request = useStateField<string>("request", props.request || "");
    const pendingIg = useStateField<string>("pendingIg", props.pendingIg || "");
    const state = useStateField<string>("state", props.state || "idle");
    const err = useStateField<string>("err", props.err || "");
    const result = useStateField<string>("result", props.result || "");
    const steps = useStateField<string[]>("steps", (props.steps as any) || []);
    const s1 = useStateField<string>("s1", props.s1 || "no");
    const s2 = useStateField<string>("s2", props.s2 || "no");
    const s3 = useStateField<string>("s3", props.s3 || "no");
    const rc = useStateField<string>("rc", props.rc || "no");
    const last = React.useRef("");

    React.useEffect(() => {
      const req = request.value;
      if (!req) {
        if (last.current !== "") {
          last.current = "";
          s1.setValue("no");
          s2.setValue("no");
          s3.setValue("no");
          rc.setValue("no");
          steps.setValue([]);
        }
        return;
      }
      if (req === last.current) return;
      last.current = req;
      let alive = true;
      (async () => {
        err.setValue("");
        result.setValue("");
        rc.setValue("no");
        steps.setValue(["Reading the shop record (about 8 seconds)…"]);
        state.setValue("loading");
        window.setTimeout(() => {
          const el = document.querySelector(".live");
          if (!el) return;
          const box = el.getBoundingClientRect();
          if (box.top > window.innerHeight - 120) el.scrollIntoView({ block: "center", behavior: "smooth" });
        }, 140);
        let core: any = null;
        try {
          const res = await fetch("/api/check", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ shop: req, ig: pendingIg.value || "" }),
          });
          core = await res.json();
        } catch (e) {
          if (!alive) return;
          err.setValue("Could not reach the checker. Check the connection and try again.");
          state.setValue("error");
          return;
        }
        if (!alive) return;
        if (!core || !core.ok) {
          const msg = (core && core.error) || "The check did not work.";
          err.setValue(msg + (/timed out|did not answer|did not finish|may still/i.test(msg) ? " That call may still have been charged. Press Check the seller to try again." : ""));
          /* A call that ran and then failed still cost money: the receipt it
             came back with is shown, without a verdict or a share card. */
          if (core && core.receipt) {
            result.setValue(JSON.stringify(core));
            rc.setValue("yes");
          }
          state.setValue("error");
          return;
        }
        const done: string[] = [];
        done.push(core.cached ? "Shop record read from the record of an earlier check" : "Shop record read");
        if (core.evidence && core.evidence.ig && core.evidence.ig.state === "match") done.push("Instagram profile read");
        /* A record served from an earlier check already carries the Maps card it
           ended with, so nothing is called again and nothing is charged. */
        const willCallMaps = !core.cached && !!core.mapsToken;
        if (willCallMaps) done.push("Checking Google Maps (about 5 seconds)…");
        /* Maps that did not answer, or whose reply never parsed, may still have
           been charged. One helper keeps the receipt saying so in every branch. */
        const setMapsSource = (merged: any, state: string) => {
          if (!merged || !merged.receipt) return;
          const list = Array.isArray(merged.receipt.sources) ? merged.receipt.sources.slice() : [];
          const at = list.findIndex((x: any) => x && x.source === "Google Maps");
          const next = { source: "Google Maps", provider: "dataforseo", endpoint: "/serp/google-maps", runId: null, amount: null, amountText: "unknown", state };
          if (at >= 0) list[at] = Object.assign({}, list[at], { state, amount: null, amountText: "unknown" });
          else list.push(next);
          merged.receipt.sources = list;
          /* Partial is a fact about the sources, never a flag left switched on. */
          merged.receipt.partial = list.some((x: any) => x && (x.state === "unknown" || x.state === "pending"));
        };
        const markMapsUnknown = (merged: any) => {
          if (!merged || !merged.receipt) return;
          setMapsSource(merged, "unknown");
          merged.receipt.partial = true;
          const note = "Google Maps did not answer, and Monid may still have charged for that call, so this total is partial.";
          const notes = Array.isArray(merged.receipt.notes) ? merged.receipt.notes : [];
          if (notes.indexOf(note) === -1) merged.receipt.notes = notes.concat([note]);
        };
        /* The phase-1 note belongs to the moment before Maps answered. Once the
           answer is in, it is replaced rather than stacked under a final total. */
        const dropPhaseOneNote = (merged: any) => {
          if (merged && merged.receipt && Array.isArray(merged.receipt.notes)) {
            merged.receipt.notes = merged.receipt.notes.filter((n: any) => !/about to be read/i.test(String(n)));
          }
        };
        /* The page knows it just sent the Maps request, so the receipt says so
           before any reply arrives: never "not run" while a call is in flight. */
        const firstView = JSON.parse(JSON.stringify(core));
        if (willCallMaps) {
          setMapsSource(firstView, "pending");
          firstView.evidence = firstView.evidence || {};
          if (!firstView.evidence.maps || !firstView.evidence.maps.state) {
            firstView.evidence.maps = { state: "pending", note: "Google Maps is still being read for this check." };
          }
        }
        /* The Maps request goes out the moment the shop record lands, before the
           page re-renders, so the render and the call overlap instead of queueing. */
        const mapsCall = willCallMaps
          ? fetch("/api/maps", {
              method: "POST",
              headers: { "content-type": "application/json" },
              body: JSON.stringify({ checkId: core.checkId, stamp: core.shareStamp, exp: core.mapsTokenExp, token: core.mapsToken }),
            }).then((r) => r.json()).catch(() => null)
          : Promise.resolve(null);
        steps.setValue(done);
        result.setValue(JSON.stringify(firstView));
        state.setValue("done");
        s1.setValue("yes");
        window.setTimeout(() => { if (alive) s2.setValue("yes"); }, 240);
        if (window.innerWidth < 600) {
          window.setTimeout(() => {
            const el = document.getElementById("verdict");
            if (el) el.scrollIntoView({ block: "start", behavior: "smooth" });
          }, 200);
        }
        if (!willCallMaps) {
          window.setTimeout(() => { if (alive) { s3.setValue("yes"); rc.setValue("yes"); } }, 220);
          return;
        }

        try {
          const md = await mapsCall;
          if (!alive) return;
          const merged = JSON.parse(JSON.stringify(core));
          if (md && md.ok && md.maps) {
            merged.evidence.maps = md.maps;
            if (md.maps.state === "error" || md.partial) {
              merged.receipt.partial = true;
              merged.receipt.notes = (merged.receipt.notes || []).concat(["Google Maps did not answer, and Monid may still have charged for that call, so this total is partial."]);
            }
            /* The source line has to move with the row: a charged Maps call
               cannot still read "not run, nothing charged". */
            if (md.source) {
              const list = Array.isArray(merged.receipt.sources) ? merged.receipt.sources.slice() : [];
              const at = list.findIndex((x: any) => x && x.source === md.source.source);
              if (at >= 0) list[at] = md.source; else list.push(md.source);
              merged.receipt.sources = list;
              merged.receipt.partial = list.some((x: any) => x && (x.state === "unknown" || x.state === "pending"));
            } else {
              /* No source row came back, so what Maps cost cannot be confirmed:
                 unknown, not "starting now" and not "not run". */
              setMapsSource(merged, "unknown");
            }
            dropPhaseOneNote(merged);
            if (md.row && !md.cached) {
              merged.receipt.rows.push(md.row);
              merged.receipt.calls += 1;
              merged.receipt.total = Number((merged.receipt.total + (md.cost || 0)).toFixed(6));
              merged.receipt.totalText = "$" + merged.receipt.total.toFixed(6);
              const rp = merged.receipt.total * (merged.receipt.rate || 16700);
              merged.receipt.rupiah = rp < 1 ? "under Rp1" : "Rp" + Math.round(rp).toLocaleString("en-US");
            }
          } else if (md && md.ok === false) {
            merged.evidence.maps = { state: "unread", note: String(md.error || "Google Maps was not called for this check.") };
            /* The Maps call may have started before it was refused, so its
               source line says unknown and the total says partial. */
            if (md.partial) markMapsUnknown(merged);
            else setMapsSource(merged, "not-run");
            dropPhaseOneNote(merged);
          } else {
            /* No Maps answer at all: the reply was cut off, so the call may
               have been charged even though nothing came back. */
            merged.evidence.maps = { state: "error", note: "Google Maps did not answer for this check. Monid may still charge for that call, so this receipt may understate the cost." };
            markMapsUnknown(merged);
          }
          result.setValue(JSON.stringify(merged));
          steps.setValue(done.map((x) => x.replace("Checking Google Maps (about 5 seconds)…", md && md.cached ? "Google Maps read from the cache" : "Google Maps read")));
          window.setTimeout(() => { if (alive) { s3.setValue("yes"); rc.setValue("yes"); } }, 220);
        } catch (e) {
          if (!alive) return;
          const merged = JSON.parse(JSON.stringify(core));
          merged.evidence.maps = { state: "error", note: "Google Maps did not answer for this check. Monid may still charge for that call, so this receipt may understate the cost." };
          markMapsUnknown(merged);
          dropPhaseOneNote(merged);
          result.setValue(JSON.stringify(merged));
          s3.setValue("yes");
          rc.setValue("yes");
        }
      })();
      return () => { alive = false; };
    }, [request.value]);

    const list: string[] = Array.isArray(steps.value) ? steps.value : [];
    const isRunning = (t: string) => /…\s*$/.test(String(t));
    const live = list.length > 0 && list.some(isRunning) && state.value !== "error";
    return (
      <div>
        {live ? (
          <>
            <ul className="live" role="status" aria-live="polite">
              {list.map((t, i) => (
                <li key={i} className={isRunning(t) ? "run" : "ok"}>
                  <Jejak name={/Instagram/.test(t) ? "insta" : /Maps/.test(t) ? "pin" : "shop"} size={16} />
                  <span>{t}</span>
                </li>
              ))}
            </ul>
            <p className="liveHint">
              The verdict appears as soon as the shop record is read. Maps and the receipt fill in after it.
            </p>
          </>
        ) : null}
      </div>
    );
  },
});

/* ------------------------------------------------------------------ */
/* verdict + timeline                                                  */
/* ------------------------------------------------------------------ */

const CHANGE_SIGNAL: Record<string, string> = {
  reply_low: "A reply rate back above 50% is what would move this. Nothing else in the record clears it.",
  reply_missing: "The reply rate coming back into the record is what would move this. A reply rate near zero would keep the risk, a healthy one would clear it.",
  cancel_high: "A cancellation rate that falls back under 5% is what would move this. Nothing else in the record clears it.",
  cancel_missing: "The cancellation rate coming back into the record is what would move this. Until it does, a shop that looks active cannot be told apart from one that keeps cancelling.",
  stale: "A last-active date that moves is what would move this. A shop silent this long reads the same whether or not the person behind it is still there.",
};

function changeText(d: any): string {
  const r = d && d.risk ? d.risk : null;
  const clauses: string[] = r && Array.isArray(r.clauses) ? r.clauses.map(String) : [];
  const out: string[] = [];
  if (clauses.some((c) => c.indexOf("cancels") >= 0)) out.push(CHANGE_SIGNAL.cancel_high);
  if (clauses.some((c) => c.indexOf("no cancellation rate") >= 0)) out.push(CHANGE_SIGNAL.cancel_missing);
  if (clauses.some((c) => c.indexOf("no reply rate") >= 0)) out.push(CHANGE_SIGNAL.reply_missing);
  if (clauses.some((c) => c.indexOf("answers only") >= 0 || c.indexOf("barely answers") >= 0)) out.push(CHANGE_SIGNAL.reply_low);
  if (!out.length && d && d.tone === "dormant") out.push(CHANGE_SIGNAL.stale);
  if (out.length) return out.join(" ");
  return CHANGE[d.tone] || CHANGE.thin;
}

const CHANGE: Record<string, string> = {
  alive: "A year of silence, a reply rate under 50%, or cancellations climbing would move this off looks alive. A new review would not.",
  dormant: "Only fresh activity moves this: a recent last-active date, a reply rate that comes back, or cancellations that stop. Another review would not.",
  thin: "The record is missing the fields that decide it. If the reply rate or the last-active date comes back, this can move off not enough data.",
  young: "Time. A shop this new has not had the chance to go quiet yet, so the same four fields a year from now are what would decide it.",
};

function riskChips(d: any): string[] {
  const r = d && d.risk ? d.risk : null;
  if (r && Array.isArray(r.clauses) && r.clauses.length) return r.clauses.map((x: any) => String(x));
  const st = d && d.stats ? d.stats : {};
  const out: string[] = [];
  if (st.cancel !== null && st.cancel !== undefined && Number(st.cancel) >= 5) out.push("it cancels " + st.cancel + "% of orders");
  if (st.response === null || st.response === undefined) out.push("the record carries no reply rate");
  return out;
}

function openLang() {
  const panel = document.getElementById("langPanel");
  if (!panel) return;
  const det = panel.querySelector("details") as HTMLDetailsElement | null;
  if (det) det.open = true;
  panel.scrollIntoView({ block: "start", behavior: "smooth" });
  window.setTimeout(() => {
    const sum = panel.querySelector("summary") as HTMLElement | null;
    if (sum) sum.focus({ preventScroll: true });
  }, 320);
}

function CopyFallback({ text, onDone }: { text: string; onDone: () => void }) {
  const ref = React.useRef<HTMLTextAreaElement | null>(null);
  React.useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.focus();
    el.select();
  }, [text]);
  return (
    <div className="copyFallback" role="alert">
      <p className="copyHint">Your browser would not copy for me. The text is selected: press Ctrl+C, or long-press and Copy.</p>
      <textarea ref={ref} className="copyBox" readOnly value={text} rows={3} onFocus={(e) => e.currentTarget.select()} />
      <button type="button" className="act" onClick={onDone}>Done</button>
    </div>
  );
}

const History = defineComponent({
  name: "History",
  description: "The last few checks of this shop, each stored on its own, with the tone each one landed on.",
  props: z.object({ data: z.string() }),
  component: ({ props }) => {
    const d = readPayload(props.data);
    const [rows, setRows] = React.useState<any[] | null>(null);
    const id = d && d.shop && d.shop.id ? String(d.shop.id) : "";
    React.useEffect(() => {
      if (!id || id === "no data") return;
      let alive = true;
      fetch("/api/history/" + id)
        .then((r) => r.json())
        .then((j) => { if (alive && j && j.ok && Array.isArray(j.records)) setRows(j.records); })
        .catch(() => {});
      return () => { alive = false; };
    }, [id]);
    if (!rows || rows.length < 1) return null;
    return (
      <section className="card historyCard">
        <h2 className="eyebrow tight ic"><Jejak name="pulse" size={16} /> Check history</h2>
        <ol className="histList">
          {rows.slice().reverse().map((r, i) => (
            <li className="histRow" key={i}>
              <span className={"histDot tone-" + String(r.tone || "thin")} aria-hidden="true" />
              <span className="histWhen">{String(r.checkedAt || "")}</span>
              <span className="histTone">{String(r.tone || "")}</span>
              <span className="histSentence">{String(r.sentence || "")}</span>
            </li>
          ))}
        </ol>
        <p className="accBody">
          {rows.length === 1
            ? "This is the first stored check for this shop. Each new check is kept on its own, so the next one shows up here and a link you shared keeps the evidence it was made with."
            : "Each check is stored on its own, so a link you shared keeps the evidence it was made with, and you can see whether the shop is getting better or worse."}
        </p>
      </section>
    );
  },
});

const Recheck = defineComponent({
  name: "Recheck",
  description: "On a shared check, one clear way to run a fresh check on another shop.",
  props: z.object({}),
  component: () => (
    <section className="card recheck">
      <h2 className="eyebrow tight">Want to check another shop?</h2>
      <p className="accBody">This page is someone else's check. A fresh check reads the shop's own record again and costs about Rp43, with the receipt on the screen.</p>
      <a className="act actGo" href="/">Check another shop</a>
    </section>
  ),
});

const ShareLabel = defineComponent({
  name: "ShareLabel",
  description: "One line saying whether this page is the shop's latest check or one pinned check.",
  props: z.object({ text: z.string() }),
  component: ({ props }) => (props.text ? <p className="shareLabel">{props.text}</p> : null),
});

const Caveat = defineComponent({
  name: "Caveat",
  description: "One honest line on what a shared check cannot see.",
  props: z.object({}),
  component: () => (
    <p className="caveatLine">
      A shared check reads the public shop record. It cannot see how many real orders went through, or who owns the
      bank account or e-wallet the seller asks you to pay into.
    </p>
  ),
});

const Missing = defineComponent({
  name: "Missing",
  description: "Shown when a share link has no stored check behind it.",
  props: z.object({ title: z.string(), head: z.string(), body: z.string() }),
  component: ({ props }) => (
    <section className="card notice" role="status">
      <h2 className="eyebrow tight">{props.title}</h2>
      <p className="noticeHead">{props.head}</p>
      <p className="accBody">{props.body}</p>
    </section>
  ),
});

const Verdict = defineComponent({
  name: "Verdict",
  description: "The one sentence about the seller, built from the returned fields.",
  props: z.object({ data: z.string(), s3: reactive(z.string()) }),
  component: ({ props }) => {
    const d = readPayload(props.data);
    const s3 = useStateField<string>("s3", props.s3 || "no");
    const finished = s3.value === "yes";
    const [copied, setCopied] = React.useState(false);
    const [fallback, setFallback] = React.useState("");
    if (!d) return null;
    const copy = async () => {
      try {
        await navigator.clipboard.writeText(d.sentence);
        setCopied(true);
        window.setTimeout(() => setCopied(false), 2000);
      } catch (e) {
        setFallback(d.sentence);
      }
    };
    return (
      <section className={`verdict tone-${d.tone}`} id="verdict" role="status" aria-live="polite" aria-atomic="true">
        <p className="eyebrow">
          <span className="ic"><Jejak name="pulse" size={16} /><span className="shopName">{d.shop.name}</span></span>
          <span className="sep">·</span>
          <span>shop id {String(d.shop.id)}</span>
          <span className="sep">·</span>
          <span>checked {stamp(d)}</span>
        </p>
        <h2 className="sentence">{d.sentence}</h2>
        <div className="riskRow">
          <span className="riskLabel">{riskChips(d).length ? "Risk signal" : "What the record shows"}</span>
          {riskChips(d).length
            ? riskChips(d).map((r, i) => <span className="riskChip" key={i}>{r}</span>)
            : <span className="riskChip quiet">nothing in the record</span>}
        </div>
        <p className="riskNote">
          {riskChips(d).length
            ? "This is part of the verdict, not a footnote: the record shows a risk, so the sentence carries it and the card is not the green one."
            : "The colour follows activity. Nothing in the record raises a risk flag for this shop."}
        </p>
        <div className="actions">
          {d.shop.url ? <a className="act actGo" href={d.shop.url} target="_blank" rel="noopener noreferrer">Open the shop</a> : null}
          <button type="button" className="act" onClick={() => window.dispatchEvent(new CustomEvent("ss:another"))}>Check another</button>
          <button type="button" className="act" onClick={copy} aria-live="polite" disabled={!finished} title={finished ? "" : "The receipt and the share card are not final until Maps answers."}>{copied ? "Copied" : finished ? "Copy the sentence" : "Copy when the check finishes"}</button>
          <button type="button" className="act" onClick={openLang}>How this is built</button>
        </div>
        {fallback ? <CopyFallback text={fallback} onDone={() => setFallback("")} /> : null}
        <details className="changeFold">
          <summary>What would change this verdict <span className="chev" aria-hidden="true" /></summary>
          <p className="accBody">{changeText(d)}</p>
        </details>
      </section>
    );
  },
});

const Timeline = defineComponent({
  name: "Timeline",
  description: "One line from the day the shop was made to now, with the last active mark on it.",
  props: z.object({ data: z.string() }),
  component: ({ props }) => {
    const d = readPayload(props.data);
    if (!d) return null;
    const now = Date.parse(d.timeline.now);
    const created = d.timeline.created ? Date.parse(d.timeline.created) : NaN;
    const lastAt = d.timeline.lastActive ? Date.parse(d.timeline.lastActive) : NaN;
    const hasBoth = isFinite(created) && isFinite(lastAt) && now > created;
    const pos = hasBoth ? Math.min(1, Math.max(0, (lastAt - created) / (now - created))) : 0;
    const recent = isFinite(lastAt) ? now - lastAt < 3600000 : false;
    const silentDays = isFinite(lastAt) ? (now - lastAt) / 86400000 : null;
    return (
      <section className="card timelineCard">
        <h2 className="eyebrow tight">Shop life</h2>
        {hasBoth ? (
          <>
            <div className="track">
              <span className="rail" />
              <span className={`node start ${d.tone}`} style={{ left: "0%" }} />
              <span className={`node last ${d.tone}`} style={{ left: `${(pos * 100).toFixed(2)}%` }} />
              <span className={`node now${recent ? " live" : ""}`} style={{ left: "100%" }} />
            </div>
            <div className="trackLabels">
              <span><b>Joined</b> {monthYear(d.timeline.created)}</span>
              <span className="mid"><b>Last active</b> {ago(d.timeline.lastActive, now)}</span>
              <span className="end"><b>Now</b></span>
            </div>
            <p className="trackNote">
              {silentDays === null
                ? ""
                : silentDays > 90
                ? `Silent for ${Math.round(silentDays / 30.44)} months, out of ${shopAgeYears(now, created)} on Shopee.`
                : silentDays >= 1
                ? `Moved ${Math.round(silentDays)} day${Math.round(silentDays) === 1 ? "" : "s"} ago, out of ${shopAgeYears(now, created)} on Shopee.`
                : `Moved today, out of ${shopAgeYears(now, created)} on Shopee.`}
            </p>
          </>
        ) : (
          <p className="empty">Not enough dates to draw a timeline. no data.</p>
        )}
      </section>
    );
  },
});

/* ------------------------------------------------------------------ */
/* evidence                                                            */
/* ------------------------------------------------------------------ */

function ShopeeBlock({ data }: { data: string }) {
  const d = readPayload(data);
  if (!d) return null;
  const rows = Array.isArray(d.evidence.shopee) ? d.evidence.shopee : [];
  const field = (k: string) => {
    const hit = rows.find((r) => r[0] === k);
    return hit ? hit[1] : "no data";
  };
  const tiles = [
    { label: "Last active", value: (d.stats.lastActiveText || "no data").replace(/^last active\s*/i, "") },
    { label: "Followers", value: n(d.stats.followers) },
    { label: "Reply rate", value: field("Chat reply rate") },
    { label: "Orders cancelled", value: field("Orders cancelled") },
  ];
  return (
    <section className="card sourceCard">
      <div className="sourceHead">
        <h2 className="eyebrow tight ic"><Jejak name="shop" size={16} /> Shopee shop record</h2>
        <span className="badge">core source</span>
      </div>
      <div className="stats">
        {tiles.map((t, i) => (
          <div className="stat" key={i}>
            <span className="statLabel">{t.label}</span>
            <span className={`statValue${t.value === "no data" ? " nodata" : String(t.value).length > 9 ? " small" : ""}`}>{t.value}</span>
          </div>
        ))}
      </div>
      <details className="fold">
        <summary>All {rows.length} fields the record returned <span className="chev" aria-hidden="true" /></summary>
        <dl className="kv accBody">
          {rows.map(([k, v], i) => (
            <div className="kvRow" key={i}>
              <dt>{k}</dt>
              <dd className={v === "no data" ? "nodata" : ""}>{v}</dd>
            </div>
          ))}
        </dl>
      </details>
    </section>
  );
}

function MapsBlock({ data }: { data: string }) {
  const d = readPayload(data);
  if (!d) return null;
  const m = d.evidence.maps || {};
  /* A check that carries a Maps token and no card yet is still being read. It
     must not read "no match": that is a result, and there is no result yet. */
  const inFlight = !m.state && !!d.mapsToken;
  if (!m.state && !d.mapsToken) {
    /* A record that carries no Maps card at all. A missing field is not a
       result, so this may not read "no match". */
    return (
      <section className="card sourceCard quiet">
        <div className="sourceHead">
          <h2 className="eyebrow tight ic"><Jejak name="pin" size={16} /> Google Maps</h2>
          <span className="badge none">no result</span>
        </div>
        <p className="empty">This record carries no Google Maps result, so there is nothing to compare.</p>
      </section>
    );
  }
  if (m.state === "pending" || inFlight) {
    return (
      <section className="card sourceCard quiet">
        <div className="sourceHead">
          <h2 className="eyebrow tight ic"><Jejak name="pin" size={16} /> Google Maps</h2>
          <span className="badge none">reading</span>
        </div>
        <p className="empty"><span className="dot" /> Looking up a place with this shop's name. The sentence above is already decided; this card is extra evidence.</p>
        <div className="skel" aria-hidden="true"><i /><i /><i /></div>
      </section>
    );
  }
  if (m.state !== "match") {
    /* A card may not claim a Maps charge the receipt does not carry. */
    const sources = d.receipt && Array.isArray(d.receipt.sources) ? d.receipt.sources : [];
    const mapsOnReceipt = sources.some((x: any) => x && x.source === "Google Maps" && x.state !== "not-run");
    /* The receipt is the authority on whether a call was made. If it says Maps
       was not run, the card says the same and does not warn about a charge. */
    const mapsNotRun = sources.some((x: any) => x && x.source === "Google Maps" && x.state === "not-run");
    /* Only one situation means nothing was spent: a live check that was never
       given a Maps token. A stored record is a different case, because the token
       is minted after the record is written and never stored with it, so a
       missing row there can only mean the answer never landed. */
    const shared = !!(d as any).__share;
    const mayUnderstate = "This record was stored before Google Maps answered. The receipt cannot show that call, so the total may understate what was charged.";
    const note = m.state === "error" || m.state === "unread"
      ? (mapsNotRun
          ? "The receipt for this check says Google Maps was not run, so nothing was charged for it."
          : mapsOnReceipt
          ? (m.note || "no data")
          : shared
            ? (d.checkId
                ? mayUnderstate
                : "This record does not say whether Google Maps was asked, so the receipt cannot show that call.")
            : (d.mapsToken
                ? mayUnderstate
                : "This check did not ask Google Maps, so nothing was charged for it."))
      : (m.note || "no data");
    return (
      <section className="card sourceCard quiet">
        <div className="sourceHead">
          <h2 className="eyebrow tight ic"><Jejak name="pin" size={16} /> Google Maps</h2>
          <span className="badge none">{mapsNotRun ? "not run" : m.state === "error" ? "no answer" : m.state === "unread" ? "not read" : m.state === "none" ? "no match" : "no result"}</span>
          {m.fromCache ? <span className="badge none">from cache · no charge</span> : null}
        </div>
        <p className="empty">{note}</p>
      </section>
    );
  }
  return (
    <section className="card sourceCard">
      <div className="sourceHead">
        <h2 className="eyebrow tight ic"><Jejak name="pin" size={16} /> Google Maps</h2>
        <span className="badge">same name</span>
        {m.fromCache ? <span className="badge none">from cache · no charge</span> : null}
      </div>
      <p className="placeTitle">{m.title}</p>
      <dl className="kv">
        <div className="kvRow"><dt>Category</dt><dd>{m.category || "no data"}</dd></div>
        <div className="kvRow"><dt>Address</dt><dd>{m.address || "no data"}</dd></div>
        <div className="kvRow"><dt>Rating</dt><dd>{m.rating === null || m.rating === undefined ? "no data" : `${m.rating} from ${n(m.votes)} ratings`}</dd></div>
        <div className="kvRow"><dt>Claimed by owner</dt><dd>{m.claimed === null || m.claimed === undefined ? "no data" : m.claimed ? "yes" : "no"}</dd></div>
        <div className="kvRow"><dt>Photos</dt><dd>{n(m.photos)}</dd></div>
        <div className="kvRow"><dt>Hours right now</dt><dd>{m.hours || "no data"}</dd></div>
      </dl>
      <p className="caveat">{m.note}</p>
    </section>
  );
}

function IgBlock({ data }: { data: string }) {
  const d = readPayload(data);
  if (!d) return null;
  const g = d.evidence.ig || {};
  if (g.state === "absent") return null;
  if (g.state !== "match") {
    return (
      <section className="card sourceCard quiet">
        <div className="sourceHead">
          <h2 className="eyebrow tight ic"><Jejak name="insta" size={16} /> Instagram</h2>
          <span className="badge none">{g.state === "error" ? "no answer" : "no profile"}</span>
        </div>
        <p className="empty">{g.note || "no data"}</p>
      </section>
    );
  }
  return (
    <section className="card sourceCard">
      <div className="sourceHead">
        <h2 className="eyebrow tight ic"><Jejak name="insta" size={16} /> Instagram</h2>
        <span className="badge">handle you gave</span>
      </div>
      <p className="placeTitle">@{g.username}</p>
      <dl className="kv">
        <div className="kvRow"><dt>Name</dt><dd>{g.fullName || "no data"}</dd></div>
        <div className="kvRow"><dt>Followers</dt><dd>{n(g.followers)}</dd></div>
        <div className="kvRow"><dt>Posts</dt><dd>{n(g.posts)}</dd></div>
        <div className="kvRow"><dt>Private</dt><dd>{g.isPrivate === null || g.isPrivate === undefined ? "no data" : g.isPrivate ? "yes" : "no"}</dd></div>
        <div className="kvRow"><dt>Bio</dt><dd>{g.bio || "no data"}</dd></div>
      </dl>
      <p className="caveat">{g.note}</p>
    </section>
  );
}

const ShopeeCard = defineComponent({
  name: "ShopeeCard",
  description: "The Shopee record, field by field, with missing fields shown as no data.",
  props: z.object({ data: z.string() }),
  component: ({ props }) => <ShopeeBlock data={props.data} />,
});

const MapsCard = defineComponent({
  name: "MapsCard",
  description: "A Google Maps place with the same name, or an honest no-match line.",
  props: z.object({ data: z.string() }),
  component: ({ props }) => <MapsBlock data={props.data} />,
});

const IgCard = defineComponent({
  name: "IgCard",
  description: "The public Instagram profile for the handle the person gave.",
  props: z.object({ data: z.string() }),
  component: ({ props }) => <IgBlock data={props.data} />,
});

const Evidence = defineComponent({
  name: "Evidence",
  description: "The evidence stack: Shopee, then Google Maps, then Instagram when a handle was given.",
  props: z.object({ data: z.string() }),
  component: ({ props }) => (
    <div className="evidence">
      <ShopeeBlock data={props.data} />
      <MapsBlock data={props.data} />
      <IgBlock data={props.data} />
    </div>
  ),
});

/* ------------------------------------------------------------------ */
/* receipt, share, limits                                              */
/* ------------------------------------------------------------------ */

const Receipt = defineComponent({
  name: "Receipt",
  description: "What this check cost on Monid, line by line, with the total in dollars and rupiah.",
  props: z.object({ data: z.string() }),
  component: ({ props }) => {
    const d = readReceiptPayload(props.data);
    if (!d) return null;
    const sharedView = (window as any).__ssMode === "share";
    const partialNames = (Array.isArray(d.receipt.sources) ? d.receipt.sources : [])
      .filter((s: any) => s && (s.state === "unknown" || s.state === "pending"))
      .map((s: any) => s.source);
    const srcList: any[] = Array.isArray(d.receipt.sources) ? d.receipt.sources : [];
    const srcState = (s: any) =>
      s.state === "charged" ? s.amountText + " charged"
      : s.state === "pending" ? "starting now, may be charged"
      : s.state === "unknown" ? "amount unknown, may have been charged"
      : "not run, nothing charged";
    return (
      <section className="card receipt">
        <div className="receiptHead">
          <h2 className="eyebrow tight ic"><Jejak name="receipt" size={16} /> Monid receipt</h2>
          <span className="calls">{d.receipt.cached ? "cached" : d.receipt.calls + (d.receipt.calls === 1 ? " call" : " calls")}</span>
        </div>
        {d.receipt.cached ? null : (
          <div className="estimateRow">
            <span>Estimate before you press check</span>
            <span className="mono">about Rp43 · 2 calls, about Rp50 with an Instagram handle</span>
          </div>
        )}
        {d.receipt.cached ? (
          <p className="cacheLine">
            No Monid call this time. This result is the record kept from the check taken at {d.receipt.cachedLabel || stamp(d)}.
            {d.example ? " It is one of the three stored examples, kept so a judge who clicks it spends nothing." : ""}
            {" "}A fresh check costs about Rp43.
          </p>
        ) : srcList.length ? (
          <ul className="receiptRows">
            {srcList.map((s, i) => (
              <li key={i}>
                <span className="mono">
                  {s.source} · {s.provider}{s.endpoint ? " " + s.endpoint : ""} · {srcState(s)}
                  {s.runId ? " · run " + String(s.runId) : ""}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <ul className="receiptRows">
            {(d.receipt.rows || []).map((r, i) => <li key={i}><span className="mono">{r}</span></li>)}
          </ul>
        )}
        {d.receipt.cached ? (
          <div className="receiptTotal">
            <span>This check cost</span>
            <span className="mono strong">$0.000000 ≈ Rp0 · 0 calls</span>
          </div>
        ) : (
          <div className="receiptTotal">
            <span>
              {d.receipt.partial
                ? "Total so far (partial" + (partialNames.length ? ": " + partialNames.join(", ") + " may add more" : ", and this receipt carries no row for the call it cannot show") + ")"
                : sharedView ? "Cost of this check when it was run" : "Actual total for this check"}
            </span>
            <span className="mono strong">{d.receipt.totalText} ≈ {d.receipt.rupiah}</span>
          </div>
        )}
        <p className="receiptNote">
          {d.receipt.cached
            ? "Nothing was charged for this one: it is a stored record, read again. Rupiah at an approximate Rp" + d.receipt.rate.toLocaleString("en-US") + " per dollar."
            : "The estimate is what a check usually costs; the total above is what Monid charged for this one, taken from its own run receipts. Rupiah at an approximate Rp" + d.receipt.rate.toLocaleString("en-US") + " per dollar."}
          {sharedView ? " Opening this page cost nothing: it is the stored record from that check, not a new one." : ""}
          {d.receipt.notes && d.receipt.notes.length ? " " + d.receipt.notes.join(" ") : ""}
        </p>
      </section>
    );
  },
});

const ShareCard = defineComponent({
  name: "ShareCard",
  description: "A small card to forward before someone pays: sentence, three numbers, date, one line of limits.",
  props: z.object({ data: z.string() }),
  component: ({ props }) => {
    const d = readPayload(props.data);
    const [copied, setCopied] = React.useState(false);
    const [copiedText, setCopiedText] = React.useState(false);
    const [fallbackText, setFallbackText] = React.useState("");
    if (!d) return null;
    /* The server says whether this record can be shared: a record it just
       wrote and failed to store says no, a stored record says yes even when it
       was written before check ids existed. */
    /* A page showing a record it just read back from KV is showing a stored
       record, so its link is real even when the record predates check ids. */
    const sharedView = (window as any).__ssMode === "share";
    const ready = sharedView ? true : typeof d.shareReady === "boolean" ? d.shareReady : d.stored !== false && !!d.shareStamp && !!d.checkId;
    const shareUrl = ready ? "https://stillselling.pages.dev/s/" + encodeURIComponent(String(d.shop.id)) + "?c=" + encodeURIComponent(String(d.shareStamp)) : "";
    const shareText = d.sentence + " " + shareUrl;
    const text =
      d.shop.name + " · checked " + stamp(d) + ": " + d.sentence +
      " Looks alive is not proof. " + shareUrl;
    const copy = async () => {
      try {
        await navigator.clipboard.writeText(text);
        setCopied(true);
        window.setTimeout(() => setCopied(false), 2200);
      } catch (e) {
        setFallbackText(text);
      }
    };
    const copyMessage = async () => {
      try {
        await navigator.clipboard.writeText(shareText);
        setCopiedText(true);
        window.setTimeout(() => setCopiedText(false), 2200);
      } catch (e) {
        setFallbackText(shareText);
      }
    };
    return (
      <section className="card share">
        <h2 className="eyebrow tight">Send this to whoever is about to pay</h2>
        {ready ? null : (
          <p className="noticeHead">The link is not ready: this check&rsquo;s record was not stored, so there is nothing to send yet. The receipt above is still what the check cost.</p>
        )}
        <div className="shareCard">
          <p className="shareName">{d.shop.name}</p>
          <p className="shareSentence">{d.sentence}</p>
          <div className="shareStats">
            <span><b>{n(d.stats.followers)}</b> {d.stats.followers === 1 ? "follower" : "followers"}</span>
            <span><b>{n(d.stats.ratings)}</b> {d.stats.ratings === 1 ? "rating" : "ratings"}</span>
            <span><b>{ago(d.timeline.lastActive, Date.parse(d.checkedAt))}</b> since last active</span>
          </div>
          <p className="shareFoot">Checked {stamp(d)} · looks alive is not proof · stillselling.pages.dev</p>
        </div>
        <div className="actions">
          <button type="button" className="copy" onClick={copy} disabled={!ready}><Jejak name="copy" size={16} /> {copied ? "Copied" : ready ? "Copy this card" : "Copy unavailable until the link is ready"}</button>
          <button type="button" className="act" onClick={copyMessage} disabled={!ready}>{copiedText ? "Copied" : "Copy the sentence and link"}</button>
          {ready ? <a className="act" href={shareUrl} target="_blank" rel="noopener noreferrer">Open the link to this check</a> : null}
        </div>
        {fallbackText ? <CopyFallback text={fallbackText} onDone={() => setFallbackText("")} /> : null}
      </section>
    );
  },
});

const Limits = defineComponent({
  name: "Limits",
  description: "The limits panel. Always visible, never a footnote.",
  props: z.object({ title: z.string(), lead: z.string(), items: z.array(z.string()) }),
  component: ({ props }) => (
    <section className="limits">
      <h2 className="eyebrow tight ic"><Jejak name="shield" size={16} /> {props.title}</h2>
      <p className="limitsLead">{props.lead}</p>
      <details className="fold">
        <summary>What this check cannot tell you, and how the sentence is decided <span className="chev" aria-hidden="true" /></summary>
        <ul className="accBody">{props.items.map((t, i) => <li key={i}>{t}</li>)}</ul>
        <div className="method">
          <h3 className="eyebrow tight">How the sentence is decided</h3>
          <p>The verdict is built from four fields of the Shopee record: <b>when the shop was created</b>, <b>when it last moved</b>, <b>its chat reply rate</b> and <b>its order cancellation rate</b>. The same fields always produce the same sentence. No model writes it.</p>
          <p>Google Maps and Instagram are evidence only. They can support what the record says, and they never change the verdict. A field that comes back empty is shown as no data, not guessed.</p>
          <p>Prices come from the Monid run that produced the result, not from a catalog. When a result is served from cache, the receipt says so and no Monid call is charged.</p>
        </div>
      </details>
    </section>
  ),
});

const ProofBar = defineComponent({
  name: "ProofBar",
  description: "What this key has actually spent on Monid, read from Monid's own usage endpoint.",
  props: z.object({}),
  component: () => {
    const [d, setD] = React.useState<any>(null);
    React.useEffect(() => {
      let alive = true;
      const read = () => {
        fetch("/api/stats?fresh=1&t=" + Date.now())
          .then((r) => r.json())
          .then((j) => { if (alive && j && j.ok) setD(j); })
          .catch(() => {});
      };
      read();
      const onChecked = () => {
        read();
        window.setTimeout(read, 3000);
        window.setTimeout(read, 20000);
      };
      window.addEventListener("ss:checked", onChecked);
      return () => { alive = false; window.removeEventListener("ss:checked", onChecked); };
    }, []);
    if (!d || d.runs === null || d.runs === undefined) return null;
    const usd = Number(d.cost || 0);
    const rp = Math.round(usd * 16700);
    return (
      <section className="proof" aria-label="Monid usage">
        <p className="proofLine">
          <b>{Number(d.runs).toLocaleString("en-US")}</b> Monid runs and <b>${usd.toFixed(4)}</b> spent
          {rp >= 1 ? <> (about Rp{rp.toLocaleString("en-US")})</> : null} on this key, read from Monid's own usage
          endpoint. Every Monid call behind a check is on its receipt.
        </p>
      </section>
    );
  },
});

const BuildMark = defineComponent({
  name: "BuildMark",
  description: "Which build this is, and whether it is a preview, shown next to the share card and never behind the usage read.",
  props: z.object({}),
  component: () => (
    <section className="proof buildMark" aria-label="Build">
      {BUILD.source && BUILD.source !== "pending" ? (
        <p className="build">build {BUILD.app} · source commit {BUILD.source}</p>
      ) : null}
      {window.location.hostname !== "stillselling.pages.dev" ? (
        <p className="build">Preview build: share links and the canonical address point at stillselling.pages.dev, so a copied link leaves this preview.</p>
      ) : null}
    </section>
  ),
});

const LangView = defineComponent({
  name: "LangView",
  description: "The OpenUI Lang program this screen is rendered from, with the state it holds right now.",
  props: z.object({
    state: reactive(z.string()),
    s1: reactive(z.string()),
    s2: reactive(z.string()),
    s3: reactive(z.string()),
    request: reactive(z.string()),
    ig: reactive(z.string()),
    result: reactive(z.string()),
  }),
  component: ({ props }) => {
    const state = useStateField<string>("state", props.state || "idle");
    const s1 = useStateField<string>("s1", props.s1 || "no");
    const s2 = useStateField<string>("s2", props.s2 || "no");
    const s3 = useStateField<string>("s3", props.s3 || "no");
    const request = useStateField<string>("request", props.request || "");
    const ig = useStateField<string>("ig", props.ig || "");
    const res = useStateField<string>("result", props.result || "");
    const d = readPayload(res.value);
    const live = [
      '$state = ' + JSON.stringify(state.value || "idle"),
      '$request = ' + JSON.stringify(request.value || ""),
      '$ig = ' + JSON.stringify(ig.value || ""),
      '$s1 = ' + JSON.stringify(s1.value || "no") + '   /* Shopee record landed */',
      '$s2 = ' + JSON.stringify(s2.value || "no") + '   /* evidence landed */',
      '$s3 = ' + JSON.stringify(s3.value || "no") + '   /* receipt landed */',
      '$result = ' + (d
        ? JSON.stringify({
            shop: { name: d.shop.name, id: d.shop.id },
            tone: d.tone,
            sentence: d.sentence,
            checkedAt: d.checkedAtLabel || d.checkedAt,
            receipt: { calls: d.receipt.calls, totalText: d.receipt.totalText, rupiah: d.receipt.rupiah },
          })
        : '""'),
    ].join("\n");
    return (
      <section className="langPanel" id="langPanel">
        <details className="fold">
          <summary>View as OpenUI Lang <span className="chev" aria-hidden="true" /></summary>
          <p className="langNote accBody">
            This page is not hand-built markup. It is the program below, rendered with the state above.
            Every block is one statement, every piece of state is one variable, and the answer arrives as
            data the program reads. The verdict sentence is computed from the shop record, not written by
            a model.
          </p>
          <p className="langLabel accBody">State right now</p>
          <pre className="langCode langState accBody">{live}</pre>
          <p className="langLabel accBody">Program</p>
          <pre className="langCode accBody">{program((window as any).__ssMode || "page")}</pre>
        </details>
      </section>
    );
  },
});

const library = createLibrary({
  root: "Page",
  components: [Page, Hero, CostRail, Why, Reason, ShopInput, Chips, Chip, Runner, Verdict, Timeline, History, Evidence, ShopeeCard, MapsCard, IgCard, Receipt, ShareCard, BuildMark, ShareLabel, Caveat, Missing, Recheck, ProofBar, Limits, LangView],
});

/* ------------------------------------------------------------------ */
/* mount                                                               */
/* ------------------------------------------------------------------ */

function themeFromPath(): ThemeId {
  return "b";
}

function App() {
  const theme = React.useMemo<ThemeId>(() => themeFromPath(), []);
  const shared = React.useMemo(() => (window.location.pathname || "").match(/^\/s\/([^/]+)/), []);
  const stampParam = React.useMemo(() => new URLSearchParams(window.location.search).get("c") || "", []);
  const [mode, setMode] = React.useState<"page" | "share" | "missing">(shared ? "share" : "page");
  const [snapshotGone, setSnapshotGone] = React.useState(false);
  const [unreadable, setUnreadable] = React.useState(false);
  const source = React.useMemo(() => { (window as any).__ssMode = mode; return program(mode, snapshotGone, unreadable); }, [mode, snapshotGone, unreadable]);
  const stateRef = React.useRef<Record<string, unknown>>({});
  const restored = React.useMemo(() => {
    if (shared) return null;
    try {
      const raw = window.sessionStorage.getItem("ss:last");
      const d = raw ? JSON.parse(raw) : null;
      return d && d.result ? d : null;
    } catch (e) {
      return null;
    }
  }, []);
  /* A reload while Maps was running shows a partial total, but the record on
     the server may have finished by then. That is one stamp with two numbers,
     so the record is asked first and the final one wins. */
  const restorePending = React.useMemo(() => {
    if (!restored) return null;
    try {
      const pl = JSON.parse(String(restored.result || ""));
      if (pl && pl.evidence && pl.evidence.maps && pl.evidence.maps.state === "pending" && pl.shareStamp && pl.shop && pl.shop.id) {
        return { id: String(pl.shop.id), stamp: String(pl.shareStamp) };
      }
    } catch (e) {}
    return null;
  }, []);
  const [ready, setReady] = React.useState(!shared && !restorePending);
  if (restored && !stateRef.current.$result) {
    /* A restore only ever shows what was already paid for. A record that was
       still waiting on Maps comes back with the card marked unread, so the
       page is final and no request is replayed. */
    try {
      const pl = JSON.parse(String(restored.result || ""));
      const mapsPending = !!(pl && pl.evidence && pl.evidence.maps && pl.evidence.maps.state === "pending");
      const sourcePending = !!(pl && pl.receipt && Array.isArray(pl.receipt.sources) && pl.receipt.sources.some((x: any) => x && x.source === "Google Maps" && x.state === "pending"));
      if (pl && (mapsPending || sourcePending)) {
        if (pl.evidence && pl.evidence.maps) {
          pl.evidence.maps = { state: "unread", note: "The page was reloaded while Google Maps was still being read, so this card carries no Maps evidence. The receipt below is what the check had spent when the page was reloaded." };
        }
        if (pl.receipt) {
          /* Read back later, the Maps call may have been charged: unknown, and
             the phase-1 wording belongs to a moment that has passed. */
          const list = Array.isArray(pl.receipt.sources) ? pl.receipt.sources.slice() : [];
          const at = list.findIndex((x: any) => x && x.source === "Google Maps");
          if (at >= 0) list[at] = Object.assign({}, list[at], { state: "unknown", amount: null, amountText: "unknown" });
          else list.push({ source: "Google Maps", provider: "dataforseo", endpoint: "/serp/google-maps", runId: null, amount: null, amountText: "unknown", state: "unknown" });
          pl.receipt.sources = list;
          pl.receipt.partial = list.some((x: any) => x && (x.state === "unknown" || x.state === "pending"));
          const notes = (pl.receipt.notes || []).filter((n: any) => !/about to be read/i.test(String(n)));
          pl.receipt.notes = notes.concat(["The page was reloaded while Google Maps was still being read, so that call may have been charged and is not in this total."]);
        }
        restored.result = JSON.stringify(pl);
      }
    } catch (e) {}
    stateRef.current = {
      $state: "done",
      $result: String(restored.result || ""),
      $request: "",
      $pendingIg: "",
      $ig: String(restored.ig || ""),
      $steps: Array.isArray(restored.steps) ? restored.steps : [],
      $s1: "yes",
      $s2: "yes",
      $s3: "yes",
      $rc: "yes",
    };
  }
  React.useEffect(() => {
    if (!restorePending) return;
    let alive = true;
    (async () => {
      try {
        const r = await fetch("/api/share/" + encodeURIComponent(restorePending.id) + "?c=" + encodeURIComponent(restorePending.stamp));
        const j = await r.json();
        const pl = j && j.ok ? j.payload : null;
        if (alive && pl && pl.receipt && pl.evidence && pl.evidence.maps && pl.evidence.maps.state !== "pending") {
          /* The record finished after the reload: show that receipt, not a guess. */
          stateRef.current = {
            $state: "done",
            $result: JSON.stringify(pl),
            $request: "",
            $pendingIg: "",
            $ig: "",
            $steps: [],
            $s1: "yes",
            $s2: "yes",
            $s3: "yes",
            $rc: "yes",
          };
        }
      } catch (e) {}
      if (alive) setReady(true);
    })();
    return () => { alive = false; };
  }, []);

  const [streaming, setStreaming] = React.useState(false);
  React.useEffect(() => {
    if (!shared) return;
    let alive = true;
    fetch("/api/share/" + shared[1] + (stampParam ? "?c=" + encodeURIComponent(stampParam) : ""))
      .then((r) => r.json())
      .then((d) => {
        if (!alive) return;
        if (d && d.missing && d.unreadable) setUnreadable(true);
        else if (d && d.missing && d.snapshot) setSnapshotGone(true);
        if (d && d.ok && d.payload) {
          const pl = settleStoredRecord(d.payload);
          const when = String(pl.checkedAtLabel || "");
          const pinned = !!stampParam;
          const isLatest = typeof d.isLatest === "boolean" ? d.isLatest : null;
          const label = pinned
            ? isLatest === false
              ? "This is one specific check, taken " + when + ". It is not this shop's latest check."
              : isLatest === true
                ? "This is this shop's latest check, pinned to its own record" + (when ? " (" + when + ")" : "") + "."
                /* No flag from the server: name the time and claim nothing else. */
                : "This is one specific check, taken " + when + "."
            : "This page shows the latest check stored for this shop. A link ending in ?c= pins one specific check instead.";
          /* Marks the record as read from the share store, which is what tells
             the Maps card it cannot know whether a call was made. */
          const sharedPayload = Object.assign({}, pl, { __share: true });
          stateRef.current = {
            $shareLabel: label,
            $state: "done",
            $result: JSON.stringify(sharedPayload),
            $request: "",
            $pendingIg: "",
            $ig: "",
            $steps: [],
            $s1: "yes",
            $s2: "yes",
            $s3: "yes",
            $rc: "yes",
          };
        }
      })
      .catch(() => {})
      .finally(() => { if (alive) { setMode((m) => (stateRef.current && (stateRef.current as any).$state === "done" ? "share" : "missing")); setReady(true); } });
    return () => { alive = false; };
  }, []);
  React.useEffect(() => {
    const el = document.getElementById("app-css");
    if (el) el.textContent = CSS + THEMES[theme].css + LAYOUT + MOTION + STRUCTURE + WHY + FIX + AUDIT + LANG + PROOF + LANG2 + RULES + RISK;
    document.documentElement.setAttribute("data-theme", theme);
  }, [theme]);
  if (!ready) return <div className="page"><p className="hint">Loading the shared check…</p></div>;
  return (
    <Renderer
      key="stillselling"
      library={library}
      response={source}
      isStreaming={streaming}
      initialState={stateRef.current}
      onStateUpdate={(s) => {
        stateRef.current = s;
        const v = (s || {}) as Record<string, any>;
        const next = !!((v.$state ?? v.state) === "done" && (v.$s3 ?? v.s3) !== "yes");
        setStreaming((prev) => (prev === next ? prev : next));
        /* A paid failure has a receipt worth keeping across a reload even
           though there is no verdict, so it is written too. */
        if ((v.$s1 === "yes" || v.$rc === "yes") && typeof v.$result === "string" && v.$result) {
          try {
            window.sessionStorage.setItem("ss:last", JSON.stringify({
              result: v.$result,
              request: "",
              steps: Array.isArray(v.$steps) ? v.$steps : [],
              s2: v.$s2 || "yes",
              s3: v.$s3 || "no",
              ig: v.$ig || "",
            }));
          } catch (e) {}
          if (v.$s3 === "yes") window.dispatchEvent(new CustomEvent("ss:checked"));
        }
      }}
      onError={(e) => console.warn("openui", JSON.stringify(e))}
      onAction={(e) => console.log("action", e.type)}
    />
  );
}

const style = document.createElement("style");
style.id = "app-css";
style.textContent = CSS;
document.head.appendChild(style);

createRoot(document.getElementById("root")!).render(<App />);
