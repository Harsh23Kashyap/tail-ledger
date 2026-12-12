# A finite fallback budget changes the distribution

The paper’s speculative rejection sampler is exact. Our question concerns an authored modification: try at most K residual-acceptance proposals, then return an independent target draw if none succeeds. That terminal shortcut changes the output law. This is not an error in the paper’s algorithm.

We implemented exact probability accounting around Algorithm 5 of *Parallel Sampling via Autospeculation*. Across 64 authored binary interaction models and four pinnings per model, we evaluated 256 conditional distributions at every budget from 0 to 32. These are 8,448 finite-law calculations, not Monte Carlo samples or neural-model runs.

## Primary result: tolerance 0.01

| Policy or control | Result on the 256-case authored census |
| --- | --- |
| Fixed cap 8, with terminal target shortcut | 29 output laws exceed TV 0.01 |
| Smallest cap certified by the tail bound | 256 certified, zero false certificates |
| Finite-law selector using the full output table | 256 feasible, with smaller budgets on average |
| Direct target-table sampling | Exact; no speculative procedure needed |
| Terminal residual-table repair | Exact, but requires the enumerated residual distribution |

The bound-based rule selected a mean cap of 5.015625, compared with 8 for the fixed policy and 3.3828125 for the finite-law control. It selected fewer than eight proposals in 170 cases, exactly eight in 16, and more than eight in 70. The sufficient bound cost 418 extra proposal slots in total relative to the finite-law selector. There is no uniform reduction in budget.

One concrete case is zero-based case 70: a six-bit ring with factor 2 and its first two bits pinned to 01. Fixed cap 8 yields TV 0.018326627, above the requested 0.01. The sufficient-bound rule chooses cap 14; the stronger finite-law selector needs only cap 11. The saved witness event identifies the states whose excess output probability attains the calculated TV distance.

## What the bound certifies

Let μ be the target distribution and ν the product of its exact one-bit marginals. Let d=TV(μ,ν), and let R be the normalized positive residual (μ−ν)₊/d. The paper’s initial acceptance probability is 1−d, while each target proposal in the rejection fallback succeeds with probability d.

After K unsuccessful fallback opportunities, the unconditional remaining mass is d(1−d)^K. Returning μ on that event instead of R gives

TV(P_K,μ)=d(1−d)^K TV(μ,R)≤d(1−d)^K.

We used the sufficient scalar bound to choose the smallest allowed K, and independently checked every exact finite output law. The rule abstains when no cap up to 32 proves the tolerance. This is an application of basic rejection-sampling accounting, not a new sampling theorem. The paper already explains the residual and geometric batching, and establishes high-probability round guarantees.

## The stricter tolerance exposes a limitation

At tolerance 0.001, fixed cap 8 violates the target in 87 cases. The sufficient-bound rule certifies 255/256, with zero false certificates. It abstains on case 77, a six-bit ring with factor 8 and pinning 00. At cap 32, the actual finite-law TV is 0.000673591, while the sufficient bound is 0.001950821. The exact-law selector can accept this case at cap 29. This is conservative abstention, not a failure of the actual output law to meet the requested tolerance.

At tolerance 0.05, all 256 cases are certified; fixed cap 8 also meets that looser target throughout. Results for all 768 policy decisions and the registered family, size and pinning strata remain saved.

## Work accounting and stronger controls

If all K target proposals are allocated in one batch after the first speculation rejects, expected allocated fallback slots are dK. At tolerance 0.01, this mean is 1.738018 for the certified rule versus 1.922646 for fixed cap 8. At tolerance 0.001, on the jointly certified 255 cases, the means are 2.766227 versus 1.926389: the adaptive rule uses more work. These figures exclude the final terminal draw, full target enumeration, normalization, planner computation and residual-table construction. They are not wall-clock time, GPU speed, oracle queries or recursive RS² round complexity.

The finite-law selector is a stronger budget control because it uses the actual bias rather than a sufficient bound. More fundamentally, once the full target table is available, direct categorical sampling is exact and needs no speculation. The residual-table terminal repair is exact too. This experiment therefore establishes finite-budget correctness accounting, not an overall computational advantage over exact finite-table sampling.

## Execution and validation scope

All primary probabilities use exact fractions from positive integer input weights. An independent checker reconstructs the target and product marginals, propagates accepted and unresolved probability through the rejection coins, and checks every law, witness event, normalization, residual repair, selected budget and summary. Additional checks validate the authored topologies, four pinnings, scalar projections, tolerance monotonicity and registered strata. Four fresh-run artifacts reproduce byte for byte. No scientific execution or validation failure was recorded.

The protocol and inputs were committed at `500ad5e`; the runner and independent flow checker at `f965ebf`, before first execution. The group-analysis script was written after execution to implement the already registered stratifications and work model; it does not change primary records or scoring. That chronology is retained rather than implying every analysis script preceded scoring.

We read the full 41-page arXiv v1 preprint, including proofs and references, and visually inspected Algorithms 3 and 6. We did not identify author implementation code in the inspected official sources and focused search. This is our paper-based finite-support implementation of the Algorithm 5 primitive. It does not reproduce the full recursive scheme, diffusion discretization, asymptotic guarantees, learned oracles or hardware experiments.

The planned Tail Ledger application will let readers choose a model, pinning, tolerance and worker cap; inspect the output-law error and its witness; compare the sufficient certificate with the finite-law control; and export a configuration review. Its website and hosting are not yet implemented at this research checkpoint.
