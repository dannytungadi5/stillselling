export type ThemeId = "a" | "b" | "c";

export const THEMES: Record<ThemeId, { name: string; note: string; css: string }> = {
  a: {
    name: "Kop",
    note: "Letterhead and rubber stamp: paper, serif, hairlines, a receipt with a torn edge.",
    css: `
:root{--paper:#f6f1e6;--card:#fffdf6;--ink:#14110c;--muted:#6b6252;--line:#d9cdb6;--alive:#0b6b4c;--amber:#8c3a12;--thin:#5b5346;
  --shadow:none;--rule:#14110c}
body{background-image:none;background:var(--paper)}
.page{max-width:820px}
.brand{border-bottom:2px solid var(--rule);padding-bottom:12px;align-items:flex-end}
.wordmark{font-family:Georgia,"Iowan Old Style","Times New Roman",serif;font-weight:400;font-size:27px;letter-spacing:-.5px}
.wordmark span{color:var(--ink);font-style:italic}
.tagline{font-size:12.5px;letter-spacing:.02em}
.card{border-radius:3px;box-shadow:none;border-color:var(--line);background:var(--card)}
.fieldLabel{letter-spacing:.16em;font-size:10px}
.input{border-radius:2px;font-size:15px;background:#fffef9}
.go{border-radius:2px;letter-spacing:.02em}
.chip{border-radius:2px;border-color:#cfc2a6}
.chipLabel{font-family:Georgia,serif;font-weight:400;font-size:14px}
.eyebrow.tight{letter-spacing:.18em}
.sentence{font-size:31px;line-height:1.28;letter-spacing:-.3px}
.verdict{border-top:1px solid var(--rule);border-bottom:1px solid var(--rule);padding:18px 0 16px}
.verdict .eyebrow{justify-content:center}
.tone-alive .sentence{color:var(--ink)}
.sourceCard{border-radius:3px}
.sourceHead{border-bottom:1px solid var(--line);padding-bottom:8px}
.badge{border-radius:2px;letter-spacing:.14em;background:#eef3ee;color:var(--alive);font-size:9px}
.badge.none{background:#f4ece0;color:#8a7c62}
.kvRow{border-bottom:1px dotted #d9cdb6}
.receipt{background:#fbf7ee;border:1px solid var(--line);color:var(--ink);border-radius:3px;
  background-image:repeating-linear-gradient(90deg,transparent 0 6px,var(--line) 6px 7px);background-size:100% 1px;background-repeat:no-repeat;background-position:0 0}
.receipt::after{content:"";display:block;height:6px;margin:14px -16px -16px;background-image:radial-gradient(circle at 6px 0, var(--paper) 4px, transparent 4px);background-size:12px 6px;background-repeat:repeat-x}
.receipt .eyebrow.tight{color:#7b6f5a}
.receiptHead{border-bottom:1px dashed #c9bda6}
.receiptTotal{border-top:1px solid #c9bda6;color:#4a4235}
.strong{color:var(--ink)}
.receiptNote{color:#8a7c62}
.calls{color:#7b6f5a}
.mono{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace}
.share{background:#fbf7ee}
.shareCard{border-radius:2px;border-color:#cfc2a6}
.shareSentence{font-size:17px}
.limits{background:transparent;border:1px solid var(--rule);border-radius:3px}
.limits .eyebrow.tight{color:var(--ink)}
.limitsLead{font-family:Georgia,serif;font-weight:400;font-size:15px;color:var(--ink)}
.limits li{color:#4a4235}
.hero{border-bottom:1px solid var(--line);padding-bottom:18px}
.heroKicker{letter-spacing:.18em;font-size:10px;text-transform:uppercase;font-weight:700;color:var(--muted)}
.heroHead{font-family:Georgia,serif;font-weight:400;font-size:40px;line-height:1.08;letter-spacing:-.8px;margin:10px 0 8px}
.heroPromise{font-size:14.5px;line-height:1.5;color:#4a4235;max-width:58ch}
.whyTitle{font-family:Georgia,serif;font-size:20px;margin:0 0 4px}
.whyGrid{display:grid;grid-template-columns:1fr;gap:12px}
.reason{border-left:2px solid var(--ink);padding:2px 0 2px 12px}
.reason b{display:block;font-size:13.5px;margin-bottom:3px}
.reason p{margin:0;font-size:12.5px;line-height:1.5;color:#5b5346}
@media (min-width:760px){.whyGrid{grid-template-columns:1fr 1fr 1fr}.heroHead{font-size:46px}}
`,
  },
  b: {
    name: "Pasar",
    note: "Night market signage: deep plum, lime and coral, heavy sans, stickers, a marquee verdict.",
    css: `
:root{--paper:#120f1c;--card:#1b1730;--ink:#f7f2ff;--muted:#a79ec9;--line:#332c52;--alive:#c6f24e;--amber:#ff8a5c;--thin:#9d94bd;
  --shadow:0 18px 40px -30px rgba(0,0,0,.9)}
body{background:var(--paper);background-image:radial-gradient(circle at 18% -10%, rgba(198,242,78,.12), transparent 45%),radial-gradient(circle at 88% 4%, rgba(255,107,74,.14), transparent 40%)}
.page{max-width:900px}
.brand{align-items:center}
.wordmark{font-size:24px;letter-spacing:-.9px;font-weight:900}
.wordmark span{color:var(--alive)}
.tagline{color:var(--muted)}
.card{background:var(--card);border:1px solid var(--line);border-radius:20px}
.input{background:#0f0c1a;border-color:#3a3260;color:var(--ink);border-radius:14px}
.input::placeholder{color:#6c6390}
.go{background:var(--alive);color:#101014;border-radius:14px;font-weight:900;letter-spacing:-.2px}
.hint{color:var(--muted)}
.chip{background:#1f1a38;border:2px solid #3a3260;border-radius:999px;padding:9px 16px;transform:rotate(-1.2deg)}
.chip:nth-child(2){transform:rotate(1deg)}
.chip:nth-child(3){transform:rotate(-.6deg)}
.chip:hover{border-color:var(--alive);background:#241e42}
.chipLabel{font-weight:800;color:var(--ink);font-size:13px}
.chip small{color:var(--muted)}
.eyebrow{color:var(--muted)}
.eyebrow.tight{color:#8f86b5}
.verdict{background:var(--alive);color:#101014;border-radius:22px;padding:20px 22px;margin:2px 0}
.verdict .eyebrow{color:#2c3a06}
.verdict .shopName{color:#101014}
.verdict .sep{color:#5b6b1c}
.tone-alive .sentence,.tone-dormant .sentence,.tone-thin .sentence,.tone-young .sentence{color:#101014}
.verdict.tone-dormant{background:var(--amber)}
.verdict.tone-thin{background:#6f67a0;color:#fff}
.verdict.tone-thin .sentence,.verdict.tone-thin .shopName{color:#fff}
.sentence{font-size:27px;line-height:1.22;letter-spacing:-.6px;font-weight:800;font-family:inherit}
.timelineCard{background:#171233}
.node.start{background:#4a4176}
.node.last{background:var(--alive)}
.node.last.dormant{background:var(--amber)}
.rail{background:#2f2850}
.sourceCard{background:#171233}
.sourceHead .badge{background:#2b2550;color:var(--alive)}
.badge.none{background:#2b2550;color:#a79ec9}
.placeTitle{font-size:17px;font-weight:900}
.kvRow{border-bottom:1px dashed #2f2850}
.kvRow dt{color:var(--muted)}
.kvRow dd{color:var(--ink)}
.caveat{color:#8f86b5}
.receipt{background:#0b0916;border-color:#2f2850;border-radius:20px}
.receiptHead{border-bottom:1px dashed #332c52}
.receiptTotal{border-top:1px solid #332c52}
.share{background:#171233}
.shareCard{background:#1f1a38;border-color:#3a3260}
.shareFoot{color:#a99c84}
.copy{background:var(--alive);color:#101014;border-color:var(--alive);border-radius:14px}
.shareSentence{font-size:17px;font-weight:700}
.limits{background:#221a1a;border-color:#4a2f2a;border-radius:20px}
.limits .eyebrow.tight{color:var(--amber)}
.limitsLead{color:#ffd9c9}
.limits li{color:#e3b7a6}
.hero{padding:6px 0 2px}
.heroKicker{display:inline-block;background:#2b2550;color:var(--alive);border-radius:999px;padding:5px 12px;font-size:10px;letter-spacing:.16em;text-transform:uppercase;font-weight:800}
.heroHead{font-size:46px;line-height:1.02;letter-spacing:-1.6px;font-weight:900;margin:14px 0 10px;max-width:16ch}
.heroHead em{font-style:normal;color:var(--alive)}
.heroPromise{font-size:15px;line-height:1.55;color:var(--muted);max-width:52ch}
.whyTitle{font-size:20px;font-weight:900;letter-spacing:-.6px;margin:0 0 10px}
.whyGrid{display:grid;grid-template-columns:1fr;gap:12px}
.reason{background:#1b1730;border:1px solid #332c52;border-radius:16px;padding:14px 16px}
.reason b{display:block;font-size:13.5px;margin-bottom:4px;color:var(--alive)}
.reason p{margin:0;font-size:12.5px;line-height:1.5;color:#bdb4dd}
.foot{color:#6c6390}
@media (min-width:760px){.whyGrid{grid-template-columns:1fr 1fr 1fr}.heroHead{font-size:60px}}
`,
  },
  c: {
    name: "Instrumen",
    note: "Instrument panel: near-black, mono type, a status rail, readouts and a drawn timeline.",
    css: `
:root{--paper:#0b0d0c;--card:#121614;--ink:#e7efe9;--muted:#7f8d84;--line:#222a26;--alive:#7ef2a0;--amber:#f0b06a;--thin:#8b978f;--shadow:none}
body{background:var(--paper);background-image:linear-gradient(rgba(126,242,160,.045) 1px, transparent 1px),linear-gradient(90deg, rgba(126,242,160,.045) 1px, transparent 1px);background-size:44px 44px}
.page{max-width:940px;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace}
.brand{gap:14px}
.wordmark{font-size:20px;letter-spacing:.02em;font-weight:600}
.wordmark span{color:var(--alive)}
.tagline{color:var(--muted);font-size:12px;line-height:1.6}
.card{background:var(--card);border:1px solid var(--line);border-radius:6px}
.fieldLabel,.eyebrow.tight{letter-spacing:.18em;font-size:9.5px;color:#6d7a72}
.input{background:#0e1211;border-color:#26302b;color:var(--ink);border-radius:4px;font-size:14px}
.go{background:var(--alive);color:#08120c;border-radius:4px;font-weight:800;letter-spacing:.02em}
.hint{color:var(--muted);font-size:11.5px}
.chip{background:#101514;border:1px solid #26302b;border-radius:4px}
.chip:hover{border-color:var(--alive)}
.chipLabel{font-size:12px;letter-spacing:.02em}
.chip small{color:#6d7a72}
.verdict{padding:4px 0 2px}
.sentence{font-family:inherit;font-size:22px;line-height:1.45;letter-spacing:-.2px;font-weight:500}
.tone-alive .sentence{color:var(--alive)}
.tone-dormant .sentence{color:var(--amber)}
.tone-thin .sentence{color:var(--thin)}
.sentence::before{content:"▌ ";color:var(--alive);opacity:.9}
.timelineCard{padding:16px}
.rail{background:#26302b}
.node{border-color:var(--card)}
.node.start{background:#3c4741}
.node.last{background:var(--alive);box-shadow:0 0 0 3px rgba(126,242,160,.16)}
.node.last.dormant{background:var(--amber);box-shadow:0 0 0 3px rgba(240,176,106,.16)}
.node.now{border-color:#3c4741;background:#0b0d0c}
.node.now.live{background:var(--alive);border-color:rgba(126,242,160,.5)}
.sourceCard{background:#0f1312}
.sourceHead .badge{background:rgba(126,242,160,.12);color:var(--alive)}
.badge.none{background:rgba(255,255,255,.05);color:#8b978f}
.kvRow{border-bottom:1px solid #1c2320}
.kvRow dt{color:#7f8d84}
.kvRow dd{color:var(--ink);font-weight:500}
.placeTitle{font-size:14px;letter-spacing:.02em}
.caveat{color:#6d7a72}
.receipt{background:#0e1211;border-color:#26302b;border-radius:6px}
.receiptHead{border-bottom:1px solid #26302b}
.receiptTotal{border-top:1px solid #26302b}
.receipt .eyebrow.tight{color:#6d7a72}
.share{background:#0f1312}
.shareCard{background:#0b0f0e;border-color:#26302b;border-radius:4px}
.shareFoot{color:#a99c84}
.copy{background:#0e1211;color:var(--alive);border-color:#2b3a33;border-radius:4px}
.shareSentence{font-family:inherit;font-size:14px;line-height:1.6}
.limits{background:#12100c;border-color:#3a2f1e;border-radius:6px}
.limits .eyebrow.tight{color:var(--amber)}
.limitsLead{color:#f0dcc0;font-family:inherit;font-weight:500;font-size:13px;line-height:1.6}
.limits li{color:#c6b295;font-size:12px}
.hero{border-left:2px solid var(--alive);padding-left:16px}
.heroKicker{color:var(--alive);font-size:10px;letter-spacing:.2em;text-transform:uppercase}
.heroHead{font-size:30px;line-height:1.2;letter-spacing:-.4px;margin:10px 0 8px;font-weight:600}
.heroPromise{font-size:12.5px;line-height:1.7;color:var(--muted);max-width:64ch}
.whyTitle{font-size:12px;letter-spacing:.18em;text-transform:uppercase;color:#6d7a72;margin:0 0 10px}
.whyGrid{display:grid;grid-template-columns:1fr;gap:10px}
.reason{border:1px solid #1c2320;border-radius:4px;padding:12px 14px;background:#0f1312}
.reason b{display:block;font-size:11.5px;color:var(--alive);letter-spacing:.06em;text-transform:uppercase;margin-bottom:5px}
.reason p{margin:0;font-size:12px;line-height:1.6;color:#96a49c}
.foot{color:#5d6a63}
@media (min-width:760px){.whyGrid{grid-template-columns:1fr 1fr 1fr}.heroHead{font-size:36px}}
`,
  },
};
