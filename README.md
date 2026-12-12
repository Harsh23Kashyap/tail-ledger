# Tail Ledger

An interactive finite-support study related to Anari et al., [Parallel Sampling via Autospeculation](https://arxiv.org/abs/2511.07869v1).

The paper’s untruncated sampler is exact. This study examines an authored finite-budget modification with a terminal target draw, and compares a sufficient tail certificate with the stronger exact finite-law check. It does not reproduce the full recursive RS2 implementation or establish an overall sampling speedup.

## Results

Across 256 authored binary-distribution cases and all caps 0 through 32, the independent checker validates 8,448 exact output laws. At a 1% TV tolerance, fixed cap 8 misses the tolerance in 29 cases. The sufficient-bound rule certifies all 256 using a mean cap of 5.015625; the full-table selector needs a mean of 3.3828125. At 0.1%, the sufficient rule conservatively abstains once and uses more expected allocated slots than fixed-8 on the jointly certified cases.

Full-table direct categorical sampling and terminal residual repair are exact controls. Since the full target table is already available, this is a correctness-accounting study, not a claim of computational advantage.

## Application

Serve `website/` with `python3 -m http.server 4550 --directory website`, then open the local address. Inspect a counterexample or conservative abstention, compare policies, examine individual state probabilities, and export exact-fraction configuration, state and budget records. Notes remain on the current device. No remote inference or email is performed.

## Reproduce and validate

Python uses the standard library. Node 24 validates the browser engine.

```sh
python3 study/check.py
python3 study/check_inputs_and_groups.py
python3 study/check_site.py
python3 study/check_manifest.py
node --check website/app.js
node study/check_engine.mjs
```

`PROTOCOL.md`, `INPUTS.json`, `FINDINGS.md`, `PAPER_READ_COVERAGE.json`, `FRESH_REPRODUCTION.json` and `EVIDENCE_SEAL.json` retain the scientific record. The sealed findings describe the research checkpoint before this interface was implemented. This README describes the later application release. Source PDF caches are excluded; attribution and source links remain public.

`dK` measures expected allocated fallback slots in the stated one-batch model. It excludes enumeration, planning, terminal draws and other costs, and is not elapsed time, hardware parallelism or a neural-model benchmark.
