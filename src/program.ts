/* The OpenUI Lang program. Small statements, state in $variables. */

export const EXAMPLES = [
  { label: "Official brand", link: "https://shopee.co.id/shop/59763733", note: "7.9M followers · example shop" },
  { label: "Small seller", link: "https://shopee.co.id/shop/104640957", note: "51.7k followers · example shop" },
  { label: "Dormant", link: "https://shopee.co.id/shop/27811775", note: "quiet since 2022 · example shop" },
];

const T = {
  tagline: "Every check shows its Monid receipt.",
  placeholder: "shopee.co.id/tokoku",
  igLabel: "Instagram handle, if you have one",
  igPlaceholder: "wardahbeauty",
  button: "Check the seller",
  busyLabel: "Checking",
  hint: "A shop link, a username, or a shop id. A display name will not work.",
  chipsTitle: "Try one",
  limitsTitle: "Our limits",
  limitsLead: "Looks alive is not proof. A shop that is still trading can still take your money and stop answering.",
  limits: [
    "Monid cannot check who owns the Indonesian bank account or e-wallet the seller asks you to pay into.",
    "A seller who only exists on Instagram or WhatsApp gives thin data, and thin data is what this check will say.",
    "Google Maps and Instagram are matched by the name or handle you give. A same name is not the same seller.",
  ],
  foot: "StillSelling reads public shop data through Monid and shows what it paid for it. It never tells you a transfer is fine.",
  shopeeTitle: "Shopee shop record",
  mapsTitle: "Google Maps",
  igTitle: "Instagram",
  receiptTitle: "Monid receipt",
  shareTitle: "Send this to whoever is about to pay",
  kicker: "Before you transfer",
  head: "Is this seller still alive?",
  promise: "Paste a Shopee shop link and get one sentence from the shop's own record: how long it has existed, when it last moved, whether it answers, what it cancels. About Rp43 a check, with the receipt on the screen.",
  whyTitle: "Why this exists",
  reasons: [
    ["Sellers ask you to pay outside the app", "Bank transfer and e-wallet payments carry no buyer protection. The shop page still loads long after the person behind it stopped answering."],
    ["A dead shop keeps looking alive", "Old ratings and old photos stay up for years. What changes first is the last-active time, the reply rate and the cancellation rate."],
    ["One sentence, with the evidence under it", "Shopee first, then Google Maps and Instagram when there is a name to match. Every call and its cost is on the screen, and the limits are never folded away."],
  ],
};

function q(s: string): string {
  return s.replace(/\\/g, "\\\\").replace(/"/g, '\\"');
}

export function program(mode: "page" | "share" | "missing" = "page", snapshotGone = false, unreadable = false): string {
  const order =
    mode === "share"
      ? "verdict, shareLabel, caveat, timeline, history, evidence, receipt, share, build, recheck, runner, proof, limits, lang"
      : mode === "missing"
      ? "missing, input, chips, runner, proof, limits"
      : "hero, input, runner, chips, costRail, why, verdict, timeline, history, evidence, receipt, share, build, proof, limits, lang";
  const t = T;
  const chips = EXAMPLES.map((e, i) => `chip${i + 1} = Chip("${q(e.label)}", "${q(e.note)}", Action([@Set($request, "${q(e.link)}"), @Set($pendingIg, "")]), $state, $s3)`).join("\n");
  return `
$state = "idle"
$err = ""
$result = ""
$request = ""
$ig = ""
$pendingIg = ""
$steps = []
$s1 = "no"
$s2 = "no"
$s3 = "no"
$rc = "no"
$shareLabel = ""

root = Page("${q(t.tagline)}", [${order}], "${q(t.foot)}")
history = History($result)
caveat = Caveat()
recheck = Recheck()
missing = Missing("${unreadable ? q("This link's snapshot cannot be read.") : snapshotGone ? q("This snapshot is no longer stored.") : q("No stored check for this link.")}", "${unreadable ? q("The part after ?c= is the snapshot id, and this one is malformed, so it does not name a stored check. This page will not show a different check in its place.") : snapshotGone ? q("A stamped link keeps the check it was made with. That record is gone now, so this page will not show a newer check in its place.") : q("This link does not point at a check we have stored.")}", "${unreadable ? q("Open the full link you were sent, or paste the shop link below and a fresh check runs, with its own receipt and its own link.") : snapshotGone ? q("Paste the shop link below and a fresh check runs, with its own receipt and its own link.") : q("A share link looks like /s/ followed by the shop id, and a stored check can expire. Paste the shop link below and the check runs fresh, with its receipt on the screen.")}")
hero = Hero("${q(t.kicker)}", "${q(t.head)}", "${q(t.promise)}")
costRail = CostRail($ig, $result, $s3)
why = Why("${q(t.whyTitle)}", [r1, r2])
r1 = Reason("${q(t.reasons[0][0])}", "${q(t.reasons[0][1])}")
r2 = Reason("${q(t.reasons[1][0])}", "${q(t.reasons[1][1])}")
input = ShopInput("${q(t.placeholder)}", "${q(t.igLabel)}", "${q(t.igPlaceholder)}", "${q(t.button)}", "${q(t.busyLabel)}", "${q(t.hint)}", $state, $request, $ig, $pendingIg, $err, $s3)
chips = Chips("${q(t.chipsTitle)}", [chip1, chip2, chip3])
${chips}
runner = Runner($request, $pendingIg, $state, $err, $result, $steps, $s1, $s2, $s3, $rc)
verdict = $s1 == "yes" ? Verdict($result, $s3) : null
shareLabel = ShareLabel($shareLabel)
timeline = $s1 == "yes" ? Timeline($result) : null
evidence = $s2 == "yes" ? Evidence($result) : null
receipt = Receipt($result)
share = $s3 == "yes" ? ShareCard($result) : null
build = BuildMark()
proof = ProofBar()
lang = LangView($state, $s1, $s2, $s3, $request, $ig, $result)
limits = Limits("${q(t.limitsTitle)}", "${q(t.limitsLead)}", ["${q(t.limits[0])}", "${q(t.limits[1])}", "${q(t.limits[2])}"])
`;
}

export const LABELS = {
  shopeeTitle: T.shopeeTitle,
  mapsTitle: T.mapsTitle,
  igTitle: T.igTitle,
  receiptTitle: T.receiptTitle,
  shareTitle: T.shareTitle,
  igLabel: T.igLabel,
};
