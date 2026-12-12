const gcd = (a, b) => {
  a = a < 0n ? -a : a;
  b = b < 0n ? -b : b;
  while (b) [a, b] = [b, a % b];
  return a;
};
export function fraction(value) {
  const [n, d = "1"] = String(value).split("/");
  return [BigInt(n), BigInt(d)];
}
export function encode([n, d]) {
  const g = gcd(n, d) || 1n;
  return `${n / g}/${d / g}`;
}
export function add(a, b) {
  return encode([a[0] * b[1] + b[0] * a[1], a[1] * b[1]]);
}
export function multiply(a, b) {
  return encode([a[0] * b[0], a[1] * b[1]]);
}
export function subtract(a, b) {
  return add(a, [-b[0], b[1]]);
}
export function numeric(value) {
  let [n, d = "1"] = String(value).split("/");
  const sign = n.startsWith("-") ? -1 : 1;
  if (sign < 0) n = n.slice(1);
  const a = n.slice(0, 16),
    b = d.slice(0, 16);
  return (
    ((sign * Number(a)) / Number(b)) *
    10 ** (n.length - a.length - (d.length - b.length))
  );
}
export function atState(row, cap, index) {
  const mu = row.mu_exact[index],
    nu = row.nu_exact[index],
    residual = row.residual_exact[index],
    tail = row.budgets[cap].tail_bound_exact;
  const delta = multiply(
    fraction(tail),
    fraction(subtract(fraction(mu), fraction(residual))),
  );
  return {
    state: row.states[index],
    mu,
    nu,
    output: add(fraction(mu), fraction(delta)),
    delta,
  };
}
export function meets(value, epsilon) {
  const a = fraction(value),
    b = fraction(epsilon);
  return a[0] * b[1] <= b[0] * a[1];
}
export function bits(state, n) {
  return Array.from({ length: n }, (_, i) => (state >> i) & 1).join("");
}
export function plan(row, epsilon) {
  const p = row.plans.find((p) => p.epsilon === epsilon);
  if (!p) throw Error("Unknown saved tolerance");
  return p;
}
export function verdict(row, cap, epsilon) {
  const b = row.budgets[cap];
  return {
    finite_law_meets: meets(b.tv_exact, epsilon),
    sufficient_bound_meets: meets(b.tail_bound_exact, epsilon),
    tv_exact: b.tv_exact,
    bound_exact: b.tail_bound_exact,
  };
}
export function review(group, pinning, cap, epsilon, policy, note) {
  const row = group.cases[pinning];
  return {
    study: "Tail Ledger finite-support budget study",
    paper: "https://arxiv.org/abs/2511.07869v1",
    model: group.model,
    saved_case: row,
    configuration: {
      pinning,
      cap,
      epsilon,
      policy,
      ...verdict(row, cap, epsilon),
    },
    review_note: note,
    scope:
      "Authored finite-support calculation around Algorithm5. Terminal target shortcut is our modification. Full recursive RS2, diffusion, neural or hardware execution not reproduced. Full-table direct target and residual repair are exact controls; no overall speedup established.",
  };
}
export function statesCSV(group, pinning, cap) {
  const row = group.cases[pinning];
  return (
    "state,bit0_first,target_exact,proposal_exact,capped_output_exact,excess_exact,witness_event\n" +
    row.states
      .map((id, i) => {
        const s = atState(row, cap, i);
        return [
          id,
          bits(id, group.model.n),
          s.mu,
          s.nu,
          s.output,
          s.delta,
          row.witness_states.includes(id) ? 1 : 0,
        ].join(",");
      })
      .join("\n") +
    "\n"
  );
}
export function budgetsCSV(row) {
  return (
    "cap,tv_exact,tail_bound_exact,expected_allocated_slots_exact\n" +
    row.budgets
      .map((b) =>
        [
          b.cap,
          b.tv_exact,
          b.tail_bound_exact,
          b.expected_allocated_slots_exact,
        ].join(","),
      )
      .join("\n") +
    "\n"
  );
}
