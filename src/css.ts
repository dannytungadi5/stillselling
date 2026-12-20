export const CSS = `
:root{
  --paper:#f4efe4; --card:#fffdf7; --ink:#17130d; --muted:#6d6354; --line:#ddd2bd;
  --alive:#0e6b4f; --amber:#8f540f; --thin:#5b5346; --shadow:0 1px 0 rgba(23,19,13,.04), 0 8px 24px -18px rgba(23,19,13,.45);
}
*{box-sizing:border-box}
html,body{margin:0;background:var(--paper);color:var(--ink);
  font-family:system-ui,-apple-system,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif;
  -webkit-text-size-adjust:100%}
body{background-image:radial-gradient(circle at 1px 1px, rgba(23,19,13,.055) 1px, transparent 0);background-size:22px 22px}
#root{min-height:100dvh}
button{font-family:inherit}
.page{max-width:760px;margin:0 auto;padding:22px 18px calc(34px + env(safe-area-inset-bottom))}
.brand{display:flex;align-items:center;gap:12px}
.mark{flex:0 0 auto;display:block}
.wordmark{font-size:21px;font-weight:800;letter-spacing:-.4px;line-height:1}
.wordmark span{color:var(--alive)}
.tagline{margin:5px 0 0;font-size:13.5px;line-height:1.4;color:var(--muted);max-width:52ch}
.stack{display:flex;flex-direction:column;gap:14px;margin-top:20px}
.card{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:16px;box-shadow:var(--shadow)}
.fieldLabel{display:block;font-size:11px;font-weight:700;letter-spacing:.09em;text-transform:uppercase;color:var(--muted);margin-bottom:8px}
.row{display:flex;flex-direction:column;gap:10px}
.input{width:100%;min-height:50px;border:1px solid var(--line);border-radius:12px;background:#fffef9;color:var(--ink);
  padding:0 14px;font-size:15.5px;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace}
.input::placeholder{color:#a99e8b}
.input:focus{outline:2px solid rgba(14,107,79,.35);outline-offset:1px;border-color:var(--alive)}
.go{min-height:50px;border:0;border-radius:12px;background:var(--ink);color:var(--paper);font-size:15.5px;font-weight:700;letter-spacing:.01em;cursor:pointer;padding:0 20px}
.go:disabled{opacity:.65;cursor:progress}
.igRow{margin-top:12px}
.igLabel{font-size:10.5px;letter-spacing:.07em;margin-bottom:6px}
.igInput{min-height:44px;font-size:14px;background:#fbf8ef}
.hint{margin:11px 0 0;font-size:12.5px;line-height:1.45;color:var(--muted)}
.err{margin:0;font-size:13px;line-height:1.45;color:#96331c;background:#fdf1ec;border:1px solid #f0cdbf;border-radius:10px;padding:10px 12px}
.live{display:flex;flex-direction:column;gap:6px;margin:0;padding:0;list-style:none;font-size:12.5px;color:var(--muted);font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace}
.live li{display:flex;align-items:center;gap:9px}
.cacheLine{margin:10px 0 0;font-size:12px;line-height:1.5;color:#d9cfba}
.dot{width:8px;height:8px;border-radius:50%;background:var(--alive);animation:pulse 1s ease-in-out infinite}
@keyframes pulse{0%,100%{opacity:.25;transform:scale(.8)}50%{opacity:1;transform:scale(1)}}
.chips{display:flex;flex-direction:column;gap:8px}
.chipRow{display:flex;flex-wrap:wrap;gap:8px}
.chip{display:flex;flex-direction:column;align-items:flex-start;gap:2px;border:1px solid var(--line);background:var(--card);
  border-radius:11px;padding:8px 12px;cursor:pointer;text-align:left;min-height:44px;justify-content:center}
.chip:hover{border-color:#c3b69c;background:#fffef9}
.chipLabel{font-size:13px;font-weight:700;color:var(--ink)}
.chip small{font-size:11px;color:var(--muted)}
.verdict{padding:2px 2px 0}
.eyebrow{margin:0 0 9px;font-size:11.5px;letter-spacing:.02em;color:var(--muted);display:flex;flex-wrap:wrap;gap:6px;align-items:baseline}
.eyebrow.tight{letter-spacing:.1em;text-transform:uppercase;font-weight:700;font-size:10.5px;margin:0;color:var(--muted)}
.shopName{font-weight:700;color:var(--ink);letter-spacing:0}
.sep{color:#b9ad97}
.sentence{margin:0;font-family:Georgia,"Iowan Old Style","Times New Roman",serif;font-size:25px;line-height:1.34;letter-spacing:-.2px}
.tone-alive .sentence{color:var(--alive)}
.tone-dormant .sentence{color:var(--amber)}
.tone-thin .sentence{color:var(--thin)}
.tone-young .sentence{color:var(--ink)}
.timelineCard{padding:14px 16px}
.track{position:relative;height:26px;margin:16px 2px 8px}
.rail{position:absolute;left:0;right:0;top:11px;height:2px;background:#e0d5c0;border-radius:2px}
.node{position:absolute;top:5px;width:14px;height:14px;border-radius:50%;transform:translateX(-50%);border:2px solid var(--card)}
.node.start{background:#b9ad97}
.node.last{background:var(--alive);box-shadow:0 0 0 3px rgba(14,107,79,.14)}
.node.last.dormant{background:var(--amber);box-shadow:0 0 0 3px rgba(143,84,15,.14)}
.node.last.thin{background:var(--thin);box-shadow:none}
.node.now{background:#fffdf7;border:2px solid #b9ad97}
.node.now.live{background:var(--alive);border-color:#cdeadd;animation:pulse 1.4s ease-in-out infinite}
.trackLabels{display:flex;justify-content:space-between;gap:8px;font-size:11px;color:var(--muted)}
.trackLabels b{display:block;font-size:9.5px;letter-spacing:.08em;text-transform:uppercase;color:#9c9078}
.trackLabels .mid{text-align:center}
.trackLabels .end{text-align:right}
.trackNote{margin:10px 0 0;font-size:12px;line-height:1.45;color:var(--muted)}
.evidence{display:flex;flex-direction:column;gap:12px}
.sourceCard{padding:14px 16px}
.sourceCard.quiet{background:#fbf7ec;border-style:dashed}
.sourceHead{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:10px}
.badge{font-size:9.5px;letter-spacing:.08em;text-transform:uppercase;font-weight:700;color:var(--alive);background:#e7f2ec;border-radius:999px;padding:3px 8px}
.badge.none{color:#8a7c62;background:#f1e9d6}
.placeTitle{margin:0 0 10px;font-size:16px;font-weight:700;letter-spacing:-.2px}
.kv{margin:0;display:flex;flex-direction:column;gap:0}
.kvRow{display:flex;justify-content:space-between;gap:14px;padding:5px 0;border-bottom:1px dashed #ece3d0;font-size:12.5px}
.kvRow:last-child{border-bottom:0}
.kvRow dt{color:var(--muted);flex:0 0 auto}
.kvRow dd{margin:0;text-align:right;color:var(--ink);font-weight:600;max-width:62%}
.kvRow dd.nodata,.statValue.nodata{font-style:italic;font-weight:500;letter-spacing:0}
.kvRow dd.nodata{color:#a2967e;font-weight:500;font-style:italic}
.caveat{margin:10px 0 0;font-size:11px;line-height:1.5;color:#8a7c62}
.empty{margin:0;font-size:12.5px;line-height:1.5;color:#8a7c62;font-style:italic}
.receipt{background:#1b1710;border-color:#1b1710;color:#f3ecdd}
.receipt .eyebrow.tight{color:#b8a98d}
.receiptHead{display:flex;justify-content:space-between;align-items:baseline;gap:10px;padding-bottom:10px;border-bottom:1px dashed #4a4235}
.calls{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:11.5px;color:#b8a98d}
.receiptRows{list-style:none;margin:0;padding:10px 0 0}
.receiptRows li{padding:3px 0}
.mono{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:12.5px;letter-spacing:-.1px}
.receiptTotal{display:flex;justify-content:space-between;align-items:baseline;gap:12px;margin-top:9px;padding-top:10px;border-top:1px solid #4a4235;font-size:12.5px;color:#d9cfba}
.strong{font-weight:700;color:#fdf6e6;font-size:14px}
.receiptNote{margin:10px 0 0;font-size:11.5px;line-height:1.5;color:#a2947a}
.share{background:#fbf7ec}
.shareCard{border:1px solid #e6dcc6;border-radius:13px;background:#fffdf7;padding:13px 14px}
.shareName{margin:0 0 4px;font-size:11px;letter-spacing:.06em;text-transform:uppercase;font-weight:700;color:var(--muted)}
.shareSentence{margin:0 0 10px;font-family:Georgia,"Iowan Old Style","Times New Roman",serif;font-size:16.5px;line-height:1.36}
.shareStats{display:flex;flex-wrap:wrap;gap:6px 14px;font-size:11.5px;color:var(--muted)}
.shareStats b{color:var(--ink);font-weight:700}
.shareFoot{margin:10px 0 0;font-size:10.5px;line-height:1.45;color:#7d7159}
.copy{margin-top:11px;min-height:42px;border:1px solid #cfc2a6;background:#fffdf7;border-radius:11px;padding:0 16px;font-size:13px;font-weight:700;color:var(--ink);cursor:pointer}
.copy:hover{background:#fff}
.limits{background:#fdf6e6;border:1px solid #e6d3a8;border-radius:16px;padding:15px 16px}
.limits .eyebrow.tight{color:var(--amber)}
.limitsLead{margin:9px 0 8px;font-size:14px;line-height:1.45;font-weight:600;color:#4a3a1d}
.limits ul{margin:0;padding-left:17px}
.limits li{font-size:13px;line-height:1.5;color:#5b4a2a;margin:5px 0}
.foot{margin-top:20px;font-size:11.5px;line-height:1.55;color:#8d8371}
@media (min-width:600px){
  .page{padding:34px 28px 44px}
  .row{flex-direction:row}
  .input{flex:1 1 auto}
  .go{flex:0 0 auto;min-width:180px}
  .sentence{font-size:29px}
  .stack{gap:16px}
}

.hero{padding:2px 0 0}
.heroKicker{font-size:10px;letter-spacing:.16em;text-transform:uppercase;font-weight:700;color:var(--muted)}
.heroHead{font-size:36px;line-height:1.1;letter-spacing:-1px;margin:10px 0 8px;font-weight:800}
.heroPromise{font-size:14.5px;line-height:1.55;color:#4a4235;max-width:58ch}
.whyTitle{font-size:18px;margin:0 0 8px;letter-spacing:-.3px}
.whyGrid{display:grid;grid-template-columns:1fr;gap:12px}
.reason{border-left:2px solid var(--ink);padding:2px 0 2px 12px}
.reason b{display:block;font-size:13px;margin-bottom:3px}
.reason p{margin:0;font-size:12.5px;line-height:1.5;color:#5b5346}
@media (min-width:760px){.whyGrid{grid-template-columns:1fr 1fr 1fr}.heroHead{font-size:42px}}

.hero{padding:2px 0 0}
.heroKicker{font-size:10px;letter-spacing:.16em;text-transform:uppercase;font-weight:700;color:var(--muted)}
.heroHead{font-size:36px;line-height:1.1;letter-spacing:-1px;margin:10px 0 8px;font-weight:800}
.heroPromise{font-size:14.5px;line-height:1.55;color:#4a4235;max-width:58ch}
.whyTitle{font-size:18px;margin:0 0 8px;letter-spacing:-.3px}
.whyGrid{display:grid;grid-template-columns:1fr;gap:12px}
.reason{border-left:2px solid var(--ink);padding:2px 0 2px 12px}
.reason b{display:block;font-size:13px;margin-bottom:3px}
.reason p{margin:0;font-size:12.5px;line-height:1.5;color:#5b5346}
@media (min-width:760px){.whyGrid{grid-template-columns:1fr 1fr 1fr}.heroHead{font-size:42px}}
.ic{display:inline-flex;align-items:center;gap:7px}
.eyebrow.ic{align-items:center}
.jejak{flex:0 0 auto;display:block}
.copy{display:inline-flex;align-items:center;justify-content:center;gap:8px}
.live li .jejak{opacity:.5}
.live li.run .jejak{opacity:1}
.live li.run span:last-child{color:var(--ink)}
.liveHint{margin:8px 0 0;font-size:11.5px;line-height:1.45;color:var(--muted)}
`;

/* ------------------------------------------------------------------ */
/* layout system: one container, one gutter, one grid                  */
/* Injected last, after the theme, so every theme shares these edges.  */
/* ------------------------------------------------------------------ */
export const LAYOUT = `
:root{--max:1360px;--gutter:clamp(18px,2.8vw,40px);--gap:16px}
.page{
  width:100%;max-width:calc(var(--max) + 2 * var(--gutter));
  margin-inline:auto;padding:22px var(--gutter) calc(34px + env(safe-area-inset-bottom));
  display:flex;flex-direction:column;gap:calc(var(--gap) + 4px);
}
.page > *{width:100%;min-width:0}
.brand{width:100%;display:grid;grid-template-columns:auto minmax(0,1fr);gap:14px;align-items:center}
.brandText{min-width:0}
.tagline{max-width:none;margin:4px 0 0}
.stack{display:grid;grid-template-columns:minmax(0,1fr);gap:var(--gap);margin:0;width:100%}
.stack > *{width:100%;min-width:0}
.card,.limits,.sourceCard,.timelineCard,.share{padding:16px}
@media (min-width:700px){.card,.limits,.sourceCard,.timelineCard,.share{padding:18px}}

.hero{display:grid;grid-template-columns:minmax(0,1fr);gap:16px;padding:0;width:100%}
.heroLead{display:flex;flex-direction:column;gap:12px;min-width:0}
.heroKicker{justify-self:start;align-self:start}
.heroHead{max-width:none;font-size:clamp(36px,5.4vw,66px);line-height:1.03;letter-spacing:-.03em;margin:0;text-wrap:balance}
.heroPromise{max-width:none;font-size:16.5px;line-height:1.55;margin:0}
.heroRail{background:var(--card);border:1px solid var(--line);border-left:3px solid var(--alive);
  border-radius:16px;padding:16px 18px;align-self:start}
.heroRailLabel{margin:0;font-size:10px;letter-spacing:.14em;text-transform:uppercase;font-weight:800;color:var(--muted)}
.heroRailBig{margin:7px 0 3px;font-size:32px;line-height:1;font-weight:900;letter-spacing:-1.2px;color:var(--ink)}
.heroRailNote{margin:0;font-size:12.5px;line-height:1.45;color:var(--muted)}
.heroRailList{margin:11px 0 0;padding:0;list-style:none;display:flex;flex-direction:column;gap:6px;
  font-size:11.5px;line-height:1.4;color:var(--muted)}
.heroRailList li{display:flex;gap:8px;align-items:baseline}
.heroRailList li::before{content:"";flex:0 0 auto;width:5px;height:5px;border-radius:50%;background:var(--alive)}
@media (min-width:1000px){
  .hero{grid-template-columns:minmax(0,1fr) 300px;gap:20px 44px;align-items:start}
  .heroPromise{font-size:17.5px}
}

.whyGrid{grid-template-columns:minmax(0,1fr);gap:var(--gap)}
@media (min-width:860px){.whyGrid{grid-template-columns:repeat(3,minmax(0,1fr))}}
.foot{margin:0;max-width:none}
@media (min-width:900px){
  .brandText{display:grid;grid-template-columns:auto minmax(0,1fr);align-items:center;gap:28px}
  .tagline{justify-self:end;text-align:right;max-width:46ch;margin:0}
}
`;

/* ------------------------------------------------------------------ */
/* motion: real waiting steps, entrance for results, press feedback    */
/* Injected after LAYOUT. No layout shift: only opacity and transform. */
/* ------------------------------------------------------------------ */
export const MOTION = `
@keyframes ssRise{from{opacity:0;transform:translate3d(0,10px,0)}to{opacity:1;transform:translate3d(0,0,0)}}
@keyframes ssPop{from{opacity:0;transform:translate3d(0,14px,0) scale(.986)}to{opacity:1;transform:translate3d(0,0,0) scale(1)}}
@keyframes ssFade{from{opacity:0}to{opacity:1}}
@keyframes ssPulse{0%,100%{opacity:.3;transform:scale(.82)}50%{opacity:1;transform:scale(1)}}
@keyframes ssShimmer{0%{background-position:-160% 0}100%{background-position:260% 0}}
@keyframes ssPing{0%{box-shadow:0 0 0 0 rgba(198,242,78,.5)}100%{box-shadow:0 0 0 16px rgba(198,242,78,0)}}
@keyframes ssSweep{from{transform:translateX(-110%)}to{transform:translateX(110%)}}

.stack > *{animation:ssRise .42s cubic-bezier(.2,.8,.25,1) both}
.stack > *:nth-child(2){animation-delay:.03s}
.stack > *:nth-child(3){animation-delay:.06s}
.stack > *:nth-child(4){animation-delay:.09s}
.stack > *:nth-child(5){animation-delay:.12s}
.stack > *:nth-child(6){animation-delay:.15s}
.stack > *:nth-child(7){animation-delay:.18s}
.stack > *:nth-child(n+8){animation-delay:.2s}
.verdict{animation:ssPop .5s cubic-bezier(.2,.9,.3,1) both}

.live li{animation:ssRise .3s cubic-bezier(.2,.8,.25,1) both}
.live li.run .dot{animation:ssPulse 1s ease-in-out infinite}
.node.last{animation:ssPing 1.8s ease-out 1}
.receiptRows li{animation:ssFade .34s ease both}
.receiptRows li:nth-child(2){animation-delay:.05s}
.receiptRows li:nth-child(3){animation-delay:.1s}
.receiptRows li:nth-child(4){animation-delay:.15s}
.sourceCard{animation:ssRise .38s cubic-bezier(.2,.8,.25,1) both}
.evidence .sourceCard:nth-child(2){animation-delay:.06s}
.evidence .sourceCard:nth-child(3){animation-delay:.12s}

.skel{display:flex;flex-direction:column;gap:9px;margin:12px 0 2px}
.skel i{display:block;height:9px;border-radius:6px;opacity:.34;
  background:linear-gradient(90deg,transparent 0%,var(--muted) 45%,transparent 88%);
  background-size:220% 100%;animation:ssShimmer 1.5s linear infinite}
.skel i:nth-child(2){width:84%}
.skel i:nth-child(3){width:62%}

.go{transition:transform .12s ease,box-shadow .18s ease,filter .18s ease;position:relative;overflow:hidden}
.go:not(:disabled):hover{transform:translateY(-1px);box-shadow:0 12px 24px -16px rgba(0,0,0,.85);filter:brightness(1.04)}
.go:not(:disabled):active{transform:translateY(0) scale(.992)}
.go:disabled{cursor:progress}
.go:disabled::after{content:"";position:absolute;inset:0;pointer-events:none;
  background:linear-gradient(90deg,transparent,rgba(255,255,255,.3),transparent);animation:ssSweep 1.25s linear infinite}
.chip{transition:transform .14s ease,border-color .16s ease,background .16s ease,box-shadow .16s ease}
.chip:hover{transform:rotate(0deg) translateY(-2px)}
.chip:active{transform:rotate(0deg) translateY(0) scale(.985)}
.copy{transition:transform .12s ease,background .16s ease,filter .16s ease}
.copy:hover{transform:translateY(-1px);filter:brightness(1.03)}
.copy:active{transform:translateY(0) scale(.99)}
.input{transition:border-color .16s ease,box-shadow .16s ease}
.input:focus{box-shadow:0 0 0 4px rgba(198,242,78,.14)}

@media (prefers-reduced-motion: reduce){
  *,*::before,*::after{animation:none!important;transition:none!important}
  .go:disabled::after{display:none}
  .skel i{opacity:.2;background:var(--muted)}
}
`;

/* ------------------------------------------------------------------ */
/* structure: claims fold open, numbers up front, diagram, method      */
/* ------------------------------------------------------------------ */
export const STRUCTURE = `
details > summary{list-style:none;cursor:pointer;display:flex;align-items:center;gap:10px;justify-content:space-between}
details > summary::-webkit-details-marker{display:none}
.chev{flex:0 0 auto;width:7px;height:7px;border-right:2px solid currentColor;border-bottom:2px solid currentColor;
  transform:rotate(45deg);transition:transform .22s ease;opacity:.55;margin:-3px 3px 0 0}
details[open] > summary .chev{transform:rotate(-135deg);opacity:.9}
details[open] .accBody{animation:ssRise .26s ease both}

.reason{padding:0!important}
.reason > summary{padding:15px 17px}
.reasonClaim{font-weight:800;font-size:13.8px;line-height:1.3;color:var(--ink);letter-spacing:-.1px}
.reasonBody{margin:0;padding:0 17px 15px;font-size:12.8px;line-height:1.55;color:var(--muted)}

.flowCard{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:15px 17px;
  display:flex;flex-direction:column;gap:10px}
.flowTitle{margin:0;font-size:9.5px;letter-spacing:.12em;text-transform:uppercase;font-weight:800;color:var(--muted)}
.flow{display:flex;flex-direction:column;gap:0}
.flowStep{display:flex;align-items:center;gap:9px;font-size:12.6px;line-height:1.3;color:var(--ink)}
.flowNum{flex:0 0 auto;width:19px;height:19px;border-radius:50%;display:grid;place-items:center;
  font-size:10px;font-weight:900;background:var(--alive);color:#101014}
.flowStep.bad .flowNum{background:var(--amber);color:#1a0f08}
.flowArrow{margin:4px 0 4px 8.5px;width:2px;height:11px;background:var(--line);border-radius:2px}
.flowNote{margin:0;font-size:11.5px;line-height:1.45;color:var(--muted)}

.stats{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px;margin:12px 0 0}
@media (min-width:560px){.stats{grid-template-columns:repeat(4,minmax(0,1fr))}}
.stat{background:rgba(127,127,127,.07);border:1px solid var(--line);border-radius:12px;padding:9px 11px;min-width:0}
.statLabel{display:block;font-size:9px;letter-spacing:.1em;text-transform:uppercase;font-weight:800;color:var(--muted);margin-bottom:5px}
.statValue{display:block;font-size:18px;line-height:1.15;font-weight:900;letter-spacing:-.4px;color:var(--ink);
  overflow-wrap:anywhere}
.statValue.small{font-size:14px;letter-spacing:-.1px}
.statValue.nodata{color:var(--muted);font-weight:600;font-style:italic;font-size:13px}

.fold{margin-top:13px;border-top:1px dashed var(--line);padding-top:9px}
.fold > summary{font-size:11.5px;font-weight:800;letter-spacing:.03em;color:var(--muted);padding:1px 0}
.fold[open] > summary{color:var(--ink)}
.fold .kv{margin-top:8px}
.method{margin-top:13px;padding-top:11px;border-top:1px dashed var(--line)}
.method p{margin:6px 0 0;font-size:12px;line-height:1.55;color:var(--muted)}
.method b{color:var(--ink);font-weight:700}
.limits .fold{border-top-color:rgba(255,255,255,.14)}
.limits .fold > summary{color:#ffd9c9}
.limits .fold[open] > summary{color:#fff}
.limits .method{border-top-color:rgba(255,255,255,.14)}
.limits .method p,.limits .method b{color:#e3b7a6}
.limits .method b{color:#fff1e8}
`;

export const WHY = `
/* why: two claim folds on a two-column grid, the flow diagram full width under them */
.whyGrid{grid-template-columns:minmax(0,1fr)!important;gap:var(--gap)}
@media (min-width:700px){.whyGrid{grid-template-columns:repeat(2,minmax(0,1fr))!important}}
.flowCard{margin-top:16px}
.flow{flex-direction:column}
@media (min-width:700px){
  .flow{flex-direction:row;align-items:center;gap:12px}
  .flowStep{flex:1 1 0;min-width:0}
  .flowArrow{width:18px;height:2px;margin:0;flex:0 0 auto}
}
`;

/* audit fixes: quiet cards join the theme, wider reading measure */
export const FIX = `
.sourceCard.quiet{background:var(--card);border-color:var(--line);opacity:.94}
.sourceCard.quiet .empty{color:var(--muted)}
.sourceCard.quiet .placeTitle{color:var(--ink)}
`;

/* audit: mobile order, tappable verdict, skip link, live region */
export const AUDIT = `
.skip{position:absolute;left:-9999px;top:0;z-index:60;background:var(--alive);color:#101014;
  padding:10px 16px;border-radius:0 0 12px 0;font-weight:800;font-size:13px;text-decoration:none}
.skip:focus{left:0}
h2.eyebrow,h3.eyebrow{font-weight:800}
h2.sentence{margin:0}

.costRail{background:var(--card);border:1px solid var(--line);border-left:3px solid var(--alive);
  border-radius:16px;padding:16px 18px;align-self:start}
.costRailLabel{margin:0;font-size:10px;letter-spacing:.14em;text-transform:uppercase;font-weight:800;color:var(--muted)}
.costRailBig{margin:7px 0 3px;font-size:32px;line-height:1;font-weight:900;letter-spacing:-1.2px;color:var(--ink)}
.costRailNote{margin:0;font-size:12.5px;line-height:1.45;color:var(--muted)}
.costRailList{margin:11px 0 0;padding:0;list-style:none;display:flex;flex-direction:column;gap:6px;
  font-size:11.5px;line-height:1.4;color:var(--muted)}
.costRailList li{display:flex;gap:8px;align-items:baseline}
.costRailList li::before{content:"";flex:0 0 auto;width:5px;height:5px;border-radius:50%;background:var(--alive)}
.costRailList li.off{opacity:.6}
.costRailList li.off::before{background:var(--muted)}

.actions{display:flex;flex-wrap:wrap;gap:8px;margin-top:14px}
.act{display:inline-flex;align-items:center;gap:7px;min-height:42px;padding:0 15px;border-radius:12px;
  border:1px solid var(--line);background:transparent;color:inherit;font-size:13px;font-weight:800;
  text-decoration:none;cursor:pointer;transition:transform .12s ease,filter .16s ease,background .16s ease}
.act:hover{transform:translateY(-1px);filter:brightness(1.06)}
.act:active{transform:translateY(0) scale(.99)}
.actGo{background:#101014;color:var(--alive);border-color:#101014}
.verdict .act{border-color:rgba(16,16,20,.35);color:#101014}
.verdict .actGo{background:#101014;color:var(--alive);border-color:#101014}
.verdict.tone-thin .act{border-color:rgba(255,255,255,.45);color:#fff}
.verdict.tone-thin .actGo{background:#fff;color:#3a3560;border-color:#fff}
.changeFold{margin-top:12px;border-top:1px dashed rgba(16,16,20,.25);padding-top:9px}
.changeFold > summary{font-size:11.5px;font-weight:800;letter-spacing:.03em;color:#2c2a20}
.changeFold p{margin:7px 0 0;font-size:12.5px;line-height:1.5;color:#2c2a20}
.verdict.tone-thin .changeFold,.verdict.tone-thin .changeFold p,.verdict.tone-thin .changeFold > summary{color:#f4f1ff;border-color:rgba(255,255,255,.3)}

@media (min-width:1000px){
  .stack{display:grid;grid-template-columns:minmax(0,1fr) 300px;column-gap:44px;row-gap:var(--gap)}
  .stack > *{grid-column:1 / -1}
  .stack > .hero{grid-column:1;grid-row:1}
  .stack > .costRail{grid-column:2;grid-row:1;align-self:start}
}
.hero{display:block}
`;

export const LANG = `
.langPanel{margin-top:2px}
.langPanel .fold{margin-top:0;border-top:0;padding-top:0}
.langPanel > details{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:14px 18px}
/* Closed, this pill is only its summary line, so the open state's bottom
   padding must not sit under the text and push it above the pill's centre. */
.langPanel > details:not([open]){padding-bottom:0}
.langPanel > details:not([open]) > summary{min-height:34px;padding:1px 0 0}
.langNote{margin:8px 0 10px;font-size:12px;line-height:1.55;color:var(--muted)}
.langCode{margin:0;max-height:340px;overflow:auto;padding:12px 14px;border-radius:12px;
  background:rgba(127,127,127,.1);border:1px solid var(--line);color:var(--ink);
  font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:11.5px;line-height:1.55;
  white-space:pre-wrap;overflow-wrap:anywhere}
`;

export const PROOF = `
.proof{background:rgba(127,127,127,.08);border:1px solid var(--line);border-radius:16px;padding:13px 18px}
.proofLine{margin:0;font-size:12px;line-height:1.55;color:var(--muted)}
.proofLine b{color:var(--ink);font-weight:800}
`;

export const LANG2 = `
.langLabel{margin:12px 0 6px;font-size:9.5px;letter-spacing:.12em;text-transform:uppercase;font-weight:800;color:var(--muted)}
.langState{max-height:220px}
`;

export const RULES = `
.riskRow{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:14px 0 0}
.riskLabel{font-size:11px;letter-spacing:.14em;text-transform:uppercase;opacity:.65}
.riskChip{font-size:13px;line-height:1.2;padding:5px 11px;border-radius:999px;border:1px solid rgba(255,176,80,.55);color:#ffc776;background:rgba(255,150,50,.13)}
.riskChip.quiet{border-color:rgba(255,255,255,.18);color:inherit;opacity:.72;background:transparent}
.riskNote{font-size:13px;line-height:1.45;opacity:.72;margin:8px 0 2px;max-width:62ch}
.estimateRow{display:flex;justify-content:space-between;gap:14px;flex-wrap:wrap;font-size:13px;opacity:.82;padding:10px 0;border-bottom:1px dashed rgba(255,255,255,.14)}
.build{font-size:11px;opacity:.6;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;margin:6px 0 0}
.shareLabel{margin:12px 0 0;font-size:12px;line-height:1.5;color:var(--muted)}
.caveatLine{font-size:14px;line-height:1.5;opacity:.8;margin:0;max-width:70ch}
.notice{display:flex;flex-direction:column;gap:8px}
.noticeHead{font-size:19px;line-height:1.3;margin:0;font-weight:600}
.historyCard .histList{list-style:none;margin:10px 0 0;padding:0;display:flex;flex-direction:column;gap:8px}
.histRow{display:grid;grid-template-columns:12px 168px 88px 1fr;gap:10px;align-items:start;font-size:13px;line-height:1.4}
.histDot{width:10px;height:10px;border-radius:999px;margin-top:5px;background:rgba(255,255,255,.35)}
.histDot.tone-alive{background:#a8f04a}
.histDot.tone-dormant{background:#ff9a5c}
.histDot.tone-thin{background:#8fa2c0}
.histDot.tone-young{background:#6fd3ff}
.histDot.tone-risk{background:#c33a12}
.histWhen{opacity:.72;font-family:ui-monospace,SFMono-Regular,Menlo,monospace}
.histTone{text-transform:uppercase;letter-spacing:.1em;font-size:11px;opacity:.72}
.histSentence{opacity:.9}
@media (max-width:760px){.histRow{grid-template-columns:12px 1fr}.histWhen,.histTone{grid-column:2}.histSentence{grid-column:2}}
`;

export const RISK = `
.verdict.tone-risk{background:#c33a12;border-color:#ff8a5c}
.verdict.tone-risk .sentence,.verdict.tone-risk .eyebrow,.verdict.tone-risk .riskNote,.verdict.tone-risk .riskLabel{color:#ffffff}
.verdict.tone-risk .riskNote,.verdict.tone-risk .riskLabel{opacity:1}
.recheck{display:flex;flex-direction:column;gap:10px;align-items:flex-start}
.verdict.tone-risk .riskChip{border-color:rgba(255,255,255,.6);color:#fff;background:rgba(0,0,0,.18)}
.verdict.tone-risk .act,.verdict.tone-risk .actGo{border-color:rgba(255,255,255,.5)}
.verdict.tone-risk .shopName,.verdict.tone-risk .act,.verdict.tone-risk .actGo,.verdict.tone-risk .changeFold,.verdict.tone-risk .changeFold p,.verdict.tone-risk .changeFold > summary{color:#ffffff}
.verdict.tone-risk .changeFold,.verdict.tone-risk .changeFold > summary{border-color:rgba(255,255,255,.35)}
.copyFallback{margin:12px 0 0;display:flex;flex-direction:column;gap:8px}
.copyHint{font-size:13px;margin:0;opacity:.85}
.copyBox{width:100%;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:13px;line-height:1.4;padding:10px;border-radius:10px;border:1px solid rgba(255,255,255,.25);background:rgba(0,0,0,.25);color:inherit}
`;
