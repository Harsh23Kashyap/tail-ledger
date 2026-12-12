import {
  fraction,
  numeric,
  subtract,
  atState,
  verdict,
  plan,
  bits,
  review,
  statesCSV,
  budgetsCSV,
} from "./engine.mjs";
const $ = (id) => document.getElementById(id),
  controls = ["family", "n", "factor", "pinning"].map($);
const percent = (v) =>
  v === 0
    ? "0%"
    : Math.abs(v * 100) < 0.001
      ? (v * 100).toExponential(2) + "%"
      : (v * 100).toFixed(3) + "%";
const probability = (v) =>
  Math.abs(v) < 0.000001 && v !== 0 ? v.toExponential(5) : v.toFixed(8);
const text = (id, value) => {
  $(id).textContent = value;
};
let index,
  group,
  pinning = 2,
  cap = 8,
  policy = "Manual budget",
  selectedState = null,
  nonce = 0,
  timer = null;
const cache = new Map(),
  reduced = matchMedia("(prefers-reduced-motion: reduce)");
const row = () => group.cases[pinning],
  epsilon = () => $("epsilon").value;
function lock(value) {
  controls.forEach((c) => (c.disabled = value));
  for (const id of ["counterexample", "abstention"]) $(id).disabled = value;
}
async function verified(file, hash) {
  const r = await fetch(file, { cache: "no-cache" });
  if (!r.ok) throw Error(`Evidence request returned ${r.status}`);
  const bytes = await r.arrayBuffer();
  if (hash) {
    const actual = Array.from(
      new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)),
      (b) => b.toString(16).padStart(2, "0"),
    ).join("");
    if (actual !== hash) throw Error("Evidence hash mismatch");
  }
  return JSON.parse(new TextDecoder().decode(bytes));
}
function errorState(error) {
  text(
    "loading",
    `Could not verify the evidence: ${error.message}. Review controls are unavailable until it loads.`,
  );
  $("work").hidden = true;
  $("retry").hidden = false;
  lock(true);
}
async function load() {
  stop();
  const current = ++nonce;
  lock(true);
  $("work").hidden = true;
  $("retry").hidden = true;
  text("loading", "Loading and verifying the selected model…");
  try {
    const meta = index.groups.find(
      (g) =>
        g.family === Number($("family").value) &&
        g.n === Number($("n").value) &&
        g.factor === Number($("factor").value),
    );
    if (!meta) throw Error("Unknown model");
    const data =
      cache.get(meta.file) || (await verified(meta.file, meta.sha256));
    if (current !== nonce) return;
    cache.set(meta.file, data);
    group = data;
    pinning = Number($("pinning").value);
    selectedState = null;
    policy = "Manual budget";
    $("work").hidden = false;
    lock(false);
    text("loading", "Saved model and exact probability records verified.");
    render();
  } catch (error) {
    if (current === nonce) errorState(error);
  }
}
function updateCap(value, name = "Manual budget") {
  cap = Number(value);
  policy = name;
  render();
}
function drawFlow() {
  const r = row(),
    b = r.budgets[cap],
    width = $("flow").clientWidth < 500 ? 400 : 640,
    height = 235,
    left = 20,
    barWidth = width - 40;
  $("flow").setAttribute("viewBox", `0 0 ${width} ${height}`);
  const tail = b.tail_bound,
    d = r.d,
    values = [1 - d, d - tail, tail],
    labels = [
      "Accepted speculation",
      "Accepted fallback proposals",
      "Uncorrected terminal fallback",
    ],
    colors = ["var(--green)", "var(--gold)", "var(--red)"];
  let content = `<title id="flow-title">Probability accounting at cap ${cap}</title><desc id="flow-desc">Accepted speculation ${percent(values[0])}; accepted fallback ${percent(values[1])}; uncorrected terminal mass ${percent(values[2])}. These are exact finite-law quantities displayed approximately, not observed sample counts.</desc>`;
  for (let i = 0; i < 3; i++) {
    const y = 22 + i * 72;
    content += `<text x="${left}" y="${y}" fill="var(--ink)">${labels[i]}</text><text x="${width - 20}" y="${y}" text-anchor="end" fill="var(--ink)">${percent(values[i])}</text><rect x="${left}" y="${y + 12}" width="${barWidth}" height="16" fill="var(--soft)"/><rect x="${left}" y="${y + 12}" width="${barWidth * Math.max(0, values[i])}" height="16" fill="${colors[i]}"/>`;
  }
  $("flow").innerHTML = content;
}
function drawCurve() {
  const r = row(),
    width = $("curve").clientWidth < 500 ? 400 : 640,
    height = 280,
    left = 56,
    right = width - 22,
    top = 22,
    bottom = 228;
  const max = Math.max(r.d, numeric(epsilon()) * 1.2, 0.001),
    x = (k) => left + ((right - left) * k) / 32,
    y = (v) => bottom - ((bottom - top) * v) / max;
  $("curve").setAttribute("viewBox", `0 0 ${width} ${height}`);
  const points = (field) =>
      r.budgets.map((b) => `${x(b.cap)},${y(b[field])}`).join(" "),
    p = plan(r, epsilon());
  $("curve").innerHTML =
    `<title id="curve-title">Output-law error and tail bound over all 33 budgets</title><desc id="curve-desc">Selected cap ${cap}; exact error ${percent(r.budgets[cap].tv)}; bound ${percent(r.budgets[cap].tail_bound)}; tolerance ${percent(numeric(epsilon()))}. Sufficient minimum ${p.certified_cap ?? "not certified within 32"}, finite-law minimum ${p.finite_law_cap ?? "not feasible within 32"}. All values are available in the budget CSV.</desc><line x1="${left}" x2="${right}" y1="${bottom}" y2="${bottom}" stroke="var(--rule)"/><line x1="${left}" x2="${left}" y1="${top}" y2="${bottom}" stroke="var(--rule)"/><line x1="${left}" x2="${right}" y1="${y(numeric(epsilon()))}" y2="${y(numeric(epsilon()))}" stroke="var(--red)" stroke-dasharray="2 5" stroke-width="2"/><polyline points="${points("tail_bound")}" fill="none" stroke="var(--gold)" stroke-width="2.5" stroke-dasharray="6 4"/><polyline points="${points("tv")}" fill="none" stroke="var(--green)" stroke-width="3"/><line x1="${x(cap)}" x2="${x(cap)}" y1="${top}" y2="${bottom}" stroke="var(--ink)" stroke-dasharray="3 4"/><circle cx="${x(cap)}" cy="${y(r.budgets[cap].tv)}" r="5" fill="var(--green)"/><text x="${left - 8}" y="${top + 5}" text-anchor="end" fill="var(--ink)">${percent(max)}</text><text x="${left - 8}" y="${bottom + 4}" text-anchor="end" fill="var(--ink)">0</text>${[0, 8, 16, 24, 32].map((k) => `<text x="${x(k)}" y="${bottom + 24}" text-anchor="middle" fill="var(--ink)">${k}</text>`).join("")}<text x="${width / 2}" y="271" text-anchor="middle" fill="var(--muted)">Fallback proposal cap K</text>`;
}
function renderState() {
  const r = row(),
    i = r.states.indexOf(selectedState),
    s = atState(r, cap, i);
  const pairs = [
    ["Target μ", s.mu],
    ["Speculative ν", s.nu],
    ["Capped output", s.output],
    ["Output − target", s.delta],
  ];
  $("state-rows").innerHTML = pairs
    .map(
      ([name, value]) =>
        `<tr><th scope="row">${name}</th><td>${probability(numeric(value))}</td></tr>`,
    )
    .join("");
  $("state-exact").replaceChildren();
  for (const [name, value] of pairs) {
    const dt = document.createElement("dt"),
      dd = document.createElement("dd");
    dt.textContent = name;
    dd.textContent = value;
    $("state-exact").append(dt, dd);
  }
}
function render() {
  if (!group) return;
  const r = row(),
    b = r.budgets[cap],
    p = plan(r, epsilon()),
    v = verdict(r, cap, epsilon());
  text(
    "case-label",
    `CASE ${r.id + 1}/256 · ${group.model.name.toUpperCase()} · ${group.model.n} VARIABLES · FACTOR ${group.model.factor}`,
  );
  text("policy-label", policy);
  $("cap").value = cap;
  text("cap-output", String(cap));
  $("cap").setAttribute("aria-valuetext", `${cap} fallback proposals`);
  text("tv", percent(b.tv));
  $("tv").className = v.finite_law_meets ? "good" : "bad";
  text("bound", percent(b.tail_bound));
  $("bound").className = v.sufficient_bound_meets ? "good" : "bad";
  text("slots", b.expected_allocated_slots.toFixed(4));
  text(
    "exact-verdict",
    v.finite_law_meets
      ? "The saved finite law meets this tolerance."
      : "The saved finite law exceeds this tolerance.",
  );
  text(
    "bound-verdict",
    v.sufficient_bound_meets
      ? "The sufficient bound certifies this cap."
      : "The sufficient bound does not certify this cap.",
  );
  $("bound-policy").disabled = p.certified_cap === null;
  $("law-policy").disabled = p.finite_law_cap === null;
  $("bound-policy").textContent =
    p.certified_cap === null
      ? "No bound certificate ≤ 32"
      : `Use sufficient-bound cap · ${p.certified_cap}`;
  $("law-policy").textContent =
    p.finite_law_cap === null
      ? "No finite-law cap ≤ 32"
      : `Use finite-law minimum · ${p.finite_law_cap}`;
  text(
    "plan-note",
    p.certified_cap === null
      ? `No budget up to 32 is certified by this sufficient bound. The full-table finite-law check ${p.finite_law_cap === null ? "also finds no feasible budget." : `finds a feasible cap of ${p.finite_law_cap}. This is conservative abstention, not proof that the actual bias exceeds the tolerance.`}`
      : `The sufficient rule selects cap ${p.certified_cap}; the stronger full-table finite-law check selects cap ${p.finite_law_cap}. Both use saved exact fractions. Direct target-table and residual-repair controls remain exact.`,
  );
  drawFlow();
  drawCurve();
  if (!r.states.includes(selectedState))
    selectedState = r.witness_states[0] ?? r.states[0];
  $("state").replaceChildren();
  for (const state of r.states) {
    const option = document.createElement("option");
    option.value = state;
    option.textContent = `${bits(state, group.model.n)} · state ${state}${r.witness_states.includes(state) ? " · witness" : ""}`;
    $("state").append(option);
  }
  $("state").value = selectedState;
  renderState();
  text(
    "witness-summary",
    b.tv === 0
      ? "The capped output equals the target here; there is no excess-probability witness event."
      : `The saved witness contains ${r.witness_states.length} of ${r.states.length} allowed states. Its excess output probability is ${percent(b.tv)}, equal to the exact TV distance. Every state is included in the CSV.`,
  );
  const fields = [
    ["Case ID (zero-based)", r.id],
    ["Model", group.model.name],
    ["Pinning", JSON.stringify(r.pins)],
    ["Selected policy", policy],
    ["Cap K", cap],
    ["Tolerance", epsilon()],
    ["Exact TV fraction", b.tv_exact],
    ["Sufficient-bound fraction", b.tail_bound_exact],
    ["Finite law meets tolerance", String(v.finite_law_meets)],
    ["Bound certifies cap", String(v.sufficient_bound_meets)],
    ["Exact direct-table control", "TV = 0; requires target table"],
    ["Exact residual-table repair", "TV = 0; requires residual table"],
  ];
  $("configuration-rows").replaceChildren();
  for (const [name, value] of fields) {
    const tr = document.createElement("tr"),
      th = document.createElement("th"),
      td = document.createElement("td");
    th.scope = "row";
    th.textContent = name;
    td.textContent = value;
    td.style.overflowWrap = "anywhere";
    tr.append(th, td);
    $("configuration-rows").append(tr);
  }
}
function stop() {
  if (timer !== null) clearInterval(timer);
  timer = null;
  $("walk").textContent = reduced.matches ? "Next saved cap" : "Play cap walk";
}
for (const id of ["family", "n", "factor"])
  $(id).addEventListener("change", load);
$("pinning").addEventListener("change", () => {
  stop();
  pinning = Number($("pinning").value);
  selectedState = null;
  policy = "Manual budget";
  render();
});
$("epsilon").addEventListener("change", () => {
  stop();
  policy = "Manual budget";
  render();
});
$("cap").addEventListener("input", () => {
  stop();
  updateCap($("cap").value);
});
$("bound-policy").addEventListener("click", () => {
  stop();
  updateCap(plan(row(), epsilon()).certified_cap, "Sufficient-bound minimum");
});
$("law-policy").addEventListener("click", () => {
  stop();
  updateCap(plan(row(), epsilon()).finite_law_cap, "Finite-law minimum");
});
$("state").addEventListener("change", () => {
  selectedState = Number($("state").value);
  renderState();
});
$("largest").addEventListener("click", () => {
  const r = row();
  let best = 0,
    value = -Infinity;
  for (let i = 0; i < r.states.length; i++) {
    const excess = numeric(atState(r, cap, i).delta);
    if (excess > value) {
      best = i;
      value = excess;
    }
  }
  selectedState = r.states[best];
  $("state").value = selectedState;
  renderState();
});
async function preset(abstains) {
  stop();
  $("family").value = "2";
  $("n").value = "6";
  $("factor").value = abstains ? "8" : "2";
  $("pinning").value = abstains ? "1" : "2";
  $("epsilon").value = abstains ? "1/1000" : "1/100";
  cap = abstains ? 32 : 8;
  await load();
}
$("counterexample").addEventListener("click", () => preset(false));
$("abstention").addEventListener("click", () => preset(true));
$("walk").addEventListener("click", () => {
  if (reduced.matches) {
    updateCap((cap + 1) % 33, "Static cap step");
    text("walk-status", "Static stepping under reduced motion.");
    return;
  }
  if (timer !== null) {
    stop();
    text("walk-status", "Cap walk paused.");
    return;
  }
  updateCap(0, "Local cap walk");
  text("walk-status", "Cap 0 of 32");
  $("walk").textContent = "Pause cap walk";
  timer = setInterval(() => {
    const next = cap + 1;
    updateCap(next, "Local cap walk");
    text("walk-status", `Cap ${next} of 32`);
    if (next === 32) {
      stop();
      text("walk-status", "Cap walk complete · stopped at 32.");
    }
  }, 75);
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden) stop();
});
new IntersectionObserver(
  (entries) => {
    if (!entries[0].isIntersecting) stop();
  },
  { threshold: 0.05 },
).observe($("flow"));
reduced.addEventListener("change", stop);
stop();
window.addEventListener("resize", () => {
  if (group) {
    drawFlow();
    drawCurve();
  }
});
$("note").addEventListener("input", () => {
  try {
    localStorage.setItem("tail-ledger-note", $("note").value);
    text("storage", "Review note saved on this device.");
  } catch {
    text(
      "storage",
      "Local storage is unavailable. Download your review to keep it.",
    );
  }
});
try {
  $("note").value = localStorage.getItem("tail-ledger-note") || "";
} catch {
  text("storage", "Saved notes could not be read; downloads remain available.");
}
function download(name, body, type) {
  const url = URL.createObjectURL(new Blob([body], { type })),
    a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
$("export-review").addEventListener("click", () =>
  download(
    "tail-ledger-review.json",
    JSON.stringify(
      review(group, pinning, cap, epsilon(), policy, $("note").value),
      null,
      2,
    ) + "\n",
    "application/json",
  ),
);
$("export-states").addEventListener("click", () =>
  download(
    "tail-ledger-states.csv",
    statesCSV(group, pinning, cap),
    "text/csv",
  ),
);
$("export-budgets").addEventListener("click", () =>
  download("tail-ledger-budgets.csv", budgetsCSV(row()), "text/csv"),
);
async function init() {
  lock(true);
  try {
    const pin = await verified("index-pin.json");
    index = await verified("index.json", pin.sha256);
    $("family").replaceChildren();
    index.families.forEach((name, i) => {
      const o = document.createElement("option");
      o.value = i;
      o.textContent = name;
      $("family").append(o);
    });
    $("family").value = "2";
    $("n").value = "6";
    $("factor").value = "2";
    $("pinning").value = "2";
    await load();
  } catch (error) {
    errorState(error);
  }
}
$("retry").addEventListener("click", () => (index ? load() : init()));
init();
