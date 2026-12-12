# Tail Ledger — finite-support fallback budget study

Registered before scoring on 13 December 2026.

Related paper: Anari, Baronio, Chen, Haqi, Koehler, Li and Vuong, *Parallel Sampling via Autospeculation*, arXiv:2511.07869v1. We use Algorithm 5 and Proposition 18 as the mathematical baseline. The full recursive RS² sampler, diffusion scheme and claimed asymptotic parallel speedups are not implemented or reproduced here. No author implementation was identified in the inspected official paper/research page and one focused code search; ours is a paper-based implementation.

The paper already explains the residual distribution and geometric fallback batching, and proves high-probability round bounds in Theorem 28. We make no novelty claim for rejection sampling, residual repair or truncation bounds. Our extension is a finite-worker policy/application with exact, source-bound law accounting.

## Population and target

INPUTS.json declares 64 full-support integer-weight binary models: eight interaction families, lengths 6/8, factors 1/2/4/8. Every model has a unary weight 2 for bit0=1 and weight3 for the last bit=0; edge/parity factors are stated explicitly. Four pinnings (none, bits0/1=00,01,11) give256 conditioned cases. All are included. Three TV tolerances, 0.001/0.01/0.05, yield768 policy decisions. The primary tolerance is0.01 and fixed budget8. All budgets0–32 are evaluated.

For each conditioned case, μ is the exactly normalized integer weight table. ν is the product of its exact one-bit marginals. Let d=TV(μ,ν), A(x)=min(μ(x),ν(x)), and R(x)=(μ(x)−ν(x))₊/d when d>0. All primary calculations use rational arithmetic; there is no Monte Carlo error or trained oracle.

## Arms and finite-budget modification

The untruncated Algorithm5 outputs μ. A practical modification first makes the paper’s speculation/acceptance step, then tries at most K independent target proposals with the paper’s residual acceptance coin. If all fail, it returns an independent direct μ draw. This last fallback is an authored modification, not the paper’s algorithm and not guaranteed exact.

For K in0..32, its output law is

P_K(x)=A(x)+(1−(1−d)^K)(μ(x)−ν(x))₊+d(1−d)^K μ(x).

Thus TV(P_K,μ)=d(1−d)^K TV(μ,R)≤d(1−d)^K. When d=0, use P_K=μ and bound0, with no residual draw needed. The scalar bound is sufficient but can be conservative.

Candidate: choose the smallest K≤32 with d(1−d)^K≤ε, otherwise return “not certified within cap.” Compare fixed budgets0/1/2/4/8/16/32 and a stronger finite-law selector choosing the smallest K≤32 with actual TV(P_K,μ)≤ε. The latter requires the full law and is an oracle control, not a scalable alternative. Report false certificates, coverage, conservative abstentions and budget differences; no guarantee of superior work cost is hypothesized.

An exact residual-table terminal repair returns R instead of μ after exhaustion. It restores μ but requires the enumerated residual table. Direct sampling from the already enumerated μ is another exact control and does not need speculation at all. Both must be visible; the project does not establish a computational advantage when the full target table is available.

## Validation and measurements

Independent checker: reconstruct weights/pinnings/marginals from inputs, then propagate accepted probability mass and unresolved mass through the speculation and K fallback coins. Do not import the closed-form runner. Compare every output-law entry at all33 caps with the closed form using exact fractions. Verify normalization, exact residual repair, TV bounds, the minimal K chosen by both policies, all summary counts and monotonicity as ε tightens. The maximal positive difference P_K−μ is a witness event attaining TV; save that event for inspection.

Primary: at ε0.01, fixed8 violation count, certified-policy coverage/false certificates and finite-law selector coverage. Also report selected budgets, paired differences on jointly certified cases, all768 decisions, and per-family/pinning/size results. The 8448 case/cap laws are deterministic enumerated calculations, not sampled deployments.

Work model: if K fallback proposals are allocated together after speculation rejects, expected allocated fallback slots=dK; terminal target-fallback probability=d(1−d)^K. Neither quantity is elapsed time, GPU speed, oracle query count or recursive RS² round complexity. Full target enumeration, normalization, planner costs and residual-table construction are excluded from this simple accounting and must remain explicit. No hardware performance claim.

Preserve all first failures. No post-result tuning. Fresh execution must reproduce records and summary bytes. Seal inputs, protocol, paper hash, runner, checker and results before application work. If exact-law validation fails, stop and retain the failure. The site will use actual saved probabilities and show both sufficient bounds and exact finite-law checks without implying population generalization.
